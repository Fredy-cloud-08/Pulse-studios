/* Strawberry Matcha: a film (frames from the OpenArt clip, cuts smoothed into one camera move) plays while
   the visitor scrolls through the pinned section; scrolling back plays it backwards. At the end the name
   appears behind the glass: a cut-out of the glass from the last frame sits on top of the name. */
const N = 154, SRC = (i) => `media/matcha/${String(i).padStart(3, "0")}.webp`;
const clamp = (x) => Math.min(1, Math.max(0, x));

export function startDrinks() {
  const root = document.querySelector('[data-drink="matcha"]');
  if (!root) return;
  const canvas = root.querySelector(".film"), ctx = canvas.getContext("2d");
  const name = root.querySelector(".drink-name"), cut = root.querySelector(".cut");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const frames = Array.from({ length: N }, () => new Image());
  // the last frame and every 8th first, so a fast scroll always has something close to show
  const order = [N - 1, ...Array.from({ length: N }, (_, i) => i).sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0))];
  for (const i of order) { frames[i].decoding = "async"; frames[i].src = SRC(i); frames[i].onload = () => ask(); }

  let shown = -1, queued = false;
  const nearest = (i) => { for (let d = 0; d < N; d++) for (const j of [i - d, i + d]) if (frames[j]?.complete && frames[j].naturalWidth) return j; return -1; };
  const draw = () => {
    queued = false;
    const r = root.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = reduce.matches ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight));
    const want = Math.round(clamp(p / 0.8) * (N - 1));      // the film runs over 80 % of the scroll, then the name comes
    const n = clamp((p - 0.8) / 0.12);
    name.style.opacity = n;
    name.style.transform = `scale(${1.06 - 0.06 * n})`;
    cut.style.opacity = want === N - 1 ? 1 : 0;
    const i = nearest(want);
    if (i < 0 || i === shown) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth * dpr, h = canvas.clientHeight * dpr;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const im = frames[i], k = Math.max(w / im.naturalWidth, h / im.naturalHeight); // cover, centred like the cut-out (object-fit)
    ctx.drawImage(im, (w - im.naturalWidth * k) / 2, (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
    shown = i;
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", () => { shown = -1; ask(); });
  ask();
}
