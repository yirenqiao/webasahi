/* ハエの脳：公開された139,248個の神経細胞の、実際の位置。一粒が一つの細胞。
   データ：FlyWire（Dorkenwald ほか 2024、Schlegel ほか 2024）の公開注釈 */
SET.define("fly", {
  post: { bloom: .9, th: .3, vg: .45 }, gate: { type: 0, at: [.581, .442, .20], rim: [1, .45, .3] },
  async init(S) {
    const { gl } = S, buf = await S.bin("fly.bin"); S.N = buf.byteLength / 8; { const q = new Int16Array(buf, 0, 3), v = [q[0], q[1], q[2]].map((x) => x / 32767 * 1.62); S.one = v; } const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    S.v = S.vao([{ loc: 0, n: 3, type: gl.SHORT, norm: true, buf: vb, stride: 8 }, { loc: 1, n: 2, type: gl.UNSIGNED_BYTE, buf: vb, stride: 8, off: 6 }]);
    /* k: 0感覚 1 2上行 3視葉 4視覚投射 5 6中央 7内分泌 8下行 9運動 */
    S.p = S.prog(`layout(location=0) in vec3 a;layout(location=1) in vec2 b;uniform mat4 VP;uniform float t,H,born,hop,sel,wv,spread;uniform vec4 w;out vec4 c;${S.NOISE}
void main(){float id=float(gl_VertexID),k=b.x,h=h11(id*.123+.7),g=h11(id*.77+3.1);vec3 p=a*1.62;float r=length(p*vec3(.8,1.,1.));p+=normalize(p+1e-3)*spread*(.3+h)*.9*step(.5,id);
float bt=smoothstep(0.,.06,born-(id<.5?0.:.10+.9*pow(h,.65)));vec4 P=VP*vec4(p,1.);gl_Position=P;
vec3 opt=vec3(.20,.62,1.),cen=vec3(1.,.46,.30),sen=vec3(.45,1.,.62),vpr=vec3(.72,.55,1.),mot=vec3(1.,.90,.45),des=vec3(1.,.78,.32);
vec3 q=k<2.5?sen:k<3.5?opt:k<5.5?vpr:k<7.5?cen:k<8.5?des:mot;float L=.30+.22*h;L*=.75+.35*sin(t*(.6+g)+id);
float eye=k>2.5&&k<5.5?1.:0.;L*=mix(1.,mix(.10,1.9,eye),w.x);
/* 信号：感じる細胞から、中央へ、動かす細胞へ */
float T=k<2.5?.02:k<3.5?.13+abs(a.x)*-.10+.10:k<5.5?.30:k<7.5?.42+.22*h:k<8.5?.76:.90;float ph=fract(t*.17),d=(ph-T-(g-.5)*.05);float fire=exp(-max(d,0.)*22.)*smoothstep(-.012,.004,d);L=mix(L,.05+fire*2.6,w.y);
float m=k>8.5?1.:0.,ds=k>7.5&&k<8.5?1.:0.;L=mix(L,.055+m*3.2+ds*.55,w.z);if(id<.5){L=mix(L,2.2+.8*sin(t*2.4),1.-smoothstep(.0,.12,born));q=mix(q,vec3(1.,.9,.7),1.-smoothstep(.1,.3,born));bt=1.;}
float sz=H*.0030/P.w*2.6;sz*=1.+w.z*m*2.8+(id<.5?(1.-smoothstep(.05,.25,born))*5.:0.)+w.y*fire*.8;float ps=clamp(sz,1.15,26.);gl_PointSize=ps;float dof=clamp(P.w*.35,.35,1.3);c=vec4(q*L*bt*dof*min(1.,sz/1.15),1.);}`, `in vec4 c;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(c.rgb*exp(-r*2.4)*1.2,0.);}`);
    S.bg = S.prog("", `in vec2 v;out vec4 o;uniform float t;uniform vec2 at;void main(){float r=length((v-at)*vec2(1.5,1.));o=vec4(mix(vec3(.030,.008,.014),vec3(.004,.002,.005),smoothstep(0.,.8,r)),1.);}`);
    S.hud.innerHTML = `<div class="set-meter"><b></b><span></span></div><p class="set-note">点の位置：FlyWire が公開した神経細胞の座標（現在の公開版は139,248個）</p>`; S.mt = S.hud.querySelector(".set-meter"); S.mb = S.mt.querySelector("b"); S.ms = S.mt.querySelector("span");
  },
  frame(S) {
    const { gl, ss, mix, clamp } = S, u = S.u, P = S.P, ph = S.phone, born = ss(.18, 1, P), a = Math.sin(S.t * .13) * .42 + S.m.x * .5 + [-.35, -.1, .28, .55, .12, -.35, 0][Math.min(6, Math.max(0, Math.round(P)))] * 0 + mix(-.35, .30, ss(1, 2, u)) + ss(2, 3, u) * .35 - ss(3, 4, u) * .62, near = ss(2.25, 2.75, P) * (1 - ss(3.1, 3.7, P)), d = mix(mix(1.6, 4.2, ss(.15, .9, P)), 2.5, near) + ss(4.2, 5, u) * 1.6;
    const o1_ = 1 - ss(.2, .75, P); S.cam([Math.sin(a) * d + S.one[0] * o1_, (.35 + S.m.y * .5) * mix(1, .5, near) * (1 - o1_ * .7) + S.one[1] * o1_, Math.cos(a) * d + S.one[2] * o1_], S.one.map((x) => x * (1 - ss(.2, .75, P))), ph ? 52 : 38, [0, 1, 0], .02, 60, ph ? [0, .36] : [.34, 0]); S.clear(); S.depth(false, false); S.blend(null); S.bg.use().f("at", .5 + S.shift[0] / 2, .5 + S.shift[1] / 2); S.full(); S.blend("add");
    const wx = ss(1.45, 1.9, P) * (1 - ss(2.3, 2.7, P)), wy = ss(2.35, 2.8, P) * (1 - ss(3.35, 3.75, P)), wz = ss(3.4, 3.85, P) * (1 - ss(4.4, 4.8, P));
    S.p.use().m("VP", S.VP).f("t", S.t).f("H", S.h).f("born", born).f("w", wx, wy, wz, 0).f("spread", (1 - ss(.2, 1.05, P)) * .9); gl.bindVertexArray(S.v); gl.drawArrays(gl.POINTS, 0, S.N);
    const n = Math.max(1, born <= .1 ? 1 : Math.round(139247 * Math.pow(clamp((born - .1) / .9), 1.54)) + 1), o1 = 1 - ss(1.3, 1.6, P), o3 = ss(2.6, 2.9, P) * (1 - ss(3.2, 3.5, P)); if (o1 > 0) { S.mb.textContent = S.num(Math.min(139248, n)); S.ms.textContent = "神経細胞"; } else if (o3 > 0) { const f = (S.t * .17) % 1; S.mb.textContent = f < .26 ? "感じる" : f < .72 ? "考える" : "動かす"; S.ms.textContent = "信号の進み方（模式）"; } S.mt.style.opacity = Math.max(o1, o3);
    S.lab3("l", [-1.28, .62, .1], "<b>77,541</b>目につながる「視葉」", wx * ss(1.75, 1.95, P)); S.lab3("m", [.0, -.52, .35], "<b>110</b>口や頭を動かす運動神経", wz * ss(3.8, 4, P)); S.lab3("d", [.42, .42, .2], "1,303<small>体へ下りる神経</small>", wz * ss(3.8, 4, P));
  },
});
