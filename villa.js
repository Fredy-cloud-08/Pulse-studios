/* Webdesign page: scrolling builds a modern timber villa in 3D, piece by piece. A truck delivers timber,
   formwork and a concrete slab, posts and beams one by one, wall panels and glass, a crane lifts the
   floor and the roof plates, rafters, then deck, pool and garden. Finally the view shrinks into the hero
   of an example website that can be scrolled. Everything is a function of scroll progress p. */
import * as THREE from "./vendor/three.module.min.js";

const $ = (id) => document.getElementById(id);
const sec = $("bau"), stage = $("b-stage"), cv = $("build-c"), browser = $("browser"), slot = $("slot"), site = $("site");
const shots = [...document.querySelectorAll("[data-shot]")];
const steps = [...document.querySelectorAll("#b-steps li")], prog = $("b-prog"), head = stage.querySelector(".b-head"), stepList = $("b-steps");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lite = matchMedia("(pointer: coarse), (max-width: 760px)").matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b), lerp = (a, b, t) => a + (b - a) * t, ss = (t) => t * t * (3 - 2 * t);
let p = 0;
const seg = (a, b) => ss(clamp((p - a) / (b - a), 0, 1));
// n pieces appear one after another between a and b, each dropping in from above
const seq = (i, n, a, b, dur = .025) => clamp((p - (a + (n > 1 ? i * (b - a - dur) / (n - 1) : 0))) / dur, 0, 1);

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); }
catch { browser.style.opacity = 1; browser.classList.add("live", "done"); throw new Error("WebGL not available: showing the finished website only"); }
const DPR = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0); renderer.autoClear = false;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 1, 600);
scene.add(new THREE.HemisphereLight(0xeef1ff, 0xd9cdb6, 1.45));
const sun = new THREE.DirectionalLight(0xfff0db, 3.1);
sun.position.set(-24, 38, 22); sun.castShadow = true;
sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 130 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
scene.add(sun);

