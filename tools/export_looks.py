"""Renders the bare player plus every look option as a layer. usage: export_looks.py <sculpt binary> <out folder>"""
import subprocess,sys,json,numpy as np;from PIL import Image
B,out=sys.argv[1:3];W=900;X0,X1,Y0,Y1=100,860,25,1512
def ren(rows=0,**k):
    o=dict(hair=0,beard=0,expr=0,band=0,ear=0,glass=0,chain=0,black=0,tat=0);o.update(k)
    subprocess.run([B,str(W),'/tmp/look',','.join(str(o[q]) for q in('hair','beard','expr','band','ear','glass','chain','black','tat'))+f',{rows}'],check=True,stdout=subprocess.DEVNULL)
    return [np.fromfile('/tmp/look_'+s,np.uint8).reshape(-1,W,3)[Y0:Y1,X0:X1].copy() for s in('id','li')]
bi,bl=ren()
Image.fromarray(bi).save(out+'/body-id.png',optimize=True)
gray=lambda L:np.concatenate([L[...,k] for k in range(3)],0)
Image.fromarray(gray(bl)).save(out+'/body-light.webp',quality=90,method=6)
part=lambda I:I[...,0]//30
mat=lambda I:np.round(I[...,1]/14).astype(int)
CATS=dict(hair=(range(1,12),[6]),beard=(range(1,7),[17]),expr=(range(1,5),list(range(1,18))),band=([1],[2,3]),ear=([1,2],[4,11]),glass=([1,2,3],[5]),chain=([1],[11]),black=([1],[5]),tat=([1,2,3],[]))
meta={}
for c,(ops,own) in CATS.items():
    ids=[];lis=[];m={}
    y=0;crops=[]
    for v in ops:
        I,L=ren(0 if c=='tat' else 1010,**{c:v})
        p,q=part(I),part(bi);diffm=(mat(I)!=mat(bi))|(p!=q);dl=(np.abs(I[...,2].astype(int)-bi[...,2])>5)|(np.abs(L[...,0].astype(int)-bl[...,0])>5)|(np.abs(L[...,1].astype(int)-bl[...,1])>8)
        o=(p==1)&np.isin(mat(I),own)&(diffm|(c=='expr')&dl|dl&(c!='expr'))
        parts=[2,3] if c=='tat' else [1]
        lo=~o&dl&np.isin(p,parts)&(p==q)&(mat(I)==mat(bi))
        if c=='tat': lo=lo&(mat(I)==1)
        f=np.where(o,240,np.where(lo,120,0)).astype(np.uint8);ys,xs=np.nonzero(f)
        x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
        J=I[y0:y1,x0:x1].copy();J[...,0]=f[y0:y1,x0:x1];J[J[...,0]==0]=0;K=L[y0:y1,x0:x1]
        if lo.any() and c!='expr': pass
        crops.append((v,int(x0),int(y0),J,K))
    w=max(k[3].shape[1] for k in crops);h=sum(k[3].shape[0] for k in crops)
    A=np.zeros((h,w,3),np.uint8);G=np.zeros((h,w,3),np.uint8);y=0
    for v,x0,y0,J,K in crops:
        hh,ww=J.shape[:2];A[y:y+hh,:ww]=J;G[y:y+hh,:ww]=K;G[y:y+hh,ww:]=K[:,-1:];m[v]=[x0,y0,ww,hh,y];y+=hh
    Image.fromarray(A).save(f'{out}/look-{c}-id.png',optimize=True);Image.fromarray(gray(G)).save(f'{out}/look-{c}-light.webp',quality=86,method=6)
    meta[c]=dict(w=w,h=h,o=m);print(c,w,h)
json.dump(meta,open(out+'/looks.json','w'),separators=(',',':'))
