/* Webdesign page, second example: an iced strawberry matcha latte is made while you scroll, like a 3D
   product ad. Ice cubes drop into a clear cup, a ribbon of strawberry purée swirls in, then a splashing
   ribbon of milk, then matcha; the layers marble into each other, cold foam rises, matcha powder bursts,
   coconut flakes and strawberry bits rain onto the foam, the lid snaps on, and strawberries, coconut
   halves, flakes, ice and tea leaves keep floating around the cup. Then the live picture shrinks into the hero of an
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
const DPR = Math.min(devicePixelRatio || 1, lite ? 1.25 : 2);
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
  g.font = "800 150px 'Unbounded', 'Arial Black', system-ui, sans-serif"; g.fillText("YOUR", w / 2, 200); g.fillText("BRAND", w / 2, 345);
  g.font = "600 40px system-ui, sans-serif"; g.letterSpacing = "14px"; g.fillText("STRAWBERRY MATCHA", w / 2, 425);
  g.beginPath(); g.arc(w / 2, 470, 8, 0, 7); g.fill();
});
{
  const y0 = 1.05, y1 = 2.35, th = 1.5;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rOut(y1) + .006, rOut(y0) + .006, y1 - y0, 64, 1, true, -th / 2, th), new THREE.MeshStandardMaterial({ map: printTex, transparent: true, roughness: .45, depthWrite: false }));
  m.position.y = (y0 + y1) / 2; m.renderOrder = 4; cup.add(m);
}

/* ---------- the drink ---------- */
const MILK = new THREE.Color(0xf3efe4), GREEN = new THREE.Color(0x4f6e17), BERRY = new THREE.Color(0xb3112e), FOAM = new THREE.Color(0xf2eee0), POWDER = new THREE.Color(0x7d9c2c);
const clipPlane = new THREE.Plane(), localClip = new THREE.Plane(V(0, -1, 0), 0);
const liqU = { uSplit: { value: 0 }, uSoft: { value: .05 }, uAmt: { value: 0 }, uTime: { value: 0 }, uMilk: { value: MILK }, uGreen: { value: GREEN }, uBerry: { value: BERRY }, uRed: { value: .62 }, uRSoft: { value: .04 }, uRAmt: { value: 0 } };
const MARBLE = /* glsl */`
  float n = sin(vAng * 3.0 + vLY * 3.5 + uTime * .25) * .5 + sin(vAng * 7.0 - vLY * 8.0 - uTime * .18) * .28 + sin(vAng * 15.0 + vLY * 2.0) * .12;
  float gm = smoothstep(uSplit - uSoft, uSplit + uSoft, vLY + n * uSoft * 1.6) * uAmt;
  float n2 = sin(vAng * 5.0 - vLY * 6.0 + uTime * .2) * .5 + sin(vAng * 11.0 + vLY * 3.0) * .3;
  float rm = (1.0 - smoothstep(uRed - uRSoft, uRed + uRSoft, vLY + n2 * uRSoft * 1.5)) * uRAmt;
  vec3 col = mix(mix(uMilk, uGreen * (.8 + .35 * smoothstep(uSplit, uSplit + 1.2, vLY)), gm), uBerry * (.75 + .4 * smoothstep(0.0, .6, vLY)), rm);
  float grain = fract(sin(dot(floor(vec2(vAng * 160.0, vLY * 140.0)), vec2(12.9898, 78.233))) * 43758.5453);
  col *= 1.0 - (gm * .3 + rm * .2) * step(.86, grain);                            // fine matcha grains and strawberry seeds
  col *= .9 + .1 * sin(vAng * 21.0 + vLY * 6.0 + n * 3.0 + uTime * .3);           // slow swirls in the drink
  col = mix(col, col * 1.18 + .03, (1.0 - gm) * (1.0 - rm) * .5 * (.5 + .5 * sin(vAng * 9.0 - vLY * 4.0)));  // milky clouds
  diffuseColor.rgb = col * (.86 + .14 * smoothstep(0.0, 1.2, vLY));`;
const liquidMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, clearcoat: .4, sheen: .3, sheenColor: new THREE.Color(0xffffff), clippingPlanes: [clipPlane] });
liquidMat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, liqU);
  s.vertexShader = "varying float vLY; varying float vAng;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vLY = position.y; vAng = atan(position.z, position.x);");
  s.fragmentShader = "varying float vLY; varying float vAng; uniform float uSplit, uSoft, uAmt, uTime, uRed, uRSoft, uRAmt; uniform vec3 uMilk, uGreen, uBerry;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + MARBLE);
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
    diffuseColor.rgb = mix(diffuseColor.rgb, uPow * (.8 + .4 * speck), cover * step(.12, speck));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .05, .12), cover * step(speck, .05));`);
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
    inside.push({ m, home: V(Math.cos(a) * r, y, Math.sin(a) * r), rot: new THREE.Euler(rnd(-.4, .4), rnd(0, 3), rnd(-.4, .4)), spin: V(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)), t0: .03 + (inside.length) * .0075 });
  } });
}

/* ---------- ribbons of milk and matcha ---------- */
const ribbonU = (mat, look = {}) => {
  const u = { uHead: { value: 0 }, uTail: { value: 0 }, uTime: { value: 0 }, uEdge: { value: new THREE.Color(look.edge ?? 0xffffff) }, uGrain: { value: look.grain ?? 0 }, uDeep: { value: look.deep ?? .7 }, uGlint: { value: look.glint ?? 0 } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = "attribute vec3 aCen; attribute float aU, aV; uniform float uHead, uTail, uTime; varying float vF, vU, vV;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vU = aU; vV = aV;
      float f = smoothstep(uTail, uTail + .06, aU) * (1.0 - smoothstep(uHead - .07, uHead, aU));
      vec3 off = transformed - aCen;
      transformed = aCen + off * (f * (1.0 + .18 * sin(aU * 46.0 - uTime * 2.6) + .1 * sin(aU * 13.0 + uTime * 1.7)));
      vF = f;`);
    s.fragmentShader = "varying float vF, vU, vV; uniform float uTime, uGrain, uDeep, uGlint; uniform vec3 uEdge;\n" + s.fragmentShader
      .replace("void main() {", "void main() {\n if (vF < .02) discard;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float fl = sin(vU * 95.0 - uTime * 4.0 + sin(vV * 12.566) * 1.6) * .5 + .5, fl2 = sin(vU * 33.0 + vV * 12.566 - uTime * 2.2) * .5 + .5;
        float edge = pow(abs(cos(vV * 6.2832)), 5.0), core = 1.0 - edge;
        vec3 c = diffuseColor.rgb * mix(1.0, uDeep, core * .8) * (.82 + .3 * fl * fl2) * (.92 + .16 * sin(vU * 6.0 + 1.3));
        c = mix(c, uEdge, edge * .65);
        float gr = fract(sin(dot(floor(vec2(vU * 1800.0, vV * 140.0)), vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb = c * (1.0 - uGrain * step(.9, gr) * .55);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = normalize(normal + .22 * vec3(sin(vU * 130.0 - uTime * 5.0 + vV * 9.0), cos(vU * 85.0 + vV * 25.0 - uTime * 3.0), 0.0));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0) * pow(fract(vU * 7.0 - uTime * 1.6), 10.0) * uGlint;`);
  };
  return u;
};
function ribbonGeo(path, N, M, width, thick) {
  const pos = [], cen = [], uu = [], vv = [], idx = [];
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
      cen.push(P.x, P.y, P.z); uu.push(u); vv.push(j / M);
      if (i < N) { const a0 = i * M + j, a1 = i * M + (j + 1) % M; idx.push(a0, a0 + M, a1, a1, a0 + M, a1 + M); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("aCen", new THREE.Float32BufferAttribute(cen, 3)); g.setAttribute("aU", new THREE.Float32BufferAttribute(uu, 1)); g.setAttribute("aV", new THREE.Float32BufferAttribute(vv, 1));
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
  { path: spiralPath(2.2, 1.05, 3.3, -.3, 1), color: new THREE.Color(0xc0142f), rough: .1, a: .13, b: .27, nd: 50, spray: 1.1,
    look: { edge: 0xff8796, grain: .5, deep: .72, glint: .06 }, phys: { transmission: .22, thickness: .6, attenuationColor: new THREE.Color(0xd0142f), attenuationDistance: 1.4, ior: 1.36 } },
  { path: spiralPath(-2.4, 1.3, 3.6, -.9, 1), color: MILK, rough: .16, a: .27, b: .43, nd: 120, spray: 1.8,
    look: { edge: 0xd9e4f0, grain: 0, deep: .93, glint: .06 }, phys: { sheen: .8, sheenColor: new THREE.Color(0xdfe9ff) } },
  { path: spiralPath(.6, 1.15, 3.4, -.5, -1), color: new THREE.Color(0x7f9c30), rough: .2, a: .43, b: .58, nd: 70, spray: 1.3,
    look: { edge: 0xc6d77a, grain: .45, deep: .68, glint: .05 }, phys: {} },
].map((r) => {
  const mat = new THREE.MeshPhysicalMaterial({ color: r.color, roughness: r.rough, clearcoat: 1, clearcoatRoughness: .06, sheen: .4, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide, ...r.phys });
  const u = ribbonU(mat, r.look);
  const mesh = new THREE.Mesh(ribbonGeo(r.path, lite ? 260 : 420, lite ? 10 : 16, (t) => .27 + .16 * Math.sin(t * 9.4 + 1) ** 2 + .07 * Math.sin(t * 23), (t) => .095 + .035 * Math.sin(t * 17)), mat);
  mesh.frustumCulled = false; cup.add(mesh);
  const side = (k, ph) => (t) => r.path(t).add(V(Math.cos(t * 26 + ph) * k, Math.sin(t * 19 + ph) * k * .8 + k * .6, Math.sin(t * 26 + ph) * k));
  [[.22, 0, .07], [.3, 2.4, .045]].forEach(([k, ph, w]) => { const st = new THREE.Mesh(ribbonGeo(side(k, ph), lite ? 200 : 320, 8, (t) => w * (.6 + .4 * Math.sin(t * 17 + ph) ** 2), (t) => w * .8), mat); st.frustumCulled = false; mesh.add(st); });
  // droplets thrown off the ribbon as its head passes
  const n = lite ? r.nd >> 1 : r.nd, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: r.color, roughness: r.rough, clearcoat: 1 }), n);
  drops.frustumCulled = false; cup.add(drops);
  const d = Array.from({ length: n }, () => ({ u: rnd(.05, .82), dir: V(rnd(-1, 1), rnd(-.2, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(.4, 1.2) * r.spray), s: rnd(.02, .075) }));
  return { ...r, mesh, u, drops, d };
});

// the splash crown where a ribbon hits the drink
const SPL = lite ? 26 : 48, splash = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .15, clearcoat: 1 }), SPL);
splash.frustumCulled = false; cup.add(splash);
const spl = Array.from({ length: SPL }, () => ({ ph: rand(), a: rand() * Math.PI * 2, v: rnd(.5, 1.2), s: rnd(.025, .06) }));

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
// strawberry: a rounded cone with seeds, a glossy skin and a green calyx
const berryTex = canvasTex(512, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#7d0a1c"); gr.addColorStop(.35, "#c8142f"); gr.addColorStop(1, "#e2364a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let y = 14; y < h - 6; y += 15) for (let x = (y / 15 % 2) * 11; x < w; x += 22) { g.fillStyle = "rgba(120,10,25,.55)"; g.beginPath(); g.ellipse(x, y, 5, 6, 0, 0, 7); g.fill(); g.fillStyle = "#f2d36b"; g.beginPath(); g.ellipse(x, y, 2, 3, 0, 0, 7); g.fill(); }
});
const berryGeo = (() => { const g = new THREE.SphereGeometry(1, 40, 28), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), t = (1 - y) / 2, k = (1 - .55 * Math.pow(t, 1.4)) * (1 - .1 * Math.max(0, y) ** 6); a.setXYZ(i, x * k, y * 1.18, z * k); }
  g.computeVertexNormals(); return g; })();
const berryMat = new THREE.MeshPhysicalMaterial({ map: berryTex, bumpMap: berryTex, bumpScale: 2, roughness: .28, clearcoat: 1, clearcoatRoughness: .15, sheen: .3 });
const calyxMat = new THREE.MeshPhysicalMaterial({ color: 0x2f6a1c, roughness: .5, side: THREE.DoubleSide });
function strawberry() {
  const g = new THREE.Group(); g.add(new THREE.Mesh(berryGeo, berryMat));
  for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(LEAF, calyxMat); l.scale.set(.32, .3, .32); l.position.y = 1.12; l.rotation.set(0, i / 6 * Math.PI * 2, 0); l.rotateX(-1.25); l.translateY(.3); g.add(l); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, .35, 8), calyxMat); st.position.y = 1.3; g.add(st);
  return g;
}
// an opened coconut: fibrous brown shell, white flesh inside
const shellTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#5a3a22"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.strokeStyle = `rgba(${rand() < .5 ? "40,24,12" : "140,100,64"},.5)`; g.lineWidth = rnd(.5, 2); const x = rand() * w, y = rand() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-6, 6), y + rnd(8, 26)); g.stroke(); } });
const shellMat = new THREE.MeshPhysicalMaterial({ map: shellTex, bumpMap: shellTex, bumpScale: 3, roughness: .95 });
const fleshMat = new THREE.MeshPhysicalMaterial({ color: 0xfbf8f0, roughness: .55, sheen: .4, side: THREE.BackSide });
function coconut() {
  const g = new THREE.Group(), half = (r, m) => { const x = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m); g.add(x); return x; };
  half(1, shellMat); half(.86, fleshMat);
  const rimM = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf1eadb, roughness: .7, side: THREE.DoubleSide })); g.add(rimM);
  return g;
}
// a coconut flake: a thin curled chip, white with a brown edge
const flakeGeo = (() => { const g = new THREE.PlaneGeometry(1, .34, 10, 3), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setZ(i, x * x * .5 + Math.sin(a.getY(i) * 6) * .02); } g.computeVertexNormals(); return g; })();
const flakeTex = canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${rand() < .5 ? "225,214,190" : "255,255,250"},.6)`; g.beginPath(); const x = rand() * w, y = rand() * h; g.moveTo(x, y); g.lineTo(x + rnd(8, 30), y + rnd(-2, 2)); g.stroke(); }
  g.fillStyle = "#6e4527"; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w; x += 8) g.lineTo(x, rnd(9, 15)); g.lineTo(w, 0); g.fill();   // the brown skin, ragged
  g.fillStyle = "#a57a52"; g.beginPath(); g.moveTo(0, 10); for (let x = 0; x <= w; x += 8) g.lineTo(x, rnd(13, 19)); g.lineTo(w, 10); g.fill();
});
const flakeMat = new THREE.MeshPhysicalMaterial({ map: flakeTex, bumpMap: flakeTex, bumpScale: 1.5, roughness: .62, sheen: .4, side: THREE.DoubleSide });

