/* Webdesign page, second example: an iced matcha latte is made while you scroll, like a 3D product ad.
   Ice cubes drop into a clear cup, a ribbon of milk swirls around it and pours in, then a ribbon of
   matcha, the two marble into each other, cold foam rises, matcha powder bursts, the lid snaps on and
   ice and tea leaves keep floating around the cup. Then the live picture shrinks into the hero of an
   example website (same hand-over as the villa). Everything is a function of scroll progress p;
   only the gentle floating and the liquid's wobble run on the clock. */
import * as THREE from "./vendor/three.module.min.js";

const $ = (id) => document.getElementById(id);
const sec = $("mt"), stage = $("mt-stage"), cv = $("mt-c"), browser = $("mt-browser"), slot = $("mt-slot"), site = $("mt-site");
const shots = [...sec.querySelectorAll("[data-shot]")];
const steps = [...sec.querySelectorAll(".b-steps li")], prog = $("mt-prog"), head = stage.querySelector(".b-head"), stepList = $("mt-steps");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lite = matchMedia("(pointer: coarse), (max-width: 760px)").matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b), lerp = (a, b, t) => a + (b - a) * t, ss = (t) => t * t * (3 - 2 * t);
let p = 0, time = 0;
const seg = (a, b) => ss(clamp((p - a) / (b - a), 0, 1));

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); }
catch { browser.style.opacity = 1; browser.classList.add("live", "done"); throw new Error("WebGL not available: showing the finished website only"); }
const DPR = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
renderer.setPixelRatio(DPR);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true; renderer.autoClear = false;

let seed = 11; const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = (a, b) => a + rand() * (b - a);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------- scene, light, studio reflections ---------- */
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 200);
const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// the backdrop: the same matcha gradient as the CSS around it, so the shrink into the website is seamless
scene.background = canvasTex(512, 512, (g, w, h) => { const gr = g.createRadialGradient(w * .58, h * .5, 0, w * .58, h * .5, w * .78); gr.addColorStop(0, "#c3d78e"); gr.addColorStop(.45, "#8aa64c"); gr.addColorStop(1, "#4a6124"); g.fillStyle = "#435921"; g.fillRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

function studio() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 26, 40), new THREE.MeshBasicMaterial({ color: 0x14160f, side: THREE.BackSide })));
  const L = (x, y, z, w, h, k, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  L(0, 12, 3, 20, 8, 4); L(-14, 3, 6, 3, 16, 5); L(14, 2, 2, 3, 16, 3.2, 0xfff3dc); L(-6, 4, -16, 5, 14, 3.5); L(8, 4, -15, 4, 14, 2.6, 0xe8ffd0); L(0, -10, 8, 16, 4, .25, 0xd6e6a6);
  const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(s, .02).texture; pm.dispose(); return tex;
}
scene.environment = studio();
const key = new THREE.DirectionalLight(0xfff6e6, 2.2); key.position.set(-4, 7, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0xf4ffe0, 3); rim.position.set(3, 4, -7); scene.add(rim);
scene.add(new THREE.HemisphereLight(0xf2f7e6, 0x55702c, .6));

/* ---------- procedural surface detail ---------- */
// height field of round bumps turned into a normal map: condensation on the cup, frost on the ice, bubbles in the foam
function bumps(n, count, r0, r1, amp, streaks = 0) {
  const hgt = new Float32Array(n * n);
  const blob = (cx, cy, rx, ry) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = 1 - dx * dx - dy * dy; if (d <= 0) continue;
      const i = ((y % n + n) % n) * n + ((x % n + n) % n); hgt[i] = Math.max(hgt[i], Math.sqrt(d) * Math.min(rx, ry) * amp);
    }
  };
  for (let k = 0; k < count; k++) { const r = r0 + (r1 - r0) * rand() ** 3; blob(rand() * n, rand() * n, r, r * rnd(.9, 1.25)); }
  for (let k = 0; k < streaks; k++) { const x = rand() * n, y = rand() * n, r = rnd(3, 6); blob(x, y, r, r * rnd(3, 7)); }
  const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const H = (xx, yy) => hgt[((yy + n) % n) * n + ((xx + n) % n)];
    let nx = H(x - 1, y) - H(x + 1, y), ny = H(x, y + 1) - H(x, y - 1), nz = 1; const l = Math.hypot(nx, ny, nz);
    const o = (y * n + x) * 4; img.data[o] = (nx / l * .5 + .5) * 255; img.data[o + 1] = (ny / l * .5 + .5) * 255; img.data[o + 2] = (nz / l * .5 + .5) * 255; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const dropN = bumps(lite ? 256 : 512, lite ? 220 : 650, 1.2, lite ? 4 : 7, .45, lite ? 4 : 12); dropN.repeat.set(3, 2);