/* ---------- procedural textures ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
const tex = (w, h, draw, rep = [1, 1]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
// vertical boards with grain; base colour, board width in px
const boards = (base, dark, bw = 16, rep = [1, 1]) => tex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += bw) {
    g.fillStyle = `rgba(${Math.random() < .5 ? "255,240,220" : "40,20,5"},${rnd(.03, .12)})`; g.fillRect(x, 0, bw, h);
    for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(${dark},${rnd(.08, .22)})`; g.lineWidth = rnd(.5, 1.5); g.beginPath(); const x0 = x + rnd(2, bw - 2); g.moveTo(x0, 0); g.bezierCurveTo(x0 + rnd(-3, 3), h * .3, x0 + rnd(-3, 3), h * .7, x0 + rnd(-2, 2), h); g.stroke(); }
    g.fillStyle = `rgba(${dark},.45)`; g.fillRect(x, 0, 1.5, h);
  }
}, rep);
const noise = (base, spots, n, rep) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = rnd(.05, .25); g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); } g.globalAlpha = 1; }, rep);
const radial = tex(256, 256, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, w * .22, w / 2, w / 2, w / 2); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
radial.colorSpace = THREE.NoColorSpace;
const lattice = tex(64, 64, (g) => { g.strokeStyle = "#fff"; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); });

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
const mat = {
  ground: M(0xe6dfd2, { alphaMap: radial, transparent: true }),
  soil: M(0xffffff, { map: noise("#cbbfa8", ["#8f7f66", "#e8dcc6", "#a89878"], 3000, [8, 6]) }),
  grass: M(0xffffff, { map: noise("#8aa865", ["#5f7f42", "#a8c27c", "#6d8d4c"], 6000, [10, 8]), roughness: 1, transparent: true }),
  concrete: M(0xffffff, { map: noise("#d3d0c9", ["#9a968e", "#efece6"], 2500, [3, 3]), roughness: .95 }),
  larch: M(0xffffff, { map: boards("#c8955f", "70,38,12", 14, [3, 1]), roughness: .75 }),
  charred: M(0xffffff, { map: boards("#3a342f", "10,8,6", 18, [3, 1]), roughness: .9 }),
  glulam: M(0xffffff, { map: boards("#ddb27a", "110,70,30", 64, [1, 1]), roughness: .7 }),
  clt: M(0xffffff, { map: boards("#e6c89b", "120,80,40", 32, [4, 1]), roughness: .75 }),
  deck: M(0xffffff, { map: boards("#b07a4c", "60,30,10", 32, [1, 6]), roughness: .8 }),
  form: M(0xffffff, { map: boards("#d9b57d", "100,60,20", 40, [2, 1]) }),
  roof: M(0x3b3d42, { roughness: .95 }), dark: M(0x2b2b30, { roughness: .6 }),
  glass: M(0x9fc0dc, { roughness: .04, metalness: .3, transparent: true, opacity: .5 }),
  inside: M(0xe8d9c2, { emissive: 0xffc27a, emissiveIntensity: 0 }),
  water: M(0x52b0da, { roughness: .06, metalness: .1, transparent: true, opacity: .9, emissive: 0x1a6f9c, emissiveIntensity: .25 }),
  poolIn: M(0xa6d8ef, { roughness: .4 }), stone: M(0xffffff, { map: noise("#ebe7df", ["#bdb7ab"], 1500, [2, 2]), roughness: .9 }),
  road: M(0xffffff, { map: noise("#56585f", ["#3b3d43", "#6f7178"], 4000, [20, 1]), roughness: .95 }), line: M(0xf2f2f2),
  crane: M(0xf0b429, { alphaMap: lattice, alphaTest: .5, side: THREE.DoubleSide, roughness: .5 }), craneS: M(0xf0b429, { roughness: .5 }),
  cab: M(0x1f2a4d, { roughness: .4 }), peach: M(0xf5b69e, { roughness: .5 }), tire: M(0x1b1b1e, { roughness: .9 }),
  trunk: M(0x6b4f3a), hedge: M(0x56763f, { roughness: 1 }), lamp: M(0xfff1d6, { emissive: 0xffd59a, emissiveIntensity: 0 }),
  grid: new THREE.LineBasicMaterial({ color: 0x2d5fb0, transparent: true, opacity: 0 })
};

function box(w, h, d, m, x, y, z, parent = scene) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
const group = (parent = scene, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const shadowy = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };
// a piece that drops into its place: remembers where it belongs
const piece = (o) => { o.userData.home = o.position.clone(); return o; };
const drop = (o, t, h = 3) => { o.visible = t > 0; o.position.copy(o.userData.home); o.position.y += (1 - ss(t)) * h; };

/* ---------- site ---------- */
const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 64), mat.ground); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const plotS = new THREE.Mesh(new THREE.PlaneGeometry(40, 28), mat.soil); plotS.rotation.x = -Math.PI / 2; plotS.position.y = .01; plotS.receiveShadow = true; scene.add(plotS);
const lawn = new THREE.Mesh(new THREE.PlaneGeometry(40, 28), mat.grass); lawn.rotation.x = -Math.PI / 2; lawn.position.y = .02; lawn.receiveShadow = true; scene.add(lawn);
const grid = new THREE.LineSegments((() => { const g = new THREE.BufferGeometry(), v = []; for (let x = -20; x <= 20; x += 2) v.push(x, .04, -14, x, .04, 14); for (let z = -14; z <= 14; z += 2) v.push(-20, .04, z, 20, .04, z); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return g; })(), mat.grid);
scene.add(grid);
const stakes = [[-7.5, -5.5], [7.5, -5.5], [-7.5, 5.5], [7.5, 5.5]].map(([x, z]) => box(.2, 1.1, .2, mat.peach, x, .55, z));
const road = box(140, .06, 6, mat.road, 0, .03, 19); road.castShadow = false;
for (let x = -66; x < 70; x += 6) box(2.6, .07, .2, mat.line, x, .04, 19).castShadow = false;

