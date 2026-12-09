/* PULSE: curtain between pages, cursor, nav, line and image reveals, lit statement, autoplaying reels,
   parallax, reels, project slideshow, mailto form. Every part checks that its page has it. */
{
const root = document.documentElement, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// curtain lifts once fonts are in, then the reveals start
const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
// the curtain: PULSE in glass over glowing colour; it flows away upward with a curved edge
const curtain = $(".curtain");
const lift = () => {
  if (!curtain) return;
  if (reduced || !curtain.animate) { curtain.style.display = "none"; return; }
  curtain.getAnimations().forEach((a) => a.cancel());
  // transform only: a clip-path animation repaints the whole screen every frame on iPad
  curtain.style.borderRadius = "0 0 50% 50% / 0 0 14vh 14vh";
  curtain.animate([{ transform: "translateY(0)" }, { transform: "translateY(calc(-100% - 2px))" }], { duration: 1000, easing: "cubic-bezier(.75,0,.2,1)", fill: "forwards" });
};
// the very first visit of the home page: PULSE in glass stays until the visitor scrolls
let fromSite = false; try { fromSite = new URL(document.referrer).origin === location.origin; } catch {}
const hold = !!(curtain && $("#hx") && !reduced && !fromSite && !sessionStorage.getItem("pulse-intro"));
const waitForScroll = () => new Promise((go) => {
  try { sessionStorage.setItem("pulse-intro", "1"); } catch {}
  curtain.classList.add("hold"); curtain.insertAdjacentHTML("beforeend", '<b class="cv-scroll">Scrollen</b>');
  const evs = ["wheel", "touchmove", "keydown", "pointerdown", "scroll"];
  const done = (e) => { if (e.type === "keydown" && !/Arrow|Page|Space|Enter|End|Home|^ $/.test(e.key + e.code)) return;
    if (e.cancelable && e.type !== "pointerdown" && e.type !== "scroll") e.preventDefault(); // the first scroll only lifts the curtain
    evs.forEach((t) => removeEventListener(t, done)); curtain.classList.remove("hold"); go(); };
  evs.forEach((t) => addEventListener(t, done, { passive: false }));
});
Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]).then(() => {
  root.classList.add("ready");
  const reveal = () => setTimeout(() => $$(".mask,.rv,.reveal").forEach((el) => io.observe(el)), reduced ? 0 : 270);
  if (hold) { waitForScroll().then(() => { lift(); reveal(); }); return; }
  setTimeout(() => { lift(); reveal(); }, reduced ? 0 : 380);
});
// leaving: the curtain rises from below, the glass letters come up, then the next page lifts it
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || reduced || !curtain || !curtain.animate) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || !u.pathname.endsWith(".html") || u.pathname === location.pathname) return;
  e.preventDefault(); root.classList.add("leaving");
  curtain.getAnimations().forEach((an) => an.cancel());
  curtain.style.borderRadius = "50% 50% 0 0 / 14vh 14vh 0 0";
  curtain.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 750, easing: "cubic-bezier(.7,0,.25,1)", fill: "forwards" }).onfinish = () => { curtain.style.borderRadius = "0"; };
  setTimeout(() => { location.href = a.href; }, 900);
});
addEventListener("pageshow", (e) => { if (e.persisted) { root.classList.remove("leaving"); lift(); } });

// the 3D scenes (and three.js) load only when their section is about to come into view,
// and not before the page's own entry animations are done: building a scene blocks the main thread
const after = (fn) => (document.readyState === "complete" ? setTimeout(fn, 1200) : addEventListener("load", () => setTimeout(fn, 1200)));
after(() => [["show", "./show.js"], ["bau", "./villa.js"], ["mt", "./matcha.js"]].forEach(([id, src]) => {
  const el = document.getElementById(id);
  if (!el) return;
  const io3 = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io3.disconnect(); import(src).catch((e) => console.warn(e)); } }, { rootMargin: "150% 0px" });
  io3.observe(el);
}));
// long scroll animations can be skipped: jump straight to the finished state at their end
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-skip]");
  if (!b) return;
  const sec = b.closest("section");
  scrollTo({ top: sec.offsetTop + sec.offsetHeight - innerHeight, behavior: "instant" });
});

