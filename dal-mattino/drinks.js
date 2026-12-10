/* Drink stages: a cappuccino and a strawberry matcha are built up in front of the viewer.
   Positions are pixels of the source photos (frame 928 × 1152), scaled to the frame on screen.
   Liquids (splashes, streams) are drawn by liquid.js, everything else is plain images. */
import { createLiquid } from "./liquid.js";

const M = "media/drinks/";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const out3 = (x) => 1 - (1 - x) ** 3;
const back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; // ease out with a small overshoot
const rgb = (h) => [1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16));
const mix = (a, b, t) => `rgb(${rgb(a).map((v, k) => Math.round(v + (rgb(b)[k] - v) * t)).join(" ")})`;
const img = (src, cls = "") => Object.assign(document.createElement("img"), { src: M + src, alt: "", className: cls, decoding: "async", draggable: false });

/* ---------- one pour: a splash flies in and drains into the opening, then a stream runs ---------- */
function pour(L, T, p, P) {
  const τ = T - p.t0;
  if (τ < 0 || τ > 2.6) return;
  // splash
  const fl = io(span(τ, 0, 0.8)), dr = io(span(τ, 0.55, 1.3));
  if (τ < 1.35) {
    const w = p.splashW * P.s;
    const h = w * (p.splash.naturalHeight / p.splash.naturalWidth || 1.3);
    const sx = p.mouth[0] + p.from[0] * 928, sy = p.mouth[1] + p.from[1] * 1152;
    const ex = p.mouth[0] + p.end[0], ey = p.mouth[1] - (h / P.s) * 0.42;
    const cx = (sx + ex) / 2, cy = Math.min(sy, ey) - 220;
    const x = (1 - fl) ** 2 * sx + 2 * (1 - fl) * fl * cx + fl * fl * ex;
    const y = (1 - fl) ** 2 * sy + 2 * (1 - fl) * fl * cy + fl * fl * ey;
    L.draw({
      img: p.splash, x: P.x(x), y: P.y(y), w: w * (0.75 + 0.25 * fl), rot: (p.rot * (1 - fl) + p.end[1]) * Math.PI / 180,
      wob: 1 - 0.6 * dr, drain: dr, mouth: [P.x(p.mouth[0]), P.y(p.mouth[1])], t: T, alpha: span(τ, 0, 0.1) * (1 - span(dr, 0.85, 1)), clip: p.clip(),
    });
  }
  // stream: falls with gravity, pours, then the tail lets go
  const head = clamp(span(τ, 0.75, 1.15) ** 2), tail = clamp(span(τ, 2.05, 2.5) ** 2);
  if (head > 0 && tail < 1) {
    const surf = p.surface(T), top = p.mouth[1] - 620;
    L.draw({
      stream: true, img: p.stream, top: P.y(top), bottom: P.y(surf + (surf - top) * 0.035), x: P.x(p.mouth[0] + p.end[0] * 0.2), w: p.streamW * P.s,
      head, tail, t: T, alpha: 1, clip: p.clip(),
    });
  }
}

/* ---------- stage runner: plays when the section comes into view, replay button, reduced motion ---------- */
function stage(root, END, build) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const frame = root.querySelector(".dframe"), canvas = root.querySelector("canvas"), replay = root.querySelector(".replay");
  let L = null;
  try { L = createLiquid(canvas); } catch (e) { console.warn(e); }
  const P = { s: 1, ox: 0, oy: 0, x: (v) => P.ox + v * P.s, y: (v) => P.oy + v * P.s };
  const render = build(frame, P);
  let t0 = 0, playing = false, shown = false, visible = false;
  const draw = (T) => {
    const fr = frame.getBoundingClientRect(), rr = canvas.getBoundingClientRect();
    P.s = frame.offsetHeight / 1152;
    P.ox = fr.left + fr.width / 2 - rr.left - 464 * P.s; // frame centre, ignoring its own scale animation
    P.oy = fr.top + fr.height / 2 - rr.top - 576 * P.s;
    L?.begin();
    render(T, L || { draw() {} }, P);
  };
  const loop = (now) => {
    if (!visible) return;
    let T = shown ? (now - t0) / 1000 : 0;
    if (playing && T >= END) { playing = false; replay.hidden = false; }
    if (reduce.matches) T = END;
    draw(T);
    if (!reduce.matches) requestAnimationFrame(loop);
  };
  const play = () => { t0 = performance.now(); playing = true; shown = true; replay.hidden = true; };
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !shown && e.intersectionRatio > 0.45 && !reduce.matches) play();
    if (visible && !was) requestAnimationFrame(loop);
  }, { threshold: [0, 0.45] }).observe(root);
  replay.addEventListener("click", play);
  draw(reduce.matches ? END : 0);
}