/* ---------- foundation: formwork, then concrete ---------- */
const SX = 15, SZ = 10.6;
const form = [[SX + .3, .1, 0, -SZ / 2 - .1], [SX + .3, .1, 0, SZ / 2 + .1], [.1, SZ, -SX / 2 - .1, 0], [.1, SZ, SX / 2 + .1, 0]].map(([w, d, x, z]) => piece(box(w + (w < 1 ? .1 : 0), .6, d + (d < 1 ? .1 : 0), mat.form, x, .3, z)));
const slab = box(SX, .5, SZ, mat.concrete, 0, .25, 0);

/* ---------- ground floor: posts, beams, walls, glass ---------- */
const Y0 = .5, H0 = 3.2, Y1 = Y0 + H0, T = .3;
const ring = (x0, x1, z0, z1, nx, nz) => { const out = []; for (let i = 0; i < nx; i++) { const x = lerp(x0, x1, i / (nx - 1)); out.push([x, z1], [x, z0]); } for (let j = 1; j < nz - 1; j++) { const z = lerp(z0, z1, j / (nz - 1)); out.push([x0, z], [x1, z]); } return out; };
const posts0 = ring(-5.85, 5.85, -3.85, 3.85, 7, 5).map(([x, z]) => piece(box(T, H0, T, mat.glulam, x, Y0 + H0 / 2, z)));
const beams0 = [[12, T, 0, 3.85], [12, T, 0, -3.85], [T, 8, -5.85, 0], [T, 8, 5.85, 0]].map(([w, d, x, z]) => piece(box(w, .35, d, mat.glulam, x, Y1 - .17, z)));
const inside0 = box(11.3, H0 - .1, 7.3, mat.inside, 0, Y0 + H0 / 2, 0); inside0.castShadow = false;
const walls0 = [];
for (let i = 0; i < 6; i++) walls0.push(piece(box(1.95, H0, .16, mat.charred, -4.875 + i * 1.95, Y0 + H0 / 2, -3.95)));            // back
for (let j = 0; j < 4; j++) walls0.push(piece(box(.16, H0, 1.95, mat.charred, -5.95, Y0 + H0 / 2, -2.925 + j * 1.95)));            // left
for (let j = 0; j < 4; j++) walls0.push(piece(box(.16, H0, 1.95, j === 1 || j === 2 ? mat.glass : mat.charred, 5.95, Y0 + H0 / 2, -2.925 + j * 1.95))); // right, with window
for (let i = 0; i < 6; i++) walls0.push(piece(box(1.95, H0 - .35, .08, i === 0 ? mat.larch : mat.glass, -4.875 + i * 1.95, Y0 + (H0 - .35) / 2, 3.92))); // front: door, glass

