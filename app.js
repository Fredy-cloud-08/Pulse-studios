/* PULSE: intro, nav, reveal, hero logo of light, scroll-driven phones, project slideshow, mailto form. */
{
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lite = matchMedia("(pointer: coarse), (max-width: 760px)").matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// headline words slide up one after another
document.querySelectorAll(".split").forEach((el) => {
  let i = 0;
  el.innerHTML = el.innerHTML.split(/(<em>.*?<\/em>|\s+)/).filter((t) => t.trim()).map((t) => `<span class="w"><span style="--i:${i++}">${t}</span></span>`).join(" ");
});
const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
Promise.race([fonts, new Promise((r) => setTimeout(r, 1600))]).then(() => setTimeout(() => root.classList.add("ready"), reduced ? 0 : 650));

// nav: hides going down, marks the section in view
const nav = document.querySelector(".nav");
let lastY = scrollY;
addEventListener("scroll", () => { const y = scrollY; nav.classList.toggle("hide", y > 300 && y > lastY); lastY = y; }, { passive: true });
const links = [...nav.querySelectorAll("ul a")];
const secIO = new IntersectionObserver((en) => en.forEach((e) => {
  if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
}), { rootMargin: "-45% 0px -50% 0px" });
links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) secIO.observe(s); });

const rvIO = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rvIO.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".rv").forEach((el) => rvIO.observe(el));

const mq = document.querySelector(".mq");
mq.insertAdjacentHTML("beforeend", mq.innerHTML);

/* ---------- hero: PULSE made of light, beating, parting for the pointer ---------- */
const hc = document.getElementById("hero-c"), hx = hc.getContext("2d");
let pts = [], W = 0, H = 0, DPR = 1, mx = -9999, my = -9999, heroOn = true, hraf = 0, cx = 0, cy = 0;
const BUCKETS = 24, cols = [];
for (let k = 0; k < BUCKETS; k++) {
  const t = k / (BUCKETS - 1), a = [255, 90, 54], m = [255, 176, 143], b = [143, 240, 214];
  const c = t < .5 ? a.map((v, i) => v + (m[i] - v) * t * 2) : m.map((v, i) => v + (b[i] - v) * (t - .5) * 2);
  cols.push(`rgb(${c.map(Math.round).join(",")})`);
}
function heroBuild() {
  const w = hc.clientWidth, h = hc.clientHeight;
  if (w === W && Math.abs(h - H) < 120 && pts.length) return; // iOS resizes while the address bar slides: keep the particles
  W = w; H = h; DPR = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
  hc.width = W * DPR; hc.height = H * DPR; hx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const o = document.createElement("canvas"); o.width = W; o.height = H;
  const g = o.getContext("2d");
  let fs = H * .36;
  g.font = `800 ${fs}px Syne, "Arial Black", sans-serif`;
  fs *= Math.min(1, W * .88 / g.measureText("PULSE").width); // Syne is very wide: fit the word to the screen
  g.font = `800 ${fs}px Syne, "Arial Black", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  cx = W / 2; cy = H * (W < 700 ? .36 : .38);
  g.fillText("PULSE", cx, cy);
  const d = g.getImageData(0, 0, W, H).data, step = W < 700 ? 3 : Math.max(4, Math.round(W / 300));
  const old = pts; pts = [];
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
    if (d[(y * W + x) * 4 + 3] < 128) continue;
    const p = old[pts.length];
    pts.push({ x: p ? p.x : Math.random() * W, y: p ? p.y : Math.random() * H, tx: x, ty: y, vx: 0, vy: 0, b: Math.round(clamp(x / W, 0, 1) * (BUCKETS - 1)), s: step * .55 });
  }
  if (reduced) pts.forEach((p) => { p.x = p.tx; p.y = p.ty; });
}
function heroFrame(now) {
  hraf = 0;
  const beat = (now % 1300) / 1300, R = beat * Math.max(W, H) * .7, fade = 1 - beat;
  hx.clearRect(0, 0, W, H);
  const groups = cols.map(() => []);
  for (const p of pts) {
    if (!reduced) {
      p.vx += (p.tx - p.x) * .05; p.vy += (p.ty - p.y) * .05;
      const dx = p.x - cx, dy = p.y - cy, dd = Math.hypot(dx, dy) || 1, band = Math.abs(dd - R);
      if (band < 50) { const f = (1 - band / 50) * 2.4 * fade; p.vx += dx / dd * f; p.vy += dy / dd * f; }
      const ex = p.x - mx, ey = p.y - my, ed = ex * ex + ey * ey;
      if (ed < 12000) { const e = Math.sqrt(ed) || 1, f = (1 - e / 110) * 9; p.vx += ex / e * f; p.vy += ey / e * f; }
      p.vx *= .8; p.vy *= .8; p.x += p.vx; p.y += p.vy;
    }
    groups[p.b].push(p);
  }
  groups.forEach((gp, k) => { hx.fillStyle = cols[k]; for (const p of gp) hx.fillRect(p.x, p.y, p.s, p.s); });
  // the heartbeat itself: a faint ring that leaves the logo
  if (!reduced) { hx.strokeStyle = `rgba(255,90,54,${.18 * fade})`; hx.lineWidth = 1.5; hx.beginPath(); hx.arc(cx, cy, R, 0, Math.PI * 2); hx.stroke(); }
  if (heroOn && !reduced) hraf = requestAnimationFrame(heroFrame);
}
const heroStart = () => { if (!hraf) hraf = requestAnimationFrame(heroFrame); };
hc.parentElement.addEventListener("pointermove", (e) => { const r = hc.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
hc.parentElement.addEventListener("pointerleave", () => { mx = my = -9999; });
new IntersectionObserver((en) => { heroOn = en[0].isIntersecting; if (heroOn) heroStart(); }).observe(hc);
let rt = 0;
addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { heroBuild(); heroStart(); }, 150); });
fonts.then(() => { heroBuild(); heroStart(); });

/* ---------- sections with data-scroll get --p: 0 entering, 1 centred ---------- */
const scrollers = [...document.querySelectorAll("[data-scroll]")];
let sraf = 0;
const onScroll = () => {
  sraf = 0;
  scrollers.forEach((el) => { const r = el.getBoundingClientRect(); el.style.setProperty("--p", clamp((innerHeight - r.top) / (innerHeight * .9), 0, 1).toFixed(3)); });
};
addEventListener("scroll", () => { if (!sraf) sraf = requestAnimationFrame(onScroll); }, { passive: true });
onScroll();

// reels: Instagram loads only when someone presses play
document.querySelectorAll(".poster").forEach((b) => b.addEventListener("click", () => {
  const f = document.createElement("iframe");
  f.src = `https://www.instagram.com/reel/${b.dataset.reel}/embed`; f.title = b.dataset.title; f.allow = "autoplay; encrypted-media";
  b.replaceWith(f);
}));