/* ---------- ice: small rigid-body simulation, so the cubes tumble, knock into each other and float ---------- */
function iceSim(cubes, level, walls, floor) {
  const G = 5200, R = 37, dt = 1 / 240;
  let st = null, simT = 0;
  const reset = () => {
    st = cubes.map((c) => ({ ...c, x: c.x0, y: -260, vx: c.vx0, vy: 0, a: c.a0, w: c.w0, on: false }));
    simT = 0;
  };
  return (T) => {
    if (!st || T < simT - 0.05) reset();
    while (simT < T) {
      simT += dt;
      const surf = level(simT);
      for (const c of st) {
        if (simT < c.t) continue;
        c.on = true;
        const sub = clamp((c.y + R * 0.7 - surf) / (2 * R));          // how deep in the liquid
        c.vy += G * (1 - sub / 0.5) * dt;                               // floats when about half under
        const drag = 1 - (sub > 0 ? 5 : 0.3) * dt;
        c.vx *= drag; c.vy *= drag; c.w *= 1 - (sub > 0 ? 3 : 0.2) * dt;
        c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt;
        if (c.y > 420) {                                                // inside the glass
          if (c.x < walls[0] + R) { c.x = walls[0] + R; c.vx = Math.abs(c.vx) * 0.4; c.w += c.vy * 0.004; }
          if (c.x > walls[1] - R) { c.x = walls[1] - R; c.vx = -Math.abs(c.vx) * 0.4; c.w -= c.vy * 0.004; }
          if (c.y > floor - R) { c.y = floor - R; if (c.vy > 0) { c.w += c.vx * 0.01; c.vy = -c.vy * 0.32; c.vx += (c.a % 1.5 - 0.75) * 60; } }
        }
      }
      for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) {
        const a = st[i], b = st[j];
        if (!a.on || !b.on) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = R * 1.8;
        if (d >= min) continue;
        const nx = dx / d, ny = dy / d, push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) {
          const imp = -1.35 * rv / 2;
          a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
          const tan = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;      // glancing hits make them spin
          a.w -= tan * 0.012; b.w += tan * 0.012;
        }
      }
    }
    return st;
  };
}

/* ---------- toppings: each piece flies in on its own spiral and then floats ---------- */
function toppings(frame, list, centre, z) {
  const els = list.map((t, i) => {
    const el = img(t.src, "d-top");
    el.style.width = `${(t.w * t.k / 928) * 100}%`;
    el.style.zIndex = t.near ? z + 2 : z;
    if (t.blur) el.style.filter = `blur(${t.blur}px)`;
    frame.append(el);
    const dx = t.cx - centre[0], dy = t.cy - centre[1], d = Math.hypot(dx, dy) || 1;
    return { el, t, i, ux: dx / d, uy: dy / d, ang: Math.atan2(dy, dx) };
  });
  // spiral order: around the centre, starting at the top
  els.sort((a, b) => ((a.ang + 2.2) % (2 * Math.PI)) - ((b.ang + 2.2) % (2 * Math.PI)));
  return (T, t0, P) => els.forEach(({ el, t, ux, uy }, n) => {
    const p = span(T, t0 + n * 0.07, t0 + n * 0.07 + 1.2);
    if (p <= 0) { el.style.opacity = 0; return; }
    const e = back(p), r = 1 - e;
    const far = t.near ? 900 : 650;
    const x = t.cx + (ux * far - uy * far * 0.6) * r, y = t.cy + (uy * far + ux * far * 0.6) * r;
    const bob = Math.sin(T * 1.2 + n) * (t.near ? 9 : 5), rot = t.rot + (t.spin || 220) * r * (n % 2 ? 1 : -1) + Math.sin(T * 0.8 + n) * 4;
    const w = t.w * t.k * P.s, h = t.h * t.k * P.s;
    el.style.opacity = Math.min(1, p * 4);
    el.style.transform = `translate(${x * P.s - w / 2}px, ${(y + bob) * P.s - h / 2}px) rotate(${rot}deg) scale(${t.flip ? -1 : 1}, 1)`;
  });
}

