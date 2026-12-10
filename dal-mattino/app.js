import { site, flavors as allFlavors, takeaway, drinks, drinkMenu, dolci as allDolci, visible } from "./data.js";
import { render } from "./surface.js";

const $ = (id) => document.getElementById(id);
const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const pad = (n) => String(n).padStart(2, "0");
const clamp = (v, a, b) => Math.min(Math.max(v, a), b), ss = (t) => t * t * (3 - 2 * t);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const big = matchMedia("(min-width: 1024px) and (pointer: fine)").matches && !reduced;
const dpr = Math.min(devicePixelRatio || 1, 1.6);
const flavors = visible(allFlavors), dolci = visible(allDolci);
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// photo from data.js if there is one, otherwise a preview rendering
const media = (item, w, hgt, opt) => item.image ? Promise.resolve(item.image) : render(item.look, Math.round(w * dpr), Math.round(hgt * dpr), opt);
// renders run one after another, so the page stays responsive
let queue = Promise.resolve();
const later = (job) => (queue = queue.then(() => new Promise((ok) => setTimeout(() => job().then(ok, ok), 30))));
const near = (el, fn) => new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: "800px" }).observe(el);

if (site.preview) $("draft").hidden = false;
const top = document.querySelector(".top");
addEventListener("scroll", () => top.classList.toggle("solid", scrollY > 40), { passive: true });
$("route-hero").href = site.route;

/* ---------- 1 · hero ---------- */
{
  const hero = document.querySelector(".hero"), cv = $("hero-cv"), g = cv.getContext("2d"), copy = $("hero-copy");
  let pic = null, p = 0, W = 0, H = 0;
  if (big) hero.classList.add("sweep");
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const cover = (img) => { const s = Math.max(W / img.width, H / img.height), w = img.width * s, hh = img.height * s; g.drawImage(img, (W - w) / 2, (H - hh) / 2, w, hh); };
  function draw() {
    if (!pic) return;
    g.clearRect(0, 0, W, H); cover(pic);
    if (!big || p <= 0) return;
    // the spatula: a long steel blade, tilted, moving from right to left; behind it the view opens
    const e = ss(clamp(p, 0, 1)), slant = Math.tan(.2) * H, bw = Math.max(54, W * .045);
    const X = W + bw + slant - e * (W + 2 * bw + 2 * slant);
    const xt = X + slant / 2, xb = X - slant / 2, len = Math.hypot(xb - xt, H), nx = -H / len, ny = (xb - xt) / len; // left normal
    const strip = (o0, o1) => { g.beginPath(); g.moveTo(xt + nx * o0, ny * o0); g.lineTo(xb + nx * o0, H + ny * o0); g.lineTo(xb + nx * o1, H + ny * o1); g.lineTo(xt + nx * o1, ny * o1); g.closePath(); };
    const across = (o0, o1, stops) => { const gr = g.createLinearGradient(X + nx * o0, H / 2 + ny * o0, X + nx * o1, H / 2 + ny * o1); stops.forEach(([t, c]) => gr.addColorStop(t, c)); return gr; };
    g.save(); g.globalCompositeOperation = "destination-out"; strip(0, -W * 2); g.fill(); g.restore();          // open the view behind
    strip(bw * .3, bw * 2.2); g.fillStyle = across(bw * .3, bw * 2.2, [[0, "rgba(50,35,15,.32)"], [.35, "rgba(255,250,235,.22)"], [1, "rgba(255,250,235,0)"]]); g.fill(); // gelato pushed ahead of the blade
    g.save(); g.shadowColor = "rgba(35,22,10,.5)"; g.shadowBlur = 34; g.shadowOffsetX = -22; g.shadowOffsetY = 10;
    strip(-bw * .5, bw * .5); g.fillStyle = "#777"; g.fill(); g.restore();
    const s = .35 + .3 * Math.sin(p * 5);                                                                       // the reflection travels along the steel
    strip(-bw * .5, bw * .5);
    g.fillStyle = across(bw * .5, -bw * .5, [[0, "#5c6266"], [.08, "#c9cfd2"], [clamp(s - .12, .1, .9), "#8d9498"], [clamp(s, .1, .9), "#f4f7f8"], [clamp(s + .14, .1, .95), "#9aa1a5"], [.93, "#b8bec1"], [1, "#4b5054"]]);
    g.fill();
    g.save(); g.clip(); g.globalAlpha = .12; g.strokeStyle = "#fff"; g.lineWidth = .6;                           // brushed steel
    for (let i = -bw / 2; i < bw / 2; i += 3.2) { g.beginPath(); g.moveTo(xt + nx * i, ny * i); g.lineTo(xb + nx * i, H + ny * i); g.stroke(); }
    g.restore();
  }
  const progress = () => { const r = hero.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight), 0, 1); };
  let raf = 0;
  const tick = () => { raf = 0; p = progress(); copy.style.opacity = big ? clamp(1 - p * 2.6, 0, 1) : 1; copy.style.visibility = p > .5 ? "hidden" : ""; draw(); };
  if (big) addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  addEventListener("resize", () => { size(); tick(); });
  size();
  const src = site.hero.image ? Promise.resolve(site.hero.image)
    : render(allFlavors[0].look, Math.round(Math.min(W, 1800) * dpr), Math.round(Math.min(H, 1100) * dpr), { seed: 4, scale: 2.6 });
  src.then((u) => u && loadImg(u)).then((img) => { if (!img) return; pic = img; tick(); $("hero-note").hidden = !!site.hero.image; });
  cv.setAttribute("role", "img"); cv.setAttribute("aria-label", site.hero.alt);
}