const flyers = new THREE.Group(); scene.add(flyers);
const floaters = [];
// kind, count, size, orbit radius, when it flies in
const KINDS = [["leaf", lite ? 12 : 22, [.26, .42], [1.9, 3.6], .66], ["ice", lite ? 8 : 13, [.38, .66], [2, 3.6], .66], ["berry", lite ? 5 : 8, [.24, .36], [1.9, 3.2], .14],
  ["coco", 2, [.5, .58], [2.7, 3.1], .68], ["flake", lite ? 14 : 30, [.3, .46], [1.8, 3.8], .68]];
KINDS.forEach(([kind, n, [s0, s1], [r0, r1], t0], K) => { for (let i = 0; i < n; i++) {
  const m = kind === "leaf" ? new THREE.Mesh(LEAF, leafMat) : kind === "ice" ? new THREE.Mesh(ICE, iceMat) : kind === "berry" ? strawberry() : kind === "coco" ? coconut() : new THREE.Mesh(flakeGeo, flakeMat);
  m.scale.setScalar(rnd(s0, s1)); flyers.add(m);
  const a = (i + K * .37) / n * Math.PI * 2 + rnd(-.3, .3);
  floaters.push({ m, kind, a, r: rnd(r0, r1), y: kind === "coco" ? (i ? CH + .9 : -.4) : rnd(-.6, CH + 1.2), sp: rnd(.06, .14) * (K % 2 ? -1 : 1), bob: rnd(0, 6),
    rot: V(rnd(0, 6), rnd(0, 6), rnd(0, 6)), spin: kind === "coco" || kind === "berry" ? V(rnd(-.2, .2), rnd(-.4, .4), rnd(-.2, .2)) : V(rnd(-.6, .6), rnd(-.6, .6), rnd(-.6, .6)), t0: t0 + rand() * .07 });
} });

