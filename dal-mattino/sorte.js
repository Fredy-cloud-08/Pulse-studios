import { site, flavors as allFlavors, visible } from "./data.js";

const F = visible(allFlavors);
const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, "0");
let k = F.findIndex((f) => f.id === new URLSearchParams(location.search).get("s"));
if (k < 0) k = 0; // unknown or missing id: show the first flavour
const f = F[k], prev = F[(k - 1 + F.length) % F.length], next = F[(k + 1) % F.length];
const url = (x) => `sorte.html?s=${x.id}`;

document.querySelectorAll("[data-preview]").forEach((e) => (e.hidden = !site.preview));
document.title = `${f.name} · Gelato · Dal Mattino`;
$('meta[name="theme-color"]').content = f.bg[0];
const root = document.documentElement.style;
root.setProperty("--bg-in", f.bg[0]);
root.setProperty("--bg-out", f.bg[1]);
root.setProperty("--ink", f.ink);

const origin = `${((f.box[0] + f.box[2]) / 2) * 100}% ${((f.box[1] + f.box[3]) / 2) * 100}%`;
for (const [cls, part] of [["far", "hinten"], ["scoops", "kugeln"], ["near", "vorne"]]) {
  const img = $(`.frame .${cls}`);
  img.src = `media/${f.id}-${part}.webp`;
  img.style.transformOrigin = origin;
}
$(".title").textContent = f.name;
$(".desc").textContent = f.text || f.line;
$(".pos").textContent = pad(k + 1);
$(".total").textContent = pad(F.length);
$(".prev").href = url(prev); $(".prev .lbl").textContent = prev.name;
$(".next").href = url(next); $(".next .lbl").textContent = next.name;

addEventListener("keydown", (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === "ArrowLeft") location.href = url(prev);
  if (e.key === "ArrowRight") location.href = url(next);
});
let sx = 0, sy = 0;
addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
addEventListener("touchend", (e) => {
  const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) location.href = url(dx > 0 ? next : prev); // same direction as on the start page
}, { passive: true });
