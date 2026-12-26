from scipy.spatial import cKDTree
from PIL import Image,ImageDraw,ImageFont
T_=lambda n:D+'textures/'+n
AL,AR=[sum(W[:,BI[b+s]] for b in('upperarm01.','upperarm02.','lowerarm01.','lowerarm02.','wrist.')+tuple(q for q in(f'finger{i}-{j}.' for i in range(1,6) for j in(1,2,3)))+tuple(f'metacarpal{i}.' for i in range(1,5))) for s in'LR']
eye=J0['eye.L____head'];eyey=eye[1];hd=J0['head____head']
# ---------------- a fine copy of the body at rest, used as pattern paper
def fine(lv=2):
    o=obj('fine',v0,FV.tolist());a=o.data.attributes.new('arm','FLOAT','POINT');a.data.foreach_set('value',(AL+AR).astype(np.float32));hh=o.data.attributes.new('hd','FLOAT','POINT');hw=np.zeros(N,np.float32)
    for b in BN:
        if b.startswith(('head','jaw','special','orbic','oris','levator','temporalis','risorius','oculi','eye')):hw+=W[:,BI[b]]
    hh.data.foreach_set('value',hw);q=o.modifiers.new('s','SUBSURF');q.levels=lv;e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();c=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',c);c=c.reshape(-1,3)*10
    F=np.empty(len(m.loops),int);m.loops.foreach_get('vertex_index',F);at=[]
    for k in('arm','hd'):
        t=np.empty(len(m.vertices),np.float32);m.attributes[k].data.foreach_get('value',t);at.append(t)
    e.to_mesh_clear();bpy.data.objects.remove(o);return np.stack([c[:,0],c[:,2],-c[:,1]],1).astype(float),F.reshape(-1,4),at[0],at[1]
fv,ff,farm,fhd=fine();CV,CF,CA,_=fine(1)
def coarse(on):
    global fv,ff,farm
    if on:coarse.k=(fv,ff,farm);fv,ff,farm=CV,CF,CA
    else:fv,ff,farm=coarse.k
def cut(g,keep=None,relax=6,snap=5):
    """the part of the body where g>0, with a clean edge"""
    G=g(fv);fc=G[ff].mean(1)>0
    if keep is not None:fc&=keep[ff].mean(1)>.5
    F=ff[fc];u,inv=np.unique(F,return_inverse=True);p=fv[u].copy();F=inv.reshape(-1,4)
    # biggest piece only
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    e=np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]);c=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(p),)*2),False)[1];big=np.bincount(c).argmax();F=F[c[F[:,0]]==big];u2,inv=np.unique(F,return_inverse=True);p=p[u2];F=inv.reshape(-1,4)
    e=np.sort(np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]),1);E,n=np.unique(e,axis=0,return_counts=True);bd=E[n==1];b=np.unique(bd)
    nb=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(p),)*2).tocsr();dg=np.asarray(nb.sum(1)).ravel()
    bb=coo_matrix((np.ones(2*len(bd)),(np.r_[bd[:,0],bd[:,1]],np.r_[bd[:,1],bd[:,0]])),shape=(len(p),)*2).tocsr();bdg=np.maximum(np.asarray(bb.sum(1)).ravel(),1)
    isb=np.zeros(len(p),bool);isb[b]=True
    for k in range(snap):
        q=p[b];h=1e-3;g0=g(q);gr=np.stack([(g(q+h*np.eye(3)[i])-g0)/h for i in range(3)],1);st=np.clip(g0,-.12,.12)[:,None]*gr/np.maximum((gr**2).sum(1),1e-3)[:,None];p[b]-=st*.8;p[b]=p[b]*.5+(bb@p)[b]/bdg[b][:,None]*.5
        a=(nb@p)/dg[:,None];p[~isb]=p[~isb]*.6+a[~isb]*.4
    for k in range(relax):a=(nb@p)/dg[:,None];p[~isb]=p[~isb]*.4+a[~isb]*.6
    return p,F,isb,nb,dg
def finer(F,*A):
    """one level more detail for a piece of cloth"""
    out=[]
    for p in A:
        o=obj('q',p,F.tolist());q=o.modifiers.new('s','SUBSURF');q.levels=1;e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();c=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',c);c=c.reshape(-1,3)*10;G=np.empty(len(m.loops),int);m.loops.foreach_get('vertex_index',G);e.to_mesh_clear();bpy.data.objects.remove(o);out.append(np.stack([c[:,0],c[:,2],-c[:,1]],1).astype(float))
    return G.reshape(-1,4),*out
