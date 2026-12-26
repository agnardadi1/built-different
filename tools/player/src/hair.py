# hair, beards and brows: every style is real strands. Design space = the head at rest (x his left, y up, z front, 1 = 10 cm)
eye=J0['eye.L____head'];eyey=eye[1];hd=J0['head____head'];top=v0[used][:,1].max();tx=np.asarray(Image.open(T_('skin_young_african_male.jpg')).convert('L')).astype(float)
mo=(J0['oris05____tail']+J0['oris01____tail'])/2;ch=v0[used][(np.abs(v0[used][:,0])<.05)&(v0[used][:,1]>hd[1]-.9)&(v0[used][:,1]<mo[1])];cy=ch[ch[:,2].argmax(),1]
HM=M[BI['head']][:3,:4];toW=lambda p:p@HM[:,:3].T+HM[:,3]+up;toH=lambda p:(p-up-HM[:,3])@HM[:,:3]
isH=lambda F:sum(W[:,BI[b]] for b in BN if b=='head' or b.startswith(('temporalis','oculi','special','levator','risorius','orbic','oris','jaw')))[F].mean(1)>.5
R_=np.random.default_rng
def roots(mask,count,vp,seed=1):
    """points on the skin: rest place (for the masks), real place and direction"""
    g=R_(seed);F=FV;ok=np.nonzero(mask(v0[F].mean(1),F))[0];a=vp;nn=nrm(a,F);ar=np.linalg.norm(np.cross(a[F[ok,2]]-a[F[ok,0]],a[F[ok,3]]-a[F[ok,1]]),axis=1);k=g.choice(ok,count,p=ar/ar.sum());s,t=g.random((2,count));w=np.stack([(1-s)*(1-t),s*(1-t),s*t,(1-s)*t],1)
    pk=lambda q:(q[F[k]]*w[:,:,None]).sum(1);R0=pk(v0);N0=pk(nn);N0/=np.linalg.norm(N0,axis=1,keepdims=True);u=(UV[FU[k]]*w[:,:,None]).sum(1);lum=tx[np.clip(((1-u[:,1])*2048).astype(int),0,2047),np.clip((u[:,0]*2048).astype(int),0,2047)];return R0,pk(a),N0,lum
def curves(name,pts,rad,mat,taper=.5):
    n,K=pts.shape[:2];h=bpy.data.hair_curves.new(name);h.add_curves([K]*n);h.position_data.foreach_set('vector',bl(pts.reshape(-1,3)).astype(np.float32).ravel());r=h.attributes.new('radius','FLOAT','POINT');r.data.foreach_set('value',(np.linspace(1,taper,K)[None]*(rad if np.ndim(rad)==0 else rad[:,None])*np.ones((n,1))).astype(np.float32).ravel());o=bpy.data.objects.new(name,h);col.objects.link(o);h.materials.append(mat.m);return o
def unit(a):return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def frame(d,g):e1=unit(np.cross(d,g.normal(size=d.shape)));return e1,np.cross(d,e1)
def grow(P,N_,L,K,coil,g,lift=0,bend=None):
    """strands straight out of the skin. coil = (radius, turns per 10 cm)"""
    n=len(P);di=unit(N_+np.array([0,1,0])*lift);e1,e2=frame(di,g);ph=g.random(n)*6.28;tr=coil[1]*(.75+.5*g.random(n));t=np.linspace(0,1,K);p=np.empty((n,K,3))
    for i,q in enumerate(t):
        an=ph+q*L*tr*6.28;r=np.minimum(coil[0],L*.35)*min(1,q*4);p[:,i]=P+di*(L*q)[:,None]+e1*(np.cos(an)*r)[:,None]+e2*(np.sin(an)*r)[:,None]
        if bend is not None:p[:,i]+=bend*(q*q)*L[:,None]
    return p
SC=used[(v0[used][:,1]>hd[1]-1.2)&(np.abs(v0[used][:,0])<1.2)];SP=toH(v1[SC]+up);SN=(nrm(v1,FV)[SC])@HM[:,:3];Stree=cKDTree(SP)
EAR=(np.abs(v0[SC][:,0])>.86)&(v0[SC][:,1]<eyey+.2)&(v0[SC][:,1]>eyey-.75);NE=~EAR;STnoear=cKDTree(SP[NE])
def surf(q,ear=False):
    T,A,B=(Stree,SP,SN) if ear else (STnoear,SP[NE],SN[NE]);ds,ix=T.query(q,k=5);w=1/np.maximum(ds,.01)**2;w/=w.sum(1,keepdims=True);n=unit((B[ix]*w[:,:,None]).sum(1));c=(A[ix]*w[:,:,None]).sum(1);return c,n,((q-c)*n).sum(1)
