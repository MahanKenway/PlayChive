import{bV as u,bW as X,c1 as f,bZ as g,b_ as y,c2 as I,c6 as ee,c4 as z,bX as O,c0 as B,b$ as S,c3 as we,c5 as te}from"./index-BpyiQusV.js";import{s as Ae,a as qe}from"./scalp-BlH4RRXl.js";const Se=`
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
  vec3 ink=vec3(.054,.022,.072);
  vec3 blush=vec3(.098,.005,.004);
  vec3 sunFleck=vec3(1.,.70,.47)*(.48+.53*light)*(1.-.55*night);
  vec3 coldFleck=vec3(.43,.43,.72)*(.43+.39*sky)*(1.-.24*night);
  c*=1.-.28*ss(1640.,1687.,y);
  c+=.45*blush*spot(a,vec2(43.,1586.),vec2(34.,19.));
  c+=.21*smile*blush*spot(a,vec2(35.,1595.),vec2(20.,11.));
  c+=.2*blush*spot(a,vec2(10.,1581.),vec2(20.,13.));
  c+=.19*coldFleck*spot(a,vec2(40.,1598.),vec2(20.,7.));
  c+=.23*coldFleck*spot(a,vec2(7.,1527.),vec2(21.,8.));
  c*=1.-.22*spot(a,vec2(26.,1619.),vec2(28.,19.));
  c*=1.-.27*spot(a,vec2(6.,1535.),vec2(22.,6.));
  c*=1.-.15*spot(a,vec2(25.,1551.),vec2(6.,4.));

  // Brow mass with a few loose hairs at the inner end.
  if(y>1591.&&y<1658.){
    float blink=look.z;
    float q=sat((x-11.1)/38.);
    float arch=4.*q*(1.-q);
    float tilt=look.w*(s<0.?3.2:5.8)+s*1.49-1.26*blink;
    tilt+=2.24*ease-1.53*setBrow;
    float by=y-1633.3-tilt*(1.-.67*q);
    float eyebrow=1.2-1.6*q+1.4*arch+1.6*ss(.32,.74,q)-4.2*ss(.7,1.12,q)-20.*max(0.,(x-50.)/40.);
    eyebrow-=.75*ease*arch;
    float weight=(3.9-1.1*q)*ss(-.018,.081,(x-9.)/40.)*ss(56.,40.,x);
    weight+=.31*ss(33.,13.,x)*ss(8.,16.,x);
    float brow=lineAA(by-eyebrow,weight,aa)*ss(9.-aa,9.+aa,x)*ss(55.+aa,54.,x);
    float split=0.;
    float loose=flick(vec2(x,by),vec2(12.,2.1),vec2(10.2,5.38),.62,aa);
    loose=max(loose,flick(vec2(x,by),vec2(14.,1.6),vec2(12.3,6.7),.71,aa));
    c=mix(c,ink,max(brow*(1.-split),loose)*(.97-.095*light));
    // Folded upper lid and lashes. The two contours meet along a single
    // crescent at full closure. The gaze moves independently in the gap.
    float baseline=1610.8+4.8*q+s*.29;
    float aperture=1.-blink;
    float lid=baseline+arch*(7.6+.68*q+1.7*look.y+s*.21+.77*expression)+.63*sin(q*3.141593)*cos(6.28318*q);
    float lower=baseline-arch*(4.4+3.05*q-.54*look.y-.69*expression);
    lid-=arch*(.51*ease+.35*setBrow);
    lower+=arch*(.86*ease+.65*smile)*(.67+.64*q);
    float shut=baseline-arch*3.7;
    float top=mix(shut,lid,aperture), bottom=mix(shut,lower,aperture);
    float start=ss(11.1-aa,11.1+aa,x), end=ss(49.2+aa,49.2-aa,x);
    float opening=start*end*ss(bottom-aa,bottom+aa,y)*ss(top+aa,top-aa,y)*ss(.0,.19,aperture);
    float fold=top+2.+arch*(3.4+2.75*blink);
    c=mix(c,ink,.45*lineAA(y-fold,.6,aa)*ss(.04,.23,q)*ss(1.,.63,q));
    c=mix(c,vec3(.55,.25,.22)+sunFleck*.2,
      .36*lineAA(y-fold+1.4,.84,aa)*ss(.12,.32,q)*ss(.95,.48,q));

    float irisX=s*29.12+look.x*7.15;
    vec2 r=p-vec2(irisX,1614.15+4.75*look.y+s*.2);
    float dist=length(r*vec2(1.,.975));
    float pearly=ss(0.,5.,top-y)*ss(0.,.3,arch);
    vec3 white=mix(vec3(.185,.098,.152),vec3(.526,.455,.494),pearly);
    white+=vec3(.2,.2,.23)*light;
    vec3 iris=mix(vec3(.06,.03,.035),vec3(.30,.15,.06),ss(-1.,-7.,r.y));
    iris+=vec3(.16,.084,.026)*ss(.0,1.,light);
    float amber=.5+.5*sin(atan(r.x,r.y)*33.+dist*.5);
    iris+=vec3(.084,.046,.012)*amber*ss(5.,7.,dist)*ss(0.,-6.,r.y);
    iris=mix(iris,ink,lineAA(dist-9.05,1.06,aa));
    float pupil=5.87+1.2*night;
    iris=mix(iris,ink,ss(pupil+aa,pupil-aa,dist));
    iris+=vec3(.053,.04,.1)*ss(2.,5.,r.y);
    vec3 eyeball=mix(white,iris,ss(9.78+aa,9.78-aa,dist));
    eyeball*=mix(vec3(1.),vec3(.55,.59,.86),night*paint);
    float glint=lineAA(length((r-vec2(3.45,3.12))*vec2(.84,1.31)),1.22,aa);
    glint=max(glint,lineAA(length(r-vec2(6.2,2.1)),.58,aa));
    eyeball+=mix(vec3(1.,.88,.68),vec3(.53,.68,.93),night)*glint*(.7+.38*light+.18*ease);
    // A short gold stroke catches on the near iris as he turns.
    eyeball+=.74*ease*sunFleck*flick(r,vec2(-4.7,-1.2),vec2(-3.,-2.8),.95,aa);
    eyeball+=flick(r,vec2(-5.9,-4.1),vec2(-3.8,-6.9),.73,aa)*sunFleck*.48;
    c=mix(c,eyeball,opening);
    c=mix(c,ink,.75*lineAA(y-bottom,.26+.39*q,aa)*start*end*aperture);
    c+=coldFleck*.22*flick(a,vec2(14.,1610.-2.*blink),vec2(17.,1608.4-1.8*blink),.67,aa);
    c=mix(c,ink,lineAA(y-top,.75+1.45*q,aa)*start*end);
    c=mix(c,ink,.6*flick(a,vec2(46.,1616.+s*.3),vec2(50.,1617.6+s*.3),1.1,aa)*ss(44.,48.,x));
    c=mix(c,ink,.51*lineAA(y-bottom+3.,.41,aa)*ss(.3,.6,q)*ss(1.,.69,q));
    c=mix(c,ink,.47*flick(a,vec2(46.3,1614.2+s*.31),vec2(52.,1615.7+s*.32),.81,aa));
    c+=coldFleck*.49*lineAA(y-bottom+1.3,.72,aa)*ss(.05,.31,q)*ss(.68,.4,q);
  }

  // Contours beside the nose, warm stepping plane, tip of reflected sky.
  float ridge=6.3+3.85*sq((y-1595.)*.05)+1.7*ss(1608.,1624.,y);
  c=mix(c,ink,.51*lineAA(x-ridge,.38,aa)*ss(1588.,1603.,y)*ss(1625.,1616.,y));
  c+=coldFleck*.31*spot(p,vec2(-3.,1595.),vec2(5.,25.));
  c+=sunFleck*.27*spot(p,vec2(1.8,1585.),vec2(7.,4.5));
  c+=coldFleck*.36*flick(p,vec2(-4.,1587.),vec2(-4.,1590.),.74,aa);
  float wing=length((a-vec2(11.5,1579.7))*vec2(1.,.81));
  c=mix(c,ink,.62*lineAA(wing-6.3,.45,aa)*ss(10.,17.,x)*ss(1588.,1582.,y));
  float nostril=1575.+.32*(x-10.)-.037*sq(x-10.);
  c=mix(c,ink,.67*lineAA(y-nostril,1.,aa)*ss(4.3,9.,x)*ss(14.4,10.4,x));
  c*=1.-.36*spot(a,vec2(4.,1575.),vec2(15.,7.));

  // A bow, two angular corners and a muted sliver of reflected light.
  float width=25.8+1.21*expression+1.14*smile;
  float b=x/width;
  float lift=s<0. ? 1.67+expression*2.93 : expression*1.7;
  lift+=3.02*smile-.57*setBrow;
  float seam=1549.6+(1.41+lift)*b*b+.57*ss(.09,.49,b)-1.12*ss(.29,.79,b);
  float part=ss(.77,.03,b)*(.94-.93*expression)*(1.-.47*recognition.y-.14*setBrow);
  float high=seam+(.78+.22*ss(.0,.27,b))*8.4*ss(1.09,.23,b);
  float low=seam-(9.45+part)*(1.-b*b);
  vec3 red=mix(c,vec3(.2,.07,.08),.35)+lamp*vec3(.08,.03,.02);
  vec3 rose=mix(c,vec3(.45,.2,.2)*mix(vec3(1.),vec3(.66,.68,1.),night),.3)+lamp*vec3(.1,.06,.02);
  c=mix(c,red,ss(high+aa,high-aa,y)*ss(seam-aa,seam+aa,y)*ss(1.04,.97,b));
  c=mix(c,rose,ss(low-aa-.85,low+aa+.45,y)*ss(seam+aa,seam-aa,y)*ss(1.04,.96,b));
  c=mix(c,ink,.91*lineAA(y-seam,.43+.41*b+part,aa)*ss(1.095,.92,b));
  c=mix(c,ink,.47*flick(a,vec2(width-2.,1550.5+lift),vec2(width+2.,1549.+lift),.83,aa));
  c=mix(c,ink,.38*smile*flick(a,vec2(width+.9,1550.9+lift),vec2(width+3.1,1552.8+lift),.68,aa));
  c+=vec3(.43,.31,.29)*lineAA(y-seam+.13,.4*part,aa)*ss(13.,3.,abs(p.x-4.));
  c+=sunFleck*.27*flick(p,vec2(1.,1545.),vec2(11.,1545.4),.68,aa);
  c=mix(c,ink,.43*flick(a,vec2(4.,1540.),vec2(13.,1542.),.46,aa));
  c+=coldFleck*.22*spot(p,vec2(-3.5,1543.),vec2(10.,2.7));
  return c;
}
`,oe=13208144,ae=656901,D=1313801,_=2233358,Z=3416079,$=4860950,Me=8014886,ze=11039804,se=10122854,Ve=7236236,Fe=12095596,E=6701618,Be=4533021,Ce=9327158,Te=8012848,ce=15906382,M=(o,c,l)=>[16,8,0].reduce((d,x)=>d|Math.round(O(o>>x&255,c>>x&255,l))<<x,0),P=y/180;function ne(o,c,l){const{x:d,y:x,z:a}=o,k=z(d)-29,b=x-1615,F=f(22,10,z(b))*f(25,15,z(k))*f(70,88,a),w=99.5-.18*k-.016*k*k-.025*b*b;o.z=O(o.z,w,F),c.lerp(u(Math.sign(d)*(.18+.032*k),.043*b,1).normalize(),F).normalize(),F>.3&&(l.length=0,l.push("head",1))}function _e(o){const c=u(0,0,1),l=[];return{...o,vertex:d=>{const x=o.vertex(d);return ne(x,c,l),x}}}const Ie=(o,c)=>u(g(o)*I(c),g(c),I(o)*I(c)),Oe=o=>c=>{const l=z(c);for(let d=1;d<o.length;d++)if(l<=o[d][0]){const[x,a]=o[d-1],[k,b]=o[d];return O(a,b,f(x,k,l))}return o.at(-1)[1]},G=Oe([[0,35],[.5,32],[.9,22],[1.15,6],[1.3,-4],[1.45,4],[1.7,8],[2.1,-6],[2.5,-26],[y,-38]]);function le({x:o,y:c,z:l}){const d=z(o),x=d<24?1567:O(1558,1606,f(26,64,d))+20*f(62,70,d);let a=f(x+9,x-6,c)*f(1488,1502,c)*f(-8,10,l);return a*=f(76,66,d),a*=1-f(27,22,d)*f(1534,1539,c)*f(1561,1557,c),a*=1-f(17,12,d)*f(1566,1571,c),B(0,S(1,a))}const Xe=({x:o,y:c,z:l})=>{const d=Math.atan2(o,l-5),x=Math.hypot(o,c-1625,l-5);return Math.asin((c-1625)/x)/P-G(d)},ie=(o,c)=>{let l=M(o,Ce,f(0,6,c));return l=M(l,E,f(3,14,c)),l=M(l,Be,f(12,30,c)),l=M(l,_,f(28,46,c)),M(l,D,f(44,60,c))},Le=o=>{const c=M(oe,Te,.36*le(o)),l=Xe(o);return l>0?ie(c,l):c};function We(o){const{put:c,panel:l,cord:d,source:x}=o,a=we(70721),k=_e(o),b=Ae(k,u(0,1625,5)),F=qe(k,b.centre),w=e=>e[Math.floor(a()*e.length)];for(let e=0;e<1e3;e++){const t=(a()-.5)*2*y,s=2+50*a()**.8,i=Ie(t,(G(t)+s)*P),n=F(i,.45),h=u(0,-1,0).addScaledVector(i,i.y).normalize(),r=.9+1.6*a()+.05*s,p=.2+.2*a()+.005*s,m=a()<.25?ae:a()<.5?E:ie(E,s+6);d([n,F(i,.45+.25*r).addScaledVector(h,r*.5),F(i,.45).addScaledVector(h,r)],[p,p*.8,.05],"head",m,X,{n:3,flat:.4,extra:[0,.25]})}const re=G(0)*P,H=(e,t)=>{const s=O(y/2-re,-62*P,t);return u(e*(.95-.25*t)-.16*g(y*t),I(s),g(s)).normalize()},de=e=>42*f(0,.15,e)*(1-.86*f(.2,1,e))+2,J=(e,t)=>2+de(t)*Math.pow(B(0,1-z(e)**2.6),.6),C=[];for(let e=-1;e<1;){const t=S(1-e,.16+.22*a());C.push({left:e,w:t,end:.04+.14*a(),dark:w([D,_,_]),light:w([_,Z,$]),raise:.8+.5*a()}),e+=t}const fe=e=>{const t=C.find(s=>e<=s.left+s.w+1e-6)??C.at(-1);return{c:t,phase:B(0,S(1,(e-t.left)/t.w))}},V=40,A=30,K=e=>Array.from({length:V+1},(t,s)=>{const i=2*s/V-1,{c:n,phase:h}=fe(i),r=Math.pow(g(y*h),.6);return Array.from({length:A+1},(p,m)=>{const v=m/A*(1-n.end-.07*(1-r));return{p:b.surface(H(i,v),(J(i,v)*(.9+.12*r*n.raise)+1.5*r)*e),t:v,s:i,c:n,ridge:r}})}),U=(e,t)=>t.clone().sub(e),he=(e,t,s)=>{const i=e[S(V,t+1)][s].p,n=e[B(0,t-1)][s].p,h=e[t][S(A,s+1)].p,r=e[t][B(0,s-1)].p,p=U(n,i).cross(U(r,h)).normalize();return p.dot(U(b.centre,e[t][s].p))<0?p.negate():p},N=[K(.86),K(1)];for(const e of N)l(V,A,(t,s,i,n)=>{const{p:h,t:r,c:p,ridge:m}=e[i][n],v=M(M(p.dark,p.light,f(.3,.95,r)),D,.35*(1-m));return c(h,"head",v,X,[4*t,s],[.75*r*r,.18+.3*m*g(y*s)],he(e,i,n))});for(let e=0;e<90;e++){const t=w(C),s=a()<.2?(a()-.5)*.5:(a()-.5)*.06,i=t.left+t.w*(.25+.5*a()),n=.02+.35*a()**1.5,h=1-t.end-.04*a(),r=.8+2.2*a(),p=1.4+4.6*a()**1.4,m=[];for(let T=0;T<=10;T++){const q=O(n,h,T/10),j=B(-1,S(1,i+s*T/10));m.push(b.surface(H(j,q),J(j,q)+1.5+r))}const v=m.at(-1),L=v.clone().sub(m.at(-2)).normalize(),W=6+16*a();m.push(v.clone().addScaledVector(L,W*.5).add(u(0,1.5,0)),v.clone().addScaledVector(L,W).add(u((a()-.5)*7,3+6*a(),0)));const Y=m.length,ke=m.map((T,q)=>p*Math.pow(g(y*S(1,(q+1)/Y)),.5)*(1-.92*(q/(Y-1))**1.3)),ye=M(w([_,Z,$]),w([$,Me,Z,ze]),.25+.6*a());d(m,ke,"head",ye,X,{n:3,flat:.45,extra:(T,q)=>[.9*q*q,.2+.45*g(y*q)]})}function Q(e,t,s,i){l(1,e.length-1,(n,h,r,p)=>{const m=e[S(p+1,e.length-1)].clone().sub(e[B(0,p-1)]).normalize(),v=e[p].clone().sub(b.centre).normalize(),L=m.clone().cross(v).normalize(),W=e[p].clone().addScaledVector(v,1.4).addScaledVector(L,(2*n-1)*t*Math.pow(g(h*y),.7));return c(W,"head",s,X,[n,h],i(h),v)})}const R=N[1];for(const e of C){const t=Math.round((e.left+1)/2*V);if(t<=0||t>=V)continue;const s=Math.floor(A*.05),i=Math.floor(A*(.75+.2*a()));Q(R[t].slice(s,i).map(({p:n})=>n),.7,ae,n=>[.4*n,.25])}for(let e=0;e<70;e++){const t=w(C),s=t.left+t.w*(.3+.4*a()),i=Math.max(0,Math.min(V,Math.round((s+1)/2*V))),n=Math.floor(a()**1.3*A*.6),h=S(A,n+4+Math.floor(a()*A*.4));Q(R[i].slice(n,h+1).map(({p:r})=>r),.35+.6*a(),w([se,se,Ve,Fe]),r=>[.5*r,.45+.35*g(y*r)])}const pe=u(86.5,1566.5,4),me=6.2;l(20,6,(e,t)=>{const s=e*te,i=t*te,n=u(0,I(s),g(s)),r=pe.clone().addScaledVector(n,me).addScaledVector(n,.9*I(i)).add(u(.9*g(i),0,0));return c(r,"head",ce,ee,[e,t],[0,0])},{closed:!0}),o.ellipsoid(u(-86,1574,6),u(1.6,1.6,1.6),"head",ce,ee,{n:8,m:6});const{attributes:{position:xe,normal:ve,skinIndex:ue,skinWeight:be}}=x.geometry,ge=e=>{const t=[];for(let s=0;s<4;s++)t.push(ue.getComponent(e,s),be.getComponent(e,s));return t};for(let e=0;e<xe.count;e++){const t=o.vertex(e);if(!(t.y>1490&&z(t.x)<100||t.y>1452&&z(t.x)<62&&z(t.z)<65))continue;const s=k.vertex(e),i=le(s);if(a()>.16*i*i)continue;const n=u().fromBufferAttribute(ve,e);for(let h=0;h<1;h++){const r=s.clone().add(u(a()-.5,a()-.5,a()-.5).multiplyScalar(2.4)).addScaledVector(n,.3),p=u(0,-1,0).addScaledVector(n,n.y).normalize(),m=.5+.8*a(),v=.14+.14*a();d([r,r.clone().addScaledVector(p,m*.5).addScaledVector(n,.25),r.clone().addScaledVector(p,m)],[v,v*.8,.05],ge(e),a()<.5?_:E,X,{n:3,flat:.4,extra:[0,.2]})}}}const Ue={face:ne,hair:We,skin:oe,shade:Le,portrait:Se,height:1.025,accent:16747038};export{Ue as look};