const frostN = bumps(256, 140, 4, 22, .18);
const foamB = bumps(256, 900, 1.5, 7, .6);

/* ---------- the cup ---------- */
const CH = 3.2, RB = .92, RT = 1.22;
const rOut = (y) => RB + (RT - RB) * y / CH, rIn = (y) => rOut(y) - .05;
const cup = new THREE.Group(); scene.add(cup);
// clear plastic: a faint tint layer plus an additive layer that only carries reflections, so highlights stay bright
const glassTint = new THREE.MeshPhysicalMaterial({ color: 0xf4f8ff, roughness: .2, transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide });
const glassShine = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .07, metalness: 0, specularIntensity: 1, envMapIntensity: 1.25, normalMap: dropN, normalScale: new THREE.Vector2(.4, .4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const glassPair = (geo, parent, order = 3) => { const a = new THREE.Mesh(geo, glassTint), b = new THREE.Mesh(geo, glassShine); a.renderOrder = order; b.renderOrder = order + 2; parent.add(a, b); return [a, b]; };
{
  const pts = [V(.001, .06), V(RB - .06, .06), V(rIn(.12), .12)];
  for (let i = 1; i <= 12; i++) { const y = .12 + (CH - .14) * i / 12; pts.push(V(rIn(y), y)); }
  pts.push(V(RT - .03, CH + .02), V(RT, CH + .05), V(RT + .035, CH + .03), V(RT + .045, CH - .01), V(rOut(CH - .05) + .005, CH - .05));
  for (let i = 11; i >= 0; i--) { const y = .03 + (CH - .1) * i / 11; pts.push(V(rOut(y), y)); }
  pts.push(V(RB - .02, 0), V(RB - .1, .015), V(.001, .02));
  glassPair(new THREE.LatheGeometry(pts.map((v) => new THREE.Vector2(v.x, v.y)), 96), cup);
}
// printed logo of the example brand on the front of the cup
const printTex = canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = "#fff"; g.textAlign = "center";
  g.font = "800 230px 'Unbounded', 'Arial Black', system-ui, sans-serif"; g.fillText("MOSS", w / 2, 300);
  g.font = "600 46px system-ui, sans-serif"; g.letterSpacing = "16px"; g.fillText("MATCHA BAR · ICED", w / 2, 390);
  g.beginPath(); g.arc(w / 2, 440, 9, 0, 7); g.fill();
});
{
  const y0 = 1.05, y1 = 2.35, th = 1.5;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rOut(y1) + .006, rOut(y0) + .006, y1 - y0, 64, 1, true, -th / 2, th), new THREE.MeshStandardMaterial({ map: printTex, transparent: true, roughness: .45, depthWrite: false }));
  m.position.y = (y0 + y1) / 2; m.renderOrder = 4; cup.add(m);
}

