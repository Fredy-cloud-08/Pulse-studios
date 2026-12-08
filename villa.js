/* Webdesign page: scrolling builds a modern villa in 3D. Surveyors' grid, a truck delivers, a crane lifts
   the wall panels and the upper floor into place, the garden grows; then the view shrinks into a browser
   window and the villa becomes the hero picture of a website you can click. Everything is a function of
   scroll progress p, so scrolling back un-builds it. */
import * as THREE from "./vendor/three.module.min.js";

const $ = (id) => document.getElementById(id);
const sec = $("bau"), stage = $("b-stage"), cv = $("build-c"), browser = $("browser"), slot = $("slot");
const steps = [...document.querySelectorAll("#b-steps li")], prog = $("b-prog"), head = stage.querySelector(".b-head"), stepList = $("b-steps");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lite = matchMedia("(pointer: coarse), (max-width: 760px)").matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b), lerp = (a, b, t) => a + (b - a) * t, ss = (t) => t * t * (3 - 2 * t);
let p = 0;
const seg = (a, b) => ss(clamp((p - a) / (b - a), 0, 1));

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); }
catch { browser.style.opacity = 1; browser.classList.add("live"); throw new Error("WebGL not available: showing the finished website only"); }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0); renderer.autoClear = false;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 1, 600);
scene.add(new THREE.HemisphereLight(0xf2f1ff, 0xd8ccb8, 1.5));
const sun = new THREE.DirectionalLight(0xfff0db, 3);
sun.position.set(-24, 38, 22); sun.castShadow = true;
sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 130 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
scene.add(sun);

/* ---------- materials, some with small canvas textures ---------- */
const tex = (w, h, draw, rep = [1, 1]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
const radial = tex(256, 256, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, w * .2, w / 2, w / 2, w / 2); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
radial.colorSpace = THREE.NoColorSpace;
const lattice = tex(64, 64, (g) => { g.strokeStyle = "#fff"; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); });
const wood = tex(128, 128, (g) => { g.fillStyle = "#a9774c"; g.fillRect(0, 0, 128, 128); for (let x = 0; x < 128; x += 8) { g.fillStyle = `rgba(60,35,15,${.15 + Math.random() * .2})`; g.fillRect(x, 0, 2, 128); g.fillStyle = `rgba(255,220,180,${Math.random() * .12})`; g.fillRect(x + 3, 0, 4, 128); } }, [3, 1]);
const stone = tex(128, 128, (g) => { g.fillStyle = "#e9e6df"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .05})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(0, 63, 128, 2); g.fillRect(63, 0, 2, 128); }, [6, 6]);

const mat = {
  ground: M(0xe8e2d6, { alphaMap: radial, transparent: true }),
  plot: M(0xd9cfbd), concrete: M(0xcfccc5, { roughness: .95 }), white: M(0xf7f5f1, { roughness: .7 }),
  dark: M(0x45474f, { roughness: .6 }), glass: M(0x8fb0cc, { roughness: .05, metalness: .3, transparent: true, opacity: .55 }),
  warm: M(0xd9d0c2, { emissive: 0xffc88a, emissiveIntensity: 0 }), wood: M(0xffffff, { map: wood, roughness: .75 }),
  deck: M(0xffffff, { map: wood, roughness: .8 }), stone: M(0xffffff, { map: stone, roughness: .9 }),
  water: M(0x58b3db, { roughness: .08, metalness: .1, transparent: true, opacity: .92, emissive: 0x1d6f9c, emissiveIntensity: .25 }),
  poolIn: M(0x9fd3ec, { roughness: .4 }), road: M(0x55575f, { roughness: .95 }), line: M(0xf4f4f4),
  crane: M(0xf0b429, { alphaMap: lattice, alphaTest: .5, side: THREE.DoubleSide, roughness: .5 }), craneS: M(0xf0b429, { roughness: .5 }),
  cab: M(0x1f2a4d, { roughness: .4 }), peach: M(0xf5b69e, { roughness: .5 }), tire: M(0x1b1b1e, { roughness: .9 }),
  trunk: M(0x6b4f3a), hedge: M(0x5f7e47, { roughness: 1 }), grid: new THREE.LineBasicMaterial({ color: 0x2d5fb0, transparent: true, opacity: 0 })
};
mat.wood.map.repeat.set(3, 1); mat.deck.map = wood.clone(); mat.deck.map.needsUpdate = true; mat.deck.map.repeat.set(1, 4); mat.deck.map.rotation = Math.PI / 2;