// cursor: a dot and a ring that follows a little late
if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reduced) {
  const dot = document.createElement("i"), ring = document.createElement("i");
  dot.className = "cur"; ring.className = "cur-r"; document.body.append(dot, ring);
  let x = -200, y = -200, rx = -200, ry = -200;
  addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; ring.classList.toggle("big", !!e.target.closest("a,button,label")); });
  let fr = 0;
  const follow = () => { rx += (x - rx) * .16; ry += (y - ry) * .16; ring.style.transform = `translate(${rx}px,${ry}px)`; fr = Math.abs(x - rx) + Math.abs(y - ry) > .3 ? requestAnimationFrame(follow) : 0; };
  addEventListener("pointermove", () => { if (!fr) fr = requestAnimationFrame(follow); });
}

// nav: solid after the top, hides going down, menu on small screens
const nav = $(".nav"), menu = $(".menu");
let lastY = scrollY;
const navState = () => { const y = scrollY; nav.classList.toggle("solid", y > 40); nav.classList.toggle("hide", y > 300 && y > lastY && !nav.classList.contains("open")); lastY = y; };
addEventListener("scroll", navState, { passive: true }); navState();

// floating "Erstgespräch" button: after the first screen, but not over the footer or the phone scene
const fcta = $(".float-cta");
if (fcta) {
  const hideIn = $$(".foot,.show"), seen = new Set();
  const io2 = new IntersectionObserver((en) => { en.forEach((e) => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); fstate(); }, { threshold: .02 });
  const fstate = () => fcta.classList.toggle("on", scrollY > innerHeight * .8 && !seen.size);
  hideIn.forEach((el) => io2.observe(el));
  addEventListener("scroll", fstate, { passive: true });
}
menu.addEventListener("click", () => { const o = nav.classList.toggle("open"); menu.setAttribute("aria-expanded", o); document.body.style.overflow = o ? "hidden" : ""; });


// scroll-driven parts, one rAF per frame
const lit = $(".lit"), pars = $$("[data-par]");
if (lit) lit.innerHTML = lit.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
const words = lit ? [...lit.querySelectorAll(".w")] : [];
let raf = 0;
const frame = () => {
  raf = 0;
  const H = innerHeight;
  if (lit) {
    const r = lit.getBoundingClientRect(), k = clamp((H * .8 - r.top) / (r.height + H * .3), 0, 1), n = Math.round(k * words.length);
    words.forEach((w, i) => w.classList.toggle("on", i < n));
  }
  pars.forEach((el) => { const r = el.getBoundingClientRect(); el.style.setProperty("--y", (((r.top + r.height / 2) - H / 2) * +el.dataset.par).toFixed(1) + "px"); });
};
if (!reduced) { addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(frame); }, { passive: true }); addEventListener("resize", frame); }
frame();

// reels: the video (or Instagram) loads only when someone presses play
$$(".poster").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.video) { // our own video file plays right here, also where Instagram is blocked
    const v = document.createElement("video");
    Object.assign(v, { src: b.dataset.video, controls: true, autoplay: true, playsInline: true, title: b.dataset.title });
    if (b.dataset.poster) v.poster = b.dataset.poster;
    b.replaceWith(v);
    return;
  }
  const f = document.createElement("iframe");
  f.src = `https://www.instagram.com/reel/${b.dataset.reel}/embed`; f.title = b.dataset.title; f.allow = "autoplay; encrypted-media";
  b.replaceWith(f);
}));

// muted reels that play by themselves, only while on screen
const autos = $$("video[data-auto]");
if (autos.length && !reduced) {
  const vio = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: .25 });
  autos.forEach((v) => vio.observe(v));
}
// home hero: the client website pages through its screens
const hx = $$("#hx-slides img");
if (hx.length && !reduced) { let k = 0; setInterval(() => { hx[k].classList.remove("on"); k = (k + 1) % hx.length; hx[k].classList.add("on"); }, 3200); }