/* ---------- the drink ---------- */
const MILK = new THREE.Color(0xf3efe4), GREEN = new THREE.Color(0x4f6e17), FOAM = new THREE.Color(0xf2eee0), POWDER = new THREE.Color(0x7d9c2c);
const clipPlane = new THREE.Plane(), localClip = new THREE.Plane(V(0, -1, 0), 0);
const liqU = { uSplit: { value: 0 }, uSoft: { value: .05 }, uAmt: { value: 0 }, uTime: { value: 0 }, uMilk: { value: MILK }, uGreen: { value: GREEN } };
const MARBLE = /* glsl */`
  float n = sin(vAng * 3.0 + vLY * 3.5 + uTime * .25) * .5 + sin(vAng * 7.0 - vLY * 8.0 - uTime * .18) * .28 + sin(vAng * 15.0 + vLY * 2.0) * .12;
  float gm = smoothstep(uSplit - uSoft, uSplit + uSoft, vLY + n * uSoft * 1.6) * uAmt;
  diffuseColor.rgb = mix(uMilk, uGreen, gm) * (.86 + .14 * smoothstep(0.0, 1.2, vLY));`;
const liquidMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, clearcoat: .4, sheen: .3, sheenColor: new THREE.Color(0xffffff), clippingPlanes: [clipPlane] });
liquidMat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, liqU);
  s.vertexShader = "varying float vLY; varying float vAng;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vLY = position.y; vAng = atan(position.z, position.x);");
  s.fragmentShader = "varying float vLY; varying float vAng; uniform float uSplit, uSoft, uAmt, uTime; uniform vec3 uMilk, uGreen;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + MARBLE);
};
const liquid = new THREE.Mesh(new THREE.CylinderGeometry(rIn(CH), rIn(.07), CH - .07, 72, 1, true).translate(0, (CH + .07) / 2, 0), liquidMat); cup.add(liquid);
const surfMat = new THREE.MeshPhysicalMaterial({ color: MILK, roughness: .18, clearcoat: .8, normalMap: frostN, normalScale: new THREE.Vector2(.15, .15) });
const surface = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), surfMat); cup.add(surface);