const shadowy = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };
function box(w, h, d, m, x, y, z, parent = scene) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
const group = (parent = scene, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

/* ---------- site ---------- */
const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 64), mat.ground); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const plot = new THREE.Mesh(new THREE.PlaneGeometry(40, 28), mat.plot); plot.rotation.x = -Math.PI / 2; plot.position.set(0, .01, 0); plot.receiveShadow = true; scene.add(plot);
const grid = new THREE.LineSegments((() => { const g = new THREE.BufferGeometry(), v = []; for (let x = -20; x <= 20; x += 2) v.push(x, .03, -14, x, .03, 14); for (let z = -14; z <= 14; z += 2) v.push(-20, .03, z, 20, .03, z); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return g; })(), mat.grid);
scene.add(grid);
const stakes = [[-8, -6], [8, -6], [-8, 6], [8, 6]].map(([x, z]) => box(.25, 1.2, .25, mat.peach, x, .6, z));
// road with a fade at both ends, driveway
const road = box(140, .06, 6, mat.road, 0, .03, 19); road.receiveShadow = true; road.castShadow = false;
for (let x = -66; x < 70; x += 6) box(2.6, .07, .2, mat.line, x, .04, 19).castShadow = false;
const drive = box(5, .05, 6, mat.stone, -9, .03, 13); drive.castShadow = false;

/* ---------- villa ---------- */
const slab = box(17, .5, 12, mat.concrete, 0, .25, 0);
const gf = group(scene, 0, .5, 0); // ground floor grows from the slab
box(6.5, 3.2, 8, mat.white, -4.25, 1.6, -.5, gf);
const glassBlock = group(gf, 2.5, 0, -.5);
box(7, 3.2, 7, mat.glass, 0, 1.6, 0, glassBlock);
const inside = box(6.6, 3, 6.6, mat.warm, 0, 1.5, 0, glassBlock); inside.castShadow = false;
for (let i = 0; i <= 5; i++) box(.16, 3.2, .16, mat.dark, -3.5 + i * 1.4, 1.6, 3.5, glassBlock);
[[-3.5, -3.5], [3.5, -3.5]].forEach(([x, z]) => box(.16, 3.2, .16, mat.dark, x, 1.6, z, glassBlock));
box(1.2, 2.4, .1, mat.wood, -4.6, 1.2, 3.52, gf); // front door
const pallet = box(4.6, .8, 2, mat.concrete, 0, 0, 0); // wall panels, delivered by truck, lifted by crane
for (let i = 1; i < 4; i++) box(4.6, .02, 2.02, mat.dark, 0, -.4 + i * .2, 0, pallet).castShadow = false;

// upper floor: a prefabricated module, cantilevered over the terrace
const up = group(scene);
box(14, 3, 7.4, mat.white, 0, 1.5, 0, up);
box(9.5, 1.5, .14, mat.glass, 1.6, 1.6, 3.72, up);
box(3.2, 3, .14, mat.wood, -5.2, 1.5, 3.72, up);
box(.14, 1.5, 4.5, mat.glass, 7.02, 1.6, 0, up);
box(14.4, .28, 7.8, mat.dark, 0, 3.14, 0, up);
const upWarm = box(9.2, 1.3, .05, mat.warm, 1.6, 1.6, 3.62, up); upWarm.castShadow = false;
const UP_HOME = new THREE.Vector3(2, 3.7, -.7), UP_STAGE = new THREE.Vector3(-19, 0, 7.5);

