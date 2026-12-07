/* Voor wie: glas dat meebeweegt met de muis, een horizontale strook met omgevingen en de zelfcheck.
   Algemene beweging (kop, verschijnen, gloed, oplichtende woorden, subnavigatie) komt uit ../home.js. */
(() => {
  const motionOk = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const header = document.querySelector("[data-header]");

  const renders = [];
  let queued = false;
  const update = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      renders.forEach((fn) => fn());
    });
  };

  /* Opening: het licht en de glazen kaarten bewegen mee met de muis, het paneel zakt licht weg bij scrollen */
  const hero = document.querySelector("[data-vw-hero]");
  if (hero && motionOk) {
    if (finePointer) {
      let tx = 0;
      let ty = 0;
      let cx = 0;
      let cy = 0;
      let raf = 0;
      const step = () => {
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        hero.style.setProperty("--px", cx.toFixed(3));
        hero.style.setProperty("--py", cy.toFixed(3));
        raf = Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(step) : 0;
      };
      hero.addEventListener("pointermove", (event) => {
        const r = hero.getBoundingClientRect();
        tx = (event.clientX - r.left) / r.width - 0.5;
        ty = (event.clientY - r.top) / r.height - 0.5;
        if (!raf) raf = requestAnimationFrame(step);
      });
      hero.addEventListener("pointerleave", () => {
        tx = 0;
        ty = 0;
        if (!raf) raf = requestAnimationFrame(step);
      });
    }
    renders.push(() => {
      const r = hero.getBoundingClientRect();
      const hs = clamp(-r.top / Math.max(r.height, 1));
      hero.style.setProperty("--hs", hs.toFixed(3));
    });
  }

  /* Omgevingen: tijdens het scrollen schuiven de kaarten horizontaal voorbij */
  const omg = document.querySelector("[data-hscroll]");
  if (omg) {
    const track = omg.querySelector("[data-htrack]");
    const cards = [...track.children];
    let distance = 0;
    let pad = 0;
    let pinned = false;

    const measure = () => {
      pinned = motionOk && window.innerWidth > 700;
      omg.classList.toggle("is-pinned", pinned);
      if (!pinned) {
        omg.style.height = "";
        track.style.setProperty("--hx", "0");
        cards.forEach((card) => card.style.setProperty("--f", "1"));
        return;
      }
      distance = Math.max(track.scrollWidth - window.innerWidth, 0);
      const headerH = header ? header.offsetHeight : 0;
      pad = parseFloat(getComputedStyle(omg).paddingTop) || 0;
      omg.style.height = `${Math.round(distance + window.innerHeight - headerH + pad)}px`;
    };

    renders.push(() => {
      if (!pinned) return;
      const headerH = header ? header.offsetHeight : 0;
      // Een vastgezet element verschuift zijn eigen offsetTop; reken daarom vanaf de sectie zelf
      const start = omg.getBoundingClientRect().top + pad - headerH;
      const p = clamp(-start / Math.max(distance, 1));
      track.style.setProperty("--hx", (p * distance).toFixed(1));
      omg.style.setProperty("--hp", p.toFixed(3));
      // De kaart die het dichtst bij het midden staat is het grootst
      const mid = window.innerWidth / 2;
      cards.forEach((card) => {
        const b = card.getBoundingClientRect();
        const d = Math.abs(b.left + b.width / 2 - mid) / (window.innerWidth * 0.6);
        card.style.setProperty("--f", (1 - clamp(d)).toFixed(3));
      });
    });

    measure();
    window.addEventListener("resize", () => { measure(); update(); });
    window.addEventListener("load", () => { measure(); update(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); update(); });
  }

  /* Zelfcheck: vijf vragen, alleen in de browser beantwoord */
  const check = document.querySelector("[data-check]");
  if (check) {
    const rows = [...check.querySelectorAll(".q-row")];
    const result = check.querySelector("[data-check-result]");
    const liquid = check.querySelector("[data-liquid]");
    const clearEl = check.querySelector("[data-check-clear]");
    const msg = check.querySelector("[data-check-msg]");
    const cta = check.querySelector("[data-check-cta]");
    const total = rows.length;

    const evaluate = () => {
      let answered = 0;
      let clear = 0;
      rows.forEach((row) => {
        const picked = row.querySelector("input:checked");
        const seg = row.querySelector(".seg");
        seg.classList.toggle("is-ja", !!picked && picked.value === "ja");
        seg.classList.toggle("is-nee", !!picked && picked.value === "nee");
        row.classList.toggle("is-answered", !!picked);
        if (picked) {
          answered += 1;
          if (picked.value === "ja") clear += 1;
        }
      });
      const unclear = answered - clear;
      liquid.style.setProperty("--lv", (clear / total).toFixed(3));
      clearEl.textContent = String(clear);
      result.classList.toggle("is-warn", unclear >= 2);

      let text;
      if (answered === 0) {
        text = "Beantwoord de vijf vragen voor jezelf. Er wordt niets opgeslagen of verstuurd.";
      } else if (unclear >= 2) {
        text = "Meerdere onduidelijke antwoorden. Dat is vaak een sterker startpunt dan een directe certificeringsambitie: begin met overzicht.";
      } else if (answered < total) {
        const left = total - answered;
        text = `Nog ${left} ${left === 1 ? "vraag" : "vragen"} te gaan.`;
      } else if (unclear === 1) {
        text = "Bijna alles is helder. In een kennismaking bespreken we of het ook aantoonbaar is.";
      } else {
        text = "Alles lijkt helder. In een kennismaking toetsen we of het ook aantoonbaar werkt.";
      }
      if (msg.textContent !== text) msg.textContent = text;
      cta.hidden = unclear < 2;
    };

    rows.forEach((row) => {
      const seg = row.querySelector(".seg");
      row.querySelectorAll("input").forEach((input) => {
        input.addEventListener("change", () => {
          if (motionOk) {
            seg.classList.remove("is-moving");
            void seg.offsetWidth;
            seg.classList.add("is-moving");
          }
          evaluate();
        });
        // Zichtbare focus bij toetsenbordbediening
        input.addEventListener("focus", () => {
          if (input.matches(":focus-visible")) input.parentElement.classList.add("is-focus");
        });
        input.addEventListener("blur", () => input.parentElement.classList.remove("is-focus"));
      });
    });
    evaluate();
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
