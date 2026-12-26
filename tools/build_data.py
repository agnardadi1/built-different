"""Builds data.json for Built Different.
usage: build_data.py <folder with the sumitrodatta bball-reference CSVs> <out.json>"""
import csv, json, sys, collections, bisect
src,out=sys.argv[1:3]
rd=lambda n:csv.DictReader(open(f'{src}/{n}.csv',encoding='utf-8'))
def f(x,d=0.0):
    try:return float(x)
    except:return d
MULTI={'TOT','2TM','3TM','4TM','5TM'}
FR={'SEA':'OKC','NJN':'BRK','CHH':'CHO','CHA':'CHO','VAN':'MEM','KCK':'SAC','SDC':'LAC','NOH':'NOP','NOK':'NOP','NOJ':'UTA','WSB':'WAS'}
CUR=2027
k3=lambda r:(int(r['season']),r['player_id'],r['team'])
info={r['player_id']:r for r in rd('Player Career Info')}
seasons=collections.defaultdict(set)
tot={}
for r in rd('Player Totals'):
    seasons[r['player_id']].add(r['season'])
    if r['lg']=='NBA' and int(r['season'])>=1980: tot[k3(r)]=r
adv={k3(r):r for r in rd('Advanced') if r['lg']=='NBA' and int(r['season'])>=1980}
names={(int(r['season']),r['abbreviation']):r['team'] for r in rd('Team Abbrev') if r['lg']=='NBA'}
alld={}
for r in rd('End of Season Teams'):
    if 'def' in r['type'].lower(): alld[(int(r['season']),r['player_id'])]=1 if r['number_tm'].startswith('1') else .6
# the award files stop at 2025. These are the teams the league announced on May 22, 2026
D26={'Victor Wembanyama':1,'Chet Holmgren':1,'Rudy Gobert':1,'Ausar Thompson':1,'Derrick White':1,'Bam Adebayo':.6,'OG Anunoby':.6,'Scottie Barnes':.6,'Dyson Daniels':.6,'Cason Wallace':.6}
if not any(k[0]==2026 for k in alld):
    for (y,p,t),r in tot.items():
        if y==2026 and r['player'] in D26: alld[y,p]=D26[r['player']]
    assert sum(k[0]==2026 for k in alld)==10
# league-season means
lg=collections.defaultdict(lambda:collections.Counter())
for (y,p,t),r in tot.items():
    if t in MULTI: continue
    for c in('x3p','x3pa','x2p','x2pa','ft','fta','mp','fga','pts'): lg[y][c]+=f(r[c])
rows={}
for k,r in tot.items():
    a=adv.get(k)
    if not a: continue
    y,pid,t=k; mp=f(r['mp']); g=f(r['g'])
    if mp<(5 if y==CUR else 60): continue
    L=lg[y]; m36=36/mp
    l3=L['x3p']/L['x3pa']; l2=L['x2p']/L['x2pa']; lf=L['ft']/L['fta']; l3a=L['x3pa']/L['mp']*36
    p3=(f(r['x3p'])+l3*.9*60)/(f(r['x3pa'])+60)-l3
    p2=(f(r['x2p'])+l2*80)/(f(r['x2pa'])+80)-l2
    m3=f(r['x3p'])*m36
    # threes made: judged against his own era, with some credit for raw volume
    vol=.38*min(3,(m3/(l3a*l3+.25)))+.62*min(m3,5.5)/1.25
    dws=f(a['dws'])/mp*2400
    raw=dict(
     sh=vol*.95+p3*15+max(0,f(a['usg_percent'])-18)*.04,
     fi=f(r['x2p'])*m36*.42+p2*13+f(r['fta'])*m36*.2,
     pl=f(a['ast_percent'])*.1+f(r['ast'])*m36*.16+min(4,f(r['ast'])/max(20,f(r['tov']) or 60))*.12,
     re=f(a['trb_percent']),
     de=f(a['dbpm'])*.5+f(a['stl_percent'])*.42+min(8,f(a['blk_percent']))*.3+dws*.42+2.4*alld.get((y,pid),0))
    rows[k]=dict(raw=raw,mp=mp,g=g,r=r,a=a)
