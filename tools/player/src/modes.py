# the same scene, painted in different ways, so the game can recolour every part afterwards
GR=.40;HG=.22
code={tuple(np.round(hx(TEAL),5)):'a',tuple(np.round(hx(PURP),5)):'b',tuple(np.round(hx(HAIRHEX),5)):'h'}
tn=cv2.imread(T_('skin_young_african_female_bare.jpg' if WOMAN else 'skin_bald.png'))[:,:,::-1]/255.;tn=np.where(tn>.04045,((tn+.055)/1.055)**2.4,tn/12.92);SKM=tn[1000:1120,1840:1930].reshape(-1,3).mean(0);print('skin mean',SKM)
ir=np.zeros((1024,1024),np.float32)
for cx_,cy_ in((282/400,118/400),(117/400,281/400)):
    yy,xx=np.mgrid[:1024,:1024]/1024;ir=np.maximum(ir,1-ss_(np.hypot(xx-cx_,yy-cy_),.104,.116))
cv2.imwrite('/tmp/iris.png',(ir*255).astype(np.uint8))
SKG=None;PREP={}
def prep():
    for m in bpy.data.materials:
        if m.name in PREP or not m.node_tree:continue
        t=m.node_tree;b=next((x for x in t.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if not b:continue
        bc=b.inputs['Base Color'];socks=[]
        def walk(s):
            if s.is_linked:
                n=s.links[0].from_node
                for i in n.inputs:
                    if i.type=='RGBA' and i.enabled:walk(i)
            elif s.type=='RGBA' and s.enabled:socks.append(s)
        walk(bc);D_=dict(s=[(s,code.get(tuple(np.round(tuple(s.default_value),5)),'f'),tuple(s.default_value)) for s in socks],b=b,skin=m.name.startswith('skin'),eye=m.name.startswith('eye'))
        # last stop before the shader: gain * colour
        g=t.nodes.new('ShaderNodeMix');g.data_type='RGBA';g.blend_type='MULTIPLY';g.inputs[0].default_value=1;src=bc.links[0].from_socket if bc.is_linked else None
        if src:t.links.new(src,g.inputs[6])
        else:
            q=t.nodes.new('ShaderNodeRGB');q.outputs[0].default_value=bc.default_value;t.links.new(q.outputs[0],g.inputs[6]);D_['s']=[(q.outputs[0],D_['s'][0][1],D_['s'][0][2])]
        g.inputs[7].default_value=(1,1,1,1);t.links.new(g.outputs[2],bc);D_['g']=g.inputs[7]
        em=t.nodes.new('ShaderNodeEmission');fl=t.nodes.new('ShaderNodeMix');fl.data_type='RGBA';fl.inputs[0].default_value=0;t.links.new(g.outputs[2],fl.inputs[6]);t.links.new(fl.outputs[2],em.inputs[0]);D_['fl']=fl
        out=next(x for x in t.nodes if x.type=='OUTPUT_MATERIAL');mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=0;t.links.new(b.outputs[0],mx.inputs[1]);al=b.inputs['Alpha'];sh=em.outputs[0]
        if al.is_linked or al.default_value<1:
            tr=t.nodes.new('ShaderNodeBsdfTransparent');m2=t.nodes.new('ShaderNodeMixShader')
            if al.is_linked:t.links.new(al.links[0].from_socket,m2.inputs[0])
            else:m2.inputs[0].default_value=al.default_value
            t.links.new(tr.outputs[0],m2.inputs[1]);t.links.new(em.outputs[0],m2.inputs[2]);sh=m2.outputs[0]
        t.links.new(sh,mx.inputs[2]);t.links.new(mx.outputs[0],out.inputs[0]);D_['mx']=mx.inputs[0];D_['sss']=b.inputs['Subsurface Weight'].default_value;D_['met']=b.inputs['Metallic'].default_value
        D_['sheen']=b.inputs['Sheen Weight'].default_value
        if D_['skin'] or D_['eye']:
            tex=t.nodes.new('ShaderNodeTexImage');D_['tex']=tex
            if D_['eye']:tex.image=img('/tmp/iris.png',True)
            tm=t.nodes.new('ShaderNodeMix');tm.data_type='RGBA';tm.inputs[0].default_value=0;tm.inputs[6].default_value=(0,0,0,1);t.links.new(tex.outputs[0],tm.inputs[7]);t.links.new(tm.outputs[2],fl.inputs[7]);D_['tm']=tm
        oi=t.nodes.new('ShaderNodeObjectInfo');D_['oi']=oi.outputs['Object Index'];pa=t.nodes.new('ShaderNodeAttribute');pa.attribute_name='part';D_['pt']=pa.outputs['Fac']
        if m.name=='jersey':
            at_=t.nodes.new('ShaderNodeAttribute');at_.attribute_name='uvp';D_['uvp']=at_
        PREP[m.name]=D_
def mode(k,mark=None):
    """C colour-neutral light, K shine only, F1 where team colours and skin are, F2 where hair and iris are, T one picture on the skin, U shirt map"""
    prep();flat=k not in('C','K')
    for n,d_ in PREP.items():
        t=bpy.data.materials[n].node_tree;d_['mx'].default_value=1 if flat else 0
        if 'shade' in t.nodes:t.nodes['shade'].inputs[0].default_value=0 if flat else 1
        d_['b'].inputs['Subsurface Weight'].default_value=0 if k=='K' else d_['sss'];d_['b'].inputs['Sheen Weight'].default_value=d_['sheen']
        for s,c,v in d_['s']:
            if not flat:q={'a':(GR,)*3+(1,),'b':(GR,)*3+(1,),'h':(HG,)*3+(1,),'f':v}[c]
            else:q={'F1':{'a':(1,0,0,1),'b':(0,1,0,1)},'F2':{'h':(1,0,0,1)}}.get(k,{}).get(c,(0,0,0,1))
            s.default_value=q
        gain=(1,1,1,1)
        if k=='K':gain=(0,0,0,1) if d_['met']<.5 else (1,1,1,1)
        elif d_['skin'] and k=='C':gain=tuple(.36/SKM/1.0)+(1,)
        d_['g'].default_value=gain;f=d_['fl'].inputs
        solid=None
        if flat:
            if d_['skin']:solid={'F1':(0,0,1,1)}.get(k,(0,0,0,1))
            elif not any(c in 'abh' for _,c,_ in d_['s']):solid=(0,0,0,1)
        for l in list(t.links):
            if l.to_socket==f[7]:t.links.remove(l)
        f[0].default_value=0
        if solid:f[0].default_value=1;f[7].default_value=solid
        if d_['eye'] and k=='F2':d_['tm'].inputs[0].default_value=1;d_['tm'].inputs[7].default_value;f[0].default_value=1;t.links.new(irisg(t,d_),f[7])
        if d_['skin'] and k=='T':d_['tex'].image=img('/home/claude/model3d/v3/marks%d.png'%mark,True);d_['tm'].inputs[0].default_value=1;f[0].default_value=1;t.links.new(d_['tm'].outputs[2],f[7])
        if d_['skin'] and k=='F2':d_['tex'].image=img('/home/claude/model3d/v3/marks5.png',True);d_['tm'].inputs[0].default_value=1;f[0].default_value=1;t.links.new(tint(t,d_),f[7])
        if k=='P':f[0].default_value=1;t.links.new(d_['pt'] if d_['skin'] else d_['oi'],f[7])
        if k=='N':f[0].default_value=1;t.links.new(d_['oi'],f[7])
        if k=='U' and 'uvp' in d_:f[0].default_value=1;t.links.new(d_['uvp'].outputs['Vector'],f[7])
def tint(t,d_):
    if 'lg' not in d_:
        q=t.nodes.new('ShaderNodeMix');q.data_type='RGBA';q.blend_type='MULTIPLY';q.inputs[0].default_value=1;t.links.new(d_['tm'].outputs[2],q.inputs[6]);q.inputs[7].default_value=(0,0,1,1);d_['lg']=q.outputs[2]
    return d_['lg']
def irisg(t,d_):
    if 'ig' not in d_:
        q=t.nodes.new('ShaderNodeMix');q.data_type='RGBA';q.blend_type='MULTIPLY';q.inputs[0].default_value=1;t.links.new(d_['tm'].outputs[2],q.inputs[6]);q.inputs[7].default_value=(0,1,0,1);d_['ig']=q.outputs[2]
    return d_['ig']
def printoff(): # the name and number are drawn by the game
    for l in list(PRN.inputs[0].links):mj.t.links.remove(l)
    PRN.inputs[0].default_value=0
def passes(out,box,scale,n=48,ks=('C','K','F1','F2')):
    o={}
    for k in ks:
        mode(k);o[k]=shot(f'{out}_{k}',box,scale,{'C':n,'K':n//2}.get(k,20 if k!='U' else 1),den=k in 'CK')
    np.savez_compressed(out+'.npz',**{k:v.astype(np.float16) for k,v in o.items()});return o
