/* WebGL layer for liquids. Photos of splashes and pour streams are drawn on a deforming mesh, so they move
   like liquid instead of sliding around as rigid pictures:
   - splash: travelling waves run through it in flight; when it reaches the opening it drains in, lowest part first
   - stream: the head falls in with gravity, waves run down the stream, the tail lets go at the end
   Fragments can be hidden below a liquid surface (glass) or outside a cup opening (cup), see `clip`. */

const VS = `#version 300 es
in vec2 a_uv;
uniform vec2 u_res;
uniform mat3 u_m;          // splash: image px (centred) -> canvas px
uniform vec2 u_size;       // splash image size in canvas px
uniform float u_t, u_wob, u_drain, u_mode;
uniform vec2 u_mouth;
uniform vec4 u_stream;     // top y, bottom y, x, width (canvas px)
out vec2 v_uv; out vec2 v_px; out float v_k;
void main() {
  vec2 uv = a_uv; vec2 p; float k = 0.0;
  if (u_mode < 0.5) {
    vec2 l = (uv - 0.5) * u_size;
    float w = u_wob * u_size.x * 0.03;
    l += w * vec2(sin(uv.y * 9.0 + u_t * 6.0 + uv.x * 3.0), sin(uv.x * 7.0 - u_t * 5.0 + uv.y * 4.0));
    l.x *= 1.0 + 0.06 * u_wob * sin(u_t * 7.0 + uv.y * 5.0);
    p = (u_m * vec3(l, 1.0)).xy;
    // drain: from the lower end upwards the liquid is pulled into a narrowing funnel above the opening
    float edge = 1.15 - u_drain * 1.5;
    k = smoothstep(edge, edge + 0.35, uv.y);
    vec2 into = u_mouth + vec2((uv.x - 0.5) * u_size.x * 0.12 * (1.0 - k), -u_size.y * 0.05 * (1.0 - k));
    p = mix(p, into, k * k * (3.0 - 2.0 * k));
  } else {
    float y = mix(u_stream.x, u_stream.y, uv.y);
    float top = 1.0 - uv.y;
    float sway = sin(uv.y * 8.0 - u_t * 10.0) * 2.5 * top + sin(u_t * 2.3) * 5.0 * top * top;
    p = vec2(u_stream.z + (uv.x - 0.5) * u_stream.w + sway, y);
  }
  v_uv = uv; v_px = p; v_k = k;
  gl_Position = vec4(p / u_res * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y = -gl_Position.y;
}`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
uniform float u_alpha, u_mode, u_t, u_head, u_tail, u_floor, u_useEll;
uniform vec4 u_ell;        // cup opening: cx, cy, rx, ry (canvas px)
in vec2 v_uv; in vec2 v_px; in float v_k;
out vec4 o;
void main() {
  vec4 c = texture(u_tex, v_uv);
  if (u_mode > 0.5) {
    c *= smoothstep(u_tail - 0.02, u_tail, v_uv.y) * (1.0 - smoothstep(u_head, u_head + 0.02, v_uv.y));
    float band = pow(0.5 + 0.5 * sin(v_uv.y * 38.0 - u_t * 16.0), 10.0) * 0.16;  // light running down the stream
    c.rgb += band * c.a;
  }
  if (u_useEll > 0.5 && v_px.y > u_ell.y - u_ell.w) {
    vec2 d = (v_px - u_ell.xy) / u_ell.zw;
    if (dot(d, d) > 1.0) discard;     // behind the cup wall
  }
  if (v_px.y > u_floor) discard;      // under the liquid surface
  o = c * u_alpha * (1.0 - 0.35 * v_k);
}`;

export function createLiquid(canvas) {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return null; // shortcut: no WebGL2 -> no liquids drawn, rest of the scene still plays
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const U = {};
  for (const n of ["u_res", "u_m", "u_size", "u_t", "u_wob", "u_drain", "u_mode", "u_mouth", "u_stream", "u_alpha", "u_head", "u_tail", "u_floor", "u_useEll", "u_ell", "u_tex"]) U[n] = gl.getUniformLocation(prog, n);

  // one grid mesh for everything
  const NX = 24, NY = 64, uv = [], idx = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) uv.push(i / NX, j / NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a_uv");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const textures = new Map();
  const tex = (img) => {
    if (textures.has(img)) return textures.get(img);
    if (!img.complete || !img.naturalWidth) return null;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    textures.set(img, t);
    return t;
  };

  let dpr = 1;
  return {
    begin() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.u_res, w, h);
    },
    /* all lengths in CSS px of the canvas
       splash: { img, x, y, w, rot, wob, drain, mouth:[x,y], t, alpha, clip }
       stream: { img, top, bottom, x, w, head, tail, t, alpha, clip }
       clip: { floor } and/or { ell:[cx,cy,rx,ry] } */
    draw(p) {
      const t = tex(p.img);
      if (!t || p.alpha <= 0) return;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1f(U.u_t, p.t);
      gl.uniform1f(U.u_alpha, p.alpha);
      const clip = p.clip || {};
      gl.uniform1f(U.u_floor, clip.floor != null ? clip.floor * dpr : 1e9);
      gl.uniform1f(U.u_useEll, clip.ell ? 1 : 0);
      if (clip.ell) gl.uniform4f(U.u_ell, ...clip.ell.map((v) => v * dpr));
      if (p.stream) {
        gl.uniform1f(U.u_mode, 1);
        gl.uniform4f(U.u_stream, p.top * dpr, p.bottom * dpr, p.x * dpr, p.w * dpr);
        gl.uniform1f(U.u_head, p.head); gl.uniform1f(U.u_tail, p.tail);
      } else {
        const h = p.w * p.img.naturalHeight / p.img.naturalWidth;
        const c = Math.cos(p.rot), s = Math.sin(p.rot);
        gl.uniform1f(U.u_mode, 0);
        gl.uniformMatrix3fv(U.u_m, false, [c, s, 0, -s, c, 0, p.x * dpr, p.y * dpr, 1]);
        gl.uniform2f(U.u_size, p.w * dpr, h * dpr);
        gl.uniform1f(U.u_wob, p.wob); gl.uniform1f(U.u_drain, p.drain);
        gl.uniform2f(U.u_mouth, p.mouth[0] * dpr, p.mouth[1] * dpr);
        gl.uniform1f(U.u_head, 1); gl.uniform1f(U.u_tail, 0);
      }
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    },
  };
}
