/* grain.js：金粉エンジン（WebGL2、ライブラリなし）
   たくさんの粒を、形A → 形B へ動かして描く。
   1. 粒を HDR の画面に描く  2. 床の映り込みを小さく描く  3. 光のにじみを作る  4. 漆の背景と合成する */
(() => {
  "use strict";
  const COMMON = `#version 300 es
precision highp float;`;

  const POINT_VS = COMMON + `
layout(location=0) in vec4 aA;    // 形A の位置 xyz と 素材 w（整数部=素材, 小数部=明るさ）
layout(location=1) in vec4 aB;    // 形B
layout(location=2) in vec4 aSeed; // 粒ごとの乱数。w は「しずく」の位相（0なら しずくではない）
uniform float uMix, uTime, uAspect, uPx, uSize, uZoom, uFloor, uMirror, uDrip, uCalm, uD;
uniform vec2 uRot, uOff; uniform vec3 uCenter; uniform vec4 uPtr, uWave;
out vec3 vCol; out float vAlpha;

vec3 flow(vec3 p, float t){
  return vec3(sin(p.y*3.1+t*.7)+sin(p.z*4.7-t*.5), sin(p.x*2.7-t*.6)+cos(p.z*3.9+t*.4), sin(p.x*3.3+t*.5)+cos(p.y*4.1-t*.7))*.5;
}
vec3 matColor(float m, float g, vec3 n, vec3 p){
  if(m<.5)  return mix(vec3(.36,.17,.045), vec3(.90,.58,.20), .45+.4*n.y) + vec3(1.5,1.15,.62)*g;          // 金
  if(m<1.5){ float h=n.x*.55+n.y*.35+p.x*.5+p.y*.4+uTime*.03;                                                // 螺鈿（貝）
             vec3 c=.5+.5*cos(6.2831*(h+vec3(0.,.33,.62)));
             return mix(vec3(.30,.70,.68), c, .42)*.95 + vec3(1.1,1.35,1.3)*g; }
  if(m<2.5) return mix(vec3(.42,.05,.03), vec3(.98,.22,.12), .5+.4*n.y) + vec3(1.2,.55,.4)*g;                // 朱
  if(m<3.5) return mix(vec3(.30,.31,.34), vec3(.78,.80,.84), .5+.4*n.y) + vec3(1.2)*g;                       // 銀
  return mix(vec3(.62,.47,.26), vec3(1.,.88,.62), .5+.4*n.y) + vec3(1.3,1.1,.8)*g;                           // 白金
}
void main(){
  float d = aSeed.x*.42 + (aB.x*.5+.5)*.10;
  float t = clamp((uMix*1.55 - d)/1.0, 0., 1.); t = t*t*t*(t*(t*6.-15.)+10.);
  vec3 a=aA.xyz, b=aB.xyz;
  float drip = 0.;
  if(aSeed.w>0. && uDrip>0.){                       // しずく：ふくらむ → 落ちる
    float f = fract(uTime*(.16+.05*aSeed.z)+aSeed.w);
    float k = clamp((f-.42)/.42,0.,1.);
    float fall = k*k;
    a.y = mix(a.y, uFloor, fall); a.xz += (aSeed.xy-.5)*mix(.010,.004,k);
    a.y += (aSeed.y-.5)*.05*k*(1.-k)*4.;
    if(f>.84){ float s=(f-.84)/.16; float ang=aSeed.x*6.2831; a.xz+=vec2(cos(ang),sin(ang))*s*.13*(.3+aSeed.y); a.y=uFloor+sin(s*3.14)*.05*aSeed.z; drip=s; }
  }
  vec3 p = mix(a,b,t);
  float mid = sin(3.14159*t)*(1.-uCalm);
  p += flow(p*1.6+aSeed.xyz*1.7, uTime)*mid*(.22+.5*aSeed.y);
  p.y -= mid*.10*aSeed.z;
  p += flow(p*4.+aSeed.xyz*6., uTime*1.3)*.0022*(1.-uCalm);
  // 指でなでると散る
  vec2 dp = p.xy-uPtr.xy; float r2=dot(dp,dp);
  float push = uPtr.z*exp(-r2*42.);
  p.xy += (normalize(dp+1e-4)*.55+vec2(-dp.y,dp.x)*3.)*push*(.35+aSeed.x)*.16; p.z += push*(aSeed.y-.3)*.35;
  // クリックの波
  float wr=length(p.xy-uWave.xy)-uWave.z; float w=uWave.w*exp(-wr*wr*60.); p.z+=w*.22; p.y+=w*.03*aSeed.x;

  float mA=floor(aA.w), mB=floor(aB.w), lA=fract(aA.w)*2., lB=fract(aB.w)*2.;
  vec3 n = normalize(aSeed.xyz-.5+vec3(0.,0.,.25));
  float sp = uTime*.35+aSeed.x*6.28;
  n = normalize(n+vec3(sin(sp),cos(sp*.8),0.)*.22*(1.-uCalm));
  vec3 L = normalize(vec3(uPtr.x*.55-.25+sin(uTime*.17)*.3, .75+uPtr.y*.2, .75));
  float g = pow(max(dot(n,L),0.),26.)*2.4;
  vec3 c = mix(matColor(mA,g,n,p)*lA, matColor(mB,g,n,p)*lB, t);

  if(uMirror>0.) p.y = 2.*uFloor-p.y;
  vec3 q = (p-uCenter)*uZoom;
  float cy=cos(uRot.x), sy=sin(uRot.x), cx=cos(uRot.y), sx=sin(uRot.y);
  q = vec3(cy*q.x+sy*q.z, q.y, -sy*q.x+cy*q.z);
  q = vec3(q.x, cx*q.y-sx*q.z, sx*q.y+cx*q.z);
  float w4 = 1.-q.z/uD;
  gl_Position = vec4(q.x/uAspect+uOff.x*w4, q.y+uOff.y*w4, 0., w4);
  float flake = aSeed.z>.975 ? 2.1 : .65+aSeed.z*.75;
  gl_PointSize = max(1., uSize*uPx*flake*uZoom/w4*(uMirror>0.?1.7:1.));
  vAlpha = (1.-drip*drip)*smoothstep(.05,.4,w4);
  if(uMirror>0.) vAlpha *= .55*exp((p.y-uFloor)*2.6);
  vCol = c;
}`;
  const POINT_FS = COMMON + `
in vec3 vCol; in float vAlpha; out vec4 o;
void main(){ vec2 d=gl_PointCoord*2.-1.; float a=smoothstep(1.05,.45,dot(d,d))*vAlpha; if(a<.01) discard; o=vec4(vCol*a,a); }`;

  const QUAD_VS = COMMON + `
out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const BLUR_FS = COMMON + `
in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uDir; uniform float uCut;
void main(){ vec3 s=vec3(0.); float k[5]=float[5](.227,.194,.121,.054,.016);
  for(int i=-4;i<=4;i++){ vec3 c=texture(uT,v+uDir*float(i)*1.35).rgb; s+=max(c-uCut,0.)*k[abs(i)]; } o=vec4(s,1.); }`;
  const COMP_FS = COMMON + `
in vec2 v; out vec4 o; uniform sampler2D uS,uB1,uB2,uR; uniform float uTime,uAspect,uFloorY,uGlow,uCalm; uniform vec2 uLight; uniform vec4 uRip[4]; uniform vec3 uBase;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 q=(v*2.-1.)*vec2(uAspect,1.);
  float fy=uFloorY; bool floorA=q.y<fy;
  vec2 lp=vec2(uLight.x*uAspect,uLight.y);
  float glow=exp(-dot(q-lp,q-lp)*.55);
  vec3 bg=uBase*(.42+1.35*glow);
  bg+=vec3(.34,.10,.055)*pow(glow,3.)*.35;
  vec2 uv=v; float ring=0.;
  if(floorA){
    float dep=(fy-q.y)/(fy+1.+.0001);
    float persp=.22+dep*.9;
    for(int i=0;i<4;i++){ if(uRip[i].w<=0.) continue; vec2 c=uRip[i].xy; vec2 e=vec2(q.x-c.x,(q.y-c.y)/.30)/1.; float r=length(e)-uRip[i].z; ring+=uRip[i].w*sin(r*70.)*exp(-r*r*170.); }
    uv+=vec2(ring*.006,ring*.012)*(1.-uCalm);
    bg=uBase*(.20+.9*exp(-pow(q.x-lp.x,2.)*.8)*exp(-dep*2.2)) + vec3(.9,.55,.30)*max(ring,0.)*.045*(1.-uCalm);
    bg+=vec3(.55,.22,.10)*exp(-dep*26.)*.16*exp(-pow(q.x-lp.x,2.)*.5);
    vec3 refl=texture(uR,uv).rgb; bg+=refl*.62;
  }
  vec4 s=texture(uS,v); vec3 c=bg*(1.-s.a)+s.rgb;
  c+=(texture(uB1,uv).rgb*.42+texture(uB2,uv).rgb*.62)*uGlow;
  c*=1.-.32*pow(length(v-.5)*1.25,2.6);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  c=pow(clamp(c,0.,1.),vec3(.92));
  c+=(h(gl_FragCoord.xy+fract(uTime))-.5)/200.;
  o=vec4(c,1.);
}`;

  function make(canvas, opt = {}) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opt.keep });
    if (!gl) return null;
    const half = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    gl.getExtension("OES_texture_float_linear");
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[a] = gl.getUniformLocation(p, a); }
      return { p, u };
    };
    const P = prog(POINT_VS, POINT_FS), B = prog(QUAD_VS, BLUR_FS), C = prog(QUAD_VS, COMP_FS);
    const vao = gl.createVertexArray(), empty = gl.createVertexArray(), seedBuf = gl.createBuffer();
    let shapes = [], N = 0, W = 0, H = 0, T = {}, dpr = 1;

    function target(w, h) {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fb, w, h };
    }
    function resize(scale) {
      dpr = scale; const w = Math.max(2, Math.round(canvas.clientWidth * scale)), h = Math.max(2, Math.round(canvas.clientHeight * scale));
      if (w === W && h === H) return;
      W = canvas.width = w; H = canvas.height = h;
      for (const t of Object.values(T)) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
      const q = (n) => target(Math.max(2, W >> n), Math.max(2, H >> n));
      T = { s: target(W, H), r: q(1), a: q(2), b: q(2), c: q(3), d: q(3) };
    }
    function setShapes(list, seeds) {
      shapes.forEach((b) => gl.deleteBuffer(b));
      N = seeds.length / 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
      shapes = list.map((d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; });
    }
    const bindTex = (i, t, loc) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform1i(loc, i); };
    const quad = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : W, t ? t.h : H); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const blur = (src, dst, dx, dy, cut) => { gl.useProgram(B.p); bindTex(0, src, B.u.uT); gl.uniform2f(B.u.uDir, dx / src.w, dy / src.h); gl.uniform1f(B.u.uCut, cut); quad(dst); };

    /* s: {a,b,mix,time,zoom,center,rot,off,floor,size,drip,calm,ptr,wave,light,rip,base,glow,reflect} */
    function draw(s) {
      const asp = W / H;
      gl.bindVertexArray(vao);
      [[0, shapes[s.a]], [1, shapes[s.b]], [2, seedBuf]].forEach(([i, b]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); });
      gl.useProgram(P.p); const u = P.u;
      gl.uniform1f(u.uMix, s.mix); gl.uniform1f(u.uTime, s.time); gl.uniform1f(u.uAspect, asp); gl.uniform1f(u.uZoom, s.zoom); gl.uniform1f(u.uD, 3.4);
      gl.uniform1f(u.uFloor, s.floor); gl.uniform1f(u.uDrip, s.drip); gl.uniform1f(u.uCalm, s.calm); gl.uniform1f(u.uSize, s.size);
      gl.uniform2f(u.uRot, ...s.rot); gl.uniform2f(u.uOff, ...s.off); gl.uniform3f(u.uCenter, ...s.center); gl.uniform4f(u.uPtr, ...s.ptr); gl.uniform4f(u.uWave, ...s.wave);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
      const pass = (t, mirror, n) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(u.uMirror, mirror); gl.uniform1f(u.uPx, t.h / 2); gl.drawArrays(gl.POINTS, 0, n); };
      if (s.reflect) pass(T.r, 1, N >> 1);
      pass(T.s, 0, N);
      gl.disable(gl.BLEND);
      blur(T.s, T.a, 1.6, 0, .55); blur(T.a, T.b, 0, 1, 0);
      blur(T.b, T.c, 1.6, 0, 0); blur(T.c, T.d, 0, 2.2, 0); blur(T.d, T.c, 2.6, 0, 0); blur(T.c, T.d, 0, 2.6, 0);
      gl.useProgram(C.p); const c = C.u;
      bindTex(0, T.s, c.uS); bindTex(1, T.b, c.uB1); bindTex(2, T.d, c.uB2); bindTex(3, T.r, c.uR);
      gl.uniform1f(c.uTime, s.time % 100); gl.uniform1f(c.uAspect, asp); gl.uniform1f(c.uCalm, s.calm); gl.uniform1f(c.uGlow, s.glow);
      gl.uniform1f(c.uFloorY, s.reflect ? (s.floor - s.center[1]) * s.zoom + s.off[1] : -9);
      gl.uniform2f(c.uLight, ...s.light); gl.uniform3f(c.uBase, ...s.base); gl.uniform4fv(c.uRip, s.rip);
      quad(null);
    }
    /* 画面上の位置を求める（文字の札を粒に合わせるため。シェーダーと同じ計算） */
    function project(p, s) {
      const x = (p[0] - s.center[0]) * s.zoom, y = (p[1] - s.center[1]) * s.zoom, z = (p[2] - s.center[2]) * s.zoom;
      const cy = Math.cos(s.rot[0]), sy = Math.sin(s.rot[0]), cx = Math.cos(s.rot[1]), sx = Math.sin(s.rot[1]);
      const X = cy * x + sy * z, Z0 = -sy * x + cy * z, Y = cx * y - sx * Z0, Z = sx * y + cx * Z0, w = 1 - Z / 3.4, asp = W / H;
      return [((X / asp / w + s.off[0]) * .5 + .5) * canvas.clientWidth, (.5 - (Y / w + s.off[1]) * .5) * canvas.clientHeight];
    }
    return { gl, resize, setShapes, draw, project, get size() { return [W, H]; }, get dpr() { return dpr; } };
  }

  /* 毎回同じ形になる乱数 */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(n, R) { const o = new Uint32Array(n); for (let i = 0; i < n; i++) o[i] = i; for (let i = n - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0, t = o[i]; o[i] = o[j]; o[j] = t; } return o; }
  /* 文字を点の集まりにする */
  function glyph(text, font, px) {
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
    x.font = `${px}px ${font}`; const w = Math.ceil(x.measureText(text).width) + px * .1, h = Math.ceil(px * 1.25);
    c.width = w; c.height = h; x.font = `${px}px ${font}`; x.textBaseline = "middle"; x.textAlign = "center"; x.fillText(text, w / 2, h / 2);
    const d = x.getImageData(0, 0, w, h).data, pts = []; let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 120) { pts.push(i, j); x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
    const on = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 120;
    return { pts, box: [x0, y0, x1, y1], on };
  }
  window.Grain = { make, rng, shuffle, glyph };
})();