def flow(P,field,L,K,hg):
    """strands combed along the scalp. hg(t,i)=height over the skin"""
    q=P.copy();out=[q.copy()];st=L/(K-1)
    for i in range(1,K):
        c,n,h=surf(q);d_=field(q,i/(K-1));d_=unit(d_-n*(d_*n).sum(1,keepdims=True));q=q+d_*st[:,None];c,n,h=surf(q);q=q+n*(hg(i/(K-1))-h)[:,None];out.append(q.copy())
    return np.stack(out,1)
def rope(G,rad,per,kind,g,turns=5.):
    """strands around guide lines: twist (2 cords), braid (3 cords), loc (matted)"""
    n,K=G.shape[:2];T=unit(np.gradient(G,axis=1));ref=unit(np.cross(T[:,0],g.normal(size=(n,3))));E1=np.empty_like(G);E1[:,0]=ref
    for i in range(1,K):E1[:,i]=unit(E1[:,i-1]-T[:,i]*(E1[:,i-1]*T[:,i]).sum(1,keepdims=True))
    E2=np.cross(T,E1);s=np.r_[0,1][None]*0;ln=np.concatenate([np.zeros((n,1)),np.cumsum(np.linalg.norm(np.diff(G,axis=1),axis=2),1)],1);rad=np.broadcast_to(rad,n)[:,None];m=per;o=[]
    tp=np.interp(np.linspace(0,1,K),[0,.08,.8,1],[.8,1,1,.45])[None]
    for j in range(m):
        a=g.random((n,1))*6.28;b=np.sqrt(g.random((n,1)))
        if kind=='loc':an=a+ln*turns*(1 if j%2 else -1)*(.4+.6*g.random((n,1)));r=rad*(.80+.24*g.random((n,1)))*tp*(1+.13*np.sin(ln*9+g.random((n,1))*.6+np.arange(n)[:,None]));x,y=np.cos(an)*r,np.sin(an)*r
        else:
            c=j%2;ce=c*math.pi+ln*turns*2*math.pi+np.arange(n)[:,None];rr=rad*tp;an=a+ce*1.5;x=np.cos(ce)*rr*.52+np.cos(an)*rr*.52*b;y=np.sin(ce)*rr*.52+np.sin(an)*rr*.52*b
        o.append(G+E1*x[:,:,None]+E2*y[:,:,None]+g.normal(0,.004,(n,K,3)))
    return np.concatenate(o)
