/* All projects live here. To add one: copy the block below, fill it in, put its images in img/work/.
   The overview (projekte.html), the home page and the detail page (projekt.html?id=...) update themselves.
   type: "web" and/or "social". cover: 16:10 picture for the card. shots: optional screenshots with captions.
   For a website every case is told the same way: 01 the project, 02 task and idea, 03 a tour through the site on a laptop
   (screens: [picture 16:10, tab name, title, what we built]), 04 on the phone (phone: 9:19 picture), 05 what we did,
   06 details (shots), then live. For a social project: reels, each [Instagram reel id, own video file, start image]. */
window.PROJECTS = [
  {
    id: "kdl",
    title: "photographes by KDL",
    client: "Kaspar, Sportfotografie",
    year: 2026,
    type: ["web"],
    short: "Portfolio für einen Sportfotografen, das sich wie eine Kamera anfühlt.",
    text: "Für Kaspar haben wir eine Website gebaut, die sich anfühlt wie seine Kamera: Der Autofokus sucht den Spieler, der Verschluss löst aus, und beim Scrollen läuft man durch einen ganzen Spieltag. Die Galerie lässt sich nach Sportart filtern, und auf dem Handy funktioniert alles genauso flüssig.",
    services: "Konzept, Design und Entwicklung, mobil optimiert, eigene Domain, bei Google auffindbar",
    highlights: "Kamerasucher-Startbild, Scroll-Spieltag, 3D-Halle, Galerie mit Filter",
    url: "https://www.kdl-photographes.ch",
    cover: "img/work/kdl-1.jpg",
    task: "Kaspar fotografiert Sport in der Region Willisau: Handball, Fussball und alles, was sich bewegt. Er brauchte eine Website, die seine Bilder gross zeigt und Vereine wie Sportler dazu bringt, ihn anzufragen.",
    idea: "Die Website fühlt sich an wie seine Kamera. Der Autofokus sucht den Spieler, der Verschluss löst aus, und beim Scrollen läuft ein ganzer Spieltag ab. Dunkel, sportlich, mit einem grünen Akzent wie auf dem Rasen.",
    screens: [
      ["img/work/kdl-1.jpg", "Startseite", "Der Blick durch den Sucher", "Der Autofokus sucht den Spieler, der Verschluss löst aus. Schon in der ersten Sekunde ist klar, worum es geht: Sport, ganz nah."],
      ["img/work/kdl-2.jpg", "Spieltag", "Ein Spieltag zum Scrollen", "Beim Scrollen läuft ein Spiel in Kapiteln ab, Bild für Bild, mit Zähler und Fortschrittsbalken."],
      ["img/work/kdl-3.jpg", "Highlights", "Highlights mit Zoom", "Ein Karussell mit den besten Bildern. Bild in der Mitte antippen und in die Details zoomen."],
      ["img/work/kdl-4.jpg", "Galerie", "Galerie mit Filter", "Alle Bilder, nach Sportart filterbar. Ein Tippen öffnet die Vollbildansicht."],
      ["img/work/kdl-5.jpg", "Über mich", "Der Mensch hinter der Kamera", "Kaspar stellt sich vor, mit Sportarten, Region und Ausrüstung. Ein Knopf führt direkt zur Anfrage."]
    ],
    phone: "img/work/kdl-m.jpg",
    shots: [
      ["img/work/kdl-2.jpg", "Ein Spieltag, erzählt beim Scrollen"], ["img/work/kdl-5.jpg", "Über mich"],
      ["img/work/kdl-4.jpg", "Galerie mit Filter nach Sportart", true]
    ]
  },
  {
    id: "pulse-reels",
    title: "PULSE Reels",
    client: "Eigenes Projekt, @pulse_movingbrands",
    year: 2026,
    type: ["social"],
    short: "Zwei Reels für unseren eigenen Auftritt: ein Produktfilm und eine Website-Tour.",
    text: "Unser eigener Feed ist unser Testlabor. Im ersten Reel trifft eine Patrone in Zeitlupe auf eine PULSE-Flasche, ein Produktfilm in wenigen Sekunden, der zum Hinschauen zwingt. Im zweiten nehmen wir euch mit auf unsere Website und zeigen, was wir bauen: Vorher und nachher, Karussells, Formulare, am Desktop und am Handy.",
    services: "Idee, Storyboard, 3D und Schnitt, Texte, Musik, Format für Instagram",
    highlights: "Zeitlupen-Produktfilm, Website-Tour mit Kapiteln, Schluss mit Aufruf",
    url: "https://www.instagram.com/pulse_movingbrands/",
    cover: "img/work/reels-cover.jpg",
    reels: [["DgqoWnIxi6t", "img/reels/reel-1.mp4", "img/reels/reel-1.webp"], ["DgjBLMwq-3v", "img/reels/reel-2.mp4", "img/reels/reel-2.webp"]]
  }
];