/* ---------- project slideshow ---------- */
const slides = [...document.querySelectorAll("#slides img")], tabs = [...document.querySelectorAll("#tabs button")];
let cur = 0, timer = 0, seen = false;
const show = (i) => {
  cur = (i + slides.length) % slides.length;
  slides.forEach((s, j) => s.classList.toggle("on", j === cur));
  tabs.forEach((t, j) => { t.classList.toggle("on", j === cur); t.setAttribute("aria-pressed", j === cur); });
  clearTimeout(timer);
  if (seen && !reduced) timer = setTimeout(() => show(cur + 1), 4500);
};
tabs.forEach((t, i) => t.addEventListener("click", () => show(i)));
new IntersectionObserver((en) => { seen = en[0].isIntersecting; show(cur); }, { threshold: .3 }).observe(document.getElementById("slides"));

/* ---------- contact: opens the mail app with a prepared message ---------- */
const form = document.getElementById("form"), note = document.getElementById("note");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const v = (id) => document.getElementById(id).value.trim();
  if (!v("f-name") || !v("f-msg")) { note.className = "note err"; note.textContent = "Bitte Name und Nachricht ausfüllen."; return; }
  const what = form.querySelector("input[name=what]:checked").value;
  const body = `Name: ${v("f-name")}\nUnternehmen: ${v("f-firm") || "-"}\nInteresse: ${what}\n\n${v("f-msg")}`;
  location.href = `mailto:contact.pulse26@gmail.com?subject=${encodeURIComponent("Projektanfrage: " + what)}&body=${encodeURIComponent(body)}`;
  note.className = "note"; note.textContent = "Dein Mailprogramm öffnet sich. Falls nicht: contact.pulse26@gmail.com";
});
}