/* ---------- upper floor: CLT plate by crane, posts, beams, walls ---------- */
const OX = 2, OW = 14, OD = 8;               // upper floor centre x, size (cantilever to the right)
const plateMat = [mat.clt, mat.clt, mat.clt, mat.clt, mat.clt, mat.clt];
const floor1 = box(OW + .6, .35, OD + .6, plateMat, 0, 0, 0);
const Y2 = Y1 + .35, H1 = 3, Y3 = Y2 + H1;
const posts1 = ring(OX - OW / 2 + .15, OX + OW / 2 - .15, -3.85, 3.85, 7, 5).map(([x, z]) => piece(box(T, H1, T, mat.glulam, x, Y2 + H1 / 2, z)));
const beams1 = [[OW, T, OX, 3.85], [OW, T, OX, -3.85], [T, OD, OX - OW / 2 + .15, 0], [T, OD, OX + OW / 2 - .15, 0]].map(([w, d, x, z]) => piece(box(w, .35, d, mat.glulam, x, Y3 - .17, z)));
const inside1 = box(OW - .7, H1 - .1, OD - .7, mat.inside, OX, Y2 + H1 / 2, 0); inside1.castShadow = false;
const walls1 = [], n1 = 7, pw = OW / n1;
for (let i = 0; i < n1; i++) walls1.push(piece(box(pw, H1, .16, mat.larch, OX - OW / 2 + pw * (i + .5), Y2 + H1 / 2, -3.95)));
for (let j = 0; j < 4; j++) walls1.push(piece(box(.16, H1, 2, mat.larch, OX - OW / 2 - .05, Y2 + H1 / 2, -3 + j * 2)));
for (let j = 0; j < 4; j++) walls1.push(piece(box(.16, H1, 2, j === 1 || j === 2 ? mat.glass : mat.larch, OX + OW / 2 + .05, Y2 + H1 / 2, -3 + j * 2)));
for (let i = 0; i < n1; i++) { const glassy = i >= 2; walls1.push(piece(box(pw, glassy ? H1 - .35 : H1, glassy ? .08 : .16, glassy ? mat.glass : mat.larch, OX - OW / 2 + pw * (i + .5), Y2 + (glassy ? (H1 - .35) / 2 : H1 / 2), 3.95))); }
const rafters = []; for (let i = 0; i < 13; i++) rafters.push(piece(box(.22, .3, OD + .8, mat.glulam, OX - OW / 2 - .2 + i * (OW + .4) / 12, Y3 + .15, 0)));
const roofPlate = box(OW + 1.2, .35, OD + 1.4, [mat.larch, mat.larch, mat.roof, mat.clt, mat.larch, mat.larch], 0, 0, 0);
const FLOOR_HOME = new THREE.Vector3(OX, Y1 + .175, 0), ROOF_HOME = new THREE.Vector3(OX, Y3 + .3 + .175, 0);
const STAGE = new THREE.Vector3(-19, 0, 7.5); // the two plates lie here, roof plate below, floor plate on top

/* ---------- garden ---------- */
const deck = []; for (let i = 0; i < 14; i++) deck.push(piece(box(6.2, .1, .3, mat.deck, -3.2, .07, 4.9 + i * .33)));
const pool = group(scene, 4.6, 0, 7.1);
box(8.6, .25, .5, mat.stone, 0, .12, -2.05, pool); box(8.6, .25, .5, mat.stone, 0, .12, 2.05, pool);
box(.5, .25, 3.6, mat.stone, -4.05, .12, 0, pool); box(.5, .25, 3.6, mat.stone, 4.05, .12, 0, pool);
box(7.6, .04, 3.6, mat.poolIn, 0, .03, 0, pool).castShadow = false;
const water = box(7.6, .04, 3.6, mat.water, 0, .05, 0, pool); water.castShadow = false;
const path = []; for (let i = 0; i < 6; i++) path.push(piece(box(1.6, .08, .9, mat.stone, -5.2 + (i % 2) * .3, .05, 9 + i * 1.5)));
const leaf = [0x6b8b4a, 0x5b7a3f, 0x7f9c58, 0x4e6b36, 0x86a35e].map((c) => M(c, { flatShading: true, roughness: 1 }));
const blob = new THREE.IcosahedronGeometry(1, 2);
function tree(x, z, s, kind, delay) {
  const t = group(scene, x, 0, z), k = Math.floor(Math.random() * 5), h = kind ? 1 : 2.4;
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.1 * s, .2 * s, h * s, 7), mat.trunk); tr.position.y = h * s / 2; t.add(tr);
  if (kind) for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(blob, leaf[(k + i) % 5]); c.scale.set((.95 - i * .2) * s, (1.6 - i * .2) * s, (.95 - i * .2) * s); c.position.y = (2 + i * 1.5) * s; t.add(c); }
  else for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(blob, leaf[(k + i) % 5]), r = rnd(.65, 1.15) * s, a = Math.random() * 6.28, d = rnd(.2, 1.3) * s; c.scale.set(r, r * .85, r); c.position.set(Math.cos(a) * d, rnd(2.6, 4.2) * s, Math.sin(a) * d); t.add(c); }
  // a few branches
  if (!kind) for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.04 * s, .07 * s, 1.3 * s, 5), mat.trunk); b.position.set(0, 2.4 * s, 0); b.rotation.set(rnd(-.8, .8), 0, rnd(-.8, .8)); t.add(b); }
  shadowy(t); t.userData.delay = delay; t.rotation.y = Math.random() * 6; return t;
}
const trees = [
  [-15, -10, 1.25, 0, 0], [-11, -12, 1, 0, .08], [14, -9, 1.35, 0, .05], [17, -2, 1.05, 0, .14], [-16, 3, .95, 0, .2], [16, 10, 1.1, 0, .1], [-12, 12.5, .8, 0, .25], [11.5, 13.5, .75, 0, .3],
  [-6, -10, 1, 1, .12], [-2.5, -10.5, 1.05, 1, .17], [1, -10, .95, 1, .22], [4.5, -10.5, 1.05, 1, .27], [8, -10, 1, 1, .32]
].map((a) => tree(...a));
const hedges = [[-19.2, 0, .9, 24], [19.2, 0, .9, 24]].map(([x, z, w, d]) => box(w, 1.2, d, mat.hedge, x, .6, z));
const bushes = [[-7.6, 4.8], [-1, 9.6], [-13, 8], [10.5, 5], [12, 1]].map(([x, z]) => { const b = new THREE.Mesh(blob, leaf[1]); b.position.set(x, .45, z); scene.add(shadowy(b)); return b; });
const lamps = [[-6.4, 10.5], [-6.4, 14], [-3.6, 12]].map(([x, z]) => { const g = group(scene, x, 0, z); box(.12, 1, .12, mat.dark, 0, .5, 0, g); box(.3, .3, .3, mat.lamp, 0, 1.1, 0, g); return g; });

