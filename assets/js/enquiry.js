const todayInIndia = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

const oneWayNote = "One-way fares are based on the round-trip distance.";
const bookingFields = [
  ["trip"],
  ["pickup", "drop", "date", "time", "returnDate", "passengers"],
  ["vehicle"],
  ["name", "phone", "notes"],
  ["consent"],
];
const enquiryValues = (form) => Object.fromEntries(
  [...new FormData(form)].map(([key, value]) => [key, value.trim()]),
);

export function bookingUrl(values) {
  const params = new URLSearchParams(values);
  return document.body.dataset.baseUrl + "/book-now" + (params.size ? "?" + params : "");
}

function openWhatsApp(lines) {
  location.assign("https://wa.me/" + document.body.dataset.whatsapp + "?text=" + encodeURIComponent(lines.join("\n")));
}

function setError(input, text) {
  const id = input.id + "-error";
  let element = document.getElementById(id);
  if (!text) {
    element?.remove();
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    return;
  }
  if (!element) {
    element = document.createElement("small");
    element.id = id;
    element.className = "field-error";
    element.setAttribute("role", "alert");
    const group = input.closest(".field");
    if (group) group.append(element);
    else input.closest(".consent").after(element);
  }
  element.textContent = text;
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", id);
}

function errorsFor(form, type) {
  const values = enquiryValues(form);
  const errors = {};
  if (type !== "contact") {
    for (const field of ["pickup", "drop"]) {
      if ((values[field]?.length ?? 0) < 2) errors[field] = "Enter a location or landmark.";
    }
    if (!values.date) errors.date = "Choose a valid journey date.";
    else if (values.date < todayInIndia()) errors.date = "Choose today or a future date.";
    const departure = Date.parse(values.date + "T" + values.time + ":00+05:30");
    if (!values.time) errors.time = "Choose a valid journey time.";
    else if (!errors.date && departure + 60_000 <= Date.now()) errors.time = "Choose a journey time that has not passed in India.";
    if (type === "booking") {
      if (values.trip === "Round Trip" && (!values.returnDate || values.returnDate < values.date)) {
        errors.returnDate = "Choose a return date on or after the journey date.";
      }
      const passengers = Number(values.passengers);
      if (!Number.isInteger(passengers) || passengers < 1 || passengers > 99) errors.passengers = "Enter between 1 and 99 passengers.";
    }
  }
  if (type !== "quick") {
    if (values.name.length < 2) errors.name = type === "contact" ? "Enter your full name." : "Enter your name.";
    if (!values.phone) errors.phone = "Enter a mobile number.";
    else if (!/^\+?[\d ()-]+$/.test(values.phone) || !/^\d{10,15}$/.test(values.phone.replace(/\D/g, ""))) {
      errors.phone = "Enter a valid mobile number with 10–15 digits.";
    }
    if (!values.consent) errors.consent = "Confirm to continue to WhatsApp.";
  }
  if (type === "contact") {
    if (form.elements.email.validity.typeMismatch) errors.email = "Enter a valid email address.";
    if (values.subject.length < 3) errors.subject = "Enter a subject.";
    if (values.message.length < 5) errors.message = "Enter a short message.";
  }
  return { errors, values };
}

function validate(form, fields, errors) {
  let firstInvalid;
  for (const name of fields) {
    const field = form.elements.namedItem(name);
    if (!field?.id) continue;
    setError(field, errors[name]);
    if (errors[name] && !firstInvalid) firstInvalid = field;
  }
  firstInvalid?.focus();
  return !firstInvalid;
}

function resetErrorOnEdit(form) {
  form.addEventListener("input", (event) => {
    if (event.target.hasAttribute("aria-invalid")) setError(event.target);
  });
}

export function setupQuickBooking(form) {
  if (!form) return;
  form.elements.date.min = todayInIndia();
  form.elements.date.required = true;
  form.elements.time.required = true;
  for (const key of ["pickup", "drop"]) {
    form.elements[key].maxLength = 140;
    form.elements[key].required = true;
  }
  const heading = form.querySelector(".quick-heading p");
  form.addEventListener("change", () => {
    heading.textContent = form.elements.trip.value === "One Way" ? oneWayNote : "Tell us where you’re headed.";
  });
  resetErrorOnEdit(form);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { values, errors } = errorsFor(form, "quick");
    if (validate(form, bookingFields[1], errors)) location.assign(bookingUrl(values));
  });
}

