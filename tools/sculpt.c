/* Sculpts and lights the Built Different player as a signed-distance model.
   gcc -O3 -march=native -ffast-math -fopenmp sculpt.c -o sculpt -lm ; ./sculpt W out_prefix
   Writes two raw RGB images: <p>_id (part, material, detail) and <p>_li (light, shine, warm). */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
#define v3(a,b,c) ((V){a,b,c})
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v3(a.x*s,a.y*s,a.z*s);}static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(V a){return sqrtf(dot(a,a));}static inline V nrm(V a){return mul(a,1/len(a));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}static inline float mn(float a,float b){return a<b?a:b;}static inline float mx(float a,float b){return a>b?a:b;}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float smin(float a,float b,float k){float h=mx(k-fabsf(a-b),0)/k;return mn(a,b)-h*h*k*.25f;}
static inline float smax(float a,float b,float k){return -smin(-a,-b,k);}
static inline V ry(V p,float a){float c=cosf(a),s=sinf(a);return v3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
static inline V rz(V p,float a){float c=cosf(a),s=sinf(a);return v3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
static inline V rx(V p,float a){float c=cosf(a),s=sinf(a);return v3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
static inline float ell(V p,V c,V r){p=sub(p,c);V a=v3(p.x/r.x,p.y/r.y,p.z/r.z),b=v3(a.x/r.x,a.y/r.y,a.z/r.z);float k=len(a),q=len(b);return q<1e-5f?-mn(r.x,mn(r.y,r.z)):k*(k-1)/q;}
static inline float cap(V p,V a,V b,float r1,float r2){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-(r1+(r2-r1)*h);}
static inline float segh(V p,V a,V b){V pa=sub(p,a),ba=sub(b,a);return dot(pa,ba)/dot(ba,ba);}
static inline float sph(V p,V c,float r){return len(sub(p,c))-r;}
static inline float rbox(V p,V b,float r){V q=v3(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);V m=v3(mx(q.x,0),mx(q.y,0),mx(q.z,0));return len(m)+mn(mx(q.x,mx(q.y,q.z)),0)-r;}

enum{SK=1,PR,SE,WH,BK,HA,EW,EI,LI,BR,GO,BA,BS,SH,SO,LA,BE};
static int oHair=2,oBeard=1,oExpr=0,oBand=1,oEar=1,oGlass=0,oChain=0,oBlack=0,oTat=1,oRows=0;
enum{PL=1,SHT,RE,DE,FI,HT,EN};
typedef struct{V a,b;float r;V m;}Spike;static Spike S[200];static int nS;
static float hash(int n){n=(n<<13)^n;return 1-((n*(n*n*15731+789221)+1376312589)&0x7fffffff)/1073741824.f;}
static const V HC={0,8.0f,.12f};
#define HS 1.10f
static V tohead(V p){p=sub(p,v3(0,6.27f,0));p=ry(p,.20f);p=rz(p,.035f);p=rx(p,.03f);return add(mul(p,1/HS),v3(0,6.5f,0));}
static void addS(V a,V m,V b,float r){S[nS].a=a;S[nS].m=m;S[nS].b=b;S[nS].r=r;nS++;}
static V scalp(V d,float r){return v3(d.x*1.2f*r,8.16f+d.y*1.24f*r,.02f+d.z*1.22f*r);}
static void mkhair(){
  int k=0;nS=0;
  if(oHair==2)for(int ring=0;ring<5;ring++){float ph=.06f+ring*.185f;int n=ring==0?3:(int)(3+ring*4.0f);
    for(int i=0;i<n;i++){float th=6.2832f*(i+.5f*(ring&1)+.22f*hash(k*7+1))/n;V d=v3(sinf(ph)*sinf(th),cosf(ph),sinf(ph)*cosf(th)*.98f);V a=v3(d.x*1.20f,8.16f+d.y*1.22f,.02f+d.z*1.20f);
      V g=nrm(v3(d.x*1.15f+.20f+.24f*hash(k*7+2),.98f,d.z*.75f+.16f+.22f*hash(k*7+3)));float L=(1.32f-.10f*ring)*(1+.2f*hash(k*7+4));V b=add(a,mul(g,L));b.x+=.1f*hash(k*7+5);
      addS(a,add(add(mul(a,.55f),mul(b,.45f)),v3(d.x*.13f-.05f,.0f,d.z*.16f)),b,.25f+.03f*hash(k*7+6));k++;}}
  if(oHair==5||oHair==6)for(int ring=0;ring<6;ring++){float ph=.10f+ring*(oHair==6?.25f:.21f);int n=ring==0?4:(int)(4+ring*4.2f); /* twists, long locs */
    for(int i=0;i<n;i++){float th=6.2832f*(i+.5f*(ring&1)+.2f*hash(k*7+1))/n;V d=v3(sinf(ph)*sinf(th),cosf(ph),sinf(ph)*cosf(th));int front=d.z>.45f&&fabsf(d.x)<.62f;
      if(oHair==6&&d.z>.15f&&ring>=3){k++;continue;}
      V a=scalp(d,1.0f),o=nrm(v3(d.x+.25f*hash(k*7+2),.0f,d.z*.9f+.2f*hash(k*7+3)));V m,b;
      if(oHair==5){m=add(a,add(mul(o,.40f),v3(0,.42f-.05f*ring,0)));b=add(m,add(mul(o,.34f+.08f*hash(k*7+4)),v3(0,.02f-.10f*ring+.1f*hash(k*7+5),0)));}
      else{ if(d.z>.1f){o.x=d.x>=0?mx(o.x,.75f):mn(o.x,-.75f);o.z*=.35f;o=nrm(o);}m=add(a,add(mul(o,.52f),v3(0,.10f-.12f*ring,0)));float ax=m.x*1.02f;b=v3(ax+.10f*hash(k*7+6),6.55f+.35f*hash(k*7+4)+.12f*(5-ring),m.z-.10f+.1f*hash(k*7+5));}
      addS(a,m,b,oHair==5?.125f:.115f);k++;}}
  if(oHair==7)for(int i=0;i<13;i++){float t=-.95f+i*.16f;V d=v3(0,cosf(t),sinf(t));V a=scalp(d,1.0f);float L=1.25f*(1-.35f*fabsf(t+.15f));for(int q=-1;q<2;q+=1){V a2=add(a,v3(.13f*q,0,0));V b=add(a2,mul(nrm(v3(.04f*q+.05f*hash(k),d.y+.35f,d.z*.8f)),L*(q?.86f:1)));addS(a2,add(mul(add(a2,b),.5f),v3(.06f*q,0,.05f)),b,.19f);k++;}}
  if(oHair==9)for(int ring=0;ring<6;ring++){float ph=.1f+ring*.19f;int n=ring==0?4:(int)(3+ring*4.6f);for(int i=0;i<n;i++){float th=6.2832f*(i+.5f*(ring&1)+.3f*hash(k*7+1))/n;V d=v3(sinf(ph)*sinf(th),cosf(ph),sinf(ph)*cosf(th));V a=scalp(d,1.10f+.10f*hash(k*7+2)+.14f*cosf(ph));addS(a,a,a,.235f+.05f*hash(k*7+3));k++;}}
}
static float spike(V p,const Spike*s){float e=oHair==2||oHair==7?.022f:s->r*.8f,d1=cap(p,s->a,s->m,s->r,s->r*1.02f),d2=cap(p,s->m,s->b,s->r*1.02f,e);return smin(d1,d2,.09f);}
static float skull0(V p){return ell(p,v3(0,8.2f,0),v3(1.3f,1.30f,1.32f));}
static float hline(V p){return p.y-(7.25f+1.0f*ss(-1.0f,-.15f,p.z)+.82f*ss(.35f,1.02f,p.z)-.10f*ss(.5f,.95f,fabsf(p.x))*ss(.3f,.8f,p.z));} /* >0 inside the hairline */
static float bump(V p,float f){V q=p;q.x+=.23f*sinf(p.y*5.1f+p.z*3.7f)+.6f/f*sinf(p.z*f*.61f+p.y*f*.37f);q.y+=.21f*sinf(p.z*4.3f+p.x*5.9f)+.6f/f*sinf(p.x*f*.53f+2);q.z+=.19f*sinf(p.x*4.7f-p.y*3.1f);
  float a=.80f*q.x+.36f*q.y+.48f*q.z,b=-.48f*q.x+.86f*q.y+.16f*q.z,c=-.36f*q.x-.35f*q.y+.86f*q.z;return sinf(a*f)*sinf(b*f*1.07f+1.3f)*sinf(c*f*.93f+.7f);}
static float shell(V p,float t){float h=hline(p);return smax(skull0(p)-t,-h,.05f);}
static float hair(V p){
  if(oHair==0)return 1e9;
  float bd=sph(p,v3(.05f,oHair==6?8.0f:9.4f,.1f),oHair==6?2.6f:2.35f);if(bd>.35f)return bd;
  float hl=hline(p);
  if(oHair==1)return shell(p,.045f+.008f*bump(p,60));
  if(oHair==3){float d=ell(p,v3(0,9.22f,-.10f),v3(1.92f,1.62f,1.72f));d=smax(d,-(hl+.02f),.22f);d+=.035f*bump(p,14)+.022f*bump(p,29);return d*.8f;}
  if(oHair==4){V q=sub(p,v3(0,9.62f,-.05f));q=rz(q,-.05f);float w=1.02f+.16f*q.y;V r=v3(q.x/w,q.y,q.z/w);float d=rbox(r,v3(1.12f,.86f,1.08f),.34f);d=smin(d,shell(p,.05f),.12f);d+=.018f*bump(p,26)+.012f*bump(p,44);return d*.8f;}
  if(oHair==8){float a=atan2f(p.x,p.y-7.6f);float r=sinf(a*17);float br=.5f+.5f*sinf(p.z*26+(r>0?0:3.14f));float d=shell(p,.02f+.085f*sqrtf(fabsf(r))*(.75f+.25f*br));return d*.7f;}
  if(oHair==10){float fl=.03f*fabsf(sinf(atan2f(p.x,-(p.z-1.6f))*22));float d=shell(p,.06f+fl);V c=v3(0,9.98f,-.42f);float b=ell(p,c,v3(.52f,.46f,.50f))+.03f*sinf(atan2f(p.x-c.x,p.y-c.y)*9+p.z*9);b=smin(b,cap(p,v3(0,9.35f,-.32f),c,.2f,.24f),.06f);return mn(d,b)*.75f;}
  if(oHair==11){ /* swept back, big front */
    float d=ell(p,v3(.10f,9.26f,.18f),v3(1.26f,.70f,1.22f));d=smin(d,ell(p,v3(.22f,9.55f,.72f),v3(.98f,.50f,.58f)),.35f);d=smax(d,-(hl+.02f),.12f);float g=atan2f(p.x-.1f,p.y-7.2f);d+=.034f*sinf(g*30+p.z*2.4f);d=smin(d,shell(p,.05f),.1f);return d*.75f;}
  float d=1e9;for(int i=0;i<nS;i++){float R=oHair==9?.45f:len(sub(S[i].b,S[i].a))*.62f+.35f;float q=sph(p,mul(add(S[i].a,S[i].b),.5f),R);if(q<d){float w=spike(p,&S[i]);if(oHair==5||oHair==6){float t=dot(sub(p,S[i].a),nrm(sub(S[i].b,S[i].a)));w+=.018f*sinf(t*24+atan2f(p.x-S[i].m.x,p.z-S[i].m.z));w*=.85f;}d=oHair==9?smin(d,w,.05f):mn(d,w);}}
  if(oHair==5||oHair==6||oHair==9||oHair==2||oHair==7)d=mn(d,oHair==7||oHair==2?1e9f:shell(p,.05f));
  if(oHair==9)d+=.02f*bump(p,20);
  return d;}

static float bandm(V p){return !oBand?0:ss(.045f,.0f,fabsf(p.y-(8.86f+.05f*p.z))-.17f);}
/* ---- head ---- */
static float skull(V p){
  float d=ell(p,v3(0,8.2f,0),v3(1.3f,1.30f,1.32f));
  d=smin(d,ell(p,v3(0,7.55f,.3f),v3(1.08f,.86f,.98f)),.5f);            /* cheeks */
  d=smin(d,ell(p,v3(0,7.02f,.62f),v3(.58f,.40f,.56f)),.5f);           /* chin */
  d=smin(d,ell(p,v3(0,6.86f,.92f),v3(.27f,.2f,.23f)),.24f);
  return d;}
static float eyeopen(V q,float sx){ /* q: direction on the eye, <0 inside the opening */
  float x=q.x*sx,y=q.y;static const float U[5]={.27f,.20f,.44f,.06f,.24f},SL[5]={.10f,.30f,-.05f,-.06f,.30f},LO[5]={-.44f,-.36f,-.40f,-.44f,-.34f};float up=U[oExpr]-.42f*x*x+SL[oExpr]*x,lo=LO[oExpr]+.62f*x*x;return mx(y-up,lo-y);}
static const float BIa[5]={8.32f,8.17f,8.46f,8.36f,8.20f},BOa[5]={8.47f,8.52f,8.50f,8.40f,8.50f};
static float headd(V p,int*mat,float*det){
  const float BI=BIa[oExpr],BO=BOa[oExpr];
  float d=skull(p);V a=v3(fabsf(p.x),p.y,p.z);
  float br=cap(a,v3(.18f,8.27f,1.22f),v3(.82f,8.44f,.95f),.13f,.10f);d=smin(d,br,.24f);
  d=smax(d,-ell(a,v3(.53f,7.97f,1.42f),v3(.36f,.27f,.32f)),.22f);
  d=smin(d,ell(a,v3(.72f,7.52f,.88f),v3(.34f,.25f,.26f)),.3f);
  /* nose */
  float n=cap(p,v3(0,8.1f,1.2f),v3(0,7.66f,1.45f),.09f,.15f);n=smin(n,sph(p,v3(0,7.58f,1.5f),.17f),.12f);n=smin(n,ell(a,v3(.17f,7.54f,1.36f),v3(.13f,.105f,.14f)),.08f);
  n=smax(n,-ell(a,v3(.085f,7.445f,1.47f),v3(.05f,.045f,.07f)),.04f);d=smin(d,n,.13f);
  /* mouth: closed shapes, or an open one with teeth */
  static const float TI[5]={.09f,.0f,.02f,.13f,.0f},CU[5]={.05f,-.42f,.30f,.10f,-.12f};
  V m=p;m.y-=TI[oExpr]*p.x+CU[oExpr]*p.x*p.x;float lp,tee=1;
  if(oExpr==2||oExpr==4){float x2=p.x*p.x;float hi=oExpr==2?7.215f:7.20f,lo=oExpr==2?6.93f+1.05f*x2:7.045f;tee=mx(mx(m.y-hi,lo-m.y),fabsf(p.x)-(oExpr==2?.46f:.36f));if(p.z<.9f)tee=1;d+=.045f*ss(.0f,-.03f,tee)-.028f*ss(.07f,.03f,fabsf(tee-.035f));lp=(tee>0&&tee<.066f)?0:1;}
  else{float ul=ell(m,v3(0,7.18f,1.17f),v3(.36f,.062f,.14f)),ll=ell(m,v3(0,7.065f,1.15f),v3(.29f,.078f,.15f));lp=smin(ul,ll,.025f);d=smin(d,lp,.07f);d=smax(d,-cap(m,v3(-.38f,7.125f,1.33f),v3(.38f,7.125f,1.33f),.017f,.017f),.05f);}
  /* beard */
  float mou=sqrtf(p.x*p.x*.62f+(p.y-7.12f)*(p.y-7.12f));
  float jaw=mn(7.62f-.42f*ss(.95f,.35f,a.x)-p.y+.55f*ss(.95f,1.22f,a.x),p.z+.12f);           /* >0 on the beard area */
  float bz=mn(jaw,mx(mou-.27f,6.95f-p.y));bz=mn(bz,p.y-6.35f);if(p.y>7.2f&&a.x<.42f)bz=mn(bz,p.y<7.42f?.05f:-.05f);
  float bmask=ss(-.015f,.03f,bz),be=0;
  if(oBeard==2){d-=bmask*(.10f+.10f*ss(7.1f,6.6f,p.y)+.022f*bump(p,24)+.012f*bump(p,47));be=bmask;}
  if(oBeard==4||oBeard==6||oBeard==2){float w=oBeard==4?.66f:.50f,x=a.x/w; /* always lip-wide or wider */
    float cy=7.335f-.17f*x*x+(oBeard==4?.20f*ss(.62f,1.0f,x):0),th=.078f*(1-.55f*x*x);float q=th-fabsf(p.y-cy);if(a.x>w||p.z<.6f)q=-1;float k=ss(-.012f,.02f,q);d-=k*(.055f+.010f*bump(p,40));if(k>.5f)be=1;}
  if(oBeard==6){float gt=ell(p,v3(0,6.62f,.98f),v3(.30f,.42f,.24f))+.02f*bump(p,26);gt=smin(gt,ell(p,v3(0,6.92f,1.12f),v3(.10f,.12f,.10f)),.05f);if(gt<d)be=1;d=smin(d,gt,.05f);}
  /* ears */
  V e=sub(a,v3(1.32f,7.93f,-.08f));e=ry(e,-.45f);float er=ell(e,v3(0,0,0),v3(.13f,.37f,.27f));er=smax(er,-ell(e,v3(.09f,.03f,.03f),v3(.09f,.23f,.15f)),.09f);d=smin(d,er,.09f);
  float bm=bandm(p);d-=.075f*bm;
  float neck=cap(p,v3(0,5.6f,-.12f),v3(0,7.0f,-.02f),.50f,.44f);neck=smin(neck,cap(a,v3(.62f,7.05f,-.1f),v3(.12f,5.85f,.32f),.09f,.08f),.18f);
  float hd=smin(d,neck,.16f);
  /* eyes */
  V ec=v3(.53f,7.93f,.90f);V q=sub(a,ec);float eb=len(q)-.385f;V u=mul(q,1/mx(len(q),1e-4f));float op=eyeopen(u,1);
  float lid=len(q)-(.385f+.045f*ss(-.02f,.06f,op));if(u.z<.05f)lid=eb;
  float ey=lid;
  float ering=1e9;if(oEar==2)ering=sph(a,v3(1.44f,7.60f,.0f),.075f);if(oEar==1){V t=sub(a,v3(1.44f,7.40f,-.02f));t=ry(t,-.5f);float rr=sqrtf(t.x*0+t.y*t.y+t.z*t.z)-.17f;ering=sqrtf(rr*rr+t.x*t.x)-.033f;}
  float h=hair(p);
  float gl=1e9,lens=1e9;
  if(oGlass){float zz=1.50f-.30f*a.x*a.x;V g=v3(a.x-.55f,p.y-7.95f,p.z-zz);float rw=oGlass==3?.36f:.44f,rh=oGlass==1?.31f:oGlass==3?.36f:.27f,rr=oGlass==3?.35f:oGlass==1?.2f:.14f;
    float qx=fabsf(g.x)-rw+rr,qy=fabsf(g.y)-rh+rr;float rd=sqrtf(mx(qx,0)*mx(qx,0)+mx(qy,0)*mx(qy,0))+mn(mx(qx,qy),0)-rr;float fw=oGlass==1?.062f:oGlass==3?.03f:.04f;
    gl=mx(fabsf(rd)-fw,fabsf(g.z)-(oGlass==1?.10f:.045f))-.02f;gl=mn(gl,cap(a,v3(.0f,8.02f,1.52f),v3(.16f,8.0f,1.50f),oGlass==1?.06f:.035f,oGlass==1?.06f:.035f));
    gl=mn(gl,cap(a,v3(.96f,8.02f,1.20f),v3(1.40f,8.04f,.05f),oGlass==1?.075f:.035f,oGlass==1?.075f:.035f));if(oGlass==2)lens=mx(rd,fabsf(g.z)-.02f);gl*=.8f;lens*=.8f;}
  float r=smin(hd,ey,.035f);float out=mn(mn(mn(r,h),ering),mn(gl,lens));
  if(mat){*det=1;
    if(gl<=out+1e-4f)*mat=BK;else if(lens<=out+1e-4f)*mat=BK;
    else if(ering<=out+1e-4f)*mat=oEar==2?WH:GO;
    else if(h<=out+1e-4f){*mat=HA;*det=(oHair==2||oHair==7)?.72f+.4f*ss(8.9f,10.4f,p.y):oHair==1?.8f:oHair==8?(.45f+.6f*ss(.1f,.6f,fabsf(sinf(atan2f(p.x,p.y-7.6f)*17)))):oHair==3||oHair==4||oHair==9?.85f+.35f*bump(p,29)*(oHair==9?0:1):.92f;}
    else if(bm>.45f){float yy=p.y-(8.86f+.05f*p.z);*mat=fabsf(yy)<.045f?SE:PR;}
    else if(ey<hd+.012f&&u.z>.05f&&op<.05f){V g=sub(u,nrm(v3(p.x>0?-.10f:.16f,.03f,1)));float w=sqrtf(g.x*g.x+g.y*g.y);
      if(op>-.012f)*mat=LA;else if(w<.20f)*mat=EI,*det=.1f;else if(w<.44f)*mat=EI,*det=w>.395f?.35f:.62f+.7f*ss(.1f,-.3f,g.y);else *mat=EW;
      V hl=sub(u,nrm(v3(p.x>0?-.26f:0.f,.12f,1)));if(sqrtf(hl.x*hl.x+hl.y*hl.y)<.085f&&op<-.02f)*mat=WH;}
    else{*mat=SK;
      if((oExpr==2||oExpr==4)?lp<.5f:(lp<.028f&&p.z>1.1f&&fabsf(p.x)<.4f))*mat=LI,*det=m.y>7.12f?.85f:1.05f;
      if(tee<=0){*mat=WH;if(fabsf(sinf(p.x*21))<.10f||(oExpr==4&&fabsf(m.y-7.122f)<.007f))*mat=LI,*det=.45f;if(oExpr==2&&m.y<6.99f+.9f*p.x*p.x)*mat=LI,*det=.35f;}
      float bw=segh(a,v3(.20f,BI,1.3f),v3(.92f,BO,1.0f));V bp=add(v3(.20f,BI,1.3f),mul(v3(.72f,BO-BI,-.3f),cl(bw,0,1)));float bt=fabsf(a.y-bp.y-.055f*sinf(cl(bw,0,1)*3.14f));
      if(bw>-.02f&&bw<1.04f&&p.z>.6f&&bt<.075f*(1.05f-.6f*mx(bw,0))&&!(p.x<0&&fabsf(bw-.74f)<.045f))*mat=BR;
      float gt=sqrtf(p.x*p.x*1.9f+(p.y-6.74f)*(p.y-6.74f))-.17f-.02f*sinf(p.x*0);if(oBeard==1&&gt<0&&p.z>.7f&&p.y<6.99f)*mat=BE;
      if(oBeard==1&&fabsf(p.x)<.05f&&p.y<6.97f&&p.y>6.80f&&p.z>1)*mat=BE;
      if(be>.5f&&*mat!=LI&&*mat!=WH)*mat=BE,*det=1;
      if(oBeard==3&&*mat==SK&&bz>-.05f)*det=1-ss(-.05f,.08f,bz)*(.42f+.12f*bump(p,55));
      if(oBeard==5&&*mat==SK){float ln=fabsf(bz-.0f);float jl=fabsf(sqrtf(p.x*p.x*.60f+(p.y-7.75f)*(p.y-7.75f))-1.06f);if(jl<.075f&&p.y<7.66f&&p.z>-.05f&&hd<.03f&&p.y>6.4f)*mat=BE;(void)ln;}
      if(oBlack&&*mat==SK&&fabsf(p.y-7.60f+.10f*(a.x-.6f))<.055f&&a.x>.38f&&a.x<.80f&&p.z>.7f)*mat=BK;
      /* the fade above the ears */
      float fd=ss(8.0f,8.85f,p.y+.1f*p.z*-1)*ss(.75f,.45f,p.z-.12f*(p.y-8.2f));if(p.y>7.9f&&hd<.02f){float ln=0;if(fabsf(p.y-8.42f-.28f*(p.z-.1f))<.026f&&fabsf(p.x)>.9f&&p.z<.45f&&p.z>-.6f)ln=1;if(oHair&&oHair!=6&&oHair!=3&&*mat==SK)*det*=1-.62f*fd*(1-ln*(oHair==2||oHair==7||oHair==4));}
      if(p.y<6.9f&&neck<d+.02f){}
    }}
  return out;}

/* ---- arms ---- */
static float tattoo(V p,float k){if(!oTat)return 0;
  if(oTat==2){float a=sinf(p.y*5.2f+1.6f*sinf(p.x*4+p.z*4+k)),b=sinf(p.y*5.2f+1.6f*sinf(p.x*4+p.z*4+k)+1.1f+sinf(p.z*7+p.x*5));return cl(ss(.15f,.35f,a)*ss(.75f,.45f,b)*1.0f,0,1);}
  if(oTat==3){float y=p.y*4.2f,f=y-floorf(y),n=floorf(y),an=atan2f(p.z,p.x+(p.x>0?-1.9f:1.9f)),z=fabsf(fmodf(an*1.9099f*2+20,1)-.5f);int q=((int)n)%3;float l=q==0?ss(.12f,.06f,fabsf(f-.2f-z*1.2f)):q==1?ss(.36f,.30f,fabsf(f-.5f)+z*.0f)*(fabsf(f-.5f)>.12f):ss(.10f,.05f,fabsf(f-.5f)-.02f)+ss(.13f,.08f,sqrtf((f-.5f)*(f-.5f)+(z-.25f)*(z-.25f)*2));return cl(l,0,1)*.9f;}
  V q=p;for(int i=0;i<3;i++){q=v3(q.x+.42f*sinf(q.y*2.7f+k+i),q.y+.42f*sinf(q.z*2.9f+k*1.7f+i*2),q.z+.42f*sinf(q.x*2.5f-k+i*1.3f));}
  float a=sinf(q.y*5.2f+q.x*4.1f),b=sinf(q.x*7.5f-q.z*6.3f);float l=ss(.42f,.26f,fabsf(a))*.85f+ss(.55f,.8f,b)*.55f+ss(.16f,.08f,fabsf(sinf(q.z*8.3f+q.y*3)))*.5f;return cl(l,0,1);}
static float finger(V p,V a,V b,V c,float r){return smin(cap(p,a,b,r*1.08f,r),cap(p,b,c,r,r*.86f),.03f);}
static const V LS={-1.42f,5.40f,-.05f},LE={-2.02f,4.18f,-.18f},LW={-2.17f,3.08f,.28f};
static const V RS={1.42f,5.40f,-.05f},R_E={2.28f,4.32f,-.32f},RW={2.56f,3.42f,.42f},BC={2.02f,2.62f,.78f};
#define BRAD .80f
static float armg(V p,V s,V e,V w,float sd){
  V ud=nrm(sub(e,s));
  float d=smin(sph(p,add(s,v3(sd*.03f,.0f,0)),.55f),cap(p,s,e,.42f,.32f),.22f);
  V mid=add(mul(s,.45f),mul(e,.55f));d=smin(d,ell(p,add(mid,v3(sd*-.02f,.05f,.17f)),v3(.33f,.46f,.30f)),.16f);           /* biceps */
  d=smin(d,ell(p,add(mid,v3(sd*.13f,.10f,-.16f)),v3(.27f,.46f,.27f)),.16f);                                           /* triceps */
  d=smax(d,-cap(p,add(s,v3(sd*.33f,-.44f,.32f)),add(s,v3(sd*-.18f,-.62f,.44f)),.03f,.03f),.16f);
  V fb=add(mul(e,.70f),mul(w,.30f));d=smin(d,cap(p,e,w,.29f,.20f),.14f);d=smin(d,ell(p,add(fb,v3(sd*.09f,.03f,.04f)),v3(.32f,.46f,.32f)),.18f);(void)ud;return d;}
static float larm(V p,int*mat,float*det){
  float bd=cap(p,v3(-1.6f,5.4f,0),v3(-2.2f,2.4f,.35f),.95f,.85f);if(bd>.4f&&!mat)return bd;
  float d=armg(p,LS,LE,LW,-1);float t=segh(p,LE,LW),tu=segh(p,LS,LE);
  float wb=ss(.04f,0,fabsf(t-.86f)-.10f);float bb=ss(.03f,0,fabsf(tu-.93f)-.055f);d-=.055f*wb;
  /* loose fist */
  V h=v3(-2.23f,2.62f,.44f);float f=ell(p,h,v3(.215f,.31f,.29f));
  for(int i=0;i<4;i++){float z=.70f-.155f*i;V a=v3(-2.33f,2.52f-.035f*(i==3),z),b=v3(-2.30f,2.17f+.035f*fabsf(i-1.3f),z+.03f),c=v3(-2.02f,2.23f+.03f*i,z);f=smin(f,finger(p,a,b,c,.098f-.006f*(i==3)),.045f);}
  f=smin(f,finger(p,v3(-2.10f,2.76f,.66f),v3(-1.98f,2.45f,.84f),v3(-2.06f,2.24f,.80f),.105f),.05f);
  float r=smin(d,f,.10f);
  if(mat){*det=1;if(wb>.45f&&d<f)*mat=fabsf(t-.86f)<.03f?SE:PR;else{*mat=SK;float k=tattoo(p,.4f)*ss(5.75f,5.5f,p.y)*ss(2.55f,2.75f,p.y);float ed=(fabsf(tu-.93f)<.05f&&t<.05f);*det=1-.74f*mx(k,ed*0);}(void)bb;}
  return r;}
static float rarm(V p,int*mat,float*det){
  float bd=cap(p,v3(1.6f,5.4f,0),v3(2.4f,2.5f,.7f),.95f,1.15f);if(bd>.4f&&!mat)return bd;
  float d=armg(p,RS,R_E,RW,1);float tu=segh(p,RS,R_E),t=segh(p,R_E,RW);float sl=ss(.60f,.64f,tu)*ss(1.02f,.96f,t);if(t>.0f&&tu>.8f)sl=ss(1.02f,.96f,t);d-=.045f*sl;
  /* hand spread over the ball */
  V n0=nrm(v3(.78f,.62f,-.05f));V hc=add(BC,mul(n0,BRAD+.13f));float f=ell(p,hc,v3(.24f,.21f,.27f));f=smin(f,cap(p,RW,hc,.2f,.19f),.12f);
  V dirs[5][3]={{{.78f,.52f,.34f},{.66f,.28f,.68f},{.52f,.02f,.84f}},{{.90f,.34f,.24f},{.86f,.02f,.50f},{.74f,-.26f,.62f}},{{.96f,.26f,.02f},{.96f,-.10f,.22f},{.86f,-.40f,.32f}},{{.95f,.26f,-.20f},{.96f,-.12f,-.08f},{.88f,-.42f,.02f}},{{.50f,.80f,.30f},{.24f,.80f,.52f},{.02f,.72f,.68f}}};
  for(int i=0;i<5;i++){V a=add(BC,mul(nrm(dirs[i][0]),BRAD+.10f)),b=add(BC,mul(nrm(dirs[i][1]),BRAD+.085f)),c=add(BC,mul(nrm(dirs[i][2]),BRAD+.05f));f=smin(f,finger(p,a,b,c,i==4?.105f:.095f),.05f);}
  float r=smin(d,f,.08f),ball=sph(p,BC,BRAD);
  V q=sub(p,BC);q=rz(rx(ry(q,.5f),.35f),.3f);V u=nrm(q);float sm=mn(fabsf(u.x),fabsf(u.y));float c1=fabsf(sqrtf((u.x-1.05f)*(u.x-1.05f)+u.z*u.z*.0f+u.y*u.y)-.72f),c2=fabsf(sqrtf((u.x+1.05f)*(u.x+1.05f)+u.y*u.y)-.72f);sm=mn(sm,mn(c1,c2));ball+=.022f*ss(.04f,.012f,sm);
  if(mat){*det=1;if(ball<r)*mat=sm<.027f?BS:BA;else if(sl>.45f&&d<f+.01f){*mat=PR;if(fabsf(tu-.68f)<.035f&&t<.2f)*mat=SE;if(t>.86f)*mat=SE;}else{*mat=SK;*det=1-.72f*tattoo(add(p,v3(0,.7f,0)),2.1f)*ss(5.75f,5.5f,p.y)*(tu<.6f);}}
  return mn(r,ball);}

/* ---- torso and jersey ---- */
static float torso(V p,int*mat,float*det){
  float d=ell(p,v3(0,5.15f,0),v3(1.30f,.92f,.78f));V a=v3(fabsf(p.x),p.y,p.z);
  d=smin(d,ell(p,v3(0,4.05f,0),v3(1.02f,.95f,.72f)),.55f);
  d=smin(d,cap(a,v3(.35f,5.78f,-.1f),v3(1.25f,5.55f,-.08f),.33f,.36f),.35f);
  d=smin(d,ell(a,v3(.55f,5.22f,.44f),v3(.56f,.42f,.36f)),.22f);        /* chest */
  /* jersey: neck scoop and arm holes */
  float neck=sqrtf(p.x*p.x*1.15f+(p.y-6.12f)*(p.y-6.12f))-(p.z>0?.80f:.62f);float hole=sqrtf((a.x-1.72f)*(a.x-1.72f)+(p.y-5.32f)*(p.y-5.32f)*.55f)-.60f;
  float in=mn(neck,hole);float j=ss(0,.035f,in);
  float fold=.022f*sinf(p.y*7+p.x*3.1f*sinf(p.y*1.3f)+1.2f*sinf(p.x*2.2f))*ss(5.0f,3.9f,p.y)+.014f*sinf(p.x*9-p.y*5)*ss(4.9f,3.8f,p.y);
  d-=j*(.075f+fold+.03f*ss(4.6f,4.2f,p.y)-.16f*ss(4.16f,3.95f,p.y));
  if(mat){*det=1;if(j<.4f)*mat=SK;else if(in<.115f)*mat=SE;else if(in<.15f)*mat=WH;else if(a.x>.86f+.12f*sinf((p.y-3.6f)*1.2f)&&p.z<.42f&&p.y<4.75f)*mat=(a.x<.93f+.12f*sinf((p.y-3.6f)*1.2f))?WH:SE;else *mat=PR;
    if(*mat==PR||*mat==SE)*det=1-.05f*(sinf(p.x*70)*sinf(p.y*70)>.3f);}
  return d;}
/* ---- shorts, legs, shoes ---- */
static float shorts(V p,int*mat,float*det){
  V a=v3(fabsf(p.x),p.y,p.z);float y=p.y;
  float fo=.035f*sinf(a.x*6.5f+y*2.4f+1.5f*sinf(y*2.1f+(p.x>0)*2))*ss(3.7f,2.4f,y)*ss(.02f,.35f,a.x)+.02f*sinf(y*8-a.x*7+p.z*4)*ss(3.9f,3.0f,y)*ss(.02f,.35f,a.x);
  V b=v3(a.x*.98f,y,p.z*.94f);
  float d=cap(b,v3(.50f,3.62f,0),v3(.80f,1.95f,.04f),.64f,.80f);d=smax(d,1.86f+.09f*sinf(a.x*5+p.z*3)-y,.07f);
  float w=ell(p,v3(0,3.66f,0),v3(1.20f,.78f,.90f));d=smin(d,w,.30f);
  float nb=smax(d+.09f,-(y-1.75f),.02f);(void)nb;d-=fo;d=smax(d,y-4.12f,.05f);d=smax(d,-(cap(b,v3(.5f,3.0f,0),v3(.82f,1.6f,.04f),.5f,.69f)),.04f);
  float wb=ss(.03f,0,fabsf(y-3.99f)-.12f);d-=.04f*wb;
  float str=1e9;{str=smin(cap(p,v3(-.05f,3.90f,1.0f),v3(-.16f,3.45f,1.07f),.03f,.034f),cap(p,v3(.05f,3.90f,1.0f),v3(.12f,3.38f,1.07f),.03f,.034f),.02f);}
  if(mat){*det=1;if(str<d)*mat=WH;else if(wb>.4f)*mat=SE;else if(y<2.09f+.02f*sinf(a.x*5))*mat=SE;else if(y<2.14f+.02f*sinf(a.x*5))*mat=WH;else{float s=a.x-(1.02f+.17f*(3.7f-y));*mat=(p.z<.5f&&s>.0f)?(s<.06f?WH:SE):PR;}
    if(*mat==PR)*det=1-.05f*(sinf(p.x*70)*sinf(y*70)>.3f);}
  return mn(d,str);}
static float legs(V p,int*mat,float*det){
  float ou=1e9;int sd=p.x>0?1:-1;V a=v3(fabsf(p.x),p.y,p.z);
  float d=cap(a,v3(.70f,3.0f,0),v3(.84f,2.0f,.05f),.50f,.35f);d=smin(d,ell(a,v3(.84f,1.86f,.14f),v3(.31f,.29f,.29f)),.15f);
  d=smin(d,cap(a,v3(.84f,1.8f,.0f),v3(.92f,.55f,-.08f),.31f,.24f),.15f);d=smin(d,ell(a,v3(.90f,1.36f,-.12f),v3(.34f,.44f,.34f)),.15f);
  float t=ss(1.50f,1.46f,p.y);d-=.05f*t+.02f*ss(.05f,.0f,fabsf(p.y-1.42f)-.05f);(void)ou;(void)sd;
  if(mat){*det=1;if(t>.4f){*mat=PR;if(fabsf(p.y-1.33f)<.05f||fabsf(p.y-1.18f)<.035f)*mat=SE;}else *mat=SK;}
  return d;}
static float shoes(V p,int*mat,float*det){
  int s=p.x>0?1:-1;V q=v3(fabsf(p.x)-.93f,p.y,p.z+.10f);q=ry(q,-.30f);
  float up=ell(q,v3(0,.42f,.62f),v3(.43f,.36f,.72f));up=smin(up,ell(q,v3(0,.48f,-.10f),v3(.37f,.44f,.50f)),.25f);
  up=smin(up,cap(q,v3(0,.62f,-.08f),v3(0,.90f,-.08f),.35f,.345f),.18f);up=smax(up,q.y-1.02f-.12f*q.z*-1,.05f);up=smax(up,-cap(q,v3(0,.95f,-.06f),v3(0,1.3f,-.06f),.27f,.3f),.04f);
  float tg=ell(q,v3(0,.92f,.24f),v3(.19f,.22f,.09f));up=smin(up,tg,.05f);
  V so=v3(q.x,q.y-.13f-.05f*ss(.5f,1.3f,q.z),q.z-.36f);float r=.47f;V k=v3(so.x,0,so.z-cl(so.z,-.62f,.52f));float sl=mx(sqrtf(k.x*k.x+k.z*k.z)-r+.03f*sinf(q.z*3+1),fabsf(so.y)-.13f);sl=sl-.025f;sl+=.012f*ss(.02f,0,fabsf(so.y+.02f)-.004f);
  float lc=1e9;for(int i=0;i<4;i++){float z=.36f+.15f*i,y=.90f-.088f*i;lc=mn(lc,cap(v3(fabsf(q.x),q.y,q.z),v3(0,y+.0f,z+.045f),v3(.2f,y-.07f,z),.034f,.034f));}
  float d=smin(up,sl,.03f);float o=mn(d,lc);(void)s;
  if(mat){*det=1;if(lc<=d)*mat=WH;else if(sl<up)*mat=so.y<-.07f?SE:SH;else{*mat=PR;float sw=q.y-(.32f+.34f*ss(1.0f,-.35f,q.z));if(q.z>.95f)*mat=SE;else if(fabsf(q.x)>.2f&&fabsf(sw)<.055f&&q.z<.85f)*mat=WH;else if(q.y>.86f)*mat=SE;else if(q.z<-.32f)*mat=SE;if(tg<up+.004f&&q.y>.8f)*mat=BK;}}
  return o;}

static V body(V p){return ry(p,-.24f);}
static float map(V w,int*part,int*mat,float*det){
  V p=body(w);V h=tohead(p);float d[8];
  int a;float f;
  d[PL]=(p.y<5.3f)?mx(5.6f-p.y,.25f):headd(h,0,0)*HS;d[SHT]=rarm(p,0,0);d[RE]=larm(p,0,0);
  d[DE]=(p.y<3.2f)?mx(3.4f-p.y,.2f):torso(p,0,0);d[FI]=(p.y>4.6f||p.y<1.5f)?mx(p.y>4.6f?p.y-4.4f:1.7f-p.y,.2f):shorts(p,0,0);
  d[HT]=(p.y>3.4f)?mx(p.y-3.2f,.2f):legs(p,0,0);d[EN]=(p.y>1.5f)?mx(p.y-1.2f,.2f):shoes(p,0,0);
  float ch=1e9;if(oChain&&p.y>4.9f&&p.y<6.75f&&p.z>-.35f&&fabsf(p.x)<1.0f){float sk=mn(torso(p,0,0),cap(p,v3(0,5.6f,-.12f),v3(0,7.0f,-.02f),.55f,.50f));float x=p.x/.60f,cy=5.50f+.80f*x*x;float dc=(p.y-cy)/sqrtf(1+7.1f*x*x*.5f);if(fabsf(p.x)>.66f)dc=1;
    float al=p.x*(1+1.1f*fabsf(p.x));ch=(sqrtf(dc*dc+(sk-.03f)*(sk-.03f))-.045f-.014f*sinf(al*64))*.55f;V pd=sub(p,v3(0,5.37f,.93f));ch=mn(ch,mn(len(v3(pd.x,pd.y,mx(fabsf(sk-.03f)-.02f,0)))-.085f,9)*.7f);}
  int b=PL;for(int i=2;i<8;i++)if(d[i]<d[b])b=i;
  if(ch<d[b]){if(part){*part=PL;*mat=GO;*det=1;}return ch;}
  if(part){*part=b;switch(b){case PL:headd(h,mat,det);break;case SHT:rarm(p,mat,det);break;case RE:larm(p,mat,det);break;case DE:torso(p,mat,det);break;case FI:shorts(p,mat,det);break;case HT:legs(p,mat,det);break;case EN:shoes(p,mat,det);}}
  (void)a;(void)f;return d[b];}
static float M(V p){return map(p,0,0,0);}
static V normal(V p){float e=.0035f;V k1=v3(1,-1,-1),k2=v3(-1,-1,1),k3=v3(-1,1,-1),k4=v3(1,1,1);return nrm(add(add(mul(k1,M(add(p,mul(k1,e)))),mul(k2,M(add(p,mul(k2,e))))),add(mul(k3,M(add(p,mul(k3,e)))),mul(k4,M(add(p,mul(k4,e)))))));}
static float shadow(V p,V l,float k){float t=.05f,r=1;for(int i=0;i<34&&t<7;i++){float h=M(add(p,mul(l,t)));r=mn(r,.5f+.5f*h*k/t);if(r<0)break;t+=cl(h*.85f,.03f,.45f);}r=mx(r,0);return r*r*(3-2*r);}
int main(int c,char**v){
  int W=atoi(v[1]);float x0=-3.35f,x1=3.55f,y0=-.25f,y1=11.38f;int H=(int)(W*(y1-y0)/(x1-x0));if(c>3)sscanf(v[3],"%d,%d,%d,%d,%d,%d,%d,%d,%d,%d",&oHair,&oBeard,&oExpr,&oBand,&oEar,&oGlass,&oChain,&oBlack,&oTat,&oRows);mkhair();
  unsigned char*I=calloc(W*H*3,1),*L=calloc(W*H*3,1);V cam=v3(.1f,6.0f,44);
  V key=nrm(v3(-.55f,.72f,.75f)),fil=nrm(v3(.8f,.15f,.6f)),r1=nrm(v3(.95f,.35f,-.65f)),r2=nrm(v3(-.95f,.25f,-.75f));
  #pragma omp parallel for schedule(dynamic,4)
  for(int j=0;j<(oRows?oRows*W/900:H);j++)for(int i=0;i<W;i++){
    V t=v3(x0+(i+.5f)*(x1-x0)/W,y1-(j+.5f)*(y1-y0)/H,0);V rd=nrm(sub(t,cam));float s=39.5f;V p;int hit=0;
    for(int k=0;k<170&&s<49;k++){p=add(cam,mul(rd,s));float d=M(p);if(d<.0016f){hit=1;break;}s+=d*.72f;}
    if(!hit)continue;int pt=0,mt=0;float dt=1;map(p,&pt,&mt,&dt);V n=normal(p),vw=mul(rd,-1);
    float ao=0,sc=1;for(int k=1;k<=5;k++){float h=.02f+.13f*k;ao+=(h-M(add(p,mul(n,h))))*sc;sc*=.72f;}ao=cl(1-1.05f*ao,0,1);
    float nk=dot(n,key),wr=mt==SK?.28f:.12f;float kd=mx((nk+wr)/(1+wr),0),sh=nk>-wr?shadow(add(p,mul(n,.02f)),key,7):0;float kl=kd*(sh*.93f+.07f);
    float fd=mx(dot(n,fil)*.6f+.4f,0),sky=.5f+.5f*n.y;
    float li=1.02f*kl+ao*(.20f*fd+.24f*sky+.10f);
    float fr=powf(1-cl(dot(n,vw),0,1),3.2f);
    float rim=(mx(dot(n,r1),0)*1.0f+mx(dot(n,r2),0)*.8f)*powf(1-cl(dot(n,vw),0,1),1.7f)*(.4f+.6f*ao);
    float glo=mt==SK||mt==LI?26:mt==HA?18:mt==EW||mt==EI||mt==WH||mt==GO||mt==BK?90:mt==BA?16:(mt==SH||pt==EN)?34:9,ga=mt==BK?.2f:mt==SK?.15f:mt==LI?.24f:mt==HA?.18f:mt==EI||mt==EW?.35f:mt==GO?.8f:mt==BA?.13f:pt==EN?.22f:.05f;
    V hv=nrm(add(key,vw)),h2=nrm(add(fil,vw));float sp=ga*(powf(mx(dot(n,hv),0),glo)*sh+.3f*powf(mx(dot(n,h2),0),glo))+.42f*rim+.05f*fr*ao;
    float warm=cl(4*kd*sh*(1-kd*sh),0,1)*.6f+(1-ao)*.6f;
    unsigned char*a=I+3*(j*W+i),*b=L+3*(j*W+i);a[0]=pt*30;a[1]=mt*14;a[2]=(int)(cl(dt/1.4f,0,1)*255);b[0]=(int)(cl(li/1.7f,0,1)*255+.5f);b[1]=(int)(cl(sp,0,1)*255+.5f);b[2]=(int)(cl(warm,0,1)*255+.5f);}
  char f[300];sprintf(f,"%s_id",v[2]);FILE*o=fopen(f,"wb");fwrite(I,1,W*H*3,o);fclose(o);sprintf(f,"%s_li",v[2]);o=fopen(f,"wb");fwrite(L,1,W*H*3,o);fclose(o);printf("%d %d\n",W,H);return 0;}