// pool and deck
const pool = group(scene, 4.5, 0, 9.2);
box(10.4, .3, .6, mat.stone, 0, .15, -2.3, pool); box(10.4, .3, .6, mat.stone, 0, .15, 2.3, pool);
box(.6, .3, 4, mat.stone, -4.9, .15, 0, pool); box(.6, .3, 4, mat.stone, 4.9, .15, 0, pool);
box(9.2, .05, 4, mat.poolIn, 0, .03, 0, pool).castShadow = false;
const water = box(9.2, .05, 4, mat.water, 0, .05, 0, pool); water.castShadow = false;
const deck = box(6.5, .14, 5.2, mat.deck, -4.6, .07, 9.2);

// trees: trunks with clusters of leaves, round and columnar; hedges
const leaf = [0x6b8b4a, 0x5b7a3f, 0x7f9c58, 0x4e6b36].map((c) => M(c, { flatShading: true, roughness: 1 }));
const blob = new THREE.IcosahedronGeometry(1, 1);
function tree(x, z, s, kind, delay) {
  const t = group(scene, x, 0, z), k = Math.floor(Math.random() * 4);
  const h = kind ? 1 : 2.4;
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.12 * s, .2 * s, h * s, 6), mat.trunk); tr.position.y = h * s / 2; t.add(tr);
  if (kind) { const c = new THREE.Mesh(blob, leaf[k]); c.scale.set(.9 * s, 3.4 * s, .9 * s); c.position.y = 3.6 * s; t.add(c); }
  else for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(blob, leaf[(k + i) % 4]), r = (.9 + Math.random() * .6) * s; c.scale.setScalar(r); c.position.set((Math.random() - .5) * 1.8 * s, (2.8 + Math.random() * 1.4) * s, (Math.random() - .5) * 1.8 * s); c.rotation.set(Math.random() * 3, Math.random() * 3, 0); t.add(c); }
  shadowy(t); t.userData.delay = delay; t.rotation.y = Math.random() * 6; return t;
}
const trees = [
  [-15, -10, 1.2, 0, 0], [-11, -12, 1, 0, .08], [14, -9, 1.3, 0, .05], [17, -2, 1, 0, .14], [-16, 3, .9, 0, .2], [15, 11, 1.1, 0, .1], [-3, 13.4, .8, 0, .25], [11, 14, .7, 0, .3],
  [-6, -10, 1, 1, .12], [-2.5, -10.5, 1, 1, .17], [1, -10, 1, 1, .22], [4.5, -10.5, 1, 1, .27], [8, -10, 1, 1, .32]
].map((a) => tree(...a));
const hedges = [[-19.2, 0, .9, 24], [19.2, 0, .9, 24]].map(([x, z, w, d]) => box(w, 1.2, d, mat.hedge, x, .6, z));
const bushes = [[-7.5, 4.6], [-2, 4.6], [-12, 9], [10.5, 5]].map(([x, z]) => { const b = new THREE.Mesh(blob, leaf[1]); b.position.set(x, .5, z); b.scale.set(1, .7, 1); scene.add(shadowy(b)); return b; });

/* ---------- truck ---------- */
const truck = group(scene, -70, 0, 19);
box(2.4, 2.5, 2.5, mat.cab, 3.4, 1.85, 0, truck);
box(.08, 1, 2.1, mat.glass, 4.62, 2.4, 0, truck);
box(2.42, .35, 2.52, mat.peach, 3.4, 1.2, 0, truck);
box(6.4, .35, 2.5, mat.dark, -1.1, 1.1, 0, truck);
const wheels = [];
[3.4, -1.8, -3.2].forEach((x) => [-1.15, 1.15].forEach((z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .4, 16), mat.tire); w.rotation.x = Math.PI / 2; w.position.set(x, .55, z); w.castShadow = true; truck.add(w); wheels.push(w); }));
const TRUCK_STOP = -4.4, PALLET_ON_TRUCK = new THREE.Vector3(-.6, 1.675, 0);

