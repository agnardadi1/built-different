import sys;sys.path[:0]=['/home/claude/model3d','/home/claude/model3d/v3']
import bpy,bmesh,numpy as np,math,sys,os,random
from mathutils import Vector
from human import *
STYLE=sys.argv[1];VIEW=sys.argv[2];OUT=sys.argv[3];Q=int(sys.argv[4]) if len(sys.argv)>4 else 32;SC=float(sys.argv[5]) if len(sys.argv)>5 else .5
rng=np.random.default_rng(4);np.random.seed(4)
S=np.eye(3)
from who import *
HEAD=1
A_=dict(x.split('=') for x in sys.argv if '=' in x);BAND=int(A_.get('band','0'))
M,J=pose(v0,P);v1=skin(v0,W,M)
floor=v1[used,1].min();up=np.array([0,-floor,0])
BONES=lambda t:pose(v0,{k:(np.eye(3)*(1-t)+R*t) for k,R in P.items()})[0]
# ------------------------------------------------ scene helpers
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;col=sc.collection
def obj(n,v,F,uv=None,fu=None,mat=None,sub=0):
    m=bpy.data.meshes.new(n);m.from_pydata(bl(v).tolist(),[],F);m.update()
    if uv is not None:l=m.uv_layers.new(name='UV');l.data.foreach_set('uv',np.asarray(uv)[np.asarray(fu).ravel()].ravel().astype(np.float32))
    m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));o=bpy.data.objects.new(n,m);col.objects.link(o)
    if mat:m.materials.append(getattr(mat,'m',mat))
    if sub:q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=sub
    return o
def co(o,dg=None):
    dg=dg or bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);m=e.to_mesh();a=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',a);e.to_mesh_clear();return a.reshape(-1,3)
def img(p,non=False):
    i=bpy.data.images.load(p,check_existing=True)
    if non:i.colorspace_settings.name='Non-Color'
    return i
class Mat:
    def __init__(s,n):s.m=bpy.data.materials.new(n);s.m.use_nodes=True;s.t=s.m.node_tree;s.b=next(x for x in s.t.nodes if x.type=='BSDF_PRINCIPLED')
    def n(s,k,**a):
        x=s.t.nodes.new('ShaderNode'+k);
        for p,q in a.items():
            if p.startswith('_'):x.inputs[p[1:].replace('__',' ')].default_value=q
            else:setattr(x,p,q)
        return x
    def l(s,a,b):s.t.links.new(a,b)
    def set(s,**a):
        for k,q in a.items():s.b.inputs[k.replace('_',' ')].default_value=q
        return s
def hx(h):return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(1,3,5))+(1,)
TEAL,PURP,WHITE='#00788c','#1d1160','#f4f4f2'
exec(open('v2/parts.py').read())
