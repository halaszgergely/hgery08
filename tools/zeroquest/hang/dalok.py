import sys; sys.path.insert(0,'/home/claude/art/hang'); from zene import *
I=zenekar(); O=orgona(); P=utok(); W=sys.argv[1:]
def dal(f): 
    if not W or f.__name__ in W: f()
CH={'Dm':['d','f','a'],'Bb':['bb','d','f'],'Gm':['g','bb','d'],'A':['a','c#','e'],'F':['f','a','c'],'C':['c','e','g'],'Eb':['eb','g','bb'],'Am':['a','c','e'],'Bbm':['bb','db','f'],'Edim':['e','g','bb'],'D':['d','f#','a'],'Cm':['c','eb','g'],'Fm':['f','ab','c'],'Ab':['ab','c','eb'],'G':['g','b','d'],'Db':['db','f','ab']}
def hang(ch,lo): # akkordhangok lo fölé zártan
    o=[]; 
    for n in CH[ch]:
        m=PC[n[0]]+(1 if n.endswith('#') else -1 if len(n)>1 else 0)
        while m<lo: m+=12
        o.append(m)
    return sorted(o)
def alap(ch,lo): m=PC[CH[ch][0][0]]+(1 if CH[ch][0].endswith('#') else -1 if len(CH[ch][0])>1 else 0); return m+12*int(np.ceil((lo-m)/12))
def parna(d,t,L,ch,v=.4,ins=('va','vc','cb'),wet=.6):
    h=hang(ch,57)
    if 'vn' in ins: [d.n(I['vn'],t,L,m+(12 if k==0 else 0),v*.8,wet) for k,m in enumerate(h[1:])]
    if 'va' in ins: d.n(I['va'],t,L,h[0],v,wet); d.n(I['va'],t,L,h[1],v*.9,wet)
    if 'vc' in ins: d.n(I['vc'],t,L,alap(ch,43),v,wet)
    if 'cb' in ins: d.n(I['cb'],t,L,alap(ch,31),v,wet)
# --- Cím: lassú sirató, ereszkedő ötfokú dallam, hegedűszóló
@dal
def cim():
    d=Dal(56,64,3); 
    mel="d5:2 c5:1 a4:1 c5:1.5 d5:.5 a4:2 g4:1 a4:1 c5:1 a4:.5 g4:.5 f4:1 d4:3"
    mel2="a5:2 g5:1 f5:.5 d5:.5 f5:1.5 g5:.5 d5:2 c5:1 d5:1 f5:1 d5:.5 c5:.5 a4:1 g4:1 a4:2"
    P1=['Dm','Dm','Gm','Dm','Bb','F','Gm','Dm']; P2=['F','F','Bb','Gm','Gm','Bb','C','A']
    for k,c in enumerate(P1): parna(d,k*2,2.1,c,.30,('vc','cb'))
    d.seq(I['sv'],0,mel,.55,.75,1.02)
    for k,c in enumerate(P2): parna(d,16+k*2,2.1,c,.36); 
    d.seq(I['sv'],16,mel2,.65,.75,1.02)
    for k,c in enumerate(P1): parna(d,32+k*2,2.1,c,.42,('vn','va','vc','cb')); d.k(32+k*2,2.05,hang(c,50),.26,'o'); d.seq(I['hp'],32+k*2,' '.join(f'{n}:.5' for n in ['-']*0) or '-:1')
    for k,c in enumerate(P1): h=hang(c,50)+[hang(c,50)[0]+12]; [d.n(I['hp'],32+k*2+q*.5,1.5,h[q],.40,.6) for q in range(4)]
    d.seq(I['sv'],32,mel,.6,.75,1.02,12 if False else 0); d.seq(I['fl'],32,mel,.35,.7,1.0,12)
    for k,c in enumerate(['Bb','Gm','Dm','A','Bb','Gm','A','Dm']): parna(d,48+k*2,2.1,c,.36-.02*k); k<6 and d.k(48+k*2,2.05,hang(c,57),.20,'a')
    d.seq(I['ob'],48,"d5:3 c5:1 bb4:2 a4:2 f4:1 g4:1 a4:2 -:4",.45,.7); d.seq(I['vc'],56,"f3:2 g3:2 a3:2 d3:2",.4,.6)
    d.ki('cim',.72,4.2)
