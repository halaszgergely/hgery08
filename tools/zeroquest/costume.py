import sys; sys.path.insert(0,'/home/claude/art'); from outfit import *
MB=Body('male'); FB=Body('female')
C={}
def cs(name,body='male',**kw):
    def d(fn): C[name]=dict(fn=fn,body=body,**kw); return fn
    return d
def sym(o,fn):
    s=len(o.p); fn(); o.mirror(s)
PW=lambda **k:(lambda n:mix(k,n))
# ===== játékos-készletek (h fej · c törzs · g kar · l láb) =====
@cs('lepel')
def lepel(o,B=MB):
    o.slot='b'; body(B,o,'skinP',.5,lambda c:c[2]<1.535)
    o.slot='c'; 
    tatter(B,o,'linen',1.0,1.44,-.55,5,.012)
    mantle(B,o,'cloth',1.22,1.50,.225,.10,.35,4)
    o.slot='b2'; hollowface(B,o,'skinP',None); o.slot='h'; hood(B,o,'cloth',.03,4,face=False)
    o.slot='l'; skirt(B,o,'linen',1.02,.50,.07,.32,2,folds=7,amp=.018); belt(B,o,'leather',1.01,.03,0,'bone',.032,False)
    sym(o,lambda:(wraps(B,o,'calfL','linen',.25,.95,8,2),legs(B,o,'cloth',.006,2)))
    o.slot='g'; sym(o,lambda:wraps(B,o,'larmL','linen',.25,.98,8,5))
@cs('zsoldos')
def zsoldos(o,B=MB):
    o.slot='c'; tunic(B,o,'clothG',.90,1.48,.022,.005,2,cut=True); skirt(B,o,'clothG',1.04,.58,.09,.05,3,folds=8,amp=.02,open_=.10); sym(o,lambda:sleeve(B,o,'clothG',-.1,1,.016,.008,3)); cuirass(B,o,'leather',None,1.10,1.44,.016,.004); belt(B,o,'leather',1.05,.05); scarf(B,o,'clothR',1.41,1.53,.024,2)
    p=[[-.17,-.02,1.46],[-.09,-.150,1.36],[.02,-.176,1.24],[.12,-.15,1.12],[.17,-.05,1.05]]; v,f=tube(p,.013,5); o.add(v,f,mix({'sp3':.6,'sp2':.4},len(v)),'leatherB'); sym(o,lambda:pauldron(B,o,'steel',1,.92))
    o.slot='h'; coif(B,o,'mail'); helm(B,o,'steel','kettle'); hollowface(B,o,'skinP',None)
    o.slot='g'; sym(o,lambda:(glove(B,o),vambrace(B,o,'leather',None,.012)))
    o.slot='l'; sym(o,lambda:(legs(B,o,'cloth',.016,4),boot(B,o,'leather',.22),poleyn(B,o,'steel',.85)))
@cs('lovag')
def lovag(o,B=MB):
    o.slot='c'; tunic(B,o,'mail',.84,1.47,.010,.002,cut=True); sym(o,lambda:(sleeve(B,o,'mail',-.1,1,.009,.003),pauldron(B,o,trim='gold'),rerebrace(B,o),couter(B,o)))
    cuirass(B,o,'steel','gold'); faulds(B,o,n=3,z0=1.07,z1=.93); tabard(B,o,'clothR',1.03,.40,.25,.32,seed=3); belt(B,o,'leather',1.035,off=.045); scarf(B,o,'cloth',1.42,1.53,.018); cape(B,o,'clothR',seed=5)
    o.slot='h'; helm(B,o,'steel','great','gold')
    o.slot='g'; sym(o,lambda:(vambrace(B,o),gauntlet(B,o)))
    o.slot='l'; sym(o,lambda:(legs(B,o,'leatherB',.008),cuisse(B,o),poleyn(B,o),greave(B,o),sabaton(B,o)))
