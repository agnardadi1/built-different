H=(v1[used,1].max()+up[1])*.1;hc=bl((skin(np.array([[0,(eyey+cy)/2+.06,eye[2]]]),W[[used[np.argmin(np.abs(v0[used]-eye).sum(1))]]],M)+up))[0]
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));col.objects.link(cam);sc.camera=cam
AZ=d(float(A_.get('az','-14')));dirv=lambda r,z:Vector((r*math.sin(AZ),-r*math.cos(AZ),z));cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36
eyeW=bl((skin(eye[None]*[0,1,1],W[[used[np.argmin(np.abs(v0[used]-eye).sum(1))]]],M)+up))[0]
if VIEW=='full':tg=Vector((-.06,0,H*.505));cam.location=tg+dirv(7.0,-.25);cam.data.lens=36*7.0/(H*1.09);RX,RY=900,1400
elif VIEW=='shoe':tg=Vector((.02,-.05,.15));cam.location=tg+dirv(3,.55)+Vector((-.9,0,0));cam.data.lens=36*3.2/.62;RX,RY=1200,800
elif VIEW=='bust':tg=Vector(eyeW)+Vector((0,.05,-.22));cam.location=tg+dirv(3.2,.05);cam.data.lens=36*3.2/.86;RX,RY=1000,1200
else:tg=Vector(eyeW)+Vector((0,.05,-.035));cam.location=tg+dirv(2.1,.03);cam.data.lens=36*2.1/.40;RX,RY=1000,1100
cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.clip_start=.01
if VIEW in('face','bust'):cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(Vector(eyeW)-cam.location).length-.02;cam.data.dof.aperture_fstop=4.5
def area(loc,e,size,c=(1,1,1),to=None):
    l=bpy.data.objects.new('l',bpy.data.lights.new('l','AREA'));l.data.energy=e;l.data.size=size;l.data.color=c;l.location=loc;col.objects.link(l);l.rotation_euler=(Vector(loc)-Vector(to if to is not None else (0,0,H*.62))).to_track_quat('Z','Y').to_euler();return l
def world(s,c=(1,1,1)):
    sc.world=bpy.data.worlds.new('w');sc.world.use_nodes=True;b=sc.world.node_tree.nodes['Background'];b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=s
if STYLE=='real':
    hz=eyeW[2];area((-2.3,-2.4,hz+.95),150,1.1,(1,.95,.88),eyeW);area((-1.2,-3.6,1.0),38,1.6,(1,.96,.92),(0,0,.9));area((2.7,-1.7,hz-.1),13,2.4,(.80,.90,1),eyeW);area((1.7,2.3,hz+.7),15,1.8,(.72,.86,1),(0,0,hz-.5));area((-1.9,2.3,hz+.4),24,1.6,(1,.86,.70),(0,0,hz-.6));world(.16)
elif STYLE=='mid':area((-2.2,-2.5,3.0),200,1.8,(1,.95,.88));area((2.6,-2.0,1.5),30,2.5,(.8,.88,1));area((2,2.3,2.4),70,1.5,(.75,.86,1));area((-2.4,2,2.2),60,1.5,(1,.88,.75));world(.28)
else:area((-2.9,-2.1,2.7),420,.5);world(.20)
r=sc.render;r.engine='CYCLES';sc.cycles.samples=Q;sc.cycles.use_denoising=True;sc.cycles.max_bounces=6;r.film_transparent=True;r.resolution_x=int(RX*SC);r.resolution_y=int(RY*SC);r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure={'real':.35,'mid':.2,'bold':.3}[STYLE]
try:sc.cycles_curves.shape='RIBBONS'
except Exception as e:print(e)
if STYLE!='bold':r.filepath=OUT;bpy.ops.render.render(write_still=True)
else:
    import numpy as np
    def ren(tag,vt='Raw',n=Q):
        sc.view_settings.view_transform=vt;sc.view_settings.look='None';sc.view_settings.exposure=0;sc.cycles.samples=n;r.filepath=OUT[:-4]+'_'+tag+'.png';r.image_settings.color_depth='16';bpy.ops.render.render(write_still=True)
    # light only
    w=Mat('w').set(Roughness=1,Specular_IOR_Level=0);w.b.inputs['Base Color'].default_value=(.8,.8,.8,1);vl=sc.view_layers[0];vl.material_override=w.m;ren('light')
    # directions, for the ink lines
    g=Mat('g');ge=g.n('NewGeometry');mp=g.n('VectorMath',operation='MULTIPLY_ADD');mp.inputs[1].default_value=(.5,.5,.5);mp.inputs[2].default_value=(.5,.5,.5);g.l(ge.outputs['Normal'],mp.inputs[0]);em=g.n('Emission');g.l(mp.outputs[0],em.inputs[0]);g.l(em.outputs[0],next(x for x in g.t.nodes if x.type=='OUTPUT_MATERIAL').inputs[0]);vl.material_override=g.m;sc.cycles.use_denoising=False;ren('norm',n=8);vl.material_override=None
    # flat colours
    for mm in bpy.data.materials:
        if not mm.node_tree or mm.name in('w','g'):continue
        t=mm.node_tree;b=next((x for x in t.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if not b:continue
        e=t.nodes.new('ShaderNodeEmission');s_=b.inputs['Base Color']
        if s_.is_linked:t.links.new(s_.links[0].from_socket,e.inputs[0])
        else:e.inputs[0].default_value=s_.default_value
        o_=next(x for x in t.nodes if x.type=='OUTPUT_MATERIAL');a=b.inputs['Alpha']
        if a.is_linked:
            tr=t.nodes.new('ShaderNodeBsdfTransparent');mx=t.nodes.new('ShaderNodeMixShader');t.links.new(a.links[0].from_socket,mx.inputs[0]);t.links.new(tr.outputs[0],mx.inputs[1]);t.links.new(e.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],o_.inputs[0])
        else:t.links.new(e.outputs[0],o_.inputs[0])
    ren('flat','Standard',n=12)
    import subprocess;subprocess.run(['python3','ink.py',OUT[:-4]])
