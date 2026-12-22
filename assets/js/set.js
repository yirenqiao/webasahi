/* 舞台：スクロールで進む、全画面の場面。一編ごとに assets/scenes/ の描き方を読み込む。
   WebGL2、ライブラリなし。明るさは16ビット浮動小数で計算し、光のにじみを重ねてから画面の色にする。 */
(() => {
  "use strict";
  const DEF = {}, qs = new URLSearchParams(location.search), TEST = qs.has("scene");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches && !TEST;
  const base = document.currentScript.src.replace(/js\/set\.js.*/, "");
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- 行列 ---------- */
  const M = {
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
    persp(f, a, n, z) { const t = 1 / Math.tan(f / 2), o = new Float32Array(16); o[0] = t / a; o[5] = t; o[10] = (z + n) / (n - z); o[11] = -1; o[14] = 2 * z * n / (n - z); return o; },
    look(e, c, up = [0, 1, 0]) {
      const n = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const f = n([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), r = n(x(up, f)), u = x(f, r);
      return new Float32Array([r[0], u[0], f[0], 0, r[1], u[1], f[1], 0, r[2], u[2], f[2], 0, -d(r, e), -d(u, e), -d(f, e), 1]);
    },
  };

  /* ---------- どの場面でも使う式 ---------- */
  const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 h13(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
  const HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n", FV = HEAD + "out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0,1);}";

  function make(cv, sec, def) {
    const gl = cv.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance", preserveDrawingBuffer: TEST });
    if (!gl) return null;
    const hdr = !!gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
    const S = { gl, sec, M, clamp, mix, ss, NOISE, HEAD, hdr, t: 0, dt: 0, P: 0, u: 0, n: 1, m: { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, in: 0, down: false }, base, still, TEST, phone: innerWidth < 760 };
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    S.prog = (vs, fs, tf) => {
      const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, vs ? HEAD + vs : FV), b = sh(gl.FRAGMENT_SHADER, HEAD + fs); gl.attachShader(p, a); gl.attachShader(p, b);
      if (tf) gl.transformFeedbackVaryings(p, tf, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const e = (gl.getShaderInfoLog(a) || "") + (gl.getShaderInfoLog(b) || "") + gl.getProgramInfoLog(p); console.error("set", sec.dataset.scene, e); throw new Error(e); }
      const L = {}, l = (n) => n in L ? L[n] : L[n] = gl.getUniformLocation(p, n), o = { p,
        use() { gl.useProgram(p); return o; }, f(n, ...v) { const k = l(n); if (k) { const a = v.length === 1 && typeof v[0] !== "number" ? v[0] : v; gl["uniform" + a.length + "fv"](k, a); } return o; }, fv(n, c, a) { const k = l(n); if (k) gl["uniform" + c + "fv"](k, a); return o; }, i(n, v) { const k = l(n); if (k) gl.uniform1i(k, v); return o; }, m(n, v) { const k = l(n); if (k) gl.uniformMatrix4fv(k, false, v); return o; }, tex(n, t, u) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); return o.i(n, u); } };
      return o;
    };
    S.vao = (attrs, idx) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const a of attrs) { const b = a.buf || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (a.data) gl.bufferData(gl.ARRAY_BUFFER, a.data, a.dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); a.buf = b; gl.enableVertexAttribArray(a.loc); if (a.int) gl.vertexAttribIPointer(a.loc, a.n, a.type || gl.UNSIGNED_BYTE, a.stride || 0, a.off || 0); else gl.vertexAttribPointer(a.loc, a.n, a.type || gl.FLOAT, !!a.norm, a.stride || 0, a.off || 0); if (a.div) gl.vertexAttribDivisor(a.loc, a.div); } if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); } gl.bindVertexArray(null); return v; };
    const none = gl.createVertexArray();
    S.full = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    S.points = (n, mode = gl.POINTS) => { gl.bindVertexArray(none); gl.drawArrays(mode, 0, n); };
    S.none = none;
    S.tex = (src, o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, o.flip !== false); if (src.data && !o.img) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, o.ifmt || gl.RGBA, src.w, src.h, 0, o.fmt || gl.RGBA, o.type || gl.UNSIGNED_BYTE, src.data); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); const f = o.near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); const w = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.repeat === true ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; };
    S.fbo = (w, h, o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const F = o.f32 && hdr ? [gl.RGBA32F, gl.FLOAT] : hdr ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE]; gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, gl.RGBA, F[1], null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, o.near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, o.near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d; if (o.depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, d, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); if (d) gl.deleteRenderbuffer(d); } }; };
    S.to = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); };
    S.blend = (k) => { if (!k) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); if (k === "add") gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } };
    S.depth = (k, w = true) => { if (k) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST); gl.depthMask(w); };
    S.cam = (eye, at, fov = 40, up, n = .05, z = 400, shift) => { S.eye = eye; S.V = M.look(eye, at, up); S.PM = M.persp(fov * Math.PI / 180, S.w / S.h, n, z); S.shift = shift || [0, 0]; if (shift) { S.PM[8] = -shift[0]; S.PM[9] = -shift[1]; } S.VP = M.mul(S.PM, S.V); S.tan = Math.tan(fov * Math.PI / 360); return S.VP; };
    S.at = (x, y, z) => { const m = S.VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; };
    /* 画面から視線を作る（レイマーチング用） */
    S.RAY = `uniform vec3 uE,uT;uniform mat4 uV;uniform vec2 uS;vec3 ray(vec2 v){vec2 n=(v*2.-1.-uS)*uT.xy;return normalize(vec3(uV[0][0],uV[1][0],uV[2][0])*n.x+vec3(uV[0][1],uV[1][1],uV[2][1])*n.y-vec3(uV[0][2],uV[1][2],uV[2][2]));}\n`;
    S.ray = (p) => p.f("uE", S.eye).f("uT", S.tan * S.asp, S.tan, 0).m("uV", S.V).f("uS", S.shift);
    /* 光る線と、半透明の三角形 */
    const SG = new Float32Array(12 * 2600), sgb = gl.createBuffer(); let sgn = 0, sgp, sgv;
    S.seg = (a, b, w, c, al = 1) => { if (al < .004 || sgn >= 2600) return; SG.set([a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], al, w, 0], sgn++ * 12); };
    S.drawSegs = () => {
      if (!sgn) return; if (!sgp) { sgp = S.prog(`layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in vec4 c;layout(location=3) in vec2 w;uniform mat4 VP;uniform vec2 R;uniform float px;out vec4 vc;out vec2 q;void main(){vec4 A=VP*vec4(a,1.),B=VP*vec4(b,1.);if(A.w<.02&&B.w<.02){gl_Position=vec4(2,2,2,1);return;}if(A.w<.02)A=mix(B,A,(B.w-.02)/(B.w-A.w));if(B.w<.02)B=mix(A,B,(A.w-.02)/(A.w-B.w));vec2 p=A.xy/A.w*R,r=B.xy/B.w*R,d=r-p;float l=length(d);d=l>1e-4?d/l:vec2(1,0);vec2 n=vec2(-d.y,d.x);float W=(w.x*2.5+1.5)*px;int i=gl_VertexID;float s=(i&1)==0?-1.:1.,e=i<2?0.:1.;vec4 P=mix(A,B,e);P.xy+=(n*s*W+d*(e*2.-1.)*W*.5)/R*P.w;gl_Position=P;vc=c;q=vec2(s*W,w.x*px);}`, `in vec4 vc;in vec2 q;out vec4 o;void main(){float d=abs(q.x),k=smoothstep(q.y*.5+.8,q.y*.5-.6,d)+exp(-d*d/(q.y*q.y*1.1+1.))*.35;o=vec4(vc.rgb*vc.a*k,0.);}`); gl.bindVertexArray(sgv = gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, sgb); gl.bufferData(gl.ARRAY_BUFFER, SG.byteLength, gl.DYNAMIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 2, 40]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 48, o); gl.vertexAttribDivisor(l, 1); }); }
      gl.bindVertexArray(sgv); gl.bindBuffer(gl.ARRAY_BUFFER, sgb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, SG, 0, sgn * 12); S.blend("add"); sgp.use().m("VP", S.VP).f("R", S.w, S.h).f("px", S.px); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sgn); sgn = 0;
    };
    let trp, trv, trb; S.tris = (list) => { if (!list.length) return; if (!trp) { trp = S.prog(`layout(location=0) in vec3 a;layout(location=1) in vec4 c;uniform mat4 VP;out vec4 v;void main(){v=c;gl_Position=VP*vec4(a,1.);}`, `in vec4 v;out vec4 o;void main(){o=vec4(v.rgb*v.a,v.a);}`); trv = gl.createVertexArray(); trb = gl.createBuffer(); gl.bindVertexArray(trv); gl.bindBuffer(gl.ARRAY_BUFFER, trb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); } const d = new Float32Array(list.flatMap(([a, b, c, k, al]) => [a, b, c].flatMap((p) => [...p, ...k, al]))); gl.bindVertexArray(trv); gl.bindBuffer(gl.ARRAY_BUFFER, trb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); S.blend("over"); trp.use().m("VP", S.VP); gl.drawArrays(gl.TRIANGLES, 0, list.length * 3); };
    S.rng = (s) => () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
    S.bin = (f) => fetch(base + "data/" + f).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); });
    S.json = (f) => fetch(base + "data/" + f).then((r) => r.json());
    S.img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });

    /* 文字の札（HTML）：図の中の場所に合わせて置く */
    const labs = {}, hold = sec.querySelector(".set-labs");
    S.lab = (id, x, y, text, on, cls = "") => { let e = labs[id]; if (!e) { e = labs[id] = document.createElement("span"); e.className = "set-lab " + cls; hold.append(e); e._x = -9; } if (e._h !== text) { e.innerHTML = e._h = text; e._w = 0; } const o = clamp(on); if (e._o !== o) { e.style.opacity = e._o = o; e.style.visibility = o < .01 ? "hidden" : ""; } if (o > .01 && !e._w) e._w = e.offsetWidth || 1; const mid = cls === "mid", lo = mid ? e._w / 2 + 4 : -4, hi = S.cw - (mid ? e._w / 2 + 4 : e._w + 20); if (o > .01) e.style.transform = `translate(${clamp((x * .5 + .5) * S.cw, lo, Math.max(lo, hi)).toFixed(1)}px,${((.5 - y * .5) * S.ch).toFixed(1)}px)`; return e; };
    S.lab3 = (id, p, text, on, cls) => { const q = S.at(...p); return S.lab(id, q[0], q[1], text, q[2] > 0 ? on : 0, cls); };
    S.hud = sec.querySelector(".set-hud");
    S.num = (x) => Math.round(x).toLocaleString("en-US");

    /* 読者が動かす道具：物語のあと、同じ場面をそのまま動かす */
    const box = sec.querySelector(".ctl"), sayE = sec.querySelector(".set-play .say"), poke = () => { S.used = true; S.touched = S.t; S.wake?.(); }; S.v = {}; S.q = 0; S.used = false; S.touched = -9;
    S.range = (id, o) => { const w = document.createElement("label"), hi = o.max, lo = o.min; w.className = "rg" + (o.bg ? " rich" : ""); w.innerHTML = `<span class="rg-n">${o.label}</span><output class="rg-v"></output><span class="rg-t">${(o.ticks || []).map(([p, t]) => `<i class="${p === lo ? "tl" : p === hi ? "tr" : ""}" style="left:${((p - lo) / (hi - lo) * 100).toFixed(2)}%"><b>${t}</b></i>`).join("")}<em></em></span><input type="range" min="${lo}" max="${hi}" step="${o.step || "any"}" aria-label="${o.label}">`; const i = w.querySelector("input"), v = w.querySelector("output"), n = w.querySelector("em"), t = w.querySelector(".rg-t"); if (o.bg) t.style.backgroundImage = o.bg; const show = () => { const x = +i.value; S.v[id] = x; n.style.left = (x - lo) / (hi - lo) * 100 + "%"; const f = o.fmt ? o.fmt(x) : String(x); if (v._h !== f) { v.innerHTML = v._h = f; i.setAttribute("aria-valuetext", v.textContent); } }; i.addEventListener("input", () => { show(); poke(); o.on?.(S.v[id]); }); box?.append(w); const a = { el: w, set(x) { i.value = x; show(); }, bg(b) { t.style.backgroundImage = b; } }; a.set(o.val); return a; };
    S.pick = (id, label, names, val = 0, on) => { const w = document.createElement("div"); w.className = "pk"; w.setAttribute("role", "group"); w.setAttribute("aria-label", label); names.forEach((n, i) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = n; b.onclick = () => { a.set(i); poke(); on?.(i); }; w.append(b); }); box?.append(w); const a = { el: w, set(i) { S.v[id] = i; [...w.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); } }; a.set(val); return a; };
    S.flags = (id, label, names, val, on) => { const w = document.createElement("div"); w.className = "pk fl"; w.setAttribute("role", "group"); w.setAttribute("aria-label", label); S.v[id] = val.slice(); names.forEach((n, i) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = n; b.setAttribute("aria-pressed", String(!!val[i])); b.onclick = () => { S.v[id][i] = !S.v[id][i]; b.setAttribute("aria-pressed", String(S.v[id][i])); poke(); on?.(i); }; w.append(b); }); box?.append(w); return { el: w, set(v) { S.v[id] = v.slice(); [...w.children].forEach((b, k) => b.setAttribute("aria-pressed", String(!!v[k]))); } }; };
    S.act = (name, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "ac"; b.innerHTML = name; b.onclick = () => { poke(); fn(b); }; box?.append(b); return b; };
    S.say = (h) => { if (sayE && sayE._h !== h) { sayE.innerHTML = sayE._h = h; } };
    S.sray = (x, y) => { const n = [(x - S.shift[0]) * S.tan * S.asp, (y - S.shift[1]) * S.tan], V = S.V, d = [0, 1, 2].map((i) => V[i * 4] * n[0] + V[i * 4 + 1] * n[1] - V[i * 4 + 2]), l = Math.hypot(...d); return { o: S.eye, d: d.map((q) => q / l) }; };

    /* 仕上げ：光のにじみ */
    const dn = S.prog("", `in vec2 v;out vec4 o;uniform sampler2D T;uniform vec2 px;uniform float th;vec3 g(vec2 u){vec3 c=min(texture(T,u).rgb,vec3(24.));return c*max(0.,1.-th/(max(c.r,max(c.g,c.b))+1e-4));}
void main(){vec3 c=g(v)*4.+g(v+px*vec2(1,1))+g(v+px*vec2(-1,1))+g(v+px*vec2(1,-1))+g(v+px*vec2(-1,-1));o=vec4(c/8.,1);}`),
      up = S.prog("", `in vec2 v;out vec4 o;uniform sampler2D T;uniform vec2 px;uniform float k;void main(){vec3 c=texture(T,v+px*vec2(-2,0)).rgb+texture(T,v+px*vec2(2,0)).rgb+texture(T,v+px*vec2(0,2)).rgb+texture(T,v+px*vec2(0,-2)).rgb+2.*(texture(T,v+px).rgb+texture(T,v-px).rgb+texture(T,v+px*vec2(1,-1)).rgb+texture(T,v+px*vec2(-1,1)).rgb);o=vec4(c/12.*k,1);}`),
      fin = S.prog("", `in vec2 v;out vec4 o;uniform sampler2D T,B;uniform float b,ex,vg,tm,fade,t,mR,asp,side,vert;uniform vec3 wash,mk;uniform vec4 mc;uniform int mt;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float S(float a,float b,float x){float q=clamp((x-a)/(b-a),0.,1.);return q*q*(3.-2.*q);}
/* 表紙の写真の中の形から、この場面を開く。戻り値 x=見える量、y=縁の光 */
vec2 gate(vec2 u){float R=mR,e=S(0.,1.,R);vec2 q=(u-mc.xy)*vec2(asp,1.);float far=length(vec2(asp,1.))*1.05,d,l=length(q),a=atan(q.y,q.x);
if(mt==0){float w=mc.z*mix(.86,1.,S(0.,.12,R))*exp(log(far*1.25/max(mc.z,.01))*pow(e,1.6));d=(w-l)*S(0.,.03,R)-(1.-S(0.,.03,R));return vec2(S(-.004,.010+.10*e,d)*S(0.,.10,R),exp(-abs(d)*mix(60.,14.,e))*S(0.,.06,R)*S(1.,.72,R));}
if(mt==1){float w=pow(e,2.)*asp*.62+.004*S(0.,.1,R),x=abs(abs(q.x)-mix(mc.z,.0+asp*.31,e));float hh=mix(.18,1.3,S(.0,.45,R));d=min(w-x,(hh-abs(q.y))*.6);return vec2(S(-.002,.012,d),exp(-abs(d)*46.)*S(0.,.05,R)*S(1.,.7,R)*1.4);}
if(mt==2){float y=mix(-.12,1.16,e)+.030*sin(u.x*7.+R*11.)+.016*sin(u.x*17.-R*17.)+.03*(n2(vec2(u.x*6.,R*6.))-.5);d=y-u.y;return vec2(S(-.002,.006,d),(exp(-abs(d)*90.)+exp(-abs(d)*15.)*.3)*S(0.,.06,R)*S(1.,.9,R));}
if(mt==3){vec2 b=mix(mc.zw,vec2(asp,1.)*.56,pow(e,1.7)),c0=mix(mc.xy,vec2(.5),pow(e,1.4));float an=mk.x>9.?0.:0.;vec2 z=abs((u-c0)*vec2(asp,1.))-b+.02;d=.02-(length(max(z,0.))+min(max(z.x,z.y),0.));return vec2(S(-.002,.004,d)*S(0.,.12,R),exp(-abs(d)*40.)*S(0.,.08,R)*S(1.,.75,R)*.8);}
if(mt==4){float fold=n2(vec2(u.x*9.,1.))*.30+n2(vec2(u.x*31.,4.+R))*.10,y=1.12-e*1.75+fold*sin(3.1416*R)*1.3;d=u.y-y;return vec2(S(-.02,.09,d),(exp(-abs(d)*13.)*.7+S(.3,0.,d)*S(-.01,.0,d)*n2(vec2(u.x*70.,R*5.))*.6)*S(0.,.06,R)*S(1.,.8,R));}
if(mt==5){float x=dot(q+vec2(0.),normalize(vec2(1.,.28))),w=mix(-1.2*asp,1.3*asp,e);d=w-x+.02*sin(q.y*4.+R*4.);return vec2(S(-.001,.003,d),0.);}
if(mt==6){float g=n2(u*vec2(asp,1.)*7.)*.5+n2(u*vec2(asp,1.)*19.)*.3+n2(u*vec2(asp,1.)*47.)*.2;d=e*1.75-l*.55-g*.62-.08;return vec2(S(0.,.07,d),exp(-abs(d-.01)*34.)*S(0.,.05,R)*S(1.,.85,R)*1.3);}
if(mt==7){float k=2.0944,w=mc.z*exp(log(far*2.6/max(mc.z,.01))*pow(e,1.5));float aa=mod(a-1.5708+k*.5+mc.w*(1.-e),k)-k*.5;d=w*.5-l*cos(aa);return vec2(S(-.001,.004,d)*S(0.,.08,R),(exp(-abs(d)*70.)+exp(-abs(d)*12.)*.25)*S(0.,.05,R)*S(1.,.75,R)*1.3);}
return vec2(1.,0.);}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(T,v).rgb+texture(B,v).rgb*b;c*=ex*mix(1.-side,1.,smoothstep(.02,.58,mix(v.x,v.y*1.15,vert)));vec2 q=v-.5;c*=1.-vg*smoothstep(.25,.95,length(q*vec2(1.1,1.)));if(tm>.5)c=pow(aces(c*.8),vec3(1./2.2));c=mix(c,wash,fade);c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)/200.;if(mR>=1.){o=vec4(c,1);return;}vec2 g=gate(v);vec3 gl=mk*g.y;o=vec4(clamp(c*g.x+gl,0.,1.),clamp(g.x+max(gl.r,max(gl.g,gl.b))*.55,0.,1.));}`);
    let main, ms, chain = [], W = 0, H = 0;
    const post = { bloom: .7, th: .6, ex: 1, vg: .35, tone: 1, fade: 0, wash: [0, 0, 0], ...(def.post || {}) }; post.gate = { type: 0, at: [.5, .5, .1, 0], rim: [1, .85, .6], ...(def.gate || {}) }; S.R = 1;
    /* 写真の中の位置（写真の縦横比 Q、ずらし方 op）を、画面の位置に直す */
    S.gateAt = () => { const g = post.gate, Q = g.Q || 1.777, o = S.phone && g.op2 !== undefined ? g.op2 : g.op ?? .5, a = S.asp, z = g.z || 1; let [x, y, r1, w] = g.at; if (S.phone && g.type !== 1) { x = .5; } if (a < Q) { const k = Q / a; x = (x - o) * k + o; if (g.type === 3) { } } else { const k = a / Q; y = (y - .5) * k + .5; r1 *= k; w *= k; } const c = g.zo || [.5, .5]; return [(x - c[0]) * z + c[0], 1 - ((y - c[1]) * z + c[1]), r1 * z, w * (g.type === 3 ? z : 1)]; }; S.post = post; S.main = () => main;
    S.quality = 1;
    S.resize = () => {
      const r = cv.getBoundingClientRect(); S.cw = r.width || innerWidth; S.ch = r.height || innerHeight; const k = Math.min(devicePixelRatio || 1, def.dpr || 1.5) * S.quality * (def.scale || 1), w = Math.max(2, Math.round(S.cw * k)), h = Math.max(2, Math.round(S.ch * k)); if (w === W && h === H) return; W = w; H = h; cv.width = w; cv.height = h; S.w = w; S.h = h; S.asp = w / h; S.px = k; S.phone = S.cw < 760;
      if (main) { main.free(); chain.forEach((c) => c.free()); } main = S.fbo(w, h, { depth: true }); chain = []; let a = w, b = h; for (let i = 0; i < 6 && Math.min(a, b) > 12; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(S.fbo(a, b)); }
      if (ms) { gl.deleteRenderbuffer(ms.c); gl.deleteRenderbuffer(ms.d); gl.deleteFramebuffer(ms.f); ms = null; }
      if (def.msaa) { const f = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), n = Math.min(def.msaa, gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, hdr ? gl.RGBA16F : gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) ms = { f, c, d, w, h }; }
      if (S.onsize) S.onsize();
    };
    S.stage = () => { const b = ms || main; S.to(b); };
    S.clear = (r = 0, g = 0, b = 0) => { gl.depthMask(true); gl.clearColor(r, g, b, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
    S.finish = () => {
      if (ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, main.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); let src = main;
      if (post.bloom > 0) { dn.use(); chain.forEach((c, i) => { S.to(c); dn.tex("T", src.t, 0).f("px", .5 / c.w, .5 / c.h).f("th", i ? 0 : post.th); S.full(); src = c; }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); up.use(); for (let i = chain.length - 1; i > 0; i--) { S.to(chain[i - 1]); up.tex("T", chain[i].t, 0).f("px", .5 / chain[i].w, .5 / chain[i].h).f("k", .85); S.full(); } gl.disable(gl.BLEND); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); fin.use().tex("T", main.t, 0).tex("B", chain[0].t, 1).f("b", post.bloom * .35).f("ex", post.ex).f("vg", post.vg).f("tm", post.tone).f("fade", post.fade).f("wash", post.wash).f("side", post.side ?? .3).f("vert", S.phone ? 1 : 0).f("mR", S.R).f("asp", S.asp).f("mk", post.gate.rim).i("mt", post.gate.type).f("mc", S.gateAt()).f("t", S.t); S.full();
    };
    return S;
  }

  function mount(sec) {
    const name = sec.dataset.scene, cv = sec.querySelector("canvas"), steps = [...sec.querySelectorAll(".set-step")]; let S = null, def, state = 0, on = false, raf = 0, last = 0, slow = .016, held = 0, clock = 0, first = true, was = 0, cap = 0, q1 = 1;
    const flat = () => { sec.classList.add("set-flat"); };
    const load = async () => {
      if (state) return; state = 1;
      try {
        if (!DEF[name]) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = base + "scenes/" + name + ".js"; s.onload = ok; s.onerror = no; document.head.append(s); });
        def = DEF[name]; S = make(cv, sec, def); if (!S) return flat(); S.n = steps.length; S.steps = steps; S.hasPlay = steps[S.n - 1].classList.contains("set-play"); S.nS = S.hasPlay ? S.n - 1 : 99; S.wake = () => wake(); S.resize(); await def.init(S); if (!TEST && !still && def.warm !== false) { /* 画面に出る前に、小さな絵で一通り描いて準備する（途中で止まらないように） */ S.quality = .06; S.resize(); for (let k = 0; k <= S.n * 2; k++) { await new Promise((r) => setTimeout(r, 0)); S.R = 1; draw(k / 2, 5 + k * .1, .016); S.gl.flush(); } S.quality = 1; S.resize(); for (const [q, r] of [[-1, .3], [0, 1]]) { await new Promise((f) => setTimeout(f, 30)); S.R = r; draw(q, 5, .016); gl_done(S); } stick.style.visibility = lap() ? "hidden" : ""; shown = null; S.hud.style.opacity = S.hud.previousElementSibling.style.opacity = S._ho = 0; } state = 2; sec.classList.add("set-on"); sec.dataset.ready = 1;
        const st = sec.querySelector(".set-stick"); st.addEventListener("pointermove", (e) => { const r = st.getBoundingClientRect(); S.m.tx = (e.clientX - r.left) / r.width * 2 - 1; S.m.ty = 1 - (e.clientY - r.top) / r.height * 2; S.m.in = 1; }, { passive: true }); sec.addEventListener("pointermove", (e) => { const r = st.getBoundingClientRect(); S.m.tx = (e.clientX - r.left) / r.width * 2 - 1; S.m.ty = 1 - (e.clientY - r.top) / r.height * 2; S.m.in = 1; }, { passive: true }); sec.addEventListener("pointerleave", () => { S.m.in = 0; });
        if (S.hasPlay) { let on = null; const at = (e, ph) => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2; S.drag?.({ x, y, dx: on ? x - on[0] : 0, dy: on ? y - on[1] : 0, ph }); on = [x, y]; S.used = true; S.touched = S.t; wake(); }; sec.addEventListener("pointerdown", (e) => { if (S.q < .5 || !S.drag || !e.isPrimary || e.button || e.target.closest(".set-step>div,button,a,input")) return; on = null; at(e, 0); S.m.down = true; sec.classList.add("grabbing"); }); addEventListener("pointermove", (e) => { if (on && e.isPrimary) at(e, 1); }, { passive: true }); const up = () => { if (on) { S.drag?.({ x: on[0], y: on[1], dx: 0, dy: 0, ph: 2 }); on = null; S.m.down = false; sec.classList.remove("grabbing"); } }; addEventListener("pointerup", up); addEventListener("pointercancel", up); }
        cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); state = 3; flat(); });
        wake();
      } catch (e) { console.error(name, e); flat(); state = 3; }
    };
    const pos = () => { const mid = innerHeight * .5, c = steps.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; }); if (mid <= c[0]) return Math.max(-1, (mid - c[0]) / (steps[0].offsetHeight || 1)); for (let i = 0; i < c.length - 1; i++) if (mid < c[i + 1]) return i + (mid - c[i]) / (c[i + 1] - c[i]); return Math.min(c.length, c.length - 1 + (mid - c[c.length - 1]) / (steps[steps.length - 1].offsetHeight || 1)); };
    const stick = sec.querySelector(".set-stick"), lap = () => { const o = getComputedStyle(sec).getPropertyValue("--lap"); return parseFloat(o) / 100 * innerHeight || 0; }; let shown = null;
    const draw = (P, t, dt) => {
      S.q = S.hasPlay ? ss(S.nS - .78, S.nS - .40, P) : 0; P = Math.min(P, S.nS - 1 + (S.hasPlay ? 0 : 99)); S.P = P; const f = Math.floor(P); S.u = P <= 0 ? P : f + ss(.22, .86, P - f); S.t = t; S.dt = dt; const m = S.m, k = 1 - Math.exp(-dt * 6), ox = m.x, oy = m.y; m.x += (m.tx * m.in - m.x) * k; m.y += (m.ty * m.in - m.y) * k; m.vx = (m.x - ox) / Math.max(dt, .001); m.vy = (m.y - oy) / Math.max(dt, .001); const ho = ss(.72, 1, S.R); if (S._ho !== ho) S.hud.style.opacity = S.hud.previousElementSibling.style.opacity = S._ho = ho; S.stage(); def.frame(S); S.finish();
    };
    const loop = (now) => {
      raf = 0; if (!on || state !== 2) return; if (document.documentElement.classList.contains("gm-open")) { last = now; raf = requestAnimationFrame(loop); return; } let dt = (now - last) / 1000; last = now; if (first || dt > .25) { dt = .016; } clock += dt; const L0 = lap(), top = sec.getBoundingClientRect().top; S.R = L0 ? clamp(-top / (L0 * .92)) : 1; const vis = !L0 || top <= 1; if (vis !== shown) { shown = vis; stick.style.visibility = vis ? "visible" : "hidden"; } sec.classList.toggle("set-live", S.R > .6); if (S.hasPlay) sec.classList.toggle("set-hand", S.q > .5 && !!S.drag); const target = pos(); S.PT = first ? target : S.PT + (target - S.PT) * (1 - Math.exp(-dt * 5.5)); first = false;
      if (still) { draw(Math.round(clamp(target, 0, S.n - 1)), 7, .016); return; }
      if (document.fullscreenElement !== undefined && dt < .2) { slow += (dt - slow) * .06; /* 小さくしても速くならないときは、画面側の上限（省電力など）なので、元のきれいさに戻す */ if (clock - held > .9) { if (was) { if (slow > was * .9) { S.quality = q1; cap = slow * 1.22; S.resize(); was = 0; held = clock; } else was = 0; } else if (slow > Math.max(.0215, cap) && S.quality > .45) { was = slow; q1 = S.quality; S.quality *= slow > .03 ? .74 : .86; held = clock; S.resize(); } } }
      draw(S.PT, clock, dt); raf = requestAnimationFrame(loop);
    };
    const wake = () => { if (!raf && on && state === 2) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    if (TEST) { on = false; load().then(() => { window.__set = (P, t = 6, warm = 0, R) => { S.PT = P; for (let i = 0; i < warm; i++) draw(P, t - (warm - i) * .033, .033); S.R = R ?? 1; stick.style.visibility = "visible"; draw(P, t, .033); gl_done(S); return S.w + "x" + S.h; }; window.__S = S; document.body.dataset.ready = state; }); return; }
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) load(); }), { rootMargin: "1400px 0px" }).observe(sec);
    new IntersectionObserver((es) => es.forEach((e) => { on = e.isIntersecting; if (on) { first = first || false; wake(); } }), { rootMargin: "80px 0px" }).observe(sec);
    addEventListener("resize", () => { if (S && state === 2) { S.resize(); wake(); } }); addEventListener("scroll", () => { if (still) wake(); }, { passive: true }); document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  }
  const gl_done = (S) => { const b = new Uint8Array(4); S.gl.readPixels(0, 0, 1, 1, S.gl.RGBA, S.gl.UNSIGNED_BYTE, b); };
  window.SET = { define(n, d) { DEF[n] = d; }, clamp, mix, ss, M };
  /* ページの切り替え：押した写真が、そのまま次の表紙に広がる */
  const cover = document.querySelector(".opening>.cover,.opening>.stage,.reel>.stage"); if (cover) { const off = () => { cover.style.viewTransitionName = scrollY > innerHeight * .5 ? "none" : ""; }; off(); addEventListener("scroll", off, { passive: true }); }
  document.addEventListener("click", (e) => { const a = e.target.closest?.('a[href*=".html"]'); if (!a || a.target || e.metaKey || e.ctrlKey) return; const im = a.querySelector("img") || a.closest(".cover")?.querySelector(".backdrop"); if (!im) return; if (cover) cover.style.viewTransitionName = "none"; im.style.viewTransitionName = "cover"; setTimeout(() => { im.style.viewTransitionName = ""; }, 1500); });
  /* 目次の大きな写真：次の写真を、その写真の主役の形から開く */
  const sl = [...document.querySelectorAll(".home .slide")]; if (sl.length && !still) {
    const F = { math: "tri", storm: [.71, .448], fly: [.581, .442], splat: [.735, .375], shadow: [.672, .49] }, pg = () => { const h = innerHeight, w = innerWidth; sl.forEach((s, i) => { const c = s.querySelector(".cover"); if (!i || !c) return; const top = s.getBoundingClientRect().top; if (top >= h || top <= 0) { c.style.clipPath = c.style.transform = ""; return; } const p = clamp(1 - top / h), e = p * p * (3 - 2 * p), k = F[["coda", "math", "storm", "fly", "splat", "shadow"][i]]; c.style.transform = `translateY(${-top}px)`; const far = Math.hypot(w, h) * 1.05; if (k === "tri") { const x = w * .69, y = h * .49, r = far * 2.2 * Math.pow(e, 1.7) + 2, q = [0, 1, 2].map((j) => { const a = -1.5708 + j * 2.0944 + (1 - e) * 1.4; return `${(x + Math.cos(a) * r).toFixed(1)}px ${(y + Math.sin(a) * r).toFixed(1)}px`; }); c.style.clipPath = `polygon(${q})`; } else { const Q = 1.777, a = w / h; let x = k[0], y = k[1]; if (a < Q) x = (x - .5) * Q / a + .5; else y = (y - .5) * a / Q + .5; c.style.clipPath = `circle(${(far * Math.pow(e, 1.5)).toFixed(1)}px at ${(x * w).toFixed(1)}px ${(y * h).toFixed(1)}px)`; } }); }; addEventListener("scroll", pg, { passive: true }); addEventListener("resize", pg); pg();
  }
  const go = () => document.querySelectorAll(".set[data-scene]").forEach(mount); document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go();
})();
