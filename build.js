/* Webdesign page: scrolling builds a white architectural model in isometric view. Plot, foundation,
   walls (as a drawing first, then solid), roof, garden and drifting gold light; then the canvas shrinks into a
   browser window and the finished house becomes the hero image of a website you can click. */
{
const sec = document.getElementById("bau"), stage = document.getElementById("b-stage");
const cv = document.getElementById("build-c"), g = cv.getContext("2d");
const browser = document.getElementById("browser"), slot = document.getElementById("slot");
const steps = [...document.querySelectorAll("#b-steps li")], prog = document.getElementById("b-prog");
const head = stage.querySelector(".b-head"), stepList = document.getElementById("b-steps");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lite = matchMedia("(pointer: coarse), (max-width: 760px)").matches; // phones: no blur glows, fewer fireflies, lower resolution
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (t) => t * t * (3 - 2 * t);
const C = { gold: "#a8834f", goldD: "#7d6038", wallA: "#fbf8f3", wallB: "#e3dacb", slab: "#d9cfbf", slabTop: "#ece4d6" }; // a white architectural model with gold details

let W = 0, H = 0, DPR = 1, p = 0, target = 0, slotR = { x: 0, y: 0, w: 1, h: 1 }, shown = 0, view = { x: 0, y: 0, s: 1 }, visible = false, raf = 0;
const P = (x, y, z) => [view.x + (x - y) * view.s * .866, view.y + (x + y) * view.s * .5 - z * view.s];
function poly(pts, fill, stroke, a = 1, lw = 1.5) {
  if (a <= 0) return;
  g.globalAlpha = a; g.beginPath();
  pts.forEach((q, i) => { const [sx, sy] = P(...q); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); });
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  g.globalAlpha = 1;
}
function line(a, b, color, alpha, lw = 1) {
  if (alpha <= 0) return;
  g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
  g.moveTo(...P(...a)); g.lineTo(...P(...b)); g.stroke(); g.globalAlpha = 1;
}
// visible faces of a box seen from +x +y: top, the +y side and the +x side
function box(x0, y0, x1, y1, z0, z1, top, sideY, sideX, stroke, a = 1) {
  poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], sideY, stroke, a);
  poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], sideX, stroke, a);
  poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top, stroke, a);
}
function tree(x, y, h, t, col, colD) {
  if (t <= 0) return;
  const k = ss(t), [bx, by] = P(x, y, 0), [, ty] = P(x, y, h * k), r = h * .34 * k * view.s;
  g.strokeStyle = "#5a4636"; g.lineWidth = Math.max(1.5, view.s * .08);
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - h * .35 * k * view.s); g.stroke();
  const mid = by - h * .25 * k * view.s;
  g.fillStyle = colD; g.beginPath(); g.moveTo(bx, ty); g.lineTo(bx - r, mid); g.lineTo(bx, mid + r * .3); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(bx, ty); g.lineTo(bx + r, mid); g.lineTo(bx, mid + r * .3); g.fill();
}
const seg = (a, b) => ss(clamp((p - a) / (b - a), 0, 1));
const TREES = [[8.7, 1.6, 2.6, .0, 1], [9.2, 4, 2, .06, 0], [1, 5.2, 2.2, .12, 0], [8.6, 8.8, 2.4, .1, 1], [3.4, 9.3, 1.8, .16, 0], [1.2, 8.6, 2.8, .04, 1], [5.4, 1.1, 1.6, .2, 0]];
const FLIES = Array.from({ length: lite ? 16 : 34 }, () => [Math.random() * 10, Math.random() * 10, Math.random(), .4 + Math.random() * .8]);

