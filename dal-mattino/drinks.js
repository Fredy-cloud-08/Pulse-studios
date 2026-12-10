/* Drink stages: a cappuccino and a strawberry matcha are built up while the visitor scrolls (pinned stage,
   scroll position = time, scrolling back runs everything backwards).
   Every liquid flies in as a glossy rope that winds around the glass or cup in 3D, sprays drops, and then
   pours in through the opening; the level rises with waves, and the new liquid sinks into the layer below.
   Positions are pixels of the source photos (frame 928 × 1152). Rendering: fluid.js. */
import { createFluid } from "./fluid.js";

const M = "media/drinks/";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const out3 = (x) => 1 - (1 - x) ** 3;
const back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; // ease out with a small overshoot
const rgb = (h) => [1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16));
const mix = (a, b, t) => `rgb(${rgb(a).map((v, k) => Math.round(v + (rgb(b)[k] - v) * t)).join(" ")})`;
const img = (src, cls = "") => Object.assign(document.createElement("img"), { src: M + src, alt: "", className: cls, decoding: "async", draggable: false });
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const G = 2600; // gravity, photo px / s²

const MAT = {
  erdbeere: { deep: [0.47, 0.03, 0.06], thin: [0.93, 0.2, 0.2], gloss: 1.1, kind: 0, flow: 220 },
  milch: { deep: [0.89, 0.88, 0.85], thin: [1, 1, 0.98], gloss: 0.85, kind: 1, sss: 0.35, flow: 200 },
  matcha: { deep: [0.25, 0.39, 0.07], thin: [0.62, 0.74, 0.25], gloss: 0.95, kind: 2, flow: 200 },
  espresso: { deep: [0.11, 0.045, 0.015], thin: [0.66, 0.36, 0.11], gloss: 1.15, kind: 3, flow: 240 },
};

/* ---------- a 3D path: Catmull-Rom through control points; past its end it runs straight down ---------- */
function path3(ctrl) {
  const pts = [], cum = [0];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < 20; k++) {
      const t = k / 20, t2 = t * t, t3 = t2 * t;
      pts.push([0, 1, 2].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  pts.push(ctrl.at(-1));
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const len = cum.at(-1), end = pts.at(-1);
  return {
    len,
    at(s) {
      if (s >= len) return [end[0], end[1] + (s - len), end[2]];
      if (s <= 0) return pts[0].slice();
      let lo = 0, hi = cum.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; }
      const f = (s - cum[lo]) / (cum[hi] - cum[lo] || 1), a = pts[lo], b = pts[hi];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    },
  };
}

/* the rope's way in: from off screen, a helix around the vessel, over the rim, down into the opening */
function orbit({ cx, from, y0, y1, R0, R1, turns, dir, mouthY }) {
  const th0 = -dir * turns * 2 * Math.PI, ctrl = [from], n = Math.round(turns * 8);
  for (let i = 0; i <= n; i++) {
    const q = i / n, th = th0 + dir * q * turns * 2 * Math.PI, R = R0 + (R1 - R0) * q;
    ctrl.push([cx + R * Math.cos(th), y0 + (y1 - y0) * io(q), R * Math.sin(th)]);
  }
  const last = ctrl.at(-1);
  ctrl.push([cx + (last[0] - cx) * 0.45, y1 - 70, 30], [cx, mouthY - 110, 0], [cx, mouthY - 30, 0], [cx, mouthY, 0]);
  return path3(ctrl);
}

// perspective around a vertical axis at cx; elev > 0: the camera looks down a little, front points sit lower
const projector = (P, cx, cy, elev, Fz = 1500) => (w) => {
  const k = Fz / (Fz - w[2]);
  return { x: P.x(cx + (w[0] - cx) * k), y: P.y(cy + (w[1] - cy) * k + w[2] * elev * k), k };
};

