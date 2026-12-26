import bpy,sys;sys.path.insert(0,'/home/claude/model3d/v2')
from who import *
from mathutils import Vector
M,_=pose(v0,P);v1=skin(v0,W,M);fl=v1[used,1].min();print('feet',[round(v1[used][(v1[used][:,0]*s>0)][:,1].min()-fl,3) for s in(1,-1)])
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
def ob(v,F):
    m=bpy.data.meshes.new('a');m.from_pydata(bl(v).tolist(),[],F.tolist());m.polygons.foreach_set('use_smooth',[True]*len(F));o=bpy.data.objects.new('a',m);s.collection.objects.link(o);o.modifiers.new('s','SUBSURF');return o
ob(v1-[0,fl,0],FV);bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.121,location=bl((BALL-[0,fl,0])[None])[0])
for f in('eyes_high-poly',):
    p=Proxy(f,v0);ob(skin(p.v,p.w,M)-[0,fl,0],p.fv.reshape(-1,4))
s.world=bpy.data.worlds.new('w');s.world.color=(.05,)*3
for l,e in(((-2,-3,3),260),((3,-1,2),60),((1.5,3,3),200)):
    o=bpy.data.objects.new('l',bpy.data.lights.new('l','AREA'));o.data.energy=e;o.data.size=1.2;o.location=l;s.collection.objects.link(o);o.rotation_euler=(Vector(l)-Vector((0,0,1.2))).to_track_quat('Z','Y').to_euler()
c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));s.collection.objects.link(c);s.camera=c;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=True;s.view_settings.view_transform='AgX'
def shot(n,loc,tg,sp,rx,ry):
    c.location=loc;c.rotation_euler=(Vector(tg)-Vector(loc)).to_track_quat('-Z','Y').to_euler();c.data.sensor_fit='VERTICAL';c.data.lens=36*(Vector(tg)-Vector(loc)).length/sp;c.data.sensor_height=36;s.render.resolution_x=rx;s.render.resolution_y=ry;s.render.filepath=n;bpy.ops.render.render(write_still=True)
a=d(-14);shot('/tmp/k1.png',(6.5*math.sin(a),-6.5*math.cos(a),1.1),(0,0,1.12),2.5,560,900);shot('/tmp/k2.png',(-4.5,-4.5,1.4),(0,0,1.12),2.5,560,900)
e=bl((tr(M,'eye.L',T0('eye.L'))-[0,fl,0])[None])[0];t=(e[0]-.03,e[1],e[2]-.03);shot('/tmp/k3.png',(t[0]+2.2*math.sin(a),t[1]-2.2*math.cos(a),t[2]),t,.42,700,900)
from PIL import Image
i=Image.new('RGB',(1820,900));x=0
for k in(1,2,3):q=Image.open(f'/tmp/k{k}.png').convert('RGB');i.paste(q,(x,0));x+=q.width
i.save('/tmp/k.png')