/* ---------- tower crane ---------- */
const CR = new THREE.Vector3(-12, 0, -7), MAST = 18, JIB = 27;
const crane = group(scene, CR.x, 0, CR.z);
box(3.2, .6, 3.2, mat.concrete, 0, .3, 0, crane);
box(1, MAST, 1, mat.crane, 0, MAST / 2, 0, crane);
const slew = group(crane, 0, MAST, 0);
box(JIB, 1, 1, mat.crane, JIB / 2 - 1, .5, 0, slew);
box(8, .8, .9, mat.crane, -4.5, .4, 0, slew);
box(1.6, 1.6, 1.3, mat.concrete, -7.5, -.4, 0, slew);
box(1.5, 1.5, 1.5, mat.craneS, .9, -.9, 1.1, slew);
box(.7, 4, .7, mat.crane, 0, 3, 0, slew);
const ties = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(JIB - 2, 1, 0), new THREE.Vector3(0, 5, 0), new THREE.Vector3(-8, .8, 0)]), new THREE.LineBasicMaterial({ color: 0x8a6a20 }));
slew.add(ties);
const trolley = box(1, .4, 1.1, mat.dark, 10, -.2, 0, slew);
const cable = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 6), mat.dark); slew.add(cable);
const hook = box(.6, .7, .6, mat.peach, 10, -5, 0, slew);
shadowy(crane);

// where the hook is, as a function of p: [p, x, y, z]
const HOOK = [
  [0, 2, 14, 0], [.2, -5, 2.4, 19], [.26, -5, 13, 19], [.33, 0, 13, 0], [.38, 0, 1.6, 0], [.41, -8, 14, 3],
  [.44, -19, 3.55, 7.5], [.49, -19, 15, 7.5], [.53, 2, 15, -.7], [.57, 2, 7.25, -.7], [.62, 2, 16, -.7], [1, 2, 16, -.7]
];
const hookAt = (q) => {
  let i = 1; while (i < HOOK.length - 1 && q > HOOK[i][0]) i++;
  const a = HOOK[i - 1], b = HOOK[i], t = ss(clamp((q - a[0]) / (b[0] - a[0]), 0, 1));
  return new THREE.Vector3(lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t));
};

/* ---------- size and slot ---------- */
let W = 0, H = 0, slotR = { x: 0, y: 0, w: 1, h: 1 };
function measure() { const sr = stage.getBoundingClientRect(), rr = slot.getBoundingClientRect(); slotR = { x: rr.left - sr.left, y: rr.top - sr.top, w: rr.width, h: rr.height }; }
function resize() { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H, false); measure(); }

