/* Home: a phone turns while you scroll. Chapter 1 shows a website on its screen, chapter 2 a reel;
   a wave pushes the second colour across, a huge word slides behind, info cards come in,
   and at the end both phones stand side by side. Everything is a function of the scroll position p. */
import * as THREE from "./vendor/three.module.min.js";

const sec = document.getElementById("show");
if (sec) try { run(); } catch (e) { sec.classList.add("no3d"); console.warn(e); }

function run() {
  const cv = document.getElementById("phone-c"), stick = sec.querySelector(".sh-sticky");
  const cards = [...sec.querySelectorAll(".sh-card")], end = sec.querySelector(".sh-end"), hint = sec.querySelector(".sh-hint");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b), ss = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
  cam.position.set(0, 0, 6.8);

  // a small studio for reflections on frame and glass: soft boxes in a dark room
  const pm = new THREE.PMREMGenerator(R), room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x2a3050, side: THREE.BackSide })));
  const box = (c, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  box(0xffffff, 0, 5, 2, 7, 2.5); box(0xffc9b0, -5, .5, 1.5, 2.5, 6); box(0xb9d6ff, 5, 1, -1, 2.5, 6); box(0xffffff, 1, -1, 5.5, 3, 1.2);
  scene.environment = pm.fromScene(room, .03).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(2, 3, 5); scene.add(key);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x302838, .6));

  // ---------- textures ----------
  const TL = new THREE.TextureLoader(), srgb = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const web = srgb(TL.load("img/work/kdl-m.jpg"));
  const poster = srgb(TL.load("img/reels/reel-1.webp"));
  const vid = Object.assign(document.createElement("video"), { src: "img/reels/reel-1.mp4", muted: true, loop: true, playsInline: true, preload: "none" });
  vid.setAttribute("playsinline", "");
  const reel = srgb(new THREE.VideoTexture(vid));
  reel.repeat.x = .61; reel.offset.x = .28; // the recording is wider than the screen: keep the bottle in view
  let reelReady = false; vid.addEventListener("playing", () => { reelReady = true; });

  // back of the phone, drawn once: our logo, slogan and the heartbeat line
  const bc = document.createElement("canvas"); bc.width = 512; bc.height = 1056;
  const back = srgb(new THREE.CanvasTexture(bc));
  const logo = new Image(); logo.src = "img/logo.png";
  const drawBack = () => {
    const g = bc.getContext("2d"), W = bc.width, H = bc.height;
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#26305c"); gr.addColorStop(1, "#10142a");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const gl = g.createRadialGradient(W * .7, H * .78, 10, W * .7, H * .78, W * .9); gl.addColorStop(0, "rgba(245,182,158,.45)"); gl.addColorStop(1, "rgba(245,182,158,0)");
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    if (logo.complete && logo.naturalWidth) { g.save(); g.beginPath(); g.arc(W / 2, H * .46, 92, 0, 7); g.clip(); g.drawImage(logo, W / 2 - 92, H * .46 - 92, 184, 184); g.restore(); }
    g.fillStyle = "#f2efe9"; g.textAlign = "center";
    g.font = "800 74px Archivo, sans-serif"; g.fillText("PULSE", W / 2, H * .62);
    g.font = "600 22px Archivo, sans-serif"; g.fillStyle = "#8db9f0"; g.fillText("WE MAKE BRANDS MOVE.", W / 2, H * .66);
    g.strokeStyle = "#f5b69e"; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath();
    const y = H * .72; g.moveTo(70, y); g.lineTo(200, y); g.lineTo(220, y - 34); g.lineTo(244, y + 40); g.lineTo(264, y - 20); g.lineTo(280, y); g.lineTo(W - 70, y); g.stroke();
    g.font = "500 19px Archivo, sans-serif"; g.fillStyle = "rgba(242,239,233,.6)";
    g.fillText("Webdesign · Social Media", W / 2, H * .9); g.fillText("pulsestudio.ch", W / 2, H * .93);
    back.needsUpdate = true;
  };
  drawBack(); logo.onload = drawBack; (document.fonts ? document.fonts.ready : Promise.resolve()).then(drawBack);

  // ---------- the phone ----------
  const W = 1, H = 2.06, D = .11, RAD = .17;
  const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const flat = (w, h, r, mat) => { const g = new THREE.ShapeGeometry(rr(w, h, r), 14), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return new THREE.Mesh(g, mat); };
  const frameM = new THREE.MeshStandardMaterial({ color: 0x343a5c, metalness: .9, roughness: .26 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x040509, metalness: .2, roughness: .08 });
  const backM = new THREE.MeshStandardMaterial({ map: back, metalness: .25, roughness: .32 });
  const lensM = new THREE.MeshStandardMaterial({ color: 0x07080d, metalness: .6, roughness: .05 });
  const bodyG = new THREE.ExtrudeGeometry(rr(W - .04, H - .04, RAD - .02), { depth: D, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 5, curveSegments: 18 });
  bodyG.translate(0, 0, -D / 2);
  const bumpG = new THREE.ExtrudeGeometry(rr(.44, .44, .11), { depth: .025, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 3, curveSegments: 12 });
  const lensG = new THREE.CylinderGeometry(.075, .075, .03, 40);

  const makePhone = (tex) => {
    const g = new THREE.Group(), z = D / 2 + .021;
    g.add(new THREE.Mesh(bodyG, frameM));
    const glass = flat(W - .03, H - .03, RAD - .01, glassM); glass.position.z = z; g.add(glass);
    const screen = flat(W - .09, H - .09, RAD - .05, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.z = z + .001; g.add(screen);
    const isl = flat(.3, .085, .042, new THREE.MeshBasicMaterial({ color: 0x000000 })); isl.position.set(0, H / 2 - .12, z + .002); g.add(isl);
    const bk = flat(W - .03, H - .03, RAD - .01, backM); bk.rotation.y = Math.PI; bk.position.z = -z; g.add(bk);
    const bump = new THREE.Mesh(bumpG, frameM); bump.rotation.y = Math.PI; bump.position.set(W / 2 - .3, H / 2 - .3, -z - .001); g.add(bump);
    [[-.1, .1], [.1, .1], [-.1, -.1]].forEach(([x, y]) => { const l = new THREE.Mesh(lensG, lensM); l.rotation.x = Math.PI / 2; l.position.set(W / 2 - .3 + x, H / 2 - .3 + y, -z - .05); g.add(l); });
    g.userData.screen = screen.material;
    scene.add(g); return g;
  };
  const main = makePhone(web), twin = makePhone(web);
  twin.visible = false;

  // ---------- size and frame ----------
  let narrow = false;
  const size = () => { const w = stick.clientWidth, h = stick.clientHeight; narrow = w < 760; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  size(); addEventListener("resize", size);
  const seg = (p, a, b) => ss(clamp((p - a) / (b - a), 0, 1));
  let t0 = performance.now();
  const frame = () => {
    const r = sec.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight), 0, 1), t = (performance.now() - t0) / 1000;
    // background, word, cards
    sec.style.setProperty("--w", seg(p, .4, .62).toFixed(4));
    sec.style.setProperty("--k", p.toFixed(4));
    cards[0].classList.toggle("on", p > .1 && p < .44);
    cards[1].classList.toggle("on", p > .62 && p < .84);
    end.classList.toggle("on", p > .9);
    hint.classList.toggle("off", p > .03);
    sec.classList.toggle("warm", p > .55);
    // the turn: one and a half turns in chapter 1 (ends showing the back while the wave passes), half a turn into chapter 2
    const fin = seg(p, .84, .96), ang = seg(p, 0, .45) * 3 * Math.PI + seg(p, .55, .78) * Math.PI;
    const s = narrow ? .78 : 1, side = narrow ? 0 : lerp(-.8, .8, seg(p, .42, .6)), fl = reduced ? 0 : Math.sin(t * 1.4) * .04;
    const sc = narrow ? lerp(s, .6, fin) : s;
    main.scale.setScalar(sc); twin.scale.setScalar(sc);
    main.position.set(lerp(side, narrow ? .46 : 1.05, fin), (narrow ? .42 : 0) + fl, 0);
    main.rotation.set(.1, ang - .4 * (1 - fin), -.2 * (1 - fin) + .05 * fin);
    main.userData.screen.map = ang > 2.5 * Math.PI ? (reelReady ? reel : poster) : web;
    twin.visible = fin > 0;
    twin.position.set(lerp(-4.5, narrow ? -.46 : -1.05, fin), (narrow ? .42 : 0) - fl, 0);
    twin.rotation.set(.1, lerp(-1.2, 0, fin), -.05 * fin);
    // the reel only plays while it is on screen
    const wantVid = ang > 2.3 * Math.PI;
    if (wantVid && vid.paused) { vid.preload = "auto"; vid.play().catch(() => {}); } else if (!wantVid && !vid.paused) vid.pause();
    R.render(scene, cam);
  };
  let on = false, raf = 0;
  const loop = () => { frame(); raf = on ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) loop(); if (!on) vid.pause(); }).observe(sec);
  frame();
}
