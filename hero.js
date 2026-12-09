/* Home hero: the stage tilts toward the mouse, a spotlight follows it, the last headline word changes,
   hearts rise from the reel and posts in the Instagram grid get liked. */
(() => {
  const hx = document.getElementById("hx"), stage = document.getElementById("hx-stage");
  if (!hx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const tilt = stage.querySelector(".hx-tilt");

  if (matchMedia("(pointer: fine)").matches) hx.addEventListener("pointermove", (e) => {
    const r = hx.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    hx.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); hx.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    tilt.style.setProperty("--ry", ((x - .5) * 14).toFixed(2) + "deg"); tilt.style.setProperty("--rx", ((.5 - y) * 10).toFixed(2) + "deg");
  });
  hx.addEventListener("pointerleave", () => { tilt.style.setProperty("--rx", "0deg"); tilt.style.setProperty("--ry", "0deg"); });

  // scrolling opens the fan: the side devices turn toward you
  const fan = () => stage.style.setProperty("--s", Math.min(1, Math.max(0, scrollY / (innerHeight * .7))).toFixed(3));
  let fq = 0; addEventListener("scroll", () => { if (!fq) fq = requestAnimationFrame(() => { fq = 0; fan(); }); }, { passive: true }); fan();

  // only animate while the hero is on screen
  let on = true;
  new IntersectionObserver((en) => { on = en[0].isIntersecting; }).observe(hx);

  const words = [...document.querySelectorAll("#hx-rot span")];
  let w = 0;
  setInterval(() => {
    if (!on) return;
    const prev = words[w]; w = (w + 1) % words.length;
    prev.classList.replace("on", "off");
    words[w].classList.remove("off"); words[w].classList.add("on");
    setTimeout(() => prev.classList.remove("off"), 900);
  }, 2600);

  const hearts = stage.querySelector(".hearts"), colors = ["#f5a184", "#ff5c8a", "#8db9f0", "#fff"];
  setInterval(() => {
    if (!on || document.hidden) return;
    const b = document.createElement("b");
    b.textContent = "♥";
    b.style.cssText = `--c:${colors[Math.random() * 4 | 0]};--dx:${(Math.random() * 60 - 30).toFixed(0)}px;--rt:${(Math.random() * 40 - 20).toFixed(0)}deg`;
    hearts.append(b); setTimeout(() => b.remove(), 2700);
  }, 450);

  const tiles = [...stage.querySelectorAll(".ig-grid i")];
  setInterval(() => {
    if (!on) return;
    const t = tiles[Math.random() * tiles.length | 0];
    t.classList.remove("pop"); void t.offsetWidth; t.classList.add("pop");
    setTimeout(() => t.classList.remove("pop"), 1200);
  }, 1700);
})();
