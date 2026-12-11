import { site, flavors as allFlavors, takeaway, caffe, matcha, dolci, visible } from "./data.js";
import { startDrinks } from "./drinks.js";

const F = visible(allFlavors);
const N = F.length;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => x * x * (3 - 2 * x);
const pad = (n) => String(n).padStart(2, "0");
const rgb = (hex) => [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16));
const mix = (a, b, t) => `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(" ")})`;
const alt = (f) => (site.preview ? "KI-Beispielbild: " : "") + `zwei Kugeln ${f.name}`;

/* ---------- static content from data.js ---------- */
$$("[data-preview]").forEach((e) => (e.hidden = !site.preview));
$$("[data-route]").forEach((a) => (a.href = site.route));
$$("[data-insta]").forEach((a) => (a.href = site.instagram));
if (site.hours) {
  const dl = $("[data-hours]");
  dl.append(...site.hours.flatMap(([d, h]) => [Object.assign(document.createElement("dt"), { textContent: d }), Object.assign(document.createElement("dd"), { textContent: h })]));
  dl.hidden = false;
  $("[data-hours-missing]").hidden = true;
  $("[data-hours-short]").textContent = " · " + site.hours.map(([d, h]) => `${d} ${h}`).join(", ");
}
if (site.storefront) {
  const fig = $("[data-storefront]");
  Object.assign(fig.querySelector("img"), { src: site.storefront.src, alt: site.storefront.alt });
  fig.hidden = false;
}
const list = (el, items) => el.append(...items.map((it) => {
  const li = document.createElement("li");
  li.textContent = it.name;
  const extra = it.price ?? it.line;
  if (extra) li.append(Object.assign(document.createElement("small"), { textContent: extra }));
  return li;
}));
list($('[data-list="caffe"]'), caffe);
list($('[data-list="matcha"]'), matcha);
list($('[data-list="dolci"]'), dolci);
{
  const p = $(".takeaway");
  p.textContent = `Gelato zum Mitnehmen: ${takeaway.sizes.join(", ")} g` + (takeaway.prices ? ` · ${takeaway.prices.join(" / ")}` : "") + ".";
  if (takeaway.orderUrl) p.append(" ", Object.assign(document.createElement("a"), { href: takeaway.orderUrl, textContent: "Vorbestellen" }));
}

/* ---------- hero: build one layer set per flavour ---------- */
const stage = $("#stage"), pin = $(".pin"), frame = $(".frame"), namesEl = $(".names"), shadow = $(".shadow");
const layers = F.map((f) => {
  const origin = `${((f.box[0] + f.box[2]) / 2) * 100}% ${((f.box[1] + f.box[3]) / 2) * 100}%`;
  const img = (part, cls = "") => {
    const el = document.createElement("img");
    el.className = cls;
    el.alt = ""; el.decoding = "async"; el.draggable = false;
    el.dataset.src = `media/${f.id}-${part}.webp`;
    el.style.transformOrigin = origin;
    return el;
  };
  const name = Object.assign(document.createElement("span"), { className: "name", textContent: f.name });
  name.style.setProperty("--len", Math.max(f.name.length, 6));
  namesEl.append(name);
  const L = { far: img("hinten", "edge"), scoops: img("kugeln"), near: img("vorne", "edge"), name, bg: f.bg.map(rgb), ink: rgb(f.ink) };
  frame.append(L.far, L.scoops, L.near);
  return L;
});
const load = (k) => {
  if (k < 0 || k >= N) return;
  for (const el of [layers[k].scoops, layers[k].far, layers[k].near]) if (!el.src) el.src = el.dataset.src;
};
$(".count").innerHTML = `<b>01</b> / ${pad(N)}`;