// the sun glow as a sprite, drawn once: a gradient per frame is costly on phones
const sun = document.createElement("canvas"); sun.width = sun.height = 128;
{ const sg = sun.getContext("2d"), gr = sg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(214,180,128,.5)"); gr.addColorStop(1, "rgba(214,180,128,0)"); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128); }
function measure() {
  const sr = stage.getBoundingClientRect(), rr = slot.getBoundingClientRect();
  slotR = { x: rr.left - sr.left, y: rr.top - sr.top, w: rr.width, h: rr.height };
}
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (w === W && h === H) return;
  W = w; H = h; DPR = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
  cv.width = W * DPR; cv.height = H * DPR;
  measure();
}
function draw(now) {
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.clearRect(0, 0, W, H);
  const rr = slotR, m = seg(.8, .92);
  // view: big in the stage, then fitted into the browser's picture slot
  const S1 = Math.min(W * .045, H * .056), S2 = Math.min(rr.w / 14, rr.h / 11.5);
  const c1x = W < 760 ? W * .5 : W * .62, c1y = W < 760 ? H * .56 : H * .54;
  const c2x = rr.x + rr.w / 2, c2y = rr.y + rr.h * .54;
  view.s = lerp(S1, S2, m);
  view.x = lerp(c1x, c2x, m); view.y = lerp(c1y, c2y, m) - 3.2 * view.s;
  // the frame closes in on the slot
  const cl = { x: lerp(0, rr.x, m), y: lerp(0, rr.y, m), w: lerp(W, rr.w, m), h: lerp(H, rr.h, m), r: lerp(0, 20, m) };
  g.save(); g.beginPath(); g.roundRect ? g.roundRect(cl.x, cl.y, cl.w, cl.h, [0, 0, cl.r, W < 1000 ? cl.r : 0]) : g.rect(cl.x, cl.y, cl.w, cl.h); g.clip();
  if (m > 0) { g.globalAlpha = m; g.fillStyle = "#f1ebe1"; g.fillRect(cl.x, cl.y, cl.w, cl.h); g.globalAlpha = 1; }

  const t = now / 1000;
  const grid = seg(0, .1), slab = seg(.1, .2), walls = seg(.2, .4), fill = seg(.34, .46), roof = seg(.46, .58), win = seg(.55, .62), env = seg(.6, .78);
  const crane = seg(.08, .16) * (1 - seg(.56, .66));

  // sun behind everything, once the garden comes
  if (env > 0) { const [sx, sy] = P(1.5, 1.5, 8), r = view.s * 6; g.globalAlpha = env; g.drawImage(sun, sx - r, sy - r, r * 2, r * 2); g.globalAlpha = 1; }

  // plot: blueprint grid that turns into a lawn
  poly([[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]], env > 0 ? `rgba(226,216,198,${.35 + .65 * env})` : null, null, grid * .9 + .1 * env);
  poly([[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]], "rgba(168,131,79,.04)", "rgba(168,131,79,.45)", grid * (1 - env * .6));
  for (let i = 1; i < 10; i++) {
    const k = clamp(grid * 1.6 - i / 14, 0, 1);
    line([i, 0, 0], [i, 10 * k, 0], C.gold, .16 * (1 - env * .5));
    line([0, i, 0], [10 * k, i, 0], C.gold, .16 * (1 - env * .5));
  }
  // back trees
  TREES.forEach(([x, y, h, d, c]) => { if (x + y < 11) tree(x, y, h, (env - d) / (1 - d), c ? "#d8c3a0" : "#b8b59c", c ? "#b39a72" : "#8f8b70"); });

  // crane
  if (crane > 0) {
    const hx = lerp(2.5, 6.5, (Math.sin(t * .6) + 1) / 2);
    line([.6, 1, 0], [.6, 1, 8.5], C.gold, crane, 2);
    line([-.4, 1, 8.5], [8, 1, 8.5], C.gold, crane, 2);
    line([.6, 1, 8.5], [.6, 1, 9.6], C.gold, crane, 1.5); line([.6, 1, 9.6], [8, 1, 8.5], C.gold, crane * .6, 1); line([.6, 1, 9.6], [-.4, 1, 8.5], C.gold, crane * .6, 1);
    line([hx, 1, 8.5], [hx, 1, 8.5 - 2.2 - 2 * walls], "#8f8575", crane, 1);
    box(hx - .25, .75, hx + .25, 1.25, 6.1 - 2 * walls, 6.4 - 2 * walls, "#ece4d6", "#d9cfbf", "#c9bead", null, crane);
  }

  // foundation slab
  if (slab > 0) box(1.6, 2.6, 7.4, 7.4, 0, .35 * slab, C.slabTop, C.slab, "#c9bead", "rgba(26,22,18,.22)", 1);

  // walls rise as a blueprint, then turn solid
  const hgt = 3 * walls, z0 = .35;
  if (walls > 0) {
    const wire = `rgba(26,22,18,${.7 - .5 * fill})`;
    line([2, 3, z0], [2, 3, z0 + hgt], C.gold, (1 - fill) * .6); line([2, 3, z0 + hgt], [7, 3, z0 + hgt], C.gold, (1 - fill) * .6); line([2, 3, z0 + hgt], [2, 7, z0 + hgt], C.gold, (1 - fill) * .6);
    poly([[2, 7, z0], [7, 7, z0], [7, 7, z0 + hgt], [2, 7, z0 + hgt]], `rgba(251,248,243,${fill})`, wire);
    poly([[7, 3, z0], [7, 7, z0], [7, 7, z0 + hgt], [7, 3, z0 + hgt]], `rgba(227,218,203,${fill})`, wire);
    if (roof < 1) poly([[2, 3, z0 + hgt], [7, 3, z0 + hgt], [7, 7, z0 + hgt], [2, 7, z0 + hgt]], `rgba(201,190,173,${fill * .5})`, wire);
    // windows and door, cut once the walls are up
    const cut = clamp(walls * 2 - 1, 0, 1), glow = win * (.85 + .15 * Math.sin(t * 3));
    const wcol = win > 0 ? `rgba(232,198,140,${.3 + .7 * glow})` : "#d7cdbd";
    g.shadowColor = C.gold; g.shadowBlur = lite ? 0 : 18 * win;
    [[2.5, 3.6], [4.1, 5.1]].forEach(([a, b]) => poly([[a, 7, 1.5], [b, 7, 1.5], [b, 7, 2.6], [a, 7, 2.6]], wcol, null, cut * fill));
    poly([[7, 3.6, 1.5], [7, 5.4, 1.5], [7, 5.4, 2.6], [7, 3.6, 2.6]], wcol, null, cut * fill);
    g.shadowBlur = 0;
    poly([[5.7, 7, z0], [6.6, 7, z0], [6.6, 7, 2.3], [5.7, 7, 2.3]], "#2b241d", null, cut * fill);
    poly([[7, 5.9, z0], [7, 6.6, z0], [7, 6.6, 2.6], [7, 5.9, 2.6]], "#3a3027", null, cut * fill * .9);
  }

  // roof drops in from above
  if (roof > 0) {
    const dz = (1 - roof) * 5, e = 3.35 + dz, r = 5.35 + dz;
    poly([[7, 3, e], [7, 7, e], [7, 5, r]], C.wallB, "rgba(26,22,18,.12)", roof);
    poly([[1.7, 7.35, e - .15], [7.3, 7.35, e - .15], [7.3, 5, r], [1.7, 5, r]], "#2b241d", "#1a1612", roof);
    line([1.7, 5, r], [7.3, 5, r], C.gold, roof, 2);
    for (let i = 1; i < 6; i++) { const x = 1.7 + i * 5.6 / 6; line([x, 7.35, e - .15], [x, 5, r], "#4a3f33", roof * .5, 1); }
    box(5.6, 4.4, 6.2, 5, r - 1, r + .7, "#ece4d6", "#d9cfbf", "#c9bead", null, roof);
  }

  // garden: path, lamps, front trees, fireflies
  if (env > 0) {
    for (let i = 0; i < 4; i++) { const y = 7.6 + i * .65; poly([[5.85, y, 0], [6.45, y, 0], [6.45, y + .4, 0], [5.85, y + .4, 0]], "#fbf8f3", null, clamp(env * 4 - i * .5, 0, 1)); }
    [[5.2, 9.4], [7.2, 9.4]].forEach(([x, y]) => { const a = clamp(env * 2 - 1, 0, 1); line([x, y, 0], [x, y, 1.2], "#8f8575", a, 2); g.shadowColor = C.gold; g.shadowBlur = lite ? 0 : 16; poly([[x - .12, y, 1.2], [x + .12, y, 1.2], [x + .12, y, 1.45], [x - .12, y, 1.45]], C.gold, null, a); g.shadowBlur = 0; });
    TREES.forEach(([x, y, h, d, c]) => { if (x + y >= 11) tree(x, y, h, (env - d) / (1 - d), c ? "#d8c3a0" : "#b8b59c", c ? "#b39a72" : "#8f8b70"); });
    g.fillStyle = C.gold;
    FLIES.forEach(([x, y, o, sp]) => { const z = ((t * sp * .4 + o) % 1) * 6, [fx, fy] = P(x, y, z); g.globalAlpha = env * Math.sin(Math.PI * (z / 6)) * .9; g.beginPath(); g.arc(fx, fy, Math.max(1.2, view.s * .06), 0, 7); g.fill(); });
    g.globalAlpha = 1;
  }
  g.restore();

  // overlays
  const key = p.toFixed(3);
  if (key === styled) return;
  styled = key;
  browser.style.opacity = seg(.78, .88).toFixed(3);
  browser.classList.toggle("live", m > .95);
  browser.querySelector(".btn").tabIndex = m > .95 ? 0 : -1;
  head.style.opacity = stepList.style.opacity = (1 - seg(.76, .84)).toFixed(3);
  prog.style.setProperty("--p", p.toFixed(4));
  const n = p < .1 ? 0 : p < .2 ? 1 : p < .44 ? 2 : p < .58 ? 3 : p < .76 ? 4 : 5;
  if (n !== shown || !steps[n].classList.contains("on")) { shown = n; steps.forEach((s, i) => s.classList.toggle("on", i === n)); }
}
const progress = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight), 0, 1); };
let last = 0, styled = "";
const loop = (now) => {
  raf = 0;
  target = progress();
  const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
  p = reduced || Math.abs(target - p) < .0005 ? target : p + (target - p) * (1 - Math.exp(-dt * 9));
  draw(now);
  // keep animating while gliding or while the garden lives; otherwise sleep until the next scroll
  if (visible && !reduced && (p !== target || p > .6)) raf = requestAnimationFrame(loop); else last = 0;
};
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
new IntersectionObserver((en) => { visible = en[0].isIntersecting; kick(); }).observe(sec);
addEventListener("scroll", kick, { passive: true });
addEventListener("resize", () => { resize(); measure(); kick(); });
resize(); kick();
if (document.fonts) document.fonts.ready.then(() => { measure(); kick(); });
}
