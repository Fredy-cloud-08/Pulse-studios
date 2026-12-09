/* Home "Was wir machen": a laptop opens and turns with a client website scrolling on its screen,
   then a phone flies in and turns while our reel plays. Paint drops float around, a wave pushes the
   second colour across, a huge word slides behind, info cards come in; at the end both stand together.
   The scroll position p drives everything; ps follows it with a little inertia so the motion stays soft. */
import * as THREE from "./vendor/three.module.min.js";

const sec = document.getElementById("show");
if (sec) try { run(); } catch (e) { sec.classList.add("no3d"); console.warn(e); }

function run() {
  const cv = document.getElementById("show-c"), stick = sec.querySelector(".sh-sticky");
  const cards = [...sec.querySelectorAll(".sh-card")], end = sec.querySelector(".sh-end"), hint = sec.querySelector(".sh-hint");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hud = sec.querySelector(".sh-hud"), pct = document.getElementById("sh-pct"), chs = [...sec.querySelectorAll(".sh-ch i")], flash = sec.querySelector(".sh-flash");
  // card titles come in word by word
  sec.querySelectorAll(".sh-card h3").forEach((h) => { h.innerHTML = h.textContent.trim().split(/\s+/).map((w, i) => `<span class="wd" style="--i:${i}">${w}</span>`).join(" "); });
  // the devices lean a little toward the mouse
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  if (matchMedia("(pointer: fine)").matches) addEventListener("pointermove", (e) => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; }, { passive: true });
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b), lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a), 0, 1));

  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 100);
  scene.environment = studio(R);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
  const sweep = new THREE.DirectionalLight(0xfff1e6, 0); scene.add(sweep); // a light that sweeps across at each milestone
  const rim = new THREE.DirectionalLight(0xbcd4ff, 1.4); rim.position.set(-6, 3, -6); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xeef2ff, 0x2a2333, .35));

  // ---------- shapes ----------
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const flatG = (w, h, r) => { const g = new THREE.ShapeGeometry(rr(w, h, r), 24), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
  const flat = (w, h, r, m) => new THREE.Mesh(flatG(w, h, r), m);
  // rounded box: w x h face, d thick, corner radius r, edge rounding b
  const rbox = (w, h, d, r, b, seg = 6) => { const g = new THREE.ExtrudeGeometry(rr(w - 2 * b, h - 2 * b, Math.max(.002, r - b)),
    { depth: Math.max(.0002, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 20 });
    g.translate(0, 0, -(d - 2 * b) / 2); return g; };

  // ---------- textures ----------
  const TL = new THREE.TextureLoader(), srgb = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); return t; };
  const logo = srgb(TL.load("img/logo.png"));
  // the client website as one long page, so it can scroll on the laptop screen
  const pages = ["kdl-1", "kdl-2", "kdl-3", "kdl-4", "kdl-5"], pc = document.createElement("canvas");
  pc.width = 1280; pc.height = 800 * pages.length;
  const site = srgb(new THREE.CanvasTexture(pc));
  site.repeat.y = 1 / pages.length; site.offset.y = 1 - 1 / pages.length;
  { const g = pc.getContext("2d"); g.fillStyle = "#0b0c10"; g.fillRect(0, 0, pc.width, pc.height);
    pages.forEach((n, i) => { const im = new Image(); im.onload = () => { g.drawImage(im, 0, i * 800, 1280, 800); site.needsUpdate = true; }; im.src = `img/work/${n}.jpg`; }); }
  const vid = Object.assign(document.createElement("video"), { src: "img/reels/reel-1.mp4", muted: true, loop: true, playsInline: true, preload: "none" });
  vid.setAttribute("playsinline", "");
  const reel = srgb(new THREE.VideoTexture(vid)), poster = srgb(TL.load("img/reels/reel-1.webp"));
  let reelReady = false; vid.addEventListener("playing", () => { reelReady = true; });

  // ---------- materials ----------
  const M = (o) => new THREE.MeshPhysicalMaterial(o);
  const alu = M({ color: 0xe3e5ea, metalness: 1, roughness: .28 });
  const aluDark = M({ color: 0xcfd2d8, metalness: 1, roughness: .38 });
  const keyM = M({ color: 0x15161a, metalness: .1, roughness: .55, clearcoat: .2 });
  const wellM = M({ color: 0x0d0e11, metalness: .3, roughness: .7 });
  const blackGlass = M({ color: 0x030305, metalness: .1, roughness: .06, clearcoat: 1, clearcoatRoughness: .04 });
  const gloss = M({ color: 0x000000, metalness: 1, roughness: .05, transparent: true, opacity: .1, depthWrite: false });
  const ti = M({ color: 0x6d7c99, metalness: 1, roughness: .26 });
  const backGlass = M({ color: 0x34415d, metalness: .15, roughness: .42, clearcoat: .5, clearcoatRoughness: .3 });
  const lensGlass = M({ color: 0x05060a, metalness: .4, roughness: .02, clearcoat: 1, clearcoatRoughness: 0 });
  const lensTint = M({ color: 0x14224a, metalness: .6, roughness: 0, clearcoat: 1 });
  const logoM = M({ map: logo, metalness: .2, roughness: .25, clearcoat: 1 });
  const screenM = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });

  // ---------- laptop ----------
  const LW = 3.2, LD = 2.2, LT = .085, LH = 2.12, LLT = .05;
  const laptop = new THREE.Group(), base = new THREE.Group(), lid = new THREE.Group();
  laptop.add(base, lid); scene.add(laptop);
  { const b = new THREE.Mesh(rbox(LW, LD, LT, .16, .03), alu); b.rotation.x = -Math.PI / 2; b.position.y = LT / 2; base.add(b);
    const top = LT + .0015, onTop = (m, z) => { m.rotation.x = -Math.PI / 2; m.position.set(0, top, z); base.add(m); return m; };
    onTop(flat(2.86, 1.12, .07, wellM), -.42);
    // keys: five rows of thirteen, a short function row and the space bar
    const kw = .19, gap = .028, kg = rbox(kw, kw, .03, .025, .01, 3), ks = new THREE.InstancedMesh(kg, keyM, 13 * 5 + 14), o = new THREE.Object3D();
    let n = 0; const put = (x, z, sx = 1, sz = 1) => { o.position.set(x, top + .012, z); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.set(sx, sz, 1); o.updateMatrix(); ks.setMatrixAt(n++, o.matrix); };
    for (let c = 0; c < 14; c++) put(-1.31 + c * (2.62 / 13), -.92, .9, .45);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) put(-1.3 + c * (kw + gap) + (r % 2) * .04, -.76 + r * (kw + gap));
    for (let c = 0; c < 4; c++) put(-1.3 + c * (kw + gap), -.76 + 4 * (kw + gap));
    put(0, -.76 + 4 * (kw + gap), 4.6, 1);
    for (let c = 0; c < 4; c++) put(.72 + c * (kw + gap), -.76 + 4 * (kw + gap));
    ks.count = n; base.add(ks);
    onTop(flat(1.3, .8, .07, aluDark), .6);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(.5, .012, .02), aluDark); lip.position.set(0, LT - .012, LD / 2); base.add(lip);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, LW - .7, 24), M({ color: 0x1a1b20, metalness: .6, roughness: .4 }));
    hinge.rotation.z = Math.PI / 2; hinge.position.set(0, LT + .01, -LD / 2 + .04); base.add(hinge); }
  lid.position.set(0, LT + .01, -LD / 2 + .04);
  let lidScreen;
  { const shell = new THREE.Mesh(rbox(LW, LH, LLT, .16, .02), alu); shell.position.y = LH / 2; lid.add(shell);
    const z = LLT / 2 + .0008, sw = LW - .2, sh = sw / 1.6;
    const bz = flat(LW - .05, LH - .05, .14, blackGlass); bz.position.set(0, LH / 2, z); lid.add(bz);
    lidScreen = flat(sw, sh, .03, screenM(site)); lidScreen.position.set(0, .16 + sh / 2, z + .0006); lid.add(lidScreen);
    const gl = flat(sw, sh, .03, gloss); gl.position.copy(lidScreen.position); gl.position.z += .0006; lid.add(gl);
    const camDot = flat(.03, .03, .015, lensGlass); camDot.position.set(0, LH - .045, z + .0005); lid.add(camDot);
    const lg = new THREE.Mesh(new THREE.CircleGeometry(.24, 48), logoM); lg.rotation.y = Math.PI; lg.position.set(0, LH / 2 + .05, -LLT / 2 - .001); lid.add(lg); }

  // ---------- phone ----------
  const PW = 1, PH = 2.06, PD = .11;
  const phone = new THREE.Group(); scene.add(phone);
  let phoneScreen;
  { phone.add(new THREE.Mesh(rbox(PW, PH, PD, .165, .045, 8), ti));
    const z = PD / 2 + .0008;
    const fg = flat(PW - .085, PH - .085, .13, blackGlass); fg.position.z = z; phone.add(fg);
    phoneScreen = flat(PW - .13, PH - .13, .11, screenM(poster)); phoneScreen.position.z = z + .0006; phone.add(phoneScreen);
    const gl = flat(PW - .13, PH - .13, .11, gloss); gl.position.z = z + .0012; phone.add(gl);
    const isl = flat(.3, .09, .045, new THREE.MeshBasicMaterial({ color: 0x000000 })); isl.position.set(0, PH / 2 - .14, z + .0016); phone.add(isl);
    const bk = flat(PW - .085, PH - .085, .13, backGlass); bk.rotation.y = Math.PI; bk.position.z = -z; phone.add(bk);
    const lg = new THREE.Mesh(new THREE.CircleGeometry(.15, 48), logoM); lg.rotation.y = Math.PI; lg.position.set(0, -.05, -z - .0006); phone.add(lg);
    // camera island seen from the back: top left, so +x in phone space
    const cx = PW / 2 - .27, cy = PH / 2 - .27;
    const bump = new THREE.Mesh(rbox(.44, .44, .035, .11, .012, 4), backGlass); bump.position.set(cx, cy, -PD / 2 - .012); phone.add(bump);
    const zc = -PD / 2 - .03;
    [[.095, .095], [.095, -.095], [-.09, 0]].forEach(([x, y]) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(.088, .088, .03, 40), ti); ring.rotation.x = Math.PI / 2; ring.position.set(cx + x, cy + y, zc - .008); phone.add(ring);
      const g1 = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .032, 40), lensGlass); g1.rotation.x = Math.PI / 2; g1.position.set(cx + x, cy + y, zc - .009); phone.add(g1);
      const g2 = new THREE.Mesh(new THREE.CircleGeometry(.032, 32), lensTint); g2.rotation.y = Math.PI; g2.position.set(cx + x, cy + y, zc - .0255); phone.add(g2); });
    const fl = new THREE.Mesh(new THREE.CircleGeometry(.026, 24), M({ color: 0xf3efe2, roughness: .3, emissive: 0x332f22 })); fl.rotation.y = Math.PI; fl.position.set(cx - .09, cy + .13, -PD / 2 - .0305); phone.add(fl);
    const btn = (x, y, h) => { const b = new THREE.Mesh(rbox(.05, h, .045, .02, .012, 3), ti); b.position.set(x, y, 0); phone.add(b); };
    btn(PW / 2 + .004, .3, .3); btn(-PW / 2 - .004, .62, .11); btn(-PW / 2 - .004, .38, .2); btn(-PW / 2 - .004, .12, .2); }
  const fitScreen = (tex, img) => { const sa = (PW - .13) / (PH - .13), ia = img; tex.repeat.x = Math.min(1, sa / ia); tex.offset.x = (1 - tex.repeat.x) * (ia > .6 ? .72 : .5); };

  // ---------- paint drops ----------
  const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * Math.pow(Math.sin(a / 2), 1.5) * .62, Math.cos(a))); }
  const dropG = new THREE.LatheGeometry(pts, 64), ballG = new THREE.SphereGeometry(1, 48, 32);
  const paint = (c) => M({ color: c, roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, sheen: .4, sheenColor: 0xffffff });
  const DROPS = [ // x, y, z, size, colour, teardrop?, chapter (0 laptop, 1 phone)
    [-4.4, 1.6, -1.5, .42, 0xf5b69e, 1, 0], [3.9, -1.7, .5, .3, 0x8db9f0, 1, 0], [4.6, 1.9, -2, .22, 0xe9e8f8, 0, 0], [-3.2, -2.1, 1, .2, 0xf5b69e, 0, 0], [1.2, 2.5, -3, .26, 0x2d5fb0, 1, 0],
    [-3.9, 1.8, -.5, .38, 0x2d5fb0, 1, 1], [3.6, 2, -1.8, .26, 0xe9e8f8, 1, 1], [-4.5, -1.6, -1, .22, 0x8db9f0, 0, 1], [3.2, -2, 1, .3, 0x14151b, 1, 1], [.4, -2.6, -2.5, .18, 0xffffff, 0, 1] ];
  const drops = DROPS.map(([x, y, z, s, c, t, ch], i) => { const m = new THREE.Mesh(t ? dropG : ballG, paint(c)); m.userData = { x, y, z, s, ch, ph: i * 1.7 }; scene.add(m); return m; });

  // ---------- the pulse cut: we dive into the laptop screen, a heartbeat runs across it and turns
  // the website into the reel, then we pull back out of the phone that is now playing it ----------
  const lite = matchMedia("(pointer: coarse), (max-width: 760px)").matches;
  const SW = LW - .2, SH = SW / 1.6, PSW = PW - .13, PSH = PH - .13;
  const CU = { siteTex: { value: site }, reelTex: { value: poster }, siteM: { value: new THREE.Vector4() }, reelM: { value: new THREE.Vector4() }, uT: { value: 0 }, uA: { value: 0 }, uTime: { value: 0 }, uAsp: { value: 1 }, saA: { value: 1.6 }, saB: { value: .5 } };
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: CU, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      uniform sampler2D siteTex, reelTex; uniform vec4 siteM, reelM; uniform float uT, uA, uTime, uAsp, saA, saB; varying vec2 vUv;
      // one heartbeat: P wave, the sharp QRS spike, T wave
      float ecg(float x){ return .07*exp(-pow((x-.28)/.035,2.)) - .14*exp(-pow((x-.45)/.009,2.)) + exp(-pow((x-.5)/.013,2.)) - .3*exp(-pow((x-.545)/.011,2.)) + .16*exp(-pow((x-.72)/.05,2.)); }
      float line(vec2 uv){ float k = uv.x * 1.25 + .375; float b = fract(k); return .5 + ecg(b) * .3 * (abs(floor(k) - 1.) < .5 ? 1. : .45); }
      vec3 tap(sampler2D t, vec4 m, vec2 uv){ return texture2D(t, clamp(uv, 0., 1.) * m.xy + m.zw).rgb; }
      // the screen sits whole in the middle (aspect sa); around it a blurred, darker copy fills the frame, like a feed on a big screen
      vec3 img(sampler2D t, vec4 m, vec2 uv, float sa){
        vec2 k = vec2(min(1., sa / uAsp), min(1., uAsp / sa)), s = (uv - .5) / k + .5;
        if (s.x >= 0. && s.x <= 1. && s.y >= 0. && s.y <= 1.) return tap(t, m, s);
        vec2 c = (uv - .5) * vec2(min(1., uAsp / sa), min(1., sa / uAsp)) * .85 + .5; vec3 b = vec3(0.);
        for (int i = 0; i < 16; i++) { vec2 o = vec2(float(i % 4) - 1.5, float(i / 4) - 1.5) * .035; b += tap(t, m, c + o); }
        return b / 16. * .32;
      }
      void main(){
        float f = mix(-.08, 1.08, uT), dx = vUv.x - f;
        // the frame beats once when the spike passes the middle
        float beat = exp(-pow((f - .5) / .05, 2.));
        vec2 uv = (vUv - .5) * (1. - .06 * beat) + .5;
        // a shock wave rides on the front and bends the picture
        float shock = exp(-dx * dx * 90.);
        uv.x -= .035 * shock * sign(dx);
        uv.y += .012 * shock * sin(vUv.y * 40. + uTime * 8.);
        float ca = .006 * shock + .004 * beat;
        vec3 A = vec3(img(siteTex, siteM, uv + vec2(ca, 0.), saA).r, img(siteTex, siteM, uv, saA).g, img(siteTex, siteM, uv - vec2(ca, 0.), saA).b);
        vec3 B = vec3(img(reelTex, reelM, uv + vec2(ca, 0.), saB).r, img(reelTex, reelM, uv, saB).g, img(reelTex, reelM, uv - vec2(ca, 0.), saB).b);
        float edge = smoothstep(.012, -.012, dx + .03 * sin(vUv.y * 9. + uTime * 3.));
        vec3 c = mix(A, B, edge);
        // the heartbeat line, drawn up to the front, glowing in our colours
        float ly = line(vUv), h = .002, dl = (line(vUv + vec2(h, 0.)) - line(vUv - vec2(h, 0.))) / (2. * h);
        float d = abs(vUv.y - ly) / sqrt(1. + dl * dl / (uAsp * uAsp)) * 900.;
        float drawn = smoothstep(.0, .02, -dx) * smoothstep(-.55, -.2, dx) + exp(-dx * dx * 4000.);
        vec3 glow = mix(vec3(.18, .37, .85), vec3(1., .5, .37), smoothstep(.2, .8, vUv.x));
        c += (vec3(1.) * smoothstep(4., 1., d) + glow * 2. * exp(-d * .09)) * drawn;
        c += glow * shock * .3 + vec3(1.) * beat * .12;
        gl_FragColor = vec4(c, uA);
        #include <colorspace_fragment>
      }` }));
  cut.frustumCulled = false; cut.renderOrder = 999; cut.visible = false; scene.add(cut);
  // the camera pose that fills the viewport with a screen
  const helper = new THREE.PerspectiveCamera(), wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
  const fillPose = (screen, w, h) => {
    screen.updateWorldMatrix(true, false); screen.matrixWorld.decompose(wp, wq, ws);
    const a = W / H, tn = Math.tan(cam.fov * Math.PI / 360), d = Math.max(h * ws.y, w * ws.x / a) / (2 * tn);
    helper.position.copy(wp).add(new THREE.Vector3(0, 0, 1).applyQuaternion(wq).multiplyScalar(d));
    helper.up.set(0, 1, 0).applyQuaternion(wq); helper.lookAt(wp); return helper;
  };
  // texture window (repeat, offset) of each screen; the screen is shown whole in the middle of the viewport
  const crop = (v4, rx, ox, ry, oy) => v4.set(rx, ry, ox, oy);
  const camN = new THREE.Vector3(), camQ = new THREE.Quaternion();

  // a quiet moment of light when a step is done: the ring pings, a flash, a light sweeps over the devices
  let sweepT = -9;
  const ss01 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const milestone = (at) => {
    sweepT = t; hud.classList.remove("ping"); void hud.offsetWidth; hud.classList.add("ping");
    const v = at.clone().project(cam); flash.style.setProperty("--fx", ((v.x + 1) * 50).toFixed(1) + "%");
    flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
  };
  const MILES = [.5, .63, .965]; let passed = 0, lastQ = 0, vel = 0;

  // ---------- frame ----------
  let W = 0, H = 0, narrow = false;
  const size = () => { W = stick.clientWidth; H = stick.clientHeight; narrow = W < 760; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); };
  let ps = 0, last = performance.now(), t = 0;
  const frame = (now) => {
    if (stick.clientWidth !== W || stick.clientHeight !== H) size(); // keeps the picture undistorted when the viewer changes size
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    const r = sec.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight), 0, 1);
    ps += (p - ps) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
    const q = ps, bob = reduced ? 0 : 1;
    vel = lerp(vel, (q - lastQ) / Math.max(dt, .001), .2);
    // fire a burst each time a milestone is crossed going down; reset going up
    const now_ = MILES.filter((m) => q >= m).length;
    if (now_ > passed && !reduced && t > .5) milestone(now_ === 1 ? cam.localToWorld(new THREE.Vector3(0, 0, -5)) : (now_ === 2 ? phone.position : new THREE.Vector3(.6, 0, .5)).clone());
    passed = now_; lastQ = q;
    mx += (tmx - mx) * (1 - Math.exp(-dt * 4)); my += (tmy - my) * (1 - Math.exp(-dt * 4));
    hud.style.setProperty("--k", q.toFixed(4)); pct.textContent = Math.round(q * 100);
    const ci = q < .5 ? 0 : q < .86 ? 1 : 2; chs.forEach((c, i) => c.classList.toggle("on", i === ci));
    sec.style.setProperty("--f", seg(q, .86, .98).toFixed(4));
    sec.style.setProperty("--w", seg(q, .4, .6).toFixed(4)); sec.style.setProperty("--k", q.toFixed(4));
    cards[0].classList.toggle("on", q > .15 && q < .42); cards[1].classList.toggle("on", q > .63 && q < .84);
    end.classList.toggle("on", q > .9); hint.classList.toggle("off", q > .03); sec.classList.toggle("warm", q > .52);

    const fin = seg(q, .84, .97), aspectK = Math.min(1, (W / H) / 1.6);
    cam.position.set(0, .35, narrow ? lerp(15, 14.5, fin) : lerp(13, 12.5, fin) / Math.max(.7, aspectK)); cam.lookAt(0, lerp(narrow ? .6 : .1, narrow ? .3 : -.45, fin), 0);

    // laptop: opens, turns once (its back shows our logo), leaves left, comes back for the finale
    const open = seg(q, 0, .13), spin = seg(q, .14, .36), dive = reduced ? 0 : seg(q, .365, .435), wipe = clamp((q - .445) / .085, 0, 1), pull = reduced ? 1 : seg(q, .53, .62), out = q > .49 ? 1 : 0;
    lid.rotation.x = Math.PI / 2 - lerp(0, 1.95, open);
    site.offset.y = (1 - 1 / pages.length) * (1 - seg(q, .16, .4));
    const ls = narrow ? .62 : 1, side = narrow ? 0 : lerp(0, -1.25, seg(q, .1, .2));
    laptop.scale.setScalar(Math.max(.001, ls * lerp(1, 0, out) + ls * .95 * fin));
    laptop.position.set(lerp(side, narrow ? -.25 : -.55, fin), lerp((narrow ? 1.1 : -.35) + Math.sin(t * 1.1) * .06 * bob - out * 1.2, narrow ? 1.15 : .15, fin), lerp(-out * 3, -.6, fin));
    laptop.rotation.set(lerp(.32 + out * .6, .2, fin), lerp(-.5 + spin * Math.PI * 2 - out * .8, -.28, fin), lerp(.06 * Math.sin(t * .7) * bob, 0, fin));
    laptop.visible = out < .999 || fin > 0;
    laptop.rotation.y += mx * .35; laptop.rotation.x += my * .18;

    // phone: flies in from the right, turns once (cameras and logo on the back), stands in front at the end
    const inn = q > .49 ? 1 : 0, turn = seg(q, .63, .84);
    const pS = (narrow ? 1.15 : 1.35) * lerp(1, .8, fin), pside = narrow ? 0 : 1.35;
    phone.scale.setScalar(Math.max(.001, pS * (fin > 0 ? 1 : inn)));
    phone.position.set(lerp(pside, narrow ? .75 : 1.75, fin), lerp((narrow ? 1.1 : 0) + Math.sin(t * 1.3 + 1) * .07 * bob, narrow ? .45 : -.2, fin), lerp(0, narrow ? 1 : 1.3, fin));
    phone.rotation.set(lerp(.12, .05, fin), lerp(lerp(-.25, -.45, pull) + turn * Math.PI * 2, -.32, fin), lerp(-.12 + .05 * Math.sin(t * .9) * bob, -.04, fin));
    phone.visible = inn > .001;
    phone.rotation.y += mx * .45; phone.rotation.x += my * .2;
    const vidOn = phone.visible || q > .42;
    phoneScreen.material.map = reelReady ? reel : poster;
    fitScreen(reel, 540 / 716); fitScreen(poster, 540 / 1110);
    if (vidOn && vid.paused) { vid.preload = "auto"; vid.play().catch(() => {}); } else if (!vidOn && !vid.paused) vid.pause();

    // drops: drift with the scroll, wobble a little, belong to one chapter each
    const c1 = 1 - seg(q, .36, .43), c2 = seg(q, .56, .64);
    drops.forEach((d) => { const u = d.userData, k = (u.ch ? c2 : c1) * (narrow ? .6 : 1) + fin * .0;
      const st = 1 + Math.min(.7, Math.abs(vel) * 4) * bob; // drops stretch when the page moves fast
      d.visible = k > .01; d.scale.set(u.s * k / Math.sqrt(st), u.s * k * st, u.s * k / Math.sqrt(st));
      d.position.set(u.x * (narrow ? .55 : 1) + mx * (u.z + 3) * .3, u.y + (q - .5) * (u.z + 4) * 1.2 + Math.sin(t * .8 + u.ph) * .12 * bob - my * (u.z + 3) * .2, u.z);
      d.rotation.set(Math.sin(t * .5 + u.ph) * .25 * bob, t * .3 * bob + u.ph, .2 * Math.sin(u.ph)); });

    // the pulse cut: fly into the laptop screen, beat over to the reel, pull back out of the phone
    camN.copy(cam.position); camQ.copy(cam.quaternion);
    if (dive > 0 && q < .49) { const h = fillPose(lidScreen, SW, SH); cam.position.lerpVectors(camN, h.position, dive); cam.quaternion.slerpQuaternions(camQ, h.quaternion, dive); }
    if (q >= .49 && pull < 1) { const h = fillPose(phoneScreen, PSW, PSH); const e = 1 - pull; cam.position.lerpVectors(camN, h.position, e); cam.quaternion.slerpQuaternions(camQ, h.quaternion, e); }
    const ca = reduced ? 0 : Math.min(seg(q, .425, .445), 1 - seg(q, .53, .55));
    cut.visible = ca > 0;
    if (cut.visible) {
      const rt = reelReady ? reel : poster;
      crop(CU.siteM.value, 1, 0, site.repeat.y, site.offset.y); crop(CU.reelM.value, rt.repeat.x, rt.offset.x, 1, 0); CU.saA.value = SW / SH; CU.saB.value = PSW / PSH;
      CU.reelTex.value = rt; CU.uT.value = wipe; CU.uA.value = ca; CU.uTime.value = t; CU.uAsp.value = W / H;
    }
    const sw = clamp((t - sweepT) / 1.1, 0, 1); sweep.intensity = sw > 0 && sw < 1 ? Math.sin(sw * Math.PI) * 4 : 0; sweep.position.set(lerp(-10, 10, sw), 4, 6);
    R.render(scene, cam);
  };
  let on = false, raf = 0;
  const loop = (now) => { frame(now); raf = on ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } if (!on) vid.pause(); }).observe(sec);
  size(); frame(performance.now());
}

// a small photo studio for reflections: a dark room with soft boxes, turned into an environment map
function studio(R) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 26, 40), new THREE.MeshBasicMaterial({ color: 0x2a2e3b, side: THREE.BackSide })));
  const L = (x, y, z, w, h, k, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  L(0, 12, 2, 26, 10, 4.5); L(0, 13, -6, 18, 6, 2.5); L(-15, 2, 4, 4, 14, 2.4, 0xffe1d2); L(15, 3, -2, 4, 14, 2.4, 0xd5e5ff); L(0, 2, 17, 12, 3, 1.4); L(0, -10, 6, 14, 3, .5, 0xf5b69e); L(8, 5, -16, 8, 8, 1.2);
  const pm = new THREE.PMREMGenerator(R), tex = pm.fromScene(s, .02).texture; pm.dispose(); return tex;
}