def even(p,F,size):
    """the same surface with evenly sized triangles, so the cloth folds the same way everywhere"""
    import gpytoolbox as gp
    T=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]);V_,T_=gp.remesh_botsch(p.astype(np.float64),T.astype(np.int32),14,size,True);u,inv=np.unique(T_,return_inverse=True);return V_[u],inv.reshape(-1,3).astype(int)
def trim(p,F,g,it=14):
    """cut an even sheet along g=0 and make the edge smooth"""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    def pick(F,k):u,inv=np.unique(F[k],return_inverse=True);return u,inv.reshape(-1,3)
    u,F=pick(F,g(p)[F].mean(1)>0);p=p[u]
    for _ in range(3): # no single triangles hanging on the edge
        e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);E_,ix,n=np.unique(e,axis=0,return_inverse=True,return_counts=True);b=(n[ix.ravel()]==1).reshape(3,-1).sum(0);u,F=pick(F,b<2);p=p[u]
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);c=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(p),)*2),False)[1];u,F=pick(F,c[F[:,0]]==np.bincount(c).argmax());p=p[u]
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);E_,n=np.unique(e,axis=0,return_counts=True);bd=E_[n==1];A=lambda E:coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(p),)*2).tocsr();N1,N2=A(bd),A(E_);d1,d2=np.maximum(np.asarray(N1.sum(1)).ravel(),1),np.asarray(N2.sum(1)).ravel();isb=np.zeros(len(p),bool);isb[bd]=True;b=np.nonzero(isb)[0]
    for _ in range(it):
        q=p[b];h=1e-3;g0=g(q);gr=np.stack([(g(q+h*np.eye(3)[i])-g0)/h for i in range(3)],1);p[b]-=(np.clip(g0,-.1,.1)/np.maximum((gr**2).sum(1),1e-3))[:,None]*gr*.7;m=(N1@p)/d1[:,None];p[b]=p[b]*.4+m[b]*.6;a=(N2@p)/d2[:,None];p[~isb]=p[~isb]*.6+a[~isb]*.4
    return p,F
def links(F,n):
    from scipy.sparse import coo_matrix
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);E_,c=np.unique(e,axis=0,return_counts=True);A=lambda E:coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr();b=np.zeros(n,bool);b[E_[c==1]]=True;return A(E_),A(E_[c==1]),b
def calm(p,F,it,w=1.,edge=0):
    """take tiny crinkles out, keep the big folds; edge = extra smoothing along the seams"""
    A,B,b=links(F,len(p));da=np.asarray(A.sum(1)).ravel();db=np.maximum(np.asarray(B.sum(1)).ravel(),1);w=np.broadcast_to(w,len(p))[:,None];p=p.copy();i=~b
    for _ in range(edge):
        q=(B@p)/db[:,None];p[b]=p[b]*.5+q[b]*.5
    for k in range(it*2):
        d=(A@p)/da[:,None]-p;f=.5 if k%2==0 else -.505;p[i]+=(d*f*w)[i]
    if edge:
        for _ in range(4):q=(A@p)/da[:,None];near=(A@b.astype(float)>0)&i;p[near]=q[near]
    return p
def nrm(p,F):
    if F.shape[1]==3:
        n=np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]]);o=np.zeros_like(p)
        for i in range(3):np.add.at(o,F[:,i],n)
        return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-9)
    n=np.cross(p[F[:,2]]-p[F[:,0]],p[F[:,3]]-p[F[:,1]]);o=np.zeros_like(p)
    for i in range(4):np.add.at(o,F[:,i],n)
    return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-9)
body_tree=cKDTree(v0[used])
def follow(p,k=6):
    ds,ix=body_tree.query(p,k=k);w=1/np.maximum(ds,1e-3)**2;w/=w.sum(1,keepdims=True);return (W[used[ix]]*w[:,:,None]).sum(1)
def attr(o,n,a):
    if a.ndim==2:x=o.data.attributes.new(n,'FLOAT_VECTOR','POINT');x.data.foreach_set('vector',a.astype(np.float32).ravel())
    else:x=o.data.attributes.new(n,'FLOAT','POINT');x.data.foreach_set('value',a.astype(np.float32))
