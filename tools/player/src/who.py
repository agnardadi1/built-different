"""Who he is and how he stands. python: from who import *"""
import sys;sys.path.insert(0,'/home/claude/model3d')
from human import *
from scipy.optimize import least_squares
import os
d=math.radians
X='expression/units/african/'
BODY={'macrodetails/african-male-young':1,'macrodetails/universal-male-young-maxmuscle-averageweight':.80,'macrodetails/universal-male-young-averagemuscle-minweight':.20,'macrodetails/height/male-young-maxmuscle-averageweight-maxheight':.55,'macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions':.6,
 'torso/torso-vshape-incr':.45,'torso/torso-muscle-pectoral-decr':.5,'armslegs/l-lowerarm-muscle-incr':.6,'armslegs/l-upperarm-muscle-incr':.65,'armslegs/l-upperarm-shoulder-muscle-incr':.6,'armslegs/l-lowerleg-muscle-incr':.55,'armslegs/l-upperleg-muscle-incr':.3,'armslegs/l-foot-scale-incr':.25,'armslegs/l-hand-scale-incr':.25,
 'chin/chin-width-incr':.25,'chin/chin-bones-incr':.55,'chin/chin-prominent-incr':.3,'chin/chin-height-incr':.1,'cheek/l-cheek-bones-incr':.45,'cheek/l-cheek-volume-decr':.35,'nose/nose-scale-horiz-decr':.3,'nose/nose-width1-decr':.2,'nose/nose-greek-incr':.15,'mouth/mouth-scale-vert-decr':.08,'mouth/mouth-angles-up':.95,
 'forehead/forehead-scale-vert-decr':.75,'head/head-scale-vert-decr':.15,'head/head-scale-depth-incr':.15,'eyebrows/eyebrows-trans-down':.35,'eyebrows/eyebrows-trans-forward':.15,'eyebrows/eyebrows-angle-up':.35,'eyes/l-eye-height2-decr':.25,'eyes/l-eye-scale-incr':.12,'head/head-fat-decr':.45,'head/head-oval':.2,'neck/neck-scale-horiz-incr':.6,'neck/neck-scale-depth-incr':.3,'neck/neck-scale-vert-decr':.7,
 X+'eyebrows-left-down':.30,X+'eyebrows-right-down':.30,X+'eye-left-slit':.22,X+'eye-right-slit':.22}
WOMAN=bool(os.environ.get('WOMAN'))
if WOMAN:
    BODY={'macrodetails/african-female-young':1,'macrodetails/universal-female-young-averagemuscle-averageweight':1,'macrodetails/height/female-young-averagemuscle-averageweight-maxheight':.35,'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions':.6,
     'head/head-scale-vert-decr':.05,'head/head-oval':.35,'nose/nose-scale-horiz-decr':.25,'mouth/mouth-angles-up':.5,'eyes/l-eye-scale-incr':.15,'cheek/l-cheek-bones-incr':.35,'chin/chin-width-decr':.15,'forehead/forehead-scale-vert-decr':.45,'eyebrows/eyebrows-angle-up':.15}
v0=shape(BODY);used=np.unique(FV);J0=joints(v0)
T0=lambda n,e='head':J0[n+'____'+e]
hipy=T0('upperleg01.L')[1];WY=hipy+.95
HX_=np.abs(v0[used][np.abs(v0[used][:,1]-(hipy+.5))<.3][:,0]);HX_=HX_[HX_<2.3].max()
P={'jaw':Rx(d(-1.6)),'spine04':Rz(d(-2)),'spine03':Ry(d(-4))@Rz(d(-1)),'spine01':Rz(d(2)),'clavicle.L':Rz(d(-4)),'clavicle.R':Rz(d(3)),'neck01':Ry(d(-5))@Rx(d(2)),'neck03':Ry(d(-4)),'head':Ry(d(-6))@Rx(d(5))@Rz(d(-2))}
BALL=np.array([-(HX_+1.36),hipy+1.25,.42]);BR=1.21
def E(a):return Ry(a[1])@Rx(a[0])@Rz(a[2])
def tr(M,b,q):A=M[BI[b]];return A[:3,:3]@q+A[:3,3]
def palm(M,s):
    k=[tr(M,f'finger{f}-1.{s}',T0(f'finger{f}-1.{s}')) for f in(2,3,4,5)];w=tr(M,'wrist.'+s,T0('wrist.'+s));c=np.mean(k,0)*.62+w*.38;n=np.cross(k[3]-w,k[0]-w);n/=np.linalg.norm(n);return c,(-n if s=='R' else n),(k[1]-w)/np.linalg.norm(k[1]-w)
