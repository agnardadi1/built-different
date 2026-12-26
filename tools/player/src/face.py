# five faces, all from the same man. Each is the neutral head plus muscle moves
XE='expression/units/african/'
LR=lambda n,w:{XE+n.replace('*',s):w for s in('left','right')}
FACES={'cool':{},
 'fierce':{**LR('eyebrows-*-down',1.45),**LR('nose-*-elevation',.75),**LR('nose-*-dilatation',.9),**LR('eye-*-slit',.42),'mouth/mouth-angles-up':-1.7,'mouth/mouth-angles-down':.55,XE+'mouth-compression':.75,XE+'mouth-depression-retraction':.12},
 'happy':{**LR('eyebrows-*-up',.25),**LR('eyebrows-*-down',-.30),**LR('eye-*-slit',.05),XE+'mouth-corner-puller':.42,XE+'mouth-upward-retraction':1.15,'mouth/mouth-angles-up':-.3},
 'chill':{**LR('eye-*-closure',.30),**LR('eyebrows-*-up',.22),'mouth/mouth-angles-up':.1,XE+'mouth-corner-puller':.16},
 'game':{**LR('eyebrows-*-down',.65),**LR('nose-*-elevation',.45),**LR('nose-*-dilatation',.5),**LR('eye-*-slit',.15),XE+'mouth-part-later':.85,'mouth/mouth-angles-up':-.9},
 'talk':{XE+'mouth-open':.28}}
if WOMAN:FACES={'cool':{},'happy':{**LR('eyebrows-*-up',.25),**LR('eye-*-slit',.05),XE+'mouth-corner-puller':.42,XE+'mouth-upward-retraction':.9},'fierce':{**LR('eyebrows-*-inner-up',.55),**LR('eyebrows-*-down',.25),'mouth/mouth-angles-up':-.9},'talk':{XE+'mouth-open':.28}}
FACELIST=['cool','fierce','happy','chill','game']
eyem=Mat('eye').set(Roughness=.05,Specular_IOR_Level=.6);eyeT=eyem.n('TexImage',image=img(T_('eyes_grey.png')));eyem.l(eyeT.outputs['Alpha'],eyem.b.inputs['Alpha']);eyem.l(eyeT.outputs[0],eyem.b.inputs['Base Color'])
lashm=Mat('lash').set(Roughness=.7);lt=lashm.n('TexImage',image=img(T_('eyelashes_eyelashes02.png')));lashm.b.inputs['Base Color'].default_value=hx('#0c0806');lm=lashm.n('Math',operation='MULTIPLY');lm.inputs[1].default_value=.55;lashm.l(lt.outputs['Alpha'],lm.inputs[0]);lashm.l(lm.outputs[0],lashm.b.inputs['Alpha'])
teem=Mat('teeth').set(Roughness=.18,Specular_IOR_Level=.5);tt=teem.n('TexImage',image=img(T_('teeth_teeth_base.png')));th_=teem.n('HueSaturation');th_.inputs['Saturation'].default_value=.55;th_.inputs['Value'].default_value=1.15;teem.l(tt.outputs[0],th_.inputs['Color']);teem.l(th_.outputs[0],teem.b.inputs['Base Color'])
tonm=Mat('tongue').set(Roughness=.35);tt=tonm.n('TexImage',image=img(T_('tongue_tongue01.jpg')));tonm.l(tt.outputs[0],tonm.b.inputs['Base Color'])
FACE_O=[];VP=v1
def face(e,extra=None):
    global VP,FACE_O
    wipe(FACE_O)
    v=v0.copy()
    for n,w in {**FACES[e],**(extra or {})}.items():
        for m in ([n] if '/l-' not in n else [n,n.replace('/l-','/r-')]):
            if w:i,d_=tgt(m);v[i]+=d_*w
    VP=skin(v,W,M);L=[obj('body',VP+up,FV[keepf].tolist(),UV,FU[keepf],sk,sub=2)]
    def px_(n,mat):
        p=Proxy(n,v);L.append(obj(n,skin(p.v,p.w,M)+up,p.fv.reshape(-1,4).tolist(),p.uv,p.fu,mat,sub=1))
    px_('eyes_high-poly',eyem);px_('eyelashes_eyelashes02',lashm)
    px_('teeth_teeth_base',teem);px_('tongue_tongue01',tonm)
    L+=make_brow(VP);FACE_O=L;return L