@cs('vadasz')
def vadasz(o,B=MB):
    o.slot='c'; tunic(B,o,'cloth',.90,1.48,.018,.006,6,cut=True); skirt(B,o,'leatherB',1.04,.42,.11,.10,6,folds=6,amp=.022,open_=.16); cuirass(B,o,'leatherB',None,1.08,1.44,.018,.006); sym(o,lambda:sleeve(B,o,'cloth',-.1,1,.014,.008,5)); mantle(B,o,'clothG',1.12,1.51,.28,.10,.16,6,fy=1.2); cape(B,o,'clothG',1.44,.22,.34,.80,.13,6); belt(B,o,'leather',1.05,.055)
    for k in range(9): a=-1.2+2.4*k/8; v,f=cone([math.sin(a)*.135,-.095-math.cos(a)*.05,1.452],[math.sin(a)*.15,-.105-math.cos(a)*.065,1.405],.008,.001,5); o.add(v,f,mix({'sp3':.7,'neck':.3},len(v)),'bone')
    o.slot='h'; hood(B,o,'clothG',.07,6); 
    v,f,i=fit(B,'head',lin(1.575,1.665,4),11,lambda t,th:.014+.022*math.exp(-th*th/.1),-1.1,1.1,rmax=.2,sm=2); o.add(*thick(v,f,.004),one('head',2*len(v)),'leather',50)
    o.slot='g'; sym(o,lambda:(glove(B,o,'leatherB'),vambrace(B,o,'leather',None,.01),wraps(B,o,'uarmL','linen',.7,.98,3)))
    o.slot='l'; sym(o,lambda:(legs(B,o,'leatherB',.012,4),boot(B,o,'leather',.05)))
@cs('barat')
def barat(o,B=MB):
    o.slot='c'; tunic(B,o,'cloth',.90,1.50,.020,.007,8); sym(o,lambda:(sleeve(B,o,'cloth',-.12,.5,.020,.010,8),widesleeve(B,o,'cloth'))); mantle(B,o,'cloth',1.20,1.52,.235,.10,.12,8); belt(B,o,'leather',1.04,.028,0,'gold',.034,False)
    p=[[.05,-.175,1.03],[.06,-.20,.9],[.055,-.205,.75],[.062,-.21,.62]]; v,f=tube(p,.010,5); o.add(v,f,mix({'pelvis':.6,'thighL':.4},len(v)),'linen')
    o.slot='h'; hood(B,o,'cloth',.075,8)
    o.slot='g'; sym(o,lambda:wraps(B,o,'larmL','linen',.4,1.,6,5))
    o.slot='l'; skirt(B,o,'cloth',1.05,.05,.17,.06,8,folds=9,amp=.026); sym(o,lambda:(legs(B,o,'cloth',.006),boot(B,o,'leatherB',.5)))
@cs('feherpap')
def feherpap(o,B=MB):
    o.slot='c'; tunic(B,o,'clothW',.90,1.50,.020,.007,8); sym(o,lambda:(sleeve(B,o,'clothW',-.12,.5,.020,.010,8),widesleeve(B,o,'clothW','gold'))); mantle(B,o,'clothW',1.18,1.53,.245,.105,.05,8); belt(B,o,'gold',1.05,.03,0,'gold',.034,False); tabard(B,o,'clothR',1.36,.22,.13,.17,True,.03,1)
    o.slot='h'; hood(B,o,'clothW',.05,8); mask(B,o,'gold')
    o.slot='g'; sym(o,lambda:glove(B,o,'clothW',.004))
    o.slot='l'; skirt(B,o,'clothW',1.05,.03,.20,.04,9,folds=11,amp=.028); sym(o,lambda:(legs(B,o,'cloth',.006),boot(B,o,'leatherB',.6)))
@cs('banyasz')
def banyasz(o,B=MB):
    o.slot='c'; tunic(B,o,'leatherB',.84,1.48,.020,.006,cut=True); sym(o,lambda:(sleeve(B,o,'leatherB',-.1,1,.016,.006),pauldron(B,o,'black',2,1.18,'rust',2),couter(B,o,'black',1.1)))
    cuirass(B,o,'black','rust',1.04,1.47,.055,.0); faulds(B,o,'black',4,1.08,.80,.07); belt(B,o,'leather',1.05,.08,0,'rust',.062)
    for z in(1.18,1.30): 
        for a in lin(-1.1,1.1,7): v,f=sphere((math.sin(a)*.215,.02-math.cos(a)*(.225 if z>1.25 else .20),z),.012,6,4); o.add(v,f,mix({'sp2':.4,'sp3':.6},len(v)),'rust')
    o.slot='h'; helm(B,o,'black','bucket','rust'); 
    o.slot='g'; sym(o,lambda:(vambrace(B,o,'black','rust',.03),gauntlet(B,o,'black')))
    o.slot='l'; sym(o,lambda:(legs(B,o,'leatherB',.014),cuisse(B,o,'black'),poleyn(B,o,'black',1.12),greave(B,o,'black','rust'),sabaton(B,o,'black')))
