"""Turns the renders in /home/claude/model3d/out into the small pictures the game paints with (man/).
   Every picture holds light, not colour: the game puts skin, hair and team colours on afterwards. See body.js."""
import sys,os,json,re;sys.path.insert(0,'/home/claude/model3d/v3')
import numpy as np,cv2
from PIL import Image
from comp import load,O,HB,HS,BOX
OUT='/home/claude/built-different/man/';os.makedirs(OUT,exist_ok=True)
DM,KM,OM=2.2,2.0,3.0;meta={};X0,X1=102,818
enc=lambda a,m:np.sqrt(np.clip(a/m,0,1));u8=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8)
def rgb(n,a,q):Image.fromarray(u8(a)).save(OUT+n+'.webp',quality=q,method=6)
def gray(n,L,q):Image.fromarray(np.vstack([u8(a) for a in L])).convert('RGB').save(OUT+n+'-m.webp',quality=q,method=6)
def parts(n,f1a):
    z=np.load(O+n+'.npz')['raw'].astype(np.float32)[:,:,0];p=np.where(z>=.95,np.round(z),np.round(z*10)).astype(np.uint8);h,w=p.shape;p[(p==0)&(f1a>.02)]=0
    if h>1000:yy,xx=np.mgrid[:h,:w];p[(p==0)&(f1a>.3)&(yy>440)&(yy<680)&(xx<420)]=2
    # edge pixels without an answer take the nearest one
    for _ in range(6):
        m=(p==0)&(f1a>.004)
        if not m.any():break
        best=np.zeros_like(p)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):r=np.roll(p,(dy,dx),(0,1));best=np.where(best==0,r,best)
        p[m]=best[m]
    return p
def base(n,p,crop=None,extra=()):
    c=(lambda a:a[:,X0:X1]) if crop else (lambda a:a);A=p['C'][:,:,3];al=np.maximum(A,1e-3);K=p['K'][:,:,:3];D=np.clip(p['C'][:,:,:3]-K,0,None)/al[...,None];k=(K.mean(2))/al;f1,f2=p['F1']/al[...,None],p['F2']/al[...,None]
    # nothing hard at the outline: carry the inside colours a little outward
    solid=(A>.6).astype(np.uint8);inp=lambda a:np.where((A>.6)[...,None] if a.ndim==3 else A>.6,a,spread(a,solid));D,k=inp(D),inp(k)
    rgb(n,c(enc(D,DM)),86);gray(n,[c(x) for x in [A,f1[:,:,0],f1[:,:,1],f1[:,:,2],f2[:,:,0],f2[:,:,1],f2[:,:,2],enc(k,KM)]+list(extra)],84);meta[n]=[0,0,c(A).shape[1],c(A).shape[0],8+len(extra)]
def spread(a,solid):
    m=solid.astype(np.float32);b=a*(m[...,None] if a.ndim==3 else m);o=np.zeros_like(a);w=np.zeros(m.shape,np.float32)
    for s in(1.5,4,10):
        g=cv2.GaussianBlur(b.astype(np.float32),(0,0),s);q=cv2.GaussianBlur(m,(0,0),s);t=(w<1e-3)&(q>1e-3);o[t]=(g/np.maximum(q,1e-6)[...,None] if a.ndim==3 else g/np.maximum(q,1e-6))[t];w=np.maximum(w,q)
    return o
def layer(n,kind,f,colour=False,band=False):
    p=load(n);bx=BOX.get(kind,HB);x0,y0=[int(round(bx[i]*HS))-int(round(HB[i]*HS)) for i in(0,1)];h,w=p['C'].shape[:2];M=np.clip(p['N'][:,:,0],0,1);fc=f['C'][y0:y0+h,x0:x0+w];q=1-M;s=9 if kind!='beard' else 4;b=lambda a:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
    keep=(q>.98)*(fc[:,:,3]>.98)*1.;R=(b(p['C'][:,:,:3].sum(2)*keep)+1e-3)/(b(fc[:,:,:3].sum(2)*keep)+1e-3);ow=np.clip(b(keep)*8,0,1);ed=np.clip(np.minimum((h-1-np.arange(h))/60,1),0,1)[:,None] if kind=='beard' else 1.;R=1+(np.clip(R,.25,1.)-1)*ow*ed;R=np.where(fc[:,:,3]>.01,R,1)
    al=np.maximum(p['C'][:,:,3],1e-3)[...,None];K=p['K'][:,:,:3]/al;D=np.clip(p['C'][:,:,:3]/al-K,0,None);ys,xs=np.nonzero((M>.004)|(R<.985));a,b_,c,d=max(0,ys.min()-1),min(h,ys.max()+2),max(0,xs.min()-1),min(w,xs.max()+2);z=lambda t:t[a:b_,c:d]
    if colour:rgb(n,z(enc((K+D)*(M>.004)[...,None],OM)),86);gray(n,[z(M),z(R)],82);cnt=2
    else:
        L=[M,enc(D.mean(2)*(M>.004),DM),enc(K.mean(2)*(M>.004),KM),R]
        if band:wh,wa,wb=p['F2'][:,:,0],p['F1'][:,:,0],p['F1'][:,:,1];S=np.maximum(wh+wa+wb,1e-3);L+=[np.where(M>.01,wa/S,0),np.where(M>.01,wb/S,0)]
        gray(n,[z(t) for t in L],78 if kind=='hair' else 74);cnt=len(L)
    meta[n]=[x0+c,y0+a,d-c,b_-a,cnt]
def run():
    b=load('body');base('body',b,1,[b[f'T{i}'][:,:,0] for i in(1,2,3)]);P=parts('parts_body',b['C'][:,:,3])[:,X0:X1];Image.fromarray(P*30).save(OUT+'body-p.png',optimize=True)
    f=load('face_cool');Image.fromarray(parts('parts_head',f['C'][:,:,3])*30).save(OUT+'head-p.png',optimize=True)
    # where the name and number go on the cloth
    u=b['U'][:,X0:X1];ok=((u[:,:,0]>-1)&(P==4)&(b['F1'][:,X0:X1,0]>.02)).astype(np.uint8);G=[]
    for i in(0,1):a=np.where(ok,u[:,:,i],0);a=np.where(ok,a,spread(a,ok));G.append(cv2.GaussianBlur(a.astype(np.float32),(0,0),2)[::6,::6])
    v=[(np.clip((g+1)/3,0,1)*65535).astype(int) for g in G];Image.fromarray(np.vstack([(x>>8).astype(np.uint8) if k==0 else (x&255).astype(np.uint8) for x in v for k in(0,1)])).save(OUT+'shirt.png',optimize=True);meta['shirt']=[0,0,v[0].shape[1],v[0].shape[0],4]
    for n in sorted(os.listdir(O)):
        n=n[:-4]
        if n.startswith(('face_','w_face_')):q=load(n);base(n,q,None,[q['T4'][:,:,0]] if 'T4' in q else [])
        elif re.match(r'(w_)?(hair|beard|ear|glass|chain|top)_',n):
            w=n.startswith('w_');k=n.replace('w_','').split('_')[0];e='face_'+n.split('_')[1] if k=='beard' else 'face_cool';layer(n,k,load(('w_' if w else '')+e),k in('ear','glass','chain','top'),k=='hair' and n.endswith('_1'))
    json.dump({k:[int(x) for x in v] for k,v in meta.items()},open(OUT+'meta.json','w'),separators=(',',':'))
if __name__=='__main__':run()