sk=('sh','fi','pl','re','de')
# finishing is what happens at the rim. From 1997 on we know it: shots within three feet, how many went in, and dunks.
# Before that there are only two-pointers and free throws, so those stay, on the same scale
shot={k3(r):r for r in rd('Player Shooting') if r['lg']=='NBA'}
DUNK={1984:['Larry Nance'],1985:['Dominique Wilkins'],1986:['Spud Webb'],1987:['Michael Jordan'],1988:['Michael Jordan'],1989:['Kenny Walker'],1990:['Dominique Wilkins'],1991:['Dee Brown'],1992:['Cedric Ceballos'],1993:['Harold Miner'],1994:['Isaiah Rider'],1995:['Harold Miner'],1996:['Brent Barry'],1997:['Kobe Bryant'],2000:['Vince Carter'],2001:['Desmond Mason'],2002:['Jason Richardson'],2003:['Jason Richardson'],2004:['Fred Jones'],2005:['Josh Smith'],2006:['Nate Robinson'],2007:['Gerald Green'],2008:['Dwight Howard'],2009:['Nate Robinson'],2010:['Nate Robinson'],2011:['Blake Griffin'],2012:['Jeremy Evans'],2013:['Terrence Ross'],2015:['Zach LaVine'],2016:['Zach LaVine'],2017:['Glenn Robinson III'],2018:['Donovan Mitchell'],2019:['Hamidou Diallo'],2020:['Derrick Jones Jr.'],2021:['Anfernee Simons'],2022:['Obi Toppin']}
CROWN=collections.Counter(n for L in DUNK.values() for n in L)
rim={}
for k,v in rows.items():
    s=shot.get(k)
    if not s: continue
    m36=36/v['mp'];fa=f(v['r']['fga']);a=fa*f(s['percent_fga_from_x0_3_range']);m=a*f(s['fg_percent_from_x0_3_range']);pc=(m+.62*40)/(a+40);own=1-f(s['percent_assisted_x2p_fg'],.55)
    guard=v['r']['pos'].split('-')[0] in('PG','SG','SF');sm=fa*f(s['percent_fga_from_x3_10_range'])*f(s['fg_percent_from_x3_10_range'])
    rim[k]=.85*m*m36+1.35*m*m36*own+(.85 if guard else .5)*sm*m36+1.0*min(3.2,f(s['num_of_dunks'])*m36)*(1.7 if guard else .8)+(pc-.62)*13+f(v['r']['fta'])*m36*.3 # made at the rim, more for making it yourself, dunks, touch, contact
ok=lambda k:rows[k]['mp']>=1000 and k[2] not in MULTI;ms=lambda L:(sum(L)/len(L),(sum((x-sum(L)/len(L))**2 for x in L)/len(L))**.5)
grp=lambda k:(0 if rows[k]['r']['pos'].split('-')[0]=='PG' else 1 if rows[k]['r']['pos'].split('-')[0] in('SG','SF') else 2)
Q=[k for k in rim if ok(k)];m1,s1=ms([rim[k] for k in Q]);m0,s0=ms([rows[k]['raw']['fi'] for k in Q]);own_kind={}
for y in {k[0] for k in rim}: # guards against guards, wings against wings, in their own years
    for g in(0,1,2): own_kind[y,g]=ms([rim[k] for k in Q if abs(k[0]-y)<=2 and grp(k)==g])
for k,v in rows.items():
    if k in rim:
        a,b=own_kind[k[0],grp(k)];z=.5*(rim[k]-m1)/s1+.5*((rim[k]-a)/b+(-.12,.12,.12)[grp(k)]);v['raw']['fi']=.68*(m0+z*s0*1.08)+.32*v['raw']['fi']
    if v['r']['player'] in CROWN: v['raw']['fi']+=.8+.3*CROWN[v['r']['player']] # they won the dunk contest. It counts for something
# before 1997 nobody wrote down where a shot came from. So learn from the years where they did: what does the ordinary
# stat line of a great finisher look like? Then read the old stat lines the same way
import numpy as np
RUNNER={1984:'Julius Erving',1985:'Michael Jordan',1986:'Dominique Wilkins',1987:'Jerome Kersey',1988:'Dominique Wilkins',1989:'Clyde Drexler',1990:'Kenny Smith',1991:'Shawn Kemp',1992:'Larry Johnson',1993:'Clarence Weatherspoon',1994:'Robert Pack',1995:'Isaiah Rider',1996:'Michael Finley'}
SECOND=collections.Counter(RUNNER.values())
def look(k):
    v=rows[k];r=v['r'];m=36/v['mp'];x2=f(r['x2pa'])*m;ftp=(f(r['ft'])+30)/(f(r['fta'])+40);p2=(f(r['x2p'])+30)/(f(r['x2pa'])+62);g=grp(k)
    return [1,f(r['x2p'])*m,x2,p2*10,f(r['fta'])*m,f(r['fta'])/max(60,f(r['x2pa']))*5,f(r['orb'])*m,f(r['blk'])*m,ftp*5,f(r['x3pa'])*m,f(r['ast'])*m,g==0,g==1,(f(info[k[1]]['ht_in_in'],78)-78)/4]
T=[k for k in rim if ok(k) and k[0]<=2012] # the game changed after that
z97={k:.5*(rim[k]-m1)/s1+.5*((rim[k]-own_kind[k[0],grp(k)][0])/own_kind[k[0],grp(k)][1]+(-.12,.12,.12)[grp(k)]) for k in T}
A_=np.array([look(k) for k in T],float);yy=np.array([z97[k] for k in T]);w_,*_=np.linalg.lstsq(A_,yy,rcond=None);pr_=A_@w_;print('old finishing model, r',round(float(np.corrcoef(pr_,yy)[0,1]),3));grow=yy.std()/pr_.std()
for k,v in rows.items():
    if k not in rim and f(v['r']['x2pa'])>0: v['raw']['fi']=.6*(m0+float(np.dot(look(k),w_))*(.5+.5*grow)*s0*1.08)+.4*v['raw']['fi']
    v['fi0']=v['raw']['fi']
    if v['r']['player'] in SECOND: v['raw']['fi']+=.55*SECOND[v['r']['player']]