# ===== ellenfelek =====
@cs('elfeledett')
def elf(o,B=MB):
    body(B,o,'skin',1.0,lambda c:c[2]<1.535); skirt(B,o,'linen',1.00,.55,.05,.45,2,folds=6,amp=.018); belt(B,o,'leather',.99,.03,0,'rust',.03,False); hollowface(B,o)
    sym(o,lambda:wraps(B,o,'larmL','linen',.45,.95,5,5)); tatter(B,o,'linen',1.08,1.46,-.05,3)
@cs('elfkat')
def elfkat(o,B=MB):
    body(B,o,'skin',1.0,lambda c:c[2]<1.535); tunic(B,o,'mail',.90,1.46,.012,.003,cut=True); skirt(B,o,'cloth',1.02,.55,.07,.35,5,folds=6,amp=.02); cuirass(B,o,'rust',None,1.10,1.42,.02,.01); belt(B,o,'leather',1.04,.04); hollowface(B,o); coif(B,o,'mail'); helm(B,o,'rust','kettle'); sym(o,lambda:(sleeve(B,o,'cloth',-.1,.9,.014,.008,3),vambrace(B,o,'rust',None,.01),wraps(B,o,'calfL','linen',.2,.95,8,2),legs(B,o,'cloth',.012,2))); pa=len(o.p); pauldron(B,o,'rust',1,.95)
@cs('orzo')
def orzo(o,B=MB): # várőr: szallérozott sisak, sötét acél
    tunic(B,o,'mail',.84,1.47,.010,.002,cut=True); sym(o,lambda:(sleeve(B,o,'mail',-.1,1,.009,.003),pauldron(B,o,'black',3,1.05),rerebrace(B,o,'black'),couter(B,o,'black'),vambrace(B,o,'black'),gauntlet(B,o,'black'),legs(B,o,'leatherB',.008),cuisse(B,o,'black'),poleyn(B,o,'black'),greave(B,o,'black'),sabaton(B,o,'black')))
    cuirass(B,o,'black',None,1.05,1.46,.035,.03); faulds(B,o,'black',4,1.07,.86); tabard(B,o,'clothB',1.02,.36,.24,.30,True,.2,7); belt(B,o,'leatherB',1.04,off=.046); helm(B,o,'black','sallet'); scarf(B,o,'clothB',1.42,1.54,.022); cape(B,o,'clothB',1.45,.30,.34,.78,.22,9)
# ===== főellenfelek =====
@cs('siraso')
def siraso(o,B=MB):
    body(B,o,'skin',.8,lambda c:c[2]<1.535); tunic(B,o,'cloth',.86,1.48,.026,.010,3); skirt(B,o,'cloth',1.05,.10,.20,.30,3,folds=7,amp=.034); skirt(B,o,'leatherB',1.06,.45,.17,.25,5,folds=5,amp=.02,open_=.5); mantle(B,o,'clothB',.98,1.55,.33,.10,.30,3); hood(B,o,'clothB',.12,3,peak=.07); cape(B,o,'clothB',1.44,.05,.40,1.10,.22,3); belt(B,o,'leather',1.07,.07,0,'rust',.045)
    sym(o,lambda:(sleeve(B,o,'cloth',-.1,.8,.022,.012,3),wraps(B,o,'larmL','linen',.0,1.,10,4),boot(B,o,'leatherB',.1)))
    eyes(o,'pale',-.118,1.665,.030,.007)
    chain(o,[[-.17,-.10,1.42],[-.10,-.20,1.25],[.02,-.225,1.16],[.13,-.19,1.22],[.17,-.09,1.40]],PW(sp3=.6,sp2=.4))