/* ================= Strawberry Matcha ================= */
function matchaScene(frame, root) {
  const name = root.querySelector(".drink-name");
  const BASE = 955, MOUTH = [463, 408];
  const LV = [[3.0, 4.1, BASE, 838], [5.1, 6.2, 838, 690], [7.2, 8.3, 690, 355]];
  const level = (T) => { let y = BASE; for (const [a, b, y0, y1] of LV) if (T > a) y = y0 + (y1 - y0) * io(span(T, a, b)); return y; };

  const glass = img("strawberry-matcha-glas.webp", "d-full"); glass.style.zIndex = 2;
  const empty = frame.querySelector(".d-empty");
  const shadow = frame.querySelector(".shadow");
  frame.prepend(glass);
  const cubes = [
    { src: "matcha-topping-3.webp", x0: 395, vx0: 60, t: 1.0, a0: 0.3, w0: 6 },
    { src: "matcha-topping-6.webp", x0: 520, vx0: -90, t: 1.25, a0: -0.6, w0: -8 },
    { src: "matcha-topping-3.webp", x0: 470, vx0: 30, t: 1.5, a0: 1.1, w0: 9 },
    { src: "matcha-topping-6.webp", x0: 430, vx0: -40, t: 1.75, a0: 2.0, w0: -5 },
  ];
  const iceEls = cubes.map((c) => { const el = img(c.src, "d-ice"); el.style.zIndex = 4; frame.append(el); return el; });
  const sim = iceSim(cubes, level, [338, 589], BASE);

  const J = { s: [], st: [] };
  for (const n of ["erdbeere", "milch", "matcha"]) { J.s.push(img(`splash-${n}.webp`)); J.st.push(img(`strahl-${n}.webp`)); }
  const clip = () => ({ floor: null });
  const pours = [
    { t0: 2.0, splash: J.s[0], stream: J.st[0], from: [-0.95, 0.05], rot: -60, end: [0, -8], splashW: 440, streamW: 58 },
    { t0: 4.1, splash: J.s[1], stream: J.st[1], from: [0.95, 0.0], rot: 50, end: [0, 6], splashW: 440, streamW: 58 },
    { t0: 6.2, splash: J.s[2], stream: J.st[2], from: [-0.2, -0.75], rot: -25, end: [0, -4], splashW: 400, streamW: 58 },
  ].map((p) => ({ ...p, mouth: MOUTH, surface: level, clip }));

  const T0 = (i, x, y, w, h, o = {}) => ({ src: `matcha-topping-${i}.webp`, cx: x + w / 2, cy: y + h / 2, w, h, k: 1, rot: 0, ...o });
  const tops = toppings(frame, [
    T0(0, 368, 119, 91, 124), T0(1, 555, 185, 113, 120), T0(2, 691, 272, 119, 99), T0(3, 148, 340, 116, 114),
    T0(4, 694, 384, 156, 160), T0(5, 125, 459, 166, 132), T0(6, 628, 553, 119, 110), T0(7, 209, 143, 163, 179),
    T0(7, 690, 60, 163, 179, { k: 0.62, rot: 25 }),
    T0(7, 20, 690, 163, 179, { k: 1.55, rot: -30, near: true, blur: 5 }),
    T0(4, 720, 800, 156, 160, { k: 1.4, rot: 20, near: true, blur: 4, flip: true }),
  ], [463, 690], 1);

  return (T, L, P) => {
    const appear = out3(span(T, 0, 0.8));
    frame.style.opacity = appear;
    frame.style.transform = `translate(-50%, calc(-50% + ${(1 - appear) * 40}px))`;
    const y = level(T);
    // filled glass revealed from the bottom with a moving surface
    const moving = LV.some(([a, b]) => T > a && T < b + 0.4);
    const amp = (moving ? 6 : 1.2) * (y < 380 ? 0 : 1);
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push(`${((300 + i * 13.75) / 928) * 100}% ${((y + Math.sin(i * 0.8 + T * 8) * amp) / 1152) * 100}%`);
    glass.style.clipPath = `polygon(0% 100%, ${(300 / 928) * 100}% 100%, ${pts.join(", ")}, 100% 100%)`;
    empty.style.opacity = 1 - span(T, 8.0, 8.6);
    shadow.style.opacity = appear;

    const st = sim(T);
    st.forEach((c, k) => {
      const el = iceEls[k], size = 82 * P.s;
      el.style.width = `${size}px`;
      el.style.opacity = c.on ? 1 - span(T, 8.0, 8.5) : 0;
      el.style.transform = `translate(${c.x * P.s - size / 2}px, ${c.y * P.s - size / 2}px) rotate(${c.a}rad) scaleY(${0.88 + 0.12 * Math.cos(c.a * 1.7)})`;
    });
    for (const p of pours) pour(L, T, { ...p, clip: () => ({ floor: P.y(level(T) + 10) }) }, P);
    tops(T, 8.5, P);
    const n = io(span(T, 9.1, 10.2));
    name.style.opacity = n;
    name.style.letterSpacing = `${0.25 * (1 - n) - 0.02}em`;
  };
}

