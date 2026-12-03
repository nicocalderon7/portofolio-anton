// Prototipo descartable: cinemáticas para validar la dirección.
gsap.registerPlugin(ScrollTrigger);

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------------- 1. Apertura: cuenta regresiva → logo → el triángulo da play ---------------- */
function intro() {
  const introEl = $("#intro"), count = $("#count"), sweep = $(".sweep");
  const done = () => {
    introEl.remove();
    document.body.classList.remove("is-intro");
    gsap.to(".tc", { opacity: 1, duration: .6 });
    ScrollTrigger.refresh();
  };
  if (reduce) return done();

  // el hero espera detrás, levemente acercado; se asienta mientras se abre el triángulo
  gsap.set([".triptych", ".hero-copy"], { scale: 1.12, opacity: .6 });
  const tl = gsap.timeline({ onComplete: done });
  [3, 2, 1].forEach((n) => {
    tl.call(() => { count.textContent = n; })
      .fromTo(sweep, { "--p": 0 }, { "--p": 1, duration: .75, ease: "none" })
      .to(".leader", { opacity: .55, duration: .04, yoyo: true, repeat: 1 }, "-=.3");
  });
  // destello de un fotograma y aparece el logo
  tl.set(introEl, { background: "#f3efe7" })
    .set(".leader", { display: "none" })
    .set(introEl, { background: "#000" }, "+=.05")
    .fromTo(".mark", { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 1.1, ease: "power2.out" })
    // el triángulo de play se enciende como un botón presionado
    .to(".tri-glow", { opacity: 1, duration: .08, repeat: 3, yoyo: true }, "+=.25")
    .to([".tri-glow", ".tri-core"], { opacity: 1, duration: .25 })
    .add(revealThroughTriangle(introEl), "+=.15");

  $("#skip").addEventListener("click", () => tl.progress(1));
}

// Abre un agujero con forma de triángulo (el del logo) que crece hasta mostrar el sitio.
function revealThroughTriangle(introEl) {
  const img = $("#logo");
  const tw = gsap.timeline();
  tw.call(() => {
    const r = img.getBoundingClientRect(), k = r.width / 720;
    const pts = [[268, 335], [268, 410], [327, 372]].map(([x, y]) => [r.left + x * k, r.top + y * k]);
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    const W = innerWidth, H = innerHeight, s = { v: 0.001 };
    const draw = () => {
      const p = pts.map(([x, y]) => `${cx + (x - cx) * s.v} ${cy + (y - cy) * s.v}`);
      introEl.style.clipPath = `path(evenodd, "M0 0 H${W} V${H} H0 Z M${p[0]} L${p[1]} L${p[2]} Z")`;
    };
    gsap.to(s, { v: 160, duration: 1.4, ease: "expo.in", onUpdate: draw });
    gsap.to([".triptych", ".hero-copy"], { scale: 1, opacity: 1, duration: 2, delay: .7, ease: "power3.out" });
  });
  tw.to({}, { duration: 1.4 });
  return tw;
}

/* ---------------- Timecode del sitio (25 fps, el sitio "dura" 1:32) ---------------- */
function timecode() {
  const out = $("#tc"), total = 92, fps = 25, p2 = (n) => String(n).padStart(2, "0");
  ScrollTrigger.create({
    start: 0, end: "max",
    onUpdate: (st) => {
      const f = Math.round(st.progress * total * fps);
      out.textContent = `00:${p2(Math.floor(f / fps / 60))}:${p2(Math.floor(f / fps) % 60)}:${p2(f % fps)}`;
    },
  });
}