/* ---------- 2 · the gelato counter ---------- */
const urls = [];
{
  const list = $("tubs"), n = flavors.length;
  $("g-note").hidden = !site.preview;
  flavors.forEach((f, i) => {
    const img = h("img", { alt: "", loading: "lazy", decoding: "async" });
    const b = h("button", { className: "tub", type: "button" }, h("figure", {}, img), h("span", { className: "label" }, h("span", { className: "num" }, pad(i + 1)), h("span", { className: "name" }, f.name)));
    b.style.setProperty("--t", f.tone);
    b.setAttribute("aria-label", `${f.name}, Details ansehen`);
    b.onclick = () => openDetail(i, b);
    list.append(h("li", {}, b));
    urls[i] = null; f._img = img;
  });
  near(list, () => flavors.forEach((f, i) => later(() => media(f, 560, 700, { seed: i + 1 }).then((u) => { urls[i] = u; if (u) f._img.src = u; }))));
  // the counter: which tub is at the left edge
  const step = () => list.children[1] ? list.children[1].offsetLeft - list.children[0].offsetLeft : 1;
  const update = () => {
    const i = clamp(Math.round(list.scrollLeft / step()), 0, n - 1);
    $("tub-count").textContent = `${pad(i + 1)} / ${pad(n)}`;
    $("tub-prev").disabled = list.scrollLeft < 4; $("tub-next").disabled = list.scrollLeft > list.scrollWidth - list.clientWidth - 4;
  };
  list.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  $("tub-prev").onclick = () => list.scrollBy({ left: -step(), behavior: reduced ? "auto" : "smooth" });
  $("tub-next").onclick = () => list.scrollBy({ left: step(), behavior: reduced ? "auto" : "smooth" });
  addEventListener("resize", update); update();

  // takeaway
  takeaway.sizes.forEach((ml, i) => {
    const price = takeaway.prices?.[i];
    const box = h("span", { className: "box" }); box.style.setProperty("--h", `${60 + ml * .09}px`);
    $("boxes").append(h("li", {}, box, h("b", {}, `${ml} ml`), h("small", {}, price ? `CHF ${price}` : "")));
  });
  if (takeaway.orderUrl) $("ta-note").replaceWith(h("a", { className: "btn", href: takeaway.orderUrl, target: "_blank", rel: "noopener" }, "Bestellen"));
  else $("ta-note").textContent = site.preview ? "Preise und Bestelllink folgen, sobald aktuelle Angaben vorliegen." : "Die aktuellen Preise erfahrt ihr an der Theke.";
}

/* ---------- gelato detail: one tub after the other, like moving along the counter ---------- */
let cur = 0, opener = null;
const dlg = $("detail");
function showFlavor(i, dir = 0) {
  const n = flavors.length; cur = (i + n) % n; const f = flavors[cur];
  dlg.style.setProperty("--tone", f.tone); dlg.style.setProperty("--dink", f.ink);
  $("d-count").textContent = `${pad(cur + 1)} / ${pad(n)}`; $("d-name").textContent = f.name; $("d-line").textContent = f.line;
  $("d-tags").textContent = f.confirmed ? f.tags.join(" · ") : "";        // dietary notes only from confirmed data
  $("d-note").hidden = !(site.preview && !f.confirmed);
  const box = $("d-media"), old = [...box.children];
  const img = h("img", { alt: `${f.name}, Oberfläche in Nahaufnahme` });
  const set = (u) => { if (u) img.src = u; };
  urls[cur] ? set(urls[cur]) : media(f, 560, 700, { seed: cur + 1 }).then((u) => { urls[cur] = u; set(u); f._img.src = u; });
  if (dir && !reduced) img.className = dir > 0 ? "from-right" : "from-left";
  box.append(img);
  if (dir && !reduced) { img.getBoundingClientRect(); img.className = ""; old.forEach((o) => { o.className = dir > 0 ? "to-left" : "to-right"; setTimeout(() => o.remove(), 700); }); }
  else old.forEach((o) => o.remove());
}
function openDetail(i, from) { opener = from; showFlavor(i); dlg.showModal(); $("d-close").focus(); }
$("d-prev").onclick = () => showFlavor(cur - 1, -1);
$("d-next").onclick = () => showFlavor(cur + 1, 1);
$("d-close").onclick = () => dlg.close();
dlg.addEventListener("close", () => opener?.focus());
dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") showFlavor(cur + 1, 1); if (e.key === "ArrowLeft") showFlavor(cur - 1, -1); });
{ let x0 = null; const m = $("d-media");
  m.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  m.addEventListener("pointerup", (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) showFlavor(cur + (e.clientX < x0 ? 1 : -1), e.clientX < x0 ? 1 : -1); x0 = null; });
  m.style.touchAction = "pan-y"; }