hipy=J0['upperleg01.L____head'][1];kny=J0['lowerleg01.L____head'][1];shx,shy,_=J0['upperarm01.L____head'];nk=J0['neck01____head'];WY=hipy+.95
zc=lambda y:np.interp(y,[hipy,shy],[J0['spine05____head'][2],J0['upperarm01.L____head'][2]])
def g_neck(p):
    f=1/(1+np.exp(-(p[:,2]-(nk[2]+.25))*6));ry=.62*(1-f)+1.42*f;return (np.sqrt((p[:,0]/.86)**2+(np.minimum(p[:,1]-(nk[1]+.42),0)/ry)**2)-1)*.95
def g_arm(p):x=np.abs(p[:,0]);return (np.sqrt(((x-(shx+.44))/.93)**2+((p[:,1]-(shy-.50))/1.45)**2)-1)*.95
g_j=lambda p:np.minimum(np.minimum(g_neck(p),g_arm(p)),p[:,1]-WY)
HEM=kny+.72
g_s=lambda p:np.minimum(WY+.42-p[:,1],p[:,1]-HEM)
CLOTH={}
def cloth():
    f='/home/claude/model3d/v3/cloth.npz'
    # the body moving from the pattern pose to the real one
    keys=[0,.25,.5,.75,1];B=[skin(v0,W,BONES(t)) for t in keys];hold=FV
    mats=[BONES(t) for t in keys]
    def anim(o,L):
        o.shape_key_add(name='Basis')
        for i,x in enumerate(L):
            if not i:continue
            k=o.shape_key_add(name=str(i));k.data.foreach_set('co',bl(x).astype(np.float32).ravel());
            for fr,val in(((i-1)*9+1,0),(i*9+1,1),((i+1)*9+1,0)):
                if fr>37:continue
                k.value=val;k.keyframe_insert('value',frame=fr)
        for fc in (o.data.shape_keys.animation_data.action.fcurves if hasattr(o.data.shape_keys.animation_data.action,'fcurves') else [c for l in o.data.shape_keys.animation_data.action.layers for s in l.strips for b in s.channelbags for c in b.fcurves]):
            for kp in fc.keyframe_points:kp.interpolation='LINEAR'
    fc0=v0[FV].mean(1);kf=(fc0[:,1]<nk[1]+.6)&(fc0[:,1]>kny-1.5)&(np.minimum(np.abs(W[FV[:,0]]@np.array([1. if b.startswith(('finger','metac','wrist','lowerarm02')) else 0 for b in BN])),1)<.5);bo=obj('col',B[0],FV[kf].tolist());anim(bo,B);bo.modifiers.new('c','COLLISION');bo.collision.thickness_outer=.004;bo.collision.thickness_inner=.02;bo.collision.cloth_friction=5
    coarse(True)
    # jersey
    p,F,isb,nb,dg=cut(lambda q:g_j(q)+.26,((farm<.62)&(fv[:,1]<shy+.95)).astype(float),relax=70);p,F=trim(*even(p,F,.080),g_j);n=nrm(p,F);r=p.copy();ax=np.stack([0*p[:,0],p[:,1],zc(p[:,1])],1);out=p-ax;yc=shy-1.75;th=np.arctan2(out[:,0],out[:,2]);rad=np.hypot(out[:,0],out[:,2]);ck=np.abs(p[:,1]-yc)<.22;tr_=np.linspace(-np.pi,np.pi,73)[:-1];kk=np.exp(-(np.angle(np.exp(1j*(tr_[:,None]-th[ck][None])))/.16)**2);rr0=(kk*rad[ck]).sum(1)/kk.sum(1);rc=np.interp(th,np.r_[tr_-2*np.pi,tr_,tr_+2*np.pi],np.r_[rr0,rr0,rr0]);tt_=np.clip((yc-p[:,1])/(yc-WY),0,1);tk=np.clip((p[:,1]-WY-.12)/.55,0,1);want=np.maximum(rad,rc*(1-.10*tt_));newr=rad+(want-rad)*np.clip(tt_*6,0,1)*tk;p=p+n*(.05+.07*tk*np.clip((shy+.25-p[:,1])/.6,0,1))[:,None]+out*[1,0,1]*((newr/np.maximum(rad,1e-6)-1))[:,None];p=calm(p,F,10,tk)
    # shorts
    p2,F2,isb2,nb2,dg2=cut(g_s,(farm<.3).astype(float),relax=16);p2,F2=trim(*even(p2,F2,.095),lambda q:g_s(q)-.05);n2=nrm(p2,F2);r2=p2.copy();sd=np.sign(p2[:,0]);t2=np.clip((hipy+.2-p2[:,1])/(hipy-HEM),0,1);s_=np.clip((hipy+.2-p2[:,1])/(hipy+.2-kny),0,1)[:,None];hL=J0['upperleg01.L____head']*(1-s_)+J0['lowerleg01.L____head']*s_;hR=J0['upperleg01.R____head']*(1-s_)+J0['lowerleg01.R____head']*s_;ax2=np.where(sd[:,None]>0,hL,hR);o2=(p2-ax2)*[1,0,1];inn=np.clip(-o2[:,0]*sd/np.maximum(np.linalg.norm(o2,axis=1),1e-6),0,1);p2=p2+n2*(.16+.08*t2)[:,None]+o2*((.16+.44*t2)*(1-.72*inn))[:,None]
    coarse(False);print('cloth verts',len(p),len(p2),'jersey top',p[:,1].max(),'shoulder',shy,'verts up',(r[:,1]>shy+.3).sum());res={}
    for nm,pp,FF,pin,rr in(('jersey',p,F,np.maximum(np.clip((WY+.25-r[:,1])/.25,0,1),.9*(r[:,1]>shy+.30)),r),('shorts',p2,F2,np.clip((r2[:,1]-(WY+.12))/.2,0,1),r2)):
        w=follow(rr);o=obj(nm,pp,FF.tolist());anim(o,[skin(pp,w,m) for m in mats]);g=o.vertex_groups.new(name='pin')
        for i in np.nonzero(pin>.02)[0]:g.add([int(i)],float(pin[i]),'REPLACE')
        c=o.modifiers.new('cl','CLOTH');s=c.settings;s.quality=5;s.mass=.06;s.tension_stiffness=s.compression_stiffness=9;s.shear_stiffness=3;s.bending_stiffness=.09 if nm=='jersey' else .12;s.tension_damping=s.compression_damping=6;s.air_damping=1.2;s.vertex_group_mass='pin';s.pin_stiffness=1;s.shrink_min=-.016
        c.collision_settings.distance_min=.004;c.collision_settings.collision_quality=2;c.collision_settings.use_self_collision=nm=='shorts';c.collision_settings.self_distance_min=.003;c.point_cache.frame_end=60;res[nm]=(o,FF,rr)
    import time;t0=time.time()
    for fr in range(1,56):
        sc.frame_set(fr)
        if fr%9==1:print('frame',fr,round(time.time()-t0,1),flush=True)
    out={}
    for nm,(o,FF,rr) in res.items():
        c=co(o)*10;out[nm+'_v']=np.stack([c[:,0],c[:,2],-c[:,1]],1);out[nm+'_f']=FF;out[nm+'_r']=rr;bpy.data.objects.remove(o)
    bpy.data.objects.remove(bo);sc.frame_set(1);np.savez(f,**out)
