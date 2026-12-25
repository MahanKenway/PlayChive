import{b$ as E,bV as A,c1 as d,c0 as P,c4 as D,bW as Y,bZ as q,b_ as U,c2 as J,bX as j,c3 as we,c5 as ce,c6 as re}from"./index-BpyiQusV.js";import{s as Ae,e as de}from"./scalp-BlH4RRXl.js";function ze(a,{step:c=10,low:l=1100,high:b=1600,wide:s=260}={}){const g=Math.round(2*s/c)+1,f=Math.round((b-l)/c)+1,F=new Float32Array(g*f).fill(1/0);for(const x of a.cut()){if(x.y<l||x.y>b||Math.abs(x.x)>s)continue;const p=Math.round((x.x+s)/c),k=Math.round((x.y-l)/c);F[k*g+p]=E(F[k*g+p],x.z)}const v=F.map((x,p)=>{const k=p%g,Z=Math.floor(p/g);let B=1/0;for(let C=-2;C<=2;C++)for(let O=-2;O<=2;O++){const W=k+O,V=Z+C;W>=0&&W<g&&V>=0&&V<f&&(B=E(B,F[V*g+W]))}return B}),m=(x,p)=>{const k=P(0,E(g-1.001,(x+s)/c)),Z=P(0,E(f-1.001,(p-l)/c)),B=Math.floor(k),C=Math.floor(Z),O=k-B,W=Z-C,V=(K,M)=>{const G=v[M*g+K];return G===1/0?0:G};return(V(B,C)*(1-O)+V(B+1,C)*O)*(1-W)+(V(B,C+1)*(1-O)+V(B+1,C+1)*O)*W};return{at:m,clear:(x,p)=>{const k=m(x.x,x.y)-p;return x.z>k?A(x.x,x.y,k):x}}}const qe=a=>{const c=a.y;if(c>1545)return"head";if(c>1490){const l=d(1545,1490,c);return["head",1-l,"neck",l]}if(c>1420){const l=d(1490,1420,c);return["neck",1-l,"spine_03",l]}return"spine_03"},Se=`
float lineAA(float dist,float radius,float aa){
  return ss(radius+aa,radius-aa,abs(dist))*sat(radius/aa*1.4);
}
float spot(vec2 p,vec2 centre,vec2 size){
  return ss(1.,.18,length((p-centre)/size));
}
float flick(vec2 p,vec2 a,vec2 b,float w,float aa){
  vec2 ab=b-a;
  float u=sat(dot(p-a,ab)/dot(ab,ab));
  return lineAA(length(p-a-ab*u),w*(1.-.85*u),aa);
}
vec3 portrait(vec3 c,vec2 p,float lamp,float sky){
  float x=abs(p.x), y=p.y, s=sign(p.x);
  float expression=.65*look.w+.12*sin(time*.83)-.51*ss(1.56,3.1,motion.w);
  float ease=recognition.x*(s<0.?1.:.68);
  float smile=recognition.y*(s<0.?1.:.49);
  float setBrow=recognition.z;
  vec2 a=vec2(x,y);
  float aa=clamp(.45*max(fwidth(p.x),fwidth(p.y)),.075,5.);
  float light=sat(lamp*1.15+.12*sky+(1.-paint)*.7);
  vec3 ink=vec3(.04,.016,.05);
  vec3 blush=vec3(.07,.006,.012);
  vec3 sunFleck=vec3(1.,.70,.47)*(.48+.53*light)*(1.-.55*night);
  vec3 coldFleck=vec3(.43,.43,.72)*(.43+.39*sky)*(1.-.24*night);
  c*=1.-.24*ss(1645.,1690.,y);
  c+=.6*blush*spot(a,vec2(44.,1584.),vec2(30.,16.));
  c+=.21*smile*blush*spot(a,vec2(36.,1593.),vec2(20.,11.));
  // Light along the cheekbones and the bridge, warm on the near side.
  c+=.16*sunFleck*spot(a,vec2(47.,1597.),vec2(19.,6.));
  c+=.2*coldFleck*spot(a,vec2(40.,1600.),vec2(17.,5.));
  c+=.2*coldFleck*spot(a,vec2(6.,1525.),vec2(17.,7.));
  c*=1.-.2*spot(a,vec2(27.,1621.),vec2(27.,17.));
  c*=1.-.24*spot(a,vec2(6.,1533.),vec2(20.,6.));
  c*=1.-.12*spot(a,vec2(27.,1551.),vec2(6.,4.));

  // Fine, high arched brows that taper to a point, with a few loose hairs.
  if(y>1591.&&y<1662.){
    float blink=look.z;
    float q=sat((x-11.1)/38.);
    float arch=4.*q*(1.-q);
    float tilt=look.w*(s<0.?3.6:5.4)+s*1.1-1.26*blink;
    tilt+=2.4*ease-1.53*setBrow;
    float by=y-1634.6-tilt*(1.-.67*q);
    float eyebrow=2.3-.6*q+2.4*arch+2.6*ss(.3,.7,q)-7.*ss(.68,1.1,q)-25.*max(0.,(x-50.)/40.);
    eyebrow-=.75*ease*arch;
    float weight=(2.35-1.45*q)*ss(-.018,.081,(x-10.)/40.)*ss(56.,41.,x);
    weight+=.24*ss(30.,14.,x)*ss(9.,16.,x);
    float brow=lineAA(by-eyebrow,weight,aa)*ss(10.-aa,10.+aa,x)*ss(55.+aa,54.,x);
    float loose=flick(vec2(x,by),vec2(13.,.6),vec2(11.6,4.6),.55,aa);
    loose=max(loose,flick(vec2(x,by),vec2(16.,1.2),vec2(15.,5.4),.5,aa));
    loose=max(loose,flick(vec2(x,by),vec2(37.,9.6),vec2(47.,8.2),.42,aa));
    c=mix(c,ink,max(brow,loose)*(.95-.09*light));
    // Upper lid with its crease, lifted at the outer corner. The two
    // contours meet along a single crescent at full closure.
    float baseline=1610.3+6.8*q+s*.25;
    float aperture=1.-blink;
    float lid=baseline+arch*(8.2+.4*q+1.7*look.y+s*.21+.77*expression)+.5*sin(q*3.141593)*cos(6.28318*q);
    float lower=baseline-arch*(5.3+1.4*q-.54*look.y-.69*expression);
    lid-=arch*(.51*ease+.35*setBrow);
    lower+=arch*(.86*ease+.65*smile)*(.67+.64*q);
    float shut=baseline-arch*3.9;
    float top=mix(shut,lid,aperture), bottom=mix(shut,lower,aperture);
    float start=ss(11.6-aa,11.6+aa,x), end=ss(50.+aa,50.-aa,x);
    float opening=start*end*ss(bottom-aa,bottom+aa,y)*ss(top+aa,top-aa,y)*ss(.0,.19,aperture);
    float fold=top+2.6+arch*(3.+2.75*blink);
    c=mix(c,ink,.5*lineAA(y-fold,.55,aa)*ss(.06,.25,q)*ss(1.,.7,q));
    c=mix(c,vec3(.5,.27,.25)+sunFleck*.25,
      .4*lineAA(y-fold+1.5,.9,aa)*ss(.12,.32,q)*ss(.95,.5,q));

    float irisX=s*29.4+look.x*7.15;
    vec2 r=p-vec2(irisX,1614.6+4.75*look.y+s*.2);
    float dist=length(r*vec2(1.,.975));
    float pearly=ss(0.,5.,top-y)*ss(0.,.3,arch);
    vec3 white=mix(vec3(.2,.12,.15),vec3(.6,.53,.55),pearly);
    white+=vec3(.2,.2,.23)*light;
    vec3 iris=mix(vec3(.05,.02,.025),vec3(.33,.15,.05),ss(-1.,-7.5,r.y));
    iris+=vec3(.13,.07,.022)*ss(.0,1.,light);
    float amber=.5+.5*sin(atan(r.x,r.y)*27.+dist*.6);
    iris+=vec3(.07,.035,.01)*amber*ss(4.5,7.5,dist)*ss(0.,-6.,r.y);
    iris=mix(iris,ink,lineAA(dist-9.3,1.2,aa));
    float pupil=5.6+1.2*night;
    iris=mix(iris,ink,ss(pupil+aa,pupil-aa,dist));
    iris+=vec3(.053,.04,.1)*ss(2.,5.,r.y);
    vec3 eyeball=mix(white,iris,ss(10.1+aa,10.1-aa,dist));
    eyeball*=mix(vec3(1.),vec3(.55,.59,.86),night*paint);
    float glint=lineAA(length((r-vec2(3.,3.4))*vec2(.9,1.2)),1.35,aa);
    glint=max(glint,lineAA(length(r-vec2(-3.6,-3.9)),.55,aa));
    eyeball+=mix(vec3(1.,.88,.68),vec3(.53,.68,.93),night)*glint*(.7+.38*light+.18*ease);
    eyeball+=.6*ease*sunFleck*flick(r,vec2(5.,-2.),vec2(3.4,-4.4),.85,aa);
    c=mix(c,eyeball,opening);
    c=mix(c,ink,.7*lineAA(y-bottom,.3+.45*q,aa)*start*end*aperture);
    c+=coldFleck*.2*flick(a,vec2(14.,1610.-2.*blink),vec2(17.,1608.4-1.8*blink),.6,aa);
    c=mix(c,ink,lineAA(y-top,.85+1.6*q,aa)*start*end);
    // A fan of three short lashes instead of a wing.
    float lash=flick(a,vec2(44.5,top-1.9*blink+.2),vec2(49.5,top+3.6),1.15,aa);
    lash=max(lash,flick(a,vec2(47.6,1616.6+s*.3),vec2(54.,1620.5+s*.3),1.2,aa));
    lash=max(lash,flick(a,vec2(49.,1615.3+s*.3),vec2(55.6,1617.4+s*.3),1.05,aa));
    c=mix(c,ink,lash*aperture+lash*.6*blink);
    c=mix(c,ink,.4*lineAA(y-bottom+2.6,.38,aa)*ss(.35,.6,q)*ss(1.,.7,q));
    c+=coldFleck*.45*lineAA(y-bottom+1.2,.7,aa)*ss(.05,.31,q)*ss(.68,.4,q);
  }

  // A broad, soft nose: round wings, a short bridge line and a warm tip.
  float ridge=7.4+3.4*sq((y-1595.)*.05)+1.5*ss(1608.,1624.,y);
  c=mix(c,ink,.42*lineAA(x-ridge,.36,aa)*ss(1592.,1605.,y)*ss(1624.,1615.,y));
  c+=coldFleck*.28*spot(p,vec2(-3.,1596.),vec2(5.5,22.));
  c+=sunFleck*.32*spot(p,vec2(2.,1583.),vec2(8.,5.));
  c+=coldFleck*.34*flick(p,vec2(-4.5,1585.),vec2(-4.5,1589.),.8,aa);
  float wing=length((a-vec2(14.,1578.6))*vec2(1.,.86));
  c=mix(c,ink,.6*lineAA(wing-7.4,.5,aa)*ss(12.5,20.,x)*ss(1588.,1580.,y));
  c=mix(c,ink,.32*lineAA(wing-7.4,.4,aa)*ss(17.,21.,x)*ss(1576.,1579.,y)*ss(1572.,1575.,y));
  float nostril=1573.6+.26*(x-12.)-.034*sq(x-12.);
  c=mix(c,ink,.66*lineAA(y-nostril,1.05,aa)*ss(5.,10.,x)*ss(17.5,13.,x));
  c*=1.-.32*spot(a,vec2(5.,1573.5),vec2(17.,7.));

  // Full lips: a deep upper lip with a sharp bow, a round lower lip with a
  // soft highlight, and a quiet line at each corner.
  float width=26.6+1.1*expression+1.1*smile;
  float b=x/width;
  float lift=s<0. ? 1.2+expression*2.4 : .4+expression*1.5;
  lift+=3.02*smile-.57*setBrow;
  float seam=1550.3+(1.2+lift)*b*b+.5*ss(.09,.49,b)-1.*ss(.29,.79,b);
  float part=ss(.77,.03,b)*(.94-.93*expression)*(1.-.47*recognition.y-.14*setBrow);
  float bow=1.-.17*ss(.16,.0,b)+.06*ss(.06,.22,b)*ss(.42,.24,b);
  float high=seam+bow*9.4*ss(1.1,.28,b);
  float low=seam-(11.2+part)*(1.-b*b);
  vec3 red=mix(c,vec3(.15,.035,.05),.62)+lamp*vec3(.15,.05,.045);
  vec3 rose=mix(c,vec3(.4,.12,.15)*mix(vec3(1.),vec3(.66,.68,1.),night),.5)+lamp*vec3(.2,.1,.03);
  c=mix(c,red,ss(high+aa,high-aa,y)*ss(seam-aa,seam+aa,y)*ss(1.04,.97,b));
  c=mix(c,rose,ss(low-aa-.85,low+aa+.45,y)*ss(seam+aa,seam-aa,y)*ss(1.04,.96,b));
  c=mix(c,ink,.55*lineAA(y-high,.32,aa)*ss(.98,.6,b)*ss(.0,.2,b));
  c=mix(c,ink,.91*lineAA(y-seam,.45+.4*b+part,aa)*ss(1.095,.92,b));
  c=mix(c,ink,.42*flick(a,vec2(width-1.8,1551.+lift),vec2(width+1.8,1549.6+lift),.8,aa));
  c=mix(c,ink,.38*smile*flick(a,vec2(width+.9,1551.4+lift),vec2(width+3.1,1553.3+lift),.68,aa));
  c+=vec3(.4,.3,.3)*lineAA(y-seam+.13,.4*part,aa)*ss(13.,3.,abs(p.x-4.));
  c+=sunFleck*.34*spot(p,vec2(5.,1543.5),vec2(9.,2.6));
  c+=coldFleck*.2*flick(p,vec2(-8.,1556.),vec2(-2.,1557.),.6,aa);
  c=mix(c,ink,.36*flick(a,vec2(4.,1536.5),vec2(13.,1538.),.44,aa));
  return c;
}
`,ee=722439,se=1182218,ne=1773581,fe=2495759,he=3350549,Ve=2889747,Me=4860447,ue=7162428,Fe=3947093,Ie=14263361,je=9067036,xe=10111518,pe=14188590,le=4857354,Be=15902816,me=1874492,_e=809506,be=10940028,ve=(a,c,l)=>[16,8,0].reduce((b,s)=>b|Math.round(j(a>>s&255,c>>s&255,l))<<s,0);function ge(a,c,l){a.z-=9*d(1455,1495,a.y);const{x:b,y:s,z:g}=a,f=d(1500,1555,s),F=50+1.15*P(0,s-1505);a.x=P(-F,E(F,b)),a.x*=j(.9,1.04,d(1512,1605,s)),a.y+=.05*(s-1512)*f,a.z=P(g,-44-31*d(1510,1635,s))*(1+.04*f);const v=D(b)-29,m=s-1615,S=d(22,10,D(m))*d(25,15,D(v))*d(74,92,g),x=104.4-.18*v-.016*v*v-.025*m*m;a.z=j(a.z,x*1.063,S),c.lerp(A(Math.sign(b)*(.18+.032*v),.043*m,1).normalize(),S).normalize(),S>.3&&(l.length=0,l.push("head",1));const p=d(1506,1488,s);a.z=j(a.z,E(a.z,10+.2*(a.z-10)),p),a.x*=1-.2*p;const k=d(1492,1465,s);a.x*=1-.14*k,a.z=j(a.z,-8+.8*(a.z+8),k)}function Te(a){const c=A(0,0,1),l=[];return{...a,vertex:b=>{const s=a.vertex(b);return ge(s,c,l),s}}}const ae=(a,c)=>A(q(a)*J(c),q(c),J(a)*J(c));function ye(a,c,l){const b=Math.acos(P(-1,E(1,a.dot(c))));return b<1e-4?a.clone():a.clone().multiplyScalar(q((1-l)*b)/q(b)).addScaledVector(c,q(l*b)/q(b))}function Ce(a){const{put:c,panel:l,cord:b}=a,s=we(90417),g=Te(a),f=Ae(g,A(0,1632,-4)),F=t=>t[Math.floor(s()*t.length)],v=[ne,se,ne,fe,he],m=U/180,S=t=>{const e=D(t);return(35-6*d(0,.55,e)-15*d(.45,1.05,e)-18*d(1,1.15,e)*d(1.42,1.3,e)-54*d(1.85,2.55,e))*m};l(64,18,(t,e)=>{const i=(t-.5)*2*U,u=j(S(i)-1.5*m,89*m,e);return c(f.surface(ae(i,u),1.6),"head",e<.2&&D(i)<1.7?Me:Ve,Y,[7*t,e],[0,.1+.1*e])},{closed:!0});for(let t=0;t<40;t++){const e=(s()-.5)*2.3,i=S(e)-(.5+1.5*s())*m,u=3+4*s(),n=(s()-.5)*1.4+Math.sign(e)*.5,z=[0,.33,.66,1].map(w=>f.surface(ae(e+n*w*u/95,i-w*u/95),1.2+.3*w));b(z,[.5,.42,.3,.1],"head",s()<.7?ee:se,Y,{n:3,flat:.3,extra:[0,.2]})}function x(t,e,i,u,{flat:n=.82,rounded:z=[!0,!0],seed:w=s()*ce,bind:_="head"}={}){const y=t.length,I=t.map((h,r)=>{const o=r/(y-1),T=(z[0]?Math.sqrt(d(0,.06,o)):1)*(z[1]?Math.sqrt(d(1,.92,o)):1);return e*(1+.13*q(w+o*y*1.7))*P(.35,T)});return b(t,I,_,typeof i=="function"?(h,r)=>i(r):i,Y,{n:5,flat:n,extra:(h,r)=>u(r)}),I}function p(t,e,i,u,{side:n=1,dashes:z=0,dash:w=()=>ee,bind:_=()=>"head"}={}){const y=t.length,I=h=>{const r=t[E(y-1,h+1)].clone().sub(t[P(0,h-1)]).normalize(),o=t[h].clone().sub(f.centre);return o.addScaledVector(r,-o.dot(r)).normalize(),{t:r,n:o,s:r.clone().cross(o).normalize()}};l(1,y-1,(h,r,o,T)=>{const{n:L,s:X}=I(T),$=e[T],H=t[T].clone().addScaledVector(X,n*$*.8).addScaledVector(L,$*.58+.35).addScaledVector(X,(2*h-1)*.45*Math.pow(q(r*U),.6));return c(H,_(H,r),typeof i=="function"?i(r):i,Y,[h,r],u(r),L)});for(let h=0;h<z;h++){const r=2+Math.floor(s()*(y-4)),o=r/(y-1),{t:T,n:L,s:X}=I(r),$=e[r],H=t[r].clone().addScaledVector(L,$*.86+.3);l(1,2,(Q,R)=>{const ie=H.clone().addScaledVector(X,(R-.5)*1.5*$).addScaledVector(L,-$*(R-.5)**2).addScaledVector(T,(2*Q-1)*.4*q(R*U)+.8*(R-.5));return c(ie,_(ie,o),w(o),Y,[Q,R],u(o),L)})}}const k=ze(a),Z=ae(U,57*m),B=f.surface(Z,12),C=Z.clone(),O=64;for(let t=0;t<O;t++){const e=((t+.5*s())/O-.5)*2*U,i=ae(e,S(e)+(1.6*(s()-.5)-2)*m),u=ye(C,i,.1).normalize(),n=d(1.6,.6,D(e)),z=j(.6+1.4*s(),.2+.5*s(),n),w=.1*(s()-.5),_=j(4+1.1*s(),3+.6*s(),n),y=[];for(let h=0;h<=30;h++){const r=h/30,o=ye(u,i,r);o.addScaledVector(o.clone().cross(C).normalize(),w*q(U*r)).normalize(),y.push(f.surface(o,j(9,j(4.4,2.5,n)+z,d(0,.35,r))-(6+z)*d(.92,1,r)))}const I=x(y,_,F(n>.5?[ne,fe,he]:v),h=>[0,.16+(.24+.2*n)*q(U*h)],{rounded:[!1,!1],flat:j(.82,.6,n)});p(y,I,s()<.7?ee:se,()=>[0,.3],{side:s()<.5?1:-1,dashes:2+Math.floor(3*s())}),s()<.45+.4*n&&p(y.slice(6),I.slice(6),ue,h=>[0,.5+.3*q(U*h)],{side:s()<.5?.3:-.3})}const W=Z.clone(),V=[],K=[B.clone(),B.clone().addScaledVector(W,8).add(A(0,36,-4)),B.clone().addScaledVector(W,30).add(A(0,40,-40)),A(0,1520,-206),A(0,1420,-252),A(0,1340,-222)];for(let t=0;t<K.length-1;t++)for(let e=0;e<8;e++)V.push(K[t].clone().lerp(K[t+1],e/8));V.push(K.at(-1));for(let t=0;t<8;t++)for(let e=1;e<V.length-1;e++)V[e]=V[e-1].clone().add(V[e+1]).multiplyScalar(.5).lerp(V[e],.4);const M=de(V,48).map(({p:t})=>t),G=t=>qe(t);for(let t=0;t<52;t++){const e=s()*ce,i=Math.sqrt(s()),u=1300+70*s(),n=[];for(let o=0;o<M.length;o++){const T=o/(M.length-1),L=M[E(M.length-1,o+1)].clone().sub(M[P(0,o-1)]).normalize(),X=A(1,0,0).addScaledVector(L,-L.x).normalize(),$=L.clone().cross(X),H=j(10,34,d(.08,.35,T))+20*d(.55,1,T),Q=M[o].clone().addScaledVector(X,i*H*J(e)).addScaledVector($,i*H*q(e)*.7);if(Q.y<u)break;n.push(k.clear(f.clear(Q,4),8))}if(n.length<6)continue;const z=de(n,36).map(({p:o})=>o),w=o=>[j(.1,1.2,d(.05,.9,o)),.22+.32*q(U*o)],_=F(v),y=.4+.08*s(),I=(o,T,L)=>X=>X<y?o:X<y+.2?ve(o,T,d(y,y+.2,X)):ve(T,L,d(y+.2,.97,X)),h=x(z,4.2+1.2*s(),I(_,xe,pe),w,{rounded:[!1,!0],bind:G}),r=s()<.7?ee:se;p(z,h,I(r,le,xe),w,{side:s()<.5?1:-1,dashes:4+Math.floor(4*s()),dash:I(ee,le,le),bind:G}),s()<.5&&p(z.slice(4),h.slice(4),I(s()<.6?ue:Fe,pe,Be),o=>[w(o)[0],.6],{side:s()<.5?.3:-.3,bind:G})}const N=[0];for(let t=1;t<M.length;t++)N.push(N[t-1]+M[t].distanceTo(M[t-1]));const oe=t=>{let e=1;for(;e<M.length-1&&N[e]<t;)e++;const i=(t-N[e-1])/(N[e]-N[e-1]);return{p:M[e-1].clone().lerp(M[e],i),t:M[e].clone().sub(M[e-1]).normalize()}},te=oe(0).t,ke=A(1,0,0).addScaledVector(te,-te.x).normalize();l(20,14,(t,e)=>{const i=t*ce,u=j(-6,84,e),{p:n,t:z}=u<0?{p:M[0].clone().addScaledVector(te,u),t:te}:oe(u),w=A(1,0,0).addScaledVector(z,-z.x).normalize(),_=z.clone().cross(w),y=24+9*d(0,.4,e)-3*d(.75,1,e)+1.8*q(U*e)+.7*q(3*i+14*e),I=n.addScaledVector(w,y*J(i)).addScaledVector(_,y*q(i)*.85),h=e<.07||e>.93?_e:D(e-.4)<.05||D(e-.62)<.03?be:me;return c(I,"head",h,0,[3*t,e],[0,0])},{closed:!0});for(const t of[-1,1]){const e=oe(24).p.addScaledVector(ke,t*28),i=[];for(let u=0;u<=8;u++){const n=u/8;i.push(k.clear(f.clear(e.clone().add(A(t*14*n,-44*n-16*n*n,-26*n)),5),8))}l(1,8,(u,n,z,w)=>{const _=i[w].clone().add(A(0,0,(2*u-1)*j(8,11,n)));return c(_,w<3?"head":G(_),w%3?me:be,0,[u,n],[.8*n*n,0])})}Le(a,g)}function Le({cord:a},c){const{skinIndex:l,skinWeight:b}=c.source.geometry.attributes,s=c.index.head,g={};for(let f=0;f<l.count;f++){let F=0;for(let S=0;S<4;S++)l.getComponent(f,S)===s&&(F+=b.getComponent(f,S));if(F<.5)continue;const v=c.vertex(f);if(D(v.x)<74||v.y>1610||v.z<-15||v.z>35)continue;const m=Math.sign(v.x);(!g[m]||v.y<g[m].y)&&(g[m]=v)}for(const f of[-1,1]){const F=g[f];if(!F)continue;const v=F.clone().add(A(f*1.2,3.2,1.5)),m=8.2,S=[];for(let p=0;p<=24;p++){const k=p/24*ce;S.push(v.clone().add(A(f*1.5*(1-J(k)),-m*(1-J(k)),m*q(k)*.96)))}a(S,1.05,"head",Ie,re,{n:6});const x=v.clone().add(A(f*1.5,-m,0));a(S.map(p=>p.clone().add(A(f*.25,.3,0)).lerp(x,.09)),.45,"head",je,re,{n:4})}}const Ue={face:ge,hair:Ce,skin:6961188,portrait:Se,height:1.035};export{Ue as look};
