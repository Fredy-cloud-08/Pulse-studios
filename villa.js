/* Webdesign page: scrolling builds a modern villa on a plateau above a lake, with the Alps behind.
   Stakes and a concrete plinth, steel columns, the ground floor in glass, larch and concrete, then a
   crane swings three prefab modules for the upper floor (one cantilevers far out) and the roof into
   place. Grass grows, trees pop up, the pool fills, the sun sets and the lights come on. Finally the
   live picture shrinks into the hero of an example website and keeps rendering there, so the hand-over
   is seamless and the site can be scrolled. Everything is a function of scroll progress p. */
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
const seq = (i, n, a, b, dur = .02) => clamp((p - (a + (n > 1 ? i * (b - a - dur) / (n - 1) : 0))) / dur, 0, 1);

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); }
catch { browser.style.opacity = 1; browser.classList.add("live", "done"); throw new Error("WebGL not available: showing the finished website only"); }
const DPR = Math.min(devicePixelRatio || 1, lite ? 1.25 : 2);
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.setClearColor(0x000000, 0); renderer.autoClear = false;

/* ---------- noise, seeded random ---------- */
let seed = 7; const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = (a, b) => a + rand() * (b - a);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = ss(x - xi), v = ss(y - yi); return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v); };
const fbm = (x, y, o = 5) => { let a = .5, f = 1, s = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= .5; } return s; };
const ridge = (x, y, o = 6) => { let a = .5, f = 1, s = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(2 * vnoise(x * f, y * f) - 1)) ** 2; f *= 2.1; a *= .5; } return s; };

/* ---------- scene, sky, light ---------- */
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 1, 3000);
const C = (h) => new THREE.Color(h);
const DAY = { top: C(0x3c6fc0), mid: C(0x93b9e4), hor: C(0xf1e2d0), sun: C(0xfff0d8) }, DUSK = { top: C(0x1f2a64), mid: C(0x7c78b0), hor: C(0xf7ad8a), sun: C(0xff9a62) };
const skyU = { top: { value: DAY.top.clone() }, mid: { value: DAY.mid.clone() }, hor: { value: DAY.hor.clone() }, sunCol: { value: DAY.sun.clone() }, sunDir: { value: new THREE.Vector3(0, 1, 0) } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: "varying vec3 vd; void main(){ vd = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `uniform vec3 top, mid, hor, sunCol, sunDir; varying vec3 vd;
    void main(){ vec3 d = normalize(vd); float h = d.y;
      vec3 c = mix(hor, mid, smoothstep(0., .1, h)); c = mix(c, top, smoothstep(.08, .6, h));
      if (h < 0.) c = hor * .85;
      float s = max(dot(d, sunDir), 0.);
      c += sunCol * (pow(s, 900.) * 12. + pow(s, 16.) * .35 + pow(s, 3.) * .12);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}));
sky.renderOrder = -1; scene.add(sky);
scene.fog = new THREE.Fog(DAY.hor.clone(), 140, 1700);

const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x5f6b45, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0db, 3.2);
sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 4096, lite ? 1024 : 4096);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 });
sun.shadow.bias = -.0003; sun.shadow.normalBias = .04;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xfff4e8, .9); fill.position.set(60, 30, 70); scene.add(fill);
const warm = [[-4, 2.6, 0], [4, 2.6, -1], [-1, 6, -1], [7, 6, -1], [13, 6, -1]].map(([x, y, z]) => { const l = new THREE.PointLight(0xffb769, 0, 16, 1.6); l.position.set(x, y, z); scene.add(l); return l; });
const ups = [[-7, 6.2], [-2, 6.2], [3, 6.2], [8, 6.2]].map(([x, z]) => { const l = new THREE.SpotLight(0xffd2a0, 0, 14, .7, .6, 1.4); l.position.set(x, .3, z); l.target.position.set(x, 6, 4.6); scene.add(l, l.target); return l; });

// reflections: the sky rendered into an environment map, once for the day and once for the dusk
const pmrem = new THREE.PMREMGenerator(renderer);
const envFor = (pal, dir) => { skyU.top.value.copy(pal.top); skyU.mid.value.copy(pal.mid); skyU.hor.value.copy(pal.hor); skyU.sunCol.value.copy(pal.sun); skyU.sunDir.value.copy(dir);
  const s = new THREE.Scene(); s.add(new THREE.Mesh(sky.geometry, sky.material)); s.add(new THREE.Mesh(new THREE.CircleGeometry(1500, 32).rotateX(-Math.PI / 2).translate(0, -40, 0), new THREE.MeshBasicMaterial({ color: 0x4d5a3c })));
  return pmrem.fromScene(s, .02).texture; };
const sunDirAt = (k) => { const a = lerp(-.55, 4.35, k), e = lerp(.42, .045, k); return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };
const envDay = envFor(DAY, sunDirAt(0)), envDusk = envFor(DUSK, sunDirAt(1));
scene.environment = envDay;