/* ---------- rendering: cards, filters, detail page ---------- */
{
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const host_ = (u) => { try { return new URL(u).host.replace(/^www\./, ""); } catch { return u; } };
const stamp = `<svg class="stamp" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="stc" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/></defs><text><textPath href="#stc">MADE BY PULSE · WEBDESIGN · MADE BY PULSE · WEBDESIGN ·</textPath></text></svg><img class="stamp-logo" src="img/logo.png" alt="">`;
// one schema for every website we show
function caseWeb(p, nx) {
  const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const S = p.screens, h = host_(p.url || "");
  const sec = (n, t) => `<p class="label cs-n rv"><b>${String(n).padStart(2, "0")}</b>${t}</p>`;
  return `
  <header class="ph cs-hero"><div class="blobs" aria-hidden="true"><i></i><i></i><i></i></div><div class="wrap">
    <p class="label rv"><a href="projekte.html" style="text-decoration:none">Projekte</a> · Website · ${p.year}</p>
    <h1 class="h1"><span class="mask"><span>${e(p.title)}</span></span></h1>
    <div class="ph-row rv" style="--d:.3s"><p class="lead">${e(p.short)}</p><div class="cs-made">${stamp}</div></div>
    <ul class="cs-facts rv" style="--d:.45s"><li><span>Kunde</span><b>${e(p.client)}</b></li><li><span>Jahr</span><b>${p.year}</b></li><li><span>Umfang</span><b>${S.length} Bereiche, Desktop und Handy</b></li>${p.url ? `<li><span>Live</span><a href="${e(p.url)}" target="_blank" rel="noopener">${e(h)} ↗</a></li>` : ""}</ul>
  </div></header>
  <section class="band cs-brief"><div class="wrap">${sec(2, "Aufgabe &amp; Idee")}
    <div class="cs-two"><div class="rv"><h2 class="h3">Die Aufgabe</h2><p>${e(p.task || p.text)}</p></div><div class="rv" style="--d:.12s"><h2 class="h3">Unsere Idee</h2><p>${e(p.idea || p.highlights || "")}</p></div></div>
  </div></section>
  <section class="cs-tour" id="tour" style="--n:${S.length}" aria-label="Rundgang durch die Website">
    <div class="cs-stick"><div class="wrap cs-grid">
      <div class="cs-side">${sec(3, "Rundgang")}<h2 class="h2 cs-title">Klick dich durch<br><em>die Website.</em></h2>
        <ol class="cs-steps">${S.map(([, tab, t, d], i) => `<li${i ? "" : ' class="on"'}><span>${String(i + 1).padStart(2, "0")} · ${e(tab)}</span><b>${e(t || tab)}</b><p>${e(d || "")}</p></li>`).join("")}</ol>
        <div class="cs-prog"><i></i></div></div>
      <div class="cs-lapw"><div class="cs-lap">
        <div class="cs-bar"><i></i><i></i><i></i><span class="cs-url">${e(h)}/<b>${slug(S[0][1])}</b></span></div>
        <nav class="cs-tabs" aria-hidden="true">${S.map(([, tab], i) => `<span${i ? "" : ' class="on"'}>${e(tab)}</span>`).join("")}</nav>
        <div class="cs-screen">${S.map(([src, tab], i) => `<img src="${e(src)}" alt="${e(p.title)}: ${e(tab)}"${i ? ' loading="lazy"' : ' class="on"'}>`).join("")}<i class="cs-cur" aria-hidden="true"></i></div>
      </div><div class="cs-base" aria-hidden="true"></div><div class="cs-badge">${stamp}</div></div>
    </div></div>
  </section>
  ${p.phone ? `<section class="band cs-mob"><div class="wrap cs-two">
    <div>${sec(4, "Auf dem Handy")}<h2 class="h2 rv">Gleich stark<br><em>auf jedem Handy.</em></h2><p class="rv">Jede Seite ist für kleine Bildschirme neu gedacht: grosse Bilder, Daumen-freundliche Knöpfe und Animationen, die auch unterwegs flüssig laufen.</p></div>
    <div class="cs-phone rv"><div><img src="${e(p.phone)}" alt="${e(p.title)} auf dem Handy" loading="lazy"></div></div>
  </div></section>` : ""}
  <section class="band cs-did"><div class="wrap">${sec(p.phone ? 5 : 4, "Was wir gemacht haben")}
    <ul class="cs-list">${p.services.split(/,\s*/).map((x, i) => `<li class="rv" style="--d:${i * .06}s"><i aria-hidden="true"></i>${e(x)}</li>`).join("")}</ul>
    ${p.highlights ? `<p class="cs-hl rv">${p.highlights.split(/,\s*/).map((x) => `<span>${e(x)}</span>`).join("")}</p>` : ""}
  </div></section>
  ${p.shots ? `<section class="band tight"><div class="wrap">${sec(p.phone ? 6 : 5, "Details")}<div class="screens">${p.shots.map(([s, c, w], k) => `<figure${w ? ' class="wide"' : ""}><div class="frame reveal" style="--d:${(k % 2) * .15}s"><img src="${e(s)}" alt="${e(c)}" loading="lazy"></div><figcaption>${e(c)}</figcaption></figure>`).join("")}</div></div></section>` : ""}
  <section class="band cs-live"><div class="wrap">
    <p class="label rv">Live</p><p class="disp rv">${e(h || p.title)}</p>
    <div class="btns rv">${p.url ? `<a class="btn fill" href="${e(p.url)}" target="_blank" rel="noopener">Website besuchen <i>↗</i></a>` : ""}<a class="btn" href="kontakt.html?p=web">So eine Website will ich auch</a></div>
  </div></section>
  <section class="band"><div class="wrap"><a class="next" href="${P.length > 1 ? `projekt.html?id=${encodeURIComponent(nx.id)}` : "projekte.html"}"><p class="label rv">${P.length > 1 ? "Nächstes Projekt" : "Zurück"}</p><p class="disp rv">${P.length > 1 ? e(nx.title) : "Alle Projekte"} →</p></a></div></section>`;
}
// the tour: scrolling moves a cursor to the next tab, it clicks, and the next page slides in
function tour() {
  const sec = document.getElementById("tour"); if (!sec) return;
  const imgs = [...sec.querySelectorAll(".cs-screen img")], tabs = [...sec.querySelectorAll(".cs-tabs span")], steps = [...sec.querySelectorAll(".cs-steps li")];
  const cur = sec.querySelector(".cs-cur"), url = sec.querySelector(".cs-url b"), bar = sec.querySelector(".cs-prog i"), screen = sec.querySelector(".cs-screen"), nav = sec.querySelector(".cs-tabs");
  const n = imgs.length, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let at = 0, timer = 0;
  const aim = (i) => { // the cursor sits on tab i (in the tab bar, above the screen)
    const t = tabs[i], sr = screen.getBoundingClientRect(), tr = t.getBoundingClientRect();
    cur.style.setProperty("--x", (tr.left + tr.width / 2 - sr.left) + "px"); cur.style.setProperty("--y", (tr.top + tr.height / 2 - sr.top) + "px"); };
  const go = (i) => {
    if (i === at) return;
    const was = at; at = i; clearTimeout(timer);
    steps.forEach((s, k) => s.classList.toggle("on", k === i));
    aim(i); cur.classList.add("on");
    timer = setTimeout(() => {
      cur.classList.remove("click"); void cur.offsetWidth; cur.classList.add("click");
      tabs.forEach((t, k) => t.classList.toggle("on", k === i));
      imgs.forEach((im, k) => { im.classList.toggle("on", k === i); im.classList.toggle("up", k < i); im.classList.toggle("down", k > i); });
      url.textContent = i ? slug(tabs[i].textContent) : slug(tabs[0].textContent);
      screen.style.setProperty("--dir", i > was ? 1 : -1);
    }, reduced ? 0 : 520);
  };
  imgs.forEach((im, k) => im.classList.toggle("down", k > 0));
  const onScroll = () => {
    const r = sec.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    bar.style.transform = `scaleX(${p})`;
    sec.style.setProperty("--pan", ((p * n) % 1).toFixed(3));
    go(Math.min(n - 1, Math.floor(p * n)));
  };
  let sq = 0; addEventListener("scroll", () => { if (!sq) sq = requestAnimationFrame(() => { sq = 0; onScroll(); }); }, { passive: true }); addEventListener("resize", () => aim(at));
  aim(0); onScroll();
}
const P = window.PROJECTS, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const TYPE = { web: "Webdesign", social: "Social Media" };
const tags = (p) => p.type.map((t) => `<span class="${t === "social" ? "s" : ""}">${TYPE[t]}</span>`).join("");
const card = (p, i) => `<a class="pcard rv" style="--d:${(i % 2) * .12}s" href="projekt.html?id=${encodeURIComponent(p.id)}" data-type="${p.type.join(" ")}">
  <div class="cover"><img src="${esc(p.cover)}" alt="${esc(p.title)}" loading="lazy"></div>
  <div class="card-row"><div><div class="tags">${tags(p)}</div><h3>${esc(p.title)}</h3><p>${esc(p.client)} · ${p.year}</p></div><span class="arrow" aria-hidden="true">→</span></div>
</a>`;
const empty = `<a class="pcard empty rv" href="kontakt.html" data-type="web social"><div class="cover"><div><b>+</b><span>Hier könnte euer Projekt stehen</span></div></div>
  <div class="card-row"><div><h3>Euer Projekt</h3><p>Erzählt uns davon</p></div><span class="arrow" aria-hidden="true">→</span></div></a>`;

document.querySelectorAll("[data-projects]").forEach((el) => {
  const n = +el.dataset.projects || P.length;
  el.innerHTML = P.slice(0, n).map(card).join("") + (el.dataset.projects ? "" : empty); // the invitation card only on the overview
});
const filters = document.querySelector(".filters");
if (filters) filters.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  filters.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  document.querySelectorAll(".pgrid .pcard").forEach((c) => { c.hidden = b.dataset.f !== "all" && !c.dataset.type.includes(b.dataset.f); });
});