def hang(P,D,L,K,g,stiff,grav=1.,push=.0,rad=.06,steps=90,body=True,start=None,pin=None):
    """a chain per lock: falls, keeps its length, stays outside the head and the shoulders"""
    n=len(P);seg=(L/(K-1))[:,None];q=P[:,None]+D[:,None]*np.linspace(0,1,K)[None,:,None]*L[:,None,None];q=q if start is None else start.copy();old=q.copy();BT=None
    if body:
        k=used[(v1[used][:,1]+up[1]>0)&(v0[used][:,1]<hd[1]-.5)&(v0[used][:,1]>shy-1.5)];jv=CL['jersey_v'] if not WOMAN else np.zeros((0,3));A=np.concatenate([toH(v1[k]+up),toH(jv+up)]);AN=np.concatenate([nrm(v1,FV)[k]]+([nrm(CL['jersey_v'],CL['jersey_f'])] if not WOMAN else []))@HM[:,:3];BT=cKDTree(A)
    for s in range(steps):
        v=(q-old)*.86;old=q.copy();q=q+v;q[:,1:,1]-=.012*grav
        for it in range(6):
            q[:,0]=P
            if pin is None:q[:,1]=P+D*seg*1.0
            else:q[pin]=start[pin]
            for i in range(1,K):d_=q[:,i]-q[:,i-1];l_=np.linalg.norm(d_,axis=1,keepdims=True);c=d_*(1-seg/np.maximum(l_,1e-6));q[:,i]-=c*(.9 if i>1 else 1);q[:,i-1]+=c*(.1 if i>2 else 0)
            for i in range(2,K):q[:,i]+=((2*q[:,i-1]-q[:,i-2])-q[:,i])*stiff*(1-i/K*.6)
        z=q[:,2:].reshape(-1,3);c,nn,h=surf(z,True);k=(h<rad*1.15)&(np.linalg.norm(z-c,axis=1)<.6);z[k]+=nn[k]*(rad*1.15-h[k])[:,None]
        if BT is not None:ds,ix=BT.query(z);h=((z-A[ix])*AN[ix]).sum(1);k=(h<rad)&(ds<.5);z[k]+=AN[ix][k]*(rad-h[k])[:,None]
        if push:
            t=cKDTree(z);pr=t.query_pairs(rad*1.9,output_type='ndarray')
            if len(pr):
                pr=pr[(pr[:,0]//(K-2))!=(pr[:,1]//(K-2))];d_=z[pr[:,0]]-z[pr[:,1]];l_=np.linalg.norm(d_,axis=1,keepdims=True);c=d_/np.maximum(l_,1e-5)*(rad*1.9-l_)*.5*push;np.add.at(z,pr[:,0],c);np.add.at(z,pr[:,1],-c)
        q[:,2:]=z.reshape(n,K-2,3)
    return q
def spread(R,P,Nn,count,seed=3):
    """evenly spaced picks"""
    g=R_(seed);pick=[int(g.integers(len(P)))];d=np.linalg.norm(P-P[pick[0]],axis=1)
    for _ in range(count-1):i=int(d.argmax());pick.append(i);d=np.minimum(d,np.linalg.norm(P-P[i],axis=1))
    return np.array(pick)
def line(R):
    """distance inside the hairline, with clean corners like after the barber"""
    x=np.abs(R[:,0]);y=R[:,1];z=R[:,2];front=y-(eyey+.70+.035*np.cos(x*3.)-.05*np.clip((x-.40)/.35,0,1)**2)+.012*np.sin(x*31)+.010*np.sin(R[:,0]*57);tp=np.where(y>eyey+.80,9,eye[2]-.22-z)
    if WOMAN:front=front+.16*np.clip((x-.30)/.45,0,1)**1.5;tp=np.where(y>eyey+.52,9,eye[2]-.30-z)
    return np.where(z>eye[2]-.95,np.minimum(front,np.minimum(tp,y-(eyey-.05))),np.minimum(9,y-(eyey-.55)))
HMAT={}
def hmat(n,rough=.5,spec=.35):
    if n not in HMAT:HMAT[n]=Mat(n).set(Roughness=rough,Specular_IOR_Level=spec);HMAT[n].b.inputs['Base Color'].default_value=hx(HAIRHEX)
    return HMAT[n]
tl0=lambda R:R[:,1]-(eyey+.60)+(R[:,2]-eye[2])*.10
def make_hair(k,band=0):
    """k = number of the style in the game"""
    g=R_(10+k);O=[]
    if k==0:return O
    smask=lambda c,F:(c[:,1]>eyey-.55)&isH(F)&((c[:,1]>eyey+.55)|(c[:,2]<eye[2]-.10))
    cnt=170000;R,Pw,Nw,lum=roots(smask,cnt,v1,3);P=toH(Pw+up);Nn=Nw@HM[:,:3];ln_=line(R);inb=(np.abs(tl0(R))<.20)&(band>0);ear_=(np.abs(R[:,0])>.875)&(R[:,1]<eyey+.30)&(R[:,1]>eyey-.8)&(R[:,2]>-.35);a=np.where((R[:,2]>.85)&(R[:,1]>eyey+.6)|(R[:,1]>eyey+.86)|WOMAN,1,np.clip((74-lum)/24,0,1))*np.clip(ln_/.07,0,1)*~inb*~ear_;cl=cKDTree(P[g.choice(len(P),1500,replace=False)]);tuft=lambda s,w:g.normal(0,w,(1500,3))[cl.query(P[s])[1]];h=np.clip((R[:,1]-(eyey-.1))/(top-eyey),0,1);hi=~band*0+True if False else np.ones(len(R),bool)
    above=(tl0(R)>.16) if band else hi
    def fuzz(den,L,sel=None,name='fuzz',rad=.00013):
        s=(g.random(len(R))<den*a)&(L>.003)
        if sel is not None:s&=sel
        i=np.nonzero(s)[0];O.append(curves(name,toW(grow(P[i],Nn[i],np.broadcast_to(L,len(R))[i]*(.8+.4*g.random(len(i))),4,(.004,3),g,.1 if k!=1 else .7)),rad,hmat('hair')))
    fade=np.clip(.12+(h-.05)/.30,0,1);TOP=np.clip((h-.46)/.12,0,1)
    if k==1:fuzz(np.clip(.45+h*1.2,0,1),.024+.026*np.clip(h/.5,0,1),rad=.00021)
    elif k in(2,9,4,3,7):
        if k==3:
            C=np.array([0,eyey+.42,.42]);rad=np.array([1.34,1.20,1.30]);d=P-C;l=np.sqrt(((d/rad)**2).sum(1));E_=C+d/l[:,None];s=np.nonzero((g.random(len(R))<a*.95)&above)[0];di=E_-P;L=np.linalg.norm(di,axis=1)*(.88+.13*g.random(len(R))**2);p=grow(P[s],unit(unit(di[s])+g.normal(0,.05,(len(s),3))),L[s]*(1+tuft(s,.030)[:,0]),18,(.034,2.6),g,bend=tuft(s,.06))
            if band:c=p[:,:,1]-(eyey+.60)+(p[:,:,2]-eye[2])*.10;p[:,:,1]+=np.clip(.20-c,0,None)*(np.linspace(0,1,18)[None]>.02)
            O.append(curves('hair',toW(p),.00016,hmat('hair')));fuzz(1,.05,~above|(h<.5))
        elif k==4:
            fuzz(fade,.012+.03*h,h<.60);s=np.nonzero((g.random(len(R))<a)&(h>.50)&above)[0];ed=np.maximum(np.abs(P[s,0])/.86,np.abs(P[s,2]-.62)/1.12);Y=top+.40+.10*(P[s,2]-.6)-.20*np.clip(ed-.55,0,1)**2*3;L=np.clip(Y-P[s,1],.02,None)*(1+tuft(s,.030)[:,0]);o=P[s]*[1,0,0]+(P[s]-[0,0,.62])*[0,0,1];p=grow(P[s],unit(np.array([0,1,0])+o*.12),L*(.93+.09*g.random(len(s))),14,(.034,2.6),g,bend=tuft(s,.075));O.append(curves('hair',toW(p),.00016,hmat('hair')))
        elif k==7:
            fuzz(.42,.010,np.abs(R[:,0])>.24);s=np.nonzero((g.random(len(R))<a)&(np.abs(P[:,0])<.23+.03*np.sin(P[:,2]*9))&above)[0];zz=np.clip((P[s,2]+.5)/2.1,0,1);L=np.interp(zz,[0,.25,.6,.85,1],[.28,.36,.44,.42,.24]);di=unit(Nn[s]*[.10,1,1]+[0,.35,.0]);tgtx=-P[s,0]*.42;p=grow(P[s],di,L*(.80+.20*g.random(len(s)))*(1+tuft(s,.09)[:,0]),14,(.036,2.6),g,bend=np.stack([tgtx/np.maximum(L,.1),0*L,0*L],1)+tuft(s,.16));O.append(curves('hair',toW(p),.00016,hmat('hair')))
        elif k==2:
            fuzz(fade,.012+.03*h,h<.60);i=np.nonzero((a>.5)&(h>.58)&above)[0];c=i[spread(R[i],P[i],Nn[i],135)];nd=unit(Nn[c]+[0,.55,.06]+g.normal(0,.13,(len(c),3)));Lc=.30+.13*g.random(len(c));tip=P[c]+nd*Lc[:,None];s=np.nonzero((g.random(len(R))<a)&(h>.55)&above)[0];_,ci=cKDTree(P[c]).query(P[s]);t=np.linspace(0,1,9);e1,e2=frame(nd,g);A=P[s];p=np.empty((len(s),9,3));ph=np.arctan2(((A-P[c][ci])*e2[ci]).sum(1),((A-P[c][ci])*e1[ci]).sum(1));r0=np.linalg.norm(A-P[c][ci],axis=1);l=g.random(len(s))**.35
            for j,q in enumerate(t):an=ph+q*5.;r=np.minimum(r0,.085)*(1-q*.86)+.006;f=min(1,q*3);p[:,j]=(A*(1-f)+(P[c][ci]+e1[ci]*(np.cos(an)*r)[:,None]+e2[ci]*(np.sin(an)*r)[:,None])*f)+nd[ci]*(Lc[ci]*q*l)[:,None]
            O.append(curves('hair',toW(p),.00016,hmat('hair')))
        else:
            fuzz(fade,.012+.03*h,h<.60);i=np.nonzero((a>.4)&(h>.61)&above)[0];c=i[spread(R[i],P[i],Nn[i],260)];nd=unit(Nn[c]+[0,.25,.12]+g.normal(0,.28,(len(c),3)));Lc=(.34+.16*g.random(len(c)));K=22;t=np.linspace(0,1,K);e1,e2=frame(nd,g);s=np.nonzero((g.random(len(R))<a)&(h>.52)&above)[0];_,ci=cKDTree(P[c]).query(P[s]);p=np.empty((len(s),K,3));tw=g.random(len(c))*6.28;sg=np.where(g.random(len(c))<.5,-1,1);r=.052+.016*g.random(len(c));j1=g.normal(0,.013,(len(s),3))
            for j,q in enumerate(t):an=tw[ci]+sg[ci]*q*11;f=min(1,q*3.5);G=P[c][ci]+nd[ci]*(Lc[ci]*q)[:,None]+np.array([0,-.16,.05])*(q*q);p[:,j]=P[s]*(1-f)+(G+e1[ci]*(np.cos(an)*r[ci])[:,None]+e2[ci]*(np.sin(an)*r[ci])[:,None]+j1*(1+q))*f+nd[ci]*0
            O.append(curves('hair',toW(p),.00016,hmat('hair')))
    elif k in(5,6):
        i=np.nonzero((a>.5)&above&(h>(.44 if k==5 else .16)))[0];n=150 if k==5 else 120;c=i[spread(R[i],P[i],Nn[i],n)];side=np.sign(P[c,0]+g.normal(0,.03,n))
        if k==5:D=unit(Nn[c]*[1,1,1]+[0,.55,.12]+g.normal(0,.12,(n,3)));L=.62+.22*g.random(n);q=hang(P[c],D,L,10,g,.30,.55,.6,.062,60,False);G=q;rr=.062;O.append(curves('hair',toW(rope(rs(G,26),rr,170,'twist',g,3.4)),.00017,hmat('hair'),.8));fuzz(.55,.03);fuzz(fade,.02+.02*h,h<.40)
        else:
            # combed back over the top first, then they fall
            K=26;L=2.45+.45*g.random(n);sd=np.where(np.abs(P[c,0])<.12,np.where(g.random(n)<.5,-1,1),side);lay=.045+.10*g.random(n)
            fr_=np.clip((P[c,2]-.2)/1.3,0,1);st=flow(P[c]+Nn[c]*.02,lambda q,t:np.stack([sd*(.55+.75*t),.10*(t<.1)-.55*t+0*sd,-1.0+.25*t+0*sd],1),L,K,lambda t:lay*min(1,.35+t*5));_,nn_,_=surf(st.reshape(-1,3));ny=nn_[:,1].reshape(n,K);on=np.cumprod(ny>.38,1).astype(bool);on[:,:2]=True
            for i in range(1,K):
                off_=~on[:,i];st[off_,i]=st[off_,i-1]+np.array([0,-1,0])*(L/(K-1))[off_,None]+np.stack([sd*.012,0*sd,0*sd],1)[off_]
            q=hang(P[c],Nn[c],L,K,g,.0,2.2,.35,.060,140,True,st,on);O.append(curves('hair',toW(rope(rs(q,54),.060+.010*g.random(n),190,'loc',g,2.2)),.00017,hmat('hair'),.85));fuzz(.95,.035)
    elif k==12: # shoulder-length ringlets
        i=np.nonzero((a>.5)&above&(h>.08))[0];n=170;c=i[spread(R[i],P[i],Nn[i],n)];side=np.sign(P[c,0]+g.normal(0,.03,n));K=24;L=1.75+.40*g.random(n);sd=np.where(np.abs(P[c,0])<.12,np.where(g.random(n)<.5,-1,1),side);lay=.06+.13*g.random(n)
        st=flow(P[c]+Nn[c]*.02,lambda q,t:np.stack([sd*(.75+.75*t),.25*(t<.1)-.55*t+0*sd,-.75+.35*t+0*sd],1),L,K,lambda t:lay*min(1,.35+t*4));_,nn_,_=surf(st.reshape(-1,3));ny=nn_[:,1].reshape(n,K);on=np.cumprod(ny>.38,1).astype(bool);on[:,:2]=True
        for i in range(1,K):
            off_=~on[:,i];st[off_,i]=st[off_,i-1]+np.array([0,-1,0])*(L/(K-1))[off_,None]+np.stack([sd*.022,0*sd,0*sd],1)[off_]
        q=rs(hang(P[c],Nn[c],L,K,g,.0,3.4,.12,.075,300,True,st,on),70);T_a=unit(np.gradient(q,axis=1));E1=unit(np.cross(T_a,np.array([.3,.1,1.])));E2=np.cross(T_a,E1);ln=np.concatenate([np.zeros((n,1)),np.cumsum(np.linalg.norm(np.diff(q,axis=1),axis=2),1)],1);m=230;ps=[]
        ph=g.random((n,1))*6.28;sg=np.where(g.random((n,1))<.5,-1,1);hr=.062*np.clip(ln/.5,.15,1)
        for j in range(m):
            jt=g.normal(0,1,(n,2))*.024;an=ph+sg*ln*9.5+g.normal(0,.35,(n,1));ps.append(q+E1*((np.cos(an)*hr+jt[:,:1])[...,None])+E2*((np.sin(an)*hr+jt[:,1:])[...,None])+g.normal(0,.004,q.shape))
        O.append(curves('hair',toW(np.concatenate(ps)),.00017,hmat('hair'),.7));fuzz(.95,.035)
    elif k==8:
        from scipy.interpolate import LinearNDInterpolator as LI
        A=np.array([0,eyey-.05]);q=SP[NE];ph=np.arctan2(q[:,0],q[:,1]-A[1]);f_=LI(np.stack([ph,q[:,2]],1),np.hypot(q[:,0],q[:,1]-A[1]));rows=[];z=np.linspace(1.75,-.50,60)
        for p0 in np.linspace(-1.46,1.46,16):
            ph_=p0*(1-.10*np.clip((.6-z)/1.2,0,1));r=f_(np.stack([ph_,z],1));pt=np.stack([np.sin(ph_)*r,A[1]+np.cos(ph_)*r,z],1);pt=pt[~np.isnan(r)];ok=line(pt)>.03
            if band:ok&=~(np.abs(tl0(pt))<.17)
            pt=pt[ok]
            if len(pt)<8:continue
            c_,n_,_=surf(pt);pt=c_+n_*.016;s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pt,axis=0),axis=1))];brk=np.nonzero(np.diff(s_)>.3)[0]
            for sgm in np.split(np.arange(len(pt)),brk+1):
                if len(sgm)<6:continue
                u=s_[sgm]-s_[sgm][0];m=int(u[-1]/.028)+2;v=np.linspace(0,u[-1],m);rows.append((np.stack([np.interp(v,u,pt[sgm][:,j]) for j in range(3)],1),np.stack([np.interp(v,u,n_[sgm][:,j]) for j in range(3)],1),v))
        ctr=np.concatenate([x[0] for x in rows])
        for pt,nn,v in rows:
            T=unit(np.gradient(pt,axis=0));nn=unit(nn);S_=np.cross(T,nn);w=.070*np.interp(v,[0,.22,v[-1]],[.35,1,.95]);per=140;ps=[]
            for s_ in range(3):
                a_=v/.150*2*math.pi/1.0+s_*2*math.pi/3;cx=np.sin(a_)*w*.55;cz=np.sin(2*a_)*w*.20+.008
                th=g.random((per,1))*6.28;b=np.sqrt(g.random((per,1)))*.030*(w/.070)[None]
                ps.append(pt[None]+S_[None]*(cx[None]+np.cos(th)*b)[:,:,None]+nn[None]*(cz[None]+np.sin(th)*b)[:,:,None])
            O.append(curves('hair',toW(np.concatenate(ps)),.00016,hmat('hair'),.9))
        ds,ix=cKDTree(ctr).query(P);dr=ctr[ix]-P;s=np.nonzero((g.random(len(R))<a*.42)&(h>.02))[0];p=P[s][:,None]+dr[s][:,None]*np.linspace(0,.9,6)[None,:,None]+Nn[s][:,None]*(np.sin(np.linspace(0,1,6)*2.6)*.018)[None,:,None];O.append(curves('hair',toW(p),.00010,hmat('hair')))
    elif k==10:
        B=np.array([0,top+.24,.26]);fuzz(fade,.012+.03*h,h<.52);s=np.nonzero((g.random(len(R))<a)&(h>.40)&above)[0];s=s[:60000];A=np.array([0,top-.02,.26]);Ls=np.linalg.norm(P[s]-A,axis=1)*1.10;p=flow(P[s],lambda q,t:A-q,Ls,16,lambda t:.012+.07*math.sin(min(1,t*1.2)*1.57)+.012*np.sin(np.arange(len(s))*2.399));O.append(curves('hair',toW(p),.00015,hmat('sleek',.38,.5)))
        n=42000;u=g.normal(size=(n,3));u=unit(u*[1,.8,1]);ax=unit(g.normal(0,.35,(n,3))+[0,1,.15]);t=np.linspace(0,2.0,18);r=np.array([.36,.29,.33]);e1=unit(np.cross(ax,u));q=np.empty((n,18,3));lay=.80+.22*g.random(n)
        for j,x in enumerate(t):w=u*math.cos(x)+np.cross(ax,u)*math.sin(x)+ax*(ax*u).sum(1,keepdims=True)*(1-math.cos(x));q[:,j]=B+w*r*(lay+.035*np.sin(w[:,1]*7+w[:,0]*5+w[:,2]*4)+.03*np.sin(np.arange(n)%40*.8))[:,None]
        O.append(curves('hair',toW(q),.00016,hmat('sleek',.38,.5),.9))
        n=9000;th=g.random(n)*6.28;ph=g.random(n)*6.28;q=np.stack([np.stack([np.cos(th+x)*(.155+.032*np.cos(ph)),top+.02+.045*np.sin(ph)+0*th,.26+np.sin(th+x)*(.155+.032*np.cos(ph))],1) for x in np.linspace(0,1.2,8)],1);O.append(curves('hair',toW(q),.00016,hmat('hair'),.9))
    elif k==11:
        fuzz(np.clip(fade*1.2,0,1),.03+.08*h,h<.50);s=np.nonzero((g.random(len(R))<a)&(h>.40)&above)[0];s=s[:95000];r=np.clip((P[s,2]-.2)/1.4,0,1);side=np.clip(np.abs(P[s,0])/.7,0,1);m=g.random(len(s));vol=(.10+.20*r*(1-.55*side))*(.35+.65*m)
        wv=.02*np.sin(P[s,0]*38+m*1.5);p=flow(P[s],lambda q,t:np.stack([q[:,0]*.12+wv,.45*(t<.15)+0*q[:,0],0*q[:,0]-1],1),.75+.55*r+.2*m,18,lambda t:.01+vol*math.sin(min(1,.10+t*1.15)*math.pi)**.75*(1-.25*t)+.01*np.sin(P[s,0]*60));O.append(curves('hair',toW(p),.00015,hmat('sleek',.38,.5)))
    return [o for o in O if o]
