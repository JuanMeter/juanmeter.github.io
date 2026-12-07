/* Aanpakpagina: werkwijze-meter, domeinkaart, bewijstrap en roadmap.
   Algemene beweging (kop, vallende opening, gloed, oplichtende woorden, subnavigatie) komt uit ../home.js. */
(() => {
  const motionOk = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const pad = (n) => String(n).padStart(2, "0");
  const toneOf = (el) => [...el.classList].find((c) => c.startsWith("c-")) || "";
  const swap = (el) => {
    if (!el || !motionOk) return;
    el.classList.remove("swap");
    void el.offsetWidth;
    el.classList.add("swap");
  };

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

  /* Opening: losse signalen zweven rond en landen tijdens het scrollen netjes in een raster */
  const hero = document.querySelector("[data-untangle]");
  const vis = hero ? hero.querySelector("[data-untangle-vis]") : null;
  if (hero && vis) {
    const header = document.querySelector("[data-header]");
    const cue = hero.querySelector("[data-ut-cue]");
    const allChips = [...vis.querySelectorAll("[data-ut-chip]")];
    // Startplekken verspreid over het vlak: [x, y, draaiing], x en y als fractie van de vrije ruimte
    const scatterWide = [[0.04, 0.12, -9], [0.3, 0.7, 7], [0.5, 0.02, -6], [0.7, 0.62, 8], [0.92, 0.14, -5], [0.12, 0.88, 5]];
    const scatterNarrow = [[0.0, 0.06, -8], [1.0, 0.22, 7], [0.06, 0.78, 6], [0.96, 0.92, -6]];
    const GAP = 14;
    let W = 0;
    let H = 0;
    let cw = 230;
    let chips = [];
    let s = motionOk ? 0 : 1;
    let visible = true;
    let raf = 0;

    // Landen met een klein beetje doorveren
    const land = (t) => {
      const c1 = 1.25;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };

    const measure = () => {
      W = vis.clientWidth;
      H = vis.clientHeight;
      chips = allChips.filter((chip) => chip.offsetParent !== null);
      const cols = W < 560 ? 2 : 3;
      cw = Math.min(240, (W - GAP * (cols - 1)) / cols);
      vis.style.setProperty("--cw", `${cw.toFixed(1)}px`);
      vis.classList.add("is-ready");
    };

    const draw = (time) => {
      const n = chips.length;
      const cols = W < 560 ? 2 : 3;
      const rows = Math.ceil(n / cols);
      const scatter = W < 560 ? scatterNarrow : scatterWide;
      chips.forEach((chip, i) => {
        const ch = chip.offsetHeight;
        const gridW = cols * cw + (cols - 1) * GAP;
        const gridH = rows * ch + (rows - 1) * GAP;
        const ex = (W - gridW) / 2 + (i % cols) * (cw + GAP);
        const ey = (H - gridH) / 2 + Math.floor(i / cols) * (ch + GAP);
        const [fx, fy, rot] = scatter[i] || scatter[0];
        const sx = fx * Math.max(W - cw, 0);
        const sy = fy * Math.max(H - ch, 0);
        const c = clamp((s - 0.06 - i * 0.08) / 0.38);
        const e = c >= 1 ? 1 : land(c);
        const bob = motionOk ? Math.sin(time / 950 + i * 1.7) * 6 * (1 - c) : 0;
        const x = sx + (ex - sx) * e;
        const y = sy + (ey - sy) * e + bob;
        chip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(rot * (1 - Math.min(e, 1))).toFixed(2)}deg)`;
        chip.classList.toggle("is-placed", c >= 1);
      });
    };

    const progress = () => {
      if (!motionOk) return 1;
      const rect = hero.getBoundingClientRect();
      const headerH = header ? header.offsetHeight : 0;
      const total = hero.offsetHeight - (window.innerHeight - headerH);
      return clamp(clamp((headerH - rect.top) / Math.max(total, 1)) / 0.85);
    };

    const loop = (time) => {
      raf = 0;
      s = progress();
      if (cue) cue.style.opacity = String(1 - clamp(s / 0.08));
      draw(time);
      if (visible && motionOk) raf = requestAnimationFrame(loop);
    };

    measure();
    draw(performance.now());
    window.addEventListener("resize", () => { measure(); draw(performance.now()); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); draw(performance.now()); });
    if (motionOk) {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible && !raf) raf = requestAnimationFrame(loop);
        }).observe(hero);
      }
      raf = requestAnimationFrame(loop);
    }
  }

  /* Werkwijze: de meter loopt mee met de fasen */
  const process = document.querySelector("[data-process]");
  if (process) {
    const list = process.querySelector("[data-phases]");
    const phases = [...process.querySelectorAll("[data-phase]")];
    const segs = [...process.querySelectorAll("[data-pm-seg]")];
    const card = process.querySelector(".pmeter-card");
    const num = process.querySelector("[data-pm-num]");
    const name = process.querySelector("[data-pm-name]");
    const out = process.querySelector("[data-pm-out]");
    const center = process.querySelector("[data-pm-center]");
    const outBox = process.querySelector("[data-pm-outbox]");
    const SEG = 124;
    let active = -1;
    let tone = "";

    renders.push(() => {
      const vh = window.innerHeight;
      const r = list.getBoundingClientRect();
      const p = motionOk ? clamp((vh * 0.55 - r.top) / Math.max(r.height - vh * 0.25, 1)) : 1;
      list.style.setProperty("--pp", p.toFixed(3));
      segs.forEach((seg, i) => {
        const f = clamp(p * 4 - i);
        seg.style.strokeDasharray = `${(SEG * f).toFixed(1)} 578`;
        seg.style.opacity = f > 0.02 ? "1" : "0";
      });

      let best = phases.length - 1;
      if (motionOk) {
        let bestDist = Infinity;
        phases.forEach((phase, i) => {
          const b = phase.getBoundingClientRect();
          const dist = Math.abs(b.top + b.height / 2 - vh * 0.5);
          if (dist < bestDist) { bestDist = dist; best = i; }
        });
      }
      if (best === active) return;
      const first = active === -1;
      active = best;
      const phase = phases[best];
      phases.forEach((ph, i) => ph.classList.toggle("is-active", motionOk ? i === best : true));
      if (num) num.textContent = pad(best + 1);
      if (name) name.textContent = phase.dataset.name;
      if (out) out.textContent = phase.dataset.out;
      if (card) {
        if (tone) card.classList.remove(tone);
        tone = toneOf(phase);
        if (tone) card.classList.add(tone);
      }
      if (!first) { swap(center); swap(outBox); }
    });
  }

  /* Domeinen: lijnen vanuit de kern naar zeven perspectieven */
  const dmap = document.querySelector("[data-dmap]");
  if (dmap) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = dmap.querySelector("[data-dmap-svg]");
    const core = dmap.querySelector(".dcore");
    const nodes = [...dmap.querySelectorAll("[data-dnode]")];
    const kicker = dmap.querySelector("[data-dcore-kicker]");
    const coreName = dmap.querySelector("[data-dcore-name]");
    const coreText = dmap.querySelector("[data-dcore-text]");
    const base = {
      kicker: kicker ? kicker.textContent : "",
      name: coreName ? coreName.textContent : "",
      text: coreText ? coreText.textContent : ""
    };

    const lines = nodes.map((node, i) => {
      const tone = toneOf(node);
      const line = document.createElementNS(NS, "path");
      line.setAttribute("class", `dl ${tone}`);
      line.setAttribute("pathLength", "1");
      line.style.setProperty("--i", String(i));
      const flow = document.createElementNS(NS, "path");
      flow.setAttribute("class", `dflow ${tone}`);
      flow.setAttribute("pathLength", "1");
      svg.append(line, flow);
      return { line, flow };
    });

    const build = () => {
      if (getComputedStyle(svg).display === "none") return;
      const box = dmap.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
      const c = core.getBoundingClientRect();
      const cx = c.left + c.width / 2 - box.left;
      const cy = c.top + c.height / 2 - box.top;
      const cr = c.width / 2;
      nodes.forEach((node, i) => {
        const dot = node.querySelector(".dn-dot").getBoundingClientRect();
        const x = dot.left + dot.width / 2 - box.left;
        const y = dot.top + dot.height / 2 - box.top;
        const angle = Math.atan2(y - cy, x - cx);
        const sx = cx + Math.cos(angle) * cr;
        const sy = cy + Math.sin(angle) * cr;
        const below = Math.abs(x - cx) < cr;
        const d = below
          ? `M${sx.toFixed(1)} ${sy.toFixed(1)} C${sx.toFixed(1)} ${((sy + y) / 2).toFixed(1)} ${x.toFixed(1)} ${((sy + y) / 2).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
          : `M${sx.toFixed(1)} ${sy.toFixed(1)} C${((sx + x) / 2).toFixed(1)} ${sy.toFixed(1)} ${((sx + x) / 2).toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
        lines[i].line.setAttribute("d", d);
        lines[i].flow.setAttribute("d", d);
      });
    };

    // Eén domein uitlichten: kaart, lijn en de tekst in de kern
    let current = -1;
    let coreTone = "";
    const setActive = (index) => {
      if (index === current) return;
      current = index;
      nodes.forEach((node, k) => node.classList.toggle("is-active", k === index));
      lines.forEach((l, k) => {
        l.line.classList.toggle("is-active", k === index);
        l.flow.classList.toggle("is-active", k === index);
      });
      dmap.classList.toggle("has-active", index >= 0);
      if (coreTone) core.classList.remove(coreTone);
      coreTone = index >= 0 ? toneOf(nodes[index]) : "";
      if (coreTone) core.classList.add(coreTone);
      core.style.setProperty("--core-accent", index >= 0 ? "var(--accent)" : "var(--orange)");
      if (index >= 0) {
        kicker.textContent = `Domein ${index + 1} van ${nodes.length}`;
        coreName.textContent = nodes[index].querySelector("h3").textContent;
        coreText.textContent = "Beoordeeld in samenhang";
      } else {
        kicker.textContent = base.kicker;
        coreName.textContent = base.name;
        coreText.textContent = base.text;
      }
      swap(core);
    };

    // Zolang niemand iets aanwijst, lopen de domeinen rustig rond
    let hovering = false;
    let visible = false;
    let timer = 0;
    let step = -1;
    const cycle = () => {
      clearTimeout(timer);
      if (!motionOk || hovering || !visible || !dmap.classList.contains("is-drawn")) return;
      step = (step + 1) % nodes.length;
      setActive(step);
      timer = setTimeout(cycle, 2600);
    };

    nodes.forEach((node, i) => {
      const enter = () => { hovering = true; clearTimeout(timer); setActive(i); step = i; };
      const leave = () => { hovering = false; setActive(-1); timer = setTimeout(cycle, 1800); };
      if (finePointer) {
        node.addEventListener("pointerenter", enter);
        node.addEventListener("pointerleave", leave);
      }
      node.addEventListener("focus", enter);
      node.addEventListener("blur", leave);
    });

    build();
    window.addEventListener("resize", build);
    window.addEventListener("load", build);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);

    if (motionOk && "IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        for (const entry of entries) {
          visible = entry.isIntersecting;
          if (visible && !dmap.classList.contains("is-in")) {
            build();
            dmap.classList.add("is-in");
            setTimeout(() => { dmap.classList.add("is-drawn"); cycle(); }, 2000);
          } else if (visible) {
            cycle();
          } else {
            clearTimeout(timer);
            if (!hovering) setActive(-1);
          }
        }
      }, { threshold: 0.2 }).observe(dmap);
    } else {
      dmap.classList.add("is-in", "is-drawn");
    }
  }

  /* Bewijs: de trap vult zich trede voor trede */
  const stairs = document.querySelector("[data-stairs]");
  if (stairs) {
    const items = [...stairs.querySelectorAll("[data-stair]")].map((item) => {
      const count = item.querySelector("[data-count]");
      return { item, count, target: Number(count.dataset.count) };
    });
    renders.push(() => {
      const vh = window.innerHeight;
      const r = stairs.getBoundingClientRect();
      const q = motionOk ? clamp((vh * 0.92 - r.top) / (vh * 0.7)) : 1;
      items.forEach(({ item, count, target }, i) => {
        const f = ease(clamp((q - i * 0.16) / 0.4));
        item.style.setProperty("--f", f.toFixed(3));
        item.classList.toggle("is-full", f > 0.985);
        count.textContent = String(Math.round(f * target));
      });
    });
  }

  /* Resultaat: de roadmap loopt mee, kaarten lichten op zodra de stip ze bereikt */
  const road = document.querySelector("[data-road]");
  if (road) {
    const track = road.querySelector(".road-track");
    const cards = [...road.querySelectorAll("[data-road-card]")].map((card) => {
      const count = card.querySelector("[data-count]");
      return { card, count, target: Number(count.dataset.count) };
    });
    const countUp = ({ count, target }) => {
      if (!motionOk) return;
      const start = performance.now();
      const tick = (now) => {
        const t = clamp((now - start) / 900);
        count.textContent = String(Math.round(ease(t) * target));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (motionOk) cards.forEach(({ count }) => { count.textContent = "0"; });

    renders.push(() => {
      const vh = window.innerHeight;
      const tr = track.getBoundingClientRect();
      const vertical = tr.height > tr.width;
      let rp = 1;
      if (motionOk) {
        rp = vertical
          ? clamp((vh * 0.62 - tr.top) / Math.max(tr.height, 1))
          : clamp((vh * 0.86 - tr.top) / (vh * 0.45));
      }
      road.style.setProperty("--rp", rp.toFixed(3));
      cards.forEach((entry) => {
        const c = entry.card.getBoundingClientRect();
        const pos = vertical
          ? (c.top + 34 - tr.top) / Math.max(tr.height, 1)
          : (c.left + c.width / 2 - tr.left) / Math.max(tr.width, 1);
        const on = rp >= pos - 0.02;
        if (on !== entry.card.classList.contains("is-on")) {
          entry.card.classList.toggle("is-on", on);
          if (on) countUp(entry);
          else if (motionOk) entry.count.textContent = "0";
        }
      });
    });
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("load", update);
  update();
})();
