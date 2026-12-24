import json,re,sys,os,glob
import numpy as np, pocketsphinx as ps
from cut import load,B
mp=ps.get_model_path()
D=set(l.split()[0] for l in open(mp+'/en-us/cmudict-en-us.dict'))
NUM={'35':'thirty five','27':'twenty seven','1987':'nineteen eighty seven','1994':'nineteen ninety four','65':'sixty five','150000':'one hundred fifty thousand dollars'}
def words(s):
    s=s.replace('$150,000','150000').replace('’',"'").replace('-',' ').lower();o=[]
    for t in re.findall(r"[a-z']+|\d+",s):
        t=t.strip("'")
        if not t: continue
        o+= (NUM[t] if t in NUM else t).split()
    return o
if __name__=='__main__':
    oov={}
    for w,L in B:
        for x in L:
            for t in words(x['s']):
                if t not in D: oov[t]=oov.get(t,0)+1
    print(oov)
    PR={'closeouts':'K L OW Z AW T S',"shoulder's":'SH OW L D ER Z','fiving':'F AY V IH NG','scrimmages':'S K R IH M IH JH IH Z','layups':'L EY AH P S','podcasts':'P AA D K AE S T S','refs':'R EH F S','pranked':'P R AE NG K T','annoyingly':'AH N OY IH NG L IY','dunkers':'D AH NG K ER Z','layup':'L EY AH P','mvp':'EH M V IY P IY'}
    tot=bad=0
    for i,(w,L) in enumerate(B):
        f=f'r{i:02d}.mp3'
        if not os.path.exists(f) or os.path.exists(f'a{i:02d}.json') and '-f' not in sys.argv: continue
        a=load(f);S=json.load(open(f's{i:02d}.json'));W=[words(x['s']) for x in L]
        d=ps.Decoder(ps.Config(hmm=mp+'/en-us/en-us',dict=mp+'/en-us/cmudict-en-us.dict',lm=None,beam=1e-80,wbeam=1e-60,pbeam=1e-80,loglevel='FATAL',samprate=16000))
        for k,v in PR.items(): d.add_word(k,v,False)
        d.add_word('zzz','SIL',True)
        d.set_align_text(' '.join(t for x in W for t in x))
        d.start_utt();d.process_raw(a.tobytes(),full_utt=True);d.end_utt()
        sg=[(re.sub(r'\(\d+\)$','',s.word),s.start_frame,s.end_frame) for s in (d.seg() or [])];sg=[s for s in sg if s[0] not in('<s>','</s>','<sil>','[NOISE]','[SPEECH]') and s[0][0]!='<']
        flat=[t for x in W for t in x]
        if [s[0] for s in sg]!=flat: print(f,'ALIGN FAIL',len(sg),len(flat));continue
        p=0;A=[];miss=[]
        for k,x in enumerate(W):
            s,e=sg[p][1],sg[p+len(x)-1][2];p+=len(x);A.append((s,e));tot+=1
            if s<S[k][0]-12 or e>S[k][1]+12 or s>S[k][0]+45 or e<S[k][1]-45: miss.append((k,(s,e),tuple(S[k]),L[k]['s'][:40]))
        bad+=len(miss);json.dump(A,open(f'a{i:02d}.json','w'));print(f,w,len(L),'disagree',len(miss));[print('   ',m) for m in miss[:8]]
    print(tot,bad)