def rs(q,K):
    """smooth resample of the guide lines"""
    from scipy.interpolate import CubicSpline
    return CubicSpline(np.linspace(0,1,q.shape[1]),q,axis=1)(np.linspace(0,1,K))
def make_beard(k,vp):
    """vp = the posed skin of this face, so the beard moves with the mouth"""
    if k==0:return []
    g=R_(40+k);R,P,Nn,lum=roots(lambda c,F:isH(F)&(c[:,1]<eyey)&(c[:,1]>cy-.75)&(c[:,2]>hd[2]-.15),260000,vp,7);N0=nrm(v0,FV)
    x=np.abs(R[:,0]);y=R[:,1];z=R[:,2];s1=lambda v,lo,hi:np.clip((v-lo)/(hi-lo),0,1);lipd=np.sqrt((x/.31)**2+((y-mo[1])/.12)**2);lip=s1(lipd,1.02,1.22)
    back=mo[2]-z;cheek=mo[1]-.17+np.clip((back-.34)*.98,0,2);under=np.interp(back,[.0,.35,.9,1.5],[cy-.40,cy-.40,cy-.22,cy+.08]);dnf=s1(Nn[:,1],-.93,-.62);jawn=np.minimum(s1(cheek-y,0,.14),s1(y-under,0,.10))*dnf*(z>hd[2]+.18);fd=s1(y,mo[1]+.02,mo[1]+.77);jaw=jawn*(1-.80*fd)
    ms=mo[1]+.225-.13*np.clip((x-.17)/.26,0,1);mu=s1(ms-y,0,.07)*(y>mo[1]-.02)*s1(.47-x,0,.07)*(back<.45);mu*=1-.35*s1(.05-x,0,.05)
    rr=np.sqrt((x/.395)**2+((y-(mo[1]-.08))/.40)**2);ring=np.clip(1-np.abs(rr-1.02)/.24,0,1)**.55*(y<mo[1]+.13)*(back<.75)*dnf;soul=s1(.115-x,0,.07)*s1(mo[1]-.125-y,0,.03)*(y>mo[1]-.36);low=s1(mo[1]-.205-y+.10*s1(x,.12,.32),0,.09)*(back<.9)*dnf*s1(y-under,0,.10)*(z>hd[2]+.18);chin=s1(.40-x,0,.12)*s1(mo[1]-.235-y,0,.07)*s1(y-(cy-.40),0,.10)*dnf*(back<.75);n_=len(R);e=g.random(n_)
    if k==2:den=np.maximum.reduce([mu*.9,jaw,ring*.95,soul*.55,chin,low]);L=.045+.030*e+.055*chin*(1-.5*e)-.020*fd-.018*mu
    elif k==3:den=np.maximum.reduce([mu*.62,jaw*.55,ring*.5,soul*.40,low*.60]);L=.010+.008*e
    elif k==1:den=np.maximum.reduce([mu*.85,ring*.95,soul*.7,chin*s1(.36-x,0,.08)]);L=.035+.022*e
    elif k==4:den=mu*.98;L=.050+.022*e
    elif k==5:st=np.clip(1-np.abs(y-(under+.30-.10*s1(back,.2,1.)))/.12,0,1)**.5*(z>hd[2]+.18)*(1-.55*fd);den=st*.98;L=.030+.014*e
    else:den=np.maximum.reduce([mu*.85,ring*.8*(y<mo[1]+.02),soul*.8,chin*s1(.34-x,0,.10)]);L=.038+.022*e+.36*chin*s1(.30-x,0,.2)*s1(mo[1]-.22-y,0,.1)*(.5+.5*e)
    den=den*lip*(1-s1(x,.84,.89)*(y>mo[1]+.10));s=np.nonzero(g.random(n_)<den*(1 if k!=3 else .8))[0];dn=np.array([0,-1,0.]);D=unit(Nn[s]*.62+dn*(.55 if k!=6 else .8)+(0 if k!=4 else 1)*np.stack([np.sign(P[s,0])*.9,0*s,0*s],1)+g.normal(0,.13,(len(s),3)))
    p=grow(P[s]+up,D,L[s],7 if k!=6 else 12,(.007 if k!=6 else .013,4.5),g,bend=dn*.25+(0 if k!=6 else np.stack([-P[s,0]*1.2,0*s-.2,0*s],1)));return [curves('beard',p,.00011 if k!=3 else .00009,hmat('beard',.6))]