// project slideshow
const slides = $$("#slides img"), tabs = $$("#tabs button");
if (slides.length) {
  let cur = 0, timer = 0, seen = false;
  const show = (i) => {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, j) => s.classList.toggle("on", j === cur));
    tabs.forEach((t, j) => { t.classList.toggle("on", j === cur); t.setAttribute("aria-pressed", j === cur); });
    clearTimeout(timer);
    if (seen && !reduced) timer = setTimeout(() => show(cur + 1), 4500);
  };
  tabs.forEach((t, i) => t.addEventListener("click", () => show(i)));
  new IntersectionObserver((en) => { seen = en[0].isIntersecting; show(cur); }, { threshold: .3 }).observe($("#slides"));
}

// contact: opens the mail app with a prepared message
const form = $("#form"), note = $("#note");
if (form) {
  const pre = new URLSearchParams(location.search).get("p");
  const pick = pre && form.querySelector(`input[value="${pre === "web" ? "Webdesign" : pre === "social" ? "Social Media" : "Beides"}"]`);
  if (pick) pick.checked = true;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = (id) => document.getElementById(id).value.trim();
    const miss = ["f-name", "f-mail", "f-msg"].filter((id) => !v(id));
    form.querySelectorAll(".f").forEach((f) => f.classList.toggle("bad", miss.includes(f.firstElementChild.id)));
    if (miss.length) { note.className = "note err"; note.textContent = "Bitte Name, Kontakt und Nachricht ausfüllen."; document.getElementById(miss[0]).focus(); return; }
    const what = form.querySelector("input[name=what]:checked").value;
    const when = form.querySelector("input[name=when]:checked")?.value || "-";
    const subject = "Projektanfrage: " + what, body = `Name: ${v("f-name")}\nUnternehmen: ${v("f-firm") || "-"}\nKontakt: ${v("f-mail") || "-"}\nInteresse: ${what}\nStart: ${when}\n\n${v("f-msg")}`;
    // send through Formspree; if that fails, fall back to the prepared e-mail below
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true; note.className = "note"; note.textContent = "Wird gesendet …";
    const contact = v("f-mail"), data = { name: v("f-name"), unternehmen: v("f-firm") || "-", kontakt: contact, interesse: what, start: when, nachricht: v("f-msg"), _subject: subject };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) data.email = contact; // lets you answer with "reply"
    try {
      const r = await fetch("https://formspree.io/f/mrpkepqb", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(r.status);
      form.classList.add("sent"); note.textContent = "";
      $("#sent").hidden = false; $("#sent").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      return;
    } catch { btn.disabled = false; note.className = "note err"; note.textContent = "Senden hat nicht geklappt. Schick die Anfrage einfach per E-Mail:"; }
    // mailto does not open everywhere (embedded previews, no mail app): offer Gmail and copying as well
    const q = (s) => encodeURIComponent(s);
    $("#mo-mail").href = `mailto:${MAIL}?subject=${q(subject)}&body=${q(body)}`;
    $("#mo-gmail").href = `https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL}&su=${q(subject)}&body=${q(body)}`;
    $("#mo-text").textContent = `An: ${MAIL}\nBetreff: ${subject}\n\n${body}`;
    $("#mo-copy").onclick = () => copy(`${subject}\n\n${body}`, "Text kopiert. Jetzt in eine E-Mail an " + MAIL + " einfügen.");
    $("#mailout").hidden = false; $("#mailout").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  });
}

// e-mail links: also copy the address, because a mail app does not open everywhere
const MAIL = "contact.pulse26@gmail.com";
const toast = document.createElement("p"); toast.className = "toast"; toast.setAttribute("role", "status"); document.body.append(toast);
let toastT = 0;
const say = (t) => { toast.textContent = t; toast.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("on"), 3600); };
const copy = (text, msg) => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => say(msg), () => say("Kopieren ging nicht. Bitte von Hand markieren."));
document.addEventListener("click", (e) => { if (e.target.closest("[data-copy]")) { copy(MAIL, `${MAIL} kopiert.`); return; } const a = e.target.closest('a[href^="mailto:"]'); if (a && !a.closest("#mailout")) copy(MAIL, `${MAIL} kopiert. Öffnet sich kein Mailprogramm, einfach in eine neue E-Mail einfügen.`); });
}