// toppings that rain onto the foam: coconut flakes and strawberry bits
const TOP = lite ? 34 : 60, tops = [];
for (let i = 0; i < TOP; i++) {
  const berry = i % 3 === 0, m = berry ? new THREE.Mesh(new THREE.BoxGeometry(.12, .1, .12), berryMat) : new THREE.Mesh(flakeGeo, flakeMat);
  if (!berry) m.scale.setScalar(rnd(.24, .34)); cup.add(m);
  const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * .78;
  tops.push({ m, a, r, t0: .67 + rand() * .07, rot: V(rnd(-.5, .5), rnd(0, 6), rnd(-.5, .5)), spin: V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)) });
}

// a coconut cracked open: the bottom half tips over and coconut water runs out of it
const jagged = (geo) => { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), r = Math.hypot(a.getX(i), a.getZ(i)); if (Math.abs(y) < .02 && r > .5) { const an = Math.atan2(a.getZ(i), a.getX(i)); a.setY(i, y + (Math.sin(an * 13) * .5 + Math.sin(an * 29 + 1) * .35 + Math.sin(an * 7 + 2) * .3) * .07); } } geo.computeVertexNormals(); return geo; };
const cracked = new THREE.Group(); scene.add(cracked);
const crackHalf = (top) => { const g = new THREE.Group(), th0 = top ? 0 : Math.PI / 2;
  [[1, shellMat], [.88, fleshMat]].forEach(([r, m]) => g.add(new THREE.Mesh(jagged(new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, th0, Math.PI / 2)), m)));
  g.add(new THREE.Mesh(jagged(new THREE.RingGeometry(.88, 1, 96, 1).rotateX(-Math.PI / 2)), new THREE.MeshPhysicalMaterial({ color: 0xf6efe0, roughness: .6, side: THREE.DoubleSide })));
  return g; };