if not os.path.exists('/home/claude/model3d/v3/cloth.npz') or '--sim' in sys.argv:cloth()
CL=np.load('/home/claude/model3d/v3/cloth.npz')
# ---------------- shirt print
def printed():
    I=Image.new('RGBA',(1400,1600),(0,0,0,0));dr=ImageDraw.Draw(I);f=ImageFont.truetype('word.ttf',205);t='HORNETS';w=dr.textlength(t,font=f);x=700-w/2
    dr.text((700,400),t,font=f,fill='white',stroke_width=9,stroke_fill=PURP,anchor='mm');f=ImageFont.truetype('num.ttf',760);dr.text((700,850),'7',font=f,fill='white',stroke_width=16,stroke_fill=PURP,anchor='mm');I.save('/tmp/print.png')
printed()
def fabric(m,sc_=900,st=.12):
    n=m.n('TexNoise',_Scale=60.,_Detail=3.);w=m.n('TexVoronoi',_Scale=float(sc_));tc=m.n('TexCoord');m.l(tc.outputs['Object'],w.inputs['Vector']);m.l(tc.outputs['Object'],n.inputs['Vector']);b=m.n('Bump');b.inputs['Strength'].default_value=st;b.inputs['Distance'].default_value=.0006;m.l(w.outputs['Distance'],b.inputs['Height']);m.l(b.outputs[0],m.b.inputs['Normal']);m.set(Roughness=.62,Sheen_Weight=.25,Sheen_Roughness=.4)