@cs('kond')
def kond(o,B=MB):
    body(B,o,'skin',.35); 
    for z,on in((1.10,'sp1'),(1.36,'sp3')): v,f,i=fit(B,'torso',lin(z-.02,z+.02,2),28,lambda t,th:.014,rmax=.21,sm=3); o.add(*thick(v,f,.008,'full'),B.near(np.vstack([v,v]),only=['sp1','sp2','sp3']),'rust',30)
    def S():
        for p,t in(('uarmL',.30),('larmL',.12),('thighL',.42),('calfL',.10)):
            v,f,i=fit(B,p,lin(t-.045,t+.045,2),14,lambda t,th:.012,rmax=.16,sm=2); o.add(*thick(v,f,.008,'full'),one(p,2*len(v)),'rust',30)
            for q in range(4): a=q*pi/2+.4; fr=frame(p); c=fr[0]+fr[1]*t*fr[4]; r=.085 if p in('thighL',) else .062; d=fr[2]*math.cos(a)+fr[3]*math.sin(a); vv,ff=cone(c+d*(r-.01),c+d*(r+.045),.010,.003,5); o.add(vv,ff,one(p,len(vv)),'black')
        wraps(B,o,'larmL','linen',.45,1.,6,4); boot(B,o,'leatherB',.35)
    sym(o,S)
    chain(o,[[.16,-.06,1.44],[.05,-.21,1.30],[-.08,-.20,1.14],[-.16,-.06,1.06]],PW(sp3=.5,sp2=.5),'black',.016,.06); chain(o,[[-.16,-.06,1.44],[-.05,-.215,1.31],[.08,-.205,1.15],[.16,-.06,1.06]],PW(sp3=.5,sp2=.5),'black',.016,.06); chain(o,[[.15,.13,1.42],[.0,.19,1.25],[-.15,.12,1.08]],PW(sp3=.5,sp2=.5),'black',.016,.06)
    skirt(B,o,'leatherB',1.06,.38,.12,.20,5,folds=7,amp=.024); belt(B,o,'leather',1.05,.10,0,'rust',.045,False); tabard(B,o,'clothR',1.0,.30,.24,.28,False,.3,2)
    sack(B,o,'linen')
@cs('sarolt','female')
def sarolt(o,B=FB):
    tunic(B,o,'clothW',.90,1.47,.008,.003,8,cut=True); cuirass(B,o,'silver','gold',1.08,1.40,.018,.010); sym(o,lambda:(sleeve(B,o,'clothW',-.08,.6,.012,.006,8),widesleeve(B,o,'clothW','gold',1.25),pauldron(B,o,'silver',2,.85,'gold'),vambrace(B,o,'silver','gold',.008),glove(B,o,'clothW',.003)))
    skirt(B,o,'clothW',1.06,-.02,.34,.05,9,34,folds=13,amp=.034); skirt(B,o,'clothW',1.07,.42,.16,.14,4,34,folds=9,amp=.022,open_=.55); belt(B,o,'gold',1.06,.035,0,'gold',.034,False); cape(B,o,'clothW',1.45,-.0,.30,1.15,.08,4,depth=.5); hood(B,o,'clothW',.0,4,sz=.96); mask(B,o,'silver'); crown(o,'gold',11,.17,1.785,.098)
@cs('huba')
def huba(o,B=MB):
    banyasz(o,B); o.slot='c'; mantle(B,o,'fur',1.20,1.54,.31,.12,.12,3,t=.02,fy=1.45); 
    for s in(-1,1):
        v,f=cone([s*.10,-.02,1.76],[s*.24,-.04,1.90],.028,.004,7); o.add(v,f,one('head',len(v)),'rust')
    chain(o,[[.2,-.05,1.10],[.12,-.24,.98],[-.05,-.27,.92],[-.2,-.10,1.02]],PW(pelvis=1),'rust',.018,.07); tabard(B,o,'leatherB',.98,.34,.30,.34,True,.15,2)
@cs('ond')
def ond(o,B=MB):
    vadasz(o,B); o.p=[p for p in o.p if p['slot']!='h']; o.slot='c'; mantle(B,o,'fur',1.24,1.55,.25,.11,.2,3,t=.016,fy=1.3); helm(B,o,'black','sallet','bone'); antlers(o,1.15,seed=4); eyes(o,'eye',-.128,1.667,.030,.006)
@cs('tas')
def tas(o,B=MB):
    lovagb(o,B); helm(B,o,'black','great','gold'); wings(o); eyes(o,'eye',-.140,1.672,.030,.006)