/* ---------- truck with timber ---------- */
const truck = group(scene, -70, 0, 19);
box(2.4, 2.5, 2.5, mat.cab, 3.4, 1.85, 0, truck);
box(.08, 1, 2.1, mat.glass, 4.62, 2.4, 0, truck);
box(2.42, .35, 2.52, mat.peach, 3.4, 1.2, 0, truck);
box(6.4, .35, 2.5, mat.dark, -1.1, 1.1, 0, truck);
const wheels = [];
[3.4, -1.8, -3.2].forEach((x) => [-1.15, 1.15].forEach((z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .4, 16), mat.tire); w.rotation.x = Math.PI / 2; w.position.set(x, .55, z); w.castShadow = true; truck.add(w); wheels.push(w); }));
const bundle = group(scene); // a stack of glulam beams
for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) box(5.6, .28, .4, mat.glulam, 0, -.3 + r * .3, -.66 + c * .44, bundle);
const TRUCK_STOP = -4.4, BUNDLE_ON_TRUCK = new THREE.Vector3(-1.1, 1.72, 0), BUNDLE_ON_SLAB = new THREE.Vector3(-1, Y0 + .45, -1.2);

/* ---------- tower crane ---------- */
const CR = new THREE.Vector3(-12, 0, -7), MAST = 20, JIB = 28;
const crane = group(scene, CR.x, 0, CR.z);
box(3.2, .6, 3.2, mat.concrete, 0, .3, 0, crane);
box(1, MAST, 1, mat.crane, 0, MAST / 2, 0, crane);
const slew = group(crane, 0, MAST, 0);
box(JIB, 1, 1, mat.crane, JIB / 2 - 1, .5, 0, slew);
box(8, .8, .9, mat.crane, -4.5, .4, 0, slew);
box(1.6, 1.6, 1.3, mat.concrete, -7.5, -.4, 0, slew);
box(1.5, 1.5, 1.5, mat.craneS, .9, -.9, 1.1, slew);
box(.7, 4, .7, mat.crane, 0, 3, 0, slew);
slew.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(JIB - 2, 1, 0), new THREE.Vector3(0, 5, 0), new THREE.Vector3(-8, .8, 0)]), new THREE.LineBasicMaterial({ color: 0x8a6a20 })));
const trolley = box(1, .4, 1.1, mat.dark, 10, -.2, 0, slew);
const cable = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 6), mat.dark); slew.add(cable);
const hook = box(.6, .7, .6, mat.peach, 10, -5, 0, slew);
shadowy(crane);

