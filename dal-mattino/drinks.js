/* «Was darf's sein?»: two preparations around the same spot in the frame.
   Cappuccino: an empty ceramic cup under the portafilter, two thin streams of espresso, crema forms, the
   portafilter rises out of the frame, a milk jug tilts in, the foam opens the crema into a heart.
   Iced matcha: ice drops into a clear glass, milk runs over it, a bright green stream of matcha follows and
   then green clouds slowly sink and curl through the milk while the camera moves closer.
   Everything is a function of progress p (0–1); only the gentle wobble and the drifting clouds run on the
   clock. Studio light, glass and ice follow matcha.js on the webdesign page. */
import * as THREE from "../vendor/three.module.min.js";

const clamp = (v, a, b) => Math.min(Math.max(v, a), b), lerp = (a, b, t) => a + (b - a) * t, ss = (t) => t * t * (3 - 2 * t);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 5; const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = (a, b) => a + rand() * (b - a);

const NOISE = /* glsl */`
  float h31(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fb3(vec3 p){ float s = 0.0, a = .5; for (int i = 0; i < 4; i++){ s += a * n3(p); p = p * 2.02 + vec3(3.1, 1.7, 5.3); a *= .5; } return s; }`;

export function createScene(cv, { lite = false, still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  const DPR = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
  renderer.setPixelRatio(DPR); renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 100);
  // studio reflections: a dark box with a few soft boxes (as in matcha.js)
  {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 26, 40), new THREE.MeshBasicMaterial({ color: 0x15120f, side: THREE.BackSide })));
    const L = (x, y, z, w, h, k, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    L(0, 12, 3, 20, 8, 4); L(-14, 3, 6, 3, 16, 5, 0xfff1dc); L(14, 2, 2, 3, 16, 3); L(-6, 4, -16, 5, 14, 3.5); L(8, 4, -15, 4, 14, 2.6); L(0, -10, 8, 16, 4, .3, 0xffe9cc);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .02).texture; pm.dispose();
  }
  const key = new THREE.DirectionalLight(0xfff1de, 2.4); key.position.set(-4, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 2.2); rim.position.set(4, 4, -6); scene.add(rim);
  const fill = new THREE.HemisphereLight(0xfff6ea, 0x4a3524, .5); scene.add(fill);
  const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // soft contact shadow under the vessel
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false,
    map: canvasTex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(0,0,0,.55)"); r.addColorStop(.45, "rgba(0,0,0,.22)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); }) }));
  shadow.position.y = .002; scene.add(shadow);

  const U = { uTime: { value: 0 } };
  const stream = (r, color, phys = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .8, 1, 18, 24, true).translate(0, -.5, 0), new THREE.MeshPhysicalMaterial({ color, roughness: .12, clearcoat: 1, ...phys }));
    m.material.onBeforeCompile = (s) => { s.uniforms.uTime = U.uTime;
      s.vertexShader = "uniform float uTime;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        float w = 1.0 + .16 * sin(position.y * 40.0 + uTime * 14.0) + .08 * sin(position.y * 13.0 - uTime * 9.0);
        transformed.xz *= w; transformed.x += sin(position.y * 6.0 + uTime * 3.0) * .012;`); };
    m.visible = false; m.frustumCulled = false; return m;
  };
  // show a stream between two heights
  const span = (m, x, yTop, yBot, z = 0) => { m.visible = yTop - yBot > .01; m.position.set(x, yTop, z); m.scale.set(1, Math.max(yTop - yBot, .001), 1); };

  /* ================= cappuccino ================= */
  const cap = new THREE.Group(); scene.add(cap);
  const CH = 1.0, rOut = (y) => .5 + .42 * Math.pow(clamp(y / CH, 0, 1), .55), rIn = (y) => rOut(y) - .055, FLOOR = .1;
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xf2e9da, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, sheen: .3, side: THREE.DoubleSide });
  {
    const pts = [[.001, FLOOR]];
    for (let i = 0; i <= 14; i++) { const y = FLOOR + (CH - FLOOR) * i / 14; pts.push([rIn(y), y]); }
    pts.push([rOut(CH) - .02, CH + .025], [rOut(CH) + .005, CH + .01]);
    for (let i = 14; i >= 0; i--) { const y = .04 + (CH - .06) * i / 14; pts.push([rOut(y), y]); }
    pts.push([rOut(0) - .08, 0], [.001, .01]);
    cap.add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96), ceramic));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 16, 48, Math.PI * 1.15), ceramic);
    handle.rotation.z = -Math.PI * .57; handle.position.set(rOut(.55) + .1, .55, 0);
    const hg = new THREE.Group(); hg.add(handle); hg.rotation.y = -.6; cap.add(hg);
    const saucer = [[.001, -.04], [.6, -.04], [.75, -.01], [1.3, .04], [1.45, .09], [1.47, .07], [1.3, .0], [.7, -.07], [.001, -.07]];
    cap.add(new THREE.Mesh(new THREE.LatheGeometry(saucer.map(([x, y]) => new THREE.Vector2(x, y)), 96), ceramic));
  }
  const cremaU = { uCrema: { value: 0 }, uMilk: { value: 0 }, uHeart: { value: 0 }, uTime: U.uTime };
  const crema = new THREE.Mesh(new THREE.CircleGeometry(1, 80).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: .6 }));
  crema.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, cremaU);
    s.vertexShader = "varying vec2 vC;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vC = vec2(position.x, position.z);");
    s.fragmentShader = "varying vec2 vC; uniform float uCrema, uMilk, uHeart, uTime;\n" + NOISE + "\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float r = length(vC), tig = fb3(vec3(vC * 7.0, uTime * .05));
      vec3 esp = vec3(.1, .045, .015), cr = mix(vec3(.42, .2, .07), vec3(.66, .38, .15), tig);
      vec3 col = mix(esp, cr, uCrema * (.75 + .25 * smoothstep(1.0, .6, r)));
      col = mix(col, vec3(.66, .42, .22), uMilk * .35);                                   // milk softens the crema
      // the white foam: first a round spot in the middle, then pulled through into a heart
      vec2 q = vec2(vC.x, vC.y + .08) / max(.56 * uHeart, .001);
      float a = q.x * q.x + q.y * q.y - 1.0, F = a * a * a - q.x * q.x * q.y * q.y * q.y;  // heart, point towards the guest
      float circ = smoothstep(.05, -.02, length(vC + vec2(0.0, -.05)) - .52 * uMilk);
      float heart = smoothstep(.02, -.04, F) * step(.001, uHeart);
      float foam = mix(circ, heart, smoothstep(.0, .35, uHeart));
      col = mix(col, vec3(.97, .94, .88) * (.94 + .06 * tig), foam * smoothstep(0.0, .1, uMilk));
      col *= .82 + .18 * smoothstep(1.0, .75, r);                                          // shade at the cup wall
      diffuseColor.rgb = col;`);
  };
  cap.add(crema);
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd4d9dc, metalness: .85, roughness: .26, envMapIntensity: 2 });
  const blackGrip = new THREE.MeshPhysicalMaterial({ color: 0x141210, roughness: .45, clearcoat: .5 });
  const porta = new THREE.Group(); cap.add(porta);
  {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(.58, .58, .32, 48), steel); head.position.y = 3.2;
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(.42, .38, .26, 48), steel); basket.position.y = 2.93;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.075, .095, 1.5, 20).rotateZ(Math.PI / 2), blackGrip); grip.position.set(-1.1, 2.95, .25); grip.rotation.y = .35;
    porta.add(head, basket, grip);
    [-.13, .13].forEach((x) => { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, .26, 16), steel); sp.position.set(x, 2.7, 0); porta.add(sp); });
  }
  const SPOUT_Y = 2.57;
  const esp = [-.13, .13].map(() => { const m = stream(.024, 0x4a1f08, { roughness: .1, sheen: .4, sheenColor: new THREE.Color(0xb06a2a) }); cap.add(m); return m; });
  // milk jug, rotating around the tip of its spout
  const jug = new THREE.Group(); cap.add(jug);
  {
    const prof = [[.001, 0], [.4, 0], [.46, .08], [.47, .35], [.43, .7], [.37, .95], [.38, 1.02], [.35, 1.03], [.32, .95], [.38, .7], [.42, .35], [.41, .08], [.001, .06]];
    const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 64), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = a.getY(i), an = Math.atan2(z, x);
      const k = Math.max(0, Math.cos(an - Math.PI)) ** 6 * ss(clamp((y - .6) / .45, 0, 1)); a.setX(i, x - k * .2); a.setY(i, y + k * .05); }
    g.computeVertexNormals();
    const body = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xe4e8ea, metalness: .85, roughness: .28, envMapIntensity: 2.2, side: THREE.DoubleSide }));
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.25, .04, 12, 32, Math.PI), body.material); handle.rotation.z = -Math.PI / 2; handle.position.set(.45, .55, 0);
    const inner = new THREE.Group(); inner.add(body, handle); inner.position.set(.57, -1.06, 0); jug.add(inner);
  }
  const milkC = stream(.05, 0xf6f1e6, { roughness: .25, sheen: .6, sheenColor: new THREE.Color(0xffffff) }); cap.add(milkC);

  /* ================= iced matcha ================= */
  const mat = new THREE.Group(); scene.add(mat);
  const GH = 2.5, GB = .24, gOut = (y) => .72 + .14 * y / GH, gIn = (y) => gOut(y) - .05;
  const glassTint = new THREE.MeshPhysicalMaterial({ color: 0xf2f6fa, roughness: .15, transparent: true, opacity: .08, depthWrite: false, side: THREE.DoubleSide });
  // adds only reflections and leaves alpha alone, so the canvas stays see-through where the glass is clear
  const glassShine = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .05, specularIntensity: 1, envMapIntensity: 1.0, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  {
    const pts = [[.001, GB], [gIn(GB) - .06, GB], [gIn(GB + .06), GB + .06]];
    for (let i = 1; i <= 12; i++) { const y = GB + .06 + (GH - GB - .08) * i / 12; pts.push([gIn(y), y]); }
    pts.push([gOut(GH) - .02, GH + .02], [gOut(GH) + .003, GH]);
    for (let i = 12; i >= 0; i--) { const y = .03 + (GH - .06) * i / 12; pts.push([gOut(y), y]); }
    pts.push([gOut(0) - .03, 0], [.001, 0]);
    const geo = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96);
    const a = new THREE.Mesh(geo, glassTint), b = new THREE.Mesh(geo, glassShine); a.renderOrder = 3; b.renderOrder = 5; mat.add(a, b);
    // the thick glass base catches light
    const base = new THREE.Mesh(new THREE.CylinderGeometry(gOut(.1) - .03, gOut(0) - .03, GB - .02, 64), new THREE.MeshPhysicalMaterial({ color: 0xf4f8fb, roughness: .05, clearcoat: 1, transparent: true, opacity: .3, depthWrite: false }));
    base.position.y = GB / 2; base.renderOrder = 2; mat.add(base);
  }
  // liquid: one tapered tube clipped at the fill level plus a disc on top; the green field lives in its shader
  const liqU = { uLev: { value: GB }, uG: { value: 0 }, uD: { value: 0 }, uTime: U.uTime };
  const clip = new THREE.Plane(V(0, -1, 0), GB);
  const liqMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, clearcoat: .5, sheen: .4, sheenColor: new THREE.Color(0xffffff), clippingPlanes: [clip] });
  liqMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, liqU);
    s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = "varying vec3 vW; uniform float uLev, uG, uD, uTime;\n" + NOISE + "\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float yn = clamp((vW.y - ${GB.toFixed(2)}) / max(uLev - ${GB.toFixed(2)}, .01), 0.0, 1.0);
      float ang = atan(vW.z, vW.x) + uTime * .06 + yn * 1.8 + uD * 1.2;                 // the clouds curl around the glass as they sink
      vec3 q = vec3(cos(ang) * 1.3, vW.y * 1.25 + uD * 1.6 - uTime * .025, sin(ang) * 1.3);
      float w = fb3(q * 2.1 + fb3(q * 2.6 + vec3(0.0, uTime * .05, 0.0)) * 1.6);
      float layer = smoothstep(.04, -.04, (1.0 - .26 * uG) - yn - (w - .5) * .22) * uG;   // matcha resting on the milk
      float reach = smoothstep(-.25, .12, yn - (1.0 - uD * 1.08) + (w - .5) * .55);        // how far the clouds have come down
      float rid = 1.0 - abs(w * 2.0 - 1.0);                                              // thin filaments along the cloud edges
      float wisp = max(smoothstep(.86, .985, rid) * .95, smoothstep(.42, .8, w) * .5) * reach * uG;
      float g = clamp(max(layer, wisp) + reach * uD * uG * .22, 0.0, 1.0);
      vec3 milk = vec3(.95, .94, .9) * (.94 + .06 * n3(vW * 9.0));
      vec3 deep = vec3(.17, .34, .04), pale = vec3(.7, .8, .48);
      vec3 col = mix(milk, pale * (.96 + .08 * w), smoothstep(.0, .4, g));               // soft pale clouds ...
      col = mix(col, deep * (.85 + .3 * w), smoothstep(.45, 1.0, g));                     // ... deep green where it is dense
      col *= .9 + .1 * smoothstep(.0, .3, yn);
      diffuseColor.rgb = col;`);
  };
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(gIn(GH) - .015, gIn(GB) - .015, GH - GB, 72, 1, true).translate(0, (GH + GB) / 2, 0), liqMat);
  const top = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), liqMat);
  liquid.renderOrder = top.renderOrder = 1; mat.add(liquid, top);
  // ice
  const iceGeo = (() => {
    const g = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), a = g.attributes.position, v = V(), c = V(), r = .16;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i); c.set(clamp(v.x, -.5 + r, .5 - r), clamp(v.y, -.5 + r, .5 - r), clamp(v.z, -.5 + r, .5 - r));
      v.sub(c).normalize().multiplyScalar(r).add(c); v.multiplyScalar(1 + .03 * Math.sin(v.x * 9 + v.y * 5) * Math.cos(v.z * 7)); a.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  })();
  const iceMat = lite
    ? new THREE.MeshPhysicalMaterial({ color: 0xeef6ff, roughness: .08, transparent: true, opacity: .55, clearcoat: 1, envMapIntensity: 1.5 })
    : new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: .08, ior: 1.31, thickness: .6, attenuationColor: new THREE.Color(0xeef7ff), attenuationDistance: 1.5, envMapIntensity: 1.3 });
  const ice = [[-.2, .52, .1], [.24, .5, -.15], [.05, .98, .2], [-.16, 1.02, -.22], [.18, 1.48, 0], [-.1, 1.93, .05], [.22, 2.05, -.2]].map(([x, y, z], i) => {
    const m = new THREE.Mesh(iceGeo, iceMat); m.scale.setScalar(rnd(.46, .52)); m.renderOrder = 4; mat.add(m);
    return { m, home: V(x, y, z), rot: new THREE.Euler(rnd(-.35, .35), rnd(0, 3), rnd(-.35, .35)), spin: V(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)), t0: .05 + i * .03 };
  });
  const milkM = stream(.055, 0xf6f2ea, { roughness: .25, sheen: .6, sheenColor: new THREE.Color(0xffffff) }); mat.add(milkM);
  const greenM = stream(.065, 0x5b8a1c, { roughness: .2, sheen: .3, sheenColor: new THREE.Color(0xc8e08a) }); mat.add(greenM);

  /* ================= state ================= */
  let mode = "cappuccino", p = 0, target = 0, time = 0;
  const seg = (a, b) => ss(clamp((p - a) / (b - a), 0, 1));
  function build() {
    const isCap = mode === "cappuccino";
    cap.visible = isCap; mat.visible = !isCap;
    if (isCap) {
      const lev = FLOOR + .47 * seg(.1, .42) + .4 * seg(.62, .86);
      crema.visible = lev > FLOOR + .01; crema.position.y = lev; crema.scale.setScalar(rIn(lev) - .004);
      cremaU.uCrema.value = seg(.16, .4); cremaU.uMilk.value = seg(.62, .74); cremaU.uHeart.value = seg(.7, .88);
      const grow = seg(.08, .13), stop = seg(.4, .46);
      esp.forEach((m, i) => span(m, i ? .13 : -.13, lerp(SPOUT_Y, lev, stop), lerp(SPOUT_Y, lev, grow)));
      porta.position.y = 3.5 * seg(.46, .6);
      const inn = seg(.5, .62), out = seg(.88, .96);
      jug.visible = inn > 0 && out < 1;
      jug.position.set(lerp(2.6, .1, inn) + 2.6 * out, lerp(2.2, lev + .55, inn) + .9 * out, 0);
      jug.rotation.z = .95 * seg(.55, .65) * (1 - seg(.86, .92));
      { const y = jug.position.y - .02; span(milkC, jug.position.x, lerp(y, lev, seg(.85, .88)), lerp(y, lev, seg(.62, .66))); }
      shadow.scale.setScalar(3.2);
    } else {
      ice.forEach((c) => {
        const t = clamp((p - c.t0) / .07, 0, 1), fall = t * t, land = t >= 1 ? Math.sin(clamp((p - c.t0 - .07) / .03, 0, 1) * Math.PI) * .06 : 0;
        c.m.visible = t > 0;
        c.m.position.set(c.home.x, lerp(c.home.y + 4.2, c.home.y, fall) + land, c.home.z);
        const k = 1 - t; c.m.rotation.set(c.rot.x + c.spin.x * k, c.rot.y + c.spin.y * k, c.rot.z + c.spin.z * k);
      });
      const lev = GB + 1.83 * seg(.3, .5) + .07 * seg(.5, .64);
      liqU.uLev.value = lev; clip.constant = lev;
      liquid.visible = top.visible = lev > GB + .01; top.position.y = lev; top.scale.setScalar(gIn(lev) - .016);
      liqU.uG.value = seg(.5, .64); liqU.uD.value = seg(.6, .97);
      { const g = seg(.3, .33), e = seg(.48, .51); span(milkM, .12, lerp(4.8, lev, e), lerp(4.8, lev, g), .05); }
      { const g = seg(.5, .53), e = seg(.62, .65); span(greenM, -.1, lerp(4.8, lev, e), lerp(4.8, lev, g), -.05); }
      shadow.scale.setScalar(2.6);
    }
  }

  let W = 0, H = 0;
  function aim() {
    const isCap = mode === "cappuccino", aspect = W / Math.max(H, 1);
    // what must fit into the frame (height, width) and where the camera looks, moving in as the drink is made
    const k = isCap ? seg(.45, .9) : seg(.62, 1);
    const fitH = isCap ? lerp(4.1, 2.5, k) : lerp(5.2, 2.9, k), fitW = isCap ? lerp(3.4, 3.0, k) : lerp(2.4, 2.2, k);
    const ty = isCap ? lerp(1.55, .55, k) : lerp(1.9, 1.35, k), el = isCap ? lerp(.2, .58, k) : lerp(.1, .05, k);
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), R = Math.max(fitH / 2 / t, fitW / 2 / (t * aspect)) + 1.5;
    const az = (isCap ? -.15 : .1) + (still ? 0 : Math.sin(time * .15) * .03);
    camera.position.set(R * Math.cos(el) * Math.sin(az), ty + R * Math.sin(el), R * Math.cos(el) * Math.cos(az));
    camera.lookAt(0, ty, 0); camera.aspect = aspect; camera.updateProjectionMatrix();
  }
  function draw() { build(); aim(); renderer.render(scene, camera); }
  function resize() { W = cv.clientWidth; H = cv.clientHeight; if (W && H) renderer.setSize(W, H, false); }

  let raf = 0, last = 0, visible = false;
  const loop = (now) => {
    raf = 0;
    const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
    if (!still) time += dt;
    U.uTime.value = time;
    p = still || Math.abs(target - p) < .0004 ? target : p + (target - p) * (1 - Math.exp(-dt * 7));
    draw();
    if (visible && !still) raf = requestAnimationFrame(loop); else last = 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; kick(); }).observe(cv);
  new ResizeObserver(() => { resize(); kick(); }).observe(cv);
  resize();

  return {
    setMode(m) { mode = m; p = target; kick(); },
    setProgress(v) { target = v; kick(); },
  };
}
