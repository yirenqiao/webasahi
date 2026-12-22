/* クジラ：音の波が届いた所だけが見える点の体。その点が、8,719の「コーダ」の一音ずつに並び替わる。
   データ：Dominica Sperm Whale Project（Sharma ほか 2024 の公開データ） */
SET.define("coda", {
  post: { bloom: 1.05, th: .25, vg: .42 }, gate: { type: 0, at: [.33, .44, .03], rim: [.35, .85, 1] },
  async init(S) {
    const { gl } = S, buf = await S.bin("coda.bin"), dv = new DataView(buf), N = buf.byteLength / 6, M = N + (S.phone ? 24000 : 60000), R = S.rng(11);
    const D = new Float32Array(M * 4), W = new Float32Array(M * 4), gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283 * R()), ss = SET.ss;
    for (let i = 0; i < M; i++) { if (i < N) D.set([dv.getUint16(i * 6, true) / 8719, dv.getUint16(i * 6 + 2, true) / 1000, dv.getUint8(i * 6 + 4), R()], i * 4); else D.set([-1, 0, 0, R()], i * 4); }
    const rad = (s) => s < .035 ? .225 * Math.sqrt(1 - Math.pow(1 - s / .035, 2)) : s < .34 ? .225 + .02 * Math.sin((s - .035) / .305 * 1.57) : .217 * Math.pow(Math.max(0, 1 - Math.pow((s - .34) / .585, 1.75)), .82) + .028;
    for (let i = 0; i < M; i++) {
      const q = R(); let x, y, z, k = 0;
      if (q < .76) { const s = q < .05 ? R() * .05 : Math.pow(R(), .92) * .94, a = R() * 6.2832, r0 = rad(s) * (1 + .012 * gauss()), n = SET.mix(2.9, 2, ss(.1, .5, s)), c = Math.cos(a), t = Math.sin(a), f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n); x = 1 - 2 * s; y = f(t) * r0 * 1.04; z = f(c) * r0 * .84; if (y < 0) y *= SET.mix(.80, 1, ss(.12, .46, s)); if (t > 0) y += (.034 * Math.exp(-Math.pow((s - .63) / .03, 2)) + .014 * Math.exp(-Math.pow((s - .70) / .015, 2)) + .010 * Math.exp(-Math.pow((s - .75) / .015, 2))) * t; if (s > .4) y += .006 * Math.sin(s * 120) * Math.abs(c) * ss(.4, .5, s) * (1 - s); }
      else if (q < .86) { const u = Math.pow(R(), .8), v = R(), g = R() < .5 ? -1 : 1; x = -.86 - .16 * u - (v - .15) * (.19 * Math.pow(1 - u, .7) + .012); z = g * u * .36; y = .012 * gauss() * (1 - u) + .03 * u * u; k = 1; }
      else if (q < .93) { const u = R(), v = R(), g = R() < .5 ? -1 : 1; x = .33 - .17 * u - v * .12 * (1 - .55 * u); y = -.14 - .13 * u; z = g * (.17 + .15 * u); }
      else if (q < .985) { const u = R(), a = R() * 6.2832; x = .86 - .56 * u; y = -.212 + .010 * Math.sin(a) - .02 * Math.sin(u * 3.14); z = (.022 + .05 * u) * Math.cos(a); }
      else { const g = R() < .5 ? -1 : 1, a = R() * 6.2832; x = .37 + Math.cos(a) * .016; y = -.075 + Math.sin(a) * .013; z = g * .212; k = 2; }
      W.set([x, y, z, k], i * 4);
    }
    S.N = N; S.M = M; S.vao1 = S.vao([{ loc: 0, n: 4, data: W }, { loc: 1, n: 4, data: D }]);
    const SHELL = `const float T0[5]=float[5](0.,.365,.717,.900,1.072);uniform float tau;float shell(float d,float w){float s=0.;for(int i=0;i<5;i++){float a=(tau-T0[i])*1.55;if(a>0.){float x=(d-a)*w;s+=exp(-x*x)*exp(-a*.42);}}return s;}\n`;
    S.pt = S.prog(`layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform mat4 VP;uniform float t,k,H,amb,hi,zo;uniform vec4 box;uniform vec2 vr;out vec4 c;${S.NOISE}${SHELL}
vec3 pal(float y){if(y<.5)return vec3(1.,.74,.30);if(y<1.5)return vec3(.25,.80,1.);if(y<2.5)return vec3(.35,.95,.72);if(y<3.5)return vec3(1.,.42,.36);if(y<4.5)return vec3(.62,.60,1.);if(y<5.5)return vec3(1.,.55,.85);return .5+.42*cos(vec3(0.,2.1,4.2)+y*1.7);}
void main(){vec3 p=a.xyz;float bend=smoothstep(.45,-1.05,p.x);p.y+=.085*bend*sin(p.x*2.3+t*1.5)+.012*sin(t*.7);if(a.w>.5&&a.w<1.5)p.y+=.05*sin(t*1.5-2.6);
float d=distance(p,vec3(.97,.02,0.)),e=shell(d,12.),up=max(0.,a.y/.24),L=amb*(.10+.75*up*up*(.6+.8*vn(a.xz*7.+t*.4)))+e*1.25;if(a.w>1.5)L=L*.35+.05;
vec4 P=VP*vec4(p,1.);float wsz=clamp(H*.0036/P.w*3.2,1.,5.);vec3 wc=mix(vec3(.16,.42,.62),vec3(.52,.95,1.),clamp(e*1.6,0.,1.));
float st=clamp(k*1.7-b.w*.7,0.,1.);st=st*st*(3.-2.*st);
if(b.x<0.){L*=1.-smoothstep(0.,.35,k);gl_Position=P;gl_PointSize=wsz;c=vec4(wc*L*.62,1.);if(k>.36)gl_Position=vec4(3.);return;}
float yy=(b.x-vr.x)/(vr.y-vr.x),in1=smoothstep(-.004,.004,yy)*smoothstep(1.004,.996,yy);vec2 q=vec2(mix(box.x,box.z,b.y/zo),mix(box.w,box.y,yy));
vec2 w=P.xy/P.w,m=mix(w,q,st);float arc=sin(st*3.14159);m+=vec2(cos(b.w*40.+t),sin(b.w*57.+t))*arc*.05;
vec3 dc=pal(b.z)*(hi>0.?mix(1.,b.z<.5?1.25:.10,hi):1.);float pulse=exp(-pow((b.y-mod(t*.55,2.6))*7.,2.));dc*=.62+pulse*1.5;dc*=in1*(b.y<=zo?1.:0.);
gl_Position=vec4(m,0.,1.);gl_PointSize=mix(wsz,max(1.6,H*.0021),st);c=vec4(mix(wc*L*.62,dc*.62,st)*(1.+arc*.6),1.);}`,
      `in vec4 c;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(c.rgb*exp(-r*2.6)*1.25,0.);}`);
    S.sea = S.prog("", `in vec2 v;out vec4 o;uniform float t,amb,k;${S.NOISE}${S.RAY}${SHELL}void main(){vec3 r=ray(v);float h=r.y;vec3 c=mix(vec3(.002,.008,.018),vec3(.006,.03,.06),smoothstep(-.5,.5,h));float a=atan(r.x,r.y+.9);c+=vec3(.05,.24,.36)*amb*pow(max(0.,h+.32),1.6)*(.35+1.7*vn(vec2(a*11.+t*.05,t*.06))*vn(vec2(a*27.-t*.07,3.)));
float T=-uE.z/r.z;if(T>0.&&r.z<0.){vec3 p=uE+r*T;float d=distance(p,vec3(.97,.02,0.));c+=vec3(.06,.30,.42)*shell(d,7.)*.55*(1.-k)*exp(-d*.25);}o=vec4(c*(1.-.6*k),1.);}`);
    S.snow = S.prog(`uniform mat4 VP;uniform float t,H,amb,k;out float c;${S.NOISE}${SHELL}void main(){vec3 h=h13(float(gl_VertexID)+.5),p=(h-.5)*vec3(7.,4.2,5.);p.y=mod(p.y+2.1+t*.035*(.5+h.x),4.2)-2.1;p.x+=.1*sin(t*.3+h.y*30.);vec4 P=VP*vec4(p,1.);gl_Position=P;gl_PointSize=clamp(H*.004/P.w*3.,1.,7.);c=(.05*amb+.04+shell(distance(p,vec3(.97,.02,0.)),5.)*.55)*(1.-k*.85)*smoothstep(.3,1.2,P.w);}`, `in float c;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;o=vec4(vec3(.45,.85,1.)*c*exp(-dot(q,q)*3.),0.);}`);
    S.hud.innerHTML = `<div class="set-meter"><b></b><span>深さ</span></div><button type="button" class="snd" style="position:absolute;${S.phone ? "left:20px;top:74px" : "right:clamp(16px,3vw,48px);top:86px"}" aria-pressed="false">クリック音を聞く</button><p class="set-note">点の体は模式図。一つ一つの音の時刻は、公開された実際のデータ</p>`; S.meter = S.hud.querySelector(".set-meter"); S.mb = S.meter.querySelector("b"); S.btn = S.hud.querySelector("button");
    let ac; S.click = () => { if (!ac) return; const n = ac.currentTime, b = ac.createBuffer(1, 1200, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < 1200; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 90); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), dl = ac.createDelay(), g2 = ac.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = 2600; f.Q.value = .8; g.gain.value = .55; dl.delayTime.value = .19; g2.gain.value = .2; s.connect(f).connect(g).connect(ac.destination); g.connect(dl).connect(g2).connect(ac.destination); s.start(n); };
    S.btn.onclick = () => { if (S.snd) { S.snd = false; } else { ac ||= new AudioContext(); ac.resume(); S.snd = true; } S.btn.setAttribute("aria-pressed", !!S.snd); S.btn.textContent = S.snd ? "音を止める" : "クリック音を聞く"; };
    S.tau = 0;
  },
  frame(S) {
    const { gl, ss, mix, clamp } = S, u = S.u, ph = S.phone, T0 = [0, .365, .717, .9, 1.072], old = S.tau; S.tau = (S.t * .62) % 2.6; const raw = S.t % (2.6 / .62);
    if (S.snd && S.k < .5) for (const x of T0) if ((old < x && S.tau >= x) || (S.tau < old && x === 0)) S.click();
    const k = S.k = ss(1.2, 1.95, u) * (1 - ss(4.15, 4.85, u)), amb = mix(1, .12, ss(0, 1, u)) * (u > 4 ? 1 : 1) + ss(4.2, 5, u) * .5, a = -.62 + S.m.x * .22 + u * .28 - ss(4, 5, u) * 1.5;
    S.cam([Math.sin(a) * -4.3 + .3, 1.05 + S.m.y * .4 - ss(0, 1, u) * .55, Math.cos(a) * 4.3], [.05, -.02, 0], ph ? 50 : 30, null || [0, 1, 0], .05, 60, ph ? [0, .36] : [.32, .02]);
    S.clear(); S.depth(false, false); S.blend(null); S.ray(S.sea.use()).f("t", S.t).f("amb", amb).f("k", k).f("tau", S.tau); S.full(); S.blend("add");
    S.snow.use().m("VP", S.VP).f("t", S.t).f("H", S.h).f("amb", amb).f("k", k).f("tau", S.tau); S.points(ph ? 1500 : 4200);
    const z = ss(3.1, 3.9, u), box = ph ? [-.9, -.08, .9, .80] : [-.10, -.72, .80, .82], vr = [0, mix(1, .4116, z)], zo = 1.8;
    S.pt.use().m("VP", S.VP).f("t", S.t).f("k", k).f("H", S.h).f("amb", amb).f("tau", S.tau).f("hi", ss(2.2, 2.8, u)).f("zo", zo).f("box", box).f("vr", vr); gl.bindVertexArray(S.vao1); gl.drawArrays(gl.POINTS, 0, S.M);
    const d = Math.round(mix(12, 610, ss(-.2, 1, u)) / 5) * 5; S.mb.textContent = d + " m"; S.meter.style.opacity = 1 - ss(1.1, 1.4, u); S.btn.style.opacity = 1 - k; S.btn.style.visibility = k > .9 ? "hidden" : "";
    const o = ss(1.85, 2, u) * (1 - ss(4.05, 4.2, u)), X = (s) => mix(box[0], box[2], s / zo); [0, .5, 1, 1.5].forEach((s) => S.lab("s" + s, X(s), box[1] - .05, s ? `${s}秒` : "最初の音", o));
    const Y = (r) => mix(box[3], box[1], (r - vr[0]) / (vr[1] - vr[0])), o2 = ss(1.9, 2, u) * (1 - ss(3.05, 3.2, u)); if (!ph) { S.lab("a", X(1.72) - .02, Y(.2), "<b>1＋1＋3</b>3,589", o2); S.lab("b", X(1.72) - .02, Y(.5), "等間隔の5音<small>1,510</small>", o2 * (1 - ss(2.2, 2.6, u))); S.lab("c", X(1.72) - .02, Y(.84), "そのほか33の型", o2 * (1 - ss(2.2, 2.6, u))); S.lab("d", X(.72), Y(.018) + .05, "短く、速く", ss(3.8, 4, u) * o); S.lab("e", X(1.25), Y(.40), "長く、ゆっくり", ss(3.8, 4, u) * o); }
  },
});
