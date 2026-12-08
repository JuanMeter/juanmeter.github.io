/* Meterwise homepage: kop, menu, letteranimatie, scroll-gestuurde opening,
   aanpak-voortgang, kanteling bij aanwijzen en verschijnende secties. */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const motionOk = !reduceMotion.matches;
  if (motionOk) root.classList.add("motion-ok");

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  const header = document.querySelector("[data-header]");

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

  /* Kop: letters splitsen voor de animatie; schermlezers lezen de gewone tekst */
  const title = document.querySelector("[data-split]");
  if (title) {
    title.setAttribute("aria-label", title.textContent.replace(/\s+/g, " ").trim());
    let index = 0;
    for (const line of title.querySelectorAll(".line")) {
      const words = line.textContent.trim().split(/\s+/);
      line.textContent = "";
      line.setAttribute("aria-hidden", "true");
      words.forEach((word, w) => {
        const wordEl = document.createElement("span");
        wordEl.className = "word";
        for (const char of word) {
          const ch = document.createElement("span");
          ch.className = char === "." ? "ch dot" : "ch";
          ch.style.setProperty("--ci", String(index++));
          ch.textContent = char;
          wordEl.appendChild(ch);
        }
        line.appendChild(wordEl);
        if (w < words.length - 1) line.appendChild(document.createTextNode(" "));
      });
    }
  }

  /* Intro: tekst en telefoon komen gefaseerd binnen */
  const start = () => requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add("is-loaded")));
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))]).then(start);
  } else {
    start();
  }

  /* Opening: vastgezet terwijl je scrolt; kaarten komen één voor één binnen */
  const hero = document.querySelector("[data-hero]");
  const stage = document.querySelector("[data-stage]");
  const inner = document.querySelector("[data-stage-inner]");
  const gaugeCard = document.querySelector("[data-gauge]");
  const cards = [...document.querySelectorAll("[data-card]")];
  const chart = document.querySelector(".card-chart");
  const cue = document.querySelector("[data-scroll-cue]");
  const cycleBar = document.querySelector("[data-cycle-bar]");
  const chartBars = [...document.querySelectorAll(".bars span")];
  const foundEls = [...document.querySelectorAll("[data-found]")];
  const openEls = [...document.querySelectorAll("[data-open]")];
  const gaugeRead = document.querySelector("[data-gauge-read]");
  const gaugeName = document.querySelector("[data-gauge-name]");
  const gaugeLine = document.querySelector("[data-gauge-line]");
  const gaugeSteps = [...document.querySelectorAll("[data-gauge-step]")];
  const phases = [
    { name: "Meterwise Insight", line: "Weet waar je staat.", open: 3, h: "46%" },
    { name: "Meterwise Control", line: "Krijg grip op AI.", open: 2, h: "64%" },
    { name: "Meterwise Advisory", line: "Maak verantwoord AI-gebruik onderdeel van je organisatie.", open: 1, h: "84%" }
  ];
  let currentPhase = -1;
  // De naald zwaait pas uit zodra de meter helemaal in beeld is
  let gaugeArmed = !motionOk;

  const setGauge = (value) => {
    if (!gaugeCard) return;
    const v = gaugeArmed ? value : 0;
    gaugeCard.style.setProperty("--v", v.toFixed(3));
    for (let i = 0; i < 3; i += 1) gaugeCard.style.setProperty(`--f${i + 1}`, clamp(v * 3 - i).toFixed(3));
    const phase = value < 1 / 3 ? 0 : value < 2 / 3 ? 1 : 2;
    if (phase === currentPhase) return;
    const first = currentPhase === -1;
    currentPhase = phase;
    const state = phases[phase];
    gaugeCard.dataset.phase = String(phase);
    gaugeSteps.forEach((step, i) => {
      step.classList.toggle("is-done", i < phase);
      step.classList.toggle("is-active", i === phase);
    });
    if (gaugeName) gaugeName.textContent = state.name;
    if (gaugeLine) gaugeLine.textContent = state.line;
    if (gaugeRead && !first && motionOk) {
      gaugeRead.classList.remove("swap");
      void gaugeRead.offsetWidth;
      gaugeRead.classList.add("swap");
    }
    for (const el of openEls) el.textContent = String(state.open);
    if (cycleBar) cycleBar.style.setProperty("--h", state.h);
  };

  // Onderdelen van de opening die tijdens het scrollen verschuiven
  const copyTag = document.querySelector(".hero-copy .tag");
  const copyTitle = document.querySelector(".hero-title");
  const copyLead = document.querySelector(".hero-lead");
  const copyActions = document.querySelector(".hero-copy .hero-actions");
  const scene = document.querySelector("[data-scene]");
  let plan = null;
  const secondButton = document.querySelector(".hero-copy .hero-actions .pill-button:not(.dark)");
  let narrowNow = window.innerWidth < 700;

  const measure = () => {
    if (!stage || !inner || !motionOk || !copyTitle || !scene) return;
    const parts = [copyTag, copyTitle, copyLead, copyActions, scene].filter(Boolean);
    const saved = parts.map((el) => el.style.transform);
    parts.forEach((el) => { el.style.transform = "none"; });
    const narrow = window.innerWidth < 700;
    const base = inner.getBoundingClientRect().top;
    const top = (el) => el.getBoundingClientRect().top - base;
    const available = stage.clientHeight - (base - stage.getBoundingClientRect().top);

    // Beginstand: op hoge schermen staat de tekst iets boven het midden van het vlak
    // in plaats van bovenaan, zodat de onderste helft niet leeg oogt.
    inner.style.paddingTop = "";
    let extraPad = 0;
    if (!narrow && copyActions) {
      const pad = parseFloat(getComputedStyle(inner).paddingTop) || 0;
      const copyH = top(copyActions) + copyActions.offsetHeight - pad;
      const centred = Math.round((available - copyH) / 2 - 32);
      if (centred > pad) {
        extraPad = centred - pad;
        inner.style.paddingTop = `${centred}px`;
      }
    }

    const scale = narrow ? 0.72 : 0.6;
    const titleTop = top(copyTitle);
    const titleH = copyTitle.offsetHeight;
    const startTop = copyTag ? top(copyTag) : titleTop;
    // De eindstand rekent vanaf de gewone bovenmarge, niet vanaf de extra ruimte
    const finalStart = startTop - extraPad;
    const firstButton = copyActions ? copyActions.querySelector(".pill-button") : null;
    const actionsH = copyActions ? (narrow && firstButton ? firstButton.offsetHeight : copyActions.offsetHeight) : 0;
    const titleBottom = finalStart + titleH * scale;
    const leadH = copyLead ? copyLead.offsetHeight : 0;

    // Eindstand: kop klein, knoppen en scène eronder. Op hogere schermen blijft de
    // introtekst staan en komt de rest van de ruimte boven en onder, zodat het vlak
    // niet half leeg blijft.
    const sceneH = scene.offsetHeight;
    const bottomRoom = narrow ? 28 : 44;
    const layout = (withLead, grow = 1) => {
      const leadTop = titleBottom + 16;
      const actionsTop = withLead ? leadTop + leadH + 24 : titleBottom + (narrow ? 26 : 18);
      const sceneTop = actionsTop + actionsH + (narrow ? 28 : 36);
      return { leadTop, actionsTop, sceneTop, free: available - (sceneTop + sceneH * grow) - bottomRoom };
    };
    let final = layout(false);
    const keepLead = Boolean(copyLead) && !narrow && final.free >= leadH + 40;
    if (keepLead) final = layout(true);
    // Op grote, hoge schermen groeit de scène iets mee (hooguit 12%)
    // en houdt aan de zijkanten minstens 24px ruimte tot de rand van het vlak.
    const halfW = scene.offsetWidth / 2;
    const reach = [...scene.querySelectorAll("[data-card], [data-gauge]")].reduce((max, el) =>
      Math.max(max, Math.abs(el.offsetLeft - halfW), Math.abs(el.offsetLeft + el.offsetWidth - halfW)), halfW);
    const sideRoom = (stage.clientWidth / 2 - 24) / reach;
    const grow = window.innerWidth >= 1200
      ? Math.min(1.12, sideRoom, Math.max(1, 1 + (final.free - 120) / 900))
      : 1;
    if (grow > 1) final = layout(keepLead, grow);
    const shift = Math.max(0, final.free / 2);
    plan = {
      scale,
      keepLead,
      grow,
      title: finalStart + shift - titleTop,
      lead: copyLead ? (keepLead ? final.leadTop + shift - top(copyLead) : -(top(copyLead) - startTop) * 0.4) : 0,
      actions: copyActions ? final.actionsTop + shift - top(copyActions) : 0,
      scene: final.sceneTop + shift - top(scene)
    };
    parts.forEach((el, i) => { el.style.transform = saved[i]; });
  };

  const renderHero = () => {
    if (!hero) return;
    if (!motionOk) {
      setGauge(0.92);
      for (const el of foundEls) el.textContent = "12";
      return;
    }
    const rect = hero.getBoundingClientRect();
    const headerH = header ? header.offsetHeight : 0;
    const total = hero.offsetHeight - (window.innerHeight - headerH);
    const p = clamp((headerH - rect.top) / Math.max(total, 1));

    // De kop wordt kleiner en schuift omhoog, de telefoon komt helemaal in beeld
    const lift = ease(clamp(p / 0.4));
    if (plan) {
      copyTitle.style.transform = `translate3d(0, ${(plan.title * lift).toFixed(1)}px, 0) scale(${(1 - (1 - plan.scale) * lift).toFixed(4)})`;
      if (copyActions) copyActions.style.transform = `translate3d(0, ${(plan.actions * lift).toFixed(1)}px, 0)`;
      if (copyLead) {
        copyLead.style.transform = `translate3d(0, ${(plan.lead * lift).toFixed(1)}px, 0)`;
        copyLead.style.opacity = lift > 0 && !plan.keepLead ? String(clamp(1 - lift * 1.6)) : "";
      }
      if (copyTag) copyTag.style.opacity = lift > 0 ? String(clamp(1 - lift * 2.2)) : "";
      if (secondButton) secondButton.style.opacity = narrowNow && lift > 0 ? String(clamp(1 - lift * 2)) : "";
      scene.style.transformOrigin = "50% 0";
      scene.style.transform = `translate3d(0, ${(plan.scene * lift).toFixed(1)}px, 0) scale(${(1 + (plan.grow - 1) * lift).toFixed(4)})`;
    }
    if (gaugeCard) {
      gaugeCard.style.transform = `translate3d(0, ${((1 - lift) * 40).toFixed(1)}px, 0)`;
      // De meter komt binnen met de eerste kaarten; daarna zwaait de naald uit
      const gt = ease(clamp((p - 0.02) / 0.18));
      gaugeCard.style.setProperty("--t", gt.toFixed(3));
      gaugeCard.classList.toggle("is-done", gt >= 0.999);
      if (gt > 0.85) gaugeArmed = true;
      else if (gt < 0.05) gaugeArmed = false;
    }

    // Kaarten: elk een eigen moment
    for (const card of cards) {
      const s = Number(card.dataset.start) || 0;
      const t = ease(clamp((p - s) / 0.16));
      card.style.setProperty("--t", t.toFixed(3));
      card.classList.toggle("is-done", t >= 0.999);
    }

    // Grafiek groeit mee met zijn kaart
    const bt = chart ? Number(chart.style.getPropertyValue("--t")) || 0 : 1;
    for (const bar of chartBars) bar.style.setProperty("--bt", bt.toFixed(3));

    // Meter loopt op van Insight via Control naar Advisory; meer systemen in kaart
    const found = Math.round(4 + 8 * clamp((p - 0.3) / 0.4));
    for (const el of foundEls) el.textContent = String(found);
    setGauge(0.08 + 0.84 * clamp((p - 0.23) / 0.7));

    if (cue) cue.style.opacity = String(1 - clamp(p / 0.06));
  };

  /* Aanpak: voortgangslijn en actieve stappen */
  const steps = document.querySelector("[data-steps]");
  const rail = steps ? steps.querySelector("[data-rail-fill]") : null;
  const stepCards = steps ? [...steps.querySelectorAll("[data-step]")] : [];
  const renderSteps = () => {
    if (!steps) return;
    const rect = steps.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = motionOk ? clamp((vh * 0.85 - rect.top) / (rect.height * 0.9)) : 1;
    if (rail) rail.style.setProperty("--rail", p.toFixed(3));
    stepCards.forEach((card, i) => card.classList.toggle("is-active", p >= [0.02, 0.5, 0.98][i]));
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
      renderHero();
      renderSteps();
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { narrowNow = window.innerWidth < 700; measure(); onScroll(); });
  window.addEventListener("load", () => { measure(); onScroll(); });
  measure();
  onScroll();

  /* Kanteling bij aanwijzen met de muis */
  if (motionOk && finePointer.matches) {
    for (const el of document.querySelectorAll("[data-tilt]")) {
      el.addEventListener("pointermove", (event) => {
        const r = el.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width - 0.5;
        const y = (event.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-4px)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      });
    }
  }

  /* Doorlopende band: lijst verdubbelen voor een naadloze lus */
  const track = document.querySelector("[data-marquee] .marquee-track");
  if (track && motionOk) {
    for (const item of [...track.children]) {
      const copy = item.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    }
  }

  /* Secties verschijnen zodra ze in beeld komen */
  const revealables = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && motionOk) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      }
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.15 });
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

  /* Subnavigatie: actieve sectie markeren tijdens het scrollen */
  const subnav = document.querySelector("[data-subnav]");
  if (subnav && "IntersectionObserver" in window) {
    const links = [...subnav.querySelectorAll('a[href^="#"]')];
    const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute("aria-current"));
        const link = byId.get(entry.target.id);
        if (link) link.setAttribute("aria-current", "true");
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("[data-spy]").forEach((section) => spy.observe(section));
  }

  /* Reactieve vlakken: gloed en rand volgen de cursor, het beeld beweegt mee */
  if (motionOk && finePointer.matches) {
    for (const el of document.querySelectorAll("[data-glow]")) {
      const edge = document.createElement("span");
      edge.className = "edge";
      edge.setAttribute("aria-hidden", "true");
      el.appendChild(edge);
      let frame = 0;
      el.addEventListener("pointermove", (event) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const x = event.clientX - r.left;
          const y = event.clientY - r.top;
          el.style.setProperty("--mx", `${x.toFixed(0)}px`);
          el.style.setProperty("--my", `${y.toFixed(0)}px`);
          el.style.setProperty("--px", (x / r.width - 0.5).toFixed(3));
          el.style.setProperty("--py", (y / r.height - 0.5).toFixed(3));
          el.classList.add("is-hover");
        });
      });
      el.addEventListener("pointerleave", () => {
        cancelAnimationFrame(frame);
        el.classList.remove("is-hover");
        el.style.setProperty("--px", "0");
        el.style.setProperty("--py", "0");
      });
    }
  }

  /* Koppen die woord voor woord oplichten tijdens het scrollen */
  const fills = [...document.querySelectorAll("[data-fill]")].map((heading) => {
    const words = [];
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          for (const part of parts) {
            if (!part) continue;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              const span = document.createElement("span");
              span.className = "fw";
              span.textContent = part;
              words.push(span);
              frag.appendChild(span);
            }
          }
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      }
    };
    walk(heading);
    if (!motionOk) words.forEach((w) => w.classList.add("on"));
    return { heading, words };
  });
  const renderFills = () => {
    if (!motionOk) return;
    const vh = window.innerHeight;
    for (const { heading, words } of fills) {
      const top = heading.getBoundingClientRect().top;
      const p = clamp((vh * 0.88 - top) / (vh * 0.45));
      const lit = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < lit));
    }
  };

  /* Route: actieve stap, voortgangslijn en meter */
  const journey = document.querySelector("[data-journey-steps]");
  const jsteps = journey ? [...journey.querySelectorAll("[data-jstep]")] : [];
  const meterSegs = [...document.querySelectorAll("[data-meter-seg]")];
  const meterNum = document.querySelector("[data-meter-num]");
  const meterName = document.querySelector("[data-meter-name]");
  const meterCenter = meterNum ? meterNum.parentElement : null;
  const SEG = 172;
  let activeStep = -1;
  const renderJourney = () => {
    if (!journey) return;
    const vh = window.innerHeight;
    const rect = journey.getBoundingClientRect();
    const p = motionOk ? clamp((vh * 0.55 - rect.top) / Math.max(rect.height - vh * 0.25, 1)) : 1;
    journey.style.setProperty("--jp", p.toFixed(3));
    meterSegs.forEach((seg, i) => {
      const f = clamp(p * 3 - i);
      seg.style.strokeDasharray = `${(SEG * f).toFixed(1)} 578`;
      seg.style.opacity = f > 0.02 ? "1" : "0";
    });
    let best = 0;
    let bestDist = Infinity;
    jsteps.forEach((step, i) => {
      const r = step.getBoundingClientRect();
      const dist = Math.abs(r.top + r.height / 2 - vh * 0.5);
      if (dist < bestDist) { bestDist = dist; best = i; }
      step.classList.toggle("is-reached", r.top < vh * 0.62 || !motionOk);
    });
    jsteps.forEach((step, i) => step.classList.toggle("is-active", i === best));
    if (best !== activeStep && meterNum && meterName) {
      activeStep = best;
      meterNum.textContent = String(best + 1).padStart(2, "0");
      meterName.textContent = jsteps[best].dataset.name || "";
      if (meterCenter && motionOk) {
        meterCenter.classList.remove("swap");
        void meterCenter.offsetWidth;
        meterCenter.classList.add("swap");
      }
    }
  };
  if (fills.length || journey) {
    let busy = false;
    const update = () => {
      if (busy) return;
      busy = true;
      requestAnimationFrame(() => {
        busy = false;
        renderFills();
        renderJourney();
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* Opening (diensten, aanpak): onderdelen vallen in het vlak, als in water */
  const dropStage = document.querySelector("[data-drop-stage]");
  if (dropStage && motionOk && typeof Element.prototype.animate === "function") {
    const words = [...dropStage.querySelectorAll(".hero-title .word")];
    // Eerst het label, dan de kop woord voor woord, daarna de rest in de volgorde van de pagina
    const order = [
      ...dropStage.querySelectorAll(".tag[data-drop]"),
      ...words,
      ...[...dropStage.querySelectorAll("[data-drop]")].filter((el) => !el.classList.contains("tag"))
    ];
    const rand = (min, max) => min + Math.random() * (max - min);

    // Vallen met zwaartekracht, afremmen in 'water', dan gedempt nadeinen
    const frames = (y0, r0, sway, heavy) => {
      const fall = 0.38 + Math.min(Math.abs(y0) / 1700, 0.34);
      const settle = heavy ? 1.5 : 1.15;
      const total = fall + settle;
      const speed = (2 * Math.abs(y0)) / fall;
      const after = Math.min(speed * (heavy ? 0.1 : 0.075), heavy ? 360 : 240);
      const w = heavy ? 8.5 : 10.5;
      const z = 0.3;
      const wd = w * Math.sqrt(1 - z * z);
      const list = [];
      const steps = 44;
      for (let i = 0; i <= steps; i++) {
        const t = (total * i) / steps;
        let y;
        let r;
        let x;
        if (t <= fall) {
          const u = t / fall;
          y = y0 * (1 - u * u);
          r = r0 * (1 - 0.25 * u);
          x = sway * Math.sin(u * Math.PI);
        } else {
          const k = t - fall;
          const decay = Math.exp(-z * w * k);
          y = (after / wd) * decay * Math.sin(wd * k);
          r = r0 * 0.75 * decay * Math.cos(wd * k);
          x = sway * 0.35 * decay * Math.sin(wd * k * 0.6);
        }
        if (i === steps) { y = 0; r = 0; x = 0; }
        list.push({
          offset: i / steps,
          transform: `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(2)}deg)`,
          visibility: "visible",
          opacity: 1
        });
      }
      return { list, duration: total * 1000 };
    };

    const run = () => {
      const stageTop = dropStage.getBoundingClientRect().top;
      let delay = 120;
      order.forEach((el, index) => {
        const heavy = el.getAttribute("data-drop") === "heavy";
        const isWord = el.classList.contains("word");
        const r = el.getBoundingClientRect();
        const y0 = -(r.top - stageTop + r.height + 40);
        const r0 = rand(5, heavy ? 10 : 14) * (Math.random() < 0.5 ? -1 : 1);
        const sway = rand(-18, 18);
        const { list, duration } = frames(y0, r0, sway, heavy);
        el.animate(list, { duration, delay, easing: "linear", fill: "both" });
        delay += isWord ? 70 : heavy ? 170 : 110;
        if (index === words.length) delay += 60;
      });
    };

    const ready = document.fonts && document.fonts.ready
      ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))])
      : Promise.resolve();
    ready.then(() => requestAnimationFrame(run));
  }

  /* Productvlakken: diepte tijdens het scrollen */
  const panels = [...document.querySelectorAll(".product[data-glow]")];
  if (panels.length && motionOk) {
    let queued = false;
    const depth = () => {
      queued = false;
      const vh = window.innerHeight;
      for (const panel of panels) {
        const r = panel.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const sp = clamp((vh - r.top) / (vh + r.height)) - 0.5;
        panel.style.setProperty("--sp", sp.toFixed(3));
      }
    };
    window.addEventListener("scroll", () => {
      if (!queued) { queued = true; requestAnimationFrame(depth); }
    }, { passive: true });
    depth();
  }

  /* Overgang: gestapelde kaarten worden schermvullend, AI-tools gaan van verspreid naar geordend */
  const deck = document.querySelector("[data-deck]");
  if (deck) {
    const field = deck.querySelector("[data-deck-field]");
    const tiles = [...deck.querySelectorAll("[data-tile]")];
    const lineA = deck.querySelector("[data-deck-a]");
    const lineB = deck.querySelector("[data-deck-b]");
    const scatter = [
      [0.04, 0.08, -12, 0.92], [0.55, 0.0, 9, 1], [0.88, 0.32, -7, 0.86], [0.3, 0.42, 14, 0.95],
      [0.0, 0.74, 8, 0.88], [0.62, 0.68, -14, 1], [0.94, 0.94, 11, 0.84], [0.36, 0.98, -6, 0.9]
    ];
    const smooth = (t) => t * t * (3 - 2 * t);
    let layout = null;
    let progress = 0;
    let visible = false;
    let raf = 0;

    const measureDeck = () => {
      if (!field) return;
      const W = field.offsetWidth;
      const H = field.offsetHeight;
      const gap = W > 500 ? 16 : 8;
      const tw = Math.min(132, (W - 3 * gap) / 4);
      const th = Math.round(tw * 0.88);
      const gridW = 4 * tw + 3 * gap;
      const gridH = 2 * th + gap;
      layout = { W, H, gap, tw, th, ox: (W - gridW) / 2, oy: (H - gridH) / 2 };
      deck.style.setProperty("--tw", `${tw.toFixed(0)}px`);
      deck.style.setProperty("--th", `${th}px`);
    };

    const paintTiles = (g, time) => {
      if (!layout) return;
      const { W, H, gap, tw, th, ox, oy } = layout;
      tiles.forEach((tile, i) => {
        const [fx, fy, rot, sc] = scatter[i % scatter.length];
        const bob = motionOk ? Math.sin(time / 900 + i * 1.7) * 9 * (1 - g) : 0;
        const sx = fx * (W - tw);
        const sy = fy * (H - th) + bob;
        const tx = ox + (i % 4) * (tw + gap);
        const ty = oy + Math.floor(i / 4) * (th + gap);
        const x = sx + (tx - sx) * g;
        const y = sy + (ty - sy) * g;
        const r = rot * (1 - g);
        const scale = sc + (1 - sc) * g;
        tile.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${r.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      });
    };

    const renderDeck = (time = performance.now()) => {
      const vh = window.innerHeight;
      const rect = deck.getBoundingClientRect();
      const p = motionOk ? clamp(-rect.top / Math.max(deck.offsetHeight - vh, 1)) : 1;
      progress = p;
      const e = ease(clamp(p / 0.2));
      const o = clamp((p - 0.615) / 0.385);
      deck.style.setProperty("--e", e.toFixed(4));
      deck.style.setProperty("--o", o.toFixed(4));
      const g = smooth(clamp((p - 0.34) / 0.16));
      paintTiles(g, time);
      tiles.forEach((tile, i) => tile.style.setProperty("--k", p > 0.5 + i * 0.012 || !motionOk ? "1" : "0"));
      if (lineA && lineB) {
        const aIn = clamp((p - 0.08) / 0.1);
        const aOut = clamp((p - 0.34) / 0.08);
        const a = aIn * (1 - aOut);
        const b = clamp((p - 0.44) / 0.08);
        lineA.style.opacity = motionOk ? a.toFixed(3) : "0";
        lineA.style.transform = `translateY(${((1 - aIn) * 30 - aOut * 30).toFixed(1)}px)`;
        lineB.style.opacity = motionOk ? b.toFixed(3) : "1";
        lineB.style.transform = `translateY(${((1 - b) * 30).toFixed(1)}px)`;
      }
    };

    const loop = (time) => {
      raf = 0;
      if (!visible) return;
      renderDeck(time);
      if (progress < 0.5) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && motionOk) raf = requestAnimationFrame(loop);
    };

    measureDeck();
    renderDeck();
    if (motionOk) {
      new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) kick();
      }).observe(deck);
      window.addEventListener("scroll", () => { renderDeck(); kick(); }, { passive: true });
    }
    window.addEventListener("resize", () => { measureDeck(); renderDeck(); });
  }

  /* Afsluiting: vanuit de vraag splitsen twee lijnen zich naar de twee routes */
  const routes = document.querySelector("[data-routes]");
  if (routes) {
    const ctaCard = routes.closest(".cta-card");
    const fork = routes.querySelector("[data-fork]");
    const routeCards = [...routes.querySelectorAll("[data-route]")];
    const keys = routeCards.map((card) => card.dataset.route);
    const part = (cls, key) => (fork ? fork.querySelector(`.${cls}.r-${key}`) : null);
    const node = fork ? fork.querySelector(".fork-node") : null;
    let lengths = [];

    const buildFork = () => {
      if (!fork || fork.getBoundingClientRect().width === 0) return;
      const fr = fork.getBoundingClientRect();
      const w = fr.width;
      const h = fr.height;
      const mid = w / 2;
      fork.setAttribute("viewBox", `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
      if (node) { node.setAttribute("cx", mid.toFixed(1)); node.setAttribute("cy", "5"); }
      lengths = keys.map((key, i) => {
        const r = routeCards[i].getBoundingClientRect();
        const x = r.left + r.width / 2 - fr.left;
        const d = `M${mid.toFixed(1)} 5 C${mid.toFixed(1)} ${(h * 0.62).toFixed(1)} ${x.toFixed(1)} ${(h * 0.3).toFixed(1)} ${x.toFixed(1)} ${(h - 2).toFixed(1)}`;
        const line = part("fork-line", key);
        const flow = part("fork-flow", key);
        const end = part("fork-end", key);
        if (flow) flow.setAttribute("d", d);
        if (end) { end.setAttribute("cx", x.toFixed(1)); end.setAttribute("cy", (h - 2).toFixed(1)); }
        if (!line) return 0;
        line.setAttribute("d", d);
        const length = line.getTotalLength();
        line.style.strokeDasharray = `${length.toFixed(1)} ${length.toFixed(1)}`;
        return length;
      });
    };

    const renderRoutes = () => {
      const vh = window.innerHeight;
      const top = routes.getBoundingClientRect().top;
      let q = motionOk ? clamp((vh * 0.95 - top) / (vh * 0.42)) : 1;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) q = 1;
      const f = ease(clamp(q / 0.7));
      keys.forEach((key, i) => {
        const line = part("fork-line", key);
        if (line && lengths[i]) line.style.strokeDashoffset = (lengths[i] * (1 - f)).toFixed(1);
      });
      routes.classList.toggle("is-drawn", f >= 0.999);
      // Een kaart komt binnen zodra de lijn hem bereikt (of, onder elkaar op mobiel, zodra hij in beeld is)
      const forkShown = fork && fork.getBoundingClientRect().height > 0;
      routeCards.forEach((card) => {
        const inView = card.getBoundingClientRect().top < vh * 0.9;
        card.classList.toggle("is-on", q >= 1 || (inView && (!forkShown || f > 0.8)));
      });
    };

    // De gekozen route licht op in de kop, de lijn en de achtergrond
    const setFocus = (key) => {
      if (!ctaCard) return;
      if (key) ctaCard.dataset.focus = key;
      else delete ctaCard.dataset.focus;
    };
    for (const card of routeCards) {
      card.addEventListener("pointerenter", (event) => { if (event.pointerType !== "touch") setFocus(card.dataset.route); });
      card.addEventListener("pointerleave", () => setFocus(null));
      card.addEventListener("focusin", () => setFocus(card.dataset.route));
      card.addEventListener("focusout", () => setFocus(null));
    }

    let routeTick = false;
    const onRoutes = () => {
      if (routeTick) return;
      routeTick = true;
      requestAnimationFrame(() => { routeTick = false; renderRoutes(); });
    };
    buildFork();
    renderRoutes();
    window.addEventListener("scroll", onRoutes, { passive: true });
    window.addEventListener("resize", () => { buildFork(); renderRoutes(); });
    window.addEventListener("load", () => { buildFork(); renderRoutes(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { buildFork(); renderRoutes(); });
  }

  /* Jaartal */
  for (const el of document.querySelectorAll("[data-year]")) {
    el.textContent = String(new Date().getFullYear());
  }
})();
