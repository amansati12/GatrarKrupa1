import { bookingUrl, definition } from "./enquiry.js";

export function setupDirectory(section) {
  const kind = section.dataset.directory;
  const controls = section.querySelector(".directory-filters");
  const query = controls.querySelector("[name=query]");
  const category = controls.querySelector("[name=category]");
  const capacity = controls.querySelector("[name=capacity]");
  const price = controls.querySelector("[name=price]");
  const count = section.querySelector(".result-count");
  const grid = section.querySelector("[data-directory-grid]");
  const cards = [...grid.children];
  const empty = section.querySelector("[data-directory-empty]");
  const pager = section.querySelector(".pagination");
  const pageSize = pager ? 6 : cards.length || 1;
  let page = 1;

  function render() {
    const search = query?.value.trim().toLowerCase();
    const matches = cards.filter(({ dataset }) => {
      if (search && !dataset.query.toLowerCase().includes(search)) return false;
      if (category.value && !dataset.categories.split("|").includes(category.value)) return false;
      if (price?.value && dataset.price !== price.value) return false;
      if (!capacity?.value) return true;
      return capacity.value === "unknown" ? !dataset.capacity : Number(dataset.capacity) >= Number(capacity.value);
    });
    const pageCount = Math.ceil(matches.length / pageSize);
    const shown = new Set(matches.slice((page - 1) * pageSize, page * pageSize));
    cards.forEach((card) => { card.hidden = !shown.has(card); });
    count.textContent = matches.length + " " + kind + (matches.length === 1 ? "" : "s");
    grid.hidden = !matches.length;
    empty.hidden = Boolean(matches.length);
    if (pager) {
      pager.hidden = pageCount < 2;
      pager.querySelector("span").textContent = page + " / " + pageCount;
      pager.querySelector("[data-page-change='-1']").disabled = page === 1;
      pager.querySelector("[data-page-change='1']").disabled = page >= pageCount;
    }
  }

  controls.addEventListener("input", () => { page = 1; render(); });
  controls.querySelector("button").addEventListener("click", () => {
    for (const field of controls.querySelectorAll("input, select")) field.value = "";
    page = 1;
    render();
  });
  pager?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-page-change]");
    if (!button) return;
    page += Number(button.dataset.pageChange);
    render();
  });
  render();
}

export function setupGallery(section) {
  const cards = [...section.querySelectorAll(".gallery-card")];
  const picker = section.querySelector("[name=category]");
  const dialog = section.querySelector(".lightbox");
  const photo = dialog.querySelector("img");
  const caption = dialog.querySelector(".lightbox-bar strong");
  const previous = dialog.querySelector("[aria-label='Previous photo']");
  const next = dialog.querySelector("[aria-label='Next photo']");
  const close = dialog.querySelector("[aria-label='Close photo viewer']");
  let opener;
  let shown = cards;
  let index = 0;
  let credit;

  function render() {
    const card = shown[index];
    const image = card.querySelector("img");
    photo.src = image.src;
    photo.alt = image.alt;
    caption.textContent = card.querySelector("strong").textContent;
    credit?.remove();
    credit = card.querySelector(".credit")?.cloneNode(true);
    if (credit) caption.after(credit);
  }

  function move(offset) {
    index = (index + offset + shown.length) % shown.length;
    render();
  }
  function updateArrows() {
    for (const button of [previous, next]) {
      if (!button) continue;
      if (shown.length > 1) close.before(button);
      else button.remove();
    }
  }
  picker?.addEventListener("change", () => {
    shown = cards.filter((card) => !picker.value || card.dataset.category === picker.value);
    const visible = new Set(shown);
    cards.forEach((card) => { card.hidden = !visible.has(card); });
    updateArrows();
  });
  for (const card of cards) {
    card.querySelector("button").addEventListener("click", (event) => {
      opener = event.currentTarget;
      index = shown.indexOf(card);
      render();
      dialog.showModal();
    });
  }
  previous?.addEventListener("click", () => move(-1));
  next?.addEventListener("click", () => move(1));
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => opener?.focus());
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  });
  updateArrows();
}

const currency = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0,
}).format(value);

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function setupFare(form) {
  const fields = form.elements;
  const output = form.closest(".fare-shell").querySelector(".fare-result");
  const initial = [...output.children];
  const note = form.querySelector("[data-one-way]");
  const basis = form.querySelector("[data-round-trip]");
  const label = form.querySelector("[data-distance-label]");

  form.addEventListener("input", () => {
    const trip = fields.trip.value;
    label.textContent = trip === "One Way" ? "One-way distance (km)" : "Estimated distance (km)";
    note.hidden = trip !== "One Way";
    basis.hidden = trip !== "Round Trip";
    if (basis.hidden) fields.basis.value = "one-way";
    output.replaceChildren(...initial);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const vehicle = fields.vehicle.selectedOptions[0];
    const trip = fields.trip.value;
    const entered = Math.round(Number(fields.distance.value) * 100) / 100;
    const days = Number(fields.days.value);
    if (!vehicle || !form.checkValidity()) return;

    const rate = Number(vehicle.dataset.rate);
    const daily = Number(vehicle.dataset.minimum);
    const journey = entered * (trip === "Round Trip" && fields.basis.value === "one-way" ? 2 : 1);
    const billable = Math.max(trip === "One Way" ? entered * 2 : journey, daily * days);
    const base = billable * rate;
    const fees = (JSON.parse(vehicle.dataset.fees) ?? []).filter((fee) => !fee.tripTypes || fee.tripTypes.includes(trip));
    const total = base + fees.reduce((sum, fee) => sum + fee.amount, 0);
    const name = vehicle.textContent.trim();
    const rows = [
      ["Entered distance", entered + " km"], ["Estimated journey", journey + " km"],
    ];
    if (trip === "One Way") rows.push(["Return distance included in fare", entered + " km"]);
    rows.push(["Base fare (" + currency(rate) + "/km)", currency(base)]);
    if (vehicle.dataset.minimum !== "") rows.push(["Confirmed daily minimum", daily + " km/day"]);
    for (const fee of fees) rows.push([fee.label, currency(fee.amount)]);
    if (!fees.length) rows.push(["Confirmed additional charges", "Contact us"]);
    const terms = document.createElement("dl");
    terms.append(...rows.map(([key, value]) => definition(key, value)));
    const link = element("a", "Request Final Quote ↗", "btn outline");
    link.href = bookingUrl({ vehicle: name, trip });
    const disclaimer = vehicle.dataset.approved === "true" ? "Estimate subject to final quotation."
      : "This estimate uses the previously advertised rate. Confirm current pricing and any additional charges with the business.";
    output.replaceChildren(element("p", "Estimated total", "eyebrow"), element("strong", currency(total), "fare-number"),
      element("p", name + " · " + billable + " billable km"), terms, element("p", disclaimer, "note"), link);
  });
}