def band(m,at,lo,hi,a,b):
    """colour b where lo<attribute<hi, else a"""
    x=m.n('Attribute',attribute_name=at);c=m.n('Math',operation='COMPARE');mid=(lo+hi)/2;m.l(x.outputs['Fac'],c.inputs[0]);c.inputs[1].default_value=mid;c.inputs[2].default_value=(hi-lo)/2;q=m.n('Mix',data_type='RGBA');m.l(c.outputs[0],q.inputs[0])
    for k,s in((6,a),(7,b)):
        if hasattr(s,'is_output'):m.l(s,q.inputs[k])
        else:q.inputs[k].default_value=hx(s)
    return q.outputs[2]
mj=Mat('jersey');at=mj.n('Attribute',attribute_name='uvp');im=mj.n('TexImage',image=img('/tmp/print.png'),extension='CLIP');mj.l(at.outputs['Vector'],im.inputs['Vector']);PRN=mx=mj.n('Mix',data_type='RGBA');mx.inputs[6].default_value=hx(TEAL);mj.l(im.outputs['Color'],mx.inputs[7]);mj.l(im.outputs['Alpha'],mx.inputs[0]);c=mx.outputs[2]
c=band(mj,'side',.0,.34,c,PURP);c=band(mj,'side',.34,.40,c,WHITE)
for e in('en','ea'):c=band(mj,e,.12,.17,c,WHITE);c=band(mj,e,-9,.12,c,PURP)
mj.l(c,mj.b.inputs['Base Color']);fabric(mj)
ms=Mat('shorts');c=band(ms,'side',0,.62,TEAL,PURP);c=band(ms,'side',.62,.72,c,WHITE);c=band(ms,'hem',-9,.12,c,PURP);c=band(ms,'hem',.12,.18,c,WHITE);c=band(ms,'wst',-9,.42,c,PURP);ms.l(c,ms.b.inputs['Base Color']);fabric(ms)
def dress(nm,mat):
    p,F,r=CL[nm+'_v'],CL[nm+'_f'],CL[nm+'_r'];p=calm(p,F,4 if nm=='jersey' else 5,1.,10 if nm=='jersey' else 3)
    o=obj(nm,p+up,F.tolist(),mat=mat);x,y,z=r.T
    if nm=='jersey':
        fr=z>zc(y);attr(o,'uvp',np.stack([np.where(fr,x/3.2+.5,-9),(y-(shy-3.84))/3.66,0*x],1));attr(o,'en',g_neck(r));attr(o,'ea',g_arm(r));attr(o,'side',np.abs(z-zc(y)-.05)+np.where(np.abs(x)<1,9,0)+np.clip(y-(shy-1.75),0,9)*3)
    else:attr(o,'side',np.abs(z-.05)*np.where(np.abs(x)>1.62,1,99));attr(o,'hem',y-HEM);attr(o,'wst',WY+.42-y)
    q=o.modifiers.new('t','SOLIDIFY');q.thickness=.0035;q.offset=1;q=o.modifiers.new('s','SUBSURF');q.levels=0;q.render_levels=1;return o
OBJ={'jersey':dress('jersey',mj),'shorts':dress('shorts',ms)}
# ---------------- skin
sk=Mat('skin');t=sk.n('TexImage',image=img(T_('skin_young_african_female_bare.jpg' if WOMAN else 'skin_bald.png')));hs=sk.n('HueSaturation');sat,val={'real':(1.0,1.55),'mid':(1.12,1.75),'bold':(1.05,2.3)}[STYLE];hs.inputs['Saturation'].default_value=sat;hs.inputs['Value'].default_value=val;sk.l(t.outputs[0],hs.inputs['Color']);sk.l(hs.outputs[0],sk.b.inputs['Base Color'])
tc=sk.n('TexCoord');v_=sk.n('TexVoronoi',_Scale=520.);n_=sk.n('TexNoise',_Scale=90.,_Detail=6.);sk.l(tc.outputs['Object'],v_.inputs['Vector']);sk.l(tc.outputs['Object'],n_.inputs['Vector']);ad=sk.n('Math',operation='ADD');sk.l(v_.outputs['Distance'],ad.inputs[0]);sk.l(n_.outputs[0],ad.inputs[1]);bp=sk.n('Bump');bp.inputs['Strength'].default_value={'real':.28,'mid':.08,'bold':0}[STYLE];bp.inputs['Distance'].default_value=.0009;sk.l(ad.outputs[0],bp.inputs['Height']);sk.l(bp.outputs[0],sk.b.inputs['Normal'])
rr=sk.n('MapRange');rr.inputs['To Min'].default_value=.40;rr.inputs['To Max'].default_value=.62;sk.l(n_.outputs[0],rr.inputs['Value']);sk.l(rr.outputs[0],sk.b.inputs['Roughness']);sk.set(Coat_Weight=.06,Coat_Roughness=.35,Subsurface_Weight=.16,Subsurface_Radius=(.012,.004,.002),Subsurface_Scale=1.0,Specular_IOR_Level={'real':.38,'mid':.26,'bold':.2}[STYLE])
hidden=set()
SH=Proxy('shoes_shoes06',v0);dele=np.zeros(N,bool);dele[SH.dele]=True
fcen=v0[FV].mean(1);inside=(g_s(fcen)>1.1)&(np.abs(fcen[:,0])<3)|((g_j(fcen)>.28)&(fcen[:,1]<shy+.7)&((AL+AR)[FV].mean(1)<.3));keepf=~dele[FV].all(1)&~inside
HX=None
# ---------------- shoes and socks
from scipy.spatial import ConvexHull
from scipy.interpolate import LinearNDInterpolator
FOOT_Y=v0[used][:,1].min()
def lofts(n,rings,cap,mat,b,sub=2):
    k=len(rings[0]);V=np.concatenate(rings);F=[[a*k+i,a*k+(i+1)%k,(a+1)*k+(i+1)%k,(a+1)*k+i] for a in range(len(rings)-1) for i in range(k)]+[list(range(k))[::-1],[(len(rings)-1)*k+i for i in range(k)]];Mb=M[BI[b]];o=obj(n,V@Mb[:3,:3].T+Mb[:3,3]+up,F,mat=mat,sub=sub);OBJ[n]=o;return o