# defense: the box score misses the best ones, so what they won counts too. Steals and blocks crowns, votes, and a reputation built over years
sh_={}
for a in rd('Player Award Shares'):
    if a['award'].replace('nba ','')=='dpoy': sh_[int(a['season']),a['player_id']]=(max(f(a['share']),.7 if a['winner']=='TRUE' else 0),a['winner']=='TRUE')
if not any(k[0]==2026 for k in sh_): sh_[2026,next(p for (y,p,t),r in tot.items() if y==2026 and r['player']=='Victor Wembanyama')]=(1,True) # every single vote
lead=collections.defaultdict(float)
for y in {k[0] for k in rows}:
    L=[k for k in rows if k[0]==y and rows[k]['g']>=50 and not (k[2] not in MULTI and any((y,k[1],m) in rows for m in MULTI))]
    for c,W in(('stl',1.15),('blk',1.0)):
        for i,k in enumerate(sorted(L,key=lambda k:-f(rows[k]['r'][c])/rows[k]['g'])[:10]): lead[y,k[1]]+=W*(1-i*.085)
name_=collections.defaultdict(float)
for k,v in rows.items():
    pass
for (y,pid),x in alld.items(): name_[pid]+=.22*x
for (y,pid),(x,won) in sh_.items(): name_[pid]+=.45 if won else .25*x
for (y,pid),x in lead.items(): name_[pid]+=.13*x
for k,v in rows.items():
    q=(k[0],k[1]);v['de0']=v['raw']['de']+lead[q]*.7+1.5*sh_.get(q,(0,))[0]
    v['raw']['de']+=lead[q]+2.2*sh_.get(q,(0,))[0]+1.35*min(2.5,name_[k[1]])+(1.3*alld.get(q,0)+.55*min(3,name_[k[1]]) if v['r']['pos'].split('-')[0] in('PG','SG','SF') else 0)
# shooting: how he compared with everybody else in his own years, not how many threes the league happened to take.
# Threes made, threes hit, touch from the line and the long twos, then what he proved over a whole career
from statistics import NormalDist
ND=NormalDist()
CONTEST={1986:'Larry Bird',1987:'Larry Bird',1988:'Larry Bird',1989:'Dale Ellis',1990:'Craig Hodges',1991:'Craig Hodges',1992:'Craig Hodges',1993:'Mark Price',1994:'Mark Price',1995:'Glen Rice',1996:'Tim Legler',1997:'Steve Kerr',1998:'Jeff Hornacek',2000:'Jeff Hornacek',2001:'Ray Allen',2002:'Peja Stojaković',2003:'Peja Stojaković',2004:'Voshon Lenard',2005:'Quentin Richardson',2006:'Dirk Nowitzki',2007:'Jason Kapono',2008:'Jason Kapono',2009:'Daequan Cook',2010:'Paul Pierce',2011:'James Jones',2012:'Kevin Love',2013:'Kyrie Irving',2014:'Marco Belinelli',2015:'Stephen Curry',2016:'Klay Thompson',2017:'Eric Gordon',2018:'Devin Booker',2019:'Joe Harris',2020:'Buddy Hield',2021:'Stephen Curry',2022:'Karl-Anthony Towns',2023:'Damian Lillard',2024:'Damian Lillard',2025:'Tyler Herro'}
RACK=collections.Counter(CONTEST.values())
S4={}
for k,v in rows.items():
    r=v['r'];L=lg[k[0]];m36=36/v['mp'];l3=L['x3p']/L['x3pa'];lf=L['ft']/L['fta'];vol=L['x3pa']/L['mp']*36
    m=f(r['x3p'])*m36;n=40+20*min(3,vol);p=(f(r['x3p'])+l3*.94*n)/(f(r['x3pa'])+n)-l3;t=(f(r['ft'])+lf*40)/(f(r['fta'])+40)-lf
    s=shot.get(k);j=None
    if s:
        fa=f(r['fga']);A=[(fa*f(s[f'percent_fga_from_x{z}_range']),f(s[f'fg_percent_from_x{z}_range'])) for z in('10_16','16_3p')];n2=sum(a for a,_ in A);mk=sum(a*b for a,b in A);j=mk*m36*.75+((mk+.40*60)/(n2+60)-.40)*14
    S4[k]=(m,p,t,j)
yrs=sorted({k[0] for k in S4});dist={}
for y in yrs:
    Z=[S4[k] for k in S4 if abs(k[0]-y)<=1 and ok(k)];dist[y]=[sorted(z[i] for z in Z if z[i] is not None) for i in range(4)]
def zz(y,i,x):
    d=dist[y][i]
    if x is None or not d: return None
    return ND.inv_cdf(max(.02,min(.997,(bisect.bisect_left(d,x)+bisect.bisect_right(d,x)+1)/2/(len(d)+1))))
def lk(k):
    v=rows[k];r=v['r'];m=36/v['mp'];return [1,zz(k[0],2,S4[k][2]),f(r['x2pa'])*m/10,(f(r['x2p'])+30)/(f(r['x2pa'])+62)*10,f(r['fta'])/max(60,f(r['x2pa']))*5,f(r['orb'])*m,f(r['blk'])*m,(f(info[k[1]]['ht_in_in'],78)-78)/4,grp(k)==0,grp(k)==1]