// hook position over time: [p, x, y, z]. Bundle from truck to slab, floor plate, then roof plate.
const BT = BUNDLE_ON_TRUCK.clone().add(new THREE.Vector3(TRUCK_STOP, 0, 19));
const HOOK = [
  [0, 2, 16, 0], [.14, BT.x, BT.y + .75, BT.z], [.17, BT.x, 14, BT.z], [.2, BUNDLE_ON_SLAB.x, 14, BUNDLE_ON_SLAB.z], [.22, BUNDLE_ON_SLAB.x, BUNDLE_ON_SLAB.y + .75, BUNDLE_ON_SLAB.z],
  [.26, 0, 15, 0], [.34, STAGE.x, .7 + .3, STAGE.z], [.37, STAGE.x, 15, STAGE.z], [.4, OX, 15, 0], [.43, OX, FLOOR_HOME.y + .475, 0],
  [.47, OX, 17, 0], [.52, STAGE.x, .35 + .3, STAGE.z], [.55, STAGE.x, 16, STAGE.z], [.58, OX, 16, 0], [.62, OX, ROOF_HOME.y + .475, 0], [.66, OX, 18, 0], [1, OX, 18, 0]
];
const hookAt = (q) => {
  let i = 1; while (i < HOOK.length - 1 && q > HOOK[i][0]) i++;
  const a = HOOK[i - 1], b = HOOK[i], t = ss(clamp((q - a[0]) / (b[0] - a[0]), 0, 1));
  return new THREE.Vector3(lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t));
};
const under = (h, dy) => h.clone().add(new THREE.Vector3(0, -dy, 0));

/* ---------- layout ---------- */
let W = 0, H = 0, slotR = { x: 0, y: 0, w: 1, h: 1 }, done = false;
function measure() { const sr = stage.getBoundingClientRect(), rr = slot.getBoundingClientRect(); slotR = { x: rr.left - sr.left, y: rr.top - sr.top + site.scrollTop, w: rr.width, h: rr.height }; }
function resize() { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H, false); measure(); shots.forEach((s) => s.removeAttribute("src")); done = false; browser.classList.remove("done"); }