/* ---------- scroll position ⇄ flavour index ---------- */
const STEP = 65; // vh of scrolling per flavour change
const INTRO = 90; // vh of scrolling for the intro ring to open up (same as .probe in the CSS)
let top0 = 0, span = 1, intro0 = 0, introH = 1;
const measure = () => {
  stage.style.height = `calc(100svh + ${INTRO + (N - 1) * STEP}vh)`;
  intro0 = stage.offsetTop;
  introH = $(".probe").offsetHeight;
  top0 = intro0 + introH;
  span = Math.max(1, stage.offsetHeight - pin.offsetHeight - introH);
};
const posF = () => (N < 2 ? 0 : clamp((scrollY - top0) / span) * (N - 1));
const yFor = (k) => top0 + (span * k) / Math.max(1, N - 1);
const inHero = () => scrollY < top0 + span + 4;

/* ---------- render one frame of the stage ---------- */
let pair = -1, shown = -1;
const set = (el, transform, opacity) => { el.style.transform = transform; el.style.opacity = opacity; };

function render(f) {
  const i = Math.min(Math.floor(f), N - 1);
  const t = i >= N - 1 ? 0 : ease(clamp((f - i - 0.12) / 0.76)); // dwell at both ends of every step
  const W = innerWidth, still = reduce.matches;
  const a = layers[i], b = layers[i + 1];

  if (pair !== i) {
    pair = i;
    layers.forEach((L, k) => {
      const on = k === i || k === i + 1;
      for (const el of [L.far, L.scoops, L.near]) el.style.visibility = on ? "visible" : "hidden";
      L.name.style.visibility = on ? "visible" : "hidden";
      // stacking: far ingredients behind both scoop pairs, the leaving scoops in front of the arriving ones
      const z = k === i ? [1, 4, 6] : [2, 3, 5];
      [L.far.style.zIndex, L.scoops.style.zIndex, L.near.style.zIndex] = z;
    });
    for (let k = i - 1; k <= i + 2; k++) load(k);
  }

  a.scoops.style.maskImage = a.scoops.style.webkitMaskImage = "none"; // may still carry the mask from when it was arriving
  // leaving flavour: rolls clockwise to the right, near ingredients faster than far ones
  if (still) {
    set(a.scoops, "none", 1 - t); set(a.far, "none", 1 - t); set(a.near, "none", 1 - t);
  } else {
    set(a.scoops, `translateX(${t * 0.55 * W}px) rotate(${t * 58}deg)`, 1 - clamp((t - 0.62) / 0.33));
    set(a.far, `translateX(${t * 0.42 * W}px)`, 1 - t);
    set(a.near, `translateX(${t * 1.05 * W}px) scale(${1 + 0.08 * t})`, 1 - clamp(t * 1.3));
  }
  set(a.name, `translateX(${still ? 0 : t * 0.3 * W}px)`, 1 - clamp(t * 2.4)); // gone before the new name shows

  if (b) {
    // arriving flavour: starts smaller and counter-rotated exactly behind the leaving scoops,
    // a mask opens from its left contour, then it turns into place
    if (still) {
      set(b.scoops, "none", t); set(b.far, "none", t); set(b.near, "none", t);
      b.scoops.style.maskImage = b.scoops.style.webkitMaskImage = "none";
    } else {
      const r = 1 - t;
      set(b.scoops, `translateX(${-r * 0.03 * W}px) rotate(${-r * 32}deg) scale(${0.86 + 0.14 * t})`, 1);
      const m = -6 + clamp(t * 1.7) * 112;
      b.scoops.style.maskImage = b.scoops.style.webkitMaskImage =
        m >= 105 ? "none" : `linear-gradient(100deg, #000 ${m}%, transparent ${m + 5}%)`;
      set(b.far, `translateX(${-r * 0.2 * W}px)`, clamp(t * 1.2));
      set(b.near, `translateX(${-r * 0.45 * W}px) scale(${1.08 - 0.08 * t})`, clamp((t - 0.15) / 0.7));
    }
    set(b.name, `translateX(${still ? 0 : -(1 - t) * 0.18 * W}px)`, clamp((t - 0.45) / 0.4));
  }
  shadow.style.opacity = 1 - 0.6 * Math.sin(Math.PI * t);

  const B = b || a, root = document.documentElement.style;
  root.setProperty("--bg-in", mix(a.bg[0], B.bg[0], t));
  root.setProperty("--bg-out", mix(a.bg[1], B.bg[1], t));
  root.setProperty("--ink", mix(a.ink, B.ink, clamp((t - 0.4) / 0.2))); // short switch: light/dark inks pass a low-contrast middle

  const idx = Math.round(f);
  if (idx !== shown) {
    shown = idx;
    $(".count b").textContent = pad(idx + 1);
    $("#flavor-now").textContent = F[idx].name;
    $(".arrow.prev").disabled = idx === 0;
    $(".arrow.next").disabled = idx === N - 1;
    $('meta[name="theme-color"]').content = F[idx].bg[0];
  }
}

