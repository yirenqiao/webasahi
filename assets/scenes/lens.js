/* 重力レンズ：ウェッブ宇宙望遠鏡の実際の画像の前に、見えない重さを置く。光の曲がり方は、レンズの式で計算。 */
SET.define("lens", {
  post: { side: .5, bloom: .75, th: .8, vg: .45 }, gate: { type: 0, at: [.669, .462, .41], rim: [.7, .8, 1] },
  async init(S) {
    S.im = S.tex(await S.img(S.base + "data/deep.webp"), { mip: true });
    S.p = S.prog("", `in vec2 v;out vec4 o;uniform sampler2D T;uniform float t,asp,k,E,E2,src,dk,warm;uniform vec2 c,L,L2,sp;uniform float z;${S.NOISE}
vec2 q2(vec2 n){return n*vec2(asp,1.);}
vec2 df(vec2 p,vec2 l,float e,float core){vec2 d=p-l;return d*e*e/(dot(d,d)+core);}
void main(){vec2 p=(v-.5)*vec2(asp,1.);vec2 a=df(p,L,E,.0006)+df(p,L2,E2,.0006),b=p-a;vec2 u=c+b*vec2(1.,1.0)/z*vec2(1920./1882.,1.);vec2 bl=smoothstep(vec2(0.),vec2(.05),u)*smoothstep(vec2(1.),vec2(.95),u);
/* 像の広がり（倍率）に合わせて、読む細かさを変える */
vec2 dx=dFdx(b),dy=dFdy(b);float ar=abs(dx.x*dy.y-dx.y*dy.x)*1.;vec3 s=textureGrad(T,vec2(u.x,u.y),dFdx(u)*.7,dFdy(u)*.7).rgb;s=pow(s,vec3(1.9))*1.75*bl.x*bl.y;s+=vec3(.002,.003,.006);
/* うしろの銀河（架空） */
if(src>0.){vec2 g=b-sp;float r=length(g)*22.,an=atan(g.y,g.x);float ar2=.5+.5*cos(an*2.-log(r+.15)*4.2+t*.05);vec3 gc=vec3(.35,.62,1.)*exp(-r*1.25)*(.35+1.5*ar2)*1.5+vec3(1.,.82,.55)*exp(-r*5.)*2.4;gc*=.7+.6*vn(g*260.);s+=gc*src;}
/* 手前の重い銀河 */
float r1=length(p-L);float lg=E>.0?1.:0.;s+=vec3(1.,.80,.52)*(exp(-r1*r1*2600.)*1.3+exp(-r1*26.)*.42)*warm;
/* 見えない重さの広がり */
if(dk>0.){float m=length(a);float ctr=abs(fract(m*22.-t*.12)-.5);float w=smoothstep(.10,.02,ctr/ (fwidth(m*22.)*1.+.10))*0.+smoothstep(.06,.0,ctr)*.55;s=s*(1.-.35*dk)+dk*(vec3(.30,.22,.95)*pow(m,1.15)*1.3+vec3(.55,.50,1.)*w*smoothstep(.02,.2,m));}
o=vec4(s*k,1.);}`);
    S.hud.innerHTML = `<div class="set-meter"><b></b><span></span></div><p class="set-note">背景：ウェッブ宇宙望遠鏡が写した銀河団 SMACS 0723（NASA, ESA, CSA, STScI）。曲がり方は計算、青い銀河は架空</p>`; S.mt = S.hud.querySelector(".set-meter"); S.mb = S.mt.querySelector("b"); S.ms = S.mt.querySelector("span"); S.L = [.6, .1]; S.g = [.62, .2]; S.won = 0; S.el = .17; S.rl = 1; const tell = () => { const d = S.dd, e = .17 * Math.sqrt(S.v.m); S.say(S.v.bk ? "本物の空の前で動かしています。遠い銀河が、通った所から順に引きのばされます。" : d < e * .10 ? "<b>輪になりました。</b>奥の銀河の光が、あらゆる向きから回りこんで届いています。" : d < e * .6 ? "輪が切れて、二本の弧になりました。もう少しです。" : "青い銀河の、ちょうど手前に重ねてください。"); }; S.tell = tell; S.dd = 1; S.range("m", { label: "重さ", min: .1, max: 3, step: .05, val: 1, ticks: [[.1, "軽い"], [3, "重い"]], fmt: (v) => `×${v.toFixed(1)}`, on: tell }); S.pick("bk", "奥に見るもの", ["銀河を一つ", "本物の空"], 0, tell); S.drag = (e) => { if (e.ph === 2) return; S.g = [e.x * .5 * S.asp, e.y * .5]; }; tell();
  },
  frame(S) {
    const { gl, ss, mix } = S, P = S.P, ph = S.phone, A = S.asp, q0 = S.q, ox = ph ? 0 : .30 * A * .5, oy = ph ? .17 : 0; S.rk = (S.rk ?? 1) + ((S.v.bk ? 0 : 1) - (S.rk ?? 1)) * (1 - Math.exp(-S.dt * 4)); const on = Math.max(ss(.45, .8, P) * (1 - ss(3.4, 3.8, P)), q0), ring = Math.max(ss(1.4, 1.9, P) * (1 - ss(2.35, 2.7, P)), q0 * S.rk), dk = ss(2.5, 2.9, P) * (1 - ss(3.3, 3.6, P)), real = ss(3.5, 4, P) * (1 - q0);
    const auto = [ox + Math.sin(S.t * .42) * .34, oy + Math.sin(S.t * .61 + 1) * .20], ms = [S.m.tx * .5 * A, S.m.ty * .5], f = S.m.in ? .85 : 0, tg = [mix(mix(auto[0], ms[0], f), ox, ring), mix(mix(auto[1], ms[1], f), oy, ring)], e = S.TEST ? 1 : 1 - Math.exp(-S.dt * (q0 > .3 ? 14 : 4)); if (q0 > .05) { const sx = ox + (ph ? 0 : .06), sy = oy; if (!S.used && !S.TEST) S.g = [sx + .36 * Math.cos(S.t * .5), sy + .22 * Math.sin(S.t * .5)]; tg[0] = S.g[0]; tg[1] = S.g[1]; S.sp = [sx, sy]; const w = .17 * Math.sqrt(S.v.m), d0 = Math.hypot(S.g[0] - sx, S.g[1] - sy); if (!S.v.bk && d0 < w * .14) { tg[0] = sx; tg[1] = sy; } S.dd = Math.hypot(S.L[0] - sx, S.L[1] - sy); S.tell(); } else S.sp = null; S.L[0] += (tg[0] - S.L[0]) * e; S.L[1] += (tg[1] - S.L[1]) * e;
    const zz = mix(mix(1.02, 1.12, ss(0, 3, P)) * (ph ? 1.0 : Math.max(1, A * .98)), ph ? 3.1 : 3.5, real), dr = S.t * .0012, c0 = [.52 + Math.sin(dr) * .02, .50], arc = P > 4.35 ? 1 : 0, w2 = ss(4.2, 4.6, P), foc = [mix(.690, .393, w2), 1 - mix(.455, .545, w2)], cc = [mix(c0[0], foc[0], real) - (ph ? 0 : ox / zz * real), mix(c0[1], foc[1], real) - oy / zz * real];
    const off = P > 1.35 && P < 2.8 ? (S.m.in ? S.m.x * .16 : .16 * Math.sin(S.t * .5) * (Math.abs(Math.sin(S.t * .25)) > .5 ? 1 : .25)) : .2, al = S.sp ? Math.max(0, 1 - S.dd / .2) : ring > .5 ? Math.max(0, 1 - Math.abs(off) / .16) : 0;
    S.clear(); S.depth(false, false); S.blend(null); S.p.use().tex("T", S.im, 0).f("t", S.t).f("asp", A).f("k", mix(.82, .55, ring)).f("E", S.sp ? .17 * Math.sqrt(S.v.m) * q0 + 1e-4 : on * mix(.155, .215, ring) + 1e-4).f("E2", dk * .10 + 1e-4).f("L", S.L[0], S.L[1]).f("L2", ox - .30 + .1 * Math.sin(S.t * .2), oy + .22).f("c", cc[0], cc[1]).f("z", zz).f("src", ring).f("sp", ...(S.sp || [S.L[0] + off * ring + (1 - ring) * .4, S.L[1]])).f("dk", dk).f("warm", on * mix(.0, 1, ring) * (1 - dk)); S.full();
    const N = (x, y) => [x / (.5 * A), y / .5]; const q = N(S.L[0], S.L[1]); S.lab("lm", q[0] + .02, q[1] - .02, "見えない重さ", on * (1 - ring) * (1 - dk)); if (S.sp && ring > .3) { const s = N(...S.sp); S.lab("lg", s[0] + .03, s[1] + .05, "奥の銀河", ring * ss(.12, .3, S.dd)); } else S.lab("lg", 0, 0, "", 0); S.mt.style.opacity = ring; if (ring > 0) { S.mb.textContent = al > .88 ? "輪" : al > .5 ? "弧" : "二つの像"; S.ms.textContent = S.sp ? "いま見えている形" : "手前と奥のずれ。左右に動かすと変わる"; }
    const pr = (x, y) => N((x - cc[0]) * zz * 1882 / 1920, ((1 - y) - cc[1]) * zz); const r1 = pr(.7, .43), r2 = pr(.402, .53), r3 = pr(.612, .262); S.lab("r1", r1[0] + .02, r1[1], "引きのばされた銀河", real * (1 - w2)); S.lab("r2", r2[0] + .03, r2[1], "これも、重力で曲がった像", real * w2); S.lab("r3", r3[0], r3[1], "", 0);
  },
});
