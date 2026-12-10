/* WebGL2 renderer for the drink stages. Nothing here is a picture of liquid: ribbons and drops are shaded
   per pixel like glossy liquid (thickness colour, studio highlights, flowing ripples, seeds or grain),
   so they can bend, stretch, thin out and break up freely.
   - ribbon(): a liquid rope along a path, given as points { x, y, z, r, s } in canvas CSS px (s = arc length)
   - drops(): drops stretched a little along their velocity
   - sprite(): an image (ice, empty glass walls), optionally tinted by the liquid it sits in
   - glass(): the filled-glass photo, shown below a moving liquid surface with waves, swirl and plumes
   z decides the side: side -1 draws only what is behind the glass/cup, +1 only what is in front, 0 all. */

const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+1.),f.x), f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }`;

const SHADE = `
uniform vec3 u_deep, u_thin;
uniform float u_gloss, u_kind, u_sss, u_t;
uniform vec3 u_env;   // colour of the surroundings, seen at grazing angles
// n: surface normal (screen space, y down, z to viewer); th: 0 at the edge, 1 in the thick middle; q: surface coords in px
vec3 shade(vec3 n, float th, vec2 q){
  vec3 L=normalize(vec3(-.45,-.8,.5));
  float dif=max(dot(n,L),0.);
  vec3 col=mix(u_thin,u_deep,pow(th,.55));
  if(u_kind<.5){                        // strawberry: seeds and pulp
    vec2 g=q/4.2, id=floor(g), f=fract(g)-.5;
    vec2 o=vec2(h21(id),h21(id+7.1))-.5;
    float seed=smoothstep(.17,.07,length(f-o*.55))*step(.9,h21(id+3.3));
    col*= .93+.12*vn(q/6.);
    col=mix(col,vec3(.98,.78,.35),seed*th*.55);                       // small golden seeds
    col=mix(col,vec3(.3,.02,.03),smoothstep(.6,.85,vn(q*vec2(.08,.3)+11.))*.25*th);
  } else if(u_kind<1.5){                // milk: creamy, almost no texture
    col*= .97+.05*vn(q/14.);
  } else if(u_kind<2.5){                // matcha: fine powder grain
    col*= .9+.2*vn(q/2.6);
    col=mix(col,col*1.25,smoothstep(.55,.8,vn(q/11.))*.35);
  } else {                              // espresso: crema streaks
    col=mix(col,u_thin*1.15,smoothstep(.5,.85,vn(vec2(q.x/30.,q.y/5.)))*.35*(1.-th));
  }
  vec3 sh=col*(.38+.75*dif);
  sh=mix(sh,col*(.8+.24*dif)-vec3(.1,.08,.04)*(1.-dif)*(1.-th*.5),u_sss);   // milk scatters light inside, cool shade
  vec3 H=normalize(L+vec3(0,0,1));
  float sp=pow(max(dot(n,H),0.),140.)*1.3+pow(max(dot(n,H),0.),14.)*.1;
  vec3 r=reflect(vec3(0,0,-1),n);
  float box=smoothstep(.2,.62,-r.y)*smoothstep(.7,.2,abs(r.x+.3));      // softbox above-left
  float box2=smoothstep(.45,.8,r.x)*smoothstep(.4,0.,abs(r.y+.05))*.5;  // window on the right
  float rim=pow(1.-max(n.z,0.),2.6);
  return sh+u_gloss*(sp+box*.3+box2*.2)+rim*u_gloss*(.08+u_env*.25);
}`;

const CLIP = `
uniform float u_side, u_floor, u_useEll, u_alpha, u_dpr;
uniform vec4 u_ell, u_box;   // cup opening (cx,cy,rx,ry); box: only inside x0..x1 below y0 (glass inner)
bool clipped(vec2 px, float z){
  if(u_side*z<0. || (u_side!=0. && z==0. && u_side<0.)) return true;
  if(px.y>u_floor) return true;
  if(u_useEll>.5 && px.y>u_ell.y-u_ell.w){ vec2 d=(px-u_ell.xy)/u_ell.zw; if(dot(d,d)>1.) return true; }
  if(u_box.w>.5 && px.y>u_box.z && (px.x<u_box.x || px.x>u_box.y)) return true;
  return false;
}`;

// ropes and drops are chains of capsules (two round ends joined by a cone) drawn with depth: neighbours share
// their end circles, so the union is one smooth tube that bends as sharply as it likes without folding,
// and the normal is exact everywhere, round ends included. A drop is a single capsule stretched along its speed.
const CAP_VS = `#version 300 es
in vec2 a_c; in vec4 a_A; in vec4 a_B; in vec4 a_S; in vec4 a_T;   // corner; ends A, B: x, y, r (device px), z; sA, sB, kind; smooth tangents at A and B
uniform vec2 u_res;
out vec2 v_px; flat out vec4 v_A, v_B, v_S, v_T;
void main(){
  vec2 ab=a_B.xy-a_A.xy; float L=length(ab); vec2 d=L>.001?ab/L:vec2(0,1), pp=vec2(-d.y,d.x);
  float R=max(a_A.z,a_B.z)+1.;
  vec2 p=a_A.xy+d*mix(-R,L+R,a_c.x*.5+.5)+pp*a_c.y*R;
  v_px=p; v_A=a_A; v_B=a_B; v_S=a_S; v_T=a_T;
  gl_Position=vec4(p/u_res*2.-1.,0,1); gl_Position.y=-gl_Position.y;
}`;

const CAP_FS = `#version 300 es
precision highp float;
${NOISE}${SHADE}${CLIP}
uniform float u_sMin, u_sMax, u_flow;
in vec2 v_px; flat in vec4 v_A, v_B, v_S, v_T;
out vec4 o;
void main(){
  vec2 ab=v_B.xy-v_A.xy; float L2=max(dot(ab,ab),1e-4);
  float tu=dot(v_px-v_A.xy,ab)/L2, t=clamp(tu,0.,1.);
  float over=abs(tu-t)*sqrt(L2)/u_dpr;            // how far into a round end (CSS px)
  vec2 dv=v_px-(v_A.xy+ab*t); float r=mix(v_A.z,v_B.z,t), d=length(dv);
  float s=mix(v_S.x,v_S.y,t), z=mix(v_A.w,v_B.w,t);
  bool rope=v_S.w>=0.;
  float sheet=rope?mix(v_S.w,v_S.z,t):0.;          // 1 = the rope opens into a thin, torn sheet (its leading edge)
  if(d>r || s<u_sMin || s>u_sMax || clipped(v_px,z)) discard;
  if(sheet>.01 && d/r>1.-sheet*.4*vn(vec2(s*.022,atan(dv.y,dv.x)*1.6)+u_t*1.5)) discard;
  float l=d/r, a=1.-smoothstep(1.-1.5/r,1.,l), nz=sqrt(max(0.,1.-l*l)), rc=r/u_dpr;
  // shading follows the smooth tangent, so neighbouring segments join without a crease
  vec2 ax=normalize(mix(v_T.xy,v_T.zw,t)+vec2(1e-5,0.)), pp=vec2(-ax.y,ax.x), dir=d>.0001?dv/d:vec2(0);
  float across=clamp(dot(dv,pp)/r,-1.,1.);
  vec2 q=vec2(s-(rope?u_t*u_flow:0.),across*rc);
  vec3 n=vec3(dir*l,nz);
  if(rope){                                        // rope: ripples stretched along the flow, slightly flattened sheet
    float w1=vn(vec2(q.x*.006,across*1.3))-.5, w2=vn(vec2(q.x*.03,across*3.)+3.)-.5;
    n=vec3((dir*l*.8+pp*(w1*.6+w2*.16)+ax*w2*.2)*(1.-.65*sheet),nz);
  }
  n=normalize(n+vec3(0,0,.001));
  // nearer surfaces win; soft edge pixels sit at the very back so they never hide a neighbour
  // round ends sit back, so where a neighbour's tube covers the same pixel the tube wins (no rings)
  gl_FragDepth=a>.99?clamp(.5-(z+nz*rc-over*6.)/5000.,0.,.998):.999;
  o=vec4(shade(n,nz*(1.-.7*sheet),q),1.)*a*u_alpha;
}`;

const IMG_VS = `#version 300 es
in vec2 a_c;
uniform vec2 u_res, u_ctr, u_half; uniform float u_rot; uniform vec4 u_uv;
out vec2 v_uv, v_px;
void main(){
  vec2 l=a_c*u_half; float c=cos(u_rot), s=sin(u_rot);
  vec2 p=u_ctr+vec2(c*l.x-s*l.y,s*l.x+c*l.y);
  v_uv=mix(u_uv.xy,u_uv.zw,a_c*.5+.5); v_px=p;
  gl_Position=vec4(p/u_res*2.-1.,0,1); gl_Position.y=-gl_Position.y;
}`;

// mode 0: plain image (optionally tinted under u_lev by the glass photo); 1: filled glass; 2: empty-glass walls above the surface
const IMG_FS = `#version 300 es
precision highp float;
${NOISE}
uniform sampler2D u_tex, u_tex2;
uniform float u_mode, u_alpha, u_t, u_lev, u_tint;
uniform vec4 u_g;            // glass photo rect in canvas px (x, y, w, h)
uniform float u_level, u_amp, u_ix, u_turb, u_plume, u_plumeY, u_pdepth, u_base;
in vec2 v_uv, v_px;
out vec4 o;
const vec2 F=vec2(928.,1152.);
void main(){
  if(u_mode>2.5){                       // steam: soft wisps rising and curling
    vec2 p=v_uv; float y=1.-p.y;
    float x=p.x+.07*sin(y*5.+u_t*.9)+.05*sin(y*11.-u_t*1.3);
    float n=fbm(vec2(x*3.2,y*2.2-u_t*.45))*fbm(vec2(x*6.+3.,y*3.-u_t*.7));
    float colm=exp(-pow((x-.5)/(.12+.18*y),2.));
    float a=smoothstep(.16,.42,n)*colm*smoothstep(0.,.15,y)*(1.-smoothstep(.55,1.,y));
    o=vec4(vec3(1.),1.)*a*.5*u_alpha; return;
  }
  if(u_mode<.5){
    vec4 c=texture(u_tex,v_uv);
    if(u_tint>0. && v_px.y>u_lev){
      vec4 l=texture(u_tex2,(v_px-u_g.xy)/u_g.zw);
      float k=smoothstep(0.,18.,v_px.y-u_lev)*u_tint;
      c.rgb=mix(c.rgb,(l.rgb*.85+c.rgb*.35)*c.a,k); c*=1.-k*.2;
    }
    o=c*u_alpha; return;
  }
  vec2 P=v_uv*F;
  float half_=mix(141.,128.,clamp((P.y-406.)/552.,0.,1.));
  float e=clamp((P.x-463.5)/half_,-1.,1.), ew=sqrt(1.-e*e);
  float dx=P.x-u_ix;
  float wave=u_amp*(sin(dx*.085-u_t*13.)*exp(-abs(dx)/80.)+.4*sin(P.x*.045+u_t*7.))-u_amp*1.6*exp(-dx*dx/500.);
  float Lv=u_level+wave, back=Lv-5.*ew, front=Lv+5.*ew;
  vec4 empty=texture(u_tex2,v_uv);
  if(u_mode>1.5){ o=empty*u_alpha*(1.-smoothstep(back-3.,back+1.,P.y)); return; }
  bool liquid=u_level<u_base-1.;
  if(!liquid || P.y<back){ o=empty*u_alpha; return; }
  vec4 base=texture(u_tex,v_uv);
  if(P.y>u_base+2.){ o=base*u_alpha; return; }          // the glass foot
  float depth=P.y-Lv;
  float wk=smoothstep(.98,.84,abs(e));
  vec2 fl=vec2(fbm(P*.016+vec2(0.,-u_t*1.4)),fbm(P*.016+vec2(5.2,1.3-u_t*1.2)))-.5;
  vec2 Q=P+fl*u_turb*exp(-depth/240.)*wk*80.;
  vec4 c=texture(u_tex,Q/F);
  if(u_plume>0.){                                     // the new liquid sinks in tendrils into the layer below
    float px=P.x-u_ix, sp=18.+depth*.42;
    float col=exp(-px*px/(2.*sp*sp));
    float n=fbm(vec2(P.x*.028,P.y*.02-u_t*.9)+fl*2.4);
    float m=smoothstep(.42,.72,n*col*1.7)*u_plume*smoothstep(u_pdepth,u_pdepth*.55,depth)*wk;
    vec4 pc=texture(u_tex,vec2(Q.x+(n-.5)*30.,u_plumeY+(n-.5)*50.)/F);
    c=mix(c,pc,m);
  }
  if(P.y<front){                                      // the surface, seen from slightly above
    vec4 s=texture(u_tex,vec2(P.x+fl.x*20.,u_level+16.)/F);
    float hl=pow(1.-abs(e+.35),6.)*.18;
    c=vec4(min(s.rgb*1.1+(.05+hl)*s.a,vec3(s.a)),s.a);
  }
  c.rgb+=exp(-pow((P.y-front)/1.4,2.))*.32*wk*c.a; // meniscus
  o=c*u_alpha;
}`;

export function createFluid(canvas) {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false, depth: true });
  if (!gl) return null; // shortcut: no WebGL2 -> the scene shows its finished photo, no liquids
  const program = (vs, fs) => {
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const U = new Proxy({}, { get: (c, n) => (n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n))) });
    return { p, U, a: (n) => gl.getAttribLocation(p, n) };
  };
  const S = program(CAP_VS, CAP_FS), I = program(IMG_VS, IMG_FS);

  // quad corners shared by capsules and images
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const sVao = gl.createVertexArray(), sBuf = gl.createBuffer();
  gl.bindVertexArray(sVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  let l = S.a("a_c"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, sBuf);
  for (const [n, off] of [["a_A", 0], ["a_B", 16], ["a_S", 32], ["a_T", 48]]) { l = S.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 64, off); gl.vertexAttribDivisor(l, 1); }
  const iVao = gl.createVertexArray();
  gl.bindVertexArray(iVao); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  l = I.a("a_c"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);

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

  let dpr = 1, W = 1, H = 1, T = 0, env = [0.6, 0.7, 0.45];
  const material = (P, m) => {
    gl.uniform3fv(P.U.u_deep, m.deep); gl.uniform3fv(P.U.u_thin, m.thin);
    gl.uniform1f(P.U.u_gloss, m.gloss); gl.uniform1f(P.U.u_kind, m.kind); gl.uniform1f(P.U.u_sss, m.sss || 0);
    gl.uniform3fv(P.U.u_env, env);
  };
  const clip = (P, o) => {
    gl.uniform1f(P.U.u_side, o.side || 0);
    gl.uniform1f(P.U.u_floor, o.floor != null ? o.floor * dpr : 1e9);
    gl.uniform1f(P.U.u_useEll, o.ell ? 1 : 0);
    if (o.ell) gl.uniform4f(P.U.u_ell, ...o.ell.map((v) => v * dpr));
    gl.uniform4f(P.U.u_box, ...(o.box ? [o.box[0] * dpr, o.box[1] * dpr, o.box[2] * dpr, 1] : [0, 0, 0, 0]));
    gl.uniform1f(P.U.u_alpha, o.alpha ?? 1);
    gl.uniform1f(P.U.u_t, T); gl.uniform1f(P.U.u_dpr, dpr);
  };
  const use = (P, vao) => { gl.useProgram(P.p); gl.bindVertexArray(vao); gl.uniform2f(P.U.u_res, W, H); };
  const inst = new Float32Array(16 * 1500);
  const capsules = (n, o) => {
    use(S, sVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, sBuf);
    gl.bufferData(gl.ARRAY_BUFFER, inst.subarray(0, n * 16), gl.DYNAMIC_DRAW);
    material(S, o.mat); clip(S, o);
    gl.uniform1f(S.U.u_flow, o.mat.flow ?? 200);
    gl.uniform1f(S.U.u_sMin, o.sMin ?? -1e9); gl.uniform1f(S.U.u_sMax, o.sMax ?? 1e9);
    gl.enable(gl.DEPTH_TEST);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.disable(gl.DEPTH_TEST);
  };

  return {
    begin(t, surroundings) {
      T = t;
      if (surroundings) env = surroundings;
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = Math.round(canvas.clientWidth * dpr); H = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.depthFunc(gl.LEQUAL);
    },
    /* pts: [{x,y,z,r,s,sheet}] along the rope (CSS px), o: { mat, side, sMin, sMax, floor, ell, box, alpha } */
    ribbon(pts, o) {
      const keep = [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = keep.at(-1);
        if (q && i < pts.length - 1 && Math.hypot(p.x - q.x, p.y - q.y) < Math.max(2, Math.min(p.r, q.r) * 0.5)) continue;
        keep.push(p);
      }
      // smooth tangent per point, from neighbours a few points away
      const tan = keep.map((p, i) => {
        const a = keep[Math.max(0, i - 2)], b = keep[Math.min(keep.length - 1, i + 2)];
        const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
        return [tx / l, ty / l];
      });
      let n = 0;
      for (let i = 1; i < keep.length && n < 1500; i++) {
        const a = keep[i - 1], b = keep[i];
        if (a.r <= 0.3 && b.r <= 0.3) continue;
        inst.set([a.x * dpr, a.y * dpr, a.r * dpr, a.z, b.x * dpr, b.y * dpr, b.r * dpr, b.z, a.s, b.s, b.sheet || 0, a.sheet || 0, ...tan[i - 1], ...tan[i]], n++ * 16);
      }
      if (n) capsules(n, o);
    },
    /* list: [{x,y,r,z,vx,vy}] CSS px and px/s; drops stretch a little along their speed */
    drops(list, o) {
      const n = Math.min(list.length, 1500);
      for (let i = 0; i < n; i++) {
        const d = list[i], sp = Math.hypot(d.vx, d.vy) || 1, e = d.r * Math.min(sp * 0.0006, 0.6) / sp;
        const tx = d.vx / sp, ty = d.vy / sp;
        inst.set([(d.x - d.vx * e) * dpr, (d.y - d.vy * e) * dpr, d.r * dpr, d.z, (d.x + d.vx * e) * dpr, (d.y + d.vy * e) * dpr, d.r * 0.85 * dpr, d.z, i * 37.7, i * 37.7, 0, -1, tx, ty, tx, ty], i * 16);
      }
      if (n) capsules(n, o);
    },
    /* o: { x, y, w, h, rot, alpha, mode, img2, lev, tint, g:[x,y,w,h], uv:[u0,v0,u1,v1], glass uniforms } (CSS px, centre) */
    sprite(img, o) {
      const t = tex(img), t2 = o.img2 ? tex(o.img2) : t;
      if (!t || !t2 || (o.alpha ?? 1) <= 0) return;
      use(I, iVao);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t2); gl.uniform1i(I.U.u_tex2, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(I.U.u_tex, 0);
      gl.uniform2f(I.U.u_ctr, o.x * dpr, o.y * dpr); gl.uniform2f(I.U.u_half, (o.w / 2) * dpr, (o.h / 2) * dpr);
      gl.uniform1f(I.U.u_rot, o.rot || 0); gl.uniform1f(I.U.u_alpha, o.alpha ?? 1);
      gl.uniform4fv(I.U.u_uv, o.uv || [0, 0, 1, 1]);
      gl.uniform1f(I.U.u_mode, o.mode || 0); gl.uniform1f(I.U.u_t, o.time ?? T);
      gl.uniform1f(I.U.u_lev, (o.lev ?? 1e9) * dpr); gl.uniform1f(I.U.u_tint, o.tint || 0);
      if (o.g) gl.uniform4f(I.U.u_g, ...o.g.map((v) => v * dpr));
      for (const k of ["level", "amp", "ix", "turb", "plume", "plumeY", "pdepth", "base"]) gl.uniform1f(I.U["u_" + k], o[k] ?? 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
