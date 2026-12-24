import json,os,subprocess,numpy as np,glob,shutil
B=json.load(open('batches.json'));SR=24000;OUT='/home/claude/built-different/voice'
shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT)
def ff(args,inp=None): r=subprocess.run(['ffmpeg','-v','error',*args],input=inp,capture_output=True);assert r.returncode==0,r.stderr;return r.stdout
gain={}
import re
for w in {w for w,_ in B}:
    fs=[f'r{i:02d}.mp3' for i,(x,_) in enumerate(B) if x==w];v=[]
    for f in fs:
        e=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;v.append(float(re.findall(r'I:\s+(-[\d.]+) LUFS',e)[-1]))
    gain[w]=min(9,-17-sum(v)/len(v))
print(gain)
idx={'packs':[],'lines':{}};cur=b'';name=None;cnt={};durs=[]
def flush():
    global cur
    if cur: open(f'{OUT}/{name}.mp3','wb').write(cur);idx['packs'].append(name)
    cur=b''
last=None
for i,(w,L) in enumerate(B):
    a=np.frombuffer(ff(['-i',f'r{i:02d}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-']),np.float32)*10**(gain[w]/20);a=np.tanh(a*.95)/.95
    A=json.load(open(f'a{i:02d}.json'));n=len(a)
    for k,x in enumerate(L):
        s,e=A[k];lo=(A[k-1][1]+s)/2 if k else max(0,s-10);hi=(A[k+1][0]+e)/2 if k<len(L)-1 else n/SR*100
        s0=int(max(lo,s-14)*SR/100);e0=int(min(hi,e+24)*SR/100);y=a[s0:e0].copy()
        # trim quiet ends
        h=SR//100;m=len(y)//h;en=20*np.log10(np.sqrt((y[:m*h].reshape(m,h)**2).mean(1))+1e-6);on=np.where(en>-42)[0]
        if len(on): y=y[max(0,on[0]-3)*h:min(m,on[-1]+9)*h]
        f=min(len(y)//4,h*2);y[:f]*=np.linspace(0,1,f);y[-f*2:]*=np.linspace(1,0,f*2)
        mp=ff(['-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','40k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],y.astype(np.float32).tobytes())
        if last!=w or len(cur)+len(mp)>480000:
            flush();cnt[w]=cnt.get(w,0)+1;name=f'{w}-{cnt[w]}';last=w
        idx['lines'][x['k']]=[len(idx['packs']),len(cur),len(mp)];cur+=mp;durs.append((len(y)/SR/max(1,len(x['s'])),len(y)/SR,x['s']))
flush();json.dump(idx,open(f'{OUT}/index.json','w'),separators=(',',':'))
durs.sort();print('fast',durs[:4]);print('slow',durs[-6:]);print(len(idx['lines']),idx['packs'],sum(os.path.getsize(f) for f in glob.glob(OUT+'/*'))/1e6)
