# earrings, glasses, chain, headband, tattoos and eye black
gold=Mat('gold').set(Metallic=1.,Roughness=.18);gold.b.inputs['Base Color'].default_value=hx('#e6b03c')
dia=Mat('diamond').set(Metallic=.6,Roughness=.04);dia.b.inputs['Base Color'].default_value=hx('#f2f6ff')
frm=Mat('frame').set(Roughness=.22,Specular_IOR_Level=.6);frm.b.inputs['Base Color'].default_value=hx('#141416')
clr=Mat('clear').set(Roughness=.02,Alpha=.07,Specular_IOR_Level=1.);clr.b.inputs['Base Color'].default_value=hx('#1a1c20')
drk=Mat('dark').set(Roughness=.04,Alpha=.995,Specular_IOR_Level=.8);drk.b.inputs['Base Color'].default_value=hx('#08090c')
def line_(P,rad,mat,cyc=False,name='x'):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=rad*.1;c.bevel_resolution=3;c.use_fill_caps=True;s=c.splines.new('POLY');s.points.add(len(P)-1);s.use_cyclic_u=cyc;s.use_smooth=True
    for q,p in zip(s.points,bl(P)):q.co=(*p,1)
    o=bpy.data.objects.new(name,c);col.objects.link(o);c.materials.append(mat.m);return o
ev=v0[used];lob=[]
for sg in(1,-1):
    k=(ev[:,0]*sg>.86)&(ev[:,1]>eyey-.9)&(ev[:,1]<eyey-.2);q=ev[k];lob.append(q[q[:,1]<q[:,1].min()+.09].mean(0))
def earring(k):
    O=[]
    if not k:return O
    for sg,l in zip((1,-1),lob):
        if k==1:t=np.linspace(0,2*np.pi,49)[:-1];c=l+[sg*.045,-.10,.02];O.append(line_(toW(np.stack([c[0]+.03*np.sin(t),c[1]+.135*np.cos(t),c[2]+.135*np.sin(t)*.80+0*t],1)+np.stack([sg*.06*np.sin(t),0*t,0*t],1)),.022,gold,True))
        else:
            for m_,r_,off_ in((gold,.036,.030),(dia,.044,.050)):
                bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1 if m_ is dia else 3,radius=r_*.1,location=bl(toW((l+[sg*off_,.06,.03])[None]))[0]);o=bpy.context.object;o.data.materials.append(m_.m);O.append(o)
    return O
def glasses(k):
    O=[]
    if not k:return O
    X0,Y0=eye[0]+.015,eyey-.045;w,h,p=((.335,.255,3.2),(.325,.235,3.4),(.235,.235,2.))[k-1];Zf=lambda x:eye[2]+(.50 if k!=3 else .47)-.34*np.clip(np.abs(x)-.1,0,2)**2;t=np.linspace(0,2*np.pi,65)[:-1]
    ct,st=np.cos(t),np.sin(t);ox=np.sign(ct)*np.abs(ct)**(2/p)*w;oy=np.sign(st)*np.abs(st)**(2/p)*h
    if k==2:oy=np.where(oy<0,oy*(1.0),oy*.86);ox=ox*(1+.10*oy/h)
    for sg in(1,-1):
        x=sg*(X0+ox);y=Y0+oy;P=np.stack([x,y,Zf(x)+.05*(Y0-y)*0],1);O.append(line_(toW(P),(.026,.023,.015)[k-1],frm if k<3 else gold,True))
        rg=np.linspace(0,1,9);G=[np.stack([sg*(X0+ox*q),Y0+oy*q,Zf(sg*(X0+ox*q))-.005],1) for q in rg[1:]];V=np.concatenate([[[sg*X0,Y0,Zf(X0)-.005]]]+G);n=len(t);F=[[0,1+i,1+(i+1)%n] for i in range(n)]+[[1+a*n+i,1+(a+1)*n+i,1+(a+1)*n+(i+1)%n,1+a*n+(i+1)%n] for a in range(7) for i in range(n)];O.append(obj('lens',toW(V),F,mat=drk if k==2 else clr))
        xe=X0+w;a=np.array([sg*xe,Y0+.08,Zf(xe)]);b=np.array([sg*.92,eyey+.07,.60]);m=np.array([sg*.90,Y0+.08,Zf(xe)-.12]);u=np.linspace(0,1,14)[:,None];O.append(line_(toW((1-u)**2*a+2*u*(1-u)*m+u*u*b),(.028,.024,.013)[k-1],frm if k<3 else gold))
    u=np.linspace(-1,1,13);xb=(X0-w);O.append(line_(toW(np.stack([u*xb,Y0+(.05 if k!=3 else .04)+.05*(1-u*u),Zf(xb)+.03*(1-u*u)],1)),(.028,.024,.013)[k-1],frm if k<3 else gold));return O