RD=np.array([-.50,-.30,.82]);RD/=np.linalg.norm(RD)
def setR(a):
    q=dict(P);q['upperarm01.R']=E(a[:3]);q['lowerarm01.R']=E([a[3],a[4],0]);q['lowerarm02.R']=axis(T0('wrist.R')-T0('lowerarm01.R'),a[5]);q['wrist.R']=E(a[6:9]);return q
def fr(a):
    M,_=pose(v0,setR(a));c,n,f=palm(M,'R');el=tr(M,'lowerarm01.R',T0('lowerarm01.R'));w=tr(M,'wrist.R',T0('wrist.R'));mid=(el+w)/2
    return np.r_[(c-(BALL+RD*(BR+.17)))*3,(n+RD)*1.6,(np.linalg.norm(mid-BALL)-(BR+.42))*1.2,(el-np.array([-HX_-2.0,hipy+2.9,-.9]))*.35,a*np.r_[.1,.1,.1,.1,.1,.35,.5,.5,.5]]
def leg(s,ank,yaw):
    def st(a):
        q=dict(P);q['upperleg01.'+s]=E(a[:3]);q['lowerleg01.'+s]=Rx(a[3]);q['foot.'+s]=E(a[4:7]);return q
    def f(a):
        M,_=pose(v0,st(a));A=M[BI['foot.'+s]];return np.r_[(tr(M,'foot.'+s,T0('foot.'+s))-ank)*4,(A[:3,:3]-Ry(yaw)).ravel()*2,a*.12,min(a[3],0)*3]
    r=least_squares(f,[-.1,0,0,.2,-.1,0,0]);return st(r.x),r
def curl(P,s,a,th,spread=0):
    pn=np.cross(T0('finger2-1.'+s)-T0('wrist.'+s),T0('finger5-1.'+s)-T0('wrist.'+s));pn/=np.linalg.norm(pn)
    if s=='L':pn=-pn
    for f in(2,3,4,5):
        for k in(1,2,3):
            q=T0(f'finger{f}-{k}.{s}','tail')-T0(f'finger{f}-{k}.{s}');R=axis(np.cross(q,pn),a[k-1]*(1+.10*(f-3)))
            if k==1 and spread:R=axis(pn,(f-3.4)*spread*(1 if s=='R' else -1))@R
            P[f'finger{f}-{k}.{s}']=R
    for k in(2,3):
        q=T0(f'finger1-{k}.{s}','tail')-T0(f'finger1-{k}.{s}');P[f'finger1-{k}.{s}']=axis(np.cross(q,np.cross(q,T0('finger5-1.'+s)-T0('finger2-1.'+s))),th)