# --- Hamuszállás: hárfa, oboa, meleg-szomorú
@dal
def hamu():
    d=Dal(62,72,5); A=['Dm','C','Bb','F','Gm','Dm','Bb','A','Dm','C','Bb','F','Gm','Bb','C','Dm','F','C','Gm','Bb','F','Gm','A','Dm']
    for k,c in enumerate(A):
        t=k*3; h=hang(c,45); h=h+[m+12 for m in h]; pt=[0,2,3,4,3,2] if k%2 else [0,1,3,5,4,3]; [d.n(I['hp'],t+q*.5,2,h[j],.36+.08*(q==0),.55) for q,j in enumerate(pt)]; parna(d,t,3.1,c,.20+.05*(k>7),('vc','cb') if k<8 else ('va','vc'))
        if k>=16: d.k(t,3.05,hang(c,53),.15,'u')
    d.seq(I['ob'],24,"a4:2 g4:1 e4:2 c4:1 d4:2 f4:1 a4:3 bb4:2 a4:1 f4:2 d4:1 e4:2 c4:1 d4:3",.42,.65); d.seq(I['sv'],48,"c5:2 a4:1 g4:2 e4:1 g4:1.5 bb4:.5 a4:1 f4:3 a4:2 c5:1 bb4:2 g4:1 a4:1.5 c#5:.5 e5:1 d5:3",.5,.7)
    d.ki('hamu',.62,3.6,cel=-20)
def osztinato(d,t,takt,ch,v=.6,mode=0,hi=False): # 6/8: hat nyolcad = 2 ütés (negyed+pont) → itt ütés = nyolcad*3
    r=alap(ch,38); q=[0,0,1,0,7,0] if mode==0 else [0,7,12,7,1,0] if mode==1 else [0,0,12,0,0,10]
    if CH[ch][0] in('a',) and mode==0: q=[0,0,1,0,7,0]
    for b in range(takt):
        for k in range(6): m=r+q[k]; vv=v*(1.15 if k in(0,3) else .82); T=t+b*2+k/3; d.n(I['vcs'],T,.3,m,vv,.35); d.n(I['cbs'],T,.3,m-12 if m-12>=28 else m,vv*.9,.3); hi and d.n(I['vas'],T,.3,m+12,vv*.8,.35)
def dobok(d,t,takt,v=.7,tim='d2',suru=0):
    for b in range(takt): d.ut(P,t+b*2,'nagy',v,.45); d.ut(P,t+b*2,'tim',v*.8,.45,tim); d.ut(P,t+b*2+4/3,'tim',v*.55,.45,tim); suru and [d.ut(P,t+b*2+k/3,'dob',v*(.3+.12*(k%3==0)),.35) for k in(1,2,4,5)]; (b%2) and d.ut(P,t+b*2+5/3,'nagy',v*.6,.45)
def rez(d,t,L,ch,v=.7,hi=True): h=hang(ch,46); [d.n(I['tb'],t,L,m,v,.5) for m in h]; d.n(I['tu'],t,L,alap(ch,29),v,.45); hi and [d.n(I['hn'],t,L,m+12 if m+12<74 else m,v*.8,.55) for m in h[1:]]
# --- Vezér 1 (Sírásó, Kond, kisebb vezérek)
@dal
def boss1():
    d=Dal(88,96,7); A=['Dm','Dm','Bb','A','Dm','Dm','Gm','A']; B=['Eb','Eb','Dm','Dm','Eb','Gm','A','A']; C=['Dm','F','Gm','Bb','Dm','C','Bb','A']
    d.perg(P,0,2,'d2',.1,.7)
    t=0
    for rep in range(2):
        for k,c in enumerate(A): osztinato(d,t,1,c,.55+.1*rep,0,rep); dobok(d,t,1,.6+.12*rep,c[0].lower()+'2' if c[0] in 'DAG' else 'd2',rep); rep and rez(d,t,.55,c,.6); t+=2
        for k,c in enumerate(A): osztinato(d,t,1,c,.62,1,1); dobok(d,t,1,.7,'d2',1); [d.n(I['vns'],t+q/3,.3,hang(c,69)[[0,1,2,1,2,1][q]],.5,.4) for q in range(6)]; d.k(t,2,hang(c,50),.42,'a'); t+=2
        for k,c in enumerate(B): osztinato(d,t,1,c,.6,2,1); dobok(d,t,1,.75,'d2',k%2); rez(d,t,1.8 if k%2 else 1.2,c,.72); k%2==0 and d.k(t,3.9,[alap(c,50),alap(c,50)+12],.4,'o'); t+=2
        if rep==0: pass
    # dallam a második körre
    d.seq(I['hn'],48,"d4:2 a4:1.33 g4:.67 f4:2 e4:2 d4:2 f4:1.33 a4:.67 bb4:2 a4:2",.85,.6); d.seq(I['vn'],64,"d5:2 f5:1.33 e5:.67 d5:2 c#5:2 d5:2 a5:1.33 g5:.67 bb5:2 a5:2",.75,.6); d.seq(I['va'],64,"d4:2 f4:1.33 e4:.67 d4:2 c#4:2 d4:2 a4:1.33 g4:.67 bb4:2 a4:2",.7,.6)
    for k in range(4): d.ut(P,k*24 if k<4 else 0,'cin',.6,.6)
    d.ki('boss1',.5,2.6,cel=-15.5)