/* ---------- intro: the ring grows past the screen edges and fades, the first flavour is underneath ---------- */
const intro = $(".intro"), ring = $(".ring"), ihead = $(".ihead"), ibg = $(".ibg");
function renderIntro() {
  const p = clamp((scrollY - intro0) / introH), e = ease(p);
  intro.style.visibility = p >= 1 ? "hidden" : "visible";
  $(".top").classList.toggle("on-intro", p < 0.35);
  intro.style.pointerEvents = p > 0.5 ? "none" : "";
  ring.style.transform = reduce.matches ? "none" : `scale(${1 + 1.5 * e}) rotate(${70 * e}deg)`;
  ring.style.opacity = 1 - ease(clamp((p - 0.2) / 0.55));
  ihead.style.transform = reduce.matches ? "none" : `translateY(${-14 * e}vh) scale(${1 - 0.15 * e})`;
  ihead.style.opacity = 1 - clamp(p * 2.5);
  $(".hint").style.opacity = 1 - clamp(p * 5);
  ibg.style.opacity = 1 - ease(clamp((p - 0.25) / 0.6));
  namesEl.style.opacity = ease(clamp((p - 0.45) / 0.5)); // the flavour name only after the intro title has gone
  intro.style.background = p > 0 ? "transparent" : "";
  frame.style.scale = 0.8 + 0.2 * ease(clamp((p - 0.3) / 0.7)); // the first scoops grow into place behind the ring
}

// a tap on the ring, or keyboard focus reaching the stage controls, opens the intro
const openIntro = () => { if (scrollY < top0 - 2) { tw = { k: 0, y0: scrollY, y: top0, t0: performance.now(), dur: reduce.matches ? 1 : 1100 }; } };
intro.addEventListener("click", openIntro);
pin.addEventListener("focusin", openIntro);

/* ---------- motion: scroll tweens, snapping, autoplay ---------- */
let tw = null, lastY = -1, lastInput = performance.now(), dir = 1, touching = false, idleTimer = 0;
const target = () => (tw ? tw.k : Math.round(posF()));

function go(k) {
  k = clamp(k, 0, N - 1);
  const y = yFor(k);
  if (reduce.matches || Math.abs(y - scrollY) < 1) { tw = null; jump(y); return; }
  tw = { k, y0: scrollY, y, t0: performance.now(), dur: 900 + Math.min(700, Math.abs(y - scrollY) * 0.15) };
}
const jump = (y) => { const h = document.documentElement.style; h.scrollBehavior = "auto"; scrollTo(0, y); h.scrollBehavior = ""; };
const userInput = () => { lastInput = performance.now(); tw = null; };

function loop(now) {
  if (tw) {
    const p = clamp((now - tw.t0) / tw.dur);
    const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
    jump(tw.y0 + (tw.y - tw.y0) * e);
    if (p >= 1) tw = null;
  }
  if (scrollY !== lastY) {
    lastY = scrollY;
    if (inHero() || scrollY < top0 + span + innerHeight) render(posF());
    renderIntro();
    $(".top").classList.toggle("solid", scrollY > top0 + span + innerHeight - 70);
  }
  requestAnimationFrame(loop);
}