// cold foam: a soft dome that rises on the drink, later dusted with matcha powder
const foamU = { uDust: { value: 0 } };
const foamMat = new THREE.MeshPhysicalMaterial({ color: FOAM, roughness: .9, sheen: .6, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .8, normalMap: foamB, normalScale: new THREE.Vector2(.6, .6) });
foamMat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, foamU, { uPow: { value: POWDER } });
  s.vertexShader = "varying vec3 vFP;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vFP = position;");
  s.fragmentShader = "varying vec3 vFP; uniform float uDust; uniform vec3 uPow;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
    float speck = fract(sin(dot(floor(vFP.xz * 90.0), vec2(12.9898, 78.233))) * 43758.5453);
    float cover = smoothstep(.35, .9, vFP.y) * uDust * (.55 + .45 * speck);
    diffuseColor.rgb = mix(diffuseColor.rgb, uPow * (.8 + .4 * speck), cover);`);
};
const foam = new THREE.Mesh(new THREE.LatheGeometry([[1, 0], [1, .35], [.96, .62], [.84, .82], [.62, .95], [.32, 1], [0, 1.01]].map(([x, y]) => new THREE.Vector2(x, y)), 72), foamMat); cup.add(foam);

/* ---------- ice ---------- */
function iceGeo() {
  const g = new THREE.BoxGeometry(1, 1, 1, 7, 7, 7), a = g.attributes.position, v = V(), c = V(), r = .17;
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i); c.set(clamp(v.x, -.5 + r, .5 - r), clamp(v.y, -.5 + r, .5 - r), clamp(v.z, -.5 + r, .5 - r));
    v.sub(c).normalize().multiplyScalar(r).add(c);
    v.multiplyScalar(1 + .03 * Math.sin(v.x * 9 + v.y * 5) * Math.cos(v.z * 7)); // never a perfect cube
    a.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
const ICE = iceGeo();
const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: .1, ior: 1.31, thickness: .7, attenuationColor: new THREE.Color(0xeef7ff), attenuationDistance: 1.6, specularIntensity: 1, normalMap: frostN, normalScale: new THREE.Vector2(.35, .35), envMapIntensity: 1.3 });
const inside = [];
{
  // three layers stacked inside the cup, each cube with its own spot, tilt and drop moment
  const layers = [[.38, 3, 0], [.98, 4, .6], [1.58, 3, 1.2], [2.12, 2, .3]];
  layers.forEach(([y, n, a0], L) => { for (let i = 0; i < n; i++) {
    const a = a0 + i / n * Math.PI * 2 + rnd(-.2, .2), r = n === 4 ? .44 : n === 2 ? .32 : .4, s = rnd(.5, .58);
    const m = new THREE.Mesh(ICE, iceMat); m.scale.setScalar(s); cup.add(m);
    inside.push({ m, home: V(Math.cos(a) * r, y, Math.sin(a) * r), rot: new THREE.Euler(rnd(-.4, .4), rnd(0, 3), rnd(-.4, .4)), spin: V(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)), t0: .045 + (inside.length) * .0105 });
  } });
}

/* ---------- ribbons of milk and matcha ---------- */
const ribbonU = (mat) => {
  const u = { uHead: { value: 0 }, uTail: { value: 0 }, uTime: { value: 0 } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = "attribute vec3 aCen; attribute float aU; uniform float uHead, uTail, uTime; varying float vF;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float f = smoothstep(uTail, uTail + .06, aU) * (1.0 - smoothstep(uHead - .07, uHead, aU));
      vec3 off = transformed - aCen;
      transformed = aCen + off * (f * (1.0 + .18 * sin(aU * 46.0 - uTime * 2.6) + .1 * sin(aU * 13.0 + uTime * 1.7)));
      vF = f;`);
    s.fragmentShader = "varying float vF;\n" + s.fragmentShader.replace("void main() {", "void main() {\n if (vF < .02) discard;");
  };
  return u;
};
function ribbonGeo(path, N, M, width, thick) {
  const pos = [], cen = [], uu = [], idx = [];
  let Wp = V(0, 1, 0);
  const T = V(), R = V(), W = V(), Nn = V();
  for (let i = 0; i <= N; i++) {
    const u = i / N, P = path(u);
    T.subVectors(path(Math.min(u + .002, 1)), path(Math.max(u - .002, 0))).normalize();
    R.set(P.x, 0, P.z);
    if (R.length() > .3) { R.normalize(); W.crossVectors(T, R).normalize(); } else W.copy(Wp);
    if (W.dot(Wp) < 0) W.negate(); Wp.copy(W);
    Nn.crossVectors(W, T).normalize();
    const w = width(u), th = thick(u);
    for (let j = 0; j < M; j++) {
      const a = j / M * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(P.x + W.x * c * w + Nn.x * s * th, P.y + W.y * c * w + Nn.y * s * th, P.z + W.z * c * w + Nn.z * s * th);
      cen.push(P.x, P.y, P.z); uu.push(u);
      if (i < N) { const a0 = i * M + j, a1 = i * M + (j + 1) % M; idx.push(a0, a0 + M, a1, a1, a0 + M, a1 + M); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("aCen", new THREE.Float32BufferAttribute(cen, 3)); g.setAttribute("aU", new THREE.Float32BufferAttribute(uu, 1));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a path that spirals up around the cup, arcs over the rim and dives into the middle of the drink
const spiralPath = (a0, turns, r0, y0, dir) => (u) => {
  const S = .8, s = Math.min(u / S, 1), a = a0 + dir * s * turns * Math.PI * 2, r = lerp(r0, 1.62, ss(Math.min(1, s * 1.8)));
  const P = V(Math.cos(a) * r, lerp(y0, CH + .55, s) + Math.sin(s * Math.PI * 3) * .18, Math.sin(a) * r);
  if (u <= S) return P;
  const k = (u - S) / (1 - S), e = ss(k);
  return V(P.x * (1 - e), CH + .55 + Math.sin(k * Math.PI) * .45 - e * 1.5, P.z * (1 - e));
};
const ribbons = [
  { path: spiralPath(-2.4, 1.25, 3.6, -.9, 1), color: MILK, rough: .22, a: .17, b: .37 },
  { path: spiralPath(.6, 1.1, 3.4, -.5, -1), color: new THREE.Color(0x87a33c), rough: .26, a: .37, b: .56 },
].map((r) => {
  const mat = new THREE.MeshPhysicalMaterial({ color: r.color, roughness: r.rough, clearcoat: .9, clearcoatRoughness: .12, sheen: .4, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide });
  const u = ribbonU(mat);
  const mesh = new THREE.Mesh(ribbonGeo(r.path, lite ? 260 : 420, lite ? 10 : 16, (t) => .27 + .16 * Math.sin(t * 9.4 + 1) ** 2 + .07 * Math.sin(t * 23), (t) => .095 + .035 * Math.sin(t * 17)), mat);
  mesh.frustumCulled = false; cup.add(mesh);
  // droplets thrown off the ribbon as its head passes
  const n = lite ? 28 : 54, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: r.color, roughness: r.rough, clearcoat: 1 }), n);
  drops.frustumCulled = false; cup.add(drops);
  const d = Array.from({ length: n }, () => ({ u: rnd(.05, .82), dir: V(rnd(-1, 1), rnd(-.2, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(.4, 1.2)), s: rnd(.025, .075) }));
  return { ...r, mesh, u, drops, d };
});

/* ---------- powder, leaves, floating ice ---------- */
const POW_N = lite ? 900 : 2400;
const powU = { uT: { value: 0 }, uA: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 }, uCol: { value: POWDER } };
const powder = new THREE.Points((() => {
  const g = new THREE.BufferGeometry(), dir = [], r = [];
  for (let i = 0; i < POW_N; i++) { const v = V(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).normalize().multiplyScalar(rand() ** .5); dir.push(v.x * 1.4, v.y, v.z * 1.4); r.push(rand()); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(dir, 3)); g.setAttribute("rnd", new THREE.Float32BufferAttribute(r, 1)); return g;
})(), new THREE.ShaderMaterial({
  uniforms: powU, transparent: true, depthWrite: false,
  vertexShader: `attribute float rnd; uniform float uT, uTime, uScale; varying float vR;
    void main() { vR = rnd;
      vec3 p = position * (.35 + uT * 2.6 * (.5 + rnd)) + vec3(0., -uT * uT * .7 * rnd, 0.);
      p += vec3(sin(uTime * .3 + rnd * 30.), sin(uTime * .23 + rnd * 17.) * .6, cos(uTime * .27 + rnd * 21.)) * .12 * (.3 + uT);
      vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
      gl_PointSize = uScale * (.012 + .05 * rnd * rnd + .32 * pow(rnd, 10.)) / -mv.z; }`,
  fragmentShader: `uniform float uA; uniform vec3 uCol; varying float vR;
    void main() { float d = length(gl_PointCoord - .5); if (d > .5) discard;
      gl_FragColor = vec4(uCol * (.75 + .5 * vR), uA * (1. - smoothstep(.05, .5, d)) * (.85 - .7 * pow(vR, 6.)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
powder.frustumCulled = false; scene.add(powder);

function leafGeo() {
  const g = new THREE.PlaneGeometry(1, 2, 6, 16), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i), y = a.getY(i); const t = (y + 1) / 2;
    const w = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.04)), .75) * (1 - .3 * t) * (1 + .05 * Math.sin(t * 60)); // fine serration on the edge
    x *= w * .9;
    a.setXYZ(i, x, y, Math.abs(x) * .35 + .22 * (t - .5) ** 2 - .08 * Math.sin(t * Math.PI));
  }
  g.computeVertexNormals(); return g;
}
const leafTex = canvasTex(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#3f6a1c"); gr.addColorStop(.5, "#5f8f2a"); gr.addColorStop(1, "#3f6a1c"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(205,230,140,.75)"; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
  g.lineWidth = 2; g.strokeStyle = "rgba(190,220,130,.45)";
  for (let y = 40; y < h - 20; y += 34) for (const sgn of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y + 26); g.quadraticCurveTo(w / 2 + sgn * w * .2, y + 6, w / 2 + sgn * w * .48, y - 18); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rand() < .5 ? "20,40,10" : "200,230,150"},.05)`; g.fillRect(rand() * w, rand() * h, 3, 3); }
});
const leafMat = new THREE.MeshPhysicalMaterial({ map: leafTex, roughness: .42, clearcoat: .5, clearcoatRoughness: .3, sheen: .3, side: THREE.DoubleSide });
const LEAF = leafGeo();
const flyers = new THREE.Group(); scene.add(flyers);
const floaters = [];
const nLeaf = lite ? 9 : 14, nIce = lite ? 6 : 9;
for (let i = 0; i < nLeaf + nIce; i++) {
  const isIce = i >= nLeaf, m = new THREE.Mesh(isIce ? ICE : LEAF, isIce ? iceMat : leafMat);
  const s = isIce ? rnd(.42, .7) : rnd(.28, .42); m.scale.setScalar(s); flyers.add(m);
  const a = i / (nLeaf + nIce) * Math.PI * 2 * 1.618 * 3;
  floaters.push({ m, a, r: rnd(2.1, 3.4), y: rnd(-.6, CH + 1.2), sp: rnd(.08, .16) * (rand() < .5 ? -1 : 1), bob: rnd(0, 6), rot: V(rnd(0, 6), rnd(0, 6), rnd(0, 6)), spin: V(rnd(-.5, .5), rnd(-.5, .5), rnd(-.5, .5)), t0: .64 + rand() * .1 });
}

// the lid: a clear dome that snaps on at the end
const lid = new THREE.Group(); cup.add(lid);
glassPair(new THREE.LatheGeometry([[RT + .055, -.16], [RT + .07, .02], [RT + .03, .08], [RT - .07, .09], [RT - .12, .15], [RT - .3, .38], [RT - .5, .48], [.35, .5], [.001, .5]].map(([x, y]) => new THREE.Vector2(x, y)), 96), lid, 6);
lid.position.y = CH;

// soft shadow far below the floating cup
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(28,44,10,.55)"); gr.addColorStop(1, "rgba(28,44,10,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }) }));
shadow.position.y = -1.3; scene.add(shadow);

