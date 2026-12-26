# put the painted-apart pictures together again, the same way the game will
import numpy as np,cv2
lin=lambda h:np.array([((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(1,3,5)],np.float32)
GR,HG,SG,IG=.40,.22,.36,.48
EXP=1.12
def tone(c):
    c=np.clip(c*EXP,0,None);c=c*(1+c*.10)/(1+c*.80)*1.32;return np.clip(c,0,1)**(1/2.2)
cloth=lambda h:lin(h)*(.62+.24*float(lin(h)@[.3,.6,.1]))
NAT=('#17120f','#3a2416','#6b3f22','#a5522b','#d9b26a','#eee6d3','#9a9a9e')
def natural(c): # brows and beard stay a real hair colour when the hair is dyed
    h=c['hair'];return lin(h)*.7 if h in NAT else lin('#2a1a14')
def solve(p,c,marks=None):
    """p = passes, c = dict of colours a b skin hair eyes -> premultiplied linear picture + alpha"""
    A=p['C'][:,:,3];al=np.maximum(A,1e-4)[...,None];K=p['K'][:,:,:3].astype(np.float32);D=np.clip(p['C'][:,:,:3].astype(np.float32)-K,0,None);f1=p['F1'][:,:,:3].astype(np.float32)/al;f2=p['F2'][:,:,:3].astype(np.float32)/al
    wa,wb,ws,wh,wi=[np.clip(q,0,1)[...,None] for q in(f1[:,:,0],f1[:,:,1],f1[:,:,2],f2[:,:,0],f2[:,:,1])];wf=np.clip(1-wa-wb-ws-wh-wi,0,1);s0=lin(c['skin']);lu=float(s0@[.3,.6,.1]);s0=s0/(1+1.35*lu)*np.array([1,1-.05*min(1,lu*2),1-.02*min(1,lu*2)],np.float32);lp=np.clip(f2[:,:,2],0,1)[...,None]*min(1,lu*2.6);sk=s0[None,None]*(1-lp+lp*np.array([.92,.60,.60],np.float32))*np.ones(D.shape,np.float32);soft=lambda h:lin(h)/(1+.35*float(lin(h)@[.3,.6,.1]))
    if marks is not None:
        m=marks[0][...,None];sk=sk*(1-m)+lin(marks[1])*m
    K=K*(1-.60*(wa+wb));G=wf+wa*cloth(c['a'])/GR+wb*cloth(c['b'])/GR+ws*sk/SG/(1+1.5*np.clip(D-.34,0,None))+wh*natural(c)/HG+wi*lin(c['eyes'])/IG
    return np.dstack([K+D*G,A.astype(np.float32)])
def screen(L,bg):
    a=L[:,:,3:4];b=lin(bg) if isinstance(bg,str) else bg;im=tone(L[:,:,:3]/np.maximum(a,1e-4))*a+(b if not isinstance(bg,str) else np.array([int(bg[i:i+2],16)/255 for i in(1,3,5)]))*(1-a);return (np.clip(im,0,1)[:,:,::-1]*255+.5).astype(np.uint8)
import functools
from PIL import Image,ImageDraw,ImageFont
O='/home/claude/model3d/out/';HB=(347,0,647,300);HS=2.4;BOX={'beard':(430,85,560,235),'ear':(400,50,600,300),'glass':(400,50,600,300),'chain':(400,50,600,300),'hair':HB}
@functools.lru_cache(24)
def load(n):z=np.load(O+n+'.npz');return {k:z[k].astype(np.float32) for k in z.files}
soft=lambda h:lin(h)/(1+.35*float(lin(h)@[.3,.6,.1]))
def over(L,name,kind,c,e='cool'):
    p=load(name);bx=BOX[kind];x0,y0=[int(round(bx[i]*HS))-int(round(HB[i]*HS)) for i in(0,1)];h,w=p['C'].shape[:2];U=L[y0:y0+h,x0:x0+w];M=np.clip(p['N'][:,:,0],0,1);f=load('face_'+e);fC=f['C'][y0:y0+h,x0:x0+w,:3].sum(2);q=1-M
    s=9 if kind!='beard' else 4;b=lambda a:cv2.GaussianBlur(a.astype(np.float32),(0,0),s);keep=(q>.98)*(f['C'][y0:y0+h,x0:x0+w,3]>.98)*1.;R=(b(p['C'][:,:,:3].sum(2)*keep)+1e-3)/(b(fC*keep)+1e-3);ow=np.clip(b(keep)*8,0,1);ed_=np.clip(np.minimum((h-1-np.arange(h))/60,1),0,1)[:,None] if kind=='beard' else 1.;R=1+(np.clip(R,.25,1.05)-1)*ow*ed_
    K=p['K'][:,:,:3];D=np.clip(p['C'][:,:,:3]-K,0,None)
    if kind in('hair','beard'):
        wh,wa,wb=p['F2'][:,:,0],p['F1'][:,:,0],p['F1'][:,:,1];S=np.maximum(wh+wa+wb,1e-3);wh=np.where(S<.02,1,wh/S);wa=np.where(S<.02,0,wa/S);wb=np.where(S<.02,0,wb/S);G=wh[...,None]*(soft(c['hair']) if kind=='hair' else natural(c))/HG+wa[...,None]*cloth(c['a'])/GR+wb[...,None]*cloth(c['b'])/GR
    else:G=1.
    al=np.maximum(p['C'][:,:,3:4],1e-3);U=U.copy();o=np.dstack([(K+D*G)/al,np.ones((h,w))])*M[...,None];U[:,:,:3]*=(R*q)[...,None];U[:,:,3]*=q;L=L.copy();L[y0:y0+h,x0:x0+w]=U+o;return L
def head(c,face='cool',hair=0,band=0,beard=0,ear=0,glass=0,chain=0,black=0):
    f=load('face_'+face);L=solve(f,c,(f['T4'][:,:,0]*.93,'#0a0909') if black else None)
    if chain:L=over(L,'chain_1','chain',c)
    if beard:L=over(L,f'beard_{face}_{beard}','beard',c,face)
    if ear:L=over(L,f'ear_{ear}','ear',c)
    if hair or band:L=over(L,f'hair_{hair}_{band}','hair',c)
    if glass:L=over(L,f'glass_{glass}','glass',c)
    return L
def shirt(team,no,c):
    """name and number, drawn flat: red = letters, green = outline"""
    I=Image.new('RGB',(1400,1600));d=ImageDraw.Draw(I);t=team.upper();s=205;f=ImageFont.truetype('/home/claude/model3d/word.ttf',s)
    while d.textlength(t,font=f)>880:s-=5;f=ImageFont.truetype('/home/claude/model3d/word.ttf',s)
    d.text((700,400),t,font=f,fill=(255,0,0),stroke_width=9,stroke_fill=(0,255,0),anchor='mm');n=760;f=ImageFont.truetype('/home/claude/model3d/num.ttf',n)
    while d.textlength(str(no),font=f)>760:n-=20;f=ImageFont.truetype('/home/claude/model3d/num.ttf',n)
    d.text((700,850),str(no),font=f,fill=(255,0,0),stroke_width=16,stroke_fill=(0,255,0),anchor='mm');return np.asarray(I,np.float32)/255
lum=lambda h:float(lin(h)@[.3,.6,.1])
def player(c,team='',no='',tat=0,**k):
    p=load('body');L=solve(p,c,(p[f'T{tat}'][:,:,0]*.84,'#0c1216') if tat else None)
    if team or no:
        T=shirt(team,no,c);u=p['U'];ok=u[:,:,0]>-1;ok&=(p['F1'][:,:,0]>.02);x=np.where(ok,u[:,:,0]*1400,-9).astype(np.float32);y=np.where(ok,(1-u[:,:,1])*1600,-9).astype(np.float32);T=cv2.GaussianBlur(T,(0,0),1.6);t=cv2.remap(T,x,y,1,borderValue=0)*np.clip(p['F1'][:,:,:1],0,1)
        ink=(c['b'] if lum(c['b'])<.16 else '#17171a') if lum(c['a'])>.42 else '#f4f4f2';ed=c['b'] if abs(lum(c['b'])-lum(ink))>.25 else c['a'];K=p['K'][:,:,:3];D=np.clip(p['C'][:,:,:3]-K,0,None);tt=np.clip(t[:,:,:1]+t[:,:,1:2],0,1);G=(t[:,:,:1]*soft(ink)+t[:,:,1:2]*cloth(ed))/np.maximum(tt,1e-3)/GR;L[:,:,:3]=L[:,:,:3]*(1-tt)+(K+D*G)*tt
    h=cv2.resize(head(c,**k),(300,300),interpolation=cv2.INTER_AREA);a=np.ones((300,300));q=np.clip(np.minimum.reduce([np.arange(300)[None]*np.ones((300,1)),299-np.arange(300)[None]*np.ones((300,1)),(299-np.arange(300))[:,None]*np.ones((1,300))])/12,0,1)[...,None];L[0:300,347:647]=L[0:300,347:647]*(1-q)+h*q;return L