/* ---------- one pour: rope, spray and crown, all a pure function of the scene time T ---------- */
function makePour(c) {
  // c: { path, cx, mouthY, surf(T), tF0, tHit, tEnd, rb, rs, body, mat, seed }
  const Lc = c.path.len;
  const sSurf = (T) => Lc + (c.surf(T) - c.mouthY);
  const head = (T) => (T < c.tHit ? sSurf(c.tHit) * (1 - (1 - span(T, c.tF0, c.tHit)) ** 1.35) : sSurf(T));
  const tailHit = sSurf(c.tHit) - c.body;
  const tail = (T) => {
    if (T < c.tHit) return head(T) - c.body;
    if (T < c.tEnd) return tailHit + (Lc - tailHit) * io(span(T, c.tHit, c.tEnd));
    return Lc + (sSurf(T) - Lc) * span(T, c.tEnd, c.tEnd + 0.3) ** 2; // the last of it drops in
  };
  const funnel = (s) => io(span(s, Lc - 280, Lc + 20));
  const world = (s, T) => {
    const p = c.path.at(s), A = 16 * (1 - funnel(s));
    return [p[0] + A * Math.sin(s * 0.013 - T * 4.2), p[1] + A * 0.6 * Math.cos(s * 0.017 - T * 3.1), p[2] + A * Math.sin(s * 0.009 + T * 2)];
  };

  // drops, decided once: spray thrown off the flying rope, a crown where it hits, small splashes while it pours
  const R = rng(c.seed), ev = [];
  for (let i = 0; i < 56; i++) {
    const te = c.tF0 + 0.25 + R() * (c.tHit - c.tF0 - 0.35), s0 = head(te) - R() * 70;
    if (s0 > Lc - 200 || s0 < 0) continue;
    const p = world(s0, te), a = c.path.at(s0 - 4), b = c.path.at(s0 + 4), tl = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    const k = ((head(te + 0.01) - head(te - 0.01)) / 0.02) * (0.2 + 0.35 * R()) / tl;
    const u = [R() - 0.5, R() - 0.5, R() - 0.5], ul = Math.hypot(...u) || 1, f = 160 + 420 * R();
    ev.push({ te, p, life: 0.8 + 0.7 * R(), r: 2 + 7 * R() ** 2.5 + (R() < 0.12 ? 5 : 0),
      v: [(b[0] - a[0]) * k + (u[0] / ul) * f, (b[1] - a[1]) * k + (u[1] / ul) * f - 160, (b[2] - a[2]) * k + (u[2] / ul) * f] });
  }
  const crown = (te, n, power) => {
    for (let i = 0; i < n; i++) ev.push({ te: te + R() * 0.05, p: [c.cx + (R() - 0.5) * 14, null, (R() - 0.5) * 20], in: true, life: 0.45 + 0.35 * R(),
      v: [(R() - 0.5) * 520 * power, -(260 + 520 * R()) * power, (R() - 0.5) * 160], r: 1.6 + 3.6 * R() * power });
  };
  crown(c.tHit, 22, 1);
  for (let t = c.tHit + 0.2; t < c.tEnd; t += 0.07) crown(t, 2, 0.55);

  return {
    Lc, mat: c.mat,
    active: (T) => T > c.tF0 && T < c.tEnd + 0.35,
    // rope points and drops for this moment, in canvas px
    frame(T, proj, s) {
      const out = { ropes: [], back: [], front: [], inside: [] };
      const h = head(T), tl = tail(T), t0 = Math.max(0, tl);
      if (h - t0 > 2) {
        const main = [], N = Math.min(1100, Math.ceil((h - t0) / 5));
        for (let i = 0; i <= N; i++) {
          const sp = t0 + ((h - t0) * i) / N, fu = funnel(sp);
          // the rope swells and thins irregularly as it flows; the pour thins as it falls faster
          let r = c.rb * (1 + 0.16 * Math.sin(sp * 0.017 - T * 4.3) + 0.07 * Math.sin(sp * 0.041 + T * 2.9) + 0.05 * Math.sin(sp * 0.0071 + T));
          const fall = clamp((sp - Lc) / 700);
          r += (c.rs * (1 - 0.35 * fall) * (1 + 0.1 * Math.sin(sp * 0.06 - T * 22)) - r) * fu;
          r *= clamp((sp - tl) / 320) ** 1.8;                                          // the tail draws out into a thin strand
          const sheet = (1 - fu) * Math.exp(-(((h - sp) / (c.rb * 1.6)) ** 2));      // the leading edge opens into a torn sheet
          r *= 1 + 0.8 * sheet;
          const w = world(sp, T), q = proj(w);
          main.push({ x: q.x, y: q.y, z: w[2], r: r * q.k * s, s: sp, sheet });
        }
        out.ropes.push(main);
      }
      for (const e of ev) {
        const τ = T - e.te;
        if (τ < 0 || τ > e.life) continue;
        const p0 = e.in ? [e.p[0], c.surf(e.te), e.p[2]] : e.p;
        const y = p0[1] + e.v[1] * τ + 0.5 * G * τ * τ, vy = e.v[1] + G * τ, z = p0[2] + e.v[2] * τ;
        if (e.in && τ > 0.04 && vy > 0 && y > c.surf(T)) continue; // fell back in
        const q = proj([p0[0] + e.v[0] * τ, y, z]);
        const r = e.r * (1 - span(τ, e.life * 0.6, e.life)) * q.k * s;
        if (r < 0.4) continue;
        out[e.in ? "inside" : z < 0 ? "back" : "front"].push({ x: q.x, y: q.y, r, z, vx: e.v[0] * s, vy: vy * s });
      }
      return out;
    },
  };
}