def lovagb(o,B):
    tunic(B,o,'mail',.84,1.47,.010,.002,cut=True); sym(o,lambda:(sleeve(B,o,'mail',-.1,1,.009,.003),pauldron(B,o,'black',3,1.2,'gold',0),rerebrace(B,o,'black'),couter(B,o,'black',1.1),vambrace(B,o,'black','gold',.03),gauntlet(B,o,'black'),legs(B,o,'leatherB',.008),cuisse(B,o,'black'),poleyn(B,o,'black',1.1),greave(B,o,'black','gold'),sabaton(B,o,'black')))
    cuirass(B,o,'black','gold',1.05,1.46,.045,.03); faulds(B,o,'black',4,1.07,.84,.07); tabard(B,o,'clothB',1.02,.30,.26,.34,True,.18,7); belt(B,o,'leather',1.04,off=.05); scarf(B,o,'fur',1.42,1.55,.030); cape(B,o,'clothB',1.45,.02,.40,1.05,.18,9)
@cs('elod')
def elod(o,B=MB):
    tunic(B,o,'mail',.84,1.47,.010,.002,cut=True); sym(o,lambda:(sleeve(B,o,'mail',-.1,1,.009,.003),pauldron(B,o,'gold',4,1.15,'bark',2),rerebrace(B,o,'gold'),couter(B,o,'gold'),vambrace(B,o,'gold','bark',.028),gauntlet(B,o,'gold'),legs(B,o,'clothB',.008),cuisse(B,o,'gold'),poleyn(B,o,'gold'),greave(B,o,'gold','bark'),sabaton(B,o,'gold')))
    cuirass(B,o,'gold','bark',1.05,1.46,.036,.03); faulds(B,o,'gold',4,1.07,.84,.07); tabard(B,o,'clothB',1.02,.22,.28,.36,True,.25,7); belt(B,o,'leather',1.04,off=.05); mantle(B,o,'fur',1.26,1.54,.28,.11,.2,3,t=.018,fy=1.4); cape(B,o,'clothB',1.45,-.05,.42,1.35,.22,12,depth=.6); hollowface(B,o,'skinP','ember'); crown(o,'bark',13,.24,1.735,.095,branch=True,seed=3); hairback(B,o)
    v,f=sphere((0,-.205,1.30),.030,10,8,(1,.5,1)); o.add(v,f,mix({'sp3':1},len(v)),'ember')
# ===== NPC-k =====
@cs('emese','female')
def emese(o,B=FB):
    tunic(B,o,'cloth',.90,1.48,.014,.005,8); sym(o,lambda:(sleeve(B,o,'cloth',-.12,.6,.016,.008,8),widesleeve(B,o,'cloth'),wraps(B,o,'larmL','linen',.5,1.,5))); skirt(B,o,'cloth',1.05,.02,.20,.05,9,folds=10,amp=.028); mantle(B,o,'clothG',1.08,1.52,.24,.095,.15,8); hood(B,o,'clothG',.03,8,sz=.97,face=False); hollowface(B,o,'skinP',None); v,f,i=fit(B,'head',lin(1.655,1.70,3),14,lambda t,th:.010,-1.9,1.9,rmax=.2,sm=2); o.add(*thick(v,f,.004),one('head',2*len(v)),'linen',50); belt(B,o,'leather',1.05,.03,0,'gold',.03)
@cs('emod')
def emod(o,B=MB):
    body(B,o,'skin',0,lambda c:c[2]<1.535); hollowface(B,o,'skin',None); v,f,i=fit(B,'torso',lin(.42,1.38,14),15,lambda t,th:.024+.03*sst(1.0,.5,t),-1.15,1.15,rmax=.21,sm=4); k=v[:,2]; w=B.near(v,only=['pelvis','sp1','sp2','sp3','thighL','thighR']); o.add(*thick(v,f,.007),np.vstack([w,w]),'leather',50); belt(B,o,'leatherB',1.03,.06,0,'steel',.04)
    sym(o,lambda:(legs(B,o,'cloth',.02,3),boot(B,o,'leatherB',.4),glove(B,o,'leatherB',.010),wraps(B,o,'larmL','leather',.5,.9,3))); beard(B,o)
