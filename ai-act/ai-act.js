/* AI Act: de piramide licht per laag op met uitleg, en de tijdlijn loopt mee met scrollen
   (lijn tot vandaag, groot jaartal, aftelling naar de volgende mijlpaal).
   Verleden en 'Nu' plaatsen gebeurt in ../home.js (data-timeline). */
(() => {
  const motionOk = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const swap = (el) => {
    if (!el || !motionOk) return;
    el.classList.remove("swap");
    void el.offsetWidth;
    el.classList.add("swap");
  };

  /* Piramide: om de beurt een laag uitgelicht, met een voorbeeld eronder */
  const pyramidCard = document.querySelector("[data-pyramid]");
  if (pyramidCard) {
    const list = pyramidCard.querySelector(".pyramid");
    const levels = [...pyramidCard.querySelectorAll("[data-lv]")];
    const foot = pyramidCard.querySelector(".pc-foot");
    const desc = pyramidCard.querySelector("[data-pc-desc]");
    const order = [...levels].reverse();
    let active = -1;
    let step = -1;
    let timer = 0;
    let hovering = false;
    let visible = true;

    const setActive = (el) => {
      const index = levels.indexOf(el);
      if (index === active) return;
      active = index;
      levels.forEach((lv) => lv.classList.toggle("is-active", lv === el));
      list.classList.toggle("has-active", !!el);
      if (el) {
        desc.textContent = el.dataset.desc;
        foot.style.setProperty("--pc", getComputedStyle(el).getPropertyValue("--c"));
      }
      swap(foot);
    };

    const cycle = () => {
      clearTimeout(timer);
      if (hovering || !visible) return;
      step = (step + 1) % order.length;
      setActive(order[step]);
      timer = setTimeout(cycle, 3200);
    };

    levels.forEach((lv) => {
      if (finePointer) {
        lv.addEventListener("pointerenter", () => { hovering = true; clearTimeout(timer); setActive(lv); step = order.indexOf(lv); });
        lv.addEventListener("pointerleave", () => { hovering = false; timer = setTimeout(cycle, 2200); });
      }
    });

    if (motionOk) {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible && !hovering) { clearTimeout(timer); timer = setTimeout(cycle, 600); }
          else clearTimeout(timer);
        }).observe(pyramidCard);
      }
      timer = setTimeout(cycle, 2400);
    } else {
      setActive(levels[levels.length - 1]);
    }
  }

  /* Tijdlijn */
  const tl = document.querySelector("[data-tl]");
  if (!tl) return;
  const items = [...tl.querySelectorAll(".tl-item")];
  const now = tl.querySelector("[data-now]");
  const yearBox = document.querySelector(".tl-year");
  const yearEl = document.querySelector("[data-tl-year]");
  const nextEl = document.querySelector("[data-tl-next]");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const fmt = (d) => d.toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });

  const todayEl = tl.querySelector("[data-today]");
  if (todayEl) todayEl.textContent = fmt(today);

  // Aftelling naar de eerstvolgende mijlpaal
  const next = items.find((item) => {
    const [y, m, d] = item.dataset.date.split("-").map(Number);
    return new Date(y, m - 1, d) > today;
  });
  if (next && nextEl) {
    const [y, m, d] = next.dataset.date.split("-").map(Number);
    const target = new Date(y, m - 1, d);
    const days = Math.round((target - today) / 86400000);
    nextEl.textContent = `Volgende mijlpaal over ${days} ${days === 1 ? "dag" : "dagen"}: ${fmt(target)}`;
    nextEl.hidden = false;
  }

  let currentYear = "";
  const setYear = (item, future) => {
    if (!yearEl) return;
    const year = item ? item.dataset.date.slice(0, 4) : String(today.getFullYear());
    yearBox.classList.toggle("is-future", !!future);
    if (year === currentYear) return;
    currentYear = year;
    yearEl.textContent = year;
    swap(yearBox);
  };

  const render = () => {
    const nowY = now ? now.offsetTop + now.offsetHeight / 2 - 28 : 0;
    if (!motionOk) {
      tl.style.setProperty("--tl-fill", `${Math.max(nowY, 0).toFixed(0)}px`);
      items.forEach((item) => item.classList.add("is-reached"));
      setYear(null, false);
      return;
    }
    const rect = tl.getBoundingClientRect();
    const line = window.innerHeight * 0.62 - rect.top;
    tl.style.setProperty("--tl-fill", `${clamp(line - 28, 0, nowY).toFixed(0)}px`);

    let current = null;
    items.forEach((item) => {
      const reached = item.offsetTop + 30 < line;
      item.classList.toggle("is-reached", reached);
      if (reached) current = item;
    });
    items.forEach((item) => item.classList.toggle("is-current", item === current));
    if (current) setYear(current, !current.classList.contains("is-past"));
    else setYear(items[0], false);
  };

  let queued = false;
  const update = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; render(); });
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("load", update);
  render();
})();