const green = new THREE.Color(0x93b06c), sand = new THREE.Color(0xd9cfbd);
let styled = "";
function draw() {
  const grd = seg(0, .08) * (1 - seg(.6, .7)), slabK = seg(.1, .2), walls = seg(.22, .42), env = seg(.58, .78), m = seg(.8, .93), glow = seg(.72, .86);
  // site
  mat.grid.opacity = .35 * grd; grid.visible = grd > 0;
  stakes.forEach((s) => { s.visible = seg(.02, .08) > 0 && env < 1; s.scale.y = Math.max(.001, seg(.02, .08) * (1 - env)); });
  plot.material.color.copy(sand).lerp(green, env);
  slab.scale.y = Math.max(.001, slabK); slab.position.y = .25 * slabK; slab.visible = slabK > 0;
  gf.scale.y = Math.max(.001, walls); gf.visible = walls > 0;
  // truck: arrives, waits, leaves
  const tx = lerp(-70, TRUCK_STOP, seg(.03, .17)) + lerp(0, 90, seg(.62, .78));
  truck.position.x = tx; wheels.forEach((w) => { w.rotation.y = -tx / .55; });
  // crane: rises, works, goes back into the ground
  const craneUp = seg(.1, .18) * (1 - seg(.6, .7));
  crane.position.y = (craneUp - 1) * (MAST + 6); crane.visible = craneUp > 0;
  const h = hookAt(p), dx = h.x - CR.x, dz = h.z - CR.z, dist = clamp(Math.hypot(dx, dz), 3, JIB - 2);
  slew.rotation.y = -Math.atan2(dz, dx);
  trolley.position.x = hook.position.x = dist;
  const drop = MAST - .4 - h.y; hook.position.y = -.4 - drop; cable.position.set(dist, -.4 - drop / 2, 0); cable.scale.y = Math.max(.01, drop);
  // pallet: on the truck, then on the hook, then used up in the walls
  if (p < .2) pallet.position.copy(PALLET_ON_TRUCK).add(truck.position); else pallet.position.copy(h).add(new THREE.Vector3(0, -.75, 0));
  pallet.visible = p < .385;
  // upper floor module: lies on site, flies on the hook, sits on the ground floor
  up.visible = seg(.12, .17) > 0; up.scale.y = Math.max(.001, seg(.12, .17));
  if (p < .44) up.position.copy(UP_STAGE); else if (p < .57) up.position.copy(h).add(new THREE.Vector3(0, -3.55, 0)); else up.position.copy(UP_HOME);
  // garden
  trees.forEach((t) => { const k = clamp((env - t.userData.delay) / (1 - t.userData.delay), 0, 1), e = k === 0 ? 0 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); t.scale.setScalar(Math.max(.001, e)); t.visible = k > 0; });
  hedges.forEach((hd) => { hd.scale.y = Math.max(.001, seg(.6, .72)); hd.visible = env > 0; });
  bushes.forEach((b) => { const k = seg(.64, .76); b.scale.set(k, .7 * k, k); b.visible = k > 0; });
  pool.visible = deck.visible = env > 0; pool.scale.set(1, Math.max(.001, seg(.58, .64)), 1); deck.scale.y = Math.max(.001, seg(.6, .66));
  water.visible = seg(.64, .74) > 0; water.position.y = lerp(.05, .24, seg(.64, .74));
  mat.warm.emissiveIntensity = 1.6 * glow; sun.intensity = 3 - glow * .9;

  // camera: a slow orbit; on the stage the villa sits right of the text, then everything moves into the slot
  const full = { x: 0, y: 0, w: W, h: H }, r = { x: lerp(full.x, slotR.x, m), y: lerp(full.y, slotR.y, m), w: lerp(W, slotR.w, m), h: lerp(H, slotR.h, m) };
  const aspect = r.w / r.h, narrow = W < 760;
  const az = lerp(.95, .45, p) + lerp(0, -.05, m), el = lerp(.62, .42, seg(0, .6)), R = lerp(narrow ? 100 : 108, 84, m) * Math.max(1, lerp(Math.min(1.5, 1.3 / aspect), 1, m));
  camera.position.set(R * Math.cos(el) * Math.sin(az), R * Math.sin(el), R * Math.cos(el) * Math.cos(az));
  camera.lookAt(1, 2.5, 2);
  camera.aspect = aspect;
  if (narrow) camera.setViewOffset(r.w, r.h, 0, -r.h * .08 * (1 - m), r.w, r.h); else camera.setViewOffset(r.w, r.h, -r.w * .14 * (1 - m), 0, r.w, r.h);
  camera.updateProjectionMatrix();
  renderer.setScissorTest(false); renderer.clear();
  renderer.setViewport(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissor(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissorTest(true);
  renderer.render(scene, camera);

  // overlays
  const key = p.toFixed(3);
  if (key === styled) return;
  styled = key;
  browser.style.opacity = seg(.84, .92).toFixed(3);
  browser.classList.toggle("live", m > .95);
  browser.querySelector(".btn").tabIndex = m > .95 ? 0 : -1;
  head.style.opacity = stepList.style.opacity = (1 - seg(.77, .84)).toFixed(3);
  prog.style.setProperty("--p", p.toFixed(4));
  const n = p < .1 ? 0 : p < .22 ? 1 : p < .42 ? 2 : p < .58 ? 3 : p < .78 ? 4 : 5;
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
