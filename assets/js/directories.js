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
