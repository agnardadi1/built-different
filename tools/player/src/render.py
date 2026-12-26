# one camera for everything, so every piece lands on the same pixels
import cv2;os.environ['OPENCV_IO_ENABLE_OPENEXR']='1'
import OpenEXR
VIEW='full';SCX=1
sh_=open('/home/claude/model3d/v3/shoot.py').read();exec(sh_[:sh_.index("r=sc.render;")].replace("elif VIEW=='shoe'","elif 0"))
CW,CH=900,1400 # the whole picture at 1x
r=sc.render;r.engine='CYCLES';sc.cycles.use_denoising=True;sc.cycles.max_bounces=6;r.film_transparent=True;r.use_persistent_data=False
sc.view_settings.look='None';sc.view_settings.view_transform='Raw';sc.sequencer_colorspace_settings.name if 0 else None
try:sc.cycles_curves.shape='RIBBONS'
except Exception as e:print(e)
def shot(out,box=None,scale=1.,n=48,exr=True,den=True):
    """box = x0,y0,x1,y1 in 1x pixels"""
    r.resolution_x=int(CW*scale);r.resolution_y=int(CH*scale);r.resolution_percentage=100;sc.cycles.samples=n;sc.cycles.use_denoising=den;r.use_border=r.use_crop_to_border=box is not None
    if box is not None:r.border_min_x,r.border_max_x=box[0]/CW,box[2]/CW;r.border_min_y,r.border_max_y=1-box[3]/CH,1-box[1]/CH
    r.image_settings.file_format='OPEN_EXR';r.image_settings.color_mode='RGBA';r.image_settings.color_depth='16';r.filepath=out+'.exr'
    t=time.time();
    with Quiet():bpy.ops.render.render(write_still=True)
    print(out,round(time.time()-t,1),flush=True);return read(out+'.exr')
class Quiet:
    def __enter__(s):s.f=os.dup(1);s.n=os.open('/dev/null',os.O_WRONLY);sys.stdout.flush();os.dup2(s.n,1)
    def __exit__(s,*a):sys.stdout.flush();os.dup2(s.f,1);os.close(s.n);os.close(s.f)
def read(f):
    with OpenEXR.File(f) as x:
        c=x.channels();k=list(c)[0]
        if c[k].pixels.ndim==3:a=c[k].pixels
        else:a=np.stack([c[q].pixels for q in 'RGBA'],2)
    return np.asarray(a,np.float32)
def look(a,exp=1.0):
    """linear light -> the picture on screen. The game uses the same curve"""
    c=np.clip(a*exp,0,None);c=c*(1+c*.15)/(1+c*.95)*1.45;return np.clip(c,0,1)**(1/2.2)
def png(a,f,bg='#8a8d90',exp=1.0):
    b=np.array([int(bg[i:i+2],16)/255 for i in(1,3,5)]);al=a[:,:,3:4];im=look(a[:,:,:3]/np.maximum(al,1e-4),exp)*al+b*(1-al);cv2.imwrite(f,(im[:,:,::-1]*255+.5).astype(np.uint8))
def wipe(L):
    for o in L:
        d_=o.data;bpy.data.objects.remove(o)
        if d_ and d_.users==0:
            getattr(bpy.data,{'MESH':'meshes','CURVES':'hair_curves','CURVE':'curves'}[d_.id_type if d_.id_type in('MESH','CURVES','CURVE') else 'MESH']).remove(d_)
    L.clear()