# --- Vezér 2 (Sarolt, Ond és Tas): orgona, kórus, komor keringő
@dal
def boss2():
    d=Dal(138,192,9); A=['Cm','Ab','Fm','G','Cm','Eb','Db','G']; B=['Ab','Eb','Fm','Cm','Db','Ab','G','G']
    def wal(t,c,v,hi=1): r=alap(c,36); d.n(I['vcs'],t,.4,r,v,.35); d.n(I['cbs'],t,.4,r-12 if r-12>=28 else r,v,.35); h=hang(c,55); [d.n(I['vas'],t+q,.4,m,v*.6,.4) for q in(1,2) for m in h[:2]]; hi and [d.n(I['vns'],t+q,.4,h[2]+12,v*.5,.4) for q in(1,2)]
    def org(t,L,c,v): [d.n(O,t,L,m,v,.65) for m in hang(c,60)]; d.n(O,t,L,alap(c,36),v*1.1,.6); d.n(O,t,L,alap(c,36)+12,v,.6)
    m1="g5:2 eb5:1 c5:3 ab5:2 f5:1 d5:3 g5:2 eb5:1 bb4:2 eb5:1 f5:1 ab5:1 f5:1 d5:2 b4:1"; m2="c6:2 ab5:1 bb5:2 g5:1 ab5:2 f5:1 eb5:3 f5:2 ab5:1 eb5:2 c5:1 d5:3 b4:3"
    t=0
    for s in range(8):
        X=A if s%4 in(0,1) else B if s%4==2 else A
        for k,c in enumerate(X):
            q=t+k*3; wal(q,c,.5+.06*(s%4)); s%4!=0 and org(q,2.9,c,.30+.05*(s%4)); s%4>=2 and d.k(q,3,hang(c,55),.36+.05*(s>4),'a',5); d.ut(P,q,'tim',.35+.1*(s%4),.5,'c3' if c!='G' else 'g2'); s%4==3 and (rez(d,q,2.4,c,.55), d.ut(P,q,'nagy',.6,.5))
        if s in(1,3): d.seq(I['sv'],t,m1,.75,.65)
        if s in(5,7): d.seq(I['vn'],t,m1,.75,.6); d.seq(I['va'],t,m1,.65,.6,1,-12)
        if s in(2,6): d.seq(I['vn'],t,m2,.7,.6); s==6 and d.seq(I['hn'],t,m2,.7,.6,1,-12)
        if s%4==3: d.ut(P,t,'cin',.55,.6)
        t+=24
    d.ki('boss2',.6,3.6,cel=-15.5)
# --- Vezér 3 (Huba, Szarvas, Töhötöm): lomha, óriási
@dal
def boss3():
    d=Dal(72,96,11); A=['Dm','Dm','Eb','Dm','Gm','Dm','Bb','A']; 
    t=0
    for s in range(3):
        for k,c in enumerate(A):
            q=t+k*4; r=alap(c,38)
            for b in range(8): d.n(I['vcs'],q+b*.5,.4,r+([0,0,12,0,1,0,12,0][b] if s else [0,0,0,0,1,0,0,0][b]),.6 if b%4 else .8,.4); d.n(I['cbs'],q+b*.5,.4,r-12 if r-12>=28 else r,.6,.35)
            d.ut(P,q,'nagy',.9,.55); d.ut(P,q+1.5,'nagy',.55,.5); d.ut(P,q+2,'tim',.8,.5,'d2'); d.ut(P,q+3.5,'tim',.6,.5,'d2'); rez(d,q,1.6,c,.78); rez(d,q+2,1.2,c,.6,False)
            if s: d.k(q,3.9,hang(c,45),.45,'o',5); [d.n(I['vnt'],q,4,m,.5,.55) for m in hang(c,69)[:2]]
            if s==2: [d.n(I['vas'],q+b*.25,.3,hang(c,57)[[0,1,2,1][b%4]],.5,.4) for b in range(16)]; d.ut(P,q,'cin',.35,.6)
        if s==1: d.seq(I['hn'],t,"d4:3 f4:1 a4:3 g4:1 bb4:3 g4:1 a4:4 bb4:3 a4:1 f4:3 d4:1 f4:2 g4:2 e4:4",.9,.6)
        if s==2: d.seq(I['vn'],t,"d5:3 f5:1 a5:3 g5:1 bb5:3 g5:1 a5:4 bb5:3 a5:1 f5:3 d5:1 f5:2 g5:2 e5:4",.8,.6); d.seq(I['hn'],t,"d4:3 f4:1 a4:3 g4:1 bb4:3 g4:1 a4:4 bb4:3 a4:1 f4:3 d4:1 f4:2 g4:2 e4:4",.85,.6)
        d.ut(P,t,'gong',.7,.6); t+=32
    d.ki('boss3',.55,3.2,cel=-15.5)
