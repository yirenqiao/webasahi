/* 写真を点にほどき、奥行きを与え、ぼけた楕円の集まりとして描き直す。 */
SET.define("splat", {
  post: { bloom: .7, th: .55, vg: .42 }, gate: { type: 0, at: [.735, .375, .155], Q: 1.714, rim: [1, .8, .45] },
  async init(S) {
    const { gl } = S, im = await S.img(S.base + "../scope/assets/splat.webp"), W = S.phone ? 380 : 620, H = Math.round(W / 1.714), cv = document.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(im, 0, 0, W, H); const px = cx.getImageData(0, 0, W, H).data, R = S.rng(3), out = [], hz = .60;
    const sph = (x, y) => Math.hypot((x - .735) * 1.714, y - .375) < .167;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const o = (j * W + i) * 4, r = px[o] / 255, g = px[o + 1] / 255, b = px[o + 2] / 255, x = (i + .5) / W, y = (j + .5) / H, lum = r * .3 + g * .6 + b * .1, red = r - b, gate = b < r * .30 && r > .5 && red > .3 && x > .53 && x < .90 && y < .86 && !(sph(x, y) && g > .66) && y > .06, X = (x - .5) * 1.714 * 2, Y = -(y - hz) * 2; let z = 0, s = 1, n = 1;
      if (gate) { z = 0; const leg = y > .36 && (Math.abs(x - .652) < .035 || Math.abs(x - .835) < .035); n = 2; for (let k = 0; k < n; k++) { const th = leg ? .10 : .055; out.push([X, Y, (k ? -1 : 1) * th * Math.sqrt(R()), r, g, b, .85 + .3 * R(), 1]); } continue; }
      if (sph(x, y) && lum > .55) { z = -9; const k = (9 + 3.4) / 3.4; out.push([X * k, Y * k, z, r, g, b, 1.5 * k, 2]); continue; }
      if (y > hz + .004) { const D = Math.min(9, .34 / (y - hz) * .62), k = D / 1; if (R() > .75 && y > .8) continue; const zz = 1.35 - Math.min(9, .30 / (y - hz)), q = (3.4 - zz) / 3.4; out.push([X * q, -.50 * 1, zz, r, g, b, q * 1.05, 3]); continue; }
      if (R() < .55) { z = -11 - R() * 2; const k = (3.4 - z) / 3.4; out.push([X * k, Y * k, z, r, g, b, 1.6 * k, 4]); }
    }
    out.sort((a, b) => a[2] - b[2]); const N = out.length, A = new Float32Array(N * 8), Z = 3.4; out.forEach((p, i) => { const k = p[7] === 3 ? (Z - p[2]) / Z : 1; A.set(p, i * 8); }); S.N = N; const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW); S.v = S.vao([{ loc: 0, n: 4, buf: vb, stride: 32 }, { loc: 1, n: 4, buf: vb, stride: 32, off: 16 }]); S.unit = 2 * 1.714 / W;
    S.p = S.prog(`layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform mat4 VP;uniform vec3 E;uniform float t,H,F,flat0,sc,hole,un,burst;out vec4 c;out float sf;${S.NOISE}
void main(){float id=float(gl_VertexID),h=h11(id*.137),g=h11(id*.71+2.);vec3 p=a.xyz;float k=3.4/(3.4-p.z);vec3 f=vec3(p.x*k,p.y*k,0.);if(b.w>2.5&&b.w<3.5)f.y=(p.y*k);p=mix(p,f,flat0);
float bu=burst*(.4+h);p+=vec3(sin(id*1.7),cos(id*2.3),sin(id*.9))*bu*.10*(1.+abs(a.z)*.2);if(b.w>2.5&&b.w<3.5)p.y+=.012*sin(p.x*9.+t*1.3+p.z*5.)*(1.-flat0);
float keep=step(h,mix(1.,.10,hole));vec4 P=VP*vec4(p,1.);gl_Position=P;float s=un*b.z*mix(1.,1./k,1.-flat0)*sc;s=un*b.z*sc*mix(1.,k,flat0);float px=s*H*F/max(P.w,.05);gl_PointSize=clamp(px*2.4,1.,mix(90.,240.,step(4.,sc)))*mix(1.,1.7,hole);float ed=b.w>2.5?mix(smoothstep(3.43*.5,3.43*.38,abs(f.x)),1.,flat0):1.;float al=ed*keep*smoothstep(.12,.5,P.w)*clamp(px*2.4,.25,1.);vec3 col=pow(vec3(a.w,b.xy),vec3(2.1))*1.7;if(b.w>1.5&&b.w<2.5)col*=1.5;c=vec4(col,al);sf=sc;}`, `in vec4 c;in float sf;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=exp(-r*3.2)*c.a;a=clamp(a*1.35,0.,1.);o=vec4(c.rgb*a,a);}`);
    S.hud.innerHTML = `<div class="set-meter"><b></b><span></span></div><p class="set-note">元の写真風画像は生成AIのイメージ。奥行きは、この場面のために人の手で決めた値</p>`; S.mt = S.hud.querySelector(".set-meter"); S.mb = S.mt.querySelector("b"); S.ms = S.mt.querySelector("span");
  },
  frame(S) {
    const { gl, ss, mix } = S, P = S.P, u = S.u, ph = S.phone, deep = ss(1.35, 1.95, P), sw = Math.sin(S.t * .33), o0 = ss(.3, .9, P), walk = ss(3.35, 4.4, P) * (1 - ss(4.55, 5.1, P));
    let ang = o0 * (.5 + .30 * sw) * (1 - deep * .55) + S.m.x * .22; ang *= 1 - walk * .92; const d = mix(3.4, 3.75, o0) - walk * 3.05, cxp = mix(0, .50 * 1.62, Math.max(walk, .5 * o0)), px = mix(0, .81, walk), look = [mix(0, .81, Math.max(walk, .55 * o0)), mix(.2, 0, o0) + mix(0, -.02, walk) + S.m.y * .06, 0];
    const e = [look[0] + Math.sin(ang) * d, mix(.2, .15, o0) + S.m.y * .22 - walk * .12, Math.cos(ang) * d]; S.cam(e, [look[0], look[1], -2 * walk], ph ? mix(34, 62, o0) : mix(31.4, 37, o0), [0, 1, 0], .03, 60, ph ? [mix(-1.55, 0, o0), mix(0, .28, o0)] : [mix(0, .20, o0) * (1 - walk * .4), 0]);
    S.clear(.012, .006, .022); S.depth(false, false); S.blend("over"); const sc = mix(mix(1.05, .42, ss(.5, 1, P)), mix(1.5, 1.12, ss(2.6, 3.3, P)), ss(1.8, 2.05, P)) + ss(2.12, 2.42, P) * (1 - ss(2.62, 3.05, P)) * 5.4, hole = ss(4.35, 4.95, P);
    S.p.use().m("VP", S.VP).f("t", S.t).f("H", S.h).f("F", .5 / S.tan).f("flat0", 1 - deep).f("sc", sc).f("hole", hole).f("un", S.unit).f("burst", ss(.35, .7, P) * (1 - ss(.9, 1.3, P)) * .9); gl.bindVertexArray(S.v); gl.drawArrays(gl.POINTS, 0, S.N);
    const m = P > .6 && P < 4.7; S.mt.style.opacity = m ? 1 : 0; if (m) { S.mb.textContent = P < 1.6 ? "平面" : P < 2.1 ? "奥行き" : P < 3.3 ? `×${(sc / 1.05).toFixed(1)}` : "中へ"; S.ms.textContent = P < 1.6 ? "横から見ると、一枚の紙" : P < 2.1 ? `${S.num(S.N)}個の点` : P < 3.3 ? "一粒の大きさ" : "鳥居をくぐる"; }
  },
});