/* draw the active pours: behind (B), inside the vessel (clipped), and in front (Fr); `between` runs in between */
function drawPours(B, Fr, list, inside, between) {
  for (const { p, f } of list) {
    for (const r of f.ropes) B.ribbon(r, { mat: p.mat, side: -1, sMax: p.Lc });
    B.drops(f.back, { mat: p.mat, side: -1 });
  }
  for (const { p, f } of list) {
    if (f.ropes[0]) Fr.ribbon(f.ropes[0], { mat: p.mat, side: 0, sMin: p.Lc - 1, ...inside });
    Fr.drops(f.inside, { mat: p.mat, side: 0, ...inside, floor: null });
  }
  between();
  for (const { p, f } of list) {
    for (const r of f.ropes) Fr.ribbon(r, { mat: p.mat, side: 1, sMax: p.Lc });
    Fr.drops(f.front, { mat: p.mat, side: 1 });
  }
}

/* ---------- stage runner: the section is pinned; its scroll progress drives the scene time ---------- */
function stage(root, END, build, ENV) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const frame = root.querySelector(".dframe");
  const cvs = [...root.querySelectorAll("canvas")];
  let F = null;
  try { F = cvs.map(createFluid); if (F.some((f) => !f)) F = null; } catch (e) { console.warn(e); F = null; }
  if (!F) root.classList.add("no-gl");
  const P = { s: 1, ox: 0, oy: 0, x: (v) => P.ox + v * P.s, y: (v) => P.oy + v * P.s };
  const render = build(frame, P, F);
  const measure = () => {
    // frame and canvases sit in the same pinned box, so their offset only changes on resize
    const fr = frame.getBoundingClientRect(), rr = cvs[0].getBoundingClientRect();
    P.s = frame.offsetHeight / 1152;
    P.ox = fr.left + fr.width / 2 - rr.left - 464 * P.s;
    P.oy = fr.top + fr.height / 2 - rr.top - 576 * P.s;
  };
  // the shown time follows the scroll with a little inertia, so liquids keep flowing between scroll events
  let T = -1, queued = false, prev = 0, dirty = true;
  const tick = (now) => {
    queued = false;
    const r = root.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) { prev = 0; return; }
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const target = reduce.matches ? END : clamp(p / 0.88) * END; // the last part of the scroll holds the finished drink
    const dt = prev ? Math.min(0.1, (now - prev) / 1000) : 1;
    prev = now;
    const before = T;
    T = T < 0 || reduce.matches ? target : T + (target - T) * (1 - Math.exp(-dt * 7));
    if (Math.abs(target - T) < 0.003) T = target;
    let live = false;
    if (dirty || T !== before || render.live(T)) {
      dirty = false;
      if (F) F.forEach((f) => f.begin(T, ENV));
      render(T, now / 1000);
      live = render.live(T) && !reduce.matches;
    }
    if (T !== target || live) ask(); else prev = 0;
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", () => { measure(); dirty = true; ask(); });
  addEventListener("load", () => { dirty = true; ask(); }); // textures that arrived late
  measure();
  ask();
}

