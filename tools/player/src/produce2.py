exec(open('/home/claude/model3d/v3/build.py').read())
s_=open('/home/claude/model3d/v3/produce.py').read();exec(s_[:s_.index("job('body'")])
if not WOMAN:
    print('EYEW',list(eyeW))
    def parts_():
        fc('cool');b=FACE_O[0];c=v0[FV[keepf]].mean(1);w=lambda A:A[FV[keepf]].mean(1);pt=np.where(c[:,1]>nk[1]+.1,1,4);pt=np.where(np.hypot(c[:,0],0)<1.2,np.where(c[:,1]>shy-1.6,1,pt),pt);pt=np.where((AR+AL)[FV[keepf]].mean(1)>.35,np.where(c[:,0]<0,2,3),pt);pt=np.where(c[:,1]<hipy,6,pt);pt=np.where(c[:,1]<J0['foot.L____head'][1]+.4,7,pt)
        # shoulder skin goes with its arm, the chest inside the collar with the head
        pt=np.where((pt==4)|((pt==1)&(np.abs(c[:,0])>1.25)),np.where(c[:,0]<0,2,3),pt)
        a=b.data.attributes.new('part','FLOAT','FACE');a.data.foreach_set('value',pt.astype(np.float32)/10)
        for o in bpy.data.objects:
            n=o.name.split('.')[0];o.pass_index={'jersey':4,'shorts':5,'cord':5,'ball':2,'seam':2,'wristband':3}.get(n,1 if o in FACE_O else 7 if n in('shoe',) or n.startswith(('sock','mids','out')) else 0)
    def pj(name,box,sc_):
        f=OUT_+name+'.npz'
        if os.path.exists(f):return
        parts_();mode('P');a=shot(TMP+'P',box,sc_,1,den=False);np.savez_compressed(f,P=np.round(a[:,:,0]*(1 if a[:,:,0].max()>1.5 else 10)).astype(np.uint8),raw=a[:,:,:1])
        for o in bpy.data.objects:o.pass_index=0
    r.filter_size=.01;pj('parts_body',None,1);pj('parts_head',HB,HS);r.filter_size=1.5
    job('face_fierce',HB,HS,lambda:fc('fierce'),64,('C','K','F1','F2','T4'))
    for k in(1,2,3):job(f'glass_{k}',AB,HS,lambda:(fc('cool'),glasses(k))[1],56,('C','K','F1','F2'))
    job('chain_1',AB,HS,lambda:(fc('cool'),chain())[1],56)
    for k in range(1,7):job(f'beard_fierce_{k}',BB,HS,lambda:(fc('fierce'),make_beard(k,VP))[1],48)
    cc_=v0[FV].mean(1);keepf=~((cc_[:,1]<nk[1]-.75)|((np.abs(cc_[:,0])>.85)&(cc_[:,1]<nk[1]+.30))|((np.abs(cc_[:,0])>.62)&(cc_[:,1]<nk[1]-.35)));j=OBJ.pop('jersey');wipe([j]);cur[0]=None
    for t_ in('suit','polo'):job('top_'+t_,HB,HS,lambda:(fc('cool'),topwear(t_))[1],56)
    open(OUT_+'ALL2','w').write('1')
else:
    import json;z_=json.load(open('/tmp/cam.json'));cam.location=Vector(z_['l'])+Vector((np.array(eyeW)-np.array(z_['e'])).tolist());cam.rotation_euler=z_['r'];cam.data.lens=z_['f'];
    cc_=v0[FV].mean(1);keepf=~((cc_[:,1]<nk[1]-.75)|((np.abs(cc_[:,0])>.85)&(cc_[:,1]<nk[1]+.30))|((np.abs(cc_[:,0])>.62)&(cc_[:,1]<nk[1]-.35)))
    wipe([OBJ.pop('jersey')]);cur[0]=None
    for e in('cool','happy','fierce','talk'):job('w_face_'+e,HB,HS,lambda:fc(e),64)
    for k in(10,12,6):job(f'w_hair_{k}_0',HB,HS,lambda:(fc('cool'),make_hair(k))[1])
    for t_ in('blazer','blouse'):job('w_top_'+t_,HB,HS,lambda:(fc('cool'),topwear(t_))[1],56)
    job('w_ear_2',AB,HS,lambda:(fc('cool'),earring(2))[1],40);job('w_glass_3',AB,HS,lambda:(fc('cool'),glasses(3))[1],56)
    open(OUT_+'ALLW','w').write('1')