def chain():
    A=np.concatenate([VP[used]+up,CL['jersey_v']+up]);k=A[:,1]>toW(np.array([[0,hd[1]-2.2,0]]))[0,1]-1.0;A=A[k];c0=skin(np.array([[0,nk[1],nk[2]]]),W[[used[np.argmin(np.abs(v0[used]-nk).sum(1))]]],M)[0]+up
    th=np.linspace(-1.50,1.50,400);x=c0[0]+np.sin(th)*.74;dr=(np.cos(th)+.75)/1.75;y=c0[1]+.20-np.clip(dr,0,1)**1.7*1.28;z=np.empty(len(th));T2=cKDTree(A[:,:2])
    for i in range(len(th)):
        ix=T2.query_ball_point([x[i],y[i]],.10);zz=A[ix][:,2] if ix else np.array([c0[2]]);z[i]=zz.max() if np.cos(th[i])>-.25 else c0[2]+np.cos(th[i])*.8
    ker=np.hanning(31);ker/=ker.sum();z=np.convolve(np.pad(z,15,mode='edge'),ker,'valid')+.045;P=np.stack([x,y,z],1);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];n=int(s[-1]/.072);v=np.linspace(0,s[-1],n);Q=np.stack([np.interp(v,s,P[:,j]) for j in range(3)],1);T=unit(np.gradient(Q,axis=0));N_=unit(np.cross(T,np.cross([0,0,1.],T)));S=np.cross(T,N_);O=[];VV=[];FF=[];a=np.linspace(0,2*np.pi,15)[:-1];b=np.linspace(0,2*np.pi,8)[:-1];nv=0
    for i in range(n):
        e=S[i]*(.80 if i%2 else .55)+N_[i]*(.35 if i%2 else -.75);e/=np.linalg.norm(e);f=np.cross(T[i],e);cc=T[i][None]*np.cos(a)[:,None]*.056+e[None]*np.sin(a)[:,None]*.034;dirr=unit(cc);V=(Q[i]+cc[:,None]+(dirr[:,None]*np.cos(b)[None,:,None]+f[None,None]*np.sin(b)[None,:,None])*.0145).reshape(-1,3);VV.append(V);A_n,B_n=len(a),len(b);FF+=[[nv+p*B_n+q,nv+((p+1)%A_n)*B_n+q,nv+((p+1)%A_n)*B_n+(q+1)%B_n,nv+p*B_n+(q+1)%B_n] for p in range(A_n) for q in range(B_n)];nv+=len(V)
    return [obj('chain',np.concatenate(VV),FF,mat=gold)]
TOPS={'suit':('outfit_male_elegantsuit01',1.,None),'polo':('outfit_male_casualsuit01',1.,None),'blazer':('outfit_male_casualsuit05',.15,None),'blouse':('outfit_female_casualsuit01',0,'#8d2f4a')}
def topwear(n):
    f,sat,flat=TOPS[n];p=Proxy(f,v0);m=Mat('top_'+n).set(Roughness=.82,Sheen_Weight=.15)
    if flat:m.b.inputs['Base Color'].default_value=hx(flat);fabric(m)
    else:
        q=m.n('TexImage',image=img(T_(p.m['material']['diffuse'])));e=m.n('HueSaturation');e.inputs['Saturation'].default_value=sat;m.l(q.outputs[0],e.inputs['Color']);m.l(e.outputs[0],m.b.inputs['Base Color'])
    return [obj('top',skin(p.v,p.w,M)+up,p.fv.reshape(-1,4).tolist(),p.uv,p.fu.reshape(-1,4),m,sub=2)]
