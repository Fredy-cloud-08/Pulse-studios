/* Strawberry Matcha: frames of the OpenArt clip (30 per second, the cuts smoothed into one camera move) play
   while the visitor scrolls through the pinned section; scrolling back plays them backwards. The shown frame
   follows the scroll with a little inertia so it stays fluid. At the end the name appears behind the glass:
   a cut-out of the glass from the last frame sits on top of the name. */
// with data saver on or a slow connection, a lighter set (1280 instead of 1920 wide, about half the data)
const net = navigator.connection, light = !!net && (net.saveData || /(^|-)[23]g$/.test(net.effectiveType || ""));
const N = 307, SRC = (i) => `media/matcha/${light ? "s/" : ""}${String(i).padStart(3, "0")}.webp`;
const clamp = (x) => Math.min(1, Math.max(0, x));

export function startDrinks() {
  const root = document.querySelector('[data-drink="matcha"]');
  if (!root) return;
  const canvas = root.querySelector(".film"), ctx = canvas.getContext("2d");
  const name = root.querySelector(".drink-name"), cut = root.querySelector(".cut");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const frames = Array.from({ length: N }, () => new Image());
  const load = () => {
    // last frame and every 8th first, so a fast scroll always has something close to show
    const order = [N - 1, ...[...frames.keys()].sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0))];
    for (const i of order) { frames[i].decoding = "async"; frames[i].onload = () => { shown = -1; ask(); }; frames[i].src = SRC(i); }
  };
  // start loading only when the section comes near
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: "200% 0px" });
  io.observe(root);

  let f = -1, shown = -1, queued = false, prev = 0;
  const nearest = (i) => { for (let d = 0; d < N; d++) for (const j of [i - d, i + d]) if (frames[j]?.complete && frames[j].naturalWidth) return j; return -1; };
  const tick = (now) => {
    queued = false;
    const r = root.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) { prev = 0; return; }
    const p = reduce.matches ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight));
    const target = clamp(p / 0.8) * (N - 1);           // the film runs over 80 % of the scroll, then the name comes
    const dt = prev ? Math.min(0.1, (now - prev) / 1000) : 1;
    prev = now;
    f = f < 0 || reduce.matches ? target : f + (target - f) * (1 - Math.exp(-dt * 10));
    if (Math.abs(target - f) < 0.3) f = target;
    const n = clamp((p - 0.8) / 0.12);
    name.style.opacity = n;
    name.style.transform = `scale(${1.06 - 0.06 * n})`;
    const want = Math.round(f);
    cut.style.opacity = want === N - 1 ? 1 : 0;
    const i = nearest(want);
    if (i >= 0 && i !== shown) {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const im = frames[i], k = Math.max(w / im.naturalWidth, h / im.naturalHeight); // cover, centred like the cut-out (object-fit)
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(im, (w - im.naturalWidth * k) / 2, (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
      shown = i;
    }
    if (f !== target) ask(); else prev = 0;
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", () => { shown = -1; ask(); });
  ask();
}