/* ================= Cappuccino ================= */
function cappuccinoScene(frame, root) {
  // cup opening in the side photo, and the liquid surface for a fill amount f (0 empty, 1 full)
  const OPEN = [464, 514, 219, 114];
  const surfAt = (f) => { const rx = 118 + 92 * f; return [464, 614 - 84 * f, rx, rx * 0.52]; };
  const FILL = [[2.0, 3.3, 0, 0.55], [5.3, 6.4, 0.55, 1]];
  const fill = (T) => { let f = 0; for (const [a, b, f0, f1] of FILL) if (T > a) f = f0 + (f1 - f0) * io(span(T, a, b)); return f; };

  const side = document.createElement("div"); side.className = "d-side";
  const cup = img("tasse-leer.webp", "d-full");
  const opening = document.createElement("div"); opening.className = "d-open";
  opening.style.clipPath = `ellipse(${(OPEN[2] / 928) * 100}% ${(OPEN[3] / 1152) * 100}% at ${(OPEN[0] / 928) * 100}% ${(OPEN[1] / 1152) * 100}%)`;
  const espresso = img("crema-espresso.webp", "d-surf"), herz = img("crema-herz.webp", "d-surf");
  opening.append(espresso, herz);
  side.append(cup, opening);
  const topView = img("tasse-oben.webp", "d-topview");
  frame.append(side, topView);

  const S = { k: img("splash-kaffee.webp"), m: img("splash-milch.webp"), sk: img("strahl-kaffee.webp"), sm: img("strahl-milch.webp") };
  const surface = (T) => surfAt(fill(T))[1];
  const pours = [
    { t0: 0.9, splash: S.k, stream: S.sk, from: [-0.95, -0.05], rot: -45, end: [0, -6], splashW: 560, streamW: 95 },
    { t0: 4.2, splash: S.m, stream: S.sm, from: [0.95, -0.05], rot: 45, end: [0, 6], splashW: 520, streamW: 70 },
  ].map((p) => ({ ...p, mouth: [464, 470], surface }));

  const B = (i, a, r, o = {}) => ({ src: `bohne-${i}.webp`, cx: 464 + Math.cos(a) * r * 0.92, cy: 560 + Math.sin(a) * r * 1.12, w: 70, h: 70, k: 1.5, rot: (a * 57) % 90, ...o });
  const beans = toppings(frame, [
    B(0, -2.4, 430), B(1, -1.75, 470), B(3, -0.9, 440, { w: 97, h: 76 }), B(4, -0.35, 470, { w: 131, h: 143, spin: 60 }),
    B(6, 0.35, 450), B(8, 1.0, 480, { w: 72, h: 57 }), B(9, 1.7, 470), B(12, 2.35, 460), B(13, 2.9, 450, { w: 53, h: 40 }),
    B(2, -1.3, 380, { w: 34, h: 35 }), B(14, 2.0, 380, { w: 32, h: 32 }),
    B(1, -2.75, 520, { k: 2.1, near: true, blur: 5 }), B(9, 0.7, 540, { k: 1.9, near: true, blur: 4 }),
  ], [464, 560], 1);

  const name = root.querySelector(".drink-name"), kicker = root.querySelector(".kicker");
  const k0 = 210 / 258; // top view scale at which its crema matches the full cup's surface
  Object.assign(topView.style, { width: `${(1024 * k0 / 928) * 100}%`, left: `${((464 - 512 * k0) / 928) * 100}%`, top: `${((530 - 506 * k0) / 1152) * 100}%` });

  return (T, L, P) => {
    const appear = out3(span(T, 0, 0.8));
    frame.style.opacity = appear;
    // liquid surfaces inside the cup opening
    const f = fill(T), [cx, cy, rx, ry] = surfAt(f);
    const wob = (T > 2 && T < 3.6) || (T > 5.2 && T < 6.7) ? Math.sin(T * 11) * 0.012 : 0;
    for (const el of [espresso, herz]) Object.assign(el.style, {
      left: `${((cx - rx) / 928) * 100}%`, top: `${((cy - ry) / 1152) * 100}%`, width: `${(2 * rx / 928) * 100}%`, height: `${(2 * ry / 1152) * 100}%`,
      transform: `scale(${1 + wob}, ${1 - wob})`,
    });
    espresso.style.opacity = f > 0.005 ? 1 : 0;
    // latte art: milk spreads from where the stream hits
    const h = io(span(T, 5.5, 6.6));
    herz.style.opacity = h > 0 ? 1 : 0;
    herz.style.maskImage = herz.style.webkitMaskImage = `radial-gradient(circle at 50% 52%, #000 ${h * 80}%, transparent ${h * 80 + 18}%)`;

    // camera rises over the cup: side photo hands over to the top view at the same crema, which then tilts flat
    const c = io(span(T, 7.0, 8.4)), hand = span(T, 6.95, 7.25);
    side.style.opacity = 1 - hand;
    side.style.transform = `translateY(${c * 6}%) scale(${1 + 0.08 * c})`;
    topView.style.opacity = hand;
    topView.style.transform = `translateY(${c * 3}%) scale(${1 + 0.05 * c}) rotateX(${58.7 * (1 - c)}deg)`;
    root.style.setProperty("--c1", mix("#5a3a26", "#d3a666", c));
    root.style.setProperty("--c2", mix("#1c110a", "#86592a", c));
    kicker.style.color = mix("#ead7c3", "#3a2111", c);
    const n = io(span(T, 8.2, 9.3));
    name.style.opacity = n;
    name.style.letterSpacing = `${0.25 * (1 - n) - 0.02}em`;

    const ell = [P.x(OPEN[0]), P.y(OPEN[1]), OPEN[2] * P.s, OPEN[3] * P.s];
    for (const p of pours) pour(L, T, { ...p, clip: () => ({ ell }) }, P);
    beans(T, 7.9, P);
  };
}

export function startDrinks() {
  const cap = document.querySelector('[data-drink="cappuccino"]'), mat = document.querySelector('[data-drink="matcha"]');
  if (cap) stage(cap, 9.8, (frame) => cappuccinoScene(frame, cap));
  if (mat) stage(mat, 10.4, (frame) => matchaScene(frame, mat));
}