const host = document.getElementById("project");
if (host) {
  const id = new URLSearchParams(location.search).get("id"), i = Math.max(0, P.findIndex((p) => p.id === id)), p = P[i], nx = P[(i + 1) % P.length];
  document.title = `${p.title} · PULSE`;
  const dev = p.screens ? `<div class="case-dev rv"><div class="laptop"><div class="lt-screen"><div class="slides" id="slides">${p.screens.map(([s, c], k) => `<img src="${esc(s)}" alt="${esc(c)}"${k ? ' loading="lazy"' : ' class="on"'}>`).join("")}</div></div><div class="lt-base"></div></div>
    ${p.phone ? `<div class="case-phone"><div><img src="${esc(p.phone)}" alt="Die Website auf dem Handy" loading="lazy"></div></div>` : ""}</div>
    <div class="tabs" id="tabs" role="group" aria-label="Bildschirm wählen">${p.screens.map(([, c], k) => `<button type="button"${k ? "" : ' class="on"'}>${esc(c)}</button>`).join("")}</div>` : "";
  const reels = p.reels ? `<div class="reels">${p.reels.map(([r, v, im], k) => `<div class="phone rv" style="--d:${k * .12}s"><button class="poster" type="button" data-reel="${esc(r)}"${v ? ` data-video="${esc(v)}"` : ""}${im ? ` data-poster="${esc(im)}" style="--cover:url(${esc(im)})"` : ""} data-title="Reel für ${esc(p.client)}"><span class="play" aria-hidden="true"></span><b>Reel ${String(k + 1).padStart(2, "0")}</b><small>${esc(p.client)}</small><span class="sr">Reel abspielen</span></button></div>`).join("")}</div>` : "";
  if (p.screens) { host.innerHTML = caseWeb(p, nx); tour(); } else
  host.innerHTML = `
  <header class="ph"><div class="blobs" aria-hidden="true"><i></i><i></i><i></i></div><div class="wrap">
    <p class="label rv"><a href="projekte.html" style="text-decoration:none">Projekte</a> · ${p.year}</p>
    <h1 class="h1"><span class="mask"><span>${esc(p.title)}</span></span></h1>
    <div class="ph-row rv" style="--d:.3s"><p class="lead">${esc(p.short)}</p><div class="tags">${tags(p)}</div></div>
  </div></header>
  <section class="band tight"><div class="wrap">${dev}${reels}
    <div class="case-txt">
      <div><p class="label rv">Über das Projekt</p><p class="rv" style="font-size:clamp(18px,1.4vw,21px);color:var(--fg)">${esc(p.text)}</p>
      ${p.url ? `<a class="btn fill rv" href="${esc(p.url)}" target="_blank" rel="noopener">${p.type.includes("web") ? "Website besuchen" : "Auf Instagram ansehen"} <i>↗</i></a>` : ""}</div>
      <ul class="meta rv" style="--d:.15s"><li><span>Kunde</span><b>${esc(p.client)}</b></li><li><span>Leistung</span><b>${esc(p.services)}</b></li>
      ${p.highlights ? `<li><span>Highlights</span><b>${esc(p.highlights)}</b></li>` : ""}<li><span>Jahr</span><b>${p.year}</b></li></ul>
    </div>
  </div></section>
  ${p.shots ? `<section class="band tight"><div class="wrap screens">${p.shots.map(([s, c, w], k) => `<figure${w ? ' class="wide"' : ""}><div class="frame reveal" style="--d:${(k % 2) * .15}s"><img src="${esc(s)}" alt="${esc(c)}" loading="lazy"></div><figcaption>${esc(c)}</figcaption></figure>`).join("")}</div></section>` : ""}
  <section class="band"><div class="wrap"><a class="next" href="${P.length > 1 ? `projekt.html?id=${encodeURIComponent(nx.id)}` : "projekte.html"}"><p class="label rv">${P.length > 1 ? "Nächstes Projekt" : "Zurück"}</p><p class="disp rv">${P.length > 1 ? esc(nx.title) : "Alle Projekte"} →</p></a></div></section>`;
}
}