up_=Mat('upper')
def region(m,lims,a,b):
    """colour b where every attribute is inside its limits"""
    f=None
    for at,lo,hi in lims:
        x=m.n('Attribute',attribute_name=at);c=m.n('Math',operation='COMPARE');m.l(x.outputs['Fac'],c.inputs[0]);c.inputs[1].default_value=(lo+hi)/2;c.inputs[2].default_value=(hi-lo)/2
        if f is None:f=c.outputs[0]
        else:q=m.n('Math',operation='MULTIPLY');m.l(f,q.inputs[0]);m.l(c.outputs[0],q.inputs[1]);f=q.outputs[0]
    q=m.n('Mix',data_type='RGBA');m.l(f,q.inputs[0])
    for k,s_ in((6,a),(7,b)):
        if hasattr(s_,'is_output'):m.l(s_,q.inputs[k])
        else:q.inputs[k].default_value=hx(s_)
    return q.outputs[2]
V3='/home/claude/model3d/v3/'
def tex_(m,f,non=True):
    q=m.n('TexImage',image=img(V3+f,non));return q.outputs[0]
c=WHITE
for f_,h_ in(('shB.png',PURP),('shA.png',TEAL)):
    q=up_.n('Mix',data_type='RGBA');up_.l(tex_(up_,f_),q.inputs[0])
    if hasattr(c,'is_output'):up_.l(c,q.inputs[6])
    else:q.inputs[6].default_value=hx(c)
    q.inputs[7].default_value=hx(h_);c=q.outputs[2]
q=up_.n('Mix',data_type='RGBA',blend_type='MULTIPLY');q.name='shade';q.inputs[0].default_value=1;up_.l(c,q.inputs[6]);up_.l(tex_(up_,'shS.png'),q.inputs[7]);up_.l(q.outputs[2],up_.b.inputs['Base Color'])
q=up_.n('Bump');q.inputs['Strength'].default_value=1.;q.inputs['Distance'].default_value=.0045;up_.l(tex_(up_,'shH.png'),q.inputs['Height']);up_.l(q.outputs[0],up_.b.inputs['Normal']);up_.set(Roughness=.45)
mid_=Mat('midsole').set(Roughness=.55);mid_.b.inputs['Base Color'].default_value=hx('#f6f6f3');out_=Mat('outsole').set(Roughness=.6);out_.b.inputs['Base Color'].default_value=hx('#b9793f');lace_=Mat('lace').set(Roughness=.8);lace_.b.inputs['Base Color'].default_value=hx('#ffffff')
SH=Proxy('shoes_shoes06',v0);g0=SH.v[:,1].min();sv=SH.v.copy();shoe=sv[:,1]-g0<1.45;LIFT=.0
for sg,sd_ in((1,'L'),(-1,'R')):
    k=(np.sign(sv[:,0])==sg)&shoe;c_=sv[k].mean(0);sv[k]=c_+(sv[k]-c_)*[.98,1.05,1.0]
