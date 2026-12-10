/* Preview renderings of food surfaces in a fragment shader: gelato as a spatula left it in the tub (folds,
   drag lines, pores, pieces), a cinnamon roll from above and a filled crêpe. Raking light from the left with
   soft shadows. Each call renders one still into a blob URL; real photos in data.js replace these. */

const VERT = `attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `precision highp float;
varying vec2 vUv;
uniform vec2 uRes; uniform float uSeed, uMode, uScale;
uniform vec3 uA, uB, uC, uS; uniform float uRib, uInc, uIncSize, uSpeck;

float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21) + uSeed * .1234); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
float fbm3(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 3; i++){ s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }

// the stroke direction drifts across the tub, as when gelato is worked in several passes
vec2 sdir(vec2 p){ float a = (fbm3(p * .32 + 11.) - .5) * 2.6 + .5; return vec2(cos(a), sin(a)); }
float stroke(vec2 p, vec2 d, float k){
  vec2 q = p + (vec2(fbm3(p * .55 + 3.1), fbm3(p * .55 + 7.7)) - .5) * 1.5;
  float v = dot(q, d) * k + .4 * sin(dot(q, vec2(-d.y, d.x)) * 1.2 + uSeed);
  float s = fract(v);
  return smoothstep(0., .32, s) * smoothstep(1., .38, s) + .25 * smoothstep(.0, .08, s) * smoothstep(.2, .08, s);  // broad wave with a folded lip, as a spatula leaves it
}
// pieces scattered in a jittered grid: x = mask, y = random id
vec2 pieces(vec2 p, float size, float amt){
  vec2 g = p / size, i = floor(g), f = fract(g); float best = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 o = vec2(x, y), c = i + o; float k = h21(c + 31.);
    vec2 r = o + vec2(h21(c), h21(c + 17.)) * .8 + .1 - f;
    float an = k * 6.28; r = mat2(cos(an), -sin(an), sin(an), cos(an)) * r;
    float d = length(r * vec2(1., 1.2 + k)) / (.45 + h21(c + 9.) * .75) + .22 * vn((p + k) * 16.) + .08 * vn(p * 60.);   // broken, uneven pieces
    if (k < amt && d < best){ best = d; id = h21(c + 5.); }
  }
  return vec2(smoothstep(.36, .27, best), id);
}

float Hgelato(vec2 p, bool fine){
  vec2 d = sdir(p);
  float h = fbm3(p * .35) * 1.3 + stroke(p, d, .62) * .6 + stroke(p * 1.3 + 5., d.yx * vec2(1, -1), .5) * .18;
  if (fine){
    h += .006 * sin(dot(p, vec2(-d.y, d.x)) * 32. + fbm3(p * 2.) * 6.) * smoothstep(.45, .75, fbm3(p * 1.1 + 2.));  // drag lines in places
    h += (vn(p * 40.) - .5) * .008 + (vn(p * 90.) - .5) * .003;                                                     // pores
    if (uInc > 0.) h += pieces(p, uIncSize, uInc).x * .03;
  }
  return h;
}
// thin lines of icing drizzled across the roll
float glaze(vec2 p){ float y = p.y * 1.3 + .35 * sin(p.x * 1.9 + 1.) + .25 * vn(p * 1.4); float w = .05 + .04 * vn(p * 2.3 + 7.); return smoothstep(w, w * .5, abs(fract(y) - .5) * .9); }
float Hroll(vec2 p, bool fine){
  float r = length(p), a = atan(p.y, p.x);
  float sp = fract(r * 1.7 - a / 6.2832 + .06 * fbm3(p * 2.));                 // the dough spiral
  float h = smoothstep(2.25, 1.9, r) * (.5 + .35 * smoothstep(0., .3, sp) * smoothstep(1., .75, sp)) + smoothstep(1.4, 0., r) * .25;
  if (fine) h += (vn(p * 26.) - .5) * .015 + glaze(p) * .05 * smoothstep(2.1, 1.7, r);
  return h;
}
// the crêpe folded into a quarter: two straight folded edges and a soft round edge; x = inside, y = distance to an edge
vec2 crepe(vec2 p){ vec2 q = p - vec2(-2.1, -1.75); float r = length(q), arc = 3.75 + .12 * sin(atan(q.y, q.x) * 7.) + .1 * vn(q * 2.);
  float edge = min(min(q.x, q.y), arc - r); return vec2(smoothstep(0., .04, edge), edge); }
// filling piped over it in loose diagonal lines: 1 on a line, 0 between
float drizzle(vec2 p){ float y = dot(p, vec2(.7, .7)) * .75 + .22 * sin(dot(p, vec2(-.7, .7)) * 2.1) + .12 * vn(p * 1.3);
  float w = .085 + .04 * vn(p * 1.7 + 3.); return clamp(1. - abs(fract(y) - .5) / w, 0., 1.); }
float Hcrepe(vec2 p, bool fine){
  vec2 c = crepe(p); float line = sqrt(drizzle(p)) * c.x;
  float h = c.x * (.3 + .18 * smoothstep(.45, 0., c.y) + fbm3(p * .6) * .2);
  if (fine) h += c.x * (vn(p * 34.) - .5) * .012 + line * .1 + (uInc > 0. ? pieces(p, .1, .4).x * line * .03 : 0.);
  return h;
}
float H(vec2 p, bool fine){ return uMode < .5 ? Hgelato(p, fine) : uMode < 1.5 ? Hroll(p, fine) : Hcrepe(p, fine); }

