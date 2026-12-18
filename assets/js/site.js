import { setupBooking, setupContact, setupQuickBooking } from "./enquiry.js";
import { setupDirectory, setupGallery } from "./directories.js";
import { setupHero, setupMotion } from "./motion.js";

function setupNavigation() {
  const header = document.querySelector(".site-header");
  const nav = header.querySelector(".site-nav");
  const menu = header.querySelector(".menu-toggle");
  const bars = menu.querySelectorAll("path");
  const triggers = [...nav.querySelectorAll(".nav-trigger")];
  let dropdown;

  function setMenu(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    bars[0].setAttribute("d", open ? "M18 6 6 18" : "M4 5h16");
    bars[1].setAttribute("d", open ? "M6 6 18 18" : "M4 12h16");
    bars[2].toggleAttribute("hidden", open);
    if (!open) setDropdown();
  }

  function setDropdown(selected) {
    dropdown = selected;
    for (const trigger of triggers) {
      trigger.setAttribute("aria-expanded", String(trigger === selected));
      document.getElementById(trigger.getAttribute("aria-controls")).hidden = trigger !== selected;
    }
  }
  menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  menu.disabled = false;
  for (const trigger of triggers) {
    trigger.addEventListener("click", () => setDropdown(dropdown === trigger ? undefined : trigger));
    trigger.disabled = false;
  }
  document.addEventListener("pointerdown", (event) => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  header.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (nav.classList.contains("open")) menu.focus();
    else dropdown?.focus();
    setMenu(false);
  });
}

function setupMap(panel) {
  const button = panel.querySelector("button");
  button.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.src = document.body.dataset.mapEmbed;
    frame.title = document.body.dataset.businessName + " on Google Maps";
    frame.loading = "lazy";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    frame.tabIndex = 0;
    panel.querySelector(".map-placeholder").replaceWith(frame);
    frame.focus();
  });
}

function setupTestimonials(panel) {
  const quotes = [...panel.querySelectorAll("[data-testimonial]")];
  let index = 0;
  const move = (offset) => {
    quotes[index].hidden = true;
    index = (index + offset + quotes.length) % quotes.length;
    quotes[index].hidden = false;
  };
  panel.querySelector("[aria-label='Previous testimonial']")?.addEventListener("click", () => move(-1));
  panel.querySelector("[aria-label='Next testimonial']")?.addEventListener("click", () => move(1));
}

function textElement(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function externalLink(text, href, className) {
  let url;
  try { url = new URL(href); } catch { return document.createTextNode(text); }
  if (url.protocol !== "https:") return document.createTextNode(text);
  const link = textElement("a", text, className);
  link.href = url.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function status(text) {
  const node = textElement("p", text);
  node.setAttribute("role", "status");
  return node;
}

function setupGoogleReviews(panel) {
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
  const button = panel.querySelector("button");
  button.addEventListener("click", async () => {
    panel.replaceChildren(status("Loading feedback from Google Maps…"));
    try {
      const response = await fetch(document.body.dataset.baseUrl + "/api/google-reviews", {
        cache: "no-store", signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) throw new Error("Google reviews unavailable");
      const data = await response.json();
      panel.replaceChildren();
      if (typeof data.rating === "number") {
        const rating = data.rating.toFixed(1) + " out of 5";
        panel.append(status(rating + (typeof data.userRatingCount === "number" ? " · " + data.userRatingCount + " Google ratings" : "")));
      }
      const list = textElement("div", "", "review-preview-list");
      for (const review of data.reviews) {
        const card = textElement("article", "", "review-card");
        const heading = textElement("p", "");
        const author = textElement("strong", "");
        author.append(externalLink(review.authorAttribution.displayName, review.authorAttribution.uri));
        heading.append(author, " · " + review.rating + " out of 5");
        const time = textElement("time", date.format(new Date(review.publishTime)), "note");
        time.dateTime = review.publishTime;
        card.append(heading, time);
        if (review.text?.text) card.append(textElement("p", review.text.text));
        card.append(externalLink("Read on Google Maps", review.googleMapsUri, "text-link"));
        list.append(card);
      }
      panel.append(list);
      for (const item of data.attributions) {
        const note = textElement("p", "", "note");
        note.append(externalLink(item.provider, item.providerUri));
        panel.append(note);
      }
      if (data.googleMapsLinks?.writeAReviewUri) {
        panel.append(externalLink("Write a Review", data.googleMapsLinks.writeAReviewUri, "text-link"));
      }
    } catch {
      panel.replaceChildren(status("Feedback is temporarily unavailable here. View the Business Profile for current reviews."));
    }
  });
}

function setupAnalytics() {
  const gaId = document.body.dataset.analyticsId;
  const clarityId = document.body.dataset.clarityId;
  const useGA = /^G-[A-Z0-9]+$/.test(gaId);
  const useClarity = /^[a-z0-9]{6,20}$/i.test(clarityId);
  if (!useGA && !useClarity) return;
  const key = "gatrar-analytics-consent";
  const preferences = document.querySelector(".analytics-preferences");
  if (preferences) {
    preferences.hidden = false;
    preferences.addEventListener("click", () => {
      localStorage.removeItem(key);
      location.reload();
    });
  }
  function start() {
    if (useGA) {
      window.dataLayer ??= [];
      const gtag = function () { window.dataLayer.push(arguments); };
      gtag("js", new Date());
      gtag("config", gaId);
      const script = document.createElement("script");
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + gaId;
      script.async = true;
      document.head.append(script);
    }
    if (useClarity) {
      window.clarity = window.clarity || function () {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
      const script = document.createElement("script");
      script.src = "https://www.clarity.ms/tag/" + clarityId;
      script.async = true;
      document.head.append(script);
    }
  }
  const choice = localStorage.getItem(key);
  if (choice === "yes") start();
  if (choice === "yes" || choice === "no") return;
  const box = textElement("aside", "", "consent-box");
  box.setAttribute("aria-label", "Analytics preference");
  box.append(textElement("p", "Allow analytics to measure how visitors use this site?"));
  for (const [label, value] of [["Allow", "yes"], ["Decline", "no"]]) {
    const button = textElement("button", label, "btn " + (value === "yes" ? "primary" : "outline"));
    button.type = "button";
    button.addEventListener("click", () => {
      localStorage.setItem(key, value);
      box.remove();
      if (value === "yes") start();
    });
    box.append(button);
  }
  document.body.append(box);
}

setupNavigation();
setupHero(document.querySelector(".hero"));
setupMotion();
setupQuickBooking(document.querySelector("#quick-booking"));
document.querySelectorAll("[data-enquiry=booking]").forEach(setupBooking);
setupContact(document.querySelector(".contact-form"));
document.querySelectorAll("[data-directory]").forEach(setupDirectory);
document.querySelectorAll("[data-gallery]").forEach(setupGallery);
document.querySelectorAll(".map-panel").forEach(setupMap);
document.querySelectorAll("[data-testimonials]").forEach(setupTestimonials);
document.querySelectorAll("[data-google-reviews]").forEach(setupGoogleReviews);
setupAnalytics();