C='/home/claude/model3d/v3/pose.npy'
if os.path.exists(C):P=np.load(C,allow_pickle=True).item()
else:
    best=min((least_squares(fr,s0) for s0 in([.2,.3,-.2,-.8,.6,0,0,0,0],[0,-.3,.1,-1,.2,0,0,0,0],[.5,.5,.3,-.6,1,.3,0,0,0])),key=lambda r:r.cost);print('arm',best.cost);P=setR(best.x)
    LA,r1=leg('L',T0('foot.L')*[0,1,0]+[1.75,.16,.95],d(20));P=LA;RA,r2=leg('R',T0('foot.R')*[0,1,0]+[-1.55,.16,-.55],d(-26));P=RA;print('legs',r1.cost,r2.cost)
    def setL(a):
        q=dict(P);q['upperarm01.L']=E(a[:3]);q['lowerarm01.L']=E([a[3],a[4],0]);q['lowerarm02.L']=axis(T0('wrist.L')-T0('lowerarm01.L'),a[5]);q['wrist.L']=E(a[6:9]);return q
    def fl_(a):
        M,_=pose(v0,setL(a));c,n,f=palm(M,'L');w=tr(M,'wrist.L',T0('wrist.L'));sh=tr(M,'upperarm01.L',T0('upperarm01.L'));el=tr(M,'lowerarm01.L',T0('lowerarm01.L'));T=np.array([sh[0]+.95,0,sh[2]+.55]);nn=np.array([-.85,.05,-.5]);nn/=np.linalg.norm(nn);fd=np.array([-.08,-1,.22]);fd/=np.linalg.norm(fd)
        return np.r_[(w-T)[[0,2]]*2,(el-sh-np.array([.75,-2.55,-.35]))*1.0,(n-nn)*1.2,(f-fd)*1.0,a*np.r_[.1,.1,.1,.1,.1,.3,.5,.5,.5]]
    b=min((least_squares(fl_,s0) for s0 in([.1,0,-.45,.5,0,0,0,0,0],[.1,.3,-.45,.5,-.4,.6,0,0,0],[.1,-.3,-.45,.4,.4,-.6,0,0,0])),key=lambda r:r.cost);print('left',b.cost,b.x.round(2));P=setL(b.x)
    curl(P,'L',[.55,.70,.45],.45)
    # every finger of the right hand closes by itself until it lies on the ball
    pn=np.cross(T0('finger2-1.R')-T0('wrist.R'),T0('finger5-1.R')-T0('wrist.R'));pn/=np.linalg.norm(pn)
    def fing(f,x,q):
        for k in(1,2,3):
            u=T0(f'finger{f}-{k}.R','tail')-T0(f'finger{f}-{k}.R');R=axis(np.cross(u,pn),x[k-1])
            if k==1:R=axis(pn,(f-3.5)*.075-(.05 if f==2 else 0)*-1)@R
            q[f'finger{f}-{k}.R']=R
        return q
    for f in(2,3,4,5):
        def res(x):
            M,_=pose(v0,fing(f,x,dict(P)));o=[np.linalg.norm(tr(M,f'finger{f}-{k}.R',T0(f'finger{f}-{k}.R','tail'))-BALL)-(BR+g_) for k,g_ in((1,.11),(2,.09),(3,.045))];return np.r_[np.array(o)*3,(x-np.array([.30,.42,.34]))*.22]
        r=least_squares(res,[.3,.4,.3],bounds=([-.4,.08,.10],[1.4,1.5,1.2]));print('finger',f,r.x.round(2),r.fun[:3].round(2));fing(f,r.x,P)
    def res(x):
        q=dict(P);u0=np.cross(T0('finger5-1.R')-T0('finger2-1.R'),pn)
        for k in(2,3):
            u=T0(f'finger1-{k}.R','tail')-T0(f'finger1-{k}.R');q[f'finger1-{k}.R']=axis(np.cross(u,np.cross(u,T0('finger5-1.R')-T0('finger2-1.R'))),x[0])
        M,_=pose(v0,q);res.q=q;return [np.linalg.norm(tr(M,'finger1-3.R',T0('finger1-3.R','tail'))-BALL)-(BR+.08),(x[0]-.1)*.1]
    r=least_squares(res,[.1],bounds=([-.8],[1.]));res(r.x);P=res.q;print('thumb',r.x);np.save(C,P)