/* ---------- state for progress p ---------- */
const level = () => .07 + 1.3 * seg(.25, .37) + 1.28 * seg(.45, .56);
const tmpE = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
function build() {
  const t = time, L = level(), foamH = .4 * seg(.56, .64);
  // the cup turns slowly so the logo faces us at the end, and floats once it is done
  cup.rotation.set(.06 * seg(.1, .9), lerp(-1.6, .05, ss(p)), lerp(0, -.07, seg(.2, .9)));
  cup.position.y = .08 * Math.sin(t * .9) * seg(.75, .95);
  cup.updateMatrixWorld(true);

  inside.forEach((c, i) => {
    const k = clamp((p - c.t0) / .05, 0, 1);
    c.m.visible = k > 0;
    if (!c.m.visible) return;
    const e = 1 - (1 - k) ** 3, bounce = Math.sin(k * Math.PI) * .12 * (1 - k);
    const lift = Math.max(0, L - 2.25) + .04 * Math.sin(t * 1.3 + i) * (L > c.home.y ? 1 : 0);
    c.m.position.set(c.home.x, lerp(CH + 4.5, c.home.y, e) + bounce + lift, c.home.z);
    c.m.rotation.set(c.rot.x + c.spin.x * (1 - e), c.rot.y + c.spin.y * (1 - e), c.rot.z + c.spin.z * (1 - e));
  });

  ribbons.forEach((r, i) => {
    const d = r.b - r.a, hd = clamp((p - r.a) / (d * .62), 0, 1), tl = clamp((p - r.a - d * .38) / (d * .62), 0, 1);
    r.u.uHead.value = ss(hd) * 1.07; r.u.uTail.value = ss(tl) * 1.07; r.u.uTime.value = t;
    r.mesh.visible = hd > 0 && tl < 1;
    const head = r.u.uHead.value, M = new THREE.Matrix4(), dp = V(), sc = V();
    let any = false;
    r.d.forEach((o, j) => {
      const age = (head - o.u) / .16;
      if (age <= 0 || age >= 1 || tl >= 1) { M.makeScale(0, 0, 0); r.drops.setMatrixAt(j, M); return; }
      any = true;
      dp.copy(r.path(o.u)).addScaledVector(o.dir, age * .9); dp.y -= age * age * .7;
      const s = o.s * Math.sqrt(1 - age);
      q1.setFromUnitVectors(V(0, 1, 0), o.dir.clone().normalize()); sc.set(s, s * (1 + 2 * (1 - age)), s);
      M.compose(dp, q1, sc); r.drops.setMatrixAt(j, M);
    });
    r.drops.visible = any; r.drops.instanceMatrix.needsUpdate = true;
  });

  // the drink: milk first, then matcha that sinks in and marbles
  const greenIn = seg(.43, .5);
  liquid.visible = surface.visible = L > .1;
  localClip.constant = L; clipPlane.copy(localClip).applyMatrix4(cup.matrixWorld);
  liqU.uAmt.value = greenIn; liqU.uSplit.value = lerp(L, .95, seg(.45, .62)); liqU.uSoft.value = lerp(.05, .38, seg(.45, .62)); liqU.uTime.value = t;
  surface.position.y = L; surface.scale.setScalar(rIn(L));
  surfMat.color.copy(MILK).lerp(GREEN, greenIn);
  foam.visible = foamH > .01; foam.position.y = L - .02; foam.scale.set(rIn(L + foamH * .4) + .005, foamH, rIn(L + foamH * .4) + .005);
  foamU.uDust.value = seg(.66, .73);

  // matcha powder bursts above the cup and then hangs around it like a cloud
  const burst = seg(.64, .76);
  powder.visible = burst > 0; powder.position.set(-.3, CH + .3, -.6);
  powU.uT.value = burst * .85 + .15 * seg(.76, 1); powU.uA.value = Math.min(1, burst * 4) * lerp(1, .55, seg(.74, .82)); powU.uTime.value = t;

  floaters.forEach((f, i) => {
    const k = ss(clamp((p - f.t0) / .1, 0, 1));
    f.m.visible = k > 0;
    if (!k) return;
    const a = f.a + t * f.sp + p * 2 * Math.sign(f.sp), r = lerp(9, f.r, k);
    f.m.position.set(Math.cos(a) * r, lerp(f.y + 4 * (i % 2 ? 1 : -1), f.y, k) + Math.sin(t * .7 + f.bob) * .12, Math.sin(a) * r);
    f.m.rotation.set(f.rot.x + t * f.spin.x + (1 - k) * 4, f.rot.y + t * f.spin.y, f.rot.z + t * f.spin.z + (1 - k) * 3);
  });

  const lk = seg(.74, .8), snap = Math.sin(clamp((p - .8) / .02, 0, 1) * Math.PI) * .04;
  lid.visible = lk > 0; lid.position.y = CH + (1 - lk) * 3.2 - snap; lid.rotation.set((1 - lk) * .5, 0, (1 - lk) * -.3);
  shadow.material.opacity = .55 + .2 * seg(.04, .2); shadow.scale.setScalar(1 - .08 * Math.sin(t * .9) * seg(.75, .95));
}