def make_brow(vp):
    g=R_(5);R,P,Nn,lum=roots(lambda c,F:isH(F)&(np.abs(c[:,1]-eyey-.2)<.34)&(c[:,2]>eye[2]-.5),220000,vp,9);x=np.abs(R[:,0]);t=(x-.12)/.50;T=np.clip(t,0,1);c=eyey+.176+.062*np.sin(T*2.25)-.030*T;w=np.interp(t,[0,.15,.55,1],[.050,.060,.047,.020])*(.66 if WOMAN else 1);u=(R[:,1]-c)/w
    den=np.exp(-(np.abs(u)/.80)**2.6)*np.interp(t,[0,.10,.25,.7,1],[.0,.34,.62,.66,.28]);s=np.nonzero((t>0)&(t<1)&(g.random(len(x))<den*.42)&(R[:,2]>eye[2]-.45))[0];sg=np.sign(R[s,0]);T=T[s];upw=np.interp(T,[0,.25,.7,1],[1.3,.55,.05,-.25])-u[s]*.35;T=T;D=unit(Nn[s]*.32+np.stack([sg*np.interp(T,[0,.3,1],[.35,1,1]),upw,0*T],1)+g.normal(0,.10,(len(s),3)));L=(.052+.030*g.random(len(s)))*np.interp(T,[0,.2,1],[.8,1,.75]);return [curves('brow',grow(P[s]+up,D,L,5,(.003,2),g),.000075,hmat('brow',.65))]