function aim(az, el, R, aspect, shift = 0, lift = 0) {
  camera.position.set(R * Math.cos(el) * Math.sin(az), R * Math.sin(el), R * Math.cos(el) * Math.cos(az));
  camera.lookAt(1, 3 + lift, 2); camera.aspect = aspect; camera.clearViewOffset();
  if (shift) camera.setViewOffset(1000, 1000 / aspect, -1000 * shift, 0, 1000, 1000 / aspect);
  camera.updateProjectionMatrix();
}
function renderIn(r) {
  renderer.setScissorTest(false); renderer.clear();
  renderer.setViewport(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissor(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissorTest(true);
  renderer.render(scene, camera);
}
// copy what was just rendered into the slot rectangle into an image
function grab(r) {
  const c = document.createElement("canvas"); c.width = Math.round(r.w * DPR); c.height = Math.round(r.h * DPR);
  c.getContext("2d").drawImage(cv, r.x * DPR, r.y * DPR, r.w * DPR, r.h * DPR, 0, 0, c.width, c.height);
  return c.toDataURL("image/webp", .9); // keeps transparency; Safari falls back to PNG
}

let styled = "";
function draw() {
  const grd = seg(0, .07) * (1 - seg(.62, .7)), env = seg(.64, .8), m = seg(.8, .93), glow = seg(.72, .86);
  mat.grid.opacity = .35 * grd; grid.visible = grd > 0;
  stakes.forEach((s) => { const k = seg(.02, .07) * (1 - seg(.08, .12)); s.visible = k > 0; s.scale.y = Math.max(.001, k); });
  lawn.visible = env > 0; mat.grass.opacity = env;
  // foundation: formwork boards, concrete rises, formwork comes off
  form.forEach((f, i) => { drop(f, seq(i, 4, .07, .1, .015), 2); if (p > .15) { f.visible = seg(.15, .17) < 1; f.position.y -= seg(.15, .17) * .6; } });
  const conc = seg(.1, .15); slab.visible = conc > 0; slab.scale.y = Math.max(.001, conc); slab.position.y = .25 * conc;
  // ground floor
  posts0.forEach((o, i) => drop(o, seq(i, posts0.length, .2, .27)));
  beams0.forEach((o, i) => drop(o, seq(i, 4, .26, .29)));
  walls0.forEach((o, i) => drop(o, seq(i, walls0.length, .28, .36, .02), 2.5));
  inside0.visible = p > .3;
  // upper floor
  posts1.forEach((o, i) => drop(o, seq(i, posts1.length, .43, .48)));
  beams1.forEach((o, i) => drop(o, seq(i, 4, .475, .5)));
  walls1.forEach((o, i) => drop(o, seq(i, walls1.length, .49, .56, .02), 2.5));
  rafters.forEach((o, i) => drop(o, seq(i, rafters.length, .55, .6, .015), 2));
  inside1.visible = p > .52;
  // truck
  const tx = lerp(-70, TRUCK_STOP, seg(.02, .12)) + lerp(0, 90, seg(.62, .76));
  truck.position.x = tx; wheels.forEach((w) => { w.rotation.y = -tx / .55; });
  // crane
  const craneUp = seg(.08, .15) * (1 - seg(.66, .74));
  crane.position.y = (craneUp - 1) * (MAST + 6); crane.visible = craneUp > 0;
  const h = hookAt(p), dx = h.x - CR.x, dz = h.z - CR.z, dist = clamp(Math.hypot(dx, dz), 3, JIB - 2);
  slew.rotation.y = -Math.atan2(dz, dx);
  trolley.position.x = hook.position.x = dist;
  const dropLen = MAST - .4 - h.y; hook.position.y = -.4 - dropLen; cable.position.set(dist, -.4 - dropLen / 2, 0); cable.scale.y = Math.max(.01, dropLen);
  // the bundle of beams: on the truck, on the hook, on the slab, used up as posts and beams go in
  if (p < .14) bundle.position.copy(BUNDLE_ON_TRUCK).add(truck.position); else if (p < .22) bundle.position.copy(under(h, .75)); else bundle.position.copy(BUNDLE_ON_SLAB);
  const used = seg(.2, .5); bundle.scale.y = Math.max(.001, 1 - used); bundle.visible = used < 1;
  // the two plates
  const plates = seg(.08, .12); floor1.visible = roofPlate.visible = plates > 0;
  if (p < .34) floor1.position.set(STAGE.x, .35 + .175, STAGE.z); else if (p < .43) floor1.position.copy(under(h, .475)); else floor1.position.copy(FLOOR_HOME);
  if (p < .52) roofPlate.position.set(STAGE.x, .175, STAGE.z); else if (p < .62) roofPlate.position.copy(under(h, .475)); else roofPlate.position.copy(ROOF_HOME);
  floor1.scale.y = roofPlate.scale.y = Math.max(.001, plates);
  // garden
  deck.forEach((o, i) => drop(o, seq(i, deck.length, .66, .74, .015), 1));
  path.forEach((o, i) => drop(o, seq(i, path.length, .7, .76, .015), 1));
  trees.forEach((t) => { const k = clamp((env - t.userData.delay) / (1 - t.userData.delay), 0, 1), e = k === 0 ? 0 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); t.scale.setScalar(Math.max(.001, e)); t.visible = k > 0; });
  hedges.forEach((hd) => { hd.scale.y = Math.max(.001, seg(.66, .76)); hd.visible = env > 0; });
  bushes.forEach((b) => { const k = seg(.7, .8); b.scale.set(k, .7 * k, k); b.visible = k > 0; });
  lamps.forEach((l, i) => { const k = seq(i, 3, .72, .78); l.visible = k > 0; l.scale.y = Math.max(.001, k); });
  pool.visible = env > 0; pool.scale.set(1, Math.max(.001, seg(.64, .68)), 1);
  water.visible = seg(.68, .76) > 0; water.position.y = lerp(.05, .22, seg(.68, .76));
  mat.inside.emissiveIntensity = 1.4 * glow; mat.lamp.emissiveIntensity = 2 * glow; sun.intensity = 3.1 - glow * .8;

  // camera: slow orbit; the villa sits right of the text, then moves into the hero of the example website
  const r = { x: lerp(0, slotR.x, m), y: lerp(0, slotR.y, m), w: lerp(W, slotR.w, m), h: lerp(H, slotR.h, m) };
  const aspect = r.w / r.h, narrow = W < 760;
  const az = lerp(.95, .5, p), el = lerp(.62, .38, seg(0, .7)), R = lerp(narrow ? 100 : 108, 58, m) * Math.max(1, lerp(Math.min(1.5, 1.3 / aspect), 1, m));
  if (!done) {
    aim(az, el, R, aspect, narrow ? 0 : lerp(.14, .2, m));
    renderIn(r);
  }
  // finished: freeze the hero as a picture and take two more views for the example site's gallery
  if (m > .995 && !done && W) {
    const full = { ...slotR }, src = [grab(full)];
    const g = { x: 0, y: 0, w: Math.min(W, 900), h: Math.min(W, 900) * .66 };
    aim(az + 1.25, .24, 46, g.w / g.h, 0, -.5); renderIn(g); src.push(grab(g));
    aim(az - .75, .3, 40, g.w / g.h, 0, -1); renderIn(g); src.push(grab(g));
    shots.forEach((s, i) => { s.src = src[i]; });
    renderer.setScissorTest(false); renderer.clear();
    done = true; browser.classList.add("done");
  } else if (m < .995 && done) { done = false; browser.classList.remove("done"); site.scrollTop = 0; aim(az, el, R, aspect, narrow ? 0 : lerp(.14, .2, m)); renderIn(r); }

  // overlays
  const key = p.toFixed(3);
  if (key === styled) return;
  styled = key;
  browser.style.opacity = seg(.84, .92).toFixed(3);
  browser.classList.toggle("live", m > .95);
  site.tabIndex = m > .95 ? 0 : -1;
  head.style.opacity = stepList.style.opacity = (1 - seg(.77, .84)).toFixed(3);
  prog.style.setProperty("--p", p.toFixed(4));
  const n = p < .07 ? 0 : p < .18 ? 1 : p < .4 ? 2 : p < .62 ? 3 : p < .8 ? 4 : 5;
  steps.forEach((s, i) => s.classList.toggle("on", i === n));
}

const progress = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight), 0, 1); };
let raf = 0, last = 0, visible = false;
const loop = (now) => {
  raf = 0;
  const target = progress(), dt = Math.min((now - (last || now)) / 1000, .05); last = now;
  const before = p;
  p = reduced || Math.abs(target - p) < .0004 ? target : p + (target - p) * (1 - Math.exp(-dt * 7));
  if (p !== before || !styled) draw();
  if (visible && p !== target) raf = requestAnimationFrame(loop); else last = 0;
};
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
new IntersectionObserver((en) => { visible = en[0].isIntersecting; kick(); }).observe(sec);
addEventListener("scroll", kick, { passive: true });
addEventListener("resize", () => { resize(); styled = ""; draw(); });
resize(); draw();
if (document.fonts) document.fonts.ready.then(() => { measure(); draw(); });
