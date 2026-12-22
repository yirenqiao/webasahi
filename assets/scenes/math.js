/* 補助線：数えきれない図形の中を進み、一本の線で三角形を折りたたむ。 */
SET.define("math", {
  post: { bloom: .95, th: .3, vg: .4 }, gate: { type: 7, at: [.69, .49, .11, .9], rim: [.75, .8, 1] },
  async init(S) {
    S.G = S.prog(`uniform mat4 VP;uniform float t,fly,k,g,lit,H,ph;uniform vec4 box;uniform vec3 cR,cU;out vec4 c;${S.NOISE}
void main(){int I=gl_InstanceID,V=gl_VertexID;float f=float(I);vec3 h=h13(f+.37),j=h13(f*1.7+9.1);float a1=h.x*6.283,a2=a1+1.1+j.x*1.7,a3=a2+1.1+j.y*1.7;vec2 A=vec2(cos(a1),sin(a1)),B=vec2(cos(a2),sin(a2)),C=vec2(cos(a3),sin(a3)),p;float kind=0.;
if(V<72){float a=float((V+1)/2)*6.28319/36.;p=vec2(cos(a),sin(a));}else if(V<78){int i=V-72;p=i==0||i==5?A:i<3?B:C;kind=1.;}else if(V<80){p=V==78?A:mix(B,C,.25+.5*j.z);kind=2.;}else{vec2 M=(A+B+C)/3.;p=V==80?B:mix(A,C,.25+.5*h.z);kind=2.;}
vec3 o=vec3((h.x-.5)*15.,(h.y-.5)*10.,mod(h.z*46.+fly+t*.55,46.)-43.);float sp=length(o.xy);o.xy*=1.+1.4/(sp+.35);float s=.34+.62*j.x*j.x,q=.9*sin(t*(.12+.2*j.y)+f);mat2 r1=rot(q),r2=rot(.7*sin(q+f));vec3 w=vec3(p*s,0.);w.xz=r1*w.xz;w.yz=r2*w.yz;w+=o;
vec4 P=VP*vec4(w,1.);float fg=smoothstep(36.,10.,-o.z)*smoothstep(-2.8,.4,-o.z);vec3 col=kind<.5?vec3(.20,.32,.95):kind<1.5?vec3(.42,.56,1.):vec3(1.,.80,.26);float al=fg*k*(kind<.5?.55:.62);
if(I<30){float cx=float(I%6),cy=float(I/6);vec2 u=vec2(mix(box.x,box.z,(cx+.5)/6.),mix(box.w,box.y,(cy+.5)/5.));float sz=(box.w-box.y)*.072*(1.+.0*lit);vec4 Q=vec4(u+p*vec2(sz/ (cR.x),sz),0.,1.);float e=smoothstep(0.,1.,clamp(g*1.6-float(I)*.018,0.,1.)),L=clamp(lit-f,0.,1.);P=vec4(mix(P.xy/P.w,Q.xy,e),0.,1.);float fl=exp(-pow((lit-f-1.)*.9,2.))*step(f,lit);
vec3 on=kind<.5?vec3(.50,.36,.08):kind<1.5?vec3(1.,.80,.36):vec3(1.,.95,.8);col=mix(col,mix(vec3(.10,.14,.34)*(kind>1.5?0.:1.),on*(1.+fl*1.6),L),e);al=mix(al,1.,e);}else al*=1.-g;
c=vec4(col*al,0.);gl_Position=P;}`, `in vec4 c;out vec4 o;void main(){o=c;}`);
    S.bg = S.prog("", `in vec2 v;out vec4 o;uniform float t,asp;uniform vec2 at;${S.NOISE}void main(){vec2 q=(v-at)*vec2(asp,1.);float r=length(q);vec3 c=mix(vec3(.028,.036,.20),vec3(.004,.006,.035),smoothstep(0.,1.1,r));vec2 g=abs(fract(v*vec2(asp,1.)*14.)-.5);c+=vec3(.05,.08,.30)*(smoothstep(.485,.5,g.x)+smoothstep(.485,.5,g.y))*.22*exp(-r*1.4);o=vec4(c,1.);}`);
    S.hud.innerHTML = `<p class="set-note">図形は、その場で作った架空のもの</p>`;
    const R = S.rng(5); S.cand = Array.from({ length: 34 }, () => { const e = Math.floor(R() * 3), a = R(), b = R(); return { e, a, b, w: R() }; });
  },
  frame(S) {
    const { gl, ss, mix, clamp } = S, u = S.u, P = S.P, ph = S.phone, sh = ph ? [0, .34] : [.34, 0];
    S.cam([S.m.x * .35, S.m.y * .25, 5.2], [0, 0, 0], ph ? 56 : 40, [0, 1, 0], .05, 90, sh); S.clear(); S.depth(false, false); S.blend(null); S.bg.use().f("t", S.t).f("asp", S.asp).f("at", .5 + sh[0] / 2, .5 + sh[1] / 2); S.full();
    const k = mix(1, .13, ss(.35, 1, u)) * (1 - ss(3.5, 4, u) * .3), g = ss(3.25, 3.95, u), lit = P < 3.75 ? 0 : 10 * ss(3.72, 3.92, P) + 15 * ss(4.0, 4.28, P);
    S.blend("add"); S.G.use().m("VP", S.VP).f("t", S.t).f("fly", P * 9).f("k", k).f("g", g).f("lit", lit).f("box", ph ? [-.88, .0, .88, .78] : [-.06, -.60, .86, .66]).f("cR", S.asp, 0, 0); gl.bindVertexArray(S.none); gl.drawArraysInstanced(gl.LINES, 0, 82, S.w < 900 || ph ? 520 : 860);
    /* 二等辺三角形。左半分を、軸のまわりに折る */
    const on = ss(.45, 1, u) * (1 - ss(3.15, 3.6, u)), tw = Math.sin(S.t * .35) * .10 + S.m.x * .25, fold = Math.PI * (ss(2.62, 3.08, P) - ss(3.2, 3.5, P) * .0), rot = (p) => { const y = tw - ss(2.6, 3, P) * .42; return [p[0] * Math.cos(y) + p[2] * Math.sin(y), p[1], -p[0] * Math.sin(y) + p[2] * Math.cos(y)]; };
    if (on > 0) {
      const A = [0, 1.28, 0], D = [0, -.86, 0], C = [1.02, -.86, 0], B = [-1.02 * Math.cos(fold), -.86, 1.02 * Math.sin(fold)], a = rot(A), b = rot(B), c = rot(C), d = rot(D), L = ss(2.2, 2.62, u), wh = [.86, .92, 1], go = [1, .78, .25], cy = [.35, .85, 1], pk = [1, .42, .55];
      const bl = [.34, .46, 1], mc = (x) => bl.map((v, i) => mix(v, x[i], L)); S.tris([[a, b, d, mc(go), .16 * on + L * .12 * on], [a, d, c, mc(cy), .16 * on + L * .06 * on]]);
      const dr = (p, q, w, col, al, e) => S.seg(p, [mix(p[0], q[0], e), mix(p[1], q[1], e), mix(p[2], q[2], e)], w, col, al); const e1 = ss(.45, .8, u); dr(a, b, 2.4, L > .5 ? [1, .86, .5] : wh, on, e1); dr(a, c, 2.4, L > .5 ? [.6, .92, 1] : wh, on, e1); dr(b, d, 2, wh, on, ss(.7, 1, u)); dr(c, d, 2, wh, on, ss(.7, 1, u));
      if (L > 0) { const f = ss(2.1, 2.45, u); S.seg(a, [mix(a[0], d[0], f), mix(a[1], d[1], f), mix(a[2], d[2], f)], 3.4, go, 1.6 * on); }
      /* 角の印と、等しい辺の印 */
      const arc = (V, p, q, r, col, al) => { const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, x = n([p[0] - V[0], p[1] - V[1], p[2] - V[2]]), y = n([q[0] - V[0], q[1] - V[1], q[2] - V[2]]); let o = null; for (let i = 0; i <= 12; i++) { const w = n([0, 1, 2].map((j) => mix(x[j], y[j], i / 12))), z = [0, 1, 2].map((j) => V[j] + w[j] * r); if (o) S.seg(o, z, 2.2, col, al); o = z; } };
      const q = on * ss(.85, 1, u); arc(b, d, a, .27, pk, q); arc(c, d, a, .27, pk, q); if (fold > 2.6) { arc(c, d, a, .31, pk, q * ss(2.6, 3.1, fold)); }
      for (const [p1, p2] of [[a, b], [a, c]]) { const m = [0, 1, 2].map((j) => (p1[j] + p2[j]) / 2), n = [.075, .035 * (p2 === b ? -1 : 1), 0]; S.seg([m[0] - n[0], m[1] - n[1] * (p2 === b ? 1 : 1), m[2]], [m[0] + n[0], m[1] + n[1], m[2]], 2.2, wh, q); }
      /* 補助線の候補：現れては消える */
      const cw = ss(1.35, 1.8, u) * (1 - ss(2.05, 2.3, u)) * on; if (cw > 0) { const E = [[a, b], [b, c], [c, a]], O = [c, a, b]; S.cand.forEach((x, i) => { const pulse = Math.max(0, Math.sin(S.t * (1.1 + x.w * 1.4) + i * 1.9)); if (pulse < .25) return; const [p, r] = E[x.e], [p2, r2] = E[(x.e + 1 + (i % 2)) % 3], m = [0, 1, 2].map((j) => mix(p[j], r[j], x.a)), n = i % 3 ? [0, 1, 2].map((j) => mix(p2[j], r2[j], x.b)) : O[x.e]; S.seg(m, n, 1.3, [1, .34, .30], cw * (pulse - .25) * .95); S.seg(m, [m[0] + .001, m[1], m[2]], 5, [1, .5, .4], cw * (pulse - .25)); }); }
      const lo = on * ss(.85, 1, u); S.lab3("A", [a[0], a[1] + .12, a[2]], "A", lo); S.lab3("B", [b[0] - .16, b[1] - .04, b[2]], "B", lo); S.lab3("C", [c[0], c[1] - .04, c[2]], "C", lo); S.lab3("D", [d[0], d[1] - .13, d[2]], "D", on * L);
    } else ["A", "B", "C", "D"].forEach((x) => S.lab(x, 0, 0, x, 0));
    S.drawSegs();
    const o = ss(3.8, 4, u), X = ph ? -.9 : -.06, Y = ph ? -.06 : -.70; S.lab("n", X, Y, `<b>${Math.round(lit)}問</b>${lit < 10.5 ? "それまでの最良の方法" : "AlphaGeometry"}`, o); S.lab("m", ph ? .1 : .46, Y, "<b>25.9問</b>金メダリストの平均", o * ss(4.1, 4.3, P));
  },
});