T3=[k for k in S4 if ok(k) and k[0]<=2010 and S4[k][3] is not None];X3=np.array([lk(k) for k in T3],float);Y3=np.array([zz(k[0],3,S4[k][3]) for k in T3]);w3,*_=np.linalg.lstsq(X3,Y3,rcond=None);R3=float(np.corrcoef(X3@w3,Y3)[0,1]);G3=.5+.5*Y3.std()/(X3@w3).std()
now_={}
for k,(m,p,t,j) in S4.items():
    y=k[0];a,b,c,d=(zz(y,i,x) for i,x in enumerate((m,p,t,j)));a=a*(1-min(.45,max(0,-p)*18)) if a>0 else a;d=max(-2.05,min(2.6,float(np.dot(lk(k),w3))*G3)) if d is None else d
    q3=min(1,.45+lg[y]['x3pa']/lg[y]['mp']*36/2.0);now_[k]=q3*.43*a+q3*.23*b*min(1,.45+.55*max(0,a+.6))+(.17+.66*(1-q3)*.5)*c+(.29+.66*(1-q3)*.5)*d+.10*min(6,m) # a hot hand on two tries a night is not the same as a hot hand on eight
life={};by=collections.defaultdict(list)
for k in now_:
    if k[2] in MULTI or not any((k[0],k[1],m) in rows for m in MULTI): by[k[1]].append(k)
for pid,K in by.items(): # his best seasons, and he needs a few of them
    K=sorted(((now_[k],rows[k]['mp']) for k in K if rows[k]['mp']>=700),reverse=True)[:7];life[pid]=(sum(x for x,_ in K)+.2*(max(5,len(K)+1)-len(K)))/max(5,len(K)+1) if K else 0
for k,v in rows.items():
    pr=life.get(k[1],0)+.13*min(3,RACK[v['r']['player']]);v['raw']['sh']=.62*now_[k]+.48*max(pr,-.5);v['sh0']=now_[k]*.95+.1*max(pr,0)
