import json,glob,subprocess,sys,os,re,numpy as np
import pocketsphinx as ps
B=json.load(open('batches.json'))
SID="ohiORJdAHEOiU0dqXYqu 2HczYIRDgCJbeI0GEA8b 9uw06Oo99cebFc9Wil9N q9jfpz6WFtxvM1lKBYot mhLgY3tYCfrw5RDm2wxe NtnLnDmoV5TERVIVkwle ugwikvHRBIDDJf1qU2vU Nmc7sbtRtUGS1bbQV7Ut JyS2Y4sq0runmyOaBDuy SxHMgqpsNXXvCJ4pwDrn CZtxV36JomKkgyOXpOFO zlME2OULuMqHaYSx2CqQ obPeIxS8Y9fCxRYgM5qa 8W3PFiWuAfe36hCzM1AX Yp25GTGUpNPJvXSuvkke MDalZpSz27shxg2L0Yfv ckkcL7BSOskTg1qSNGay NJF9OuhtOp5JBYmn1MHO gKeG1Wgnb79uOnf5Hx7C".split()
d=json.load(open(max(glob.glob('/tmp/claude-tool-results/*/toolu_*.txt'),key=os.path.getmtime)))
for x in d.get('generation_links',[]):
    u=x['download_url'];m=re.search(r'content_generation/([^/]+)/',u)
    if m and m[1] in SID:
        f=f'r{SID.index(m[1]):02d}.mp3'
        if not os.path.exists(f): subprocess.run(['curl','-sS','-m','90','-o',f,u],check=True)
SR=16000;H=160
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout,np.int16)
def runs(a):
    n=len(a)//H;e=20*np.log10(np.sqrt((a[:n*H].reshape(n,H).astype(float)**2).mean(1))+1);th=max(np.percentile(e,95)-38,np.percentile(e,3)+6)
    q=e<th;R=[];i=0
    while i<n:
        if q[i]:
            j=i
            while j<n and q[j]: j+=1
            if j-i>=14: R.append((i,j))
            i=j
        else: i+=1
    return R,n
wt=lambda s:len(re.sub(r'[^A-Za-z]','',s))*.062+.12*len(re.findall(r'\d',s))*2+.38*len(re.findall(r'[.?!]',s))+.12*s.count(',')+.1
def dp(R,n,L):
    # choose len(L)-1 silences as line breaks
    G=[(a,b) for a,b in R if a>5 and b<n-5];K=len(L)-1;st=[R[0][1] if R and R[0][0]<=5 else 0]
    w=[wt(s) for s in L];tot=n-sum(b-a for a,b in R)*0;sc=(n/100-K*.75)/sum(w)
    INF=1e18;m=len(G);C=np.full((K+1,m),INF);P=np.zeros((K+1,m),int)
    def seg(a,b,k): x=(b-a)/100;y=w[k]*sc;return (np.log(max(x,.05)/y))**2*6
    gap=lambda g:-2.2*np.log((g[1]-g[0])/40)
    for j in range(m): C[0][j]=seg(st[0],G[j][0],0)+gap(G[j])
    for k in range(1,K):
        for j in range(k,m):
            lo=max(k-1,j-14)
            v=[C[k-1][i]+seg(G[i][1],G[j][0],k) for i in range(lo,j)];i=int(np.argmin(v));C[k][j]=v[i]+gap(G[j]);P[k][j]=lo+i
    end=R[-1][0] if R and R[-1][1]>=n-5 else n
    j=int(np.argmin([C[K-1][i]+seg(G[i][1],end,K) for i in range(m)]));br=[j]
    for k in range(K-1,0,-1): j=P[k][j];br.append(j)
    br=[G[j] for j in br[::-1]];s=st[0];out=[]
    for a,b in br: out.append((s,a));s=b
    out.append((s,end));return out
if __name__=='__main__':
    for i,(w,L) in enumerate(B):
        f=f'r{i:02d}.mp3'
        if not os.path.exists(f): continue
        a=load(f);R,n=runs(a);S=dp(R,n,[x['s'] for x in L]);json.dump(S,open(f's{i:02d}.json','w'))
        g=[S[k+1][0]-S[k][1] for k in range(len(S)-1)];print(f,w,len(L),'lines',n/100,'s silences',len(R),'gap min/med',min(g),int(np.median(g)))
