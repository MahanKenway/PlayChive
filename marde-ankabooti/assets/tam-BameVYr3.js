import{bV as V,bW as K,bX as x,bY as M,bZ as y,b_ as f,b$ as T,c0 as X,c1 as n,c2 as H,c3 as N,c4 as O}from"./index-BpyiQusV.js";import{s as Q,a as R}from"./scalp-BlH4RRXl.js";const U=`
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
  c+=.35*blush*spot(a,vec2(43.,1585.),vec2(34.,19.));
  c+=.21*smile*blush*spot(a,vec2(35.,1595.),vec2(20.,11.));
  c+=.2*blush*spot(a,vec2(10.,1581.),vec2(20.,13.));
  c+=.19*coldFleck*spot(a,vec2(40.,1598.),vec2(20.,7.));
  c+=.23*coldFleck*spot(a,vec2(7.,1527.),vec2(21.,8.));
  c*=1.-.22*spot(a,vec2(26.,1619.),vec2(28.,19.));
  c*=1.-.27*spot(a,vec2(6.,1535.),vec2(22.,6.));
  c*=1.-.15*spot(a,vec2(25.,1551.),vec2(6.,4.));

  // Brow mass, a stray stroke, and a tiny deliberate notch at one temple.
  if(y>1591.&&y<1658.){
    float blink=look.z;
    float q=sat((x-11.1)/38.);
    float arch=4.*q*(1.-q);
    float tilt=look.w*(s<0.?3.2:5.8)+s*1.49-1.26*blink;
    tilt+=2.24*ease-1.53*setBrow;
    float by=y-1630.6-tilt*(1.-.67*q);
    float eyebrow=1.2-.4*q+1.1*arch+1.2*ss(.32,.74,q)-3.4*ss(.7,1.12,q)-18.*max(0.,(x-51.)/40.);
    eyebrow-=.75*ease*arch;
    float weight=(4.3-1.1*q)*ss(-.018,.081,(x-8.)/40.)*ss(57.,40.,x);
    weight+=.31*ss(33.,13.,x)*ss(8.,16.,x);
    float brow=lineAA(by-eyebrow,weight,aa)*ss(9.-aa,9.+aa,x)*ss(55.+aa,54.,x);
    float split=0.;
    float loose=flick(vec2(x,by),vec2(32.5,9.1),vec2(45.,6.37),.56,aa);
    loose=max(loose,flick(vec2(x,by),vec2(10.,2.6),vec2(9.,6.),.8,aa));
    loose=max(loose,flick(vec2(x,by),vec2(14.,1.6),vec2(12.3,6.7),.71,aa));
    c=mix(c,ink,max(brow*(1.-split),loose)*(.97-.095*light));
    // Folded upper lid and lashes. The two contours meet along a single
    // crescent at full closure. The gaze moves independently in the gap.
    float baseline=1610.8+4.8*q+s*.29;
    float aperture=1.-blink;
    float lid=baseline+arch*(6.2+.68*q+1.7*look.y+s*.21+.77*expression)+.63*sin(q*3.141593)*cos(6.28318*q);
    float lower=baseline-arch*(3.6+2.2*q-.54*look.y-.69*expression);
    lid-=arch*(.51*ease+.35*setBrow);
    lower+=arch*(.86*ease+.65*smile)*(.67+.64*q);
    float shut=baseline-arch*3.7;
    float top=mix(shut,lid,aperture), bottom=mix(shut,lower,aperture);
    float start=ss(11.1-aa,11.1+aa,x), end=ss(49.2+aa,49.2-aa,x);
    float opening=start*end*ss(bottom-aa,bottom+aa,y)*ss(top+aa,top-aa,y)*ss(.0,.19,aperture);
    float fold=top+1.2+arch*(1.6+2.75*blink);
    c=mix(c,ink,.45*lineAA(y-fold,.6,aa)*ss(.04,.23,q)*ss(1.,.63,q));
    c=mix(c,vec3(.55,.25,.22)+sunFleck*.2,
      .36*lineAA(y-fold+1.4,.84,aa)*ss(.12,.32,q)*ss(.95,.48,q));

    float irisX=s*29.12+look.x*7.15;
    vec2 r=p-vec2(irisX,1614.15+4.75*look.y+s*.2);
    float dist=length(r*vec2(1.,.975));
    float pearly=ss(0.,5.,top-y)*ss(0.,.3,arch);
    vec3 white=mix(vec3(.185,.098,.152),vec3(.526,.455,.494),pearly);
    white+=vec3(.2,.2,.23)*light;
    vec3 iris=mix(vec3(.06,.03,.04),vec3(.25,.12,.06),ss(-1.,-7.,r.y));
    iris+=vec3(.16,.084,.026)*ss(.0,1.,light);
    float amber=.5+.5*sin(atan(r.x,r.y)*33.+dist*.5);
    iris+=vec3(.04,.022,.008)*amber*ss(5.,7.,dist)*ss(0.,-6.,r.y);
    iris=mix(iris,ink,lineAA(dist-9.05,1.06,aa));
    float pupil=5.87+1.2*night;
    iris=mix(iris,ink,ss(pupil+aa,pupil-aa,dist));
    iris+=vec3(.053,.04,.1)*ss(2.,5.,r.y);
    vec3 eyeball=mix(white,iris,ss(9.78+aa,9.78-aa,dist));
    eyeball*=mix(vec3(1.),vec3(.55,.59,.86),night*paint);
    float glint=lineAA(length((r-vec2(3.45,3.12))*vec2(.84,1.31)),1.22,aa);
    glint=max(glint,lineAA(length(r-vec2(6.2,2.1)),.58,aa));
    eyeball+=mix(vec3(1.,.88,.68),vec3(.53,.68,.93),night)*glint*(.7+.38*light+.18*ease);
    // A short gold stroke catches on the near iris as she turns.
    eyeball+=.74*ease*sunFleck*flick(r,vec2(-4.7,-1.2),vec2(-3.,-2.8),.95,aa);
    eyeball+=flick(r,vec2(-5.9,-4.1),vec2(-3.8,-6.9),.73,aa)*sunFleck*.48;
    c=mix(c,eyeball,opening);
    c=mix(c,ink,.75*lineAA(y-bottom,.26+.39*q,aa)*start*end*aperture);
    c+=coldFleck*.22*flick(a,vec2(14.,1610.-2.*blink),vec2(17.,1608.4-1.8*blink),.67,aa);
    c=mix(c,ink,lineAA(y-top,.75+1.45*q,aa)*start*end);
    c=mix(c,ink,.6*flick(a,vec2(46.5,1614.+s*.3),vec2(51.,1615.2+s*.3),1.1,aa));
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
  float width=27.6+.8*expression+1.*smile;
  float b=x/width;
  float lift=s<0. ? .9+expression*1.6 : .5+expression*1.2;
  lift+=3.02*smile-.57*setBrow;
  float seam=1549.6+(1.41+lift)*b*b+.57*ss(.09,.49,b)-1.12*ss(.29,.79,b);
  float part=ss(.77,.03,b)*(.94-.93*expression)*(1.-.47*recognition.y-.14*setBrow);
  float high=seam+(.78+.22*ss(.0,.27,b))*5.6*ss(1.09,.23,b);
  float low=seam-(7.8+part)*(1.-b*b);
  vec3 red=mix(c,vec3(.3,.09,.1),.32)+lamp*vec3(.18,.055,.045);
  vec3 rose=mix(c,vec3(.6,.27,.25)*mix(vec3(1.),vec3(.66,.68,1.),night),.26)+lamp*vec3(.2,.11,.023);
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
`,P=14918780,j=11040362,W=3942960,ee=1971481,se=1182736,_=15744128,ae=16735384,S=12066910,$=7214144,I=(e,t,l)=>[16,8,0].reduce((i,s)=>i|Math.round(x(e>>s&255,t>>s&255,l))<<s,0),C=(e,t)=>V(y(e)*H(t),y(t),H(e)*H(t)),h=f/180;function E(e,t,l){const{x:i,y:s,z:p}=e,m=n(1500,1555,s),b=54+1.2*X(0,s-1505);e.x=X(-b,T(b,i)),e.x*=x(.97,1.07,n(1512,1605,s)),e.y+=.06*(s-1512)*m;const q=-44-31*n(1510,1635,s);e.z=(p<q?x(q,p,n(1545,1600,s)):p)*(1+.04*m);const k=O(i)-29,g=s-1615,c=n(22,10,O(g))*n(25,15,O(k))*n(74,92,p),a=104.4-.18*k-.016*k*k-.025*g*g;e.z=x(e.z,a*1.063,c),t.lerp(V(Math.sign(i)*(.18+.032*k),.043*g,1).normalize(),c).normalize(),c>.3&&(l.length=0,l.push("head",1));const o=n(1506,1488,s);e.z=x(e.z,T(e.z,10+.2*(e.z-10)),o),e.x*=1-.2*o;const r=n(1492,1465,s);e.x*=1-.12*r,e.z=x(e.z,-8+.8*(e.z+8),r)}function te(e){const t=V(0,0,1),l=[];return{...e,vertex:i=>{const s=e.vertex(i);return E(s,t,l),s}}}const G=e=>t=>{const l=O(t);for(let i=1;i<e.length;i++)if(l<=e[i][0]){const[s,p]=e[i-1],[m,b]=e[i];return x(p,b,n(s,m,l))}return e.at(-1)[1]},A=V(0,1628,6),Y=G([[0,21],[.8,17],[1.1,8],[1.25,-20],[1.38,-12],[1.55,-7],[1.8,-10],[2.05,-28],[2.5,-44],[f,-50]]),F=G([[0,19],[.9,15],[1.4,6],[1.9,3],[2.5,-2],[f,-4]]),D=13,ce=({x:e,y:t,z:l})=>{const i=Math.atan2(e,l-A.z),s=Math.hypot(e,t-A.y,l-A.z);return Math.asin((t-A.y)/s)/h-Y(i)},oe=e=>{const t=ce(e);return t<-1?P:I(I(P,j,n(-1,1.5,t)),W,n(.5,4,t))};function le(e){const{put:t,panel:l,cord:i}=e,s=N(66103),p=te(e),m=Q(p,A),b=R(p,A);for(let c=0;c<2400;c++){const a=(s()-.5)*2*f,r=-.5+(F(a)-Y(a)+1)*s(),d=C(a,(Y(a)+r)*h),w=b(d,.4),u=V(0,-1,0).addScaledVector(d,d.y).normalize(),v=.9+1.5*s(),z=.22+.22*s(),Z=r<1.5?W:s()<.4?se:s()<.6?ee:W;i([w,b(d,.4+.25*v).addScaledVector(u,v*.5),b(d,.4).addScaledVector(u,v)],[z,z*.8,.05],"head",Z,K,{n:3,flat:.4,extra:[0,.25]})}const q=c=>(F(c)+D)*h,k=(c,a)=>{const o=C(c,a);return m.surface(o,6.5+3*n(.55,1,o.y)+.5*y(9*c+3*a))};l(64,20,(c,a)=>{const o=(c-.5)*2*f,r=x(q(o)-2*h,89.5*h,Math.pow(a,.85)),d=y(5*o+2.5*a+1.3)*n(.15,.6,a)*n(1,.75,a),w=I(I(_,ae,.35*n(.4,1,a)),S,.45*X(0,d));return t(k(o,r),"head",w,M,[8*c,a],[0,0])},{closed:!0});const g=96;l(g,4,(c,a,o)=>{const r=(c-.5)*2*f,d=x(F(r),F(r)+D,a)*h,w=m.surface(C(r,d),9.5+2*y(f*a)+(o%2?-.5:.4));return t(w,"head",o%2?S:_,M,[12*c,a],[0,0])},{closed:!0}),l(g,3,(c,a)=>{const o=(c-.5)*2*f,r=C(o,(F(o)-1.2*y(f*a))*h);return t(m.surface(r,x(9.5,2,a)),"head",a>.5?$:S,M,[12*c,a],[0,0])},{closed:!0});for(let c=0;c<18;c++){const a=(s()-.5)*2*f,o=q(a)+(3+10*s())*h,r=(14+16*s())*h,d=.2*(s()-.5),w=s()<.7?$:S,u=[];for(let v=0;v<=8;v++)u.push(k(a+d*y(f*v/8),T(86*h,o+r*v/8)));l(1,8,(v,z,Z,B)=>{const L=u[B].clone().sub(m.centre).normalize(),J=u[T(8,B+1)].clone().sub(u[X(0,B-1)]).normalize().clone().cross(L).normalize();return t(u[B].clone().addScaledVector(L,.7).addScaledVector(J,(2*v-1)*.8*y(f*z)),"head",w,M,[v,z],[0,0],L)})}}const fe={face:E,hair:le,skin:P,shade:oe,portrait:U,height:.965};export{fe as look};