def hband():headband();return [OBJ.pop('headband')]
# ---- pictures on the skin, drawn in the skin's own map
def posmap(S=2048):
    f='/home/claude/model3d/v3/posmap.npy'
    if os.path.exists(f):return np.load(f)
    G=np.full((S,S,3),np.nan,np.float32);T=np.concatenate([np.stack([FV[:,[0,1,2]],FU[:,[0,1,2]]],2),np.stack([FV[:,[0,2,3]],FU[:,[0,2,3]]],2)])
    for t in T:
        p=UV[t[:,1]]*[S,-S]+[0,S];x0,y0=np.floor(p.min(0)).astype(int)-1;x1,y1=np.ceil(p.max(0)).astype(int)+2;x0,y0=max(x0,0),max(y0,0);xx,yy=np.meshgrid(np.arange(x0,min(x1,S)),np.arange(y0,min(y1,S)));d_=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        if abs(d_)<1e-9:continue
        a=((p[1,1]-p[2,1])*(xx+.5-p[2,0])+(p[2,0]-p[1,0])*(yy+.5-p[2,1]))/d_;b=((p[2,1]-p[0,1])*(xx+.5-p[2,0])+(p[0,0]-p[2,0])*(yy+.5-p[2,1]))/d_;c=1-a-b;k=(a>-.35)&(b>-.35)&(c>-.35);ins=(a>=0)&(b>=0)&(c>=0);w=(a[...,None]*v0[t[0,0]]+b[...,None]*v0[t[1,0]]+c[...,None]*v0[t[2,0]]);tile=G[yy[:,0][:,None],xx[0]];emp=np.isnan(tile[...,0]);k=(k&emp)|ins;tile[k]=w[k];G[yy[:,0][:,None],xx[0]]=tile
    np.save(f,G);return G
