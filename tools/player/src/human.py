"""The player as a real human body. MakeHuman base (CC0) + shape targets + pose, all in numpy, then handed to Blender.
Inside: MakeHuman space (x to his left, y up, z to the front, 1 = 10 cm)."""
import numpy as np, math
from pk import load
D='/home/claude/model3d/A/'
BM,BA=load(D+'base.pack'); TM,TA=load(D+'targets.pack')
FV=BA['faceVerts'].reshape(-1,4).astype(int); FU=BA['faceUVs'].reshape(-1,4).astype(int); UV=BA['uvs'].reshape(-1,2)
def tgt(n,_c={}):
    if n not in _c:
        a=np.loadtxt('/home/claude/model3d/mh/makehuman/data/targets/'+n+'.target',comments=['#','"'],ndmin=2);a=a.reshape(-1,4);_c[n]=(a[:,0].astype(int),a[:,1:4])
    return _c[n]
def shape(T):
    v=BA['positions'].reshape(-1,3).astype(np.float64).copy()
    for n,w in T.items():
        for m in ([n] if '/l-' not in n else [n,n.replace('/l-','/r-')]):
            i,d=tgt(m); v[i]+=d*w
    return v
def Rx(a):c,s=math.cos(a),math.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def Ry(a):c,s=math.cos(a),math.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def Rz(a):c,s=math.cos(a),math.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def axis(k,a):
    k=np.asarray(k,float);k=k/np.linalg.norm(k);K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
BN=[b['name'] for b in BM['bones']]; BI={n:i for i,n in enumerate(BN)}
def joints(v): return {k:v[ix].mean(0) for k,ix in BM['joints'].items()}
def pose(v,P):
    """P: bone -> 3x3 turn in rest axes. Returns one 3x4 matrix per bone."""
    J=joints(v);M={}
    def get(n):
        if n in M:return M[n]
        b=BM['bones'][BI[n]];h=J[b['head']];R=P.get(n);A=get(b['parent']) if b.get('parent') else np.eye(4)
        if R is not None:
            L=np.eye(4);L[:3,:3]=R;L[:3,3]=h-R@h;A=A@L
        M[n]=A;return A
    return np.stack([get(n) for n in BN]),J
off=BA['wOff'].astype(int);WB=BA['wBone'].astype(int);WV=BA['wVal']
N=BM['vertexCount'];W=np.zeros((N,len(BN)),np.float32)
for i in range(N): W[i,WB[off[i]:off[i+1]]]+=WV[off[i]:off[i+1]]
W/=np.maximum(W.sum(1,keepdims=True),1e-6)
def skin(v,w,M):
    A=np.tensordot(w,M[:,:3,:],(1,0));return np.einsum('nij,nj->ni',A[:,:,:3],v)+A[:,:,3]
class Proxy:
    def __init__(s,f,v):
        m,a=load(D+'proxies/'+f+'.pack');s.m=m;r=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3);sc=np.array([abs(v[p,k]-v[q,k])/d for k,(p,q,d) in enumerate(m['scale'])])
        s.v=(v[r]*w[:,:,None]).sum(1)+o*sc;s.w=(W[r]*np.abs(w)[:,:,None]).sum(1);s.w/=np.maximum(s.w.sum(1,keepdims=True),1e-6)
        s.fv=a['faceVerts'].astype(int);s.fu=a['faceUVs'].astype(int);s.uv=a['uvs'].reshape(-1,2);s.fs=a['faceSizes'].astype(int);s.dele=a['deleteVerts'].astype(int)
def bl(v): v=np.asarray(v);return np.stack([v[:,0],-v[:,2],v[:,1]],1)*.1
