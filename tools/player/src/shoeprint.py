# our own sneaker, drawn flat in the shoe's map: masks for team colours, a height map and soft shading
import cairocffi as cairo,numpy as np,cv2,math
S=2048;K=S/1024
def layer(fn,w=None):
    s=cairo.ImageSurface(cairo.FORMAT_A8,S,S);c=cairo.Context(s);c.scale(K,K);c.set_line_join(cairo.LINE_JOIN_ROUND);c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_source_rgba(1,1,1,1)
    for m in(0,1):
        c.save()
        if m:c.translate(1026,0);c.scale(-1,1)
        fn(c);c.restore()
    s.flush();return np.frombuffer(s.get_data(),np.uint8).reshape(S,s.get_stride())[:,:S]/255.
def path(c,P,close=False):
    P=np.array(P,float);n=len(P);c.move_to(*P[0])
    for i in range(n if close else n-1):
        a,b,d,e=P[(i-1)%n if close or i else 0],P[i],P[(i+1)%n],P[(i+2)%n if close or i+2<n else n-1];c.curve_to(*(b+(d-a)/6),*(d-(e-b)/6),*d)
edge=[(20,330),(95,520),(170,680),(255,830),(345,950),(430,1000),(513,1016)]
def mud(c):c.set_line_width(118);path(c,edge);c.stroke()
def toe(c):path(c,[(350,870),(430,850),(513,842),(513,1030),(300,1030),(290,930)],True);c.fill()
def stay(c):path(c,[(352,520),(418,540),(447,640),(462,740),(478,800),(462,835),(424,815),(398,720),(372,620),(340,560)],True);c.fill()
def tongue(c):path(c,[(440,470),(513,462),(513,808),(480,800),(455,690),(430,560)],True);c.fill()
def lining(c):path(c,[(250,250),(513,250),(513,470),(430,480),(345,470),(290,400),(262,330)],True);c.fill()
def swoop(c):path(c,[(118,372),(165,455),(235,560),(318,662),(392,742),(330,742),(236,672),(160,570),(105,450)],True);c.fill()
def swoop2(c):c.set_line_width(9);path(c,[(150,372),(200,455),(268,548),(345,632),(405,700)]);c.stroke()
def heel(c):path(c,[(0,300),(120,300),(128,380),(112,470),(60,470),(0,420)],True);c.fill()
def collar(c):c.set_line_width(34);path(c,[(120,300),(245,290),(276,380),(330,462),(420,500),(513,500)]);c.stroke()
Y=np.linspace(566,786,7)
def eyel(c):
    for y in Y:x=np.interp(y,[560,790],[424,466]);c.arc(x,y,6,0,7);c.fill()
def laces(c):
    c.set_line_width(19)
    for i,y in enumerate(Y):x=np.interp(y,[560,790],[424,466]);c.move_to(x,y);c.curve_to(x+30,y-9,480,y-5,513,y-3+0*i);c.stroke()
def stitch(c):
    c.set_line_width(2);c.set_dash([5,4])
    path(c,[(345,560),(377,622),(403,722),(428,812),(462,828)]);c.stroke();path(c,[(352,878),(430,858),(513,850)]);c.stroke();path(c,[(112,375),(158,460),(228,566),(312,668),(384,738)]);c.stroke()
L={f.__name__:layer(f) for f in(mud,toe,stay,tongue,lining,swoop,swoop2,heel,collar,eyel,laces,stitch)};G=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
inv=lambda *a:np.prod([1-L[x] for x in a],0)
B=np.maximum.reduce([L['mud'],L['stay'],L['collar'],L['swoop2']])*inv('lining','laces');A=np.maximum.reduce([L['heel'],L['swoop'],L['tongue']])*inv('mud','collar','laces','lining')*(1-L['stay'])
yy,xx=np.mgrid[:S,:S]/K;mesh=np.clip(np.sin(xx*.95+yy*.0)*np.sin(yy*.95+np.floor(xx*.95/np.pi)*0)*1.6,0,1)**2
flat=np.clip(L['mud']+L['toe']+L['stay']+L['heel']+L['swoop']+L['laces']+L['collar'],0,1)
H=.30*G(L['toe'],2)+.34*G(L['mud'],2.2)+.42*G(L['stay'],2.2)+.22*G(L['swoop'],2)+.25*G(L['heel'],3)+.5*G(L['collar'],9)-.30*G(L['eyel'],1.2)-.12*L['stitch']-.16*mesh*(1-flat)
la=L['laces'];dist=cv2.distanceTransform((la>.5).astype(np.uint8),cv2.DIST_L2,5)/(9.5*K);H=np.maximum(H,(la>.3)*(.35+.85*np.sqrt(np.clip(1-(1-np.clip(dist,0,1))**2,0,1))+.05*np.sin((xx+yy)*2.2)))
sh=1-.55*np.clip(G(la,9)-la*1.0,0,1)-.35*np.clip(G(L['stay'],6)-L['stay'],0,1)-.25*np.clip(G(L['mud'],5)-L['mud'],0,1)-.22*mesh*(1-flat)-.45*L['eyel']*(1-la)-.18*L['stitch']-.55*L['lining'];sh=np.clip(sh,.12,1)
T='/home/claude/model3d/v3/'
for n,a in(('shA',A),('shB',B),('shH',G(np.clip(H/1.3+.12,0,1),.8)),('shS',sh)):cv2.imwrite(T+n+'.png',(np.clip(a,0,1)*(65535 if n=='shH' else 255)).astype(np.uint16 if n=='shH' else np.uint8))
