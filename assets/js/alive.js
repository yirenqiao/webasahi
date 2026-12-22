"use strict";
/* alive.js：静止画を、その場で動く絵にする（WebGL2、ライブラリなし）。
   元の画像はそのまま残し、上に重ねた canvas に描く。WebGL が使えないとき、動きを減らす設定のときは静止画のまま。 */
(() => {
  const HEAD = `#version 300 es
precision highp float;precision highp int;
uniform sampler2D T;uniform vec4 M;uniform vec4 P;uniform vec4 W;uniform vec2 I;uniform float t,Q,A;uniform vec2 C;uniform vec3 G;
in vec2 v;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 S(vec2 u){return texture(T,clamp(u,.001,.999)).rgb;}
vec3 B(vec2 u,float l){return textureLod(T,clamp(u,.001,.999),l).rgb;}
float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec2 q(vec2 u,vec2 c){return (u-c)*vec2(Q,1.);}
vec2 iq(vec2 d,vec2 c){return d/vec2(Q,1.)+c;}
mat2 rt(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
float g(float x){return exp(-x*x);}
float seg(vec2 p,vec2 a,vec2 b,out float s){vec2 d=b-a;s=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*s);}
vec3 hue(vec3 c,float a){vec3 k=vec3(.57735);return c*cos(a)+cross(k,c)*sin(a)+k*dot(k,c)*(1.-cos(a));}
/* 渦：二つの位相をつなぎ、ねじれずに回り続けるようにする */
vec3 spin(vec2 u,vec2 c,float e,float w,float s){vec2 d=q(u,c);d.y/=e;float a=fract(t*s),b=fract(a+.5),m=abs(a*2.-1.);vec2 x=rt(w*(a-.5))*d,y=rt(w*(b-.5))*d;x.y*=e;y.y*=e;return mix(S(iq(x,c)),S(iq(y,c)),m);}
vec3 drift(vec2 u,vec2 w,float s){float a=fract(t*s),b=fract(a+.5),m=abs(a*2.-1.);return mix(S(u-w*(a-.5)),S(u-w*(b-.5)),m);}
`;
  const TAIL = `
void main(){
  vec2 u=v*M.xy+M.zw;float z=smoothstep(0.,1.,A*.5);u=(u-.5)*(1.-.03*z)+.5-I*.008*z;
  vec2 d=q(u,C);float r=length(d),w=A*1.1,a=smoothstep(0.,.5,w-r);
  if(WARP>0.){vec2 e=q(u,W.xy);float l=length(e)+1e-4,k=g((l-W.z*.75)*13.)*W.w;u-=e/l*k*.018/vec2(Q,1.);}
  vec3 c=fx(u,a);
  float e=length(q(u,W.xy));c+=G*g((e-W.z*.75)*20.)*W.w*.35;
  c+=(G*.9+c*1.2)*g((r-w)*9.)*smoothstep(2.2,.2,A)*.8;
  c+=(h(gl_FragCoord.xy+t)-.5)/200.;
  c=mix(c,.72+.28*(1.-exp(-(c-.72)/.28)),step(.72,c));
  o=vec4(c,1.);
}`;
  const FX = {
    /* 海：息をするように泳ぐ。クリック音に合わせて音の輪が広がる */
    coda: { c: [.33, .42], g: [.3, .8, 1], k: { n: 1500, kind: 0, vel: [-.006, -.022], size: 3.2, col: [.55, .85, 1], a: .75 }, s: `
vec3 fx(vec2 u,float a){float y=mod(t,6.5),R=0.;vec2 d=q(u,C);float r=length(d)+1e-4;
for(int i=0;i<5;i++){float b=y-.36*float(i)-(i==4?.34:0.);if(b>0.){float k=g((r-b*.5)*24.)*exp(-b*.95);R+=k;}}
u.y+=a*sin(u.x*5.-t*.95)*.011*smoothstep(.3,1.,u.x);u.x+=a*sin(t*.4)*.004;u+=a*.004*(vec2(n(u*8.+t*.5),n(u*8.-t*.45+9.))-.5);u-=a*d/r*R*.006;
vec3 c=S(u);float k=pow(1.-abs(2.*n(u*vec2(16.,11.)+vec2(f(u*7.+t*.3)*3.,t*.35))-1.),7.)+pow(1.-abs(2.*n(u*vec2(23.,15.)-vec2(t*.3,f(u*6.-t*.2)*3.))-1.),8.);
c+=min(c,vec3(.45))*k*1.25*smoothstep(.8,.05,u.y)*a;
float w=(u.x-.66)/(u.y+.42),e=pow(f(vec2(w*8.+t*.12,t*.09)),2.4)*3.2;c+=vec3(.16,.52,.85)*e*exp(-u.y*2.7)*.75*a;
return c+vec3(.25,.85,1.)*R*(.3+L(c)*1.4)*a;}` },
    /* 幾何：辺の上を光が走り、円がゆっくり回る */
    math: { c: [.687, .5], g: [1, .95, .45], k: { n: 700, kind: 5, size: 3, col: [1, .95, .5], r: [.18, .62], a: .8 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float r=length(d);vec2 p[4];p[0]=vec2(.71,.09);p[1]=vec2(.909,.35);p[2]=vec2(.461,.65);p[3]=C;
vec3 k=S(u),s=S(iq(rt(a*.16*sin(t*.23))*d*(1.+a*.02*sin(t*.6)),C)),y=S(iq(rt(-a*.22*sin(t*.17+1.))*d,C));
float m=smoothstep(.2,.5,k.r-.1);s=min(s,vec3(.22,.36,1.));y=min(y,vec3(.22,.36,1.));vec3 c=mix(max(k*.8,max(s*vec3(.6,.8,1.),y*vec3(.7,.9,1.))),k,m);
c+=vec3(.1,.25,1.)*pow(max(0.,sin(r*52.-t*2.2)),10.)*.28*smoothstep(.62,.1,r)*a;
float x=0.,z;for(int i=0;i<5;i++){vec2 A0=i==0?p[0]:i==1?p[1]:i==2?p[2]:i==3?p[0]:p[2],B0=i==0?p[1]:i==1?p[2]:i==2?p[0]:C;float l=seg(q(u,C),q(A0,C),q(B0,C),z);x+=g(l*130.)*g((fract(z-t*.33+float(i)*.21)-.5)*7.)*1.6+g(l*26.)*g((fract(z-t*.33+float(i)*.21)-.5)*8.)*.4;}
for(int i=0;i<4;i++){float l=length(q(u,p[i]));x+=g(l*42.)*(.55+.45*sin(t*2.4+float(i)*1.7))+.13*g((l-.02-.07*fract(t*.4+float(i)*.25))*90.);}
return c+vec3(1.,.95,.5)*x*a;}` },
    /* 台風：目を中心に回り続け、雲の中で稲妻が光る */
    storm: { c: [.71, .448], g: [.6, .9, 1], k: { n: 1500, kind: 1, size: 2.4, col: [.8, .95, 1], r: [.05, .75], e: .62, sp: .5, a: .55 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);d.y/=.62;float r=length(d),w=smoothstep(.95,.12,r)*smoothstep(.02,.16,u.y);
vec3 k=S(u),c=mix(k,spin(u,C,.62,1.15*w/(1.+r*2.2),.16),a*w);
float b=floor(t*1.6),x=h(vec2(b,3.)),y=h(vec2(b,7.)),e=fract(t*1.6);vec2 l=vec2(.32+x*.62,.22+y*.62);float s=length(q(u,l));
float z=step(.45,h(vec2(b,11.)))*(exp(-e*9.)+.7*exp(-pow((e-.24)*18.,2.)));c+=vec3(.55,.75,1.)*z*exp(-s*s*34.)*(.15+pow(L(c),1.3)*2.3)*a;
float q1=pow(1.-abs(2.*n(vec2(atan(q(u,l).y,q(u,l).x)*3.,s*22.)+b)-1.),26.)*exp(-s*14.)*z;c+=vec3(.8,.9,1.)*q1*2.*a;
c=min(c,vec3(1.));c=mix(c,c*c*(3.-2.*c),.55*a);return c*(1.+.1*a*sin(t*.5+r*6.));}` },
    /* 複眼：小さな目が順に光り、神経の火花が走る */
    fly: { c: [.586, .426], g: [1, .55, .35], k: { n: 2600, kind: 7, size: 3, col: [1, .62, .38], r: [.12, .85], a: .95 }, s: `
vec3 k0(vec2 u){return S(u);}
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float r=length(d*vec2(1.,.62)),e=smoothstep(.17,.12,r);
u+=a*(1.-e)*.0045*(vec2(n(u*7.+t*.8),n(u*7.-t*.7+4.))-.5)*smoothstep(.15,.4,r);vec3 c=S(u);
float s=pow(.5+.5*sin(t*2.4-r*46.+n(u*30.)*2.),5.),y=pow(n(u*vec2(85.,48.)+vec2(0.,t*1.1)),4.);
c+=c*e*(s*1.5+y*3.2)*smoothstep(.12,.5,L(k0(u)))*a;c+=vec3(1.,.25,.12)*B(u,5.)*e*(.3+.3*sin(t*1.5))*a;
c+=B(u,4.5)*vec3(1.,.5,.2)*.35*(1.+sin(t*.8))*a*(1.-e);return c;}` },
    /* 点群：鳥居が点にほどけて、また組み上がる */
    splat: { c: [.72, .4], g: [1, .6, .3], k: { n: 26000, kind: 6, size: 3.4, col: [1, 1, 1], a: 1 }, s: `
vec3 fx(vec2 u,float a){float w=smoothstep(.58,.7,u.y);u.x+=a*w*(n(vec2(u.x*5.,u.y*70.-t*1.6))-.5)*.02;u.y+=a*w*sin(u.y*140.-t*2.2)*.0016;vec3 c=S(u);
float m=length(q(u,vec2(.735,.37)));c+=vec3(1.,.5,.25)*exp(-m*3.4)*.22*(1.+sin(t*.9))*a;c+=c*w*pow(n(vec2(u.x*60.,u.y*90.-t*1.2)),5.)*3.*a;
return c*mix(1.,.72,a*smoothstep(.45,.1,m)*(.5+.5*cos(t*.45)));}` },
    /* ブラックホール：円盤が回り、光が吸い込まれる */
    shadow: { c: [.669, .48], g: [1, .62, .25], k: { n: 3200, kind: 1, size: 2.8, col: [1, .6, .25], r: [.29, 1.1], e: 1, sp: 1.1, in: 1, a: .9 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float r=length(d)+1e-4;if(P.w>.5){vec2 e=q(u,P.xy);float l=length(e)+.02;u-=e/l*min(.05,.0022/l)*P.z*a/vec2(Q,1.);}
float w=smoothstep(.275,.33,r)*smoothstep(1.2,.3,r);vec3 k=S(u),o1=vec3(dot(d,normalize(vec2(.235,1.))));float o0=o1.x,b=1.-smoothstep(.05,.30,abs(o0));vec3 c=mix(k,spin(u,C,1.,.85/(.35+r*1.6)*w*(1.-b),.2),a*w);vec3 j=drift(u,a*vec2(.05,-.0118*Q)*sign(d.x)*smoothstep(.34,.6,r),.5);c=mix(c,j,b*a);
float x=f(vec2(atan(d.y,d.x)*3.-t*1.3,r*13.));c*=1.+a*1.1*(x-.42)*w;c+=c*g((r-.3)*24.)*(.45+.35*sin(t*2.+atan(d.y,d.x)*3.))*a;
c+=B(u,5.)*vec3(1.,.55,.2)*(.3+.18*sin(t*1.2))*a*smoothstep(.24,.36,r);return c;}` },
    /* 瞳：近づくと開き、虹彩の繊維に光が流れる */
    eye: { c: [.697, .457], g: [1, .8, .35], k: { n: 1500, kind: 7, size: 2.4, col: [.55, 1, .95], r: [.14, .55], a: .8 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float r=length(d)+1e-4,O=.415,p0=.146,p=p0*(1.+a*(.13*sin(t*.75)+.09*sin(t*1.9)+(P.w>.5?.45*g(length(q(P.xy,C))*3.)*P.z:0.)));
float k=r<p?r/p*p0:p0+(r-p)/(O-p)*(O-p0);k=r<O?k:r;float i=smoothstep(.43,.38,k)*smoothstep(p0*.98,p0*1.12,k);
float y=atan(d.y,d.x);vec2 e=d/r;float z=k+i*a*.007*sin(y*22.+t*1.2);y+=i*a*.03*sin(t*.5+k*14.);vec3 c=S(iq(vec2(cos(y),sin(y))*z,C));
float s=pow(n(vec2(y*17.,k*7.-t*.75)),3.)*2.6+pow(n(vec2(y*31.+4.,k*12.-t*1.2)),5.)*4.;c+=c*s*i*a;c+=c*g(sin((y-t*.45)*.5)*4.)*i*.95*a;
c+=B(u,4.5)*i*.35*(1.+sin(t*.75))*a;return c;}` },
    /* 夜光の波 */
    tide: { c: [.68, .5], g: [.2, .75, 1], k: { n: 4200, kind: 8, size: 3, col: [.25, .8, 1], a: 1 }, s: `
vec3 fx(vec2 u,float a){float k=L(B(u,3.));vec2 w=vec2(-.030,.012)*(.5+k*1.6)*smoothstep(.02,.2,u.y);w+=.018*(vec2(f(u*6.+t*.2),f(u*6.-t*.2+3.))-.5);
vec3 c=mix(S(u),drift(u,w,.33),a*smoothstep(1.2,.75,u.x+.3*step(u.y,.4)));
float b=pow(f(u*vec2(5.,8.)+vec2(t*.55,-t*.3)),2.)*3.;c=c*c*(1.5-.4*c);c+=c*b*1.1*a;float s=pow(.5+.5*sin(u.x*7.+u.y*5.-t*1.25),7.);c+=c*vec3(.5,1.,1.1)*s*1.3*a;
c+=B(u,4.5)*vec3(.05,.4,.8)*(.16+.1*sin(t*.9))*a;if(P.w>.5)c+=vec3(.1,.65,1.)*exp(-length(q(u,P.xy))*7.)*P.z*(.25+n(u*60.+t*3.)*L(c)*3.)*a;return c;}` },
    /* 薄膜：色が流れ、球がゆれる */
    film: { c: [.654, .498], g: [1, .8, 1], k: { n: 500, kind: 0, vel: [.002, -.012], size: 3, col: [1, .85, 1], a: .5 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float r=length(d)+1e-4,y=atan(d.y,d.x),R=1.+a*.012*sin(y*3.+t*1.7)+a*.008*sin(y*2.-t*2.3);d/=R;r/=R;float m=smoothstep(.485,.44,r);
vec2 e=iq(d,C),w=.13*(vec2(f(e*4.+t*.11),f(e*4.-t*.1+7.))-.5);w+=vec2(-d.y,d.x)*.07;vec3 k=S(e),c=mix(k,drift(e,w,.2),a*m);
float s=f(e*5.+w*4.+t*.12)*7.+t*.55;vec3 i=.5+.5*cos(s+vec3(0.,2.1,4.2));c=mix(c,hue(c,a*(.75*sin(t*.31)+1.3*(f(e*3.-t*.08)-.45)*2.)),m);c+=c*i*.55*m*a;c+=i*g((r-.478)*36.)*.45*a;
vec2 l=vec2(cos(t*.4),sin(t*.4))*.3-vec2(.05,.1);c+=vec3(1.)*exp(-length(d-l)*26.)*.5*m*a;return c;}` },
    /* レーザー */
    slits: { c: [.62, .5], g: [1, .15, .15], k: { n: 2000, kind: 0, vel: [.012, -.006], size: 2.4, col: [1, .2, .2], a: .8, lit: 1 }, s: `
vec3 fx(vec2 u,float a){float w=smoothstep(.72,.8,u.y);u.x+=a*w*sin(u.y*120.-t*2.4)*.0025;float k=a*(.0025+.006*(.5+.5*sin(t*.6)));vec3 c=vec3(S(u-vec2(k,0.)).r,S(u).g,S(u+vec2(k,0.)).b);
float m=smoothstep(.12,.6,c.r-c.g);float s=n(vec2(u.x*16.-t*7.,u.y*3.))*.8+pow(n(vec2(u.x*5.-t*3.4,2.)),3.)*3.;c+=vec3(1.,.13,.1)*m*m*s*.8*a;
vec3 b=B(u,5.),b2=B(u,3.5);c+=vec3(1.,.08,.08)*(max(b.r-b.g,0.)*.35+max(b2.r-b2.g-.1,0.)*.45)*(.75+.35*sin(t*1.7+u.x*5.))*a;
float l,x=0.;for(int i=0;i<3;i++){vec2 p=i==0?vec2(.44,.47):i==1?vec2(.66,.37+.0*t):vec2(.80,.52);vec2 e=q(u,p);float r=length(e);x+=(g(e.y*60.)*g(e.x*6.)+g(e.x*60.)*g(e.y*9.)*.6+g(r*24.))*(.35+.3*sin(t*3.1+float(i)*2.));}
c+=vec3(1.,.3,.25)*x*.55*a;return c;}` },
    /* オーロラ */
    aurora: { c: [.6, .3], g: [.4, 1, .6], k: { n: 900, kind: 0, vel: [.004, .03], size: 2.6, col: [.8, 1, .95], a: .7 }, s: `
vec3 fx(vec2 u,float a){vec3 k=S(u);float m=smoothstep(.73,.5,u.y+.10*(n(vec2(u.x*9.,1.))-.5)),y=u.y<.735?u.y:1.47-u.y;
vec3 g0=B(u,3.);float sat=smoothstep(.05,.22,max(g0.g,g0.r)-min(g0.b,min(g0.g,g0.r))),sky=m*max(sat,smoothstep(.45,.2,u.y)*.9);
vec2 e=u;e.x+=a*(.055*(n(vec2(u.x*3.5+t*.22,y*1.2+t*.05))-.5)+.022*sin(u.x*13.+t*.9+y*3.))*m;e.y+=a*.05*(n(vec2(u.x*5.-t*.3,4.))-.5)*m;vec3 c=mix(k,S(e),sky);
float r=f(vec2(u.x*22.+t*.55+y*2.,y*1.4-t*.35)),b=n(vec2(u.x*46.-t*1.1,y*2.));c+=c*(r*2.6*b+pow(r,3.)*5.-.35)*sky*a;
float l=smoothstep(.735,.76,u.y)*smoothstep(1.,.8,u.y+.12*step(u.x,.3));vec2 z=u;z.x+=a*l*(n(vec2(u.x*6.,u.y*80.-t*1.3))-.5)*.02;c=mix(c,S(z)*(1.+a*.7*r*2.*b),l);
c+=B(vec2(e.x,min(e.y,.6)),4.8)*vec3(.5,1.,.7)*(.32+.2*sin(t*.7))*a*m;float s=step(.9985,h(floor(u*vec2(620.,350.))));c+=s*m*(1.-sat)*(.5+.5*sin(t*3.+h(floor(u*300.))*50.))*.8*a;return c;}` },
    /* 恒星 */
    transit: { c: [.682, .534], g: [1, .65, .2], k: { n: 3600, kind: 2, size: 3.2, col: [1, .5, .14], a: 1 }, s: `
vec3 fx(vec2 u,float a){vec2 d=q(u,C);float r=length(d),p=smoothstep(.142,.165,r);vec2 w=.075*(vec2(f(u*7.+t*.12),f(u*7.-t*.12+5.))-.5);vec3 k=S(u),c=mix(k,drift(u,w,.3),a*p);
float x=f(u*13.+vec2(t*.2,-t*.25));c*=1.+a*p*(x-.42)*1.9;float y=pow(1.-abs(2.*n(u*20.+vec2(f(u*9.+t*.2)*3.,-t*.35))-1.),7.);c+=vec3(1.,.5,.1)*y*L(k)*.9*p*a;
vec3 b=B(u,5.);c+=b*vec3(1.,.3,.05)*(.22+.14*sin(t*.8))*a*p;float s=smoothstep(.2,.0,L(b));float q0=f(vec2(u.x*5.+u.y*3.+t*.12,u.y*7.-t*.4));c+=vec3(1.,.26,.05)*pow(q0,3.)*4.*L(B(u,6.))*s*a;
c+=vec3(1.,.8,.4)*g((r-.152)*70.)*(.5+.25*sin(t*1.4+atan(d.y,d.x)*2.))*a;return c;}` },
    /* 重力レンズ：カーソルも光を曲げる */
    lens: { c: [.674, .466], g: [.7, .8, 1], k: { n: 2600, kind: 1, size: 2.6, col: [.68, .78, 1], r: [.36, .44], e: 1, sp: .7, a: .9 }, s: `
vec3 fx(vec2 u,float a){if(P.w>.5){vec2 e=q(u,P.xy);float l=length(e)+1e-3;u-=e/l*min(.16,.0055/l)*P.z*a/vec2(Q,1.);}
vec2 d=q(u,C);float r=length(d)+1e-4,w=g((r-.4)*9.);vec3 k=S(u),c=mix(k,spin(u,C,1.,1.1*w,.13),a*w);float y=atan(d.y,d.x);
float w2=g((r-.4)*17.);c+=c*w2*(pow(n(vec2(y*7.-t*.9,r*20.)),3.)*7.+g(sin((y-t*.6)*.5)*5.)*3.)*a;c+=B(u,4.)*w2*vec3(.6,.7,1.)*.9*a;
float s=smoothstep(.12,.5,L(k))*smoothstep(.45,.55,r);c+=k*s*2.*sin(t*2.5+h(floor(u*90.))*50.)*a;
c+=vec3(1.,.72,.42)*exp(-r*7.5)*(.32+.12*sin(t*.9))*a;float b=pow(max(0.,1.-abs(d.y)*42.),2.)*exp(-abs(d.x)*4.5)+pow(max(0.,1.-abs(d.x)*42.),2.)*exp(-abs(d.y)*6.);return c+vec3(1.,.85,.65)*b*.32*a;}` },
    /* 車窓：人物は動かさず、街の光と雨だけを流す */
    train: { c: [.84, .5], g: [1, .35, .3], still: 1, k: { n: 900, kind: 3, size: 2.2, col: [.75, .85, 1], box: [.55, 1.02], a: .5 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u),b=B(u,2.);float m=smoothstep(.10,.4,b.r-b.b)*smoothstep(.67,.73,u.y);float x=u.x+u.y*.35,s=pow(n(vec2(x*5.-t*2.6,u.y*24.)),2.)*2.4+g((fract(x*.8-t*.55)-.5)*6.)*1.5;c+=vec3(1.,.13,.09)*m*s*1.3*a;
float z=smoothstep(.60,.72,u.x);vec3 e=B(u,5.);c+=vec3(1.,.16,.1)*max(e.r-e.b,0.)*smoothstep(.66,.8,u.y)*(1.+.7*sin(t*1.4))*a;
float p=g((fract(t*.16)*2.2-.6-u.x*.9)*3.4);c+=vec3(1.,.62,.36)*p*L(c)*z*.9*a;c+=vec3(1.,.8,.55)*z*pow(L(B(u,1.)),3.)*(.5+.5*sin(t*1.9+n(u*26.)*30.))*.5*a;return c;}` },
    /* 窓口：ブラインドの影が動き、ほこりが光る */
    desk: { c: [.6, .7], g: [1, .75, .4], still: 1, k: { n: 1300, kind: 0, vel: [.006, -.008], size: 3, col: [1, .8, .5], a: .75, lit: 1 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u);float w=u.y*1.+u.x*.42,s=.5+.5*sin(w*46.-t*.55),l=smoothstep(.12,.55,L(B(u,3.)));c*=1.+a*l*(smoothstep(.25,.8,s)*.75-.28);
float e=pow(max(0.,f(vec2((u.x*.8+u.y*.5)*7.-t*.1,t*.06))),2.)*exp(-length(q(u,vec2(.95,.1)))*1.3);c+=vec3(1.,.68,.32)*e*1.1*a;return c;}` },
    /* 通知：画面の光が脈を打つ */
    phone: { c: [.7, .62], g: [.3, .7, 1], still: 1, k: { n: 2200, kind: 4, size: 3, col: [.35, .75, 1], a: .95 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u),b=B(u,5.),b2=B(u,6.);float y=mod(t,3.2),p=exp(-y*2.2)+.8*exp(-pow((y-.42)*7.,2.));vec2 d=q(u,C);d=rt(.5)*d;d.y*=1.6;float r=length(d);
c+=(b*1.1+b2*.8)*vec3(.35,.8,1.2)*(.25+p*1.15)*a;for(int i=0;i<3;i++){float k=y-.22*float(i);if(k>0.)c+=vec3(.2,.65,1.)*g((r-.1-k*.42)*26.)*exp(-k*1.6)*.75*a;}
float w=smoothstep(.62,.9,L(c))*g((fract(t*.22)*1.8-.4-u.x-u.y*.3+.3)*9.);c+=vec3(.7,.9,1.)*w*.6*a;float z=smoothstep(.35,.22,u.y)*smoothstep(.15,.5,B(u,2.).r);c+=c*z*(sin(t*1.7+floor(u.x*40.)*3.)*.6+.3)*a;return c;}` },
    /* 木もれ日 */
    leaf: { c: [.72, .6], g: [1, 1, .7], still: 1, k: { n: 900, kind: 0, vel: [.012, .01], size: 3.2, col: [1, 1, .7], a: .7, lit: 1 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u);vec2 w=vec2(sin(t*.6)*.05+sin(t*1.1)*.02,cos(t*.5)*.03);float k=smoothstep(.38,.62,f(u*vec2(9.,6.)+w*9.));c*=1.+a*(k*.72-.3);
float e=pow(f(vec2((u.x*.5-u.y*.35)*9.+t*.08,t*.07)),2.)*smoothstep(1.,0.,u.y);c+=vec3(1.,.95,.6)*e*.5*a;vec2 d=q(u,vec2(.73,.58));c+=vec3(.6,.9,1.)*exp(-length(d)*5.)*(.10+.08*sin(t*1.3))*a;return c;}` },
    /* 入館証：読み取りの光 */
    gate: { c: [.9, .9], g: [1, .25, .2], still: 1, k: { n: 900, kind: 4, size: 2.6, col: [1, .3, .22], at: [.9, .9], a: .9 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u);float y=mod(t,3.),p=exp(-y*2.)+.7*exp(-pow((y-.35)*8.,2.));float r=length(q(u,vec2(.905,.925)));c+=vec3(1.,.12,.08)*(exp(-r*7.)*1.4*p+exp(-r*30.))*a;
float s=.62+.33*(.5-.5*cos(t*1.4)),m=smoothstep(.70,.73,u.x)*smoothstep(.9,.87,u.x)*smoothstep(.58,.63,u.y);c+=vec3(1.,.2,.14)*(g((u.y-s)*90.)*1.1+g((u.y-s)*17.)*.3)*m*a;
float l=smoothstep(.55,.9,L(B(u,2.)))*smoothstep(.45,.3,u.y);c+=c*l*(step(.86,n(vec2(floor(t*9.),floor(u.x*7.))))*-.7+.25)*a;float w=g((fract(t*.11)*2.4-.7-u.x)*5.);c+=vec3(.6,.75,.85)*w*L(c)*.7*smoothstep(.62,.8,u.y)*a;return c;}` },
    /* 交差点：一人ずつを数えるように、光の点が立つ */
    cross: { c: [.735, .385], g: [1, .35, .3], still: 1, k: { n: 2600, kind: 9, size: 5.5, col: [1, .42, .32], a: .95 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u);vec2 d=q(u,C);float r=length(d),y=fract(t*.22);c+=vec3(1.,.2,.14)*g((r-y*1.3)*15.)*(1.-y)*(.35+L(c)*1.3)*a;c+=vec3(1.,.3,.2)*g((r-fract(y+.5)*1.3)*40.)*(1.-fract(y+.5))*.5*a;float m=smoothstep(.2,.5,c.r-c.g);c+=c*m*(.4+.3*sin(t*1.5))*a;
float w=f(vec2(dot(u,vec2(.8,.6))*4.-t*.16,2.));c*=1.+a*(smoothstep(.35,.7,w)*.55-.2);return c;}` },
    /* 結びの写真：光がゆっくり横切る */
    glow: { c: [.5, .5], g: [1, .85, .6], still: 1, k: { n: 800, kind: 0, vel: [.007, -.007], size: 3, col: [1, .85, .6], a: .7, lit: 1 }, s: `
vec3 fx(vec2 u,float a){vec3 c=S(u);float w=u.x*.9+u.y*.5,s=g((fract(t*.09)*2.6-.6-w)*3.);c*=1.+a*(s*.8+.25*(f(u*vec2(6.,5.)+t*.12)-.45)*2.);c+=B(u,4.5)*s*.3*a;return c;}` },
  };
  FX.dark = { ...FX.glow, g: [.5, .7, 1], k: { ...FX.glow.k, col: [.5, .75, 1] } };
  const MAP = { "coda.webp": "coda", "math.webp": "math", "storm.webp": "storm", "fly.webp": "fly", "splat.webp": "splat", "shadow.webp": "shadow", "0.webp": "eye", "1.webp": "tide", "2.webp": "film", "3.webp": "slits", "4.webp": "aurora", "5.webp": "transit", "6.webp": "lens", "hero0.webp": "train", "hero1.webp": "desk", "hero2.webp": "phone", "hero3.webp": "leaf", "hero4.webp": "gate", "hero5.webp": "cross", "close1.webp": "glow", "close2.webp": "dark", "close3.webp": "glow", "close4.webp": "dark", "close5.webp": "glow" };
  const VS = `#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
  /* 粒：種類ごとに位置を計算する */
  const PV = `#version 300 es
precision highp float;precision highp int;
in vec4 s;uniform sampler2D T;uniform vec4 M;uniform vec4 P;uniform vec2 I;uniform vec2 C;uniform float t,Q,A,H,Z,al;uniform int K,lit;uniform vec4 V;uniform vec4 N;uniform vec3 G;out vec4 c;out float k;
float n1(float x){return fract(sin(x*91.7)*4371.3);}
void main(){vec2 u=vec2(.5);float d=.3+s.z*1.4,a=1.,z=Z*(.35+s.w*s.w*1.5);vec3 g=G;float l=fract(s.w*7.+t*(.05+.08*s.z));k=0.;
 if(K==0){u=vec2(fract(s.x+V.x*t*d+.012*sin(t*.6+s.w*40.)),fract(s.y+V.y*t*d+.01*cos(t*.5+s.z*40.)));a=(.35+.65*sin(t*1.6+s.w*60.));a*=a;if(s.w>.985){z*=3.2;a*.4;}}
 else if(K==1){float r=mix(N.x,N.y,pow(s.x,1.4)),w=V.y/(.12+pow(r,1.4));if(V.z>.5){float f=fract(s.w*3.+t*.09*(.5+s.z));r=mix(N.y,N.x,pow(f,.7));a=smoothstep(0.,.12,f)*smoothstep(1.,.93,f);w=V.y/(.12+pow(mix(N.x,N.y,.4),1.4))*(.5+f*1.4);}float y=s.y*6.2832-t*w*.35-(V.z>.5?3.4*(1.-r/N.y):0.);u=vec2(cos(y)*r,sin(y)*r*V.x)/vec2(Q,1.)+C;a*=.35+.65*s.z;}
 else if(K==2){float b=mix(-1.2,1.75,s.x),f=l;vec2 e=vec2(1.20,1.12),o=vec2(-1.,-.72);float R=.93;float y=3.35+(s.x-.5)*1.9;vec2 q=vec2(cos(y),sin(y))*(R+pow(f,.8)*(.12+.5*s.z*s.z));q+=.05*f*vec2(sin(t+s.w*30.),cos(t*.8+s.z*30.));u=q/vec2(Q,1.)+vec2(.87,.98);a=smoothstep(0.,.08,f)*pow(1.-f,1.6);z*=1.3-f*.7;g=mix(g,vec3(1.,.85,.5),1.-f);}
 else if(K==3){float f=fract(s.y+t*(.35+.8*s.z));u=vec2(mix(N.x,N.y,s.x)-f*.05,f*1.1-.05);a=.25+.5*s.w;k=1.;z*=2.;}
 else if(K==4){float f=l,y=s.x*6.2832;u=C+vec2(cos(y)*.11,sin(y)*.06)*sqrt(s.y)+vec2(.05*sin(f*5.+s.z*30.)*f,-f*(.18+.42*s.z));a=smoothstep(0.,.1,f)*pow(1.-f,1.3)*(.5+.5*sin(t*4.+s.w*50.));}
 else if(K==5){float r=mix(N.x,N.y,s.x),y=s.y*6.2832+t*(.12+.2*s.z)*(s.w>.5?1.:-1.);u=vec2(cos(y),sin(y))*r/vec2(Q,1.)+C;a=.3+.7*pow(.5+.5*sin(t*2.+s.w*60.),3.);}
 else if(K==6){vec2 e=vec2(.44+.5*s.x,.03+.72*s.y);vec4 q=textureLod(T,e,1.);float b=max(q.r-q.b*.6,0.)*1.4;float w=.5+.5*sin(t*.45-1.57),h0=length((e-C)*vec2(Q,1.));float f=smoothstep(.0,1.,clamp(w*1.7-h0*.9-s.z*.35,0.,1.));float st=smoothstep(3.2,.2,A);f=max(f,st);float y=s.w*40.+t*.5;
  vec2 o=vec2(cos(y),sin(y*1.3))*(.05+.32*s.z*s.z);u=e+o*f+vec2(.0,-.10*f)+I*(q.r-.3)*.045;g=q.rgb*1.5;a=smoothstep(.22,.42,b)*(.35+.65*max(f,.35));z*=.8+.7*f;}
 else if(K==7){float f=fract(s.w*5.+t*(.10+.16*s.z)),y=floor(s.x*90.)/90.*6.2832,r=mix(N.x,N.y,f);y+=(n1(floor(s.x*90.))-.5)*2.6*f+.06*sin(r*30.+s.x*40.);u=vec2(cos(y),sin(y)*.95)*r/vec2(Q,1.)+C;a=smoothstep(0.,.1,f)*pow(1.-f,1.4)*(s.y>.8?1.:.35);z*=s.y>.8?1.2:.55;}
 else if(K==8){float f=l;if(s.y<.45){float x=.06+.68*s.x;u=vec2(x,.05+x*.55-.06*s.z)+vec2(.06*f,-.2*s.z*sin(f*3.14)+.10*f*f);a=smoothstep(0.,.1,f)*pow(1.-f,1.2);}else{u=vec2(fract(s.x+.01*sin(t*.4+s.w*30.)),.62+.38*pow(s.y*1.8-.8,1.));a=pow(.5+.5*sin(t*(1.+2.*s.z)+s.w*70.),6.);z*=.8;}}
 else if(K==9){vec2 e=vec2(.3+.7*s.x,s.y);float b=dot(textureLod(T,e,3.).rgb,vec3(.33));float f=fract(t*.22-length((e-C)*vec2(Q,1.))/1.3);u=e-vec2(0.,.035*(1.-pow(1.-min(f*4.,1.),3.)));a=smoothstep(.34,.16,b)*exp(-f*2.6)*1.5;}
 u-=I*(.008+.022*(s.z-.3));u=(u-.5)*(1.+.03)+.5;
 if(P.w>.5&&K!=6){vec2 e=(u-P.xy)*vec2(Q,1.);float m=length(e)+1e-3;u+=e/m*exp(-m*9.)*.05*P.z/vec2(Q,1.);}
 if(lit==1)a*=.12+1.6*dot(textureLod(T,clamp(u,0.,1.),4.).rgb,vec3(.33));
 vec2 w=(u-M.zw)/M.xy;gl_Position=vec4(w.x*2.-1.,1.-w.y*2.,0.,1.);gl_PointSize=clamp(z*H,1.,64.);c=vec4(g,a*al*smoothstep(.2,1.6,A));}`;
  const PF = `#version 300 es
precision highp float;in vec4 c;in float k;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p),a=k>.5?exp(-pow((p.x+p.y*.12)*16.,2.))*(1.-p.y*p.y)*.6:exp(-r*3.2)*.55+exp(-r*22.);if(r>1.&&k<.5)discard;o=vec4(c.rgb*a*c.a,0.);}`;

  window.ALIVE = { HEAD, TAIL, FX, VS, PV, PF };
  const q = new URLSearchParams(location.search), FIX = q.has("alive") ? +q.get("alive") : null, calm = matchMedia("(prefers-reduced-motion: reduce)");
  if (calm.matches && FIX === null) return;
  const imgs = [...document.images].filter((i) => { const m = MAP[(i.getAttribute("src") || "").split("/").pop()]; return m && !i.closest("dialog,.rail,.strip,.next"); });
  if (!imgs.length) return;
  const css = document.createElement("style"); css.textContent = "@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.55s}.tile canvas.alive{filter:brightness(.8)}"; document.head.append(css);
  const glc = document.createElement("canvas"), gl = glc.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  if (!gl) return;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  function prog(vs, fs, attr) {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); const f = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, attr); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + (gl.getShaderInfoLog(f) || ""));
    const u = {}; for (let i = 0, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < k; i++) { const x = gl.getActiveUniform(p, i).name; u[x] = gl.getUniformLocation(p, x); } return { p, u };
  }
  const buf = (d, n) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); return v; };
  let quad, seeds, dots, lost = false; const progs = {}, tex = {}, MAXN = 26000;
  try {
    quad = buf(new Float32Array([-1, -1, 3, -1, -1, 3]), 2);
    const S = new Float32Array(MAXN * 4); let z = 7; for (let i = 0; i < S.length; i++) { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; S[i] = z / 4294967296; } seeds = buf(S, 4);
    dots = prog(PV, PF, "s");
  } catch (e) { console.warn("alive", e.message); return; }
  glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; items.forEach((it) => it.cv.remove()); });
  const items = [], cap = innerWidth < 760 ? 1.4 : 1.5; let quality = 1, slow = 0, last = 0, raf = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, on: false };
  function add(img) {
    const name = MAP[img.getAttribute("src").split("/").pop()], fx = FX[name], cv = document.createElement("canvas"), cs = getComputedStyle(img);
    cv.setAttribute("aria-hidden", "true"); cv.className = "alive";
    Object.assign(cv.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", maxWidth: "none", zIndex: cs.zIndex });
    const it = { img, name, fx, cv, cs, ctx: null, seen: false, born: 0, P: [0, 0, 0, 0], W: [0, 0, 9, 0], ok: false }; items.push(it); return it;
  }
  function ready(it) {
    if (it.ok) return true; if (it.bad || !it.img.complete || !it.img.naturalWidth) return false;
    try {
      const src = it.img.currentSrc;
      if (!tex[src]) {
        const T = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, it.img); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); tex[src] = T;
      }
      it.tex = tex[src]; progs[it.name] ||= prog(VS, HEAD + `const float WARP=${it.fx.still ? "0." : "1."};` + it.fx.s + TAIL, "p");
      it.ctx = it.cv.getContext("2d"); it.img.after(it.cv); return (it.ok = true);
    } catch (e) { it.bad = true; console.warn("alive", it.name, e.message); return false; }
  }
  function draw(it, now) {
    const { img, cv, cs, fx } = it, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || +cs.opacity < .01 || cs.visibility === "hidden") { return false; }
    const s = Math.min(cap, devicePixelRatio || 1) * quality, W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    if (glc.width < W || glc.height < H) { glc.width = Math.max(glc.width, W); glc.height = Math.max(glc.height, H); }
    if (cv.style.transform !== cs.transform) cv.style.transform = cs.transform; if (cv.style.opacity !== cs.opacity) cv.style.opacity = cs.opacity; if (cs.filter !== "none" || cv.style.filter) cv.style.filter = cs.filter; if (cs.clipPath !== "none") cv.style.clipPath = cs.clipPath;
    const iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(w / iw, h / ih), op = cs.objectPosition.split(" ").map((x) => (x.endsWith("%") ? parseFloat(x) / 100 : .5)), dw = iw * k, dh = ih * k;
    const M = [w / dw, h / dh, -(w - dw) * op[0] / dw, -(h - dh) * op[1] / dh], t = now, A = FIX !== null ? Math.min(6, now) : now - it.born;
    const r = cv.getBoundingClientRect(), mx = (mouse.x - r.left) / r.width * M[0] + M[2], my = (mouse.y - r.top) / r.height * M[1] + M[3], inside = mouse.on && mouse.x > r.left && mouse.x < r.right && mouse.y > r.top && mouse.y < r.bottom;
    const P = it.P; P[2] += ((inside ? 1 : 0) - P[2]) * .07; if (inside) { P[0] += (mx - P[0]) * (P[3] ? .16 : 1); P[1] += (my - P[1]) * (P[3] ? .16 : 1); P[3] = 1; } else if (P[2] < .01) P[3] = 0;
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, it.tex);
    const set = ({ p, u }) => { gl.useProgram(p); gl.uniform1i(u.T, 0); gl.uniform4fv(u.M, M); gl.uniform4fv(u.P, P); gl.uniform2f(u.I, mouse.sx, mouse.sy); gl.uniform1f(u.t, t); gl.uniform1f(u.Q, iw / ih); gl.uniform1f(u.A, A); gl.uniform2fv(u.C, fx.k.at && u.K ? fx.k.at : fx.c); };
    const g = progs[it.name]; set(g); gl.uniform4fv(g.u.W, it.W); gl.uniform3fv(g.u.G, fx.g); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const d = fx.k, u = dots.u, area = Math.min(1, w * h / 9e5); set(dots); gl.uniform1i(u.K, d.kind); gl.uniform1i(u.lit, d.lit || 0); gl.uniform1f(u.H, s * Math.max(.7, Math.min(1.5, dh / 820))); gl.uniform1f(u.Z, d.size * 2.2); gl.uniform1f(u.al, d.a); gl.uniform3fv(u.G, d.col);
    const v = d.kind === 0 ? [...d.vel, 0, 0] : [d.e || 1, d.sp || 1, d.in || 0, 0], n = d.r || d.box || [0, 1]; gl.uniform4fv(u.V, v); gl.uniform4f(u.N, n[0], n[1], 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(seeds); gl.drawArrays(gl.POINTS, 0, Math.round(d.n * Math.max(.35, area) * Math.max(.5, quality)));
    it.ctx.drawImage(glc, 0, glc.height - H, W, H, 0, 0, W, H); return true;
  }
  function frame(ms) {
    raf = 0; if (lost) return; const now = ms / 1000, dt = Math.min(.1, now - last || .016); last = now; mouse.sx += ((mouse.on ? mouse.x / innerWidth * 2 - 1 : 0) - mouse.sx) * .05; mouse.sy += ((mouse.on ? mouse.y / innerHeight * 2 - 1 : 0) - mouse.sy) * .05;
    let n = 0; for (const it of items) if (it.seen && ready(it)) { it.born ||= now; it.W[2] += dt; it.W[3] *= Math.exp(-dt * 1.9); if (draw(it, now)) n++; }
    slow = slow * .95 + dt * .05; if (n && now - (frame.t || 0) > 2.5) { if (frame.w) { if (slow > frame.w * .9) { quality = frame.q; frame.cap = slow * 1.22; } frame.w = 0; frame.t = now; } else if (slow > Math.max(.030, frame.cap || 0) && quality > .45) { frame.w = slow; frame.q = quality; quality *= .8; frame.t = now; } }
    frame.t ||= now; if (items.some((i) => i.seen && !i.bad)) go();
  }
  function go() { if (!raf && !document.hidden && FIX === null) raf = requestAnimationFrame(frame); }
  const io = new IntersectionObserver((es) => { es.forEach((e) => (items.find((i) => i.img === e.target).seen = e.isIntersecting)); go(); }, { rootMargin: "10% 0px" });
  imgs.forEach((i) => { add(i); io.observe(i); if (!i.complete) i.addEventListener("load", go, { once: true }); });
  addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => (mouse.on = false));
  addEventListener("pointerdown", (e) => { for (const it of items) if (it.ok && it.seen) { const r = it.cv.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue; const w = r.width, h = r.height, iw = it.img.naturalWidth, ih = it.img.naturalHeight, k = Math.max(w / iw, h / ih), op = it.cs.objectPosition.split(" ").map((x) => parseFloat(x) / 100 || 0); it.W = [((e.clientX - r.left) - (w - iw * k) * op[0]) / (iw * k), ((e.clientY - r.top) - (h - ih * k) * op[1]) / (ih * k), 0, 1]; } }, { passive: true });
  document.addEventListener("visibilitychange", () => { last = performance.now() / 1000; go(); });
  if (FIX !== null) window.__alive = (t) => { let n = 0; for (const it of items) if (ready(it) && draw(it, t)) n++; return [n, items.filter((i) => i.bad).map((i) => i.name)]; };
})();