/* ---------- camera and drawing into a rectangle (as in villa.js) ---------- */
let W = 0, H = 0;
function resize() { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H, false); }
function aim(az, el, R, aspect, shift = 0, ty = 1.55) {
  camera.position.set(R * Math.cos(el) * Math.sin(az), ty + R * Math.sin(el), R * Math.cos(el) * Math.cos(az));
  camera.lookAt(0, ty, 0); camera.aspect = aspect; camera.clearViewOffset();
  if (shift) camera.setViewOffset(1000, 1000 / aspect, -1000 * shift, 0, 1000, 1000 / aspect);
  camera.updateProjectionMatrix();
  powU.uScale.value = H * DPR * camera.projectionMatrix.elements[5] * .5;
}
const rel = (el) => { const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
const cut = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y) }; };
function renderIn(r, clip = r) {
  renderer.setScissorTest(false); renderer.setClearColor(0, 0); renderer.clear();
  if (clip.w < 1 || clip.h < 1) return;
  renderer.setViewport(r.x, H - r.y - r.h, r.w, r.h); renderer.setScissor(clip.x, H - clip.y - clip.h, clip.w, clip.h); renderer.setScissorTest(true);
  renderer.render(scene, camera);
}
let shotsDone = false;
function takeShots() {
  if (shotsDone || !W) return; shotsDone = true;
  const keep = p; p = 1; build();
  const g = { x: 0, y: 0, w: Math.min(W, 900), h: Math.round(Math.min(W, 900) * .75) };
  [[.75, .1, 9.5, 1.3], [-.5, .55, 8, 2.4]].forEach(([az, el, R, ty], i) => {
    aim(az, el, R, g.w / g.h, 0, ty); renderIn(g);
    const c = document.createElement("canvas"); c.width = Math.round(g.w * DPR); c.height = Math.round(g.h * DPR);
    c.getContext("2d").drawImage(cv, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
    c.toBlob((b) => { if (b && shots[i]) shots[i].src = URL.createObjectURL(b); }, "image/webp", .88);
  });
  p = keep; build(); styled = ""; draw();
}

let styled = "";
function draw() {
  build();
  const m = seg(.82, .94), full = { x: 0, y: 0, w: W, h: H }, slotR = m > 0 ? rel(slot) : full, siteR = m > 0 ? rel(site) : full;
  const r = mix(full, slotR, m), clip = cut(r, mix(full, siteR, m));
  const aspect = r.w / Math.max(1, r.h), narrow = W < 760;
  const az = lerp(-.3, .22, p) + (reduced ? 0 : Math.sin(time * .2) * .04), el = lerp(.34, .1, seg(0, .8));
  const R = lerp(lerp(narrow ? 17 : 13.5, narrow ? 15 : 11.5, seg(.05, .6)), 10.5, m) * Math.max(1, lerp(Math.min(1.7, .95 / aspect), 1, m));
  aim(az, el, R, aspect, narrow ? 0 : lerp(.14, .2, m), lerp(1.5, 1.7, seg(.6, .8)) + (narrow ? m * 1.3 : 0)); // on phones the cup sits below the hero text
  renderIn(r, clip);

  const k = p.toFixed(3);
  if (k === styled) return;
  styled = k;
  stage.style.setProperty("--m", m.toFixed(3));
  browser.style.opacity = seg(.84, .91).toFixed(3);
  browser.classList.toggle("live", m > .95); browser.classList.toggle("done", m > .95);
  site.tabIndex = m > .95 ? 0 : -1;
  if (m < .95 && site.scrollTop) site.scrollTop = 0;
  head.style.opacity = stepList.style.opacity = (1 - seg(.79, .86)).toFixed(3);
  prog.style.setProperty("--p", p.toFixed(4));
  const n = p < .17 ? 0 : p < .37 ? 1 : p < .56 ? 2 : p < .64 ? 3 : p < .82 ? 4 : 5;
  steps.forEach((s, i) => s.classList.toggle("on", i === n));
}

const progress = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight), 0, 1); };
let raf = 0, last = 0, visible = false;
// the drink keeps moving (wobble, floating ice and leaves) while it is on screen
const loop = (now) => {
  raf = 0;
  const target = progress(), dt = Math.min((now - (last || now)) / 1000, .05); last = now;
  if (!reduced) time += dt;
  p = reduced || Math.abs(target - p) < .0003 ? target : p + (target - p) * (1 - Math.exp(-dt * 6));
  draw();
  if (visible && (!reduced || p !== target)) raf = requestAnimationFrame(loop); else last = 0;
};
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
new IntersectionObserver((en) => { visible = en[0].isIntersecting; kick(); }).observe(sec);
new IntersectionObserver((en, io) => { if (en[0].isIntersecting) { io.disconnect(); setTimeout(takeShots, 60); } }, { rootMargin: "100% 0px" }).observe(sec);
addEventListener("scroll", kick, { passive: true });
site.addEventListener("scroll", kick, { passive: true });
addEventListener("resize", () => { resize(); styled = ""; kick(); });
resize(); draw();