export function setupBooking(form) {
  if (!form) return;
  const fields = form.elements;
  const sections = [...form.querySelectorAll("[data-booking-step]")];
  const progress = [...form.querySelectorAll(".steps li")];
  const title = form.querySelector("h2");
  const note = form.querySelector("[data-booking-note]");
  const submit = form.querySelector("[data-booking-submit]");
  const back = form.querySelector("[data-booking-back]");
  const returnTemplate = form.querySelector("[data-return-field]");
  const returnGroup = returnTemplate.content.firstElementChild.cloneNode(true);
  let step = 0;
  fields.date.min = todayInIndia();
  form.querySelector("button[type=submit]").disabled = false;

  const query = new URLSearchParams(form.dataset.preferredVehicle ? "" : location.search);
  function prefill(key, limit) {
    const items = query.getAll(key);
    return items.length === 1 ? items[0].trim().slice(0, limit) : "";
  }
  for (const [key, limit] of Object.entries({ pickup: 140, drop: 140, date: 10, time: 5, notes: 500 })) {
    const value = prefill(key, limit);
    if (value) fields[key].value = value;
  }
  const trip = prefill("trip", 25);
  if ([...fields.trip].some((input) => input.value === trip)) {
    fields.trip.value = trip;
    step = 1;
  }
  const vehicle = form.dataset.preferredVehicle || prefill("vehicle", 100);
  if ([...fields.vehicle.options].some((option) => option.value === vehicle)) fields.vehicle.value = vehicle;

  function update() {
    const trip = fields.trip.value;
    if (trip === "Round Trip") {
      if (!returnGroup.isConnected) returnTemplate.after(returnGroup);
      fields.returnDate.min = fields.date.value || todayInIndia();
    } else {
      returnGroup.remove();
    }
    note.hidden = trip !== "One Way" || (step > 1 && step < 4);
  }

  function move(next, focus = true) {
    step = next;
    sections.forEach((section, index) => { section.hidden = index !== step; });
    progress.forEach((item, index) => {
      item.dataset.done = String(index < step);
      if (index === step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    title.textContent = progress[step].querySelector("b").textContent;
    back.hidden = step === 0;
    submit.textContent = step === 4 ? "Open WhatsApp" : "Continue";
    update();
    if (step === 4) showSummary(form.querySelector(".summary"), enquiryValues(form));
    if (focus) title.focus();
  }

  form.addEventListener("change", update);
  resetErrorOnEdit(form);
  back.addEventListener("click", () => move(step - 1));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { errors, values } = errorsFor(form, "booking");
    if (!validate(form, bookingFields[step], errors)) return;
    if (step < 4) {
      move(step + 1);
      return;
    }
    const invalidStep = bookingFields.findIndex((names) => names.some((name) => errors[name]));
    if (invalidStep !== -1) {
      move(invalidStep);
      validate(form, bookingFields[invalidStep], errors);
      return;
    }
    const business = document.body.dataset.businessName;
    openWhatsApp([
      "Hello " + business + ",", "", "I would like a taxi quotation.", "",
      "Trip Type: " + values.trip, "Pickup Location: " + values.pickup, "Drop Location: " + values.drop,
      "Journey Date: " + values.date, "Journey Time: " + values.time + " IST",
      "Return Date: " + (values.trip === "Round Trip" ? values.returnDate : "Not applicable"),
      "Selected Vehicle: " + values.vehicle, "Passengers: " + values.passengers,
      "Customer Name: " + values.name, "Contact Number: " + values.phone,
      "Additional Requirements: " + (values.notes || "None"), "",
      "Please confirm availability and final pricing.", "", "Thank you.",
    ]);
  });
  move(step, false);
}

export function definition(label, value) {
  const row = document.createElement("div");
  const term = document.createElement("dt");
  const description = document.createElement("dd");
  term.textContent = label;
  description.textContent = value;
  row.append(term, description);
  return row;
}

function showSummary(summary, values) {
  const rows = [
    ["Trip", values.trip], ["Pickup", values.pickup], ["Drop", values.drop],
    ["Departure", values.date + " at " + values.time + " IST"],
  ];
  if (values.trip === "Round Trip") rows.push(["Return", values.returnDate]);
  rows.push(["Vehicle", values.vehicle], ["Passengers", values.passengers],
    ["Customer", values.name], ["Mobile", values.phone]);
  if (values.notes) rows.push(["Requirements", values.notes]);
  summary.replaceChildren(...rows.map(([label, value]) => definition(label, value)));
}

export function setupContact(form) {
  if (!form) return;
  form.querySelector("button[type=submit]").disabled = false;
  resetErrorOnEdit(form);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { errors, values } = errorsFor(form, "contact");
    if (!validate(form, ["name", "phone", "email", "subject", "message", "consent"], errors)) return;
    openWhatsApp(["Hello " + document.body.dataset.businessName + ",", "", "Subject: " + values.subject,
      values.message, "", "Name: " + values.name, "Mobile: " + values.phone,
      ...(values.email ? ["Email: " + values.email] : []),
    ]);
  });
}
