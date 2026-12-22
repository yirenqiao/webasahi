/* journey.js：一粒の光を追って、宇宙から光の波へ、そして宇宙へ戻る。
   場面の切り替えは、絵の中にあるものを使う。形の合う丸どうしを重ねる、惑星が目の前を横切る、まばたきをする、窓の光の縞が道の縞になる。
   CUT に、どの二つを、どの方法でつなぐかを書いてある。書いていない所は、一点へ近づいて（遠ざかって）つなぐ。 */
{
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t);
  const q = new URLSearchParams(location.search), SHOT = q.has("s"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches && !SHOT;
  const V = window.ALIVE, arts = $$(".st"), ids = arts.map((a) => a.id), at = (id) => ids.indexOf(id), LAST = arts.length - 1;

  /* ---- 図として描く場面 ---- */
  const NEW = {
    stars: { c: [.5, .5], g: [1, .8, .5], k: { n: 900, kind: 0, vel: [.0008, -.0005], size: 1.7, col: [.85, .9, 1], a: .7 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float r=length(d);vec3 c=S(u)*1.15+S((u-.5)*.62+.5+vec2(t*.0006,0.))*.35;float y=.75+.25*sin(t*1.1);
c+=vec3(1.,.78,.45)*(exp(-r*46.)*1.5+exp(-r*9.)*.13)*y;c+=vec3(1.,.85,.6)*(g(d.y*170.)*exp(-abs(d.x)*17.)+g(d.x*170.)*exp(-abs(d.y)*22.))*.5*y;return c;}` },
    sun: { c: [.72, .55], g: [1, .7, .4], k: { n: 700, kind: 0, vel: [.004, -.012], size: 2.4, col: [1, .55, .3], a: .7, lit: 1 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u),b=vec3(0.);for(int i=0;i<10;i++){float y=float(i)*.6283,r=.012+.012*float(i%3);b+=S(u+vec2(cos(y)/Q,sin(y))*r);}b*=.1;return c*1.08+b*b*1.25*(1.+.25*sin(t*.9));}` },
    earth: { c: [.5, .5], g: [.6, .8, 1], k: { n: 700, kind: 0, vel: [.0006, 0], size: 1.5, col: [.8, .88, 1], a: .55 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u);vec2 d=q(u,C);float r=length(d);float o=smoothstep(.40,.45,r);vec2 z=floor(u*vec2(760.,428.));c+=o*step(.9975,h(z))*(.35+.5*h(z+3.))*(.7+.3*sin(t*2.+h(z)*60.));c+=vec3(.25,.55,1.)*g((r-.415)*26.)*.22;return c*1.08;}` },
    globe: { c: [.62, .5], g: [.6, .8, 1], still: 1, k: { n: 600, kind: 0, vel: [.0006, 0], size: 1.5, col: [.8, .88, 1], a: .5 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float R=.40,r=length(d)/R,lon=radians(mix(12.,128.,X)),la=radians(18.);vec3 c=vec3(0.);
if(r<1.){vec3 N=vec3(d.x/R,-d.y/R,sqrt(1.-r*r));float y=N.y*cos(la)+N.z*sin(la),z=N.z*cos(la)-N.y*sin(la);float A0=asin(y),O=atan(N.x,z)+lon;vec2 m=vec2(fract(O/6.28318+.5),.5-A0/3.14159);
vec3 e=textureLod(T,m,0.).rgb;float l=max(e.r-e.b*.55,0.);c=e*vec3(.45,.62,1.)*.8+vec3(1.3,.86,.38)*pow(l,.85)*3.6;c+=vec3(1.,.68,.28)*max(textureLod(T,m,2.5).r-.10,0.)*2.6;
float w=f(m*vec2(26.,17.)+vec2(t*.012,0.)),w2=smoothstep(.52,.8,w);vec2 s=vec2((m.x-(134./360.+.5))*2.*cos(radians(22.)),m.y-(.5-22./180.))*vec2(1.,1.);s.x*=1.;float sr=length(s*vec2(180.,180.)),an=atan(s.y,s.x);
float sp=smoothstep(9.,1.5,sr)*(.45+.55*sin(an*2.+log(sr+.25)*4.6+t*.5))*smoothstep(.35,.9,sr);c=mix(c,vec3(.30,.36,.46),clamp(w2*.34+max(sp,0.)*.8,0.,.85));
float day=smoothstep(.0,.9,dot(N,normalize(vec3(-.93,.22,-.32))));c+=vec3(.35,.6,1.)*day*.9;
float ov=(A0-radians(67.))*9.+sin(O*3.+t*.2)*.5+(n(vec2(O*9.,t*.3))-.5)*1.2;c+=vec3(.15,1.,.5)*g(ov*1.5)*(.35+.65*n(vec2(O*34.,t*.9)))*.9*smoothstep(0.,.25,N.z);
c*=mix(1.,.5,pow(r,6.));c+=vec3(.2,.5,1.)*pow(r,9.)*.55;}
else{vec2 z=floor(u*vec2(760.,428.));c+=step(.9975,h(z))*(.35+.5*h(z+3.))*(.7+.3*sin(t*2.+h(z)*60.));c+=vec3(.22,.52,1.)*exp(-(r-1.)*17.)*(.32+.5*smoothstep(.2,-1.,d.x/R));}
return c;}` },
    wave: { c: [.5, .5], g: [1, .85, .5], k: { n: 900, kind: 5, size: 2.2, col: [1, .75, .4], r: [.05, .9], a: .5 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float r=length(d);vec2 o=vec2(0.,.17);float a1=length(d-o),a2=length(d+o),k=92.,w=t*3.4;
float s=cos(a1*k-w)/(1.+a1*2.2)+cos(a2*k-w)/(1.+a2*2.2);float A1=.5+.5*cos((a1-a2)*k);float v=.5+.5*s*.5;vec3 h1=.5+.5*cos(6.283*(vec3(.02,.36,.68)+(d.x*.34+.02)));
vec3 c=mix(vec3(.01,.012,.03),mix(vec3(1.,.42,.12),h1,.38),pow(clamp(s*.5+.5,0.,1.),2.2))*(.22+1.15*A1*A1)*exp(-r*.85);c+=vec3(1.,.85,.6)*(exp(-a1*34.)+exp(-a2*34.))*1.2;return c*(1.+.0*v)*smoothstep(.0,.05,r+.02);}` },
    cable: { c: [.5, .5], g: [.5, .9, 1], k: { n: 1600, kind: 7, size: 2.6, col: [.7, .95, 1], r: [.03, 1.1], a: 1 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);d*=rt(sin(t*.12)*.25);float r=length(d)+1e-3,y=atan(d.y,d.x);vec3 c=vec3(.004,.012,.03);
for(int L0=0;L0<3;L0++){float fL=float(L0),m=16.+fL*14.,z=y/6.28318*m+fL*.37+.12*sin(log(r)*2.+fL),i=floor(z),x=fract(z)-.5,p=log(r)*(1.5-.2*fL),s=h(vec2(i,fL));float e=exp(-abs(x)*mix(26.,12.,clamp(r,0.,1.)));
float j=fract(p*.55-t*(.45+.5*s)+s*7.),b=pow(j,9.)*2.6+pow(fract(p*.55-t*(.45+.5*s)+s*7.+.45),16.)*1.6;vec3 k=mix(vec3(.15,.65,1.),vec3(1.,.74,.34),step(.62,s));k=mix(k,vec3(.4,1.,.85),step(.86,s));c+=k*e*(b+.09)*smoothstep(.02,.35,r)*1.1;}
c+=vec3(.6,.9,1.)*exp(-r*8.5)*.75;return c;}` },
    seabed: { c: [.5, .5], g: [.4, .8, 1], k: { n: 900, kind: 0, vel: [.004, .007], size: 1.8, col: [.5, .8, 1], a: .5 }, s: `
float sm(float a,float b,float k){float e=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,e)-k*e*(1.-e);}
float cx(float z){return .95*sin(z*.30-.25)+.12*sin(z*.9)+.28;}
float wh(vec3 p){p-=vec3(mix(4.2,-3.4,fract(t*.016+.12)),1.75+.08*sin(t*.4),7.6);p.y+=.10*sin(p.x*1.3-t*1.1)*smoothstep(-.6,2.4,p.x);float r=mix(.52,.07,smoothstep(-.2,2.5,p.x));vec3 e=p;e.x=max(abs(p.x-.35)-1.75,0.);float b=length(vec3(e.x,p.yz))-r;vec3 k=p-vec3(2.55,.02,0.);k.x-=abs(k.z)*.45;b=sm(b,length(k*vec3(3.2,9.,1.15))*.24-.16,.14);k=p-vec3(-.7,-.45,0.);k.z=abs(k.z)-.42;b=sm(b,length(k*vec3(1.6,3.,2.2))*.42-.13,.12);return b;}
vec3 fx(vec2 u,float a){vec2 d=q(u,C);vec3 o=vec3(0.,.62,-.6),r=normalize(vec3(d.x,-d.y+.02,.86));float T0=0.,m=0.,gl0=0.,s=0.;vec3 col;vec3 p;
for(int i=0;i<64;i++){p=o+r*T0;float g0=p.y-.10*f(p.xz*1.3)-.05*n(p.xz*5.);vec2 c=vec2(p.x-cx(p.z),p.y-.10);float cb=length(c)-.058;
float w=p.z*.9+t*2.1,b=mod(w,7.);float pl=0.;pl+=exp(-pow((b-1.)*3.2,2.))+exp(-pow((b-2.2)*3.2,2.))+exp(-pow((b-3.4)*3.4,2.))+exp(-pow((b-3.95)*3.4,2.))+exp(-pow((b-4.5)*3.4,2.));gl0+=pl*exp(-max(cb,0.)*13.)*.060/(1.+T0*.09);
float w1=wh(p);s=min(min(g0*.7,cb),w1*.8);if(s<.002+T0*.0006){m=cb<=s+.0005?2.:w1*.8<=s+.0005?3.:1.;break;}T0+=max(s,.012);if(T0>17.)break;}
vec3 fog=mix(vec3(.006,.045,.085),vec3(.03,.24,.40),smoothstep(-.15,.62,r.y));float ray=n(vec2((d.x-.1)*7./(r.y+.55)+t*.05,2.))*n(vec2((d.x-.1)*17./(r.y+.55)-t*.07,5.));fog+=vec3(.12,.50,.68)*pow(max(0.,r.y+.08),1.5)*(.25+1.9*ray);col=fog;
if(m>0.){float e=exp(-T0*.13);if(m<1.5){float k=.5+.5*n(p.xz*22.);vec2 c=vec2(p.x-cx(p.z),p.y-.1);float w=p.z*.9+t*2.1,b=mod(w,7.);float pl=exp(-pow((b-1.)*2.2,2.))+exp(-pow((b-2.2)*2.2,2.))+exp(-pow((b-3.4)*2.4,2.))+exp(-pow((b-3.95)*2.4,2.))+exp(-pow((b-4.5)*2.4,2.));float ca=.5+.5*sin((p.x+n(p.xz*1.7)*1.6)*4.+t*.7)*sin((p.z-n(p.xz*1.3)*1.6)*3.6-t*.5);col=vec3(.055,.125,.155)*(.5+k)+vec3(.05,.20,.24)*pow(ca,4.)*k+vec3(.25,.78,1.)*pl*.60*exp(-abs(c.x)*2.3)*k;}
else if(m<2.5){float w=p.z*.9+t*2.1,b=mod(w,7.);float pl=exp(-pow((b-1.)*2.6,2.))+exp(-pow((b-2.2)*2.6,2.))+exp(-pow((b-3.4)*2.8,2.))+exp(-pow((b-3.95)*2.8,2.))+exp(-pow((b-4.5)*2.8,2.));col=vec3(.10,.17,.20)*(1.+.35*sin(p.z*60.))*(.35+.65*smoothstep(.02,.16,p.y))+vec3(.5,.92,1.)*pl*1.1;}
else{vec2 z=vec2(.02,0.);vec3 N=normalize(vec3(wh(p+z.xyy)-wh(p-z.xyy),wh(p+z.yxy)-wh(p-z.yxy),wh(p+z.yyx)-wh(p-z.yyx)));col=vec3(.012,.05,.075)+vec3(.24,.62,.76)*pow(max(0.,N.y),1.3)*(.45+.55*n(vec2(p.x*5.+t*.2,p.z*7.)))+vec3(.05,.2,.28)*pow(1.-abs(dot(N,r)),3.);e=max(e,.60);}col=mix(fog,col,e);}
return col+vec3(.55,.92,1.)*gl0*1.25;}` },
    grain: { c: [.5, .5], g: [1, .8, .4], k: { n: 500, kind: 0, vel: [.003, .01], size: 5, col: [1, .7, .3], a: .6 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float y=atan(d.y,d.x)+t*.06,r=length(d),R=.36+.035*sin(y*3.+1.)+.02*sin(y*7.+2.)+.012*(n(vec2(y*9.,3.))-.5);vec3 bg=vec3(.13,.024,.016)*(1.3-r);
for(int i=0;i<9;i++){float k=float(i);vec2 p=vec2(h(vec2(k,1.))-.5,h(vec2(k,2.))-.5)*vec2(1.75,1.05);float w=length(d-p-vec2(sin(t*.2+k),cos(t*.17+k))*.02);bg+=vec3(.9,.5,.16)*smoothstep(.13,.02,w)*.13*(.5+.5*sin(t*.8+k*2.));}
vec2 e=d/R;float z=sqrt(max(0.,1.-dot(e,e)*.86));vec2 w=u*vec2(11.,6.2)+3.;float f0=f(w+f(w*.6)*1.4);vec2 bm=vec2(f(w+vec2(.05,0.)+f((w+vec2(.05,0.))*.6)*1.4)-f0,f(w+vec2(0.,.05)+f((w+vec2(0.,.05))*.6)*1.4)-f0)*13.;vec3 N=normalize(vec3(e*.62-bm,z+.2));vec3 l=normalize(vec3(-.5+.5*sin(t*.35),-.7,.72));
float s=max(dot(N,l),0.),sp=pow(max(dot(N,normalize(l+vec3(0.,0.,1.))),0.),34.);vec3 k=mix(vec3(.30,.125,.025),vec3(1.,.66,.22),s)+vec3(1.,.9,.6)*sp*1.35;k*=.62+.7*f0;
float m=smoothstep(R+.006,R-.006,r);return mix(bg,k,m)+vec3(1.,.6,.2)*exp(-abs(r-R)*24.)*.16;}` },
  };
  const FX = { ...V.FX, ...NEW }, W = "../";
  /* 場面：描き方、素材、次の場面の入り口 f、縦長の画面で見せる中心 pc、向き */
  const DEF = {
    start: ["stars", "media/stars.webp", [.5, .5]], galaxy: ["lens", W + "lumen/assets/6.webp", [.674, .466]], sun: ["sun", "media/sun.webp", [.735, .60], "media/sun.mp4"], transit: ["transit", W + "lumen/assets/5.webp", [.682, .534]],
    night: ["globe", "media/earth-night.webp", [.6418, .4714]], storm: ["storm", W + "scope/assets/storm.webp", [.71, .448]], tide: ["tide", W + "lumen/assets/1.webp", [.47, .47]], whale: ["coda", W + "scope/assets/coda.webp", [.685, .475]],
    seabed: ["seabed", "media/stars.webp", [.605, .575]], cable: ["cable", "media/stars.webp", [.5, .5]], train: ["train", W + "privacy/assets/hero0.webp", [.588, .303]], eye: ["eye", W + "lumen/assets/0.webp", [.697, .457]], wave: ["wave", "media/stars.webp", [.5, .5]], film: ["film", W + "lumen/assets/2.webp", [.654, .498]],
    fly: ["fly", W + "scope/assets/fly.webp", [.586, .426]], phone: ["phone", W + "privacy/assets/hero2.webp", [.70, .60]], form: ["leaf", W + "privacy/assets/hero3.webp", [.735, .56]], gate: ["gate", W + "privacy/assets/hero4.webp", [.822, .75]], desk: ["desk", W + "privacy/assets/hero1.webp", [.59, .685]],
    cross: ["cross", W + "privacy/assets/hero5.webp", [.735, .385]], grain: ["grain", "media/stars.webp", [.5, .5]], leak: null, years: null, aurora: ["aurora", W + "lumen/assets/4.webp", [.62, .30]],
    earth: ["earth", "media/earth.webp", [.5, .13], "media/earth.mp4"], hole: ["shadow", W + "scope/assets/shadow.webp", [.669, .48]], return: ["lens", W + "lumen/assets/6.webp", [.674, .466]], end: ["stars", "media/stars.webp", [.5, .5]],
  };
  /* 転換：m=方法、A・B=それぞれの絵で合わせる丸 [横, 縦, 半径（絵の高さを1とする）]、または合わせる一点 */
  const RING = [.669, .462, .41], CUT = {
    "galaxy>sun": { m: "flare", A: [.669, .462], B: [.72, .55] }, "sun>transit": { m: "planet", B: [.684, .538, .137] }, "transit>night": { m: "disc", A: [.684, .538, .137], B: [.62, .5, .40] },
    "night>storm": { m: "spin", A: [.700, .455], B: [.71, .448] }, "storm>tide": { m: "cloud", A: [.71, .448], B: [.62, .45] }, "tide>whale": { m: "plunge" }, "whale>seabed": { m: "sonar", A: [.33, .44], B: [.605, .575] }, "cable>train": { m: "whip" },
    "train>eye": { m: "lid", A: [.588, .303], B: [.695, .462] }, "film>fly": { m: "disc", A: [.655, .497, .50], B: [.581, .442, .205] }, "fly>phone": { m: "flash", A: [.581, .442], B: [.70, .60] }, "phone>form": { m: "screen", A: [.70, .60], B: [.735, .47] },
    "form>gate": { m: "touch", A: [.716, .600], B: [.835, .77] }, "gate>desk": { m: "sheet" }, "desk>cross": { m: "slats" }, "cross>grain": { m: "disc", A: [.732, .367, .092], B: [.5, .5, .36] }, "aurora>earth": { m: "lift" },
    "earth>hole": { m: "eclipse", A: [.508, .5, .43], B: [.672, .49, .275] }, "hole>return": { m: "disc", A: [.672, .49, .30], B: RING },
  }, MODE = ["dive", "disc", "flare", "planet", "spin", "cloud", "plunge", "sonar", "whip", "lid", "flash", "screen", "touch", "sheet", "slats", "lift", "eclipse"];
  const TURN = at("film"), HOLD = arts.map((a) => (a.id === "start" ? .55 : a.id === "end" ? .5 : 1.0)), MOVE = .95, K = 17;
  const starts = []; let total = 0; HOLD.forEach((h, i) => { starts.push(total); total += h + (i < LAST ? MOVE : 0); });
  const mid = (i) => starts[i] + HOLD[i] * .5;

  const canvas = $("#view"), gold = $("#gold"), stage = $("#stage"), run = $("#run"), bridge = $("#bridge"), shade = $("#shade");
  const gl = calm ? null : canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", preserveDrawingBuffer: SHOT });
  try { if (!gl || !V) throw 0; boot(); } catch (e) { if (e) console.error(e); still(); }

  function still() {                                        // 動かさない画面
    root.classList.remove("film"); $$(".still").forEach((i) => (i.src = i.dataset.src)); $$(".inset video").forEach((v) => (v.controls = true));
  }

  function boot() {
    /* ---- 準備 ---- */
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = (vs, fs, attr) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); const f = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, attr); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(f)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[x] = gl.getUniformLocation(p, x); } return { p, u }; };
    const buf = (d, n) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); return v; };
    const quad = buf(new Float32Array([-1, -1, 3, -1, -1, 3]), 2), SD = new Float32Array(26000 * 4); let z0 = 7; for (let i = 0; i < SD.length; i++) { z0 = (Math.imul(z0, 1664525) + 1013904223) >>> 0; SD[i] = z0 / 4294967296; } const seeds = buf(SD, 4);
    const HEAD = V.HEAD + "uniform float X;\n", dots = prog(V.VS && V.PV, V.PF, "s"), progs = {};
    const getProg = (n) => (progs[n] ||= prog(V.VS, HEAD + `const float WARP=0.;` + FX[n].s + V.TAIL, "p"));
    const comp = prog(V.VS, `#version 300 es
precision highp float;precision highp int;uniform sampler2D a,b;uniform vec2 d,R;uniform float bs,ba,zb,t,dim,p;uniform vec3 L[14],O;uniform float lit;uniform int mode;in vec2 v;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float f(vec2 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=k*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;k*=.5;}return s;}
float S(float a,float b,float x){float q=clamp((x-a)/(b-a),0.,1.);return q*q*(3.-2.*q);}
vec3 A(vec2 p){return texture(a,vec2(p.x,1.-p.y)).rgb;}vec3 B(vec2 p){return texture(b,vec2(p.x,1.-p.y)).rgb;}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 cut(){float asp=R.x/R.y,pi=3.14159;vec2 q=(v-O.xy)*vec2(asp,1.),k=vec2(1./asp,1.);float r=length(q),y=atan(q.y,q.x),bell=sin(pi*p);
if(mode==1||mode==16){float w=O.z,in0=S(w+.012,w-.012,r),wi=mode==16?S(.42,.62,p):S(.26,.56,p),wo=mode==16?S(.46,.80,p):S(.40,.78,p);vec3 x=A(v),z=B(v);
 if(mode==16){vec2 e=q/w;float l=dot(e,normalize(vec2(-1.,-.35)))+1.55-p*4.6;x*=mix(1.,mix(.02,1.,S(-.12,.55,l)),in0*S(0.,.1,p));x+=vec3(.3,.6,1.)*exp(-abs(r-w)*70.)*bell*.8*S(.3,.5,p);z+=vec3(1.,.62,.25)*exp(-abs(r-w)*22.)*(1.-S(.5,.95,p))*S(.38,.55,p)*1.1;}
 vec3 c=mix(mix(x,z,wo),mix(x,z,wi),in0);if(mode==1)c+=vec3(1.,.80,.48)*exp(-abs(r-w)*46.)*bell*bell*.75;return c;}
if(mode==2){float g=exp(-r*r/(.004+bell*bell*bell*.9));vec3 c=mix(A(v+(O.xy-v)*S(0.,.6,p)*.35),B(v),S(.40,.56,p));float ry=pow(.5+.5*sin(y*14.+n(vec2(y*5.,1.))*6.),6.)*exp(-r*2.)*bell;c*=1.-.45*bell;c+=(vec3(1.,.74,.40)*g*.95+vec3(1.,.50,.20)*(ry*.55+exp(-r*3.2)*.55))*pow(bell,2.2);return c+vec3(1.,.95,.85)*exp(-r*r/(.0015+.05*pow(bell,6.)))*pow(bell,3.)*.8;}
if(mode==3){float e1=S(0.,.42,p),e2=S(.40,1.,p);vec2 m=mix(mix(vec2(1.55,.36),vec2(.52,.5),e1),O.xy,e2);float mxR=.56*length(vec2(asp,1.))+.06;float w=p<.42?mix(.40,mxR,pow(e1,2.4)):mix(mxR,O.z,1.-pow(1.-e2,2.6));vec2 z=(v-m)*vec2(asp,1.);float l=length(z),i0=S(w+.004,w-.004,l);vec3 c=p<.42?A(v):B(v);
 float lim=exp(-abs(l-w)*mix(26.,60.,e2))*(.35+.65*S(.2,-1.,z.x/w));vec3 dk=vec3(.004,.005,.008)*(1.-l/w);c=mix(c,mix(dk,c,S(.93,1.,p)),i0);return c+vec3(1.,.52,.2)*lim*(1.-S(.8,1.,p))*.9*S(0.,.08,p);}
if(mode==4){float s1=exp(-r*1.3);vec2 x=O.xy+rt(-p*p*5.*s1)*q*k,z=O.xy+rt((1.-p)*(1.-p)*4.4*s1)*q*k;float sp=.5+.5*sin(y*2.+log(r+.03)*5.+p*9.),m=S(-.12,.22,p*1.75-.38-r*.42+(sp-.5)*.36+(f(q*5.+p)-.5)*.5);vec2 ix=abs(x-.5),iz=abs(z-.5);vec3 c=mix(A(x)*S(.5,.44,max(ix.x,ix.y)-.02*(1.-bell)*6.),B(z)*mix(1.,S(.5,.40,max(iz.x,iz.y)),S(0.,.3,1.-p)),m);return c+vec3(.62,.72,.86)*pow(sp,2.)*exp(-r*1.8)*bell*bell*.42*f(q*7.+rt(p*4.)[0]*2.);}
if(mode==5){vec2 z=v*vec2(asp,1.);float fg=f(z*vec2(2.4,1.3)+vec2(0.,p*7.))*.65+f(z*vec2(6.,2.2)+vec2(3.,p*15.))*.45,bb=pow(bell,2.6),m=S(.66-bb*1.0,.98-bb*.60,fg+bb*.22);vec3 c=mix(A(v+vec2(0.,p*p*.16)),B(v-vec2(0.,(1.-p)*(1.-p)*.22)),S(.46,.56,p));vec3 cl=mix(vec3(.80,.86,.93),vec3(.10,.17,.27),S(.35,.8,p))*(.45+.75*fg);c=mix(c,cl,m);float rn=pow(n(vec2(z.x*170.,z.y*3.-p*46.)),13.);return c+vec3(.65,.85,1.)*rn*bell*.9*S(.25,.6,p);}
if(mode==6){float e=S(.04,.92,p),wl=mix(1.16,-.24,e),wv=.035*sin(v.x*8.+p*16.)+.02*sin(v.x*19.-p*23.)+.03*(f(vec2(v.x*7.,p*7.))-.5),dy=v.y-wl-wv;vec3 up=A(v+vec2(0.,e*.34)),c;
 if(dy>0.){float g=exp(-dy*4.);vec2 z=v+vec2(sin(v.y*34.+p*32.),cos(v.x*26.+p*25.))*.012*(g+.25*bell);c=B(z-vec2(0.,(1.-e)*.30));c+=vec3(.15,.62,.80)*g*.55*bell;
  for(int i=0;i<3;i++){float fi=float(i),sc=9.+fi*8.;vec2 bq=vec2(v.x*asp,v.y+p*(2.4+fi*.9))*sc,id=floor(bq),bf=fract(bq)-.5-(vec2(h(id),h(id+7.))-.5)*.5;float br=.05+.20*h(id+3.),l=length(bf);c+=vec3(.7,.95,1.)*step(.60,h(id+11.))*(S(br,br-.05,l)-S(br-.03,br-.10,l)*.8)*exp(-dy*2.3)*bell*.9;}}
 else c=up;return c+vec3(.72,.97,1.)*(exp(-abs(dy)*85.)*.95+exp(-abs(dy)*16.)*.22)*S(0.,.08,p)*S(1.,.9,p);}
if(mode==7){float sp=2.15,tm=p*1.22;float T[5];T[0]=0.;T[1]=.16;T[2]=.32;T[3]=.40;T[4]=.48;float s1=0.,gl=0.;for(int i=0;i<5;i++){float w=(tm-T[i])*sp;if(w>0.){float x=(r-w)*mix(26.,13.,clamp(w,0.,1.)),e=exp(-x*x);s1+=e*x*.03;gl+=e*(1.-.35*clamp(w,0.,1.));}}
 float wl=(tm-T[4])*sp,m=S(wl+.03,wl-.20,r)*step(0.,wl);vec2 z=v+normalize(q+1e-4)*k*s1;vec3 c=mix(A(z)*(1.-.45*S(.1,.6,p)),B(z),m);return c+vec3(.36,.86,1.)*gl*.42*(1.-S(.86,1.,p));}
if(mode==8){float l=bell*bell*.62,j=h(gl_FragCoord.xy+t);vec3 c=vec3(0.);float mx=S(.42,.58,p);for(int i=0;i<18;i++){float w=(float(i)+j)/18.-.5;vec2 z=v+vec2(w*l,0.);c+=mix(A(fract(mix(v,.5+(v-.5)*(1.-.5*p),1.)+vec2(w*l+p*p*.5,0.))),B(clamp(z-vec2((1.-p)*(1.-p)*.35,0.),0.,1.)),mx);}c/=18.;
 float ln=0.;for(int i=0;i<3;i++){float fi=float(i),yy=v.y*(46.+fi*34.),id=floor(yy);float s=h(vec2(id,fi)),x=fract(v.x*.38+p*(4.+s*7.)+s*9.);ln+=step(.72,s)*pow(x,7.)*S(.5,.0,abs(fract(yy)-.5))*(.4+s);}
 vec3 tint=mix(vec3(.45,.85,1.),vec3(1.,.42,.26),S(.35,.7,p));c+=tint*ln*bell*bell*1.5;float pl=fract(v.x*.7+p*5.2),bar=S(.0,.05,pl)*S(.30,.24,pl);return c*(1.-.92*bar*S(.34,.46,p)*S(.86,.66,p));}
if(mode==9){float op=p<.5?1.-S(.16,.47,p):S(.53,.86,p);op=max(op,0.);float xx=(v.x-.5)*1.05,H=.86*(1.-xx*xx*1.7),up=.5-H*op*1.05+.06*(1.-op),lo=.5+H*op*.86+.06*(1.-op);float ls=.012*n(vec2(v.x*150.+sin(v.x*9.)*8.,1.))*S(.0,.3,op+.15),e1=S(up-.035,up+.055+ls*3.,v.y),e2=S(lo+.035,lo-.045,v.y),m=e1*e2;vec3 c=p<.5?A(v):B(v);float bl=(1.-op);c*=1.-.35*bl;
 vec3 lid=vec3(.052,.026,.020)*(.55+.45*n(v*vec2(asp,1.)*vec2(120.,150.)))*(.7+.9*exp(-abs(v.y-(v.y<.5?up:lo))*13.));if(p<.10||p>.93)return c;return mix(lid,c,m);}
if(mode==10){float g=0.;float yy=y;for(int i=0;i<3;i++){float fi=float(i),w=abs(f(vec2(cos(yy),sin(yy))*(2.1+fi*1.7)+vec2(log(r+.02)*(1.5+fi*.4)+fi*9.,fi*3.))-.5);g+=pow(1.-w,mix(58.,80.,fi*.5))*(.85-fi*.2);}float fr=S(p*2.6+.05,p*2.6-.28,r),pu=exp(-pow((r-p*2.5)*5.,2.));vec3 c=mix(A(v),B(v),S(.46,.72,p-r*.10+.04));c*=1.-.55*bell;float ds=pow(bell,1.4);
 c+=mix(vec3(1.,.42,.22),vec3(.35,.72,1.),S(.15,.6,p))*(g*fr*1.35+pu*.35)*ds;return c+vec3(.45,.72,1.)*exp(-pow((p-.52)*9.,2.))*.55;}
if(mode==11){float w=exp(-pow((p-.5)*6.2,2.));vec3 x=A(v),z=B(v);float g=dot(z,vec3(.33)),ol=1.-S(.55,.98,p);z=mix(z,vec3(g)*vec3(1.12,1.02,.86)*1.25+.07,ol*.75);vec3 c=mix(x,z,S(.44,.56,p));return mix(c,mix(vec3(.62,.86,1.),vec3(1.,.97,.88),S(.4,.6,p)),w*.97);}
if(mode==12){float w=S(.14,.9,p)*1.9,m=S(w+.006,w-.05,r),s1=0.,gl=0.;for(int i=0;i<3;i++){float x=(r-w+float(i)*.085)*24.,e=exp(-x*x);s1+=e*x*.02;gl+=e*(1.-.3*float(i));}vec2 z=v+normalize(q+1e-4)*k*s1*bell;vec3 c=mix(A(z),B(z),m);return c+vec3(1.,.93,.80)*(gl*.34*(1.-S(.6,1.,p))+exp(-r*r*900.)*S(0.,.1,p)*S(.42,.16,p)*2.+exp(-r*18.)*S(0.,.12,p)*S(.5,.2,p)*.6);}
if(mode==13){vec2 dr=normalize(vec2(1.,.30));float x=dot((v-.5)*vec2(asp,1.),dr),e=S(0.,1.,p),L0=mix(-1.75,1.15,e)*max(asp*.62,.8),wd=.92;float y0=dot((v-.5)*vec2(asp,1.),vec2(-dr.y,dr.x));L0+=.035*sin(y0*3.+p*5.);float bk=x-L0,fr=x-(L0+wd);vec3 c=bk<0.?B(v-vec2((1.-e)*.10,0.)):A(v+vec2(e*.10,0.));
 c*=1.-.6*exp(-max(fr,0.)*7.)*step(0.,fr)*bell;c*=1.-.5*exp(-max(-bk,0.)*9.)*step(bk,0.)*bell;if(bk>=0.&&fr<=0.){float uu=bk/wd,fb=f(vec2(x*26.,y0*22.))*.6+f(vec2(x*120.,y0*110.)+3.)*.4;float sh=.55+.45*sin(uu*pi)+.16*sin(uu*9.+p*7.);vec3 pp=mix(vec3(.93,.91,.86),vec3(.78,.55,.27),S(.62,.70,uu)*0.+S(.35,.8,p));c=pp*(.62+.30*fb)*sh;c*=.86+.14*S(0.,.02,uu)*S(1.,.985,uu);}return c;}
if(mode==14){vec2 z=(v-.5)*vec2(asp,1.);mat2 M=rt(.50);vec2 l=M*z;float N=7.5,id=floor(l.x*N),fx=fract(l.x*N)-.5,dl=(id+N)/(2.*N),th=S(0.,1.,clamp(p*1.9-dl*.9,0.,1.))*pi,c0=cos(th),ac=max(abs(c0),.02);float g=fx/ac;vec2 l2=vec2((id+.5+g)/N,l.y),z2=transpose(M)*l2;vec2 s=z2*k+.5;vec3 c;if(abs(g)>.5){float edge=S(.62,.5,abs(g));c=vec3(1.,.80,.50)*(.10+.75*exp(-abs(fx)*5.))*bell;}else{c=c0>0.?A(s):B(s);float lt=pow(1.-ac,1.4);c=mix(c,vec3(1.,.90,.72)*(.55+.45*c),lt*.75*bell);c*=1.-.35*S(.40,.5,abs(g))*bell;}return c;}
if(mode==15){float e=S(0.,1.,p),x=(v.x-.5)*asp,cv=x*x*mix(.02,.30,e),hz=mix(-.20,1.22,e)+cv,dy=v.y-hz;vec3 c;if(dy>0.){float l=bell*.22,j=h(gl_FragCoord.xy+t);c=vec3(0.);for(int i=0;i<10;i++)c+=A(vec2(v.x,v.y-e*.75+(float(i)+j-5.)/10.*l*.5+cv*.3));c/=10.;c*=1.-.6*S(.4,1.,p);}else c=B(v+vec2(0.,(1.-e)*.42));
 float g=exp(-abs(dy)*60.)*1.2+exp(-max(-dy,0.)*9.)*step(dy,0.)*.45+exp(-max(dy,0.)*16.)*step(0.,dy)*.4;float ry=.7+.3*n(vec2(x*42.,p*6.));return c+mix(vec3(.2,1.,.55),vec3(.30,.66,1.),S(.2,.7,p))*g*bell*ry;}
return A(v);}
void main(){vec2 s=vec2(v.x,1.-v.y),F=vec2(.5+d.x,.5-d.y);vec3 c;
if(mode>0)c=cut();
else{if(zb>.004){c=vec3(0.);float j=h(gl_FragCoord.xy+t);for(int i=0;i<12;i++){vec2 p=mix(s,F,(float(i)+j)/12.*zb);c+=vec3(texture(a,p).r,texture(a,mix(p,F,zb*.012)).g,texture(a,mix(p,F,zb*.024)).b);}c/=12.;c*=1.-.38*smoothstep(0.,.08,zb)*smoothstep(.25,1.1,dot(c,vec3(.34)));}else c=texture(a,s).rgb;
if(bs>0.){float asp=R.x/R.y,mn=min(asp,1.);vec2 l=(v-.5-d)/bs*vec2(asp,1.);float r=length(l)/mn,w=smoothstep(.56,1.,bs),R0=mix(.41,length(vec2(max(asp,1./asp),1.))*.5+.62,w),e=mix(.16,.5,w),m=smoothstep(R0,R0-e,r)*ba;
 vec3 k=texture(b,s).rgb;c=mix(c*(1.-.35*smoothstep(R0*2.2,R0,r)*ba*(1.-w)),k,m);c+=vec3(1.,.76,.40)*exp(-pow((r-R0+e*.35)*9.,2.))*.42*ba*(1.-w);}}
float asp=R.x/R.y;vec3 g=vec3(0.);for(int i=0;i<14;i++){vec2 q=(v-L[i].xy)*vec2(asp,1.);float r=length(q),k=1.-float(i)/14.;if(i==0){g+=vec3(1.,.93,.78)*(exp(-r*r*26000.)*1.6)+vec3(1.,.72,.34)*(exp(-r*85.)*.75+exp(-r*20.)*.13);g+=vec3(1.,.82,.5)*(exp(-abs(q.y)*900.)*exp(-abs(q.x)*42.)+exp(-abs(q.x)*900.)*exp(-abs(q.y)*52.))*.55;}else g+=vec3(1.,.66,.30)*exp(-r*r*mix(16000.,42000.,1.-k))*k*k*.42;}
c+=g*lit;c*=dim;c*=1.-.26*pow(length(v-.5)*1.28,2.6);c+=(h(gl_FragCoord.xy+t*3.)-.5)/220.;o=vec4(c,1.);}`, "p");
    let FW = 0, FH = 0, fbo = [];
    function size() {
      const s = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.5 : 1.5) * quality, w = Math.max(2, Math.round(stage.clientWidth * s)), h = Math.max(2, Math.round(stage.clientHeight * s)); if (w === FW && h === FH) return; FW = canvas.width = w; FH = canvas.height = h;
      fbo.forEach((f) => { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); }); fbo = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; });
    }
    let quality = +(q.get("q") || 1);

    /* ---- 素材 ---- */
    const tex = {};
    function texture(src, vid) {
      const T = (tex[src] ||= { src, ok: false, Q: 1.7777 }); T.used = clock;
      if (!T.img) { const im = (T.img = new Image()); im.decoding = "async"; im.onload = () => { const up = () => { T.id = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.id); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); wrap(gl.LINEAR_MIPMAP_LINEAR); T.Q = im.naturalWidth / im.naturalHeight; T.ok = true; }; im.decode ? im.decode().then(up, up) : up(); }; im.src = src; }
      if (vid && !T.v) { const v = (T.v = document.createElement("video")); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto" }); v.src = vid; v.addEventListener("playing", () => (T.live = true)); }
      return T;
    }
    const wrap = (min) => { for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); };
    const L = ids.map((id) => { const d = DEF[id]; return d && { id, fx: d[0], src: d[1], f: d[2], vid: d[3], Q: d[0] === "globe" ? 1.7777 : 0 }; });
    let clock = 0;
    function need(i) { const l = L[i]; if (!l) return null; const T = texture(l.src, l.vid); if (T.ok) getProg(l.fx); return T; }

    /* ---- 一つの場面を描く。k=近づき方、c=画面の中心に来る絵の位置 ---- */
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 }, OV = .97;
    const inv = (p) => [(p[0] - .5 + mouse.sx * .008) / OV + .5, (p[1] - .5 + mouse.sy * .008) / OV + .5];   // 描く側の余白と視差を打ち消す
    function win(l) { const Q = l.Q || texture(l.src).Q, asp = FW / FH, w = [Math.min(1, asp / Q), Math.min(1, Q / asp)], p = l.pc || l.f; return { Q, w, c: [asp < 1 ? clamp(p[0], w[0] / 2, 1 - w[0] / 2) : l.id === "earth" ? .36 : .5, .5] }; }
    function paint(i, target, k, c, X) {
      const l = L[i], T = texture(l.src, l.vid), F = FX[l.fx], W0 = win(l); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[target].f); gl.viewport(0, 0, FW, FH); gl.disable(gl.BLEND);
      if (!T.ok) { gl.clearColor(.01, .01, .015, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.id);
      if (T.v) { if (T.v.paused && !SHOT) T.v.play().catch(() => {}); if (T.live && T.v.readyState >= 2 && T.v.currentTime !== T.ct) { T.ct = T.v.currentTime; try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, T.v); if (!T.flat) { T.flat = true; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); } } catch { T.live = false; } } }
      const w = [W0.w[0] / k, W0.w[1] / k], M = [w[0], w[1], c[0] - w[0] / 2, c[1] - w[1] / 2], P = getProg(l.fx);
      const set = ({ p, u }, at) => { gl.useProgram(p); gl.uniform1i(u.T, 0); gl.uniform4fv(u.M, M); gl.uniform4f(u.P, 0, 0, 0, 0); gl.uniform2f(u.I, mouse.sx, mouse.sy); gl.uniform1f(u.t, clock); gl.uniform1f(u.Q, W0.Q); gl.uniform1f(u.A, 9); gl.uniform2fv(u.C, at || F.c); };
      set(P); gl.uniform4f(P.u.W, 0, 0, 9, 0); gl.uniform3fv(P.u.G, F.g); gl.uniform1f(P.u.X, X); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const d = F.k, u = dots.u; set(dots, d.at); gl.uniform1i(u.K, d.kind); gl.uniform1i(u.lit, T.flat ? 0 : d.lit || 0); gl.uniform1f(u.H, FH / 820 * Math.pow(clamp(k, .05, 6), .7)); gl.uniform1f(u.Z, d.size * 2.2); gl.uniform1f(u.al, d.a); gl.uniform3fv(u.G, d.col);
      gl.uniform4fv(u.V, d.kind === 0 ? [...d.vel, 0, 0] : [d.e || 1, d.sp || 1, d.in || 0, 0]); const n = d.r || d.box || [0, 1]; gl.uniform4f(u.N, n[0], n[1], 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(seeds); gl.drawArrays(gl.POINTS, 0, Math.round(d.n * (FW * FH > 9e5 ? 1 : .55)));
    }
    /* 外側の場面 o の一点に、内側の場面 i が入っている。z=0 で o だけ、z=1 で i だけ */
    function nest(o, i, z) {
      const k = Math.pow(K, z), a = L[o], b = i === null ? null : L[i], A = win(a), F = inv(a.f), d0 = [(F[0] - A.c[0]) / A.w[0], (F[1] - A.c[1]) / A.w[1]], e = 1 - smooth(z), d = [d0[0] * e, d0[1] * e], ko = 1.05 * k;
      paint(o, 0, ko, [F[0] - d[0] * A.w[0] / ko, F[1] - d[1] * A.w[1] / ko], 1); const s = k / K;
      if (b) { const B = win(b); paint(i, 1, s, [B.c[0] - d[0] * B.w[0] / s, B.c[1] - d[1] * B.w[1] / s], b.id === "night" ? 0 : 1); }
      return { d, s: b ? s : 0, view: null };
    }
    /* 転換のときのカメラ。F=絵の中の点、P=その点を置く画面の位置、k=大きさ */
    const cam = (i, target, k, F, P, X) => { const A = win(L[i]), u = inv(F); paint(i, target, k, [u[0] - (P[0] - .5) * A.w[0] / k, u[1] - (P[1] - .5) * A.w[1] / k], X ?? 1); };
    const endK = (i) => (i < TURN ? 1.05 : 1), startK = (i) => (i > TURN ? 1.05 : 1);
    const rest = (i, F, k) => { const A = win(L[i]), f = inv(L[i].f), q0 = [(f[0] - A.c[0]) / A.w[0] + .5, (f[1] - A.c[1]) / A.w[1] + .5], u = inv(F); return [(u[0] - f[0]) / A.w[0] * k + q0[0], (u[1] - f[1]) / A.w[1] * k + q0[1]]; };
    function splice(i, n, C, p) {                           // 二つの場面を、C の方法でつなぐ
      const e = smooth(p), kA = endK(i), kB = startK(n), Xn = L[n].id === "night" ? 0 : 1, fA = C.A || L[i].f, fB = C.B || L[n].f, pA = rest(i, fA, kA), pB = rest(n, fB, kB); let O = [.5, .5, .3];
      if (C.m === "disc" || C.m === "eclipse") { const rA = C.A[2] / win(L[i]).w[1] * kA, rB = C.B[2] / win(L[n]).w[1] * kB, g = smooth(clamp(p * 1.12 - .04)), R = Math.exp(lerp(Math.log(rA), Math.log(rB), g)), P = [lerp(pA[0], pB[0], g), lerp(pA[1], pB[1], g)]; cam(i, 0, kA * R / rA, fA, P); cam(n, 1, kB * R / rB, fB, P, Xn); return [...P, R]; }
      const near = { flare: [2.6, 1.5], spin: [2.3, 1.9], cloud: [2.4, 1.25], sonar: [1.18, 1.5], lid: [5.2, 1.9], flash: [1.7, 1.35], screen: [7.5, 5.2], touch: [1.35, 1.5], planet: [1.12, 1.04], slats: [1.1, 1.16], sheet: [1.05, 1.08] }[C.m] || [1.06, 1.06];
      const up = clamp(p / .56), dn = clamp((p - .42) / .58), zA = kA * Math.pow(near[0], up * up), zB = kB * Math.pow(near[1], (1 - dn) * (1 - dn)); let PA = pA, PB = pB;
      if (["flare", "spin", "cloud", "sonar", "touch"].includes(C.m)) { const g = smooth(p); PA = PB = [lerp(pA[0], pB[0], g), lerp(pA[1], pB[1], g)]; O = [...PA, .3]; } else if (C.m === "lid" || C.m === "screen") { const g = smooth(up); PA = [lerp(pA[0], .5, g), lerp(pA[1], .5, g)]; const b = smooth(dn); PB = [lerp(.5, pB[0], b), lerp(.5, pB[1], b)]; O = [...(p < .5 ? PA : PB), .3]; }
      else if (C.m === "planet") O = [...pB, C.B[2] / win(L[n]).w[1] * kB]; else if (C.m === "flash") O = [...pA, .3]; else O = [lerp(pA[0], pB[0], e), lerp(pA[1], pB[1], e), .3];
      cam(i, 0, zA, fA, PA); cam(n, 1, zB, fB, PB, Xn); return O;
    }
    /* 絵の位置 → 画面の位置（0〜1） */
    const where = (i, p, k = 1) => { const A = win(L[i]), u = inv(p); return [(u[0] - A.c[0]) / A.w[0] * k + .5, (u[1] - A.c[1]) / A.w[1] * k + .5]; };

    /* ---- 金粉の場面 ---- */
    let E = null, G = null; const iLeak = at("leak"), iYears = at("years"), iGrain = at("grain"), iAur = at("aurora");
    function goldReady() {
      if (G) return true; if (!E) { E = window.Grain.make(gold, { keep: SHOT }); if (!E) return false; }
      const small = innerWidth < 760, unit = small ? 4000 : 1000, w = stage.clientWidth, h = stage.clientHeight, asp = w / h, narrow = w <= 820 || asp <= 1; gs = Math.min(devicePixelRatio || 1, 1.5) * quality; gold.style.visibility = "visible"; E.resize(gs);
      const box = narrow ? { w: Math.min(1.7, asp * 1.72), h: .98, short: w < 620 } : { w: Math.min(2, asp * .98), h: 1.36, short: w < 1180 }, m = window.buildShapes(unit, box, '"Mincho", serif'), N = m.targets[0].length / 4, R = window.Grain.rng(5), one = new Float32Array(N * 4), sky = new Float32Array(N * 4);
      for (let i = 0; i < N; i++) {
        const j = i * 4, a = R() * 6.283, r = Math.sqrt(-Math.log(1 - R() * .99)) * .004; one.set([Math.cos(a) * r, Math.sin(a) * r, (R() - .5) * .004, .49], j);
        const c = Math.floor(R() * 4), x = (R() - .5) * 2.9 * Math.max(asp, 1), y = -.15 + c * .16 + .16 * Math.sin(x * 1.7 + c * 1.3) + .07 * Math.sin(x * 4.1 + c); sky.set([x, y + Math.pow(R(), 1.7) * .85, (c - 1.5) * .25 + (R() - .5) * .05, 1 + .2 + .24 * R()], j);
      }
      E.setShapes([one, m.targets[0], m.targets[1], sky], m.seeds); const X = narrow ? 0 : .28, Y = narrow ? .34 : .06;
      const cams = [{ zoom: 1.5, rot: [0, 0], off: [0, 0] }, { zoom: 1, rot: [-.09, .03], off: [X, Y] }, { zoom: narrow ? .95 : .88, rot: [-.12, .07], off: [narrow ? 0 : X + .05, Y] }, { zoom: 1, rot: [0, 0], off: [0, 0] }];
      const tags = m.labels[1].map((l) => { const el = document.createElement("span"); el.innerHTML = l.html; $("#tags").append(el); return { el, ...l }; }); G = { m, box, cams, size: (unit === 1000 ? .0030 : .0050) * (narrow ? .85 : 1), narrow, tags }; return true;
    }
    let gs = 1; const rip = new Float32Array(16), wv = [0, 0, 9, 0];
    function drawGold(g) {                                  // g: 0=一粒 1=漏 2=年 3=空へ
      const a = Math.min(2, Math.floor(g)), b = a + 1, m = clamp(g - a), e = smooth(m), A = G.cams[a], B = G.cams[b], mix = (k) => (Array.isArray(A[k]) ? A[k].map((v, i) => lerp(v, B[k][i], e)) : lerp(A[k], B[k], e)), drip = clamp(1 - Math.abs(g - 1) * 2.2), dark = clamp(g) * clamp(3 - g);
      const rot = mix("rot"), st = { a, b, mix: m, time: clock, zoom: mix("zoom"), center: [0, 0, 0], rot: [rot[0] + mouse.sx * .09, rot[1] - mouse.sy * .03], off: mix("off"), floor: G.m.floor - (g < 1 ? (1 - e) * .7 : g > 2 ? e * .9 : 0), size: G.size, drip, calm: 0, ptr: [0, 0, 0, 0], wave: wv, light: [mix("off")[0] * .9, .3], rip, base: [.012 + .125 * dark, .011 + .018 * dark, .014 + .006 * dark], glow: .95, reflect: true };
      const asp = gold.clientWidth / gold.clientHeight; for (let i = 0; i < 4; i++) { const d = G.box.drips?.[i * 2 % (G.box.drips.length || 1)]; if (!d) continue; const f = (clock * .24 + i * .27) % 1; rip[i * 4] = d[0] * st.zoom + st.off[0] * asp; rip[i * 4 + 1] = G.m.floor * st.zoom + st.off[1] - .03; rip[i * 4 + 2] = f * .5; rip[i * 4 + 3] = drip * (1 - f) * (1 - f); }
      E.draw(st); const o = clamp(1 - Math.abs(g - 2) * 5); for (const l of G.tags) { l.el.style.opacity = o; if (o > 0) { const [x, y] = E.project(l.p, st), w = (l.w ||= l.el.offsetWidth), h = (l.h ||= l.el.offsetHeight); l.el.style.transform = `translate(${x - w / 2}px,${y + (l.cls === "under" ? 10 : -h - 12)}px)`; } }
    }

    /* ---- 引き出し線の札 ---- */
    const NS = "http://www.w3.org/2000/svg", svg = $("#lines"), marks = [];
    arts.forEach((el, i) => JSON.parse(el.dataset.labels || "[]").forEach(([x, y, html], j) => { const s = document.createElement("span"), l = document.createElementNS(NS, "line"), c = document.createElementNS(NS, "circle"); s.innerHTML = html; c.setAttribute("r", 5); $("#tags").append(s); svg.append(l, c); marks.push({ i, j, p: [x, y], s, l, c }); }));
    function labels(i, o, k) {
      const w = stage.clientWidth, h = stage.clientHeight;
      for (const m of marks) {
        const on = m.i === i ? o : 0; if (!on) { if (m.on) { m.s.style.opacity = m.l.style.opacity = m.c.style.opacity = 0; m.on = false; } continue; } m.on = true;
        const [u, v] = where(i, m.p, k), x = u * w, y = v * h, W1 = (m.w ||= m.s.offsetWidth), H1 = (m.h ||= m.s.offsetHeight), left = x + 60 + W1 > w - (w < 821 ? 56 : 130), dx = (left ? -1 : 1) * (w < 821 ? 26 : 54), dy = y < 130 ? 44 : y > h - 120 ? -46 : m.j % 2 ? 46 : -46, ex = x + dx * on, ey = y + dy * on;
        const hide = x < 0 || x > w || y < 40 || y > h * (w < 821 ? .56 : .95) ? 0 : on; m.s.style.opacity = hide; m.l.style.opacity = hide * .8; m.c.style.opacity = hide; m.s.style.transform = `translate(${left ? ex - W1 - 8 : ex + 8}px,${ey - H1 / 2}px)`;
        for (const [a, b] of [["x1", x + dx * .1], ["y1", y + dy * .1], ["x2", ex], ["y2", ey]]) m.l.setAttribute(a, b); m.c.setAttribute("cx", x); m.c.setAttribute("cy", y);
      }
    }

    /* ---- 大きさの目盛り ---- */
    const depth = $("#depth"), pts = [], down = TURN - 1, up = LAST - TURN;
    for (let i = 0; i <= LAST; i++) pts.push(i <= TURN ? [8, 100 * i / TURN * .97] : [46, 100 * (1 - (i - TURN) / up) * .97]); 
    depth.innerHTML = `<div class="rail"></div><div class="rail r"></div><i class="fill"></i><i class="fill r"></i>`;
    const [f1, f2] = depth.querySelectorAll(".fill"), out = document.createElement("output"); depth.append(out);
    arts.forEach((a, i) => { if (!a.dataset.scale) return; const e = document.createElement("a"); e.href = "#" + ids[i]; e.setAttribute("aria-label", `${a.dataset.scale}　${a.querySelector("h2").textContent}`); e.title = a.querySelector("h2").textContent; e.style.cssText = `position:absolute;left:${pts[i][0] / 54 * 100}%;top:${pts[i][1]}%;width:22px;height:22px;margin:-11px;display:grid;place-items:center`; e.innerHTML = `<i style="width:7px;height:7px;border-radius:50%;background:var(--paper);opacity:.75"></i>`; e.addEventListener("click", (ev) => { ev.preventDefault(); go(i); }); depth.append(e); });
    function gauge(s) { const i = Math.floor(s), f = s - i, a = pts[i], b = pts[Math.min(LAST, i + 1)], y = lerp(a[1], b[1], smooth(f)); f1.style.height = clamp(s / TURN) * 97 + "%"; f2.style.height = clamp((s - TURN) / up) * 97 + "%"; out.style.top = y + "%"; const t = arts[Math.round(s)].dataset.scale || ""; if (out.textContent !== t) out.textContent = t; }

    /* ---- 進み方 ---- */
    root.classList.add("film"); arts.forEach((a) => a.removeAttribute("id")); if ("scrollRestoration" in history && location.hash) history.scrollRestoration = "manual"; run.style.setProperty("--n", (total * 1.0 + 1).toFixed(2));
    const pos = () => clamp(-run.getBoundingClientRect().top / (run.offsetHeight - stage.offsetHeight)) * total, toY = (u) => run.offsetTop + u / total * (run.offsetHeight - stage.offsetHeight);
    const show = (o) => { if (depth._o !== o) { depth._o = o; depth.style.opacity = o; depth.style.pointerEvents = o < .5 ? "none" : ""; } };
    const go = (i, jump) => scrollTo({ top: toY(i === 0 ? 0 : mid(i)), behavior: jump ? "instant" : Math.abs(pos() - mid(i)) > 5 ? "instant" : "smooth" });
    const hash = () => { const i = at(location.hash.slice(1)); if (i >= 0) { go(i, true); cur = pos(); } }; let cur = 0; const trail = Array.from({ length: 14 }, () => [.5, .5, 0]), head = [.5, .5];

    function at0(u) { let i = 0; while (i < LAST && u >= starts[i + 1]) i++; const f = u - starts[i]; return f <= HOLD[i] || i === LAST ? { i, h: clamp(f / HOLD[i]), p: 0 } : { i, h: 1, p: clamp((f - HOLD[i]) / MOVE) }; }
    function text(i, h, p) {
      arts.forEach((el, k) => { const o = k === i ? (p > 0 ? clamp(1 - p * 5) : 1) * (i === 0 ? 1 : 1) : k === i + 1 ? clamp((p - .80) * 5) : 0; if (el._o === o) return; el._o = o; el.style.opacity = o; el.style.visibility = o > .01 ? "visible" : "hidden"; el.style.transform = o < 1 ? `translateY(${(k === i ? -1 : 1) * (1 - o) * 26}px)` : ""; });
      const b = p > 0 ? clamp(1 - Math.abs(p - .48) * 4.2) : 0; bridge.style.opacity = b; const t = arts[i].dataset.bridge || ""; if (b > 0 && bridge.textContent !== t) bridge.textContent = t;
      const v = $(".inset video"); if (v) { const on = i === at("hole") && p < .2; if (on && v.paused) v.play().catch(() => {}); else if (!on && !v.paused) v.pause(); }
    }
    let ran = -1, vel = 0;
    function render(u) {
      const { i, h, p } = at0(u), n = i + 1; size(); for (const j of [i, n, i + 2, i - 1]) if (j >= 0 && j <= LAST) need(j);
      for (const T of Object.values(tex)) if (T.v && !T.v.paused && !SHOT && ![i, n].some((j) => L[j] && L[j].src === T.src)) { T.v.pause(); }
      for (const T of Object.values(tex)) if (T.ok && clock - T.used > 25 && Object.values(tex).filter((x) => x.ok).length > 9) { gl.deleteTexture(T.id); T.v?.pause(); delete tex[T.src]; }
      let O = [.5, .5, .3], md = 0, d = [0, 0], s = 0, dim = 1, zb = 0, g = -1, go1 = 0, target = [.5, .5], lit = 1, lab = 0; const e = smooth(p);
      const inGold = i === iLeak || i === iYears || i === iGrain || n === iAur;
      if (p === 0) {
        if (L[i]) { const A = win(L[i]), hold = i < TURN ? lerp(1, 1.05, smooth(h)) : i > TURN ? lerp(1.05, 1, smooth(h)) : 1; const F = inv(L[i].f), d0 = [(F[0] - A.c[0]) / A.w[0], (F[1] - A.c[1]) / A.w[1]]; const c = [F[0] - d0[0] * A.w[0] / hold, F[1] - d0[1] * A.w[1] / hold]; paint(i, 0, hold, c, L[i].id === "night" ? smooth(h) : 1); target = where(i, L[i].f); lab = clamp(h * 7 + .0) * (i === 4 ? clamp((h - .72) * 6) : 1); if (h > 0) labels(i, lab, 1); else labels(i, 0, 1); if (i === 4) ; }
      } else { labels(-1, 0, 1);
        const C = L[i] && L[n] && CUT[ids[i] + ">" + ids[n]];
        if (C) { O = splice(i, n, C, p); md = MODE.indexOf(C.m); target = [O[0], O[1]]; }
        else if (L[i] && L[n]) { const inn = i < TURN; const r = inn ? nest(i, n, e) : nest(n, i, 1 - e); d = r.d; s = r.s; zb = Math.sin(Math.PI * p) * .16; target = [.5 + d[0], .5 + d[1]]; }
        else if (i === iGrain) { const z = 1 - e; L.length; const A = win(L[i]); const k = Math.pow(60, -e) ; paint(i, 0, k, A.c, 1); s = 0; dim = 1; }
      }
      /* 金粉 */
      if (inGold && (i !== iGrain || p > .1) && goldReady()) {
        if (i === iGrain) { g = clamp((p - .38) / .62); go1 = clamp((p - .26) * 5); } else if (i === iLeak) { g = 1 + p; go1 = 1; } else if (i === iYears) { g = 2 + clamp(p * 1.5); go1 = clamp(1 - (p - .55) * 2.6); if (p > .45) { paint(iAur, 0, lerp(1.35, 1.05, smooth(clamp((p - .45) / .55))), win(L[iAur]).c, 1); } }
        if (go1 > 0) drawGold(g);
      } else if (n === iGrain || n === iLeak) { if (!G && u > starts[iGrain] - .4) goldReady(); }
      if (gold._o !== go1) { gold._o = go1; gold.style.opacity = go1; gold.style.visibility = go1 > 0 ? "visible" : "hidden"; }
      if (G && go1 === 0) for (const l of G.tags) l.el.style.opacity = 0;
      /* 案内役の光 */
      const lead = i === 0 ? 1 : p > 0 ? 1 : clamp(h * 1.6), orbit = (1 - (p > 0 ? smooth(clamp(p * 2.5)) : 0)) * .035, asp = FW / FH; lit = inGold && i !== iGrain ? 0 : i === LAST ? .8 : 1; if (i === iGrain) lit = 1 - clamp(p * 4);
      const tx = target[0] + Math.cos(clock * .9) * orbit / asp * (1 + .4 * Math.sin(clock * .37)), ty = target[1] + Math.sin(clock * 1.15) * orbit; const f = SHOT ? 1 : 1 - Math.exp(-dt * 5); head[0] = lerp(head[0], clamp(tx, .03, .97), f); head[1] = lerp(head[1], clamp(ty, .05, .95), f);
      trail[0][0] = head[0]; trail[0][1] = head[1]; for (let k = 1; k < 14; k++) { const w = 1 - Math.exp(-dt * 26); trail[k][0] = lerp(trail[k][0], trail[k - 1][0], SHOT ? 1 : w); trail[k][1] = lerp(trail[k][1], trail[k - 1][1], SHOT ? 1 : w); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, FW, FH); gl.disable(gl.BLEND); gl.useProgram(comp.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fbo[1].t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fbo[0].t);
      const c = comp.u; gl.uniform1i(c.a, 0); gl.uniform1i(c.b, 1); gl.uniform2fv(c.d, d); gl.uniform2f(c.R, FW, FH); gl.uniform1f(c.bs, s); gl.uniform1f(c.ba, clamp(e * 14) * 1); gl.uniform1f(c.zb, zb); gl.uniform1f(c.t, clock % 100); gl.uniform1f(c.dim, dim); gl.uniform1f(c.lit, md ? lit * (md === 9 || md === 11 || md === 3 ? Math.abs(1 - 2 * p) ** 2 : 1) : lit); gl.uniform1i(c.mode, md); gl.uniform1f(c.p, p); gl.uniform3fv(c.O, O); gl.uniform3fv(c.L, trail.flat()); if (i >= TURN) gl.uniform1f(c.ba, p > 0 ? clamp((1 - e) * 14) : 1); gl.bindVertexArray(quad); if (go1 < 1) gl.drawArrays(gl.TRIANGLES, 0, 3);
      { const o = p > 0 ? clamp(Math.abs(1 - 2 * p) * 2.2 - 1.2) : 1; if (shade._o !== o) shade.style.opacity = shade._o = o; } text(i, h, p); gauge(Math.min(LAST, i + p)); show(i === 0 ? smooth(p) : i === LAST ? 0 : n === LAST ? 1 - smooth(p) : 1);
    }

    let last = performance.now(), dt = .016, raf = 0, seen = true, slow = .016, held = 0, raised = false, was = 0, q1 = 1, cap = 0;
    function frame(ms) {
      raf = 0; dt = Math.min(.05, Math.max(.001, (ms - last) / 1000)); last = ms; clock += dt; mouse.sx += (mouse.x - mouse.sx) * .05; mouse.sy += (mouse.y - mouse.sy) * .05;
      const goal = pos(); cur = Math.abs(goal - cur) > 3.2 ? goal : lerp(cur, goal, 1 - Math.exp(-dt * 5.2)); render(cur);
      slow = lerp(slow, dt, .04); if (was && clock - held > 2.5) { if (slow > was * .9) { quality = q1; cap = slow * 1.22; if (G) E.resize(Math.min(devicePixelRatio || 1, 1.5) * quality); } was = 0; held = clock; } else if (!was && slow > Math.max(.031, cap) && quality > .5 && clock - held > 3 && clock > 5) { was = slow; q1 = quality; quality *= .84; held = clock; if (G) E.resize(Math.min(devicePixelRatio || 1, 1.5) * quality); }
      else if (quality < 1 && !raised && slow < .0178 && clock - held > 7) { quality = Math.min(1, quality / .84); held = clock; if (quality === 1) raised = true; if (G) E.resize(Math.min(devicePixelRatio || 1, 1.5) * quality); } wake();
    }
    function wake() { if (!raf && seen && !document.hidden && !SHOT) raf = requestAnimationFrame(frame); }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = performance.now(); wake(); }).observe(stage); document.addEventListener("visibilitychange", () => { last = performance.now(); wake(); });
    addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
    addEventListener("hashchange", hash); let rw = innerWidth, rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { marks.forEach((m) => (m.w = m.h = 0)); if (Math.abs(innerWidth - rw) > 30 && G) { rw = innerWidth; G.tags.forEach((l) => l.el.remove()); G = null; } else if (G) E.resize(Math.min(devicePixelRatio || 1, 1.5) * quality); wake(); }, 180); });
    (window.requestIdleCallback || setTimeout)(() => Promise.resolve(document.fonts?.load('800 1px "Mincho"', "漏")));
    /* 表題を読んでいるあいだに、描き方と金粉を先に用意しておく（途中で止まらないように） */
    if (!SHOT) { const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 900 }) : (f) => setTimeout(f, 60), names = [...new Set(L.filter(Boolean).map((l) => l.fx))]; const next = () => { const n = names.shift(); if (n) { getProg(n); setTimeout(() => idle(next), 40); } else document.fonts.load('800 1px "Mincho"', "漏").finally(() => idle(() => { const v = gold.style.visibility; goldReady(); if (!gold._o) gold.style.visibility = v || "hidden"; last = performance.now(); held = clock; })); }; setTimeout(() => idle(next), 500); }
    requestAnimationFrame(() => { hash(); wake(); });
    if (SHOT) window.__film = async (u, t = 6.2) => { clock = t; const { i } = at0(u); for (let k = 0; k < 60; k++) { [i, i + 1].forEach((j) => j <= LAST && need(j)); if ([i, i + 1].every((j) => j > LAST || !L[j] || texture(L[j].src).ok)) break; await new Promise((r) => setTimeout(r, 60)); } dt = 1; render(u); clock = t; render(u); return ids[i]; };
    window.__journey = { starts, HOLD, MOVE, total, ids, pos };
  }
}
