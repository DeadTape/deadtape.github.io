// Ночной лес на чистом WebGL2, без библиотек.
// Мир: z вперёд по дороге, x вправо, y вверх, метры.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- рельеф: одни и те же формулы здесь и в шейдере
const roadX = z => 2.2 * Math.sin(z * 0.021) + 1.3 * Math.sin(z * 0.047 + 1) - 1.094;
function ground(x, z) {
  const d = x - roadX(z), a = Math.abs(d), s = Math.sign(d);
  return ss(2.3, 3.7, a) * 0.40 + ss(5, 24, a) * (1.7 + 1.2 * Math.sin(z * 0.06 + s * 1.3)) + 0.12 * Math.sin(x * 0.7 + z * 0.31) * ss(3, 6, a);
}

const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uEye, uRight, uUp, uFwd, uMoon, uTv; uniform vec2 uRes;
uniform float uTime, uHead, uTvOn, uSwing;
const vec3 FOG = vec3(.034,.042,.060);
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float roadX(float z){return 2.2*sin(z*.021)+1.3*sin(z*.047+1.)-1.094;}
float groundH(vec2 p){float d=p.x-roadX(p.y),a=abs(d),s=sign(d);
  return ss(2.3,3.7,a)*.40+ss(5.,24.,a)*(1.7+1.2*sin(p.y*.06+s*1.3))+.12*sin(p.x*.7+p.y*.31)*ss(3.,6.,a);}