# --- Előd: a címdal dallama, előbb gyászosan, aztán teljes zenekarral
@dal
def elod():
    d=Dal(84,160,13); P1=['Dm','Dm','Gm','Dm','Bb','F','Gm','A']; P2=['F','C','Bb','Gm','Gm','Bb','C','A']; mel="d5:4 c5:2 a4:2 c5:3 d5:1 a4:4 g4:2 a4:2 c5:2 a4:1 g4:1 f4:2 g4:2 a4:4"; mel2="a5:4 g5:2 f5:1 d5:1 f5:3 g5:1 d5:4 c5:2 d5:2 f5:2 d5:1 c5:1 e5:2 g5:2 a5:4"
    def sz(t,PP,lv):
        for k,c in enumerate(PP):
            q=t+k*4; parna(d,q,4.1,c,.34+.08*lv,('vn','va','vc','cb') if lv>1 else ('va','vc','cb')); lv and d.k(q,4,hang(c,50),.22+.10*lv,'a' if lv>1 else 'o',6)
            if lv: r=alap(c,38); [d.n(I['vcs'],q+b*.5,.4,r+[0,7,12,7,3 if c.endswith('m') else 4,7,12,7][b],.5+.08*lv,.4) for b in range(8)]; d.ut(P,q,'tim',.5+.12*lv,.5,'d2'); d.ut(P,q+3,'tim',.35+.1*lv,.5,'a2')
            if lv>1: rez(d,q,3.6,c,.55+.06*lv); d.ut(P,q,'nagy',.8,.5); d.ut(P,q+2,'nagy',.55,.5); [d.n(I['vas'],q+b*.25,.3,hang(c,60)[[0,2,1,2][b%4]],.45,.4) for b in range(16)]
            if lv>2: [d.ut(P,q+b*.5,'dob',.35+.15*(b%2==0),.4) for b in range(8)]
    sz(0,P1,0); d.seq(I['sv'],0,mel,.7,.72); sz(32,P2,1); d.seq(I['sv'],32,mel2,.75,.7); d.seq(I['ob'],32,mel2,.4,.6,1,-12)
    d.perg(P,60,4,'a2',.15,.9); d.ut(P,64,'cin',.7,.6); sz(64,P1,2); d.seq(I['vn'],64,mel,.85,.6,1,12); d.seq(I['va'],64,mel,.8,.6); d.seq(I['hn'],64,mel,.8,.6,1,-12)
    sz(96,P2,3); d.seq(I['vn'],96,mel2,.9,.6); d.seq(I['hn'],96,mel2,.9,.6,1,-12); d.seq(I['tb'],96,mel2,.6,.5,1,-12); d.ut(P,96,'cin',.8,.6); d.ut(P,112,'cin',.7,.6)
    sz(128,['Bb','Gm','Dm','A','Bb','Gm','Edim','A'],1); d.seq(I['sv'],128,"d5:4 bb4:4 a4:2 f4:2 e4:4 d5:3 f5:1 g5:4 bb5:2 g5:2 e5:2 c#5:2",.75,.7); d.ut(P,128,'gong',.7,.7)
    d.ki('elod',.6,3.8,cel=-15.5)
# --- Rövid jelek
@dal
def gyozelem():
    d=Dal(60,9,15); parna(d,0,4,'Bb',.6,('vn','va','vc','cb')); d.k(0,4,hang('Bb',53),.5,'a'); d.ut(P,0,'gong',.8,.7); d.ut(P,0,'nagy',.8,.6); parna(d,3,5,'D',.55,('vn','va','vc','cb')); d.k(3,5.5,hang('D',50)+[74],.5,'a'); d.seq(I['sv'],0,"f5:1.5 g5:.5 a5:1 f#5:4",.6,.7); d.h=13; d.N=int((13)*SR); d.dry=d.dry[:d.N];d.wet=d.wet[:d.N]; d.ki('gyozelem',.8,4.5,False)
@dal
def halal():
    d=Dal(60,8,17); d.ut(P,0,'nagy',1,.7); d.ut(P,.1,'gong',.7,.8); d.k(0,3.5,['d2','a2','eb3'],.6,'o'); [d.n(I['vct'],0,4,m,.5,.7) for m in('d2','eb3')]; d.n(I['cb'],0,4.5,'d2',.7,.6); d.seq(I['tb'],0,"d3:2 c#3:2.5",.5,.7); d.ki('halal',.8,4.5,False)