// after a manual scroll stops between two flavours, finish the turn in the direction it was going
let prevY = scrollY;
addEventListener("scroll", () => {
  if (tw) return;
  if (scrollY !== prevY) dir = Math.sign(scrollY - prevY);
  prevY = scrollY;
  lastInput = performance.now();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (tw || touching) return;
    if (scrollY > intro0 + 2 && scrollY < top0 - 2) {
      if (reduce.matches) return;
      const y = dir > 0 ? top0 : intro0;
      tw = { k: 0, y0: scrollY, y, t0: performance.now(), dur: 700 + Math.abs(y - scrollY) * 0.4 };
      return;
    }
    if (!inHero() || scrollY < top0 - 2) return;
    const f = posF(), u = f - Math.floor(f);
    if (u < 0.004 || u > 0.996) return;
    go(u < 0.12 ? Math.floor(f) : u > 0.88 ? Math.ceil(f) : dir > 0 ? Math.ceil(f) : Math.floor(f));
  }, 180);
}, { passive: true });

addEventListener("wheel", userInput, { passive: true });
addEventListener("pointerdown", userInput, { passive: true });
addEventListener("touchstart", (e) => { userInput(); touching = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
let sx = 0, sy = 0;
addEventListener("touchend", (e) => {
  touching = false;
  const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  // the scoops leave to the right, so a swipe to the right brings the next flavour: the motion follows the finger
  if (inHero() && scrollY >= top0 - 2 && Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(target() + Math.sign(dx));
  else window.dispatchEvent(new Event("scroll")); // re-arm the snap after a lifted finger
}, { passive: true });

addEventListener("keydown", (e) => {
  userInput();
  if (e.altKey || e.metaKey || e.ctrlKey || !inHero() || scrollY < top0 - 2) return;
  const k = target();
  const step = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (!step) return;
  if (step > 0 && k >= N - 1 && e.key !== "ArrowRight") return; // past the last flavour the page scrolls on
  if (step < 0 && k <= 0) return;
  e.preventDefault();
  go(k + step);
});
$(".arrow.prev").addEventListener("click", () => go(target() - 1));
$(".arrow.next").addEventListener("click", () => go(target() + 1));

// autoplay: after 6 s without input, only while the stage is on screen
setInterval(() => {
  if (reduce.matches || tw || document.hidden) return;
  if (performance.now() - lastInput < 6000 || !inHero() || scrollY < top0 - 2) return;
  const k = Math.round(posF());
  if (k < N - 1) { go(k + 1); lastInput = performance.now() + tw?.dur; return; }
  // after the last flavour: fade out, start again at the first one, fade in
  lastInput = performance.now() + 1500;
  pin.style.transition = "opacity .4s";
  pin.style.opacity = 0;
  setTimeout(() => { jump(yFor(0)); pin.style.opacity = 1; }, 400);
}, 400);

/* ---------- alle Sorten: each card opens its own page ---------- */
$(".grid").append(...F.map((f) => {
  const li = document.createElement("li");
  const a = Object.assign(document.createElement("a"), { className: "card", href: `sorte.html?s=${f.id}` });
  a.style.setProperty("--c", f.bg[0]);
  a.style.setProperty("--c2", f.bg[1]);
  a.style.setProperty("--k", f.ink);
  a.append(
    Object.assign(document.createElement("img"), { src: `media/${f.id}-kugeln.webp`, alt: alt(f), loading: "lazy", width: 928, height: 1152 }),
    Object.assign(document.createElement("span"), { textContent: f.name }),
  );
  li.append(a);
  return li;
}));

startDrinks();

/* ---------- start ---------- */
measure();
addEventListener("resize", () => { measure(); lastY = -1; });
render(posF());
requestAnimationFrame(loop);