o,_=None,None
p=SH;q=skin(sv,p.w,M);ff_=p.fv.reshape(-1,4);keep=(SH.v[ff_][:,:,1].mean(1)-g0)<1.55
o=obj('shoe',q+up,ff_[keep].tolist(),SH.uv,SH.fu.reshape(-1,4)[keep],mat=up_,sub=2);OBJ['shoe']=o;hh=sv[:,1]-sv[:,1].min();PZ=np.zeros(len(sv));PA=PZ+9;PH=PZ+9;PD=PZ+9;PW=PZ*0
for sg,sd_ in((1,'L'),(-1,'R')):
    k=(np.sign(sv[:,0])==sg)&shoe;P_=sv[k];z0,z1=P_[:,2].min(),P_[:,2].max();zz=(sv[:,2]-z0)/(z1-z0);kk=np.sign(sv[:,0])==sg
    a_=J0[f'foot.{sd_}____head'][0];sw=np.abs(sv[:,0]-a_)
    PZ[kk]=(zz-hh*.03)[kk];PA[kk]=(zz-.33+.10*hh)[kk];PD[kk]=(hh-(.50+(.74-zz)*1.55))[kk];PW[kk]=sw[kk];PH[kk]=(hh-.10*np.sin(np.clip((zz-.55)/.45,0,1)*3.14159)+.0*zz)[kk]
    lowp=P_[P_[:,1]-sv[:,1].min()<.45][:,[0,2]];hu=lowp[ConvexHull(lowp).vertices];sg_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[hu,hu[:1]],axis=0),axis=1))];t=np.linspace(0,sg_[-1],72,endpoint=False);ring=np.stack([np.interp(t,sg_,np.r_[hu[:,i],hu[:1,i]]) for i in(0,1)],1)
    for _ in range(5):ring=(ring+np.roll(ring,1,0)+np.roll(ring,-1,0))/3
    cc=ring.mean(0);b0=sv[:,1].min()-.10;mk=lambda y,s_,e=0:np.stack([cc[0]+(ring[:,0]-cc[0])*s_,b0+y+e*np.clip((ring[:,1]-z0)/(z1-z0)-.72,0,1)**2*2.2,cc[1]+(ring[:,1]-cc[1])*(1+(s_-1)*.5)],1)
    w_=1.05;lofts('out'+sd_,[mk(0,w_*.95,1.2),mk(.02,w_,1.2),mk(.12,w_*1.005,1.2),mk(.13,w_*.98,1.2)],1,out_,'foot.'+sd_,1);lofts('mids'+sd_,[mk(.10,w_*.98,1.2),mk(.13,w_*1.02,1.2),mk(.23,w_*1.03,1.05),mk(.31,w_*1.0,.95),mk(.335,w_*.95,.9)],1,mid_,'foot.'+sd_,1)
attr(o,'pz',PZ);attr(o,'pa',PA);attr(o,'pd',PD);attr(o,'pw',PW);attr(o,'ph',PH)
sock=Mat('sock').set(Roughness=.8);c=band(sock,'hy',1.18,1.27,'#ecebe6',PURP);c=band(sock,'hy',1.31,1.40,c,TEAL);sock.l(c,sock.b.inputs['Base Color']);fabric(sock,300,.3)
an=J0['foot.L____head'][1]
def tube(nm,g,keep,off_,mat,sub=1,rel=8):
    p,F,_,_,_=cut(g,keep,relax=rel);n=nrm(p,F);w=follow(p);o=globals().__setitem__('HBTL',tl(p)) if nm=='headband' else None;o=obj(nm,skin(p+n*(off_(p) if callable(off_) else off_),w,M)+up,F.tolist(),mat=mat);attr(o,'hy',p[:,1]-an);q=o.modifiers.new('t','SOLIDIFY');q.thickness=.004;q.offset=1;o.modifiers.new('s','SUBSURF').render_levels=sub;OBJ[nm]=o
for s,sg in(('L',1),('R',-1)):tube('sock'+s,lambda p,sg=sg:np.minimum(an+1.62-p[:,1],p[:,1]-(an-.2)),(fv[:,0]*sg>0).astype(float),.05,sock.m)
cl_=Mat('collar').set(Roughness=.75);cl_.b.inputs['Base Color'].default_value=hx(PURP);fabric(cl_,420,.35)
SV,SF=CL['shorts_v'],CL['shorts_r'];fw=np.nonzero(SF[:,2]>.5)[0];ft=cKDTree(SF[fw])
def on_shorts(x,y):
    q=SF[fw];i_=np.argmin((q[:,0]-x)**2+(q[:,1]-y)**2);return SV[fw[i_]]