/* ---------- 3 · caffè & matcha ---------- */
{
  const sec = $("caffe"), cv = $("c-cv"), word = $("c-word"), bar = $("c-prog"), play = $("c-play"), video = $("c-video"), poster = $("c-poster");
  let mode = "cappuccino", p = big ? 0 : 1, scene = null, anim = 0;
  if (big) sec.classList.add("scrub");
  const useVideo = () => !!drinks[mode].video;
  function apply() {
    bar.style.transform = `scaleX(${p})`;
    const done = p > .9; word.textContent = drinks[mode].label; word.classList.toggle("on", done);
    if (useVideo()) { if (video.duration) video.currentTime = p * video.duration; }
    else scene?.setProgress(p);
  }
  function setMode(m) {
    if (m === mode) return; mode = m;
    sec.dataset.mode = m;
    sec.querySelectorAll("[data-drink]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.drink === m));
    const d = drinks[m];
    video.hidden = !d.video; cv.hidden = !!d.video; poster.hidden = !d.poster || !!d.video;
    if (d.video) { video.src = d.video; video.poster = d.poster ?? ""; video.preload = "auto"; }
    if (d.poster) poster.src = d.poster;
    if (!big) { cancelAnimationFrame(anim); p = 1; play.textContent = "Zubereitung ansehen"; }
    cv.classList.add("swap");
    setTimeout(() => { scene?.setMode(m); apply(); cv.classList.remove("swap"); }, reduced ? 0 : 320);
  }
  sec.querySelectorAll("[data-drink]").forEach((b) => (b.onclick = () => setMode(b.dataset.drink)));
  if (big) {
    const prog = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight), 0, 1); };
    addEventListener("scroll", () => { const q = prog(); if (q !== p) { p = q; apply(); } }, { passive: true });
  } else {
    play.onclick = () => {
      cancelAnimationFrame(anim);
      if (useVideo()) { video.currentTime = 0; video.play(); return; }
      const t0 = performance.now(), dur = 8000;
      const step = (t) => { p = Math.min((t - t0) / dur, 1); apply(); if (p < 1) anim = requestAnimationFrame(step); else play.textContent = "Nochmals abspielen"; };
      play.textContent = "Läuft …"; anim = requestAnimationFrame(step);
    };
    video.addEventListener("ended", () => (play.textContent = "Nochmals abspielen"));
  }
  apply();
  // the 3D scene loads when the section comes near; without WebGL the poster or the label stays
  near(sec, () => import("./drinks.js").then(({ createScene }) => {
    scene = createScene(cv, { lite: !big, still: reduced });
    scene.setMode(mode); apply();
  }).catch((e) => { console.warn(e); word.classList.add("on"); }));
  menuFill();
}
function menuFill() {
  drinkMenu.forEach((d) => $("menu").append(h("li", {}, h("span", {}, d.name), h("span", {}, d.price ? `CHF ${d.price}` : ""))));
}

/* ---------- 4 · dolci ---------- */
{
  const box = $("dl-media"), list = $("dl-list"), urlsD = [];
  let sel = -1;
  const show = (i) => {
    if (i === sel) return; sel = i;
    list.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", k === i));
    const d = dolci[i], img = h("img", { alt: d.name });
    img.style.opacity = 0;
    const put = (u) => { if (!u) return; img.src = u; img.decode?.().catch(() => {}).then(() => { img.style.opacity = 1; [...box.children].filter((o) => o !== img).forEach((o) => setTimeout(() => o.remove(), 650)); }); };
    box.append(img);
    urlsD[i] ? put(urlsD[i]) : media(d, 640, 740, { seed: i + 2, scale: d.look.mode ? 4.8 : 3.2 }).then((u) => { urlsD[i] = u; put(u); });
    $("dl-note").hidden = !!d.image;
  };
  dolci.forEach((d, i) => {
    const b = h("button", { type: "button" }, h("span", { className: "n" }, d.name), h("span", { className: "l" }, d.line));
    b.setAttribute("aria-pressed", "false"); b.onclick = () => show(i);
    list.append(h("li", {}, b));
  });
  near(box, () => show(0));
}

/* ---------- 5 · visit ---------- */
{
  $("addr").innerHTML = "";
  $("addr").append(site.name, h("br"), site.address.street, h("br"), site.address.city);
  $("route").href = site.route; $("insta").href = site.instagram;
  if (site.hours) $("hours").append(h("dl", { className: "hours" }, ...site.hours.flatMap(([d, t]) => [h("dt", {}, d), h("dd", { style: "margin:0" }, t)])));
  else $("hours").append(h("p", { className: "hint" }, "Aktuelle Öffnungszeiten findet ihr über den Standort in Google Maps."));
  if (site.storefront) { const f = $("front"); f.append(h("img", { src: site.storefront.src, alt: site.storefront.alt, loading: "lazy" })); f.hidden = false; }
}