void main(){
  float asp = uRes.x / uRes.y;
  vec2 p = (vUv - .5) * vec2(asp, 1.) * uScale + (uMode < .5 ? vec2(uSeed * 3.7, uSeed * 2.1) : vec2(0.));
  float e = .0035 * uScale, k = 1.1;
  float h = H(p, true), hx = H(p + vec2(e, 0.), true), hy = H(p + vec2(0., e), true);
  vec3 n = normalize(vec3(-(hx - h) / e * k, -(hy - h) / e * k, 1.));
  vec3 L = normalize(vec3(-.9, .45, .42));                       // low light from the left, slightly from above
  // soft shadow: march toward the light over the coarse height field
  vec2 dir = normalize(L.xy); float slope = L.z / length(L.xy) / k, sh = 1., h0 = H(p, false);
  for (int i = 1; i <= 14; i++){ float t = float(i) * float(i) * .0045 * uScale; sh = min(sh, 1. - clamp((H(p + dir * t, false) - (h0 + t * slope)) * 9., 0., 1.)); }
  float cav = clamp(.82 + (h - fbm3(p * .35) * 1.3) * .6, .6, 1.1);   // valleys darker than crests

  vec3 base = uA;
  vec2 pc = vec2(0.);
  if (uMode < .5){
    base *= .92 + .14 * fbm(p * 1.3);
    if (uRib > 0.){ vec2 d = sdir(p); float v = fract(dot(p + (fbm3(p * .8) - .5) * 1.2, d) * .9 + .3);
      float rb = smoothstep(.09, .03, abs(v - .5) - .02 * vn(p * 14.)); base = mix(base, uB * (.85 + .3 * vn(p * 9.)), rb * uRib); }
    if (uInc > 0.){ pc = pieces(p, uIncSize, uInc); base = mix(base, uC * (.75 + .5 * pc.y), pc.x); }
    if (uSpeck > 0.){ float sp = step(1. - uSpeck, h21(floor(p * 110.))) * smoothstep(.5, .2, length(fract(p * 110.) - .5)); base = mix(base, uS, sp * .9); }
  } else if (uMode < 1.5){
    float r = length(p), a = atan(p.y, p.x), sp = fract(r * 1.7 - a / 6.2832 + .06 * fbm3(p * 2.));
    base = mix(uA * (.8 + .35 * fbm(p * 3.)), uB, smoothstep(.72, .98, sp) * .95);              // cinnamon layer in the spiral
    base = mix(base, uC * (.92 + .1 * vn(p * 20.)), glaze(p) * smoothstep(2.1, 1.7, r) * .95);  // icing
    base = mix(vec3(.2, .14, .1), base, smoothstep(2.3, 2.15, r));
  } else {
    float lace = smoothstep(.42, .75, fbm(p * 2.4)) * .7 + smoothstep(.55, .85, fbm(p * 7.)) * .35;
    vec2 c = crepe(p);
    base = mix(uA * 1.08, uA * vec3(.6, .42, .26), clamp(lace + smoothstep(.35, 0., c.y) * .3, 0., 1.));          // browned lace, darker edges
    float line = smoothstep(.2, .45, drizzle(p)) * c.x;
    base = mix(base, uB * (.85 + .25 * vn(p * 7.)), line);
    if (uInc > 0.){ pc = pieces(p, .1, .4); base = mix(base, uC, pc.x * line); }
    base = mix(vec3(.17, .12, .09) * (.9 + .2 * vn(p * 3.)), base, c.x);   // dark plate
  }

  float wrap = .35, dif = max((dot(n, L) + wrap) / (1. + wrap), 0.);
  vec3 V = vec3(0., 0., 1.), Hh = normalize(L + V);
  float gloss = uMode < .5 ? 1. : .5;
  float spec = pow(max(dot(n, Hh), 0.), 60.) * .35 * gloss + pow(max(dot(n, Hh), 0.), 12.) * .08;
  vec3 col = base * (.38 + .85 * dif * mix(.45, 1., sh)) * cav + vec3(1., .96, .9) * spec * sh;
  col += base * .12 * (1. - dif);                                  // light scattered inside the cream
  col *= mix(vec3(.94, .9, .86), vec3(1.05, 1.02, .98), vUv.x);    // warm falloff away from the light
  col *= 1. - .35 * pow(length(vUv - vec2(.42, .5)) * 1.1, 2.5);   // vignette
  gl_FragColor = vec4(pow(col, vec3(.95)), 1.);
}`;

let gl, prog, cv, U;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function init() {
  cv = document.createElement("canvas");
  gl = cv.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
  if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  U = (n) => gl.getUniformLocation(prog, n);
  return true;
}

/* look: { mode, base, rib, inc, incAmt, incSize, speck, speckCol }, returns a blob URL of a JPEG (or null without WebGL) */
export function render(look, w, h, { seed = 1, scale = 3.2 } = {}) {
  if (!gl && !init()) return Promise.resolve(null);
  cv.width = w; cv.height = h; gl.viewport(0, 0, w, h);
  const mode = { roll: 1, crepe: 2 }[look.mode] ?? 0;
  gl.uniform2f(U("uRes"), w, h); gl.uniform1f(U("uSeed"), seed); gl.uniform1f(U("uMode"), mode); gl.uniform1f(U("uScale"), scale);
  gl.uniform3fv(U("uA"), hex(look.base)); gl.uniform3fv(U("uB"), hex(look.rib ?? look.base)); gl.uniform3fv(U("uC"), hex(look.inc ?? look.base)); gl.uniform3fv(U("uS"), hex(look.speckCol ?? look.base));
  gl.uniform1f(U("uRib"), look.rib ? 1 : 0); gl.uniform1f(U("uInc"), look.inc ? (look.incAmt ?? .2) : 0); gl.uniform1f(U("uIncSize"), look.incSize ?? .2); gl.uniform1f(U("uSpeck"), look.speck ?? 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return new Promise((ok) => cv.toBlob((b) => ok(b && URL.createObjectURL(b)), "image/jpeg", .9));
}
