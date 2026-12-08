/* Contact: een bericht dat zichzelf schrijft en via een korte lijn aankomt,
   routes die bewegen zodra ze in beeld zijn, e-mailadres kopiëren en de tijd in Appingedam. */
(() => {
  const motionOk = document.documentElement.classList.contains("motion-ok");
  const canObserve = "IntersectionObserver" in window;

  /* Iets laten lopen zolang het in beeld is en het tabblad zichtbaar is */
  const whileVisible = (el, onStart, onStop, threshold = 0.3) => {
    let inView = false;
    let running = false;
    const sync = () => {
      const want = inView && !document.hidden;
      if (want && !running) { running = true; onStart(); }
      if (!want && running) { running = false; onStop(); }
    };
    if (canObserve) {
      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        sync();
      }, { threshold }).observe(el);
    } else {
      inView = true;
    }
    document.addEventListener("visibilitychange", sync);
    sync();
  };

  /* E-mailadres kopiëren, met bevestiging voor iedereen */
  const status = document.querySelector("[data-copy-status]");
  for (const button of document.querySelectorAll("[data-copy]")) {
    const label = button.querySelector("[data-copy-label]");
    const original = label.textContent;
    let timer = 0;
    const swap = (text) => {
      button.classList.add("is-swapping");
      setTimeout(() => {
        label.textContent = text;
        button.classList.remove("is-swapping");
      }, 160);
    };
    const fallbackCopy = (value) => {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (error) { ok = false; }
      field.remove();
      return ok;
    };
    button.addEventListener("click", async () => {
      const value = button.dataset.copy;
      let ok = false;
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch (error) {
        ok = fallbackCopy(value);
      }
      if (status) {
        status.textContent = "";
        status.textContent = ok
          ? `E-mailadres gekopieerd: ${value}`
          : `Kopiëren lukte niet. Het e-mailadres is ${value}.`;
      }
      if (!ok) return;
      button.style.minWidth = `${button.offsetWidth}px`;
      clearTimeout(timer);
      button.classList.add("is-copied");
      swap("Gekopieerd");
      timer = setTimeout(() => {
        button.classList.remove("is-copied");
        swap(original);
      }, 2200);
    });
  }

  /* Opening: een voorbeeldvraag wordt getypt, verstuurd en komt aan */
  const scene = document.querySelector("[data-mail]");
  if (scene && motionOk) {
    const subjectEl = scene.querySelector("[data-mail-subject]");
    const bodyEl = scene.querySelector("[data-mail-body]");
    const messages = [
      {
        subject: "Vraag over Meterwise Insight",
        body: "Hoi, past Meterwise Insight bij een organisatie van ongeveer veertig medewerkers? We gebruiken vooral Copilot en ChatGPT.",
      },
      {
        subject: "Vraag over de werkwijze",
        body: "Hoi, hoe ziet de eerste stap eruit als we ons AI-gebruik in kaart willen brengen?",
      },
      {
        subject: "Beschikbaarheid",
        body: "Hoi, is er in het voorjaar ruimte om met ons managementteam aan de slag te gaan?",
      },
      {
        subject: "Mogelijke samenwerking",
        body: "Hoi, wij adviseren organisaties over digitalisering. Staan jullie open voor een samenwerking rond AI-governance?",
      },
    ];
    let index = 0;
    let token = 0;
    let first = true;

    const setPhase = (phase) => { scene.dataset.phase = phase; };
    const wait = (ms, t) => new Promise((resolve, reject) => {
      setTimeout(() => (t === token ? resolve() : reject(new Error("gestopt"))), ms);
    });

    subjectEl.textContent = messages[0].subject;
    bodyEl.textContent = "";
    setPhase("typing");

    const run = async (t) => {
      if (first) {
        first = false;
        await wait(1300, t);
      }
      for (;;) {
        const message = messages[index % messages.length];
        if (subjectEl.textContent !== message.subject || bodyEl.textContent) {
          setPhase("clear");
          await wait(420, t);
        }
        subjectEl.textContent = message.subject;
        bodyEl.textContent = "";
        setPhase("typing");
        await wait(450, t);
        for (let k = 0; k < message.body.length; k += 1) {
          bodyEl.textContent = message.body.slice(0, k + 1);
          const char = message.body[k];
          await wait(/[,.?]/.test(char) ? 200 : 20 + Math.random() * 34, t);
        }
        await wait(650, t);
        setPhase("press");
        await wait(220, t);
        setPhase("sent");
        await wait(1050, t);
        setPhase("read");
        await wait(2800, t);
        index += 1;
      }
    };

    whileVisible(scene, () => {
      token += 1;
      run(token).catch(() => {});
    }, () => {
      token += 1;
    }, 0.2);
  }

  /* Routes: animaties lopen alleen zolang de kaart in beeld is */
  for (const card of document.querySelectorAll("[data-live]")) {
    const intake = card.querySelector(".rv-intake");
    let token = 0;

    if (intake && motionOk) {
      intake.dataset.step = "0";
      const wait = (ms, t) => new Promise((resolve, reject) => {
        setTimeout(() => (t === token ? resolve() : reject(new Error("gestopt"))), ms);
      });
      const loop = async (t) => {
        for (;;) {
          intake.classList.remove("is-reset");
          await wait(500, t);
          for (let step = 1; step <= 4; step += 1) {
            intake.dataset.step = String(step);
            await wait(step === 4 ? 2600 : 700, t);
          }
          intake.classList.add("is-reset");
          intake.dataset.step = "0";
          await wait(500, t);
        }
      };
      whileVisible(card, () => {
        card.classList.add("is-live");
        token += 1;
        loop(token).catch(() => {});
      }, () => {
        card.classList.remove("is-live");
        token += 1;
      });
    } else {
      whileVisible(card, () => card.classList.add("is-live"), () => card.classList.remove("is-live"));
    }
  }

  /* De tijd in Appingedam, met knipperende dubbele punt */
  const clock = document.querySelector("[data-clock]");
  const timeEl = clock && clock.querySelector("[data-clock-time]");
  if (clock && timeEl && window.Intl && Intl.DateTimeFormat) {
    const format = new Intl.DateTimeFormat("nl-NL", {
      timeZone: "Europe/Amsterdam",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const tick = () => {
      const parts = format.formatToParts(new Date());
      const hour = parts.find((p) => p.type === "hour").value;
      const minute = parts.find((p) => p.type === "minute").value;
      const colon = document.createElement("span");
      colon.className = "colon";
      colon.textContent = ":";
      timeEl.replaceChildren(hour, colon, minute);
      timeEl.dateTime = `${hour}:${minute}`;
    };
    tick();
    clock.hidden = false;
    setInterval(tick, 10000);
  }
})();
