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

  /* Opening: een warrige lijn trekt tijdens het scrollen strak; losse signalen krijgen een plek */
  const hero = document.querySelector("[data-untangle]");
  const vis = hero ? hero.querySelector("[data-untangle-vis]") : null;
  if (hero && vis) {
    const header = document.querySelector("[data-header]");
    const svg = vis.querySelector("svg");
    const line = vis.querySelector("[data-ut-line]");
    const grad = vis.querySelector("[data-ut-grad]");
    const stops = grad ? [...grad.querySelectorAll("stop")] : [];
    const spark = vis.querySelector("[data-ut-spark]");
    const end = vis.querySelector("[data-ut-end]");
    const cue = hero.querySelector("[data-ut-cue]");
    const allChips = [...vis.querySelectorAll("[data-ut-chip]")];
    // Startplekken rond de knoop: [x, y, draaiing] als fractie van het vlak
    const scatterWide = [[0.02, 0.06, -8], [0.2, 0.0, 6], [0.33, 0.34, -5], [0.0, 0.66, 7], [0.17, 0.82, -6], [0.36, 0.72, 4]];
    const scatterNarrow = [[0.0, 0.02, -7], [0.48, 0.08, 6], [0.42, 0.68, -5], [0.02, 0.78, 6]];
    const N = 280;
    const LOOPS = Math.PI * 2 * 15;
    const pts = new Array(N + 1);
    let W = 0;
    let H = 0;
    let chips = [];
    let s = motionOk ? 0 : 1;
    let visible = true;
    let raf = 0;

    const smooth = (a, b, x) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
    const lineX = (t) => W * (0.02 + 0.88 * t);
    const baseY = (t) => H * 0.56 + Math.min(18, H * 0.06) * Math.sin(t * Math.PI * 3) * (1 - t);

    const measure = () => {
      W = vis.clientWidth;
      H = vis.clientHeight;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      if (grad) grad.setAttribute("x2", String(W));
      chips = allChips.filter((chip) => chip.offsetParent !== null);
      if (end) end.style.transform = `translate(${lineX(1).toFixed(1)}px, ${baseY(1).toFixed(1)}px)`;
      vis.classList.add("is-ready");
    };

    const draw = (time) => {
      const loopR = Math.min(54, H * 0.19);
      let d = "";
      for (let i = 0; i <= N; i += 1) {
        const t = i / N;
        // Het eind trekt eerst strak, het begin als laatste: alsof je aan het touw trekt
        const u = ease(clamp((s - (1 - t) * 0.3) / 0.6));
        const m = (1 - smooth(0.38, 0.62, t)) * (1 - u);
        const r = loopR * (0.5 + 0.6 * Math.abs(Math.sin(t * 23 + 0.6))) * m;
        const x = lineX(t) + r * Math.sin(LOOPS * t);
        const y = baseY(t) + r * Math.cos(LOOPS * t) * 0.85 + loopR * 0.45 * m * Math.sin(LOOPS * 0.27 * t + 1);
        pts[i] = [x, y];
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      line.setAttribute("d", d);

      // Grijs wordt kleur naarmate er orde komt
      if (stops.length === 5) {
        const g = 0.42 * (1 - s * 0.9);
        stops[1].setAttribute("offset", g.toFixed(3));
        stops[2].setAttribute("offset", (g + 0.14).toFixed(3));
      }

      if (spark) {
        const k = motionOk ? ((time / 5200) % 1) : 1;
        const [sx, sy] = pts[Math.min(N, Math.floor(k * N))];
        spark.setAttribute("cx", sx.toFixed(1));
        spark.setAttribute("cy", sy.toFixed(1));
      }

      const n = chips.length;
      chips.forEach((chip, i) => {
        const c = ease(clamp((s - 0.1 - i * 0.07) / 0.42));
        const scatter = W < 560 ? scatterNarrow : scatterWide;
        const [fx, fy, rot] = scatter[i] || scatter[0];
        const cw = chip.offsetWidth;
        const ch = chip.offsetHeight;
        const bob = motionOk ? Math.sin(time / 900 + i * 1.7) * 5 * (1 - c) : 0;
        const sx = clamp(fx * W, 0, Math.max(W - cw, 0));
        const sy = clamp(fy * H, 0, H - ch);
        const t = 0.08 + (n > 1 ? (i * 0.62) / (n - 1) : 0);
        const ex = clamp(lineX(t) - cw / 2, 0, Math.max(W - cw, 0));
        const ey = chip.classList.contains("up") ? baseY(t) - ch - 18 : baseY(t) + 18;
        const x = sx + (ex - sx) * c;
        const y = sy + (ey - sy) * c + bob;
        chip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(rot * (1 - c)).toFixed(2)}deg)`;
        chip.style.setProperty("--c", c.toFixed(3));
        chip.classList.toggle("is-placed", c > 0.97);
      });

      if (end) end.classList.toggle("is-on", s > 0.9);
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