/* ---------- ice: small rigid-body simulation, so the cubes tumble, knock into each other and float ---------- */
function iceSim(cubes, level, walls, floor, END) {
  const R = 38, dt = 1 / 240, FPS = 60;
  const st = cubes.map((c) => ({ ...c, x: c.x0, y: -260, vx: c.vx0, vy: 0, a: c.a0, w: c.w0, on: false }));
  const frames = [];
  let simT = 0;
  for (let f = 0; f <= END * FPS; f++) {
    while (simT < f / FPS) {
      simT += dt;
      const surf = level(simT);
      for (const c of st) {
        if (simT < c.t) continue;
        c.on = true;
        const sub = clamp((c.y + R * 0.7 - surf) / (2 * R));          // how deep in the liquid
        c.vy += 5200 * (1 - sub / 0.5) * dt;                            // floats when about half under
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
    frames.push(st.map((c) => [c.x, c.y, c.a, c.on]));
  }
  return (T) => frames[Math.min(frames.length - 1, Math.max(0, Math.round(T * FPS)))];
}

/* ---------- toppings: each piece flies in on its own spiral and then floats ---------- */
function toppings(frame, list, centre, zFar) {
  const els = list.map((t, i) => {
    const el = img(t.src, "d-top");
    el.style.width = `${(t.w * t.k / 928) * 100}%`;
    el.style.zIndex = t.near ? 6 : zFar;
    if (t.blur) el.style.filter = `blur(${t.blur}px)`;
    frame.append(el);
    const dx = t.cx - centre[0], dy = t.cy - centre[1], d = Math.hypot(dx, dy) || 1;
    return { el, t, i, ux: dx / d, uy: dy / d, ang: Math.atan2(dy, dx) };
  });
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
function matchaScene(frame, root, P, F) {
  const name = root.querySelector(".drink-name"), shadow = frame.querySelector(".shadow");
  const BASE = 952, MOUTH_Y = 372, CX = 463.5;
  const POUR = [[2.6, 3.9, 5.0], [5.3, 6.6, 7.6], [8.0, 9.3, 10.5]]; // fly in, hit, last of it in
  const LV = [[3.9, 5.2, BASE, 838], [6.6, 7.8, 838, 690], [9.3, 10.7, 690, 428]];
  const level = (T) => { let y = BASE; for (const [a, b, y0, y1] of LV) if (T > a) y = y0 + (y1 - y0) * io(span(T, a, b)); return y; };

  const full = img("strawberry-matcha-glas.webp", "d-full d-fallback"), empty = img("glas-leer.webp");
  frame.append(full);
  const ice = [0, 1, 2, 3, 4, 5, 6].map((i) => img(`eis-${i}.webp`));
  const cubes = [
    { k: 0, x0: 400, vx0: 60, t: 0.9, a0: 0.3, w0: 6 },
    { k: 3, x0: 525, vx0: -90, t: 1.12, a0: -0.6, w0: -8 },
    { k: 5, x0: 465, vx0: 30, t: 1.34, a0: 1.1, w0: 9 },
    { k: 1, x0: 425, vx0: -40, t: 1.56, a0: 2.0, w0: -5 },
    { k: 6, x0: 500, vx0: 50, t: 1.78, a0: -1.2, w0: 7 },
  ];
  const sim = iceSim(cubes, level, [340, 587], BASE, 13);

  const pour = (i, mat, seed, path) => makePour({ cx: CX, mouthY: MOUTH_Y, surf: level, rb: 46, rs: 14, body: 1250, tF0: POUR[i][0], tHit: POUR[i][1], tEnd: POUR[i][2], mat, seed, path });
  const pours = [
    pour(0, MAT.erdbeere, 7, orbit({ cx: CX, from: [-1100, 700, 500], y0: 720, y1: 300, R0: 300, R1: 210, turns: 1.25, dir: 1, mouthY: MOUTH_Y })),
    pour(1, MAT.milch, 21, orbit({ cx: CX, from: [2000, 620, 500], y0: 660, y1: 290, R0: 290, R1: 205, turns: 1.25, dir: -1, mouthY: MOUTH_Y })),
    pour(2, MAT.matcha, 43, orbit({ cx: CX, from: [-900, -500, 400], y0: 560, y1: 280, R0: 310, R1: 200, turns: 1.5, dir: 1, mouthY: MOUTH_Y })),
  ];
  // surface waves, swirl, and the plume of each new liquid sinking into the layer below (photo y to take its colour from)
  const PLUME = [null, { y: 765, depth: 120 }, { y: 560, depth: 210 }];
  const stir = (T) => {
    const o = { amp: 0, turb: 0, plume: 0, plumeY: 0, pdepth: 0 };
    POUR.forEach(([, h, e], i) => {
      o.amp += 5 * span(T, h, h + 0.08) * (1 - span(T, e, e + 0.9));
      o.turb = Math.min(1, o.turb + span(T, h, h + 0.2) * (1 - span(T, e + 0.2, e + 1.6)));
      const s = PLUME[i] && T > h ? span(T, h, h + 0.6) * (1 - span(T, e + 0.4, e + 2.2)) : 0;
      if (s > o.plume) Object.assign(o, { plume: s, plumeY: PLUME[i].y, pdepth: PLUME[i].depth * (0.4 + 0.6 * span(T, h, e + 0.6)) });
    });
    return o;
  };

  const T0 = (i, x, y, w, h, o = {}) => ({ src: `matcha-topping-${i}.webp`, cx: x + w / 2, cy: y + h / 2, w, h, k: 1, rot: 0, ...o });
  const tops = toppings(frame, [
    T0(0, 368, 119, 91, 124), T0(1, 555, 185, 113, 120), T0(2, 691, 272, 119, 99), T0(3, 148, 340, 116, 114),
    T0(4, 694, 384, 156, 160), T0(5, 125, 459, 166, 132), T0(6, 628, 553, 119, 110), T0(7, 209, 143, 163, 179),
    T0(7, 690, 60, 163, 179, { k: 0.62, rot: 25 }),
    T0(7, 20, 690, 163, 179, { k: 1.55, rot: -30, near: true, blur: 5 }),
    T0(4, 720, 800, 156, 160, { k: 1.4, rot: 20, near: true, blur: 4, flip: true }),
  ], [463, 690], 2);

  const render = (T) => {
    const appear = out3(span(T, 0, 0.8));
    frame.style.opacity = appear;
    shadow.style.opacity = appear;
    tops(T, 11.0, P);
    const n = io(span(T, 11.6, 12.6));
    name.style.opacity = n;
    name.style.transform = `scale(${1.08 - 0.08 * n})`;
    if (!F) return;

    const [B, Fr] = F, proj = projector(P, CX, 640, 0.06), lv = level(T);
    const g = [P.x(0), P.y(0), 928 * P.s, 1152 * P.s];
    const gbox = { x: P.x(464), y: P.y(690), w: 320 * P.s, h: 680 * P.s, uv: [304 / 928, 350 / 1152, 624 / 928, 1030 / 1152] }; // just the glass
    const list = pours.filter((p) => p.active(T)).map((p) => ({ p, f: p.frame(T, proj, P.s) }));
    // glass with its contents, the ice, what pours in (clipped to the inside), the walls in front, then the rest
    Fr.sprite(full, { ...gbox, mode: 1, img2: empty, level: lv, base: BASE, ix: CX, ...stir(T) });
    sim(T).forEach((c, i) => {
      if (!c[3]) return;
      const im = ice[cubes[i].k], w = 88 * P.s;
      Fr.sprite(im, { x: P.x(c[0]), y: P.y(c[1]), w, h: w * (im.naturalHeight / im.naturalWidth || 1), rot: c[2], img2: full, lev: P.y(lv), tint: 0.85, g });
    });
    drawPours(B, Fr, list, { floor: P.y(lv + 3), box: [P.x(336), P.x(591), P.y(400)] },
      () => Fr.sprite(full, { ...gbox, mode: 2, img2: empty, level: lv, base: BASE }));
  };
  render.live = () => false;
  return render;
}

/* ================= Cappuccino ================= */
function cappuccinoScene(frame, root, P, F) {
  // cup opening in the side photo, and the liquid surface for a fill amount f (0 empty, 1 full)
  const OPEN = [464, 514, 219, 114], CX = 464, MOUTH_Y = 360;
  const surfAt = (f) => { const rx = 118 + 92 * f; return [464, 614 - 84 * f, rx, rx * 0.52]; };
  const POUR = [[0.8, 2.1, 3.2], [3.7, 5.0, 6.0]];
  const FILL = [[2.1, 3.5, 0, 0.55], [5.0, 6.3, 0.55, 1]];
  const fill = (T) => { let f = 0; for (const [a, b, f0, f1] of FILL) if (T > a) f = f0 + (f1 - f0) * io(span(T, a, b)); return f; };
  const surface = (T) => surfAt(fill(T))[1];

  const side = document.createElement("div"); side.className = "d-side";
  const cup = img("tasse-leer.webp", "d-full");
  const opening = document.createElement("div"); opening.className = "d-open";
  opening.style.clipPath = `ellipse(${(OPEN[2] / 928) * 100}% ${(OPEN[3] / 1152) * 100}% at ${(OPEN[0] / 928) * 100}% ${(OPEN[1] / 1152) * 100}%)`;
  const espresso = img("crema-espresso.webp", "d-surf"), herz = img("crema-herz.webp", "d-surf");
  opening.append(espresso, herz);
  side.append(cup, opening);
  const topView = img("tasse-oben.webp", "d-topview");
  frame.append(side, topView);

  const pour = (i, mat, seed, rs, path) => makePour({ cx: CX, mouthY: MOUTH_Y, surf: surface, rb: 50, rs, body: 1350, tF0: POUR[i][0], tHit: POUR[i][1], tEnd: POUR[i][2], mat, seed, path });
  const pours = [
    pour(0, MAT.espresso, 11, 15, orbit({ cx: CX, from: [-1200, 700, 500], y0: 640, y1: 290, R0: 390, R1: 270, turns: 1.25, dir: 1, mouthY: MOUTH_Y })),
    pour(1, MAT.milch, 29, 13, orbit({ cx: CX, from: [2100, 660, 500], y0: 620, y1: 280, R0: 380, R1: 260, turns: 1.25, dir: -1, mouthY: MOUTH_Y })),
  ];

  const B = (i, a, r, o = {}) => ({ src: `bohne-${i}.webp`, cx: 464 + Math.cos(a) * r * 0.92, cy: 560 + Math.sin(a) * r * 1.12, w: 70, h: 70, k: 1.5, rot: (a * 57) % 90, ...o });
  const beans = toppings(frame, [
    B(0, -2.4, 430), B(1, -1.75, 470), B(3, -0.9, 440, { w: 97, h: 76 }), B(4, -0.35, 470, { w: 131, h: 143, spin: 60 }),
    B(6, 0.35, 450), B(8, 1.0, 480, { w: 72, h: 57 }), B(9, 1.7, 470), B(12, 2.35, 460), B(13, 2.9, 450, { w: 53, h: 40 }),
    B(2, -1.3, 380, { w: 34, h: 35 }), B(14, 2.0, 380, { w: 32, h: 32 }),
    B(1, -2.75, 520, { k: 2.1, near: true, blur: 5 }), B(9, 0.7, 540, { k: 1.9, near: true, blur: 4 }),
  ], [464, 560], 2);

  const name = root.querySelector(".drink-name"), kicker = root.querySelector(".kicker");
  const k0 = 210 / 258; // top view scale at which its crema matches the full cup's surface
  Object.assign(topView.style, { width: `${(1024 * k0 / 928) * 100}%`, left: `${((464 - 512 * k0) / 928) * 100}%`, top: `${((530 - 506 * k0) / 1152) * 100}%` });
  const steam = (T) => span(T, 6.0, 6.9) * (1 - span(T, 7.0, 7.7));

  const render = (T, now) => {
    const appear = out3(span(T, 0, 0.8));
    frame.style.opacity = appear;
    // liquid surfaces inside the cup opening: they rise and rock a little while something pours in
    const f = fill(T), [cx, cy, rx, ry] = surfAt(f);
    const wob = POUR.some(([, h, e]) => T > h && T < e + 0.5) ? Math.sin(T * 11) * 0.012 : 0;
    const move = `translate(${(cx - 464) * P.s}px, ${(cy - 530) * P.s}px) scale(${(rx / 210) * (1 + wob)}, ${(ry / 109.2) * (1 - wob)})`;
    espresso.style.transform = move;
    espresso.style.opacity = f > 0.005 ? 1 : 0;
    // latte art: the milk heart grows from where the stream hits
    const h = io(span(T, 5.2, 6.4));
    herz.style.opacity = Math.min(1, h * 2.5);
    herz.style.transform = `${move} scale(${0.25 + 0.75 * h})`;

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
    name.style.transform = `scale(${1.08 - 0.08 * n})`;
    beans(T, 7.9, P);
    if (!F) return;

    const [Bk, Fr] = F, proj = projector(P, CX, 560, 0.45);
    const list = pours.filter((p) => p.active(T)).map((p) => ({ p, f: p.frame(T, proj, P.s) }));
    drawPours(Bk, Fr, list, { floor: P.y(surface(T) + 4), ell: [P.x(OPEN[0]), P.y(OPEN[1]), OPEN[2] * P.s, OPEN[3] * P.s] }, () => {});
    const st = steam(T);
    if (st > 0) Fr.sprite(cup, { mode: 3, x: P.x(464), y: P.y(300), w: 380 * P.s, h: 460 * P.s, alpha: st, time: now });
  };
  render.live = (T) => steam(T) > 0;
  return render;
}

export function startDrinks() {
  const cap = document.querySelector('[data-drink="cappuccino"]'), mat = document.querySelector('[data-drink="matcha"]');
  if (cap) stage(cap, 9.8, (frame, P, F) => cappuccinoScene(frame, cap, P, F), [0.35, 0.22, 0.14]);
  if (mat) stage(mat, 13, (frame, P, F) => matchaScene(frame, mat, P, F), [0.72, 0.8, 0.56]);
}
