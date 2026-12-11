export function setupHero(hero) {
  if (!hero) return;
  const slides = [...hero.querySelectorAll(".swiper-slide")];
  const dots = [...hero.querySelectorAll(".slide-dot")];
  const count = hero.querySelector(".slide-count");
  const controls = hero.querySelectorAll(".slide-controls button");
  const playButton = controls[2];
  const template = hero.querySelector("[data-opening-video]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = navigator.connection;
  let index = 0;
  let paused;
  let timer;
  let video;

  function restricted() {
    return motion.matches || Boolean(connection?.saveData);
  }

  function isPaused() {
    return paused ?? restricted();
  }

  function advance() {
    show(index + 1);
  }

  function schedule() {
    clearTimeout(timer);
    if (isPaused() || document.hidden) return;
    timer = setTimeout(advance, 8500);
  }

  function syncPlayback() {
    const playing = !isPaused() && !document.hidden;
    playButton.setAttribute("aria-label", isPaused() ? "Play slideshow" : "Pause slideshow");
    const icon = playButton.querySelector("path");
    icon.setAttribute("d", isPaused() ? "M5 5l15 7-15 7z" : "M9 5H6v14h3zM18 5h-3v14h3z");
    count.setAttribute("aria-live", playing ? "off" : "polite");
    schedule();

    if (restricted() && video) {
      video.pause();
      video.remove();
      video = undefined;
    }
    if (!playing || restricted() || index !== 0) {
      video?.pause();
      return;
    }
    if (!video && template) {
      video = template.content.firstElementChild.cloneNode(true);
      video.muted = true;
      template.after(video);
      video.addEventListener("playing", () => {
        video?.classList.add("playing");
        clearTimeout(timer);
      });
      video.addEventListener("waiting", schedule);
      video.addEventListener("error", () => {
        video?.classList.remove("playing");
        schedule();
      });
      video.addEventListener("ended", () => { if (!isPaused() && index === 0) advance(); });
    }
    if (video?.ended) video.currentTime = 0;
    video?.play().catch(schedule);
  }

  function show(position, manual = false) {
    if (manual) paused = true;
    index = (position + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.hidden = position !== index;
      slide.classList.toggle("swiper-slide-active", position === index);
      slide.firstElementChild.inert = position !== index;
      if (position === index) dots[position].setAttribute("aria-current", "true");
      else dots[position].removeAttribute("aria-current");
    });
    count.firstChild.textContent = String(index + 1).padStart(2, "0") + " ";
    syncPlayback();
  }

  dots.forEach((dot, position) => dot.addEventListener("click", () => show(position, true)));
  controls[0].addEventListener("click", () => show(index - 1, true));
  controls[1].addEventListener("click", () => show(index + 1, true));
  playButton.addEventListener("click", () => { paused = !isPaused(); syncPlayback(); });
  hero.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(index + (event.key === "ArrowLeft" ? -1 : 1), true);
  });
  hero.addEventListener("focusin", (event) => {
    if (!event.target.closest("[data-carousel-controls]")) {
      paused = true;
      syncPlayback();
    }
  });
  motion.addEventListener("change", syncPlayback);
  connection?.addEventListener("change", syncPlayback);
  document.addEventListener("visibilitychange", syncPlayback);
  syncPlayback();
}

export function setupMotion() {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const desktop = matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");
  const hero = document.querySelector(".hero");
  const progress = document.querySelector(".home-scroll-progress");
  const top = document.querySelector(".float-top");
  let scrollFrame;
  let pointerFrame;
  let active;
  let bounds;
  let point;

  function resetPointer() {
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = undefined;
    active?.removeAttribute("data-depth-active");
    active?.style.removeProperty("--pointer-x");
    active?.style.removeProperty("--pointer-y");
    active = undefined;
  }

  function paintPointer() {
    pointerFrame = undefined;
    if (!active || !bounds.width || !bounds.height) return;
    const ratio = (value, start, size) => Math.max(-1, Math.min(1, (value - start) * 2 / size - 1)).toFixed(3);
    active.style.setProperty("--pointer-x", ratio(point.clientX, bounds.left, bounds.width));
    active.style.setProperty("--pointer-y", ratio(point.clientY, bounds.top, bounds.height));
    active.setAttribute("data-depth-active", "");
  }

  function paintScroll() {
    scrollFrame = undefined;
    top.hidden = scrollY <= 650;
    if (!motion.matches) {
      progress?.style.removeProperty("transform");
      hero?.style.removeProperty("--hero-scroll-y");
      return;
    }
    if (progress) {
      const distance = document.documentElement.scrollHeight - innerHeight;
      progress.style.transform = "scaleX(" + Math.min(1, Math.max(0, scrollY / (distance || 1))) + ")";
    }
    if (hero && desktop.matches) {
      const offset = Math.max(0, -hero.getBoundingClientRect().top);
      hero.style.setProperty("--hero-scroll-y", Math.min(48, offset * 48 / hero.offsetHeight) + "px");
    } else hero?.style.removeProperty("--hero-scroll-y");
  }

  function requestScroll() {
    resetPointer();
    if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScroll);
  }

  document.addEventListener("pointermove", (event) => {
    if (!motion.matches || !pointer.matches || event.pointerType !== "mouse") return;
    const target = event.target.closest("[data-depth]");
    if (target !== active) {
      resetPointer();
      active = target;
      bounds = target?.getBoundingClientRect();
    }
    if (active) {
      point = event;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(paintPointer);
    }
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetPointer);
  window.addEventListener("blur", resetPointer);
  window.addEventListener("scroll", requestScroll, { passive: true });
  window.addEventListener("resize", requestScroll, { passive: true });
  motion.addEventListener("change", requestScroll);
  desktop.addEventListener("change", requestScroll);
  pointer.addEventListener("change", resetPointer);
  top.addEventListener("click", () => scrollTo({ top: 0 }));
  paintScroll();

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (motion.matches && !entry.target.matches(":focus-within")) {
          entry.target.animate([{ opacity: .36, translate: "0 20px" }, { opacity: 1, translate: "0 0" }],
            { duration: 540, easing: "cubic-bezier(.18,.82,.24,1)" });
        }
      }
    }, { rootMargin: "0px 0px -5% 0px" });
    for (const group of document.querySelectorAll("[data-reveal]")) {
      const items = [...group.querySelectorAll(":scope > .section-title, :scope > .driver-stage-heading, [data-stagger]")]
        .filter((item) => item.closest("[data-reveal]") === group);
      for (const target of items.length ? items : [group]) {
        if (target.getBoundingClientRect().top >= innerHeight) observer.observe(target);
      }
    }
  }
}
