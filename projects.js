/* All projects live here. To add one: copy the block below, fill it in, put its images in img/work/.
   The overview (projekte.html), the home page and the detail page (projekt.html?id=...) update themselves.
   type: "web" and/or "social". cover: 16:10 picture for the card. shots: optional screenshots with captions.
   For a website: screens (laptop slideshow, 16:10) and phone (9:19). For a social project: reels, each [Instagram reel id, own video file, start image] (file and image optional). */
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
    screens: [
      ["img/work/kdl-1.jpg", "Startseite"], ["img/work/kdl-2.jpg", "Spieltag"], ["img/work/kdl-3.jpg", "Highlights"],
      ["img/work/kdl-4.jpg", "Galerie"], ["img/work/kdl-5.jpg", "Über mich"]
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
