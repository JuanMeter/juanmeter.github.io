/* Meterwise homepage: kop, menu, intro, zwevende kaarten, register-animatie en verschijnende secties. */
(() => {
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Kop krijgt achtergrond zodra je scrolt */
  const header = document.querySelector("[data-header]");
  const onScrollHeader = () => header && header.classList.toggle("is-scrolled", window.scrollY > 12);
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* Mobiel menu */
  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.querySelector("[data-menu]");
  const label = document.querySelector("[data-menu-label]");
  if (toggle && menu) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      menu.classList.toggle("is-open", open);
      if (label) label.textContent = open ? "Menu sluiten" : "Menu openen";
    };
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    menu.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* Intro: tekst, telefoon en kaarten komen gefaseerd binnen */
  const start = () => requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add("is-loaded")));
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))]).then(start);
  } else {
    start();
  }

  /* Diepte: kaarten bewegen met verschillende snelheid mee met scrollen */
  const scene = document.querySelector("[data-scene]");
  const layers = scene ? [...scene.querySelectorAll("[data-depth]")] : [];
  let ticking = false;
  const parallax = () => {
    ticking = false;
    if (reduceMotion.matches || !scene) return;
    const rect = scene.getBoundingClientRect();
    if (rect.bottom < 0) return;
    const offset = Math.min(window.scrollY, 900);
    for (const layer of layers) {
      const depth = Number(layer.dataset.depth) || 0;
      layer.style.transform = `translate3d(0, ${(-offset * depth).toFixed(1)}px, 0)`;
    }
  };
  if (layers.length) {
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(parallax);
      }
    }, { passive: true });
    parallax();
  }

  /* Register: één toepassing doorloopt de stappen van geen eigenaar naar goedgekeurd */
  const row = document.querySelector("[data-cycle-row]");
  const status = document.querySelector("[data-cycle-status]");
  const bar = document.querySelector("[data-cycle-bar]");
  const openCounts = [...document.querySelectorAll("[data-open]")];
  const states = [
    { text: "Geen eigenaar", cls: "risk", open: 3, h: "50%" },
    { text: "In beoordeling", cls: "review", open: 2, h: "64%" },
    { text: "Goedgekeurd", cls: "ok", open: 1, h: "82%" }
  ];
  let step = 0;
  let timer = null;
  const apply = (index) => {
    const state = states[index];
    status.textContent = state.text;
    status.className = `status ${state.cls} is-changing`;
    row.classList.toggle("is-focus", state.cls !== "ok");
    for (const el of openCounts) el.textContent = String(state.open);
    if (bar) bar.style.setProperty("--h", state.h);
    setTimeout(() => status.classList.remove("is-changing"), 600);
  };
  const run = () => {
    clearTimeout(timer);
    if (reduceMotion.matches || document.hidden) return;
    const delay = step === states.length - 1 ? 4200 : 2600;
    timer = setTimeout(() => {
      step = (step + 1) % states.length;
      apply(step);
      run();
    }, delay);
  };
  if (row && status) {
    if (reduceMotion.matches) {
      apply(states.length - 1);
    } else {
      setTimeout(run, 1800);
    }
    document.addEventListener("visibilitychange", run);
  }

  /* Doorlopende band: lijst verdubbelen voor een naadloze lus */
  const track = document.querySelector("[data-marquee] .marquee-track");
  if (track && !reduceMotion.matches) {
    for (const item of [...track.children]) {
      const copy = item.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    }
  }

  /* Secties verschijnen rustig zodra ze in beeld komen */
  const revealables = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealables.forEach((el) => observer.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add("is-in"));
  }

  /* Tijdlijn: markering 'Nu' op de juiste plek */
  const timeline = document.querySelector("[data-timeline]");
  if (timeline) {
    const now = timeline.querySelector("[data-now]");
    const today = new Date();
    let next = null;
    for (const item of timeline.querySelectorAll("li[data-date]")) {
      const [y, m, d] = item.dataset.date.split("-").map(Number);
      const past = new Date(y, m - 1, d) <= today;
      item.classList.toggle("is-past", past);
      if (!past && !next) next = item;
    }
    if (now) {
      if (next) timeline.insertBefore(now, next);
      else timeline.appendChild(now);
    }
  }

  /* Jaartal */
  for (const el of document.querySelectorAll("[data-year]")) {
    el.textContent = String(new Date().getFullYear());
  }
})();