for sg in(1,-1):
    pt=np.array([on_shorts(sg*.05,WY+.20),on_shorts(sg*.11,WY+.02),on_shorts(sg*.13,WY-.35),on_shorts(sg*.10,WY-.80)])+up+[0,0,.10];cu=bpy.data.curves.new('cord','CURVE');cu.dimensions='3D';cu.bevel_depth=.0024;sp_=cu.splines.new('NURBS');sp_.points.add(3);sp_.use_endpoint_u=True;sp_.order_u=3
    for m_,qq in enumerate(bl(pt)):sp_.points[m_].co=(*qq,1)
    oo=bpy.data.objects.new('cord',cu);col.objects.link(oo);cu.materials.append(lace_.m)
# ---------------- headband and wristband
tb=Mat('hband').set(Roughness=.85);c=band(tb,'tl',-.045,.045,TEAL,PURP);tb.l(c,tb.b.inputs['Base Color']);fabric(tb,420,.5)
wb=Mat('band').set(Roughness=.85);wb.b.inputs['Base Color'].default_value=hx('#f2f2ef');fabric(wb,420,.5)
by=eyey+.60;tl=lambda p:p[:,1]-by-(p[:,2]-eye[2])*-.10
def headband():tube('headband',lambda p:.145-np.abs(tl(p)),(fhd>.5).astype(float),lambda p:(.050-.038*np.clip(-tl(p)/.12,-.3,1))[:,None],tb.m,2,40);attr(OBJ['headband'],'tl',HBTL)
wr=J0['wrist.L____head'];el=J0['lowerarm01.L____head'];dr_=(wr-el)/np.linalg.norm(wr-el);tube('wristband',lambda p:.30-np.abs((p-wr)@dr_+.62),((fv[:,0]>0)&(farm>.5)).astype(float),.05,wb.m)
# ---------------- ball
Mw=M[BI['wrist.R']];TR=lambda q:Mw[:3,:3]@q+Mw[:3,3]
pc=np.mean([TR(J0[f'finger{f}-1.R____head']) for f in(2,3,4,5)],0)*.75+TR(J0['wrist.R____head'])*.25;a_=TR(J0['finger2-1.R____head'])-TR(J0['wrist.R____head']);b_=TR(J0['finger5-1.R____head'])-TR(J0['wrist.R____head']);pn=np.cross(b_,a_);pn/=np.linalg.norm(pn)
pn=-pn
BC=pc+pn*1.36+up;bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=.121,location=bl(BC[None])[0]);bo=bpy.context.object;bo.data.polygons.foreach_set('use_smooth',[True]*len(bo.data.polygons));bm=Mat('ball').set(Roughness=.55);bm.b.inputs['Base Color'].default_value=hx('#c4561c');vo=bm.n('TexVoronoi',_Scale=260.);tc=bm.n('TexCoord');bm.l(tc.outputs['Object'],vo.inputs['Vector']);bp=bm.n('Bump');bp.inputs['Strength'].default_value=.5;bp.inputs['Distance'].default_value=.0012;bp.invert=True;bm.l(vo.outputs['Distance'],bp.inputs['Height']);bm.l(bp.outputs[0],bm.b.inputs['Normal']);bo.data.materials.append(bm.m);OBJ['ball']=bo
sm=Mat('seam').set(Roughness=.7);sm.b.inputs['Base Color'].default_value=hx('#15100d')
def seam(f):
    c=bpy.data.curves.new('seam','CURVE');c.dimensions='3D';c.bevel_depth=.0021;s=c.splines.new('POLY');s.points.add(127)
    for i in range(128):q=Vector(f(i/128*2*math.pi)).normalized()*.1207;s.points[i].co=(*q,1)
    s.use_cyclic_u=True;o=bpy.data.objects.new('seam',c);col.objects.link(o);o.parent=bo;c.materials.append(sm.m);OBJ.setdefault('seams',[]).append(o)
seam(lambda a:(math.cos(a),math.sin(a),0));seam(lambda a:(0,math.cos(a),math.sin(a)))
for s in(1,-1):seam(lambda a,s=s:(s*(.62+.22*math.cos(2*a)),.78*math.cos(a),.78*math.sin(a)))
bo.rotation_euler=(.5,.35,.4)
