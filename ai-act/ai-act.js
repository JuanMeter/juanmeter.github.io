/* AI Act: datum van vandaag in de tijdlijn en de lijn die tot vandaag loopt.
   Verleden en 'Nu' plaatsen gebeurt in ../home.js (data-timeline). */
(() => {
  const motionOk = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  const tl = document.querySelector("[data-tl]");
  if (!tl) return;

  const today = tl.querySelector("[data-today]");
  if (today) {
    today.textContent = new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
  }

  // De gevulde lijn loopt van de eerste mijlpaal tot de markering van vandaag
  const fill = () => {
    const now = tl.querySelector("[data-now]");
    if (!now) return;
    const top = 28;
    const y = now.offsetTop + now.offsetHeight / 2 - top;
    tl.style.setProperty("--tl-fill", `${Math.max(y, 0).toFixed(0)}px`);
  };

  const show = () => {
    tl.classList.add("is-in");
    // Elke mijlpaal komt kort na de vorige binnen
    [...tl.children].forEach((item, i) => { item.style.transitionDelay = `${i * 0.08}s`; });
    fill();
  };

  if (motionOk && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        show();
        observer.disconnect();
      }
    }, { threshold: 0.15 });
    observer.observe(tl);
  } else {
    show();
  }

  window.addEventListener("resize", () => { if (tl.classList.contains("is-in")) fill(); });
  window.addEventListener("load", () => { if (tl.classList.contains("is-in")) fill(); });
})();