const cBottom = crackHalf(false), cTop = crackHalf(true); cracked.add(cBottom, cTop);
cBottom.rotation.z = -.95; cTop.position.set(-.55, .5, 0); cTop.rotation.z = .9;
const LIP = V(Math.cos(-.95) * .95, Math.sin(-.95) * .95, 0);
const waterPath = (u) => V(LIP.x + .95 * u, LIP.y + .1 * u - 3.4 * u * u, Math.sin(u * 3) * .08);
const waterMat = new THREE.MeshPhysicalMaterial({ color: 0xf6fbff, transmission: 1, roughness: .03, ior: 1.33, thickness: .25, clearcoat: 1, side: THREE.DoubleSide, emissive: 0x000000 });
const waterU = ribbonU(waterMat, { edge: 0xffffff, deep: 1, glint: .7 });
const water = new THREE.Mesh(ribbonGeo(waterPath, 160, 12, (t) => .11 * (1 - .4 * t) * (1 + .15 * Math.sin(t * 40)), (t) => .095 * (1 - .4 * t)), waterMat); water.frustumCulled = false; cracked.add(water);
const wDrops = Array.from({ length: lite ? 8 : 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), waterMat); m.userData = { ph: i / 14 + rnd(0, .05), j: V(rnd(-.2, .2), 0, rnd(-.2, .2)), s: rnd(.025, .05) }; cracked.add(m); return m; });