// рисунок луча фары: яркая середина, мягкие края, срез сверху
float beam(vec3 d){
  float f=dot(d,uFwd); if(f<=.05) return 0.;
  float x=dot(d,uRight)/f+uSwing, y=dot(d,uUp)/f+.045;
  float low=exp(-pow(abs(x)/.46,2.4))*ss(.075,-.05,y+.02*sin(x*9.))*exp(min(y+.05,0.)*4.6);
  float hot=exp(-pow(x/.17,2.)-pow((y+.035)/.055,2.))*1.5;
  float ring=.86+.14*sin(length(vec2(x,y*1.7))*46.);
  float spill=.055*exp(-pow(x/.62,2.)-pow((y-.05)/.40,2.));
  return (low+hot)*ring+spill;
}
vec3 lamps(vec3 p,vec3 n,float wrap){
  vec3 c=vec3(0);
  for(int i=0;i<2;i++){
    vec3 lp=uEye+uRight*(i==0?-.78:.78)-uUp*.55+uFwd*.6, L=p-lp; float d2=dot(L,L); vec3 d=L/sqrt(d2);
    c+=vec3(1.,.80,.54)*beam(d)*clamp((dot(n,-d)+wrap)/(1.+wrap),0.,1.)*38./(d2+22.);
  }
  vec3 T=uTv-p; float t2=dot(T,T); c+=vec3(.42,.62,1.)*uTvOn*clamp((dot(n,T/sqrt(t2))+.4)/1.4,0.,1.)*1.5/(t2+.35);
  return c*vec3(uHead,uHead,uHead)+(1.-uHead)*vec3(.42,.62,1.)*uTvOn*1.0/(t2+.5);
}
vec3 sky(vec3 d){
  float h=clamp(d.y,0.,1.); vec3 c=mix(FOG*1.12,vec3(.0085,.0125,.024),pow(h,.42));
  float cl=noise(d.xz/(d.y+.22)*1.7+uTime*.006)*.6+noise(d.xz/(d.y+.22)*4.1-uTime*.009)*.4;
  c*=.62+.72*cl;
  float m=max(dot(d,uMoon),0.); c+=vec3(.55,.62,.74)*(pow(m,900.)*1.1*(.35+cl)+pow(m,70.)*.055+pow(m,9.)*.018);
  return c;
}
vec3 fogged(vec3 c,vec3 p){
  vec3 v=p-uEye; float D=length(v); vec3 d=v/D;
  float low=exp(-max(p.y-.2,0.)*.10), f=1.-exp(-pow(D*.0200*(.72+.5*low),1.45));
  vec3 fc=mix(FOG,sky(vec3(d.x,max(d.y,.0),d.z)),.55);
  float x=dot(d,uRight)/max(dot(d,uFwd),.1),y=dot(d,uUp)/max(dot(d,uFwd),.1);
  float air=exp(-pow(abs(x)/.40,2.)-pow((y+.05)/.17,2.))*(1.-exp(-D*.045))*.060*uHead*(.75+.5*noise(p.xz*.23+uTime*.3));
  return mix(c,fc,f)+vec3(1.,.87,.68)*air;
}
`;

const SH = {
  sky: [`out vec2 q;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;q=p;gl_Position=vec4(p,.99999,1);}`,
    `in vec2 q;out vec4 o;uniform vec2 uTan;void main(){vec3 d=normalize(uFwd+uRight*q.x*uTan.x+uUp*q.y*uTan.y);
     float x=dot(d,uRight)/max(dot(d,uFwd),.1),y=dot(d,uUp)/max(dot(d,uFwd),.1);
     o=vec4(sky(vec3(d.x,max(d.y,0.),d.z))+vec3(1.,.87,.68)*exp(-pow(abs(x)/.40,2.)-pow((y+.05)/.17,2.))*.060*uHead,1);}`],
  ground: [`layout(location=0) in vec2 a;out vec3 w;
     void main(){float z=uEye.z-5.+pow(a.y,2.3)*170.;float d=sign(a.x)*pow(abs(a.x),2.1)*70.;float x=roadX(z)+d;w=vec3(x,groundH(vec2(x,z)),z);gl_Position=uVP*vec4(w,1);}`,
    `in vec3 w;out vec4 o;uniform sampler2D uSnow;
     float rut(float d,float c,float s){float x=(d-c)/s;return exp(-x*x);}
     void main(){
       float D=length(w-uEye),fine=exp(-D*.055); vec2 p=w.xz; float d=p.x-roadX(p.y);
       vec4 a=texture(uSnow,p*.31),b=texture(uSnow,vec2(p.y,-p.x)*.071+.37),c=texture(uSnow,p*1.13+.2);
       float road=ss(3.1,2.1,abs(d)+(b.z-.5)*.9);
       // своя колея и чужие следы: расходятся, пересекаются, пропадают
       float wob=(b.z-.5)*.30, main_=max(rut(d+wob,-.80,.20),rut(d+wob,.80,.20)), H=0., E=0.;
       float z=p.y; E=main_*.85;
       for(int i=0;i<4;i++){float k=float(i),o1=sin(z*(.037+.011*k)+k*2.1)*(.55+.2*k)+(k-1.5)*.45,on=ss(.35,.62,noise(vec2(z*.045+k*17.,k*3.1)));
         float r=max(rut(d,o1-.72,.085),rut(d,o1+.72,.085))*on; E=max(E,r*.55);}
       float tread=.5+.5*sin(z*52.+abs(fract(d*7.)-.5)*9.);
       vec2 n2=(a.xy*2.-1.)*.42*mix(1.,.35,road)+(vec2(-(b.y*2.-1.),b.x*2.-1.))*.42*mix(1.,.45,road)+(c.xy*2.-1.)*.35*fine*mix(1.,.6,road);
       float e=.02+D*.0015, dl=(max(rut(d+e+wob,-.80,.20),rut(d+e+wob,.80,.20))-main_)/e; n2.x+=dl*.055*road; n2.y+=tread*E*.10*fine*road*4.*(.5-fract(z*8.27));
       float gx=(groundH(p+vec2(.25,0))-groundH(p-vec2(.25,0)))*2.,gz=(groundH(p+vec2(0,.25))-groundH(p-vec2(0,.25)))*2.;
       vec3 n=normalize(vec3(-gx+n2.x*1.25,1.,-gz+n2.y*1.25));
       float lump=a.z*.5+b.z*.5;
       vec3 fresh=vec3(.74,.77,.82)*(.58+.72*lump), pack=mix(vec3(.36,.375,.40),vec3(.70,.72,.75),lump);
       vec3 alb=mix(fresh,pack,road);
       float ice=E*road*ss(.25,.75,b.z*.6+a.z*.4+.12); alb=mix(alb,vec3(.20,.21,.23),clamp(E*road*.62+ice*.2,0.,.82));
       // позёмка: лёгкий снег ползёт поперёк дороги
       float dr=noise(vec2(p.x*.55-uTime*1.5+p.y*.25,p.y*1.9+p.x*.35))*noise(vec2(p.x*.22-uTime*.7,p.y*.6)); dr=ss(.24,.58,dr)*road; alb=mix(alb,vec3(.78,.80,.84),dr*.75);
       vec3 v=normalize(uEye-w);
       float shade=.55+.45*ss(.30,.66,noise(p*vec2(.16,.11)+3.)*.65+noise(p*.52)*.35);          // лунные тени от ёлок
       vec3 L=lamps(w,n,.12)+vec3(.105,.130,.180)*max(dot(n,uMoon),0.)*shade+vec3(.020,.026,.038)*(.6+.4*n.y);
       vec3 col=alb*L;
       vec3 h=normalize(v-normalize(w-uEye+uUp*.55)); float gl=pow(max(dot(n,h),0.),70.);
       vec3 r=reflect(-v,n); col+=(sky(vec3(r.x,abs(r.y),r.z))*.55+lamps(w,vec3(0,1,0),.3)*gl*.8)*ice*(.10+.9*pow(1.-max(dot(n,v),0.),4.));
       vec2 g=floor(p*62.); float sp=step(.9965,hash(g))*fine*fine*(1.-road*.6); col+=sp*(.4+.6*sin(hash(g+7.)*40.+dot(uEye.xz,vec2(9.,7.))))*lamps(w,n,.4)*2.2;
       o=vec4(fogged(col,w),1);
     }`],
  tree: [`layout(location=0) in vec4 a;layout(location=1) in vec2 b;out vec2 u;out vec3 w;out vec3 n;out float sh;
     void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 base=a.xyz;vec3 t=uEye-base;t.y=0.;t=normalize(t);vec3 r=vec3(t.z,0,-t.x);
       float X=(c.x-.5)*a.w*.5,Y=c.y*a.w; X+=sin(uTime*.9+a.x)*.012*Y*c.y; w=base+r*X+vec3(0,Y-.12,0);
       float cell=floor(b.x),fl=fract(b.x)>.4?1.:-1.; vec2 k=vec2(.5+(c.x-.5)*fl,1.-c.y); u=(vec2(mod(cell,6.),floor(cell/6.))+clamp(k,.004,.996))/vec2(6.,2.);
       n=normalize(r*(c.x-.5)*1.7+t*.75+vec3(0,.35,0)); sh=b.y; gl_Position=uVP*vec4(w,1);}`,
    `in vec2 u;in vec3 w;in vec3 n;in float sh;out vec4 o;uniform sampler2D uTex;
     void main(){vec4 t=texture(uTex,u);float a=(t.a-.36)/max(fwidth(t.a),.0001)+.5; a=clamp(a,0.,1.); if(a<.02) discard;
       vec3 c=t.rgb/max(t.a,.5); float s=ss(.10,.42,c.b); vec3 alb=mix(c*vec3(.62,.60,.62),vec3(.78,.81,.86)*(.5+c.b*.6),s);
       vec3 N=normalize(n); vec3 L=lamps(w,N,.55)*.95+vec3(.085,.105,.150)*clamp(dot(N,uMoon)*.6+.45,0.,1.)*sh+vec3(.010,.013,.020);
       o=vec4(fogged(alb*L,w),a);}`],
  flake: [`uniform vec3 uVel;uniform float uBig;out vec2 q;out vec4 c;out float ra;
     vec3 h3(uint n){uvec3 x=uvec3(n*1597334677u,(n*3812015801u)^0x9E3779B9u,n*2798796415u+0x7F4A7C15u);x^=x>>15;x*=2246822519u;x^=x>>13;x*=3266489917u;x^=x>>16;return vec3(x)/4294967295.;}
     void main(){uint n=uint(gl_InstanceID);vec3 h=h3(n+1u),k=h3(n+50021u);bool nr=(n&3u)!=0u;vec3 B=nr?vec3(13,7,15):vec3(34,11,38);if(uBig>.5)B=vec3(2.6,2.,2.4);
       float t=uTime,sl=mix(.65,1.3,k.x);vec3 p=h*B;p.y-=t*1.15*sl;p.xz+=vec2(-t*.85,-t*.25)*mix(.8,1.2,k.y)+.16*vec2(sin(t*(.9+k.z)+h.x*40.),cos(t*(1.1+k.y)+h.z*40.));
       vec3 mid=uEye+uFwd*(uBig>.5?1.25:nr?6.:17.);p=(fract((p-mid)/B+.5)-.5)*B+mid;
       vec3 r=p-uEye;float D=length(r);vec3 f=r/D;float a=clamp((.5-max(abs((p.x-mid.x)/B.x),abs((p.z-mid.z)/B.z)))*6.,0.,1.)*ss(uBig>.5?.35:.5,uBig>.5?.7:1.1,D);
       vec3 v=vec3(-.85,-1.15*sl,-.25)-uVel;vec3 ac=v-f*dot(v,f);float s=length(ac);vec3 ax=s>.02?ac/s:vec3(0,1,0),ay=normalize(cross(ax,f));
       float sz=uBig>.5?mix(.010,.026,k.z):mix(.006,.017,k.z*k.z)*(nr?1.:1.6),px=D*2.*1.0/uRes.y,R=max(sz,px*.8);a*=clamp(sz*sz/(R*R)*1.7,0.,1.);float tr=s*.010;a*=clamp(1.25*R/(R+tr*.55)+.12,0.,1.);
       q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;p+=ax*q.x*(R+tr)+ay*q.y*R;ra=(R+tr)/R;
       vec3 L=vec3(.020,.026,.036);vec3 lp=uEye-uUp*.55+uFwd*.3,dl=p-lp;float d2=dot(dl,dl);L+=vec3(1.,.87,.68)*beam(dl/sqrt(d2))*uHead*2.6/(d2+2.2);
       vec3 T=uTv-p;L+=vec3(.42,.62,1.)*uTvOn*.25/(dot(T,T)+.3);
       a*=exp(-D*.03);if(uBig>.5)a*=.16;c=vec4(min(L,vec3(3.))*a*7.,a*.35);gl_Position=a>.003?uVP*vec4(p,1):vec4(2,2,2,1);}`,
    `in vec2 q;in vec4 c;in float ra;out vec4 o;uniform float uBig;void main(){vec2 p=vec2(max(abs(q.x)*ra-(ra-1.),0.),q.y);float m=clamp(1.-dot(p,p),0.,1.);m=uBig>.5?ss(0.,.35,m):m*m;o=c*m;}`],
  bear: [`uniform vec3 uPos;uniform vec2 uSize;out vec2 u;out vec3 w;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 t=uEye-uPos;t.y=0.;t=normalize(t);vec3 r=vec3(t.z,0,-t.x);
       w=uPos+r*(c.x-.5)*uSize.x*-1.+vec3(0,c.y*uSize.y,0);u=vec2(1.-c.x,1.-c.y);u.x=1.-u.x;gl_Position=uVP*vec4(w,1);}`,
    `in vec2 u;in vec3 w;out vec4 o;uniform sampler2D uTex,uInk;uniform float uShow,uHasInk,uGlow,uFeet,uLift;uniform vec4 uEyes;uniform float uAsp;
     void main(){vec2 q=u;float br=sin(uTime*1.5)*.0022; q.y+=br*(1.-q.y);vec4 t=texture(uTex,q);
       float wb=floor(uTime*7.); vec2 j=(vec2(hash(vec2(wb,1.)),hash(vec2(wb,2.)))-.5)*.006; vec3 I=texture(uInk,q+j).rgb; float iv=mod(wb,3.); float ink=(iv<.5?I.r:iv<1.5?I.g:I.b)*uHasInk;
       float a=t.a; float fr=noise(vec2(u.x*30.,u.y*90.)); a*=mix(1.,ss(.0,.075,min(u.x,1.-u.x)-fr*.035),uHasInk); a*=ss(uHasInk*.13,uFeet+uHasInk*.10,1.-u.y+(noise(vec2(u.x*14.+uTime*.8,uTime*.4))-.5)*uFeet*.7);
       vec3 c=t.rgb; vec3 to=normalize(uEye-w); vec3 L=lamps(w,to,.4)*1.15+vec3(.045,.055,.080)*uLift;
       vec3 col=c*L*1.25;
       vec2 e1=(q-uEyes.xy)*vec2(uAsp,1.),e2=(q-uEyes.zw)*vec2(uAsp,1.); float g=exp(-dot(e1,e1)*9000.)+exp(-dot(e2,e2)*9000.),g2=exp(-dot(e1,e1)*700.)+exp(-dot(e2,e2)*700.);
       float blink=ss(.0,.03,abs(fract(uTime*.13)-.5)); col+=(vec3(3.2,.22,.10)*g+vec3(.40,.012,.006)*g2*t.a)*uGlow*blink;
       col=mix(col,vec3(.0025),ink*.97); a=max(a,ink);
       a=clamp((a-.12)/.76,0.,1.)*uShow; if(a<.01)discard; o=vec4(fogged(col,w),1.)*vec4(1,1,1,a);}`],
  solid: [`layout(location=0) in vec3 p;layout(location=1) in vec3 m;layout(location=2) in vec4 k;uniform vec3 uOff;uniform mat3 uRot;uniform float uCam;out vec3 w,n,l;out vec4 c;
     void main(){l=p;c=k;vec3 q=uRot*p;n=uRot*m;if(uCam>.5){vec3 v=p+uOff;w=uEye+uRight*v.x+uUp*v.y-uFwd*v.z;n=uRight*m.x+uUp*m.y-uFwd*m.z;l=v;}else w=q+uOff;gl_Position=uVP*vec4(w,1);}`,
    `in vec3 w,n,l;in vec4 c;out vec4 o;uniform float uCam,uTape,uCabin;uniform sampler2D uTex;
     void main(){vec3 N=normalize(n),v=normalize(uEye-w);
       if(c.a>1.5){ // экран телевизора
         vec2 q=c.rg; float roll=fract(uTime*.11); vec2 s=q; s.x+=(hash(vec2(floor(q.y*120.),floor(uTime*24.)))-.5)*.012; s.x+=.05*exp(-pow((q.y-roll)*9.,2.));
         vec3 st=vec3(.40,.52,.72)*(.25+.95*hash(floor(q*vec2(150.,110.))+floor(uTime*24.)*7.3)); vec3 pic=vec3(0);
         if(uTape>-.5){vec2 cell=vec2(mod(uTape,2.),floor(uTape/2.));pic=pow(texture(uTex,(cell+clamp(s,.01,.99))*.5).rgb,vec3(1.5))*vec3(1.5,1.7,2.0)*3.2+st*.06;st=pic;}
         vec2 e=abs(q*2.-1.);float ed=ss(1.02,.86,max(e.x,e.y))*(1.-.35*dot(q-.5,q-.5)*2.); o=vec4(fogged(st*ed*uTvOn*1.25*(.86+.14*sin(q.y*330.)),w),1);return;}
       vec3 L=lamps(w,N,.2)+vec3(.02,.026,.036);
       if(uCam>.5){ // салон: лампочка радио снизу, отсвет фар от снега
         vec3 r=vec3(.10,-.36,-.42)-l; float d2=dot(r,r); L=vec3(1.,.50,.16)*.030*max(dot(normalize(n),normalize(uRight*r.x+uUp*r.y-uFwd*r.z))+.35,0.)/(d2+.025)+vec3(.9,.8,.66)*uHead*.045*max(dot(N,uFwd)*.4+dot(N,-uUp)*.35+.25,0.)+vec3(.010,.013,.020);
         vec3 a=c.rgb*(.88+.24*noise(l.xy*380.)); vec3 h=normalize(v+normalize(uRight*r.x+uUp*r.y-uFwd*r.z)); o=vec4(a*L*2.2+vec3(1.,.55,.2)*pow(max(dot(N,h),0.),42.)*.05*c.a,1);return;}
       o=vec4(fogged(c.rgb*(.8+.35*noise(l.xy*34.+l.z*20.))*L,w),1);}`],
  blur: [`out vec2 u;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;u=p;gl_Position=vec4(p*2.-1.,0,1);}`,
    `in vec2 u;out vec4 o;uniform sampler2D uTex;uniform vec2 uDir;uniform float uCut;
     void main(){vec3 c=vec3(0);float W=0.;for(int i=-5;i<=5;i++){float w=exp(-float(i*i)/9.);vec3 s=min(texture(uTex,u+uDir*float(i)).rgb,vec3(12.));if(uCut>0.){float l=max(s.r,max(s.g,s.b));s*=ss(uCut,uCut*2.2,l);}c+=s*w;W+=w;}o=vec4(c/W,1);}`],
  post: [`out vec2 u;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;u=p;gl_Position=vec4(p*2.-1.,0,1);}`,
    `in vec2 u;out vec4 o;uniform sampler2D uTex,uB1,uB2;uniform float uRew,uExpo,uDark;
     vec3 agx(vec3 c){c=mat3(.842479,.0784336,.0792237,.0423283,.878469,.0791661,.0423756,.0784336,.879142)*max(c,1e-6);c=clamp((log2(c)+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;
       c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;return c;}
     void main(){vec2 p=u; float T=floor(uTime*30.);
       if(uRew>0.){float y=floor(u.y*240.);p.x+=(hash(vec2(y,T))-.5)*.014*uRew;for(int i=0;i<3;i++){float c=fract(hash(vec2(float(i),3.))+uTime*(.7+float(i)*.45));p.x+=.07*uRew*exp(-pow((u.y-c)*13.,2.))*(hash(vec2(T,float(i)))-.3);}}
       vec2 e=p-.5;float r2=dot(e,e);vec2 ca=e*r2*.010+vec2(.004,0.)*uRew;
       vec3 c=vec3(texture(uTex,p+ca).r,texture(uTex,p).g,texture(uTex,p-ca).b);
       c+=texture(uB1,p).rgb*.30+texture(uB2,p).rgb*.34; c*=uExpo;
       c=agx(c); c=pow(max(c,0.),vec3(2.2)); c=pow(c,vec3(1.12))*1.42; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.16); c=mix(c*vec3(.93,.98,1.07),c*vec3(1.05,1.,.93),ss(.02,.45,l));
       c*=1.-ss(.16,.78,r2*1.55)*.72; c=pow(max(c,0.),vec3(1./2.2));
       float g=hash(u*uRes*.5+T*1.7)-.5;c+=g*.050*(1.1-l);
       if(uRew>0.){float b=0.;for(int i=0;i<3;i++){float k=fract(hash(vec2(float(i),3.))+uTime*(.7+float(i)*.45));b+=exp(-pow((u.y-k)*30.,2.));}float s=hash(vec2(floor(u.x*uRes.x/9.),floor(u.y*uRes.y/2.)+T*3.));c=mix(c,vec3(.72,.76,.82)*s,clamp(b,0.,1.)*step(.45,s)*uRew*.85);}
       o=vec4(c*(1.-uDark),1);}`]
};

// ---------- матрицы
function proj(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; }
function mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }

function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- простые твёрдые предметы: x,y,z, нормаль, цвет, метка
class Mesh {
  constructor() { this.v = []; }
  tri(a, b, c, na, nb, nc, col) { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) this.v.push(...p, ...n, ...col); }
  quad(a, b, c, d, n, col) { this.tri(a, b, c, n, n, n, col); this.tri(a, c, d, n, n, n, col); }
  box(x, y, z, w, h, d, col) {
    const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2], P = (i, j, k) => [X[i], Y[j], Z[k]];
    this.quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), [0, 0, 1], col); this.quad(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), [0, 0, -1], col);
    this.quad(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), [-1, 0, 0], col); this.quad(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), [1, 0, 0], col);
    this.quad(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), [0, 1, 0], col); this.quad(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), [0, -1, 0], col);
  }
  strip(R0, R1, N0, N1, col, close = true) { const n = R0.length; for (let i = 0; i < n - (close ? 0 : 1); i++) { const j = (i + 1) % n; this.tri(R0[i], R1[i], R1[j], N0[i], N1[i], N1[j], col); this.tri(R0[i], R1[j], R0[j], N0[i], N1[j], N0[j], col); } }
  rod(a, b, r, col) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), w = d.map(v => v / L), u = Math.abs(w[1]) < .9 ? [w[2], 0, -w[0]] : [1, 0, 0], ul = Math.hypot(...u), U = u.map(v => v / ul), V = [w[1] * U[2] - w[2] * U[1], w[2] * U[0] - w[0] * U[2], w[0] * U[1] - w[1] * U[0]];
    const A = [], B = [], N = []; for (let i = 0; i < 10; i++) { const t = i / 10 * 6.2832, n = U.map((v, k) => v * Math.cos(t) + V[k] * Math.sin(t)); N.push(n); A.push(a.map((v, k) => v + n[k] * r)); B.push(b.map((v, k) => v + n[k] * r)); } this.strip(A, B, N, N, col); }
}

function cabinMesh(asp) {
  const m = new Mesh(), rust = [.60, .215, .055, 1], dark = [.055, .045, .042, .6], tan45 = .4663; // половина высоты кадра на единицу глубины
  const hy = .245, hx = Math.min(.60, tan45 * .80 * asp * .86), cy = .085, z = -.80, r = .085;
  const ring = off => { const P = [], X = hx + off, Y = hy + off, R = r + off; for (let q = 0; q < 4; q++) for (let i = 0; i <= 10; i++) { const a = (q + i / 10) * Math.PI / 2, sx = [1, -1, -1, 1][q], sy = [1, 1, -1, -1][q]; P.push([sx * (X - R) + Math.cos(a) * R, cy + sy * (Y - R) + Math.sin(a) * R, Math.cos(a), Math.sin(a)]); } return P; };
  const prof = [[-.012, -.085, 1, -.1], [-.010, -.02, .95, .3], [.0, .012, .6, .8], [.018, .026, .15, 1], [.045, .022, -.25, .97], [.060, .006, -.1, 1], [.9, .05, 0, 1]];
  const rings = prof.map(([o]) => ring(o)); // нормаль: внутрь проёма и на водителя
  for (let k = 0; k < prof.length - 1; k++) { const f = i => rings[i].map(p => [p[0], p[1], z + prof[i][1]]), n = i => rings[i].map(p => { const v = [-p[2] * prof[i][2], -p[3] * prof[i][2], prof[i][3]], l = Math.hypot(...v); return v.map(q => q / l); }); m.strip(f(k), f(k + 1), n(k), n(k + 1), k < 2 ? dark : rust); }
  // торпедо: изогнутый профиль от стекла к водителю
  const W = Math.max(1.2, asp), pr = [[-.195, -.83], [-.200, -.76], [-.215, -.71], [-.240, -.675], [-.275, -.66], [-.36, -.65], [-.52, -.64]];
  for (let i = 0; i < pr.length - 1; i++) { const A = pr[i], B = pr[i + 1], nn = k => { const a = pr[Math.max(0, k - 1)], b = pr[Math.min(pr.length - 1, k + 1)], v = [0, b[1] - a[1], -(b[0] - a[0])], l = Math.hypot(...v); return v.map(q => q / l); }; const a = nn(i), b = nn(i + 1), P = (x, p) => [x, p[0], p[1]]; const col = i < 3 ? dark : rust; m.tri(P(-W, A), P(-W, B), P(W, B), a, b, b, col); m.tri(P(-W, A), P(W, B), P(W, A), a, b, a, col); }
  // руль
  const s = Math.min(1, asp / 1.3), cx = -.235 * s, wy = -.345, wz = -.50, R = .165 * Math.max(.75, s), tl = .42, prev = []; const pt = (a, b) => { const rr = R + .0125 * Math.cos(b), y0 = Math.sin(a) * rr, z0 = .0125 * Math.sin(b); return [[cx + Math.cos(a) * rr, wy + y0 * Math.cos(tl) - z0 * Math.sin(tl), wz - y0 * Math.sin(tl) * 1 + z0 * Math.cos(tl)], (() => { const ny = Math.sin(a) * Math.cos(b), nz = Math.sin(b); return [Math.cos(a) * Math.cos(b), ny * Math.cos(tl) - nz * Math.sin(tl), -ny * Math.sin(tl) + nz * Math.cos(tl)]; })()]; };
  for (let i = 0; i < 48; i++) for (let j = 0; j < 8; j++) { const a0 = i / 48 * 6.2832, a1 = (i + 1) / 48 * 6.2832, b0 = j / 8 * 6.2832, b1 = (j + 1) / 8 * 6.2832, A = pt(a0, b0), B = pt(a1, b0), C = pt(a1, b1), D = pt(a0, b1); m.tri(A[0], B[0], C[0], A[1], B[1], C[1], dark); m.tri(A[0], C[0], D[0], A[1], C[1], D[1], dark); }
  const hub = [cx, wy, wz - .03]; for (const a of [.15, 2.99, 4.71]) m.rod(hub, pt(a, 0)[0], .010, dark); m.rod(hub, [cx, wy - .1, wz - .22], .022, dark);
  return new Float32Array(m.v);
}
function tvMesh() {
  const m = new Mesh(), wood = [.105, .05, .026, 0], dk = [.028, .027, .028, 0], st = [.13, .095, .065, 0], sn = [.42, .44, .47, 0];
  m.box(0, .26, 0, .70, .52, .46, st); m.box(0, .535, 0, .74, .04, .50, sn);                       // ящик, сверху снег
  m.box(0, .82, 0, .66, .52, .42, wood); m.box(0, 1.095, -.02, .62, .035, .36, sn); m.box(-.07, .82, .212, .48, .42, .02, dk);
  const c = (u, v) => [u, v, 0, 2], P = (u, v) => [-.07 - .215 + .43 * u, .82 + .185 - .37 * v, .2245 + .012 * (1 - Math.pow(2 * u - 1, 2)) * (1 - Math.pow(2 * v - 1, 2))];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const V = (a, b) => m.v.push(...P(a / 6, b / 6), 0, 0, 1, ...c(a / 6, b / 6)); V(i, j); V(i, j + 1); V(i + 1, j + 1); V(i, j); V(i + 1, j + 1); V(i + 1, j); }
  m.box(.245, .95, .214, .055, .055, .03, dk); m.box(.245, .86, .214, .055, .055, .03, dk); m.box(.245, .72, .213, .07, .11, .01, dk);
  m.rod([0, 1.1, -.03], [-.30, 1.62, -.06], .006, dk); m.rod([0, 1.1, -.03], [.26, 1.66, -.02], .006, dk);
  for (let i = 0; i < m.v.length; i += 10) { m.v[i] *= -1.35; m.v[i + 1] *= 1.35; m.v[i + 2] *= 1.35; m.v[i + 3] *= -1; } // мир леворукий: x вправо, z вперёд
  return new Float32Array(m.v);
}

// картинка с повтором: на плохой связи первая попытка может оборваться
export async function image(src, k = 0) {
  const i = new Image(); i.src = src + (k ? '?' + k : ''); try { await i.decode(); return i; } catch (e) { if (k > 3) throw e; await new Promise(r => setTimeout(r, 300 * (k + 1))); return image(src, k + 1); }
}

export class Scene {
  constructor(canvas, calm = false) {
    this.calm = calm;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 недоступен');
    this.canvas = canvas; this.phone = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear'); this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    gl.getExtension('KHR_parallel_shader_compile'); this.raw = {}; for (const k in SH) this.raw[k] = this.program(SH[k][0], SH[k][1]); this.P = {};
    // то, чем управляет страница
    this.s = { z: 0, side: 0, yaw: 0, pitch: 0, cab: 0, head: 1, tape: -1, rew: 0, dark: 0, lift: 0, family: 0, familyZ: 9, familyX: 0, stand: 1, glow: 1, vel: 0, look: [0, 0] };
    this.scale = Math.min(devicePixelRatio || 1, this.phone ? 1.25 : 1.5); this.best = this.scale; this.slow = this.fast = this.ups = 0; this.avg = .016; this.t = calm ? 5 : 0;
    this.empty = gl.createVertexArray(); this.build();
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, COMMON + s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p); return p;
  }
  // собираются все сразу, а проверяются потом: так страница открывается быстрее
  async link() {
    const gl = this.gl, D = 0x91B1, par = gl.getExtension('KHR_parallel_shader_compile'); for (let i = 0; par && i < 400 && Object.values(this.raw).some(p => !gl.getProgramParameter(p, D)); i++) await new Promise(r => setTimeout(r, 25));
    for (const k in this.raw) { const p = this.raw[k]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ': ' + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(h => gl.getShaderInfoLog(h)).join('')); this.P[k] = this.locate(p); }
  }
  locate(p) {
    const gl = this.gl;
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u };
  }
  vao(data, attrs, stride, div = 0) {
    const gl = this.gl, a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let o = 0; attrs.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); if (div) gl.vertexAttribDivisor(i, div); o += n; }); gl.bindVertexArray(null); return { a, b, n: data.length / stride };
  }
  build() {
    const gl = this.gl, C = this.phone ? 90 : 150, R = this.phone ? 120 : 190, v = [], id = [];
    for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++) v.push(i / C * 2 - 1, j / R);
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const a = j * (C + 1) + i, b = a + C + 1; id.push(a, b, a + 1, a + 1, b, b + 1); }
    this.gnd = this.vao(new Float32Array(v), [2], 2); gl.bindVertexArray(this.gnd.a); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(id), gl.STATIC_DRAW); gl.bindVertexArray(null); this.gnd.n = id.length;
    // лес: ряд у дороги плотный, дальше случайно; возле телевизора и медведя просветы
    const r = rng(41), T = [], END = 330, step = this.phone ? .62 : .36;
    for (let z = -6; z < END; z += step) {
      const s = r() < .5 ? -1 : 1, k = r(), d = s * (4.9 + Math.pow(k, 1.55) * 40), h = mix(6.5, 14.5, Math.pow(r(), 1.3)) * (Math.abs(d) < 8 ? .82 : 1), zz = z + r() * 1.5, x = roadX(zz) + d;
      if (Math.abs(zz - 122.5) < 3.4 && d > 0 && d < 7.5) continue; if (zz > 12 && zz < 27 && d > 0 && d < 7.4) continue;
      T.push([x, ground(x, zz) - .05, zz, h, Math.floor(r() * 12) + (r() < .5 ? .2 : .7), .55 + r() * .6]);
    }
    for (const [d, z, h, c] of [[7.6, 21.5, 11, 2.2], [8.4, 15.6, 9, 5.7], [5.7, 27.5, 10, 7.2], [9.6, 24, 12, 0.7], [6.0, 129, 10, 4.2], [8.2, 125, 12, 1.7]]) { const x = roadX(z) + d; T.push([x, ground(x, z) - .05, z, h, c, .8]); }
    T.sort((a, b) => a[2] - b[2]); this.treesZ = T.map(t => t[2]); this.trees = this.vao(new Float32Array(T.flat()), [4, 2], 6, 1);
    this.tv = this.vao(tvMesh(), [3, 3, 4], 10); this.tvPos = [roadX(122.5) + 3.1, 0, 122.5]; this.tvPos[1] = ground(this.tvPos[0], 122.5) - .06;
  }
  texture(img, srgb, rep, mip = true) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const w = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    if (rep && this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
  }
  async load(base = 'img/') {
    const im = n => image(base + n);
    const [f, s, b, k, st, tp] = await Promise.all(['firs.webp', 'snow.webp', 'bear_family.webp', 'bear_family_ink.webp', 'bear_stand.webp', 'tapes.jpg'].map(n => im(n)));
    this.tex = { firs: this.texture(f, true), snow: this.texture(s, false, true), fam: this.texture(b, true), ink: this.texture(k, false), stand: this.texture(st, true), tapes: this.texture(tp, false) };
    await this.link(); this.asp = { fam: b.width / b.height, stand: st.width / st.height }; this.resize(true);
  }
  target(w, h, ms) {
    const gl = this.gl, f = gl.createFramebuffer(), I = this.hdr ? gl.RGBA16F : gl.RGBA8; gl.bindFramebuffer(gl.FRAMEBUFFER, f); let t = null, r = [];
    if (ms) { for (const [fmt, at] of [[I, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b); r.push(b); } }
    else { t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, I, w, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); }
    return { f, t, r, w, h };
  }
  resize(force) {
    const gl = this.gl, w = Math.max(2, Math.round(this.canvas.clientWidth * this.scale)), h = Math.max(2, Math.round(this.canvas.clientHeight * this.scale)); if (!force && w === this.w && h === this.h) return;
    this.w = this.canvas.width = w; this.h = this.canvas.height = h;
    for (const t of this.T || []) { gl.deleteFramebuffer(t.f); if (t.t) gl.deleteTexture(t.t); t.r.forEach(b => gl.deleteRenderbuffer(b)); }
    const q = (n) => [Math.max(2, w / n | 0), Math.max(2, h / n | 0)]; this.T = [this.target(w, h, Math.min(4, gl.getParameter(gl.MAX_SAMPLES))), this.target(w, h), ...[4, 4, 12, 12].map(n => this.target(...q(n)))];
    const asp = w / h; if (!this.cab || Math.abs(asp - this.cabAsp) > .01) { if (this.cab) { gl.deleteVertexArray(this.cab.a); gl.deleteBuffer(this.cab.b); } this.cab = this.vao(cabinMesh(asp), [3, 3, 4], 10); this.cabAsp = asp; }
  }
  // точка мира -> доли экрана
  project(p) { const m = this.VP, v = [0, 1, 3].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]); return v[2] <= 0 ? null : [v[0] / v[2] * .5 + .5, .5 - v[1] / v[2] * .5]; }
  standPos() { const wide = this.w / this.h > 1, z = wide ? 19.5 : 25, x = roadX(z) + (wide ? 6.1 : 3.5); return [x, ground(x, z) - .32, z]; }
  familyPos() { const z = this.s.familyZ, x = roadX(z) + this.s.familyX; return [x, ground(x, z) - .36, z]; }
  render(dt, raw = dt) {
    const gl = this.gl, s = this.s; if (!this.calm) this.t += dt; const t = this.t, asp = this.w / this.h; this.resize();
    const fov = asp > 1 ? .872 : 1.02, tan = Math.tan(fov / 2);
    const cz = s.z, ahead = 12, dx = roadX(cz + ahead) - roadX(cz), yaw = Math.atan2(dx, ahead) + s.yaw + s.look[0] + Math.sin(t * .23) * .006, pt = s.pitch - .035 + s.look[1] + Math.sin(t * .31) * .004;
    const shake = Math.min(1, Math.abs(s.vel) * .06), eye = [roadX(cz) + s.side + Math.sin(t * .4) * .03, 1.42 + Math.sin(t * .9) * .012 + Math.sin(t * 17) * .006 * shake, cz];
    const F = [Math.sin(yaw) * Math.cos(pt), Math.sin(pt), Math.cos(yaw) * Math.cos(pt)], Rl = Math.hypot(F[0], F[2]), R = [F[2] / Rl, 0, -F[0] / Rl], U = [F[1] * R[2] - F[2] * R[1], F[2] * R[0] - F[0] * R[2], F[0] * R[1] - F[1] * R[0]];
    const V = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -(R[0] * eye[0] + R[1] * eye[1] + R[2] * eye[2]), -(U[0] * eye[0] + U[1] * eye[1] + U[2] * eye[2]), F[0] * eye[0] + F[1] * eye[1] + F[2] * eye[2], 1]);
    const VP = this.VP = mul(proj(fov, asp, .05, 260), V); this.eye = eye;
    const tvOn = (.93 + .07 * Math.sin(t * 5) * Math.sin(t * 1.3)) * ss(60, 90, cz) , tvL = [this.tvPos[0] - .2, this.tvPos[1] + 1.15, this.tvPos[2] - .55];
    const use = k => { const P = this.P[k], u = P.u; gl.useProgram(P.p); u.uVP && gl.uniformMatrix4fv(u.uVP, false, VP); u.uEye && gl.uniform3fv(u.uEye, eye); u.uRight && gl.uniform3fv(u.uRight, R); u.uUp && gl.uniform3fv(u.uUp, U); u.uFwd && gl.uniform3fv(u.uFwd, F); u.uMoon && gl.uniform3f(u.uMoon, -.42, .52, .744); u.uTv && gl.uniform3fv(u.uTv, tvL); u.uRes && gl.uniform2f(u.uRes, this.w, this.h); u.uTime && gl.uniform1f(u.uTime, t); u.uHead && gl.uniform1f(u.uHead, s.head); u.uTvOn && gl.uniform1f(u.uTvOn, tvOn); u.uSwing && gl.uniform1f(u.uSwing, 0); return u; };
    const bind = (u, i, tex) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u, i); };
    const T = this.T; gl.bindFramebuffer(gl.FRAMEBUFFER, T[0].f); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    let u;
    if (s.cab > .001) { u = use('solid'); gl.bindVertexArray(this.cab.a); gl.uniform1f(u.uCam, 1); gl.uniform3f(u.uOff, 0, 0, (1 - s.cab) * .82); gl.uniformMatrix3fv(u.uRot, false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); gl.uniform1f(u.uTape, -1); bind(u.uTex, 0, this.tex.tapes); gl.drawArrays(gl.TRIANGLES, 0, this.cab.n); }
    u = use('tree'); bind(u.uTex, 0, this.tex.firs); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(this.trees.a);
    { let a = 0, b = this.treesZ.length; while (a < b && this.treesZ[a] < cz - 3) a++; let e = a; while (e < b && this.treesZ[e] < cz + 150) e++; gl.bindBuffer(gl.ARRAY_BUFFER, this.trees.b); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, a * 24); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, a * 24 + 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, e - a); }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (cz > 40) { u = use('solid'); const q = -2.72, c = Math.cos(q), n = Math.sin(q); gl.bindVertexArray(this.tv.a); gl.uniform1f(u.uCam, 0); gl.uniform3fv(u.uOff, this.tvPos); gl.uniformMatrix3fv(u.uRot, false, [c, 0, -n, 0, 1, 0, n, 0, c]); gl.uniform1f(u.uTape, s.tape); bind(u.uTex, 0, this.tex.tapes); gl.drawArrays(gl.TRIANGLES, 0, this.tv.n); }
    u = use('ground'); bind(u.uSnow, 0, this.tex.snow); gl.bindVertexArray(this.gnd.a); gl.drawElements(gl.TRIANGLES, this.gnd.n, gl.UNSIGNED_INT, 0);
    u = use('sky'); gl.uniform2f(u.uTan, tan * asp, tan); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3);
    gl.enable(gl.BLEND); gl.depthMask(false);
    const bear = (tex, ink, pos, h, a, show, eyes, feet, lift, glow) => { if (show < .01) return; u = use('bear'); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); bind(u.uTex, 0, tex); bind(u.uInk, 1, ink || tex); gl.uniform1f(u.uHasInk, ink ? 1 : 0); gl.uniform3fv(u.uPos, pos); gl.uniform2f(u.uSize, h * a, h); gl.uniform1f(u.uAsp, a); gl.uniform1f(u.uShow, show); gl.uniform4fv(u.uEyes, eyes); gl.uniform1f(u.uFeet, feet); gl.uniform1f(u.uLift, lift); gl.uniform1f(u.uGlow, glow); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (cz < 30) bear(this.tex.stand, null, this.standPos(), 2.75, this.asp.stand, s.stand, [.375, .086, .551, .090], .06, .55 + s.lift * 5, s.glow);
    bear(this.tex.fam, this.tex.ink, this.familyPos(), 2.95, this.asp.fam, s.family, [.477, .130, .598, .1447], .20, 1, .55);
    u = use('flake'); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform3f(u.uVel, F[0] * s.vel, 0, F[2] * s.vel); gl.uniform1f(u.uBig, 0); gl.bindVertexArray(this.empty);
    if (s.cab < .5) { gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.phone || this.scale < .8 ? 1600 : 3800); gl.disable(gl.DEPTH_TEST); gl.uniform1f(u.uBig, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 26); }
    else gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.phone || this.scale < .8 ? 1600 : 3800);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T[0].f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T[1].f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    const pass = (from, to, x, y, cut) => { u = use('blur'); gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); bind(u.uTex, 0, from.t); gl.uniform2f(u.uDir, x / to.w, y / to.h); gl.uniform1f(u.uCut, cut); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3); };
    pass(T[1], T[2], .6, 0, .42); pass(T[2], T[3], 0, 1, 0); pass(T[3], T[4], .8, 0, 0); pass(T[4], T[5], 0, 1.3, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); u = use('post'); bind(u.uTex, 0, T[1].t); bind(u.uB1, 1, T[3].t); bind(u.uB2, 2, T[5].t); gl.uniform1f(u.uRew, s.rew); gl.uniform1f(u.uExpo, 2.0); gl.uniform1f(u.uDark, s.dark); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3); gl.bindVertexArray(null);
    // если компьютер не успевает, снижаем чёткость, а не плавность
    this.avg += (Math.min(raw, .3) - this.avg) * .1; if (raw > .024) { this.slow += Math.min(raw, .3); this.fast = 0; } else { this.slow = Math.max(0, this.slow - raw * .5); this.fast += raw; }
    if (this.slow > .9 && !this.locked) {
      this.slow = 0; if (this.was && this.avg < .045 && this.avg > this.was[1] * .85) { this.scale = this.was[0]; this.locked = true; } // телефон сам держит 30 кадров, чёткость тут ни при чём
      else if (this.scale > .5) { this.was = [this.scale, this.avg]; this.scale = Math.max(.5, this.scale * .75); }
    }
    if (this.fast > 6 && this.scale < this.best && this.ups < 3) { this.scale = Math.min(this.best, this.scale / .75); this.fast = 0; this.ups++; this.was = null; }
  }
}
export { clamp, mix, ss, roadX };
