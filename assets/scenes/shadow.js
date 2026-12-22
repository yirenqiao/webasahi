/* ブラックホール：光の道のりを一本ずつ計算して描く（回転しないブラックホール、シュワルツシルト解）。
   その像を、地球サイズの望遠鏡で見える粗さまでぼかす。 */
SET.define("shadow", {
  post: { bloom: 1.0, th: .7, vg: .4 }, scale: .8, gate: { type: 0, at: [.672, .49, .272], rim: [1, .6, .22] },
  async init(S) {
    const { gl } = S; S.star = S.tex(await S.img(S.base + "../journey/media/stars.webp"), { mip: true, repeat: true }); S.earth = S.tex(await S.img(S.base + "../journey/media/earth-night.webp"), { mip: true, repeat: "x" });
    S.p = S.prog("", `in vec2 v;out vec4 o;uniform sampler2D T;uniform float t,gain,ro;uniform int N;${S.NOISE}${S.RAY}
vec4 disk(vec3 p,vec3 d){float r=length(p.xz);if(r<2.9||r>ro)return vec4(0.);float a=atan(p.z,p.x),w=1.9*pow(r,-1.5),q=a+t*w*2.2;float n=fbm(vec2(r*1.9,0.)+vec2(cos(q),sin(q))*r*.55+3.)*.75+.35*fbm(vec2(r*5.5,q*2.2))+.0;float b=pow(smoothstep(ro,3.1,r),1.7)*smoothstep(2.9,3.4,r);
float beta=min(.62,sqrt(1./max(2.*(r-1.),.6))),mu=dot(normalize(vec3(p.z,0.,-p.x)),-normalize(d)),g=sqrt(max(1.-1.5/r,.02))*sqrt(1.-beta*beta)/(1.-beta*mu);float T0=pow(3.2/r,.72)*g;vec3 c=mix(vec3(.55,.07,.01),mix(vec3(1.,.42,.10),vec3(1.,.90,.72),smoothstep(.62,1.12,T0)),smoothstep(.20,.62,T0));float I=b*pow(g,3.2)*(.25+1.5*n*n*1.6);return vec4(c*I*1.55,clamp(b*(.35+n*.9),0.,.93));}
void main(){vec3 d=ray(v),p=uE,c=vec3(0.);float tr=1.;vec3 L=cross(p,d);float h2=dot(L,L);float j=h21(gl_FragCoord.xy+fract(t)*17.);bool in0=false;p+=d*.05*j;
for(int i=0;i<N;i++){float r2=dot(p,p),r=sqrt(r2);if(r<1.02){in0=true;break;}if(r>34.&&dot(p,d)>0.)break;float s=clamp(r*.115,.035,1.8);if(abs(p.y)<s*1.2&&r<14.)s=min(s,max(.035,abs(p.y)*.55+.03));vec3 a=-1.5*h2*p/(r2*r2*r);vec3 q=p+d*s;d+=a*s;
if(p.y*q.y<0.){float f=p.y/(p.y-q.y);vec4 k=disk(mix(p,q,f),d);c+=tr*k.rgb;tr*=1.-k.a;if(tr<.02)break;}p=q;}
if(!in0){d=normalize(d);vec2 u=vec2(atan(d.z,d.x)/6.28318*2.,d.y*.9+.5);vec3 s=texture(T,u).rgb;s=pow(s,vec3(1.9))*1.35;c+=tr*s;}o=vec4(c*gain,1.);}`);
    S.cp = S.prog("", `in vec2 v;out vec4 o;uniform sampler2D A;uniform vec2 px;uniform float k,sm,rg,asp,t;uniform vec2 at;${S.NOISE}void main(){vec3 c=texture(A,v).rgb;if(sm>.001){vec3 s=vec3(0.);float w=0.;float ja=h21(gl_FragCoord.xy)*6.283;for(int i=0;i<64;i++){float a=float(i)*2.39996+ja,r=sqrt((float(i)+.5)/64.);vec2 d=vec2(cos(a),sin(a))*r*sm;float g=exp(-r*r*2.2);s+=min(texture(A,v+d/vec2(asp,1.)).rgb,vec3(3.))*g;w+=g;}s/=w;float l=dot(s,vec3(.5,.35,.15))*.62;vec3 hot=mix(vec3(.0),mix(vec3(.75,.16,.02),mix(vec3(1.,.62,.16),vec3(1.,.95,.78),smoothstep(.7,1.5,l*3.)),smoothstep(.16,.75,l*3.)),smoothstep(.0,.28,l*3.));c=mix(c,hot*1.05,rg);}o=vec4(c*k,1.);}`);
    S.E = S.prog("", `in vec2 v;out vec4 o;uniform sampler2D T;uniform float t,k,lon;${S.NOISE}${S.RAY}void main(){vec3 d=ray(v);float b=dot(uE,d),c=dot(uE,uE)-1.,h=b*b-c;vec3 col=vec3(0.);if(h>0.){vec3 n=normalize(uE-d*(b+sqrt(h)));float la=asin(n.y),lo=atan(n.x,n.z)+lon;vec2 m=vec2(lo/6.28318+.5,.5+la/3.14159);vec3 e=textureLod(T,m,1.).rgb;float l=max(e.r-e.b*.55,0.);col=e*vec3(.45,.65,1.)*1.0+vec3(1.3,.86,.38)*pow(l,.85)*2.6;float f=1.+dot(n,d);col=col*mix(1.,.35,pow(f,3.))+vec3(.25,.55,1.)*pow(f,4.)*.8;}else{float q=sqrt(max(0.,dot(uE,uE)-b*b));col=vec3(.22,.5,1.)*exp(-(q-1.)*18.)*.42;}o=vec4(col*k,k*step(0.,h));}`);
    /* 2017年の観測に加わった場所（ハワイとチリには二つずつ） */
    S.site = [["ハワイ", 19.82, -155.47], ["アリゾナ", 32.70, -109.89], ["メキシコ", 18.98, -97.31], ["チリ", -23.02, -67.75], ["スペイン", 37.07, -3.39], ["南極", -89.6, -45]];
    S.hud.innerHTML = `<div class="set-meter"><b></b><span></span></div><p class="set-note">重力で曲がる光を、画面の一点ごとに計算しています（回転しないブラックホールの場合）</p>`; S.mt = S.hud.querySelector(".set-meter"); S.mb = S.mt.querySelector("b"); S.ms = S.mt.querySelector("span");
  },
  frame(S) {
    const { gl, ss, mix } = S, P = S.P, ph = S.phone; const inc = mix(mix(1.18, 1.475, ss(-.3, .3, P)), mix(1.05, .30, ss(1.6, 2.0, P)), ss(.45, 1.35, P)), D = mix(mix(21, 17, ss(0, 1, P)), 23, ss(1.6, 2.2, P)), az = .5 + S.t * .02 + S.m.x * .35, sh = ph ? [0, .36] : [.34, 0], i2 = Math.max(.12, inc + S.m.y * -.12), E = [Math.sin(i2) * Math.sin(az) * D, Math.cos(i2) * D, Math.sin(i2) * Math.cos(az) * D];
    const ear = ss(2.45, 2.9, P) * (1 - ss(3.4, 3.8, P)), bh = 1 - ear, sm = ss(3.35, 3.7, P) * mix(.105, .026, ss(4.25, 4.75, P)), up = [Math.sin(.32), Math.cos(.32), 0];
    S.cam(E, [0, 0, 0], ph ? 62 : 40, inc < .5 ? [0, 0, -1] : up, .1, 90, sh);
    if (!S.B || S.B.w !== S.w) { S.B?.free(); S.B = S.fbo(S.w, S.h); } if (bh > .01) { S.to(S.B); S.depth(false, false); S.blend(null); S.ray(S.p.use()).tex("T", S.star, 0).f("t", S.t).f("gain", 1).f("ro", mix(13, 7.2, ss(3.1, 3.4, P))).i("N", S.quality < .7 ? 130 : 190); S.full(); }
    S.stage(); S.clear(); S.depth(false, false); S.blend(null); if (bh > .01) { S.cp.use().tex("A", S.B.t, 0).f("k", bh * mix(1, .7, ss(1.55, 2, P) * (1 - ss(3.4, 3.7, P)))).f("sm", sm).f("rg", ss(3.4, 3.7, P)).f("asp", S.asp).f("t", S.t); S.full(); }
    if (ear > .01) {
      const lo0 = -1.75 + S.t * .10 + S.m.x * .4; S.cam([0, .5, 3.7 - ear * .2], [0, 0, 0], ph ? 54 : 38, [0, 1, 0], .05, 60, sh); S.blend("over"); S.ray(S.E.use()).tex("T", S.earth, 0).f("t", S.t).f("k", ear).f("lon", lo0); S.full();
      const pt = S.site.map(([n, la, lo]) => { const a = la * Math.PI / 180, o = lo * Math.PI / 180 - lo0; return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)]; }), nz = Math.hypot(.5, 3.6), vis = pt.map((q) => ss(-.02, .22, (q[1] * .5 + q[2] * 3.6) / nz - 1 / nz)); 
      for (let i = 0; i < pt.length; i++) { for (let j = 0; j < i; j++) { const g = Math.sin(S.t * 1.3 + i * 2 + j) * .5 + .5, N = 14; let o = null; for (let k = 0; k <= N; k++) { const f = k / N, w = [0, 1, 2].map((z) => mix(pt[i][z], pt[j][z], f)), l = Math.hypot(...w), R = 1.01 + .10 * Math.sin(Math.PI * f) * Math.hypot(...[0, 1, 2].map((z) => pt[i][z] - pt[j][z])), q = w.map((x) => x / l * R); if (o) S.seg(o, q, 1.5, [1, .66, .28], ear * Math.min(vis[i] + .05, vis[j] + .05) * (.35 + .65 * g) * 1.3); o = q; } } const r = .018; S.seg([pt[i][0] * 1.005, pt[i][1] * 1.005, pt[i][2] * 1.005], [pt[i][0] * 1.06, pt[i][1] * 1.06, pt[i][2] * 1.06], 5, [1, .9, .7], ear * vis[i] * 1.4); S.lab3("s" + i, pt[i].map((x) => x * 1.08), S.site[i][0], ear * vis[i]); } S.drawSegs();
    } else S.site.forEach((x, i) => S.lab("s" + i, 0, 0, x[0], 0));
    const o1 = ss(1.65, 1.95, P) * (1 - ss(2.3, 2.5, P)), o2 = ss(3.6, 3.85, P); S.mt.style.opacity = Math.max(o1, o2); if (o1 > 0) { S.mb.textContent = "真上から"; S.ms.textContent = "輪の下側に見えるのは、円盤の裏側"; } else if (o2 > 0) { S.mb.textContent = P < 4.4 ? "粗い像" : "推定した像"; S.ms.textContent = "計算した像をぼかした模式図。実際の観測像ではありません"; }
    S.lab("ph", sh[0] + (ph ? .1 : .04), sh[1] + (ph ? .16 : .43), "円盤の、向こう側の光", ss(.7, .95, P) * (1 - ss(1.2, 1.5, P)));
  },
});