// the lid: a clear dome that snaps on at the end
const lid = new THREE.Group(); cup.add(lid);
glassPair(new THREE.LatheGeometry([[RT + .055, -.16], [RT + .07, .02], [RT + .03, .08], [RT - .07, .09], [RT - .12, .15], [RT - .3, .38], [RT - .5, .48], [.35, .5], [.001, .5]].map(([x, y]) => new THREE.Vector2(x, y)), 96), lid, 6);
lid.position.y = CH;

// soft shadow far below the floating cup
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(28,44,10,.55)"); gr.addColorStop(1, "rgba(28,44,10,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }) }));
shadow.position.y = -1.3; scene.add(shadow);

/* ---------- state for progress p ---------- */
const level = () => .07 + .55 * seg(.19, .27) + 1.05 * seg(.34, .43) + 1.0 * seg(.51, .58);
const tmpE = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
function build() {
  const t = time, L = level(), foamH = .4 * seg(.58, .65);
  // the cup turns slowly so the logo faces us at the end, and floats once it is done
  cup.rotation.set(.06 * seg(.1, .9), lerp(-1.6, .05, ss(p)), lerp(0, -.07, seg(.2, .9)));
  cup.position.y = .08 * Math.sin(t * .9) * seg(.78, .95);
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

  // splash crown while a ribbon is pouring into the cup
  const pour = ribbons.find((r) => r.u.uHead.value >= 1 && r.u.uTail.value < 1);
  splash.visible = !!pour && L > .15;
  if (splash.visible) {
    splash.material.color.copy(pour.color);
    const M = new THREE.Matrix4(), dp = V(), sc = V(), rr = rIn(L) - .1;
    spl.forEach((o, j) => {
      const age = (t * 1.6 + o.ph) % 1, rad = Math.min(rr, .12 + age * .9 * o.v), y = L + .02 + age * 1.5 * o.v - age * age * 2.1 * o.v;
      const s = y < L ? 0 : o.s * (1 - age * .7);
      dp.set(Math.cos(o.a) * rad, y, Math.sin(o.a) * rad); sc.set(s, s * 1.5, s); M.compose(dp, q2.identity(), sc); splash.setMatrixAt(j, M);
    });
    splash.instanceMatrix.needsUpdate = true;
  }

  // the drink: strawberry at the bottom, milk on top of it, then matcha that sinks in and marbles
  const greenIn = seg(.5, .56), milkIn = seg(.33, .36);
  liquid.visible = surface.visible = L > .1;
  localClip.constant = L; clipPlane.copy(localClip).applyMatrix4(cup.matrixWorld);
  liqU.uAmt.value = greenIn; liqU.uSplit.value = lerp(L, 1.35, seg(.51, .64)); liqU.uSoft.value = lerp(.05, .38, seg(.51, .64)); liqU.uTime.value = t;
  liqU.uRAmt.value = seg(.17, .2); liqU.uRSoft.value = lerp(.04, .2, seg(.36, .5));
  surface.position.y = L; surface.scale.setScalar(rIn(L));
  surfMat.color.copy(BERRY).lerp(MILK, milkIn).lerp(GREEN, greenIn);
  foam.visible = foamH > .01; foam.position.y = L - .02; foam.scale.set(rIn(L + foamH * .4) + .005, foamH, rIn(L + foamH * .4) + .005);
  foamU.uDust.value = seg(.67, .74);
  // toppings fall onto the dome of foam
  const R0 = rIn(L + foamH * .4);
  tops.forEach((o) => {
    const k = clamp((p - o.t0) / .04, 0, 1); o.m.visible = k > 0 && foam.visible;
    if (!o.m.visible) return;
    const e = 1 - (1 - k) ** 2, rr = o.r * R0, yTop = L - .02 + foamH * (1.01 - .9 * (rr / R0) ** 2.2);
    o.m.position.set(Math.cos(o.a) * rr, lerp(yTop + 3.5, yTop + .02, e), Math.sin(o.a) * rr);
    o.m.rotation.set(o.rot.x + o.spin.x * (1 - e) - Math.PI / 2 * e, o.rot.y + o.spin.y * (1 - e), o.rot.z + o.spin.z * (1 - e));
  });

  // matcha powder bursts above the cup and then hangs around it like a cloud
  const burst = seg(.65, .77);
  powder.visible = burst > 0; powder.position.set(-.3, CH + .3, -.6);
  powU.uT.value = burst * .85 + .15 * seg(.77, 1); powU.uA.value = Math.min(1, burst * 4) * lerp(1, .5, seg(.75, .84)); powU.uTime.value = t;

  floaters.forEach((f, i) => {
    const k = ss(clamp((p - f.t0) / .09, 0, 1));
    f.m.visible = k > 0;
    if (!k) return;
    const sw = seg(.72, .86), a = f.a + t * f.sp + p * 2 * Math.sign(f.sp) + Math.sign(f.sp) * Math.PI * 2.2 * sw, r = lerp(9, f.r, k) * (1 - .22 * Math.sin(sw * Math.PI));
    f.m.position.set(Math.cos(a) * r, lerp(f.y + 4 * (i % 2 ? 1 : -1), f.y, k) + Math.sin(t * .7 + f.bob) * .12, Math.sin(a) * r);
    f.m.rotation.set(f.rot.x + t * f.spin.x + (1 - k) * 4, f.rot.y + t * f.spin.y, f.rot.z + t * f.spin.z + (1 - k) * 3);
  });

  // the cracked coconut flies in, tips over and pours
  const ck = seg(.68, .76), narrowView = W < 760;
  cracked.visible = ck > 0;
  if (cracked.visible) {
    cracked.position.set(lerp(7, narrowView ? 1.35 : 2.6, ck), CH + (narrowView ? 1.3 : .25) + Math.sin(t * .8) * .1 + (1 - ck) * 2, narrowView ? .6 : .9);
    cracked.scale.setScalar(narrowView ? .5 : .62); cracked.rotation.set(.15, -.5 + (1 - ck) * 2, .1 * Math.sin(t * .6));
    const pour = seg(.74, .8); waterU.uHead.value = pour * 1.07; waterU.uTail.value = 0; waterU.uTime.value = t; water.visible = pour > 0;
    wDrops.forEach((d) => { const u = (t * .7 + d.userData.ph) % 1; d.visible = pour > .9; d.position.copy(waterPath(u)).addScaledVector(d.userData.j, u); d.scale.setScalar(d.userData.s * (1 - u * .5)); });
  }

  const lk = seg(.76, .81), snap = Math.sin(clamp((p - .81) / .02, 0, 1) * Math.PI) * .04;
  lid.visible = lk > 0; lid.position.y = CH + (1 - lk) * 3.2 - snap; lid.rotation.set((1 - lk) * .5, 0, (1 - lk) * -.3);
  shadow.material.opacity = .55 + .2 * seg(.04, .2); shadow.scale.setScalar(1 - .08 * Math.sin(t * .9) * seg(.78, .95));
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
  const m = seg(.85, .95), full = { x: 0, y: 0, w: W, h: H }, slotR = m > 0 ? rel(slot) : full, siteR = m > 0 ? rel(site) : full;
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
  browser.style.opacity = seg(.87, .92).toFixed(3);
  browser.classList.toggle("live", m > .95); browser.classList.toggle("done", m > .95);
  site.tabIndex = m > .95 ? 0 : -1;
  if (m < .95 && site.scrollTop) site.scrollTop = 0;
  head.style.opacity = stepList.style.opacity = (1 - seg(.82, .88)).toFixed(3);
  prog.style.setProperty("--p", p.toFixed(4));
  const n = p < .13 ? 0 : p < .27 ? 1 : p < .43 ? 2 : p < .58 ? 3 : p < .66 ? 4 : p < .85 ? 5 : 6;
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
