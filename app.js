/* PULSE: intro beat, split headline, pointer parallax, scroll-lit statement, pinned process track, tilt cards, mailto form. */
{
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// split the hero headline into words that slide up one after another
document.querySelectorAll(".split").forEach((el) => {
  let i = 0;
  el.innerHTML = el.innerHTML.split(/(<em>.*?<\/em>|\s+)/).filter((t) => t.trim()).map((t) => `<span class="w"><span style="--i:${i++}">${t}</span></span>`).join(" ");
});

// intro: open once fonts are in, never wait longer than 1.6 s
const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
Promise.race([fonts, new Promise((r) => setTimeout(r, 1600))]).then(() => setTimeout(() => root.classList.add("ready"), reduced ? 0 : 700));

// nav hides on the way down, returns on the way up; marks the section in view
const nav = document.querySelector(".nav");
let lastY = scrollY;
addEventListener("scroll", () => { const y = scrollY; nav.classList.toggle("hide", y > 300 && y > lastY); lastY = y; }, { passive: true });
const links = [...nav.querySelectorAll("ul a")];
const secIO = new IntersectionObserver((en) => en.forEach((e) => {
  if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
}), { rootMargin: "-45% 0px -50% 0px" });
links.forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (s) secIO.observe(s); });

// reveal on scroll
const rvIO = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rvIO.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".rv").forEach((el) => rvIO.observe(el));

// hero stage follows the pointer, each layer by its own depth
const stage = document.getElementById("stage");
stage.querySelectorAll("[data-depth]").forEach((el) => el.style.setProperty("--d", el.dataset.depth));
if (!reduced && matchMedia("(hover:hover)").matches) {
  addEventListener("pointermove", (e) => {
    stage.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3));
    stage.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3));
  }, { passive: true });
  // cards lean toward the pointer
  document.querySelectorAll("[data-tilt]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 8 + "deg");
      el.style.setProperty("--rx", ((e.clientY - r.top) / r.height - 0.5) * -8 + "deg");
    });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
  });
}

// marquee: a second copy makes the loop seamless
const mq = document.querySelector(".mq-in");
mq.insertAdjacentHTML("beforeend", mq.innerHTML);

// statement lights up word by word
const lit = document.getElementById("lit");
lit.innerHTML = lit.textContent.split(" ").map((w) => `<span class="w${/Anfrage|beides|Handschrift/.test(w) ? " hi" : ""}">${w}</span>`).join(" ");
const words = [...lit.children];

// process: vertical scroll moves the track sideways
const proc = document.getElementById("ablauf"), track = document.getElementById("track"), pline = document.getElementById("pline");
const steps = [...track.children];

let raf = 0;
const onScroll = () => {
  raf = 0;
  const vh = innerHeight;
  const r = lit.getBoundingClientRect();
  const t = reduced ? 1 : clamp((vh * 0.85 - r.top) / (vh * 0.5 + r.height * 0.5), 0, 1);
  const n = Math.round(t * words.length);
  words.forEach((w, i) => w.classList.toggle("on", i < n));

  if (innerWidth > 760) {
    const pr = proc.getBoundingClientRect();
    const p = clamp(-pr.top / (pr.height - vh), 0, 1);
    const max = track.scrollWidth - innerWidth;
    track.style.setProperty("--x", (-p * Math.max(max, 0)).toFixed(1) + "px");
    pline.style.setProperty("--p", p.toFixed(4));
    const on = Math.min(steps.length - 1, Math.floor(p * steps.length));
    steps.forEach((s, i) => s.classList.toggle("on", i === on));
  }
};
addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
addEventListener("resize", onScroll);
onScroll();

// project slideshow: tabs pick a screen, it advances on its own while visible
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
new IntersectionObserver((en) => { seen = en[0].isIntersecting; show(cur); }, { threshold: 0.3 }).observe(document.getElementById("slides"));

// contact: opens the mail app with a prepared message
const form = document.getElementById("form"), note = document.getElementById("note");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const v = (id) => document.getElementById(id).value.trim();
  if (!v("f-name") || !v("f-msg")) { note.className = "note err"; note.textContent = "Bitte Name und Nachricht ausfüllen."; return; }
  const what = form.querySelector("input[name=what]:checked").value;
  const body = `Name: ${v("f-name")}\nUnternehmen: ${v("f-firm") || "-"}\nInteresse: ${what}\n\n${v("f-msg")}`;
  location.href = `mailto:contact.pulse26@gmail.com?subject=${encodeURIComponent("Projektanfrage: " + what)}&body=${encodeURIComponent(body)}`;
  note.className = "note"; note.textContent = "Dein Mailprogramm öffnet sich. Einfach noch senden.";
});
}
