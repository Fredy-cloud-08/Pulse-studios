/* Strawberry Matcha: an empty glass fills up in the order the drink is built (ice, strawberry, milk, matcha),
   then the ingredients swirl in around it and the name appears behind the glass.
   All positions are pixels of the 928 × 1152 source photo, scaled to the frame. */

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (t, a, b) => clamp((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const out3 = (x) => 1 - (1 - x) ** 3;
const in2 = (x) => x * x;

const MOUTH = [463, 400];            // centre of the rim
const BASE = 955;                    // inner glass bottom: the photo's glass base sits below
const LEVELS = [                     // [start s, end s, from y, to y]: the layers as they are in the photo
  [2.4, 3.4, BASE, 838],             // strawberry
  [3.9, 4.9, 838, 690],              // milk
  [5.3, 6.5, 690, 355],              // matcha, up to the ice on top
];
const SPLASH = [[1.6, 3.1], [3.1, 4.6], [4.6, 6.1]];
const ICE = [[372, -0.2], [455, 0.15], [540, 0.3], [415, 0.45]]; // x, delay
const END = 8.4;

export function startMatcha(root) {
  if (!root) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const q = (s) => root.querySelector(s);
  const frame = q(".dframe"), glass = q(".d-glass"), empty = q(".d-empty"), back = q(".d-back"), front = q(".d-front");
  const name = q(".drink-name"), replay = q(".replay"), shadow = q(".shadow");
  const ice = [...root.querySelectorAll(".d-ice")];
  const splashes = [...root.querySelectorAll(".d-splash")].map((el) => ({ el, from: el.dataset.from.split(",").map(Number) }));
  let s = 1, t0 = 0, playing = false, visible = false, shown = false;

  const level = (T) => {
    let y = BASE;
    for (const [a, b, y0, y1] of LEVELS) if (T > a) y = y0 + (y1 - y0) * io(span(T, a, b));
    return y;
  };

  function render(T) {
    s = frame.clientHeight / 1152;
    const appear = out3(span(T, 0, 0.8));
    frame.style.opacity = appear;
    frame.style.transform = `translate(-50%, calc(-50% + ${(1 - appear) * 40}px))`;

    // liquid: reveal the filled glass from the bottom, with a small wave on top while it moves
    const y = level(T);
    const moving = LEVELS.some(([a, b]) => T > a && T < b + 0.3);
    const amp = (moving ? 7 : 1.5) * (y < 380 ? 0 : 1);
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const x = 300 + i * 16.5;
      pts.push(`${(x / 928) * 100}% ${((y + Math.sin(i * 0.9 + T * 7) * amp) / 1152) * 100}%`);
    }
    glass.style.clipPath = `polygon(0% 100%, ${(300 / 928) * 100}% 100%, ${pts.join(", ")}, 100% 100%)`;
    empty.style.opacity = 1 - span(T, 6.2, 6.8);

    // ice falls in, then floats on whatever is poured, and melts into the photo's ice at the end
    const size = 92 * s;
    ice.forEach((el, k) => {
      const [x, d] = ICE[k];
      const p = span(T, 0.8 + d, 1.55 + d);
      const land = BASE - 46 - (k % 2) * 30;
      let cy = -260 + (land + 260) * in2(p);
      if (p >= 1) cy = Math.min(land, y - 34 - (k % 2) * 22) + Math.sin(T * 3 + k) * 2;
      const rot = (1 - p) * (k % 2 ? 220 : -200) + k * 17;
      el.style.width = `${size}px`;
      el.style.opacity = p > 0 ? 1 - span(T, 5.9, 6.5) : 0;
      el.style.transform = `translate(${x * s - size / 2}px, ${cy * s - size / 2}px) rotate(${rot}deg)`;
    });

    // splashes arc in from outside and pour into the rim
    splashes.forEach(({ el, from }, k) => {
      const [a, b] = SPLASH[k];
      const p = span(T, a, b);
      if (p <= 0 || p >= 1) { el.style.opacity = 0; return; }
      const e = io(p);
      const sx = MOUTH[0] + from[0] * 928, sy = MOUTH[1] + from[1] * 1152;
      const cx = MOUTH[0] + from[0] * 928 * 0.45, cy = MOUTH[1] - 140; // control point: high above the glass
      const x = (1 - e) ** 2 * sx + 2 * (1 - e) * e * cx + e * e * MOUTH[0];
      const yy = (1 - e) ** 2 * sy + 2 * (1 - e) * e * cy + e * e * MOUTH[1];
      const w = 470 * s * (1 - 0.8 * in2(span(p, 0.5, 1))); // full size in flight, shrinks while pouring
      const h = w * (el.naturalHeight / el.naturalWidth || 1.3);
      el.style.width = `${w}px`;
      el.style.opacity = Math.min(span(p, 0, 0.12), 1 - span(p, 0.7, 1));
      el.style.transform = `translate(${x * s - w / 2}px, ${yy * s - h * (0.5 + 0.35 * e)}px) rotate(${from[2] * (1 - e) + Math.sin(p * 6) * 6}deg)`;
    });

    // ingredients swirl in around the glass, near ones faster, then float
    const o = out3(span(T, 6.1, 7.7)), of = out3(span(T, 6.3, 7.5));
    const bob = Math.sin(T * 1.3) * 6;
    back.style.opacity = o;
    back.style.transform = `translateY(${bob * 0.6}px) rotate(${-110 * (1 - o)}deg) scale(${0.6 + 0.4 * o})`;
    front.style.opacity = of;
    front.style.transform = `translateY(${-bob}px) rotate(${95 * (1 - of)}deg) scale(${1.35 - 0.35 * of})`;
    shadow.style.opacity = appear * (0.5 + 0.5 * span(T, 2.4, 6.5));

    const n = io(span(T, 6.8, 8));
    name.style.opacity = n;
    name.style.letterSpacing = `${0.25 * (1 - n) - 0.02}em`;
  }

  function loop(now) {
    if (!visible) return;
    const T = playing ? (now - t0) / 1000 : shown ? END + (now % 60000) / 1000 : 0; // after the run only the float continues
    if (playing && T >= END) { playing = false; replay.hidden = false; }
    render(reduce.matches ? END : T);
    if (!reduce.matches) requestAnimationFrame(loop);
  }
  const play = () => { t0 = performance.now(); playing = true; replay.hidden = true; };

  render(reduce.matches ? END : 0);
  new IntersectionObserver(([e]) => {
    const was = visible;
    visible = e.isIntersecting;
    if (visible && !shown && e.intersectionRatio > 0.45 && !reduce.matches) { shown = true; play(); }
    if (visible && !was) requestAnimationFrame(loop);
  }, { threshold: [0, 0.45] }).observe(root);
  replay.addEventListener("click", play);
  addEventListener("resize", () => render(playing ? (performance.now() - t0) / 1000 : END));
}