/* ---------------- 2. Cambio de rollo antes de cada capítulo ---------------- */
function chapters() {
  $$("[data-chapter]").forEach((sec) => {
    const h = $(".split", sec);
    h.innerHTML = [...h.textContent].map((c) => `<span class="ch">${c === " " ? "&nbsp;" : c}</span>`).join("");
    const tl = gsap.timeline({ paused: true });
    tl.set(".cue", { opacity: 1 }).set(".cue", { opacity: 0 }, "+=.09")
      .set(".cue", { opacity: 1 }, "+=.12").set(".cue", { opacity: 0 }, "+=.09")
      .fromTo(sec, { opacity: .3 }, { opacity: 1, duration: .06, repeat: 4, yoyo: true }, "<")
      .fromTo(".leak", { opacity: 0, xPercent: -25 }, { opacity: .9, xPercent: 10, duration: .35, ease: "power2.out" }, "<")
      .to(".leak", { opacity: 0, xPercent: 30, duration: .6, ease: "power2.in" })
      .from($$(".ch", sec), { yPercent: 115, opacity: 0, rotate: 4, duration: .9, stagger: .025, ease: "expo.out" }, "-=.7")
      .from($(".chapter-r", sec), { opacity: 0, x: 20, duration: .6 }, "-=.6");
    if (reduce) return tl.progress(1);
    ScrollTrigger.create({ trigger: sec, start: "top 70%", onEnter: () => tl.restart(), onLeaveBack: () => tl.progress(0).pause() });
  });
}

/* ---------------- 3. Tira de película: avanza con el scroll ---------------- */
function reel() {
  const sec = $("#reel"), track = $("#track"), cells = $$(".cell", track);
  const fMeta = $("#f-meta"), fTitle = $("#f-title"), fRole = $("#f-role");
  let current = null;
  const setActive = () => {
    const mid = innerWidth / 2;
    let best = cells[0], bd = Infinity;
    cells.forEach((c) => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = c; } });
    if (best === current) return;
    current = best;
    cells.forEach((c) => { c.classList.toggle("active", c === best); const v = $("video", c); if (v) c === best ? v.play().catch(() => {}) : v.pause(); });
    const isClip = best.classList.contains("clip");
    gsap.to(".ficha", { opacity: isClip ? 1 : 0, y: isClip ? 0 : 10, duration: .3 });
    if (isClip) { fMeta.textContent = best.dataset.meta; fTitle.textContent = best.dataset.title; fRole.textContent = best.dataset.role; }
  };
  const dist = () => track.scrollWidth - innerWidth;
  gsap.to(track, {
    x: () => -dist(), ease: "none",
    scrollTrigger: { trigger: sec, start: "top top", end: () => "+=" + dist() * 1.2, pin: true, scrub: .6, invalidateOnRefresh: true, onUpdate: setActive, onEnter: setActive },
  });
  setActive();
}

/* ---------------- 5. Créditos finales ---------------- */
function credits() {
  const roll = $("#roll");
  const travel = () => roll.offsetHeight + innerHeight * 0.1;
  gsap.to(roll, {
    y: () => -travel(), ease: "none",
    scrollTrigger: { trigger: ".credits", start: "top top", end: () => "+=" + travel(), pin: true, scrub: true, invalidateOnRefresh: true },
  });
}

/* ---------------- Cursor de play + visor con sonido ---------------- */
function cursorAndViewer() {
  const cur = $(".cursor");
  const xTo = gsap.quickTo(cur, "x", { duration: .25 }), yTo = gsap.quickTo(cur, "y", { duration: .25 });
  addEventListener("pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); });
  const targets = $$(".frame, .cell.clip, .play-btn");
  targets.forEach((t) => {
    t.addEventListener("pointerenter", () => gsap.to(cur, { opacity: 1, scale: 1, duration: .2 }));
    t.addEventListener("pointerleave", () => gsap.to(cur, { opacity: 0, scale: .6, duration: .2 }));
    t.addEventListener("click", () => openViewer(t.dataset.clip));
  });
  const viewer = $("#viewer"), vv = $("#viewer-video");
  function openViewer(name) {
    if (!name) return;
    vv.src = `media/${name}.mp4`; viewer.hidden = false;
    gsap.fromTo(viewer, { opacity: 0 }, { opacity: 1, duration: .3 });
    vv.play().catch(() => {});
  }
  const close = () => { vv.pause(); viewer.hidden = true; vv.removeAttribute("src"); vv.load(); };
  $("#close").addEventListener("click", close);
  addEventListener("keydown", (e) => e.key === "Escape" && !viewer.hidden && close());
}

intro();
timecode();
chapters();
reel();
credits();
cursorAndViewer();