ss_=lambda x,a,b:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def marks():
    f='/home/claude/model3d/v3/marks%d.png'
    if os.path.exists(f%4) and '--marks' not in sys.argv:return
    G=posmap();x,y,z=[np.nan_to_num(G[...,i],nan=99.) for i in range(3)];arm=np.zeros(x.shape);ink=[np.zeros(x.shape) for _ in range(6)];ink[5]=(1-ss_(np.sqrt((np.abs(x)/.30)**2+((y-mo[1])/.115)**2),.80,1.08))*(z>mo[2]-.45)
    X=np.abs(x);u=(X-.375);v=(y-(eyey-.285)-.06*u-.35*u*u);e=.80*(1-ss_(np.abs(u)/.185,.80,1.05))*(1-ss_(np.abs(v)/(.052-.10*u*u),.55,1.05))*(z>eye[2]-.3);ink[4]=e
    n_=np.random.default_rng(2)
    for sg,s_ in((1,'L'),(-1,'R')):
        A,B,C=[J0[k] for k in('upperarm01.%s____head'%s_,'lowerarm01.%s____head'%s_,'wrist.%s____head'%s_)];P=np.stack([x,y,z],2)
        def seg(p,q):d_=q-p;l=np.linalg.norm(d_);d_=d_/l;t=((P-p)@d_)/l;r_=P-p-(t*l)[...,None]*d_;return t,r_,d_,l
        t1,r1,d1,l1=seg(A,B);t2,r2,d2,l2=seg(B,C);far=np.where((t1<1)|(t2<0),np.linalg.norm(r1,axis=2),np.linalg.norm(r2,axis=2));up1=t1<np.clip(1-t2*0,0,1);s=np.where(t1<1.0,t1,1+np.clip(t2,0,2));rr=np.where((t1<1.0)[...,None],r1,r2);dd=np.where((t1<1.0)[...,None],d1,d2)
        fz=np.array([0,0,1.]);e1=fz-dd*(dd@fz)[...,None];e1/=np.linalg.norm(e1,axis=2,keepdims=True);e2=np.cross(dd,e1);th=np.arctan2((rr*e2).sum(2)*sg,(rr*e1).sum(2));ok=(far<1.05)&(x*sg>1.0)&(s>-.12)&(s<2.0);lim=ok*ss_(s,.02,.05)*(1-ss_(s,1.84,1.87))
        L=s*3.0 # about 10 cm units along the arm
        w1=L*1.5+1.1*np.sin(th+L*1.1+sg)+.55*np.sin(2*th-L*2.0);w2=np.sin(th*2+L*1.7)+.6*np.sin(th*3-L*2.6+1);q=np.sin(w1*3.1);wid=.10+.34*ss_(w2,-.4,1.3);lin=ss_(wid-np.abs(q),0,.09);fine_=ss_(.10-np.abs(np.sin(w1*9.3+w2*1.2)),0,.05)*ss_(-w2,.0,.5)*.8;shade=.42*ss_(np.sin(w1*3.1+.9),0,1)*ss_(w2,-.6,.6);ink[1]=np.maximum(ink[1],lim*np.clip(np.maximum(np.maximum(lin,fine_),shade),0,1))
        tr_=np.zeros(x.shape)
        for i,(c0,s0,s1_,wd,sl,cu) in enumerate(((.4,-.05,.62,.62,.9,.7),(1.7,.0,.72,.60,.7,-.8),(-1.2,.05,.60,.55,1.0,.6),(-2.5,.02,.66,.60,.8,-.7),(.9,.52,.98,.20,-.9,.5),(-.9,.55,.96,.20,1.0,-.4),(.3,1.12,1.70,.50,.8,.6),(1.9,1.15,1.62,.46,-.8,.6),(-1.3,1.10,1.66,.48,.9,-.7),(-2.7,1.14,1.60,.44,-.9,.5))):
            f_=np.clip((s-s0)/(s1_-s0),0,1);inn=(s>s0)&(s<s1_);cen=c0+sl*(f_-.5)+cu*np.sin(f_*3.14159);dth=np.angle(np.exp(1j*(th-cen)));W_=wd*np.sin(np.clip(f_,0,1)**.65*3.14159)**1.1;bl_=ss_(W_-np.abs(dth),-.01,.05);cut_=ss_(W_*.34-np.abs(dth+.10*W_),0,.04)*(f_>.28);hook=ss_(.16*np.clip(1-abs(1)*np.abs(f_-.55)*6,0,1)-np.abs(np.angle(np.exp(1j*(th-cen-W_*1.35)))),0,.04);tr_=np.maximum(tr_,inn*np.maximum(bl_*(1-cut_),hook))
        ink[2]=np.maximum(ink[2],ok*tr_)
        bn=np.zeros(x.shape);ring=lambda a,b:ss_(s,a-.006,a)*(1-ss_(s,b,b+.006))
        for a,b in((.30,.335),(.36,.37),(.60,.61),(.635,.67),(1.20,1.24),(1.262,1.272),(1.50,1.51),(1.532,1.572)):bn=np.maximum(bn,ring(a,b))
        zig=lambda a,b,k:ring(a,b)*ss_(((s-a)/(b-a))-np.abs(((th*k/6.2832)%1)-.5)*2,-.04,.04);bn=np.maximum(bn,zig(.39,.485,11));bn=np.maximum(bn,ring(.485,.58)*ss_(np.abs(((th*11/6.2832)%1)-.5)*2-.18-((s-.485)/.095),-.04,.04));bn=np.maximum(bn,zig(1.295,1.375,9));bn=np.maximum(bn,ring(1.40,1.48)*ss_(.30-np.hypot(((th*13/6.2832)%1)-.5,(s-1.44)/.08*.9),0,.05));ink[3]=np.maximum(ink[3],ok*bn)
    for i in range(1,6):
        a=cv2.GaussianBlur((ink[i]*(np.arange(2048)[:,None]<1700)).astype(np.float32),(0,0),.6);cv2.imwrite(f%i,(np.clip(a,0,1)*255).astype(np.uint8))
marks()