/* ---------- procedural textures ---------- */
const tex = (w, h, draw, rep = [1, 1], srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const boards = (base, dark, bw = 16, rep = [1, 1]) => tex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += bw) {
    g.fillStyle = `rgba(${rand() < .5 ? "255,240,220" : "40,20,5"},${rnd(.03, .14)})`; g.fillRect(x, 0, bw, h);
    for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(${dark},${rnd(.06, .2)})`; g.lineWidth = rnd(.5, 1.4); g.beginPath(); const x0 = x + rnd(2, bw - 2); g.moveTo(x0, 0); g.bezierCurveTo(x0 + rnd(-3, 3), h * .3, x0 + rnd(-3, 3), h * .7, x0 + rnd(-2, 2), h); g.stroke(); }
    g.fillStyle = `rgba(${dark},.5)`; g.fillRect(x, 0, 1.2, h);
  }
}, rep);
const speckle = (base, spots, n, rep, lines = 0) => tex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = rnd(.04, .2); const r = rnd(.6, 2.4); g.fillRect(rnd(0, w), rnd(0, h), r, r); }
  g.globalAlpha = .08; for (let i = 0; i < 40; i++) { g.fillStyle = spots[0]; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(10, 60), rnd(6, 30), rnd(0, 3), 0, 7); g.fill(); }
  g.globalAlpha = .25; g.fillStyle = spots[0]; for (let i = 1; i <= lines; i++) g.fillRect(0, i * h / lines - 1, w, 1.2);
  g.globalAlpha = 1;
}, rep);
// a ripple normal map for the pool and the lake
const ripples = (rep) => tex(256, 256, (g, w, h) => {
  const d = g.createImageData(w, h), H = (x, y) => fbm(x / 22, y / 22, 4) + .5 * fbm(x / 9 + 9, y / 9, 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1), i = (y * w + x) * 4; d.data[i] = 128 + dx * 180; d.data[i + 1] = 128 + dy * 180; d.data[i + 2] = 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
}, rep, false);

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
const mat = {
  soil: M(0xffffff, { map: speckle("#8d7a62", ["#5f4f3d", "#b09a7c", "#6f5f4a"], 9000, [5, 4]), roughness: 1, transparent: true }),
  concrete: M(0xffffff, { map: speckle("#c9c6bf", ["#8e8a82", "#e8e5df"], 6000, [2, 2], 4), roughness: .92 }),
  plaster: M(0xffffff, { map: speckle("#f2efe8", ["#d9d4ca", "#ffffff"], 3000, [3, 3]), roughness: .9 }),
  larch: M(0xffffff, { map: boards("#b9824f", "60,32,10", 12, [4, 1]), roughness: .78 }),
  deck: M(0xffffff, { map: boards("#a87449", "55,28,8", 32, [1, 8]), roughness: .8 }),
  oak: M(0xffffff, { map: boards("#c9a274", "90,60,30", 40, [6, 1]), roughness: .6 }),
  form: M(0xffffff, { map: boards("#d6b27a", "100,60,20", 40, [2, 1]) }),
  steel: M(0x1d1f23, { roughness: .45, metalness: .7 }),
  fascia: M(0x24262b, { roughness: .5, metalness: .5 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x0e171d, roughness: .03, metalness: .1, transparent: true, opacity: .62, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: .02 }),
  inside: M(0xd9c7ad, { emissive: 0xffc27a, emissiveIntensity: 0, roughness: .9 }),
  sofa: M(0x5b5e66, { roughness: 1 }),
  water: new THREE.MeshPhysicalMaterial({ color: 0x1d93b8, roughness: .02, metalness: 0, normalMap: ripples([3, 2]), normalScale: new THREE.Vector2(.25, .25), envMapIntensity: 1.6, clearcoat: 1, emissive: 0x0b6a8f, emissiveIntensity: 0, transparent: true, opacity: .92 }),
  poolIn: M(0x9fd6ea, { roughness: .5 }),
  stone: M(0xffffff, { map: speckle("#e3ded4", ["#b5ae9f", "#f4f1ea"], 3000, [2, 2]), roughness: .9 }),
  gravel: M(0xffffff, { map: speckle("#b9b2a4", ["#7d776b", "#dcd6c9", "#958e80"], 14000, [6, 2]), roughness: 1 }),
  lake: new THREE.MeshPhysicalMaterial({ color: 0x2f6680, roughness: .04, metalness: .35, normalMap: ripples([60, 60]), normalScale: new THREE.Vector2(.12, .12), envMapIntensity: 1.3 }),
  crane: M(0xf0b429, { alphaMap: tex(64, 64, (g) => { g.strokeStyle = "#fff"; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }, [1, 1], false), alphaTest: .5, side: THREE.DoubleSide, roughness: .5 }),
  craneS: M(0xf0b429, { roughness: .5 }), peach: M(0xf5b69e, { roughness: .5 }), hook: M(0x2b2b30, { roughness: .5, metalness: .5 }),
  trunk: M(0x5a4535), tire: M(0x16161a, { roughness: .9 }), road: M(0x55575d, { roughness: .95 }), hedge: M(0xffffff, { map: speckle("#3f5f2c", ["#23391a", "#6a8f45", "#52763a"], 12000, [4, 1]), roughness: 1 }),
  lamp: M(0x222222, { emissive: 0xffd59a, emissiveIntensity: 0 }),
  grid: new THREE.LineBasicMaterial({ color: 0xf5b69e, transparent: true, opacity: 0 })
};
[mat.larch, mat.deck, mat.oak, mat.concrete, mat.stone, mat.gravel].forEach((m) => { m.bumpMap = m.map; m.bumpScale = 1.2; });
mat.crane.alphaMap.wrapS = mat.crane.alphaMap.wrapT = THREE.RepeatWrapping;

function box(w, h, d, m, x, y, z, parent = scene, cast = true) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
}
const group = (parent = scene, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const shadowy = (m, cast = true) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = true; } }); return m; };
const piece = (o) => { o.userData.home = o.position.clone(); return o; };
const drop = (o, t, h = 3) => { o.visible = t > 0; o.position.copy(o.userData.home); o.position.y += (1 - ss(t)) * h; };
const pop = (k) => k <= 0 ? 0 : 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); // overshoots a little

/* ---------- landscape: plateau, lake behind the house, hills with forest, the Alps ---------- */
const CAM_DIR = .7, BACK = CAM_DIR + Math.PI;
const adist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const LAKE_Y = -7;
function height(x, z) {
  const r = Math.hypot(x, z), th = Math.atan2(x, z), k = ss(clamp((r - 60) / 160, 0, 1));
  let h = k * (fbm(x * .011 + 3, z * .011 + 7) * 46 - 10) + (fbm(x * .05, z * .05, 3) - .5) * 1.2 * ss(clamp((r - 40) / 20, 0, 1));
  h *= 1 - .9 * (1 - ss(clamp((adist(th, CAM_DIR) - .7) / .9, 0, 1)));       // keep the camera side low and open
  const lake = (1 - ss(clamp((adist(th, BACK) - .55) / .7, 0, 1))) * ss(clamp((r - 52) / 26, 0, 1));
  h = lerp(h, LAKE_Y - 4 + fbm(x * .03, z * .03, 2) * 2, lake);
  return lerp(h, LAKE_Y - 5, ss(clamp((r - 270) / 70, 0, 1))); // sinks into the lake at the edge
}
const ringGeo = (r0, r1, nr, na, fy, fc) => {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= nr; i++) { const r = r0 + (r1 - r0) * Math.pow(i / nr, 1.6);
    for (let j = 0; j <= na; j++) { const a = j / na * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r, y = fy(x, z, r, a); pos.push(x, y, z); fc(c, x, y, z, r); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const G1 = C(0x6f8f3e), G2 = C(0x9aae55), G3 = C(0x4e6e2f), SAND = C(0xb7a886);
const terrain = new THREE.Mesh(ringGeo(0, 340, lite ? 70 : 110, lite ? 120 : 200, (x, z) => height(x, z), (c, x, y, z) => {
  c.copy(G1).lerp(G2, fbm(x * .02, z * .02, 3)).lerp(G3, clamp((fbm(x * .07 + 5, z * .07, 3) - .35) * 2, 0, 1)).multiplyScalar(.85 + fbm(x * .3, z * .3, 2) * .3);
  if (y < LAKE_Y + 1.5) c.lerp(SAND, clamp((LAKE_Y + 1.5 - y) / 2, 0, 1));
}), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: speckle("#d8d8d8", ["#9a9a9a", "#ffffff", "#7a7a7a"], 16000, [70, 70]) }));
terrain.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(terrain.geometry.attributes.position.array.filter((_, i) => i % 3 !== 1).map((v) => v / 680 + .5), 2));
terrain.receiveShadow = true; scene.add(terrain);
const lake = new THREE.Mesh(new THREE.CircleGeometry(1400, 64).rotateX(-Math.PI / 2), mat.lake); lake.position.y = LAKE_Y; scene.add(lake);
const SNOW = C(0xf4f6fb), ROCK = C(0x6b7384), FOREST = C(0x2f4430);
const mountains = new THREE.Mesh(ringGeo(380, 1400, lite ? 34 : 64, lite ? 240 : 520, (x, z, r, a) => {
  const back = 1 - .55 * ss(clamp((adist(a, BACK) - .6) / 1.4, 0, 1)), prof = ss(clamp((r - 380) / 420, 0, 1));
  return LAKE_Y - 6 + prof * back * (ridge(x * .003 + 11, z * .003 + 4) * 190 + fbm(x * .02, z * .02, 3) * 20);
}, (c, x, y) => { c.copy(FOREST).lerp(ROCK, clamp((y - 30) / 50, 0, 1)).lerp(SNOW, clamp((y - 70 - fbm(x * .02, y * .1, 2) * 30) / 14, 0, 1)); }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }));
{ const g = mountains.geometry, n = g.attributes.normal, col = g.attributes.color, q = g.attributes.position, c = new THREE.Color();
  for (let i = 0; i < n.count; i++) { const y = q.getY(i), steep = clamp((.86 - n.getY(i)) * 4, 0, 1) * clamp((y - 8) / 20, 0, 1); c.fromBufferAttribute(col, i).lerp(C(0x575c66), steep * .85).multiplyScalar(.85 + fbm(q.getX(i) * .05, q.getZ(i) * .05, 3) * .3); col.setXYZ(i, c.r, c.g, c.b); } }
scene.add(mountains);

// forest on the hills: instanced conifers and round trees
const merge = (...gs) => { const pos = [], nor = []; gs.forEach((g) => { g = g.toNonIndexed(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); return g; };
const forestN = lite ? 450 : 1100, cone = merge(new THREE.CylinderGeometry(.06, .08, .25, 5).translate(0, .12, 0), new THREE.ConeGeometry(.9, .5, 16).translate(0, .4, 0), new THREE.ConeGeometry(.7, .42, 16).translate(0, .62, 0), new THREE.ConeGeometry(.48, .38, 16).translate(0, .82, 0)), crown = leafGeo0(2);
const conifers = new THREE.InstancedMesh(cone, M(0xffffff, { roughness: 1 }), forestN), rounds = new THREE.InstancedMesh(crown, M(0xffffff, { roughness: 1 }), forestN >> 1);
{ const o = new THREE.Object3D(), c = new THREE.Color(); let n = 0, m = 0, tries = 0;
  while ((n < forestN || m < forestN >> 1) && tries++ < 40000) {
    const r = rnd(68, 300), a = rnd(0, Math.PI * 2), x = Math.sin(a) * r, z = Math.cos(a) * r, y = height(x, z);
    if (y < LAKE_Y + 1 || fbm(x * .02 + 40, z * .02) < .48 || (adist(a, CAM_DIR) < 1.25 && r < 280)) continue;
    const s = rnd(.6, 1.05) * (1 + r / 300);
    if (n < forestN && rand() < .7) { o.position.set(x, y - .3, z); o.scale.set(2.2 * s, rnd(7, 10) * s, 2.2 * s); o.rotation.set(0, rnd(0, 6), 0); o.updateMatrix(); conifers.setMatrixAt(n, o.matrix); conifers.setColorAt(n++, c.setHSL(rnd(.27, .33), rnd(.3, .45), rnd(.13, .2))); }
    else if (m < forestN >> 1) { o.position.set(x, y + 2.5 * s, z); o.scale.set(3 * s, 3.2 * s, 3 * s); o.rotation.set(rnd(0, 3), rnd(0, 6), 0); o.updateMatrix(); rounds.setMatrixAt(m, o.matrix); rounds.setColorAt(m++, c.setHSL(rnd(.2, .28), rnd(.35, .5), rnd(.2, .3))); }
  }
  conifers.count = n; rounds.count = m; }
scene.add(conifers, rounds);

/* ---------- the plot ---------- */
const PX = 27, PZ = 19; // half size of the building plot
const soft = tex(256, 256, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, w * .3, w / 2, w / 2, w / 2); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }, [1, 1], false);
mat.soil.alphaMap = soft;
const soil = new THREE.Mesh(new THREE.PlaneGeometry(PX * 2.2, PZ * 2.4), mat.soil); soil.rotation.x = -Math.PI / 2; soil.position.y = .03; soil.receiveShadow = true; scene.add(soil);
const grid = new THREE.LineSegments((() => { const g = new THREE.BufferGeometry(), v = []; for (let x = -PX; x <= PX; x += 3) v.push(x, .06, -PZ, x, .06, PZ); for (let z = -PZ; z <= PZ; z += 3) v.push(-PX, .06, z, PX, .06, z); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return g; })(), mat.grid);
scene.add(grid);
const stakes = [[-10.5, -6.5], [10.5, -6.5], [-10.5, 6.5], [10.5, 6.5], [16.5, -6.5], [16.5, 4.5]].map(([x, z]) => box(.25, 1.4, .25, mat.peach, x, .7, z));
const drive = box(10, .08, 6, mat.gravel, -19, .05, 13, scene, false);

/* ---------- ground floor: plinth, steel columns, slab, glass, larch, concrete ---------- */
const AX = 18, AZ = 10, Y0 = .5, HA = 3.4, YA = Y0 + HA, SL = .4, YB = YA + SL, HB = 3.3;
const form = [[AX + 2.6, .1, 0, -AZ / 2 - 1.05], [AX + 2.6, .1, 0, AZ / 2 + 1.05], [.1, AZ + 2.1, -AX / 2 - 1.3, 0], [.1, AZ + 2.1, AX / 2 + 1.3, 0]].map(([w, d, x, z]) => piece(box(w, .6, d, mat.form, x, .3, z)));
const plinth = box(AX + 2.4, Y0, AZ + 2, mat.concrete, 0, Y0 / 2, 0);
const floorA = box(AX - .2, .04, AZ - .2, mat.oak, 0, Y0 + .02, 0, scene, false);
const cols = []; for (let i = 0; i <= 6; i++) for (const z of [-AZ / 2 + .1, AZ / 2 - .1]) cols.push(piece(box(.18, HA, .18, mat.steel, -AX / 2 + .1 + i * (AX - .2) / 6, Y0 + HA / 2, z)));
const slabA = piece(box(AX + .8, SL, AZ + .8, [mat.concrete, mat.concrete, mat.concrete, mat.larch, mat.concrete, mat.concrete], 0, YA + SL / 2, 0));
const wallsA = [];
for (let i = 0; i < 6; i++) wallsA.push(piece(box(3, HA, .3, mat.larch, -7.5 + i * 3, Y0 + HA / 2, -AZ / 2 + .15)));
for (let j = 0; j < 4; j++) wallsA.push(piece(box(.3, HA, 2.5, mat.larch, -AX / 2 + .15, Y0 + HA / 2, -3.75 + j * 2.5)));
const glassA = [];
const pane = (w, h, x, y, z, rotY = 0) => { const g = group(scene, x, y, z); g.rotation.y = rotY; box(w - .02, h, .04, mat.glass, 0, 0, 0, g, false); box(.06, h, .1, mat.steel, -w / 2, 0, 0, g); box(w, .08, .12, mat.steel, 0, -h / 2 + .04, 0, g); box(w, .08, .12, mat.steel, 0, h / 2 - .04, 0, g); return piece(g); };
for (let i = 0; i < 12; i++) glassA.push(pane(1.5, HA, -AX / 2 + .75 + i * 1.5, Y0 + HA / 2, AZ / 2 - .1));
for (let j = 0; j < 4; j++) glassA.push(pane(2.45, HA, AX / 2 - .1, Y0 + HA / 2, -3.75 + j * 2.5, Math.PI / 2));
// furniture you can see through the glass
const furn = group(scene);
box(4, .45, 1.1, mat.sofa, -3, Y0 + .25, .5, furn); box(4, .6, .25, mat.sofa, -3, Y0 + .55, .05, furn); box(2.4, .05, 1, mat.oak, 3.5, Y0 + .78, 0, furn); box(2.8, .9, .9, mat.plaster, 3.5, Y0 + .45, -3.6, furn);
box(AX - .8, HA - .3, .05, mat.inside, 0, Y0 + HA / 2, -AZ / 2 + .35, furn, false);
for (let i = 0; i < 3; i++) box(.5, .06, .5, mat.lamp, -5 + i * 5, YA - .2, 0, furn, false);

/* ---------- upper floor: three prefab modules from the crane, one cantilevers out ---------- */
const BX0 = -4, BW = 20 / 3, BZ = -1, BD = 10;
const modules = [0, 1, 2].map((i) => {
  const g = group(scene), w = BW;
  box(w, .3, BD, mat.concrete, 0, .15, 0, g);
  box(w, HB, .25, mat.larch, 0, HB / 2, -BD / 2 + .125, g);
  box(w, .95, .25, mat.larch, 0, .3 + .475, BD / 2 - .125, g);
  box(w, .55, .25, mat.larch, 0, HB - .275, BD / 2 - .125, g);
  const gh = HB - .3 - .95 - .55; box(w - .04, gh, .04, mat.glass, 0, 1.25 + gh / 2, BD / 2 - .15, g, false);
  for (let k = 0; k <= 2; k++) box(.06, gh, .1, mat.steel, -w / 2 + k * w / 2, 1.25 + gh / 2, BD / 2 - .12, g);
  box(w - .3, HB - .8, .05, mat.inside, 0, HB / 2, -BD / 2 + .3, g, false);
  if (i === 0) box(.25, HB, BD, mat.larch, -w / 2 + .125, HB / 2, 0, g);
  if (i === 2) { box(.04, HB - .35, BD - .3, mat.glass, w / 2 - .1, .3 + (HB - .3) / 2, 0, g, false); box(.25, .3, BD, mat.plaster, w / 2 - .125, HB - .15, 0, g); for (let k = 0; k <= 4; k++) box(.1, HB - .35, .06, mat.steel, w / 2 - .1, .3 + (HB - .3) / 2, -BD / 2 + .15 + k * (BD - .3) / 4, g); }
  shadowy(g); g.userData.home = new THREE.Vector3(BX0 + w * (i + .5), YB, BZ); g.userData.stage = new THREE.Vector3(-30, .05, 2 + i * 11); g.userData.top = HB; return g;
});
const roof = group(scene); box(20.8, .4, BD + .8, [mat.plaster, mat.plaster, mat.plaster, mat.larch, mat.plaster, mat.plaster], 0, .2, 0, roof); box(21, .12, BD + 1, mat.fascia, 0, .46, 0, roof); shadowy(roof);
roof.userData = { home: new THREE.Vector3(BX0 + 10, YB + HB, BZ), stage: new THREE.Vector3(-41, .05, 12), top: .5 };
const lifts = [...modules, roof];

/* ---------- garden ---------- */
const deckBase = piece(box(5.4, .48, 5.4, mat.concrete, -7.6, .24, 8.4));
const deck = []; for (let i = 0; i < 16; i++) deck.push(piece(box(.3, .1, 5.2, mat.deck, -10 + i * .32, .53, 8.4, scene, false)));
const pool = group(scene, 9.5, 0, 8.6), PL = 14, PW = 4.4;
box(PL + 1, .5, .5, mat.stone, 0, .25, -PW / 2 - .25, pool); box(PL + 1, .5, .5, mat.stone, 0, .25, PW / 2 + .25, pool);
box(.5, .5, PW, mat.stone, -PL / 2 - .25, .25, 0, pool); box(.5, .5, PW, mat.stone, PL / 2 + .25, .25, 0, pool);
box(PL, .05, PW, mat.poolIn, 0, .06, 0, pool, false);
const water = box(PL, .06, PW, mat.water, 0, .1, 0, pool, false);
// outdoor furniture: two loungers in larch with linen cushions and a parasol
{ const linen = M(0xefe8dc, { roughness: 1 }), cloth = M(0xe9dcc4, { roughness: 1, side: THREE.DoubleSide });
  [-1.4, 1.4].forEach((x) => { const g = group(pool, x - 2, 0, PW / 2 + 1.7);
    box(.75, .14, 2.1, mat.deck, 0, .32, 0, g); [[-.3, -.95], [.3, -.95], [-.3, .95], [.3, .95]].forEach(([a, b]) => box(.06, .3, .06, mat.deck, a, .15, b, g));
    box(.68, .1, 1.3, linen, 0, .44, .35, g); const back = box(.68, .1, .8, linen, 0, .62, -.6, g); back.rotation.x = .6; });
  const um = group(pool, 1.6, 0, PW / 2 + 1.9); box(.07, 2.6, .07, mat.fascia, 0, 1.3, 0, um);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.7, .55, 12, 1, true), cloth); top.position.y = 2.65; um.add(top); }
shadowy(pool);
const path = []; for (let i = 0; i < 7; i++) path.push(piece(box(1.7, .1, .9, mat.stone, -12.5 + (i % 2) * .4, .06, 6 + i * 1.6, scene, false)));
const hedges = [[-PX + .6, 0, 1, PZ * 2 - 4], [0, -PZ + .6, PX * 2 - 4, 1]].map(([x, z, w, d]) => box(w, 1.4, d, mat.hedge, x, .7, z));
const lamps = [[-13.6, 8], [-13.6, 12], [-13.6, 16], [17.5, 8], [17.5, 11.5], [1.5, 12]].map(([x, z]) => { const g = group(scene, x, 0, z); box(.14, .9, .14, mat.fascia, 0, .45, 0, g); box(.2, .14, .2, mat.lamp, 0, .9, 0, g, false); return g; });
// light you can see: soft halos around the lamps and windows at dusk, a low sun with a warm glare
const haloTex = tex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,236,200,1)"); gr.addColorStop(.18, "rgba(255,190,120,.55)"); gr.addColorStop(.5, "rgba(255,150,80,.12)"); gr.addColorStop(1, "rgba(255,140,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }, [1, 1]);
const halo = (x, y, z, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); m.position.set(x, y, z); m.scale.setScalar(s); scene.add(m); return m; };
const halos = [...lamps.map((l) => halo(l.position.x, 1, l.position.z, 3.4)),
  ...[[-6, 2.3, 5.1], [-1, 2.3, 5.1], [4, 2.3, 5.1], [0, 5.9, 4.1], [7, 5.9, 4.1], [12, 5.9, 4.1]].map(([x, y, z]) => halo(x, y, z, 8))];
const sunGlare = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, transparent: true, fog: false })); sunGlare.scale.setScalar(520); scene.add(sunGlare);
const leafMats = [0x5f7f39, 0x4f6d2f, 0x7d9a4b, 0x445f28, 0x6d8c40].map((c) => M(c, { roughness: 1 }));
function leafGeo0(d = 3) { const g = d > 2 ? new THREE.SphereGeometry(1, 28, 20) : new THREE.SphereGeometry(1, 14, 10), q = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const k = 1 + (fbm(v.x * 2 + 9, v.y * 2 + v.z * 1.3) - .5) * .5; q.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); return g; }
const leafGeo = leafGeo0();
function tree(x, z, s, delay) {
  const t = group(scene, x, .02, z), k = Math.floor(rand() * 5);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.12 * s, .26 * s, 3 * s, 8), mat.trunk); tr.position.y = 1.5 * s; t.add(tr);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.05 * s, .09 * s, 1.6 * s, 6), mat.trunk); b.position.set(0, 2.8 * s, 0); b.rotation.set(rnd(-.9, .9), 0, rnd(-.9, .9)); t.add(b); }
  for (let i = 0; i < 11; i++) { const c = new THREE.Mesh(leafGeo, leafMats[(k + i) % 5]), r = rnd(.7, 1.25) * s, a = rand() * 6.28, d = rnd(.2, 1.6) * s; c.scale.set(r, r * .8, r); c.position.set(Math.cos(a) * d, rnd(3.2, 5.2) * s, Math.sin(a) * d); c.rotation.set(rnd(0, 3), rnd(0, 3), 0); t.add(c); }
  shadowy(t); t.userData.delay = delay; t.rotation.y = rand() * 6; return t;
}
const trees = [[-22, -14, 1.5, 0], [-15, -16, 1.2, .1], [21, -14, 1.6, .05], [24, -4, 1.2, .15], [-23, 8, 1.1, .2], [23, 13, 1.3, .12], [-6, 16, .9, .28], [4, 16.5, .85, .32], [-24, -4, 1, .24]].map((a) => tree(...a));

// grass blades on the plot, they grow when the garden starts
const blade = new THREE.BufferGeometry();
blade.setAttribute("position", new THREE.Float32BufferAttribute([-.035, 0, 0, .035, 0, 0, .01, .28, .01, 0, .5, .03], 3)); blade.setIndex([0, 1, 2, 0, 2, 3]); blade.computeVertexNormals();
blade.setAttribute("color", new THREE.Float32BufferAttribute([.38, .38, .32, .38, .38, .32, .9, .95, .8, 1.25, 1.3, 1.1], 3)); // dark at the root, light at the tip
const grassN = lite ? 9000 : 40000, grass = new THREE.InstancedMesh(blade, M(0xffffff, { roughness: .9, side: THREE.DoubleSide, vertexColors: true }), grassN);
{ const o = new THREE.Object3D(), c = new THREE.Color(); let n = 0;
  const blocked = (x, z) => (Math.abs(x) < AX / 2 + 1.4 && Math.abs(z) < AZ / 2 + 1.2) || (x > 1.5 && x < 17.5 && z > 5.6 && z < 11.6) || (x < -13.6 && x > -25 && z < 16.4 && z > 9.6) || (x > -10.4 && x < -4.6 && z > 5.6 && z < 11.2);
  while (n < grassN) { const x = rnd(-PX, PX), z = rnd(-PZ, PZ); if (blocked(x, z) || rand() > Math.min(1, (PX - Math.abs(x)) / 5, (PZ - Math.abs(z)) / 5)) continue;
    o.position.set(x, .02, z); o.rotation.set(rnd(-.25, .25), rnd(0, 6.3), rnd(-.25, .25)); const s = rnd(.6, 1.5); o.scale.set(s, s * rnd(.7, 1.3), s); o.updateMatrix(); grass.setMatrixAt(n, o.matrix);
    grass.setColorAt(n++, c.setHSL(rnd(.2, .27), rnd(.4, .6), rnd(.22, .36) + fbm(x * .2, z * .2, 2) * .08)); } }
grass.receiveShadow = true; scene.add(grass);
const lawn = new THREE.Mesh(new THREE.PlaneGeometry(PX * 2.3, PZ * 2.5), M(0x58772f, { roughness: 1, transparent: true, alphaMap: soft })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = .035; lawn.receiveShadow = true; scene.add(lawn);

/* ---------- life on the site: a concrete mixer, a car that comes home, birds ---------- */
const road = box(40, .06, 5, mat.road, -44, .04, 13, scene, false);
const wheel = new THREE.CylinderGeometry(.5, .5, .35, 20).rotateX(Math.PI / 2);
const wheelsOf = (g, xs, z, r = 1) => xs.flatMap((x) => [-z, z].map((zz) => { const w = new THREE.Mesh(wheel, mat.tire); w.scale.setScalar(r); w.position.set(x, .5 * r, zz); g.add(w); return w; }));
const mixer = group(scene, -70, 0, 13);
box(7, .5, 2.4, mat.fascia, 0, .9, 0, mixer); box(2.2, 2.2, 2.4, M(0xf5f2ea, { roughness: .5 }), 3, 2.1, 0, mixer); box(.05, .9, 2, mat.glass, 4.12, 2.5, 0, mixer, false);
const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 4.2, 24).rotateZ(Math.PI / 2 - .25), M(0xf5b69e, { roughness: .45 })); drum.position.set(-.9, 2.4, 0); mixer.add(drum);
for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.TorusGeometry(1.2, .06, 6, 24), mat.fascia); st.rotation.y = Math.PI / 2; st.position.set(-2.4 + k * 1, 2.4 + (k - 1.5) * .26, 0); drum.parent.add(st); }
const mixWheels = wheelsOf(mixer, [2.9, -1.4, -2.6], 1.1); shadowy(mixer);
const car = group(scene, -70, 0, 13); const paintM = M(0x1b2a4a, { roughness: .25, metalness: .6 });
box(4.7, .7, 1.95, paintM, 0, .75, 0, car); box(2.6, .62, 1.75, paintM, -.3, 1.4, 0, car);
box(2.5, .5, 1.78, mat.glass, -.3, 1.42, 0, car, false);
const headL = M(0x111111, { emissive: 0xfff2d6, emissiveIntensity: 0 }), tail = M(0x220000, { emissive: 0xff2a2a, emissiveIntensity: 0 });
[-.65, .65].forEach((z) => { box(.06, .16, .4, headL, 2.36, .85, z, car, false); box(.06, .14, .36, tail, -2.36, .9, z, car, false); });
const carWheels = wheelsOf(car, [1.5, -1.5], .9, .72); shadowy(car);
const beam = new THREE.SpotLight(0xfff2d6, 0, 30, .5, .5, 1.2); beam.position.set(2.4, .9, 0); beam.target.position.set(10, 0, 0); car.add(beam, beam.target);
const birdG = new THREE.BufferGeometry(); birdG.setAttribute("position", new THREE.Float32BufferAttribute([-1, .3, 0, 0, 0, .2, 0, 0, -.2, 1, .3, 0, 0, 0, .2, 0, 0, -.2], 3));
const birds = [...Array(9)].map((_, i) => { const b = new THREE.Mesh(birdG, new THREE.MeshBasicMaterial({ color: 0x1d2230, side: THREE.DoubleSide, fog: true })); b.userData = { o: i * .07 + rand() * .04, dy: rnd(-3, 3), dz: rnd(-6, 6) }; scene.add(b); return b; });
const drive_ = (g, ws, x, stopX, a, b, c, d, rot = 0) => { // in from the left between a and b, away between c and d
  const k = p < c ? ss(clamp((p - a) / (b - a), 0, 1)) : 1 - ss(clamp((p - c) / (d - c), 0, 1));
  g.visible = p > a && p < d; g.position.x = lerp(x, stopX, k); ws.forEach((w) => { w.rotation.z = -g.position.x / .5; }); return k; };

/* ---------- tower crane ---------- */
const CR = new THREE.Vector3(-18, 0, -14), MAST = 30, JIB = 42;
const crane = group(scene, CR.x, 0, CR.z);
box(4, .8, 4, mat.concrete, 0, .4, 0, crane);
const mastM = mat.crane.clone(); mastM.alphaMap = mat.crane.alphaMap.clone(); mastM.alphaMap.repeat.set(1, MAST / 1.4); mastM.alphaMap.needsUpdate = true;
box(1.4, MAST, 1.4, mastM, 0, MAST / 2, 0, crane);
const slew = group(crane, 0, MAST, 0);
const jibM = mat.crane.clone(); jibM.alphaMap = mat.crane.alphaMap.clone(); jibM.alphaMap.repeat.set(JIB / 1.3, 1); jibM.alphaMap.needsUpdate = true;
box(JIB, 1.3, 1.3, jibM, JIB / 2 - 1, .65, 0, slew); box(11, 1, 1.1, jibM, -6, .5, 0, slew);
box(2.2, 2, 1.6, mat.concrete, -10, -.6, 0, slew); box(1.8, 1.8, 1.8, mat.craneS, 1.2, -1.1, 1.4, slew); box(.9, 5, .9, mat.crane, 0, 3.8, 0, slew);
slew.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(JIB - 2, 1.3, 0), new THREE.Vector3(0, 6.3, 0), new THREE.Vector3(-10, 1, 0)]), new THREE.LineBasicMaterial({ color: 0x6a5222 })));
const trolley = box(1.2, .5, 1.4, mat.hook, 10, -.25, 0, slew);
const cable = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 6), mat.hook); slew.add(cable);
const hook = box(.7, .8, .7, mat.peach, 10, -5, 0, slew);
const slings = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x222222 })); scene.add(slings);
shadowy(crane);

// hook path: [p, x, y, z]; each load is picked up from the staging area and set down on the house
const LIFTS = [[.32, .38], [.39, .45], [.46, .52], [.53, .59]], HIGH = YB + HB + 9;
const HOOK = [[0, 0, 22, 0]];
LIFTS.forEach(([a, b], i) => { const s = lifts[i].userData.stage, h = lifts[i].userData.home, top = lifts[i].userData.top + 2.4;
  HOOK.push([a - .012, s.x, HIGH, s.z], [a, s.x, s.y + top, s.z], [a + (b - a) * .25, s.x, HIGH, s.z], [a + (b - a) * .75, h.x, HIGH, h.z], [b, h.x, h.y + top, h.z], [b + .01, h.x, HIGH, h.z]); });
HOOK.push([1, 0, 24, 0]);
const hookAt = (q) => { let i = 1; while (i < HOOK.length - 1 && q > HOOK[i][0]) i++;
  const a = HOOK[i - 1], b = HOOK[i], t = ss(clamp((q - a[0]) / (b[0] - a[0]), 0, 1)); return new THREE.Vector3(lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)); };

/* ---------- build state for progress p ---------- */
function build() {
  const grd = seg(0, .06) * (1 - seg(.58, .66)), env = seg(.6, .78), glow = seg(.66, .85);
  mat.grid.opacity = .55 * grd; grid.visible = grd > 0;
  stakes.forEach((s, i) => { const k = seq(i, 6, .02, .07) * (1 - seg(.1, .14)); s.visible = k > 0; s.scale.y = Math.max(.001, k); });
  form.forEach((f, i) => { drop(f, seq(i, 4, .06, .09, .015), 2.5); if (p > .14) { f.visible = seg(.14, .16) < 1; f.position.y -= seg(.14, .16) * .6; } });
  const conc = seg(.09, .14); plinth.visible = conc > 0; plinth.scale.y = Math.max(.001, conc); plinth.position.y = Y0 / 2 * conc;
  floorA.visible = p > .14;
  cols.forEach((o, i) => drop(o, seq(i, cols.length, .14, .2, .015), 4));
  drop(slabA, seg(.19, .23), 6);
  wallsA.forEach((o, i) => drop(o, seq(i, wallsA.length, .22, .28), 3));
  glassA.forEach((o, i) => drop(o, seq(i, glassA.length, .25, .31, .015), 3));
  furn.visible = p > .3;
  // crane rises out of the ground, works, then goes again
  const craneUp = seg(.1, .17) * (1 - seg(.62, .7));
  crane.position.y = (craneUp - 1) * (MAST + 8); crane.visible = craneUp > 0;
  const h = hookAt(p), dx = h.x - CR.x, dz = h.z - CR.z, dist = clamp(Math.hypot(dx, dz), 3, JIB - 2);
  slew.rotation.y = -Math.atan2(dz, dx);
  trolley.position.x = hook.position.x = dist;
  const dropLen = Math.max(.5, crane.position.y + MAST - .4 - h.y); hook.position.y = -.4 - dropLen; cable.position.set(dist, -.4 - dropLen / 2, 0); cable.scale.y = dropLen;
  // the loads: delivered to the staging area, lifted one by one
  const sl = [];
  lifts.forEach((L, i) => { const u = L.userData, [a, b] = LIFTS[i], arrive = seq(i, 4, .25, .31);
    L.visible = arrive > 0;
    if (p < a) { L.position.copy(u.stage); L.position.y += (1 - ss(arrive)) * 8; L.rotation.y = 0; }
    else if (p < b) { L.position.set(h.x, h.y - u.top - 2.4, h.z); L.rotation.y = Math.sin(p * 90) * .04 * (1 - seg(b - .01, b));
      const t = new THREE.Vector3(h.x, h.y - .4, h.z); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => sl.push(t.x, t.y, t.z, h.x + sx * (i < 3 ? BW : 10) * .45, h.y - 2.4, h.z + sz * BD * .45)); }
    else { L.position.copy(u.home); L.rotation.y = 0; } });
  slings.geometry.setAttribute("position", new THREE.Float32BufferAttribute(sl, 3)); slings.visible = sl.length > 0;
  // garden
  soil.visible = p < .7; mat.soil.opacity = 1 - seg(.6, .68);
  lawn.visible = env > 0; lawn.material.opacity = seg(.6, .66);
  const gg = seg(.62, .74); grass.visible = gg > 0; grass.scale.y = Math.max(.001, gg);
  drive.visible = p > .62; drive.scale.x = Math.max(.001, seg(.62, .66));
  drop(deckBase, seg(.61, .64), 2);
  deck.forEach((o, i) => drop(o, seq(i, deck.length, .63, .69, .012), 1.2));
  path.forEach((o, i) => drop(o, seq(i, path.length, .66, .72, .012), 1));
  trees.forEach((t) => { const k = clamp((env - t.userData.delay) / (1 - t.userData.delay), 0, 1); t.scale.setScalar(Math.max(.001, pop(k))); t.visible = k > 0; });
  hedges.forEach((hd) => { hd.scale.y = Math.max(.001, seg(.64, .72)); hd.visible = env > 0; });
  lamps.forEach((l, i) => { const k = seq(i, 6, .7, .76); l.visible = k > 0; l.scale.y = Math.max(.001, k); });
  pool.visible = p > .6; pool.scale.set(1, Math.max(.001, seg(.6, .64)), 1);
  water.visible = seg(.66, .74) > 0; water.position.y = lerp(.08, .42, seg(.66, .74));
  // the mixer pours the plinth, the car comes home at dusk, birds cross the sky
  drive_(mixer, mixWheels, -62, -21, .05, .09, .15, .2); drum.rotation.x = p * 160;
  drive_(car, carWheels, -62, -18, .74, .82, 2, 3);
  headL.emissiveIntensity = tail.emissiveIntensity = 3 * glow; beam.intensity = 120 * glow * (1 - seg(.84, .9));
  birds.forEach((b, i) => { const u = b.userData, f = ((p * 2.2 + u.o) % 1); b.position.set(lerp(-160, 160, f), 34 + u.dy + Math.sin(f * 20) * .8, -40 + u.dz); b.rotation.set(0, -Math.PI / 2, 0); b.scale.set(1, 1 + Math.sin(p * 900 + i) * .6, 1); });
  // the sun goes down, lights come on
  const sd = sunDirAt(glow);
  skyU.top.value.copy(DAY.top).lerp(DUSK.top, glow); skyU.mid.value.copy(DAY.mid).lerp(DUSK.mid, glow); skyU.hor.value.copy(DAY.hor).lerp(DUSK.hor, glow); skyU.sunCol.value.copy(DAY.sun).lerp(DUSK.sun, glow); skyU.sunDir.value.copy(sd);
  scene.fog.color.copy(skyU.hor.value);
  sun.position.copy(sd).multiplyScalar(120); sun.color.copy(skyU.sunCol.value); sun.intensity = lerp(3.2, 2, glow);
  hemi.intensity = lerp(1.3, 1, glow); mat.glass.opacity = lerp(.62, .4, glow); hemi.color.copy(skyU.mid.value).lerp(C(0xffffff), .4);
  scene.environment = glow > .5 ? envDusk : envDay;
  mat.inside.emissiveIntensity = .5 * seg(.3, .5) + 2.6 * glow; warm.forEach((l, i) => { l.intensity = (i < 2 ? seg(.3, .5) * 8 : seg(.55, .62) * 8) + 70 * clamp((glow - i * .08) * 2, 0, 1); }); ups.forEach((l, i) => { l.intensity = 90 * clamp((glow - .3 - i * .06) * 3, 0, 1); }); fill.intensity = lerp(.9, .35, glow); mat.lamp.emissiveIntensity = 3 * glow; mat.water.emissiveIntensity = .9 * glow;
  renderer.toneMappingExposure = lerp(1.15, 1.3, glow);
  halos.forEach((h, i) => { h.material.opacity = clamp((glow - .25 - (i % 6) * .04) * 2.5, 0, 1) * (i < lamps.length ? 1 : .85); });
  sunGlare.position.copy(sd).multiplyScalar(1500); sunGlare.material.color.copy(skyU.sunCol.value); sunGlare.material.opacity = .55 + .35 * Math.sin(glow * Math.PI);
  return h;
}

/* ---------- camera and drawing into a rectangle ---------- */
let W = 0, H = 0;
function resize() { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H, false); }
function aim(az, el, R, aspect, shift = 0, lift = 0) {
  camera.position.set(3 + R * Math.cos(el) * Math.sin(az), 2 + R * Math.sin(el), R * Math.cos(el) * Math.cos(az));
  camera.lookAt(3, 3 + lift, 0); camera.aspect = aspect; camera.clearViewOffset();
  if (shift) camera.setViewOffset(1000, 1000 / aspect, -1000 * shift, 0, 1000, 1000 / aspect);
  camera.updateProjectionMatrix(); sky.position.copy(camera.position);
}
const rel = (el) => { const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
const cut = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y) }; };
function renderIn(r, clip = r) {
  renderer.setScissorTest(false); renderer.clear();
  if (clip.w < 1 || clip.h < 1) return;
  renderer.setViewport(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissor(clip.x, H - clip.y - clip.h, clip.w, clip.h); renderer.setScissorTest(true);
  renderer.render(scene, camera);
}
// the two pictures in the example site's gallery: rendered once, quietly, from the finished state
let shotsDone = false;
function takeShots() {
  if (shotsDone || !W) return; shotsDone = true;
  const keep = p; p = 1; build();
  const g = { x: 0, y: 0, w: Math.min(W, 900), h: Math.round(Math.min(W, 900) * .75) };
  [[CAM_DIR + 1.05, .1, 46, -.8], [CAM_DIR - .75, .2, 40, -1.2]].forEach(([az, el, R, lift], i) => {
    aim(az, el, R, g.w / g.h, 0, lift); renderIn(g);
    const c = document.createElement("canvas"); c.width = Math.round(g.w * DPR); c.height = Math.round(g.h * DPR);
    c.getContext("2d").drawImage(cv, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
    c.toBlob((b) => { if (b && shots[i]) shots[i].src = URL.createObjectURL(b); }, "image/webp", .88);
  });
  p = keep; build(); styled = ""; draw();
}

let styled = "", t0 = performance.now();
function draw(now = performance.now()) {
  const h = build(), m = seg(.86, .95);
  // camera: slow orbit around the house; at the end a low view with lake and mountains for the hero
  const full = { x: 0, y: 0, w: W, h: H }, slotR = m > 0 ? rel(slot) : full, siteR = m > 0 ? rel(site) : full;
  const r = mix(full, slotR, m), clip = cut(r, mix(full, siteR, m));
  const aspect = r.w / Math.max(1, r.h), narrow = W < 760, live = m > .999, drift = live && !reduced ? Math.sin((now - t0) / 6000) * .06 : 0;
  const az = lerp(1.05, CAM_DIR - .15, p) + drift, el = lerp(lerp(.5, .17, seg(.02, .4)), .11, m);
  const R = lerp(narrow ? 135 : 112, 58, m) * Math.max(1, lerp(Math.min(1.6, 1.35 / aspect), 1, m));
  aim(az, el, R, aspect, narrow ? 0 : lerp(.12, .2, m), lerp(lerp(-2, 4, seg(.05, .5)), 3.5, m));
  mat.water.normalMap.offset.set((now - t0) / 40000, (now - t0) / 60000); mat.lake.normalMap.offset.set((now - t0) / 200000, 0);
  renderIn(r, clip);

  const key = p.toFixed(3);
  if (key === styled) return;
  styled = key;
  stage.style.setProperty("--m", m.toFixed(3));
  browser.style.opacity = seg(.88, .93).toFixed(3);
  browser.classList.toggle("live", m > .95); browser.classList.toggle("done", m > .95);
  site.tabIndex = m > .95 ? 0 : -1;
  if (m < .95 && site.scrollTop) site.scrollTop = 0;
  head.style.opacity = stepList.style.opacity = (1 - seg(.84, .89)).toFixed(3);
  prog.style.setProperty("--p", p.toFixed(4));
  const n = p < .09 ? 0 : p < .2 ? 1 : p < .31 ? 2 : p < .6 ? 3 : p < .78 ? 4 : 5;
  steps.forEach((s, i) => s.classList.toggle("on", i === n));
}

const progress = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight), 0, 1); };
let raf = 0, last = 0, visible = false, dirty = true;
const loop = (now) => {
  raf = 0;
  const target = progress(), dt = Math.min((now - (last || now)) / 1000, .05); last = now;
  const before = p;
  p = reduced || Math.abs(target - p) < .0003 ? target : p + (target - p) * (1 - Math.exp(-dt * 7));
  const live = p > .94; // the finished house keeps breathing inside the example site
  if (p !== before || dirty || live) { draw(now); dirty = false; }
  if (visible && (p !== target || live)) raf = requestAnimationFrame(loop); else last = 0;
};
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
new IntersectionObserver((en) => { visible = en[0].isIntersecting; dirty = true; kick(); }).observe(sec);
// take the gallery pictures before anyone gets there
new IntersectionObserver((en, io) => { if (en[0].isIntersecting) { io.disconnect(); setTimeout(takeShots, 60); } }, { rootMargin: "100% 0px" }).observe(sec);
addEventListener("scroll", kick, { passive: true });
site.addEventListener("scroll", () => { dirty = true; kick(); }, { passive: true });
addEventListener("resize", () => { resize(); styled = ""; dirty = true; kick(); });
resize(); draw();