for v in rows.values(): v['pl0'],v['re0']=v['raw']['pl'],v['raw']['re'] # a rookie has no career behind him yet
# passing and rebounding: what he did over a career counts too, not only the season you happened to spin
def career(s,w,pad,col,bonus):
    M=sorted(v['raw'][s] for k,v in rows.items() if v['mp']>=1000 and k[2] not in MULTI);md=M[len(M)//2]
    B=collections.defaultdict(list);C=collections.Counter()
    for y in {k[0] for k in rows}:
        L=[k for k in rows if k[0]==y and rows[k]['g']>=50 and not (k[2] not in MULTI and any((y,k[1],m) in rows for m in MULTI))]
        for i,k in enumerate(sorted(L,key=lambda k:-f(rows[k]['r'][col])/rows[k]['g'])[:5]): C[k[1]]+=1-i*.18
    for k,v in rows.items():
        if v['mp']>=700 and (k[2] in MULTI or not any((k[0],k[1],m) in rows for m in MULTI)): B[k[1]].append(v['raw'][s])
    L_={p:(sum(sorted(x,reverse=True)[:7])+md*pad*max(0,5-len(x)))/(min(7,len(x))+max(0,5-len(x))) for p,x in B.items()}
    for k,v in rows.items(): v['raw'][s]=(1-w)*v['raw'][s]+w*L_.get(k[1],md)+bonus*min(5,C[k[1]])
career('pl',.35,.93,'ast',.28);career('re',.30,1,'trb',.45)
base={s:sorted(v['raw'][s] for k,v in rows.items() if v['mp']>=1000 and k[2] not in MULTI) for s in sk}
med={s:base[s][len(base[s])//2] for s in sk}
CURVE=[(0,38),(.1,48),(.3,57),(.5,64),(.7,71),(.85,79),(.94,86),(.98,91),(.995,95),(.9995,98),(1,99)]
def rate(s,x,mp):
    w=mp/(mp+220); x=x*w+med[s]*.93*(1-w)
    q=bisect.bisect_left(base[s],x)/len(base[s])
    for (a,b),(c,d) in zip(CURVE,CURVE[1:]):
        if q<=c: return round(b+(d-b)*(q-a)/(c-a))
    return 99
def bpm(v):
    a=v['a'];mp=v['mp'];sh=250;adj=lambda x,b:(x*mp+b*sh)/(mp+sh)
    return adj(f(a['obpm']),-2.5),adj(f(a['dbpm']),-1.0),(f(a['per'],12)*mp+12*sh)/(mp+sh)
def ovr(o,d,per,mpg): return round(max(45,min(99,70+2.4*(.65*(o+d)+.35*(per-15)*.45+.15*(mpg-24)))))
def posn(r):
    p=[x for x in r['pos'].split('-') if x in('PG','SG','SF','PF','C')]; return p[0] if p else 'SF'
def line(v):
    r=v['r'];g=v['g'];return [round(f(r[c])/g,1) for c in('pts','trb','ast','stl','blk')]
def pct(r,a,b): return round(100*f(r[a])/f(r[b])) if f(r[b])>=20 else -1
players=[];pix={}
def whole_any(y,pid):
    c=[v for k,v in rows.items() if k[0]==y and k[1]==pid and k[2] in MULTI] or [v for k,v in rows.items() if k[0]==y and k[1]==pid]; return c[0] if c else None
FAMILY={p:i['player']+(' Sr.' if int(i['from'])<1995 else ' Jr.') for p,i in info.items() if i['player'] in('Mike Dunleavy','Gerald Henderson') and int(i['to'])>=1980} if 'from' in next(iter(info.values())) else {}
def person(pid):
    if pid not in pix:
        i=info[pid]; pix[pid]=len(players); players.append([FAMILY.get(pid,i['player']),int(f(i['ht_in_in'],78)),len(seasons[pid])])
    return pix[pid]
pools=collections.defaultdict(dict)
for (y,pid,t),v in rows.items():
    if t in MULTI or y>=CUR or v['mp']<900: continue
    key=f"{FR.get(t,t)}|{y//10*10}"
    o,d,per=bpm(v); ov=ovr(o,d,per,v['mp']/v['g'])
    if pid not in pools[key] or ov>pools[key][pid][0]: pools[key][pid]=(ov,y,t,v)
top_={}
for (y,pid,t),v in rows.items():
    if t in MULTI or y>=CUR or v['mp']<900: continue
    key=f"{FR.get(t,t)}|{y//10*10}"
    for s in sk: top_[key,pid,s]=max(top_.get((key,pid,s),0),rate(s,v['raw'][s],v['mp']))
# The one who carries the offense gets steals and a good plus-minus from that too. If nobody ever voted him onto a defensive team,
# the number comes down, the more he had the ball the more
voted={p for _,p in alld};liked=collections.Counter()
for (y,p),(x,w) in sh_.items(): liked[p]+=x
def carry(pid,v): return 0 if pid in voted else min(HOLD_MAX,HOLD*max(0,f(v['a']['usg_percent'])-26))*max(.35,1-3*liked[pid])*(1 if v['r']['pos'].split('-')[0] in('PG','SG','SF') else .5)
HOLD,HOLD_MAX=1.15,12
def rate2(key,pid,s,v): # half the season you see, half his best one with that team in that decade
    x=(rate(s,v['raw'][s],v['mp'])+top_[key,pid,s])/2
    if s=='de': x-=carry(pid,v)*min(1,max(0,x-60)/12)
    return round(x+TOUCH.get((names_of(pid),s,key.split('|')[0]),TOUCH.get((names_of(pid),s),0)))
names_of=lambda p:info[p]['player']
# what no box score shows. Points added by hand, few and small
TOUCH={('Magic Johnson','pl'):3,('Jason Kidd','pl'):2,('Vince Carter','fi','TOR'):3,('Kyrie Irving','fi'):8,('Manu Ginóbili','fi'):5,('Steve Johnson','fi'):-6,('Walter Berry','fi'):-6,
       ('Kiki Vandeweghe','fi'):-6,('John Long','sh'):-5,('Junior Bridgeman','sh'):-5,('Shai Gilgeous-Alexander','de'):4}
# how he finished: 1 above the rim, 2 with craft, 3 with his body. From 1997 on the dunks, the assists and the weight say it.
# Before that the same three scores are learned from the ordinary stat line
def kind_z(k):
    v=rows[k];r=v['r'];m=36/v['mp'];s=shot.get(k);wt=f(info[k[1]]['wt'],215);big=grp(k)==2
    fta=f(r['fta'])*m;orb=f(r['orb'])*m
    if not s or not f(r['x2p']): return None
    fa=f(r['fga']);near=fa*f(s['percent_fga_from_x0_3_range'])*f(s['fg_percent_from_x0_3_range']);fl=fa*f(s['percent_fga_from_x3_10_range'])*f(s['fg_percent_from_x3_10_range']);du=f(s['num_of_dunks']);own=1-f(s['percent_assisted_x2p_fg'],.55)
    share=du/max(20,near+4);return share,du*m,own,fl*m,fta,orb,wt,near*m
def style_of(pid,keys):
    n=info[pid]['player']
    if n in STYLE: return STYLE[n]
    Z=[(kind_z(k),rows[k]['mp']) for k in keys];Z=[(z,w) for z,w in Z if z]
    big=sum(grp(k)==2 for k in keys)*2>=len(keys);wt=f(info[pid]['wt'],215);ht=f(info[pid]['ht_in_in'],78);heavy=wt-(ht-66)*6.2-150
    if Z:
        W=sum(w for _,w in Z);share,du,own,fl,fta,orb,_,near=[sum(z[i]*w for z,w in Z)/W for i in range(8)]
        if big:
            d=share*2.6+du*.35-fta*.10-own*1.0-max(0,heavy)*.012; p=.55+fta*.11+orb*.09+near*.05+max(-25,heavy)*.016-share*.35; c=own*2.3+fl*.30-share*1.5+.25-max(0,heavy)*.006
        else:
            d=share*3.6+du*.55-own*.25; p=fta*.10+near*.07+max(-25,heavy)*.022-own*.15+.12; c=.95+own*.7+fl*.12-share*2.2
    else:
        R=[rows[k]['r'] for k in keys];M=sum(f(r['mp']) for r in R);q=lambda c:sum(f(r[c]) for r in R)/M*36
        ftp=q('ft')/max(.1,q('fta'));blk=q('blk')
        if big: d=.35+blk*.32-heavy*.012-(ftp-.7)*1.2-q('ast')*.06; p=.45+q('fta')*.10+q('orb')*.08+heavy*.016; c=.55+(ftp-.7)*2.4+q('ast')*.10-heavy*.006-q('orb')*.05
        else: d=.30+blk*.55+q('orb')*.10-(ftp-.76)*2.2+(ht-76)*.05; p=.05+q('fta')*.11+heavy*.022; c=.85+(ftp-.76)*1.5+q('ast')*.03
    if n in CROWN or n in SECOND: d+=.8
    return 1+max(range(3),key=lambda i:(d,c,p)[i])
# the ones everybody has seen with their own eyes, where the numbers point the wrong way
STYLE={n:i for i,L in enumerate(("Shawn Kemp|Blake Griffin|Amar'e Stoudemire|Aaron Gordon|Antonio McDyess|Kenneth Faried|Darryl Dawkins|Dwight Powell|Hassan Whiteside|Marcus Camby|Anthony Davis|David Robinson|Ja Morant|Russell Westbrook|David Thompson|Nate Robinson|Spud Webb|Billy Ray Bates|Darrell Griffith|Ron Harper|John Wall|Steve Francis|Derrick Rose",
 'Chris Bosh|Nikola Jokić|Pau Gasol|LaMarcus Aldridge|Al Jefferson|Dan Issel|Arvydas Sabonis|Kevin McHale|Kareem Abdul-Jabbar|Kevin Durant|Cedric Maxwell|Otis Birdsong|Kobe Bryant|Jayson Tatum|Joe Barry Carroll|Walter Berry|Mike Mitchell|Jalen Williams|Brandon Ingram|Kyrie Irving',
 'LeBron James|Carmelo Anthony|Artis Gilmore|Jimmy Butler|Corey Maggette|Patrick Ewing|Mark Aguirre|Julius Randle|Xavier McDaniel|Buck Williams|Terry Cummings|Corliss Williamson|Vin Baker|Gheorghe Mureșan|Dennis Rodman|Zach Randolph|Antoine Carr|Mark West|Alton Lister|Dikembe Mutombo|Kevin Willis|Rony Seikaly|Bill Cartwright'),1) for n in L.split('|')}
assert not set(STYLE)-{i['player'] for i in info.values()},set(STYLE)-{i['player'] for i in info.values()}
kin=collections.defaultdict(list)
for k in rows:
    if k[2] not in MULTI and k[0]<CUR and rows[k]['mp']>=400: kin[k[1]].append(k)
# How much of an athlete he was. Nobody wrote down speed or strength, so this is what the body left behind in the box score, compared
# with what a man of his height usually does: dunks (from 1997 on), blocks, offensive boards, steals and trips to the line
import math
def solve(A,b):
    n=len(b);M=[r[:]+[x] for r,x in zip(A,b)]
    for i in range(n):
        j=max(range(i,n),key=lambda j:abs(M[j][i]));M[i],M[j]=M[j],M[i]
        for j in range(n):
            if j!=i:
                q=M[j][i]/M[i][i];M[j]=[x-q*y for x,y in zip(M[j],M[i])]
    return [M[i][n]/M[i][i] for i in range(n)]
def fitls(X,y,w):
    n=len(X[0]);return solve([[sum(a[i]*a[j]*c for a,c in zip(X,w)) for j in range(n)] for i in range(n)],[sum(a[i]*b*c for a,b,c in zip(X,y,w)) for i in range(n)])
HT={p:f(i['ht_in_in'],78) for p,i in info.items()}
FE={}
for k,v in rows.items():
    if k[2] in MULTI or v['mp']<400: continue
    r=v['r'];m=36/(v['mp']+150);s=shot.get(k);h=HT[k[1]]
    FE[k]=dict(blk=math.sqrt(f(r['blk'])*m),orb=math.sqrt(f(r['orb'])*m),stl=math.sqrt(f(r['stl'])*m),fta=math.sqrt(f(r['fta'])*m),du=math.sqrt(f(s['num_of_dunks'])*m) if s and f(r['x2p']) else None)
RES={}
for c in('blk','orb','stl','fta','du'):
    K=[k for k in FE if FE[k][c] is not None]
    for lo in range(1980,2030,5): # five years at a time, because the game itself changed
        Q=[k for k in K if lo<=k[0]<lo+5]
        if len(Q)<100: continue
        B=lambda k:[1,(HT[k[1]]-78)/4,((HT[k[1]]-78)/4)**2];co=fitls([B(k) for k in Q],[FE[k][c] for k in Q],[rows[k]['mp'] for k in Q])
        e={k:FE[k][c]-sum(a*b for a,b in zip(co,B(k))) for k in Q};sd=(sum(e[k]**2*rows[k]['mp'] for k in Q)/sum(rows[k]['mp'] for k in Q))**.5
        for k in Q: RES.setdefault(k,{})[c]=e[k]/sd
# before 1997: what the other four say about dunking, learned from the years we can see
Q=[k for k in RES if 'du' in RES[k]];CO=fitls([[RES[k][c] for c in('blk','orb','stl','fta')] for k in Q],[RES[k]['du'] for k in Q],[rows[k]['mp'] for k in Q]);print('dunks from the rest',[round(x,2) for x in CO])
def spring(k):
    z=RES[k];d=z['du'] if 'du' in z else 1.5*sum(a*z[c] for a,c in zip(CO,('blk','orb','stl','fta')))
    return .62*d+.24*z['blk']+.12*z['orb']+.12*z['stl']+.08*z['fta']
AZ={};BY=collections.defaultdict(list)
for k in RES: BY[k[1]].append(k)
for p,L in BY.items():
    best=sorted(L,key=lambda k:-spring(k)*min(1,rows[k]['mp']/1500))[:4];pr=sum(spring(k)*rows[k]['mp'] for k in best)/sum(rows[k]['mp'] for k in best);w=sum(rows[k]['mp'] for k in L);pr*=w/(w+1500)
    n=info[p]['player'];pr+=(.9 if n in CROWN else .5 if n in SECOND else 0)
    for k in L: AZ[k]=pr # who he was at his best. The years are taken off below
AB=sorted(AZ[k] for k in AZ if rows[k]['mp']>=1000)
def ath(pid,k):
    q=bisect.bisect_left(AB,AZ.get(k,0))/len(AB);x=next(b+(d-b)*(q-a)/(c-a) for (a,b),(c,d) in zip(CURVE,CURVE[1:]) if q<=c)
    n=info[pid]['player'];x=ATH.get(n,x);age=f(rows[k]['r'].get('age'),27);return max(25,min(99,round(x-max(0,age-30)*1.6)))
# seen with our own eyes. The years still come off
ATH={n:x for x,L in {98:'Vince Carter|LeBron James|Dominique Wilkins',
     97:'Russell Westbrook|Giannis Antetokounmpo|David Robinson',
     96:'Zach LaVine|Zion Williamson|Gerald Green',
     95:'Ja Morant|John Wall|Amen Thompson|Nate Robinson|David Thompson',
     94:"Derrick Rose|Shaquille O'Neal|Clyde Drexler|Ausar Thompson|Anthony Edwards|Steve Francis",
     92:'Allen Iverson|Andre Iguodala|Tracy McGrady|Charles Barkley|Aaron Gordon',
     90:"Scottie Pippen|De'Aaron Fox|Baron Davis|Dennis Rodman|Larry Johnson|Ron Harper|Dee Brown",
     88:'Kevin Johnson|Karl Malone|Kevin Garnett|Grant Hill|Jaylen Brown|Billy Ray Bates|Darrell Griffith|Eric Bledsoe|Terrence Ross',
     86:'Victor Wembanyama|Clint Capela|Tyrese Maxey',
     84:'Anfernee Hardaway|James Worthy|Robert Pack|Montrezl Harrell',
     82:'Gary Payton|Ray Allen|Tony Parker|Monta Ellis',
     80:'Isiah Thomas|Clarence Weatherspoon|Randy Smith',
     78:'Kevin Durant',
     76:'Magic Johnson|Carmelo Anthony',
     74:'Derrick Coleman|Moses Malone',
     72:'Walter Davis|Larry Kenon|Tim Duncan|James Harden|Kareem Abdul-Jabbar',
     70:'Paul Millsap|Chris Paul',
     66:'Stephen Curry|John Stockton|Paul Pierce|Pau Gasol|Jahidi White',
     64:'Dave Cowens|LaSalle Thompson|Kevin McHale|Jamal Mashburn',
     56:'Chris Dudley|Daniel Theis',
     52:'Steve Nash',
     46:'Oliver Miller'}.items() for n in L.split('|')}
assert not set(ATH)-{i['player'] for i in info.values()},set(ATH)-{i['player'] for i in info.values()}
P={}
for key,ps in pools.items():
    top=sorted(ps.items(),key=lambda kv:-kv[1][0])[:18]
    # keep specialists the overall ranking would drop
    for s in sk:
        for pid,x in sorted(ps.items(),key=lambda kv:-kv[1][3]['raw'][s])[:2]:
            if all(pid!=q for q,_ in top): top.append((pid,x))
    top+=[(p,x) for p,x in ps.items() if info[p]['player']=='Pétur Guðmundsson' and all(p!=q for q,_ in top)] # Iceland's own always makes the list
    if len(top)<10: continue
    L=[]
    for pid,(ov,y,t,v) in top:
        r=v['r']
        L.append([person(pid),y,posn(r)]+line(v)+[pct(r,'x3p','x3pa'),round(f(r['x3pa'])/v['g'],1),pct(r,'x2p','x2pa')]+[rate2(key,pid,s,v) for s in sk]+[style_of(pid,kin[pid]),ath(pid,(y,pid,t))])
    last=max(top,key=lambda x:x[1][1])[1]
    P[key]=dict(n=names[(last[1],last[2])],t=last[2],y=last[1],p=L)
# today's rosters: the last four seasons, newest first. One injured year does not erase a star
cur=collections.defaultdict(list)
for (y,pid,t),v in rows.items():
    if y==CUR and t not in MULTI: cur[pid].append((t,v))
order={k:i for i,k in enumerate(tot)}
teams=collections.defaultdict(list)
def whole(y,pid):
    c=[(k,v) for k,v in rows.items() if k[0]==y and k[1]==pid]
    m=[v for k,v in c if k[2] in MULTI]; return m[0] if m else (c[0][1] if c else None)
idx=collections.defaultdict(list)
for k,v in rows.items():
    if k[0]>=CUR-3: idx[(k[0],k[1])].append((k,v))
def whole(y,pid):
    c=idx.get((y,pid),[]); m=[v for k,v in c if k[2] in MULTI]; return m[0] if m else (c[0][1] if c else None)
multi=[]
for pid,L in cur.items():
    if len(L)>1: multi.append((info[pid]['player'],[(t,v['g']) for t,v in L]))
    t=L[0][0]
    now=whole(CUR,pid);old=whole(CUR-1,pid)
    young=f(now['r'].get('age') or 27)<25 # the young ones change too fast for old seasons to say much
    parts=[(now,1.5)]+[(v,w) for v,w in((old,1.0),(whole(CUR-2,pid),.25 if young else .6),(whole(CUR-3,pid),.05 if young else .35)) if v]
    W=sum(v['mp']*w for v,w in parts); mix=lambda fn:sum(fn(v)*v['mp']*w for v,w in parts)/W
    fake=lambda c:mix(lambda v:f(v['a'][c]))
    sh=250;adj=lambda x,b:(x*W+b*sh)/(W+sh)
    o,d,per=adj(fake('obpm'),-2.5),adj(fake('dbpm'),-1.0),adj(fake('per'),12)
    G=sum(v['g']*w for v,w in parts); mpg=.65*now['mp']/now['g']+.35*(old['mp']/old['g'] if old and old['g']>15 else now['mp']/now['g'])
    s36=[round(mix(lambda v:f(v['r'][c])/v['mp']*36),1) for c in('pts','trb','ast','stl','blk')]
    teams[t].append([info[pid]['player'],posn(now['r']),int(f(info[pid]['ht_in_in'],78)),ovr(o,d,per,mpg),round(o,2),round(d,2),round(mpg,1)]+s36+[round(fake('usg_percent'),1)])
T={}
for t,L in teams.items():
    L.sort(key=lambda x:-x[6]); T[t]=dict(n=names[(CUR,t)],r=L[:14])
# what everybody was as a rookie, from his real first season. None when he started before 1980 or hardly played
first={p:min(int(x) for x in seasons[p]) for p in pix}
for p,i in pix.items():
    v=whole_any(first[p],p); players[i].append([rate(s,v[s+'0'],v['mp']) for s in sk] if v else 0)
# the usual distance between a rookie and the season you pick, by skill and by how good that season was
EDGE=(55,65,75,85,92,100);gap=[]
for i,s in enumerate(sk):
    B=[[] for _ in EDGE]
    for p in P.values():
        for q in p['p']:
            r0=players[q[0]][3]
            if r0: B[next(j for j,e in enumerate(EDGE) if q[11+i]<e or e==100)].append(max(0,q[11+i]-r0[i]))
    gap.append([sorted(x)[len(x)//2] if x else 0 for x in B])
# how old everybody is: the season he started, his age then (basketball-reference counts age on February 1), for the people list and for everybody in the league now
first={};byname={}
for r in rd('Player Season Info'):
    if f(r['age'])>0:
        y,p=int(r['season']),r['player_id']
        if p not in first or y<first[p][0]: first[p]=(y,int(f(r['age'])))
ages=[None]*len(players)
for p,i in pix.items(): a=first.get(p); ages[i]=[a[1],a[0]-a[1]] if a else 0
for q in rd('Player Season Info'):
    if int(q['season'])==CUR: byname[q['player']]=int(q['season'])-int(f(q['age'],24))
print('gap',gap,'no rookie season',sum(1 for x in players if not x[3]))
json.dump(dict(ages=ages,now=byname,gap=gap,built='2026-12-01',people=players,pools=P,teams=T),open(out,'w'),separators=(',',':'),ensure_ascii=False)
print(len(P),'pools',len(players),'people',len(T),'teams');print(multi[:12])
ix={s:i for i,s in enumerate(sk)}
allr={}
for p in P.values():
    for q in p['p']:
        for i,s in enumerate(sk):
            allr.setdefault(s,{});n=players[q[0]][0];allr[s][n]=max(allr[s].get(n,0),q[11+i])
for s in sk: print(s,sorted(allr[s].items(),key=lambda x:-x[1])[:34])
for n in('Michael Jordan','Kobe Bryant','Larry Bird','Dirk Nowitzki',"Shaquille O'Neal",'Stephen Curry','Magic Johnson','Ben Wallace','Tim Duncan','Kawhi Leonard','Reggie Miller','Kevin Durant'):print(n,[allr[s].get(n) for s in sk])
for t in T:
    r=T[t]['r'];M=sum(x[6] for x in r[:11]);print(t,round(sum((x[4]+x[5])*x[6]/M*5 for x in r[:11]),1),[(x[0],x[3],x[6]) for x in r[:5]])
