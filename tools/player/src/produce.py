exec(open('/home/claude/model3d/v3/build.py').read())
OUT_='/home/claude/model3d/out/';os.makedirs(OUT_,exist_ok=True);printoff()
HB=(347,0,647,300);BB=(430,85,560,235);AB=(400,50,600,300);HS=2.4;FS=FACELIST+['talk'];TMP='/tmp/w_';t0=time.time();LIM=float(sys.argv[1]);cur=[None]
def fc(e):
    if cur[0]!=e:face(e);cur[0]=e
def job(name,box,sc_,fn,n=56,ks=('C','K','F1','F2')):
    f=OUT_+name+'.npz'
    if os.path.exists(f):return
    if time.time()-t0>LIM:sys.exit(0)
    r.use_persistent_data=False;o=fn() or [];p={}
    for q in o:q.pass_index=1
    if o:ks=tuple(ks)+('N',)
    r.use_persistent_data=True
    for k in ks:
        if k[0]=='T':mode('T',int(k[1]))
        else:mode(k)
        p[k]=shot(TMP+k,box,sc_,{'C':n,'K':n//2,'U':1}.get(k,20),den=k in 'CK').astype(np.float16)
    np.savez_compressed(OUT_+'tmp.npz',**p);os.rename(OUT_+'tmp.npz',f);wipe(o);print('done',name,int(time.time()-t0),flush=True)
job('body',None,1,lambda:fc('cool'),72,('C','K','F1','F2','U','T1','T2','T3'))
for e in FS:job('face_'+e,HB,HS,lambda:fc(e),64,('C','K','F1','F2','T4'))
for k in range(1,12):job(f'hair_{k}_0',HB,HS,lambda:(fc('cool'),make_hair(k))[1])
for k in range(0,12):job(f'hair_{k}_1',HB,HS,lambda:(fc('cool'),make_hair(k,1)+hband())[1])
for k in(1,2):job(f'ear_{k}',AB,HS,lambda:(fc('cool'),earring(k))[1],40,('C','K','F1','F2'))
for k in(1,2,3):job(f'glass_{k}',AB,HS,lambda:(fc('cool'),glasses(k))[1],56,('C','K','F1','F2'))
job('chain_1',AB,HS,lambda:(fc('cool'),chain())[1],56,('C','K','F1','F2'))
for e in FS:
    for k in range(1,7):job(f'beard_{e}_{k}',BB,HS,lambda:(fc(e),make_beard(k,VP))[1],48,('C','K','F1','F2'))
open(OUT_+'ALL','w').write('1')
