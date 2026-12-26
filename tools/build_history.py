"""All-time regular season totals, NBA and BAA, before the game's first season (2026-27). Writes history.json
usage: python3 tools/build_history.py /path/to/bball-reference-datasets/Data history.json"""
import csv,sys,json,re,collections
D,out=sys.argv[1],sys.argv[2];LAST=2026;TOP=250
rd=lambda n:csv.DictReader(open(f'{D}/{n}.csv',encoding='utf-8'))
f=lambda x:float(x) if x not in('','NA',None) else 0
S=collections.defaultdict(list)
for r in rd('Player Totals'):
    if int(r['season'])<=LAST and r['lg'] in('NBA','BAA'):S[(r['player_id'],int(r['season']))].append(r)
P={}
for (pid,y),L in S.items():
    T=[r for r in L if re.match(r'(\dTM|TOT)$',r['team'])]
    q=P.setdefault(pid,dict(n=L[0]['player'],t=[0]*6,a=[0,0,0],fr=y,to=y));q['fr']=min(q['fr'],y);q['to']=max(q['to'],y)
    for r in (T[:1] or L):
        for i,k in enumerate(('g','pts','trb','ast','stl','blk')):q['t'][i]+=int(f(r[k]))
for r in rd('Player Award Shares'):
    if r['award']=='nba mvp' and r['winner']=='TRUE' and int(r['season'])<=LAST and r['player_id'] in P:P[r['player_id']]['a'][0]+=1
seen=set()
for r in rd('All-Star Selections'):
    k=(r['player_id'],r['season'])
    if r['lg']=='NBA' and int(r['season'])<=LAST and k not in seen and r['player_id'] in P:seen.add(k);P[r['player_id']]['a'][1]+=1
for r in rd('End of Season Teams'):
    if r['lg'] in('NBA','BAA') and r['type']=='All-NBA' and int(r['season'])<=LAST and r['player_id'] in P:P[r['player_id']]['a'][2]+=1
keep=set();tail=[]
for i in range(6):
    L=sorted(P,key=lambda p:-P[p]['t'][i]);keep|=set(L[:TOP]);tail.append([P[p]['t'][i] for p in L[TOP-1:3000:25]])
for i in range(3):keep|={p for p in P if P[p]['a'][i]>=(1,6,5)[i]}
act={r['player_id'] for r in rd('Player Season Info') if int(r['season'])>LAST};keep|={p for p in act if p in P}
L=[[P[p]['n'],*P[p]['t'],*P[p]['a'],1 if p in act else 0] for p in sorted(keep,key=lambda p:-P[p]['t'][1])]
json.dump(dict(last=LAST,top=TOP,people=L,tail=tail),open(out,'w'),separators=(',',':'),ensure_ascii=False)
print(len(L),'people of',len(P));[print(L[i]) for i in range(6)]
for i in range(1,6):print(sorted(((x[i+1],x[0]) for x in L),reverse=True)[:3])
n=collections.Counter(x[0] for x in L);print([k for k in n if n[k]>1])
