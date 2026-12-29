# Sóbánya · Alvilág · Szarvaserdő · Fejedelmi vár
from epulet import *; import terep
def banya(w):
    E=lambda x,y,z,k,a=0,**o: w.ent('el',(x,y,z+.3),a,k=k,esik=1,**o)
    B=dict(terep.BAR)
    def tamok(P,every=5.0,lamp=3): # ácsolat az alagutakban
        P=np.array(P,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:3],axis=0),axis=1))]; n=0
        for t in np.arange(2.5,L[-1]-1.5,every):
            i=min(len(L)-2,int(np.searchsorted(L,t)-1)); f=(t-L[i])/(L[i+1]-L[i]); p=P[i]*(1-f)+P[i+1]*f; d=P[i+1,:2]-P[i,:2]; d/=np.linalg.norm(d); a=math.atan2(d[1],d[0])
            if any(math.hypot((p[0]-c[0])/rx,(p[1]-c[1])/ry)<1 for c,rx,ry,h in terep.TEREM): continue
            r=p[3]
            with w.at(p[0],p[1],p[2]-.1,a):
                h=r*1.28; k=r*.80; [w.beam('gerenda',(0,sg*k*1.02,-.3),(0,sg*k*.86,h),.26) for sg in(-1,1)]; w.beam('gerenda',(0,-k*1.12,h+.08),(0,k*1.12,h+.08),.30)
                n+=1
                if n%lamp==0: w.beam('vas',(0,k*.6,h),(0,k*.6,h-.55),.03,col=False); w.prop('lampas',(0,k*.6,h-.5),0,1.3); w.light((.25,k*.55,h-.75),i=7,r=12,kind='lampa')
        # sín
        for i in range(len(P)-1):
            p,q=P[i],P[i+1]; d=q[:2]-p[:2]; u=A(-d[1],d[0])/np.linalg.norm(d)*.38; m=int(np.linalg.norm(d)/.9)
            [w.beam('vas',(*(p[:2]+u*sg),p[2]+.16),(*(q[:2]+u*sg),q[2]+.16),.05,.09,col=False) for sg in(-1,1)]; [w.beam('gerenda',(*(p[:2]+d*k/m-u*1.7),p[2]+(q[2]-p[2])*k/m+.08),(*(p[:2]+d*k/m+u*1.7),p[2]+(q[2]-p[2])*k/m+.08),.2,.09,col=False) for k in range(m)]
    tamok(B['banya1'],4.6,2); tamok(B['banya2'],5,2); tamok(B['banya3'],6,2)
    def csille(p,rz,tele=True):
        with w.at(*p,rz):
            w.box('vas',(0,0,.78),(1.5,1.0,.75),tx=-.15,faces='xXyYz'); w.box('vas',(0,0,.75),(1.3,.85,.6),faces='',col=False); tele and halom(w,'so',(0,0,1.0),.62,.45,8); [w.lathe('vas',(x,y,.3),[(.2,-.03),(.2,.03)],8,col=False) for x in(-.45,.45) for y in(-.4,.4)]; w.box('gerenda',(0,0,.42),(1.6,.7,.1),col=False)
    csille((-103,-145.6,7.2),2.6); csille((-118,-126,-.95),.7); csille((-83,-119.5,-8.9),-.6); csille((-119.5,-97,-3),1.6,False)
    # sókristály-csoportok
    g=R(3)
    def krist(x,y,z,n=6,s=1.0):
        for k in range(n): a=g.uniform(0,TAU);q=g.uniform(0,.8)*s;h=g.uniform(.5,1.7)*s; t=(math.cos(a)*q*.7,math.sin(a)*q*.7); w.tubep('so',[(x+math.cos(a)*q*.4,y+math.sin(a)*q*.4,z-.3),(x+t[0]*1.2,y+t[1]*1.2,z+h*.75),(x+t[0]*1.6,y+t[1]*1.6,z+h)],lambda u:.20*s*(1-u*.15 if u<.8 else .1),5,col=False)
    for x,y,z in((-109.5,-128,-1),(-123,-117,-1),(-127.4,-101,-3),(-117,-92.6,-3),(-84.5,-122.4,-9),(-75,-113.6,-9)): krist(x,y,z,7,1.2)
    w.ent('tuz',(-111,-122.5,-.95),0,id='banya'); w.light((-116,-120,5),(.75,.85,1),9,16,'gomba',False)
    for x,y,z,k,a in((-93,-146,12,'banyasz',2),(-107,-142,5.5,'banyasz',.5),(-121,-122,-1,'banyasz',0),(-123,-100,-3,'banyasz',1.5),(-119,-94,-3,'banyasz',4),(-125,-102,-3,'elf',1),(-98,-95,-7,'elf',.4),(-90,-112.4,-7.6,'elfkat',2),(-81,-121,-9,'banyasz',2.2),(-77,-116,-9,'banyasz',3),(-65,-120.4,-12,'elfij',2.8)): E(x,y,z,k,a)
    w.ent('targy',(-126,-94.6,-2.6),id='nev_nagy3',esik=1); w.ent('targy',(-85.6,-116.4,-8.6),id='banyasz',esik=1); w.ent('lada',(-119.4,-93.2,-3),-math.pi/2,id='lada_banya',esik=1); w.ent('targy',(-69.5,-116.4,-15),id='csakany',esik=1) if 0 else None
    # sókatedrális: faragott oszlopok, sóoltár
    cx,cy,cz=-38,-100,-17
    for k in range(8):
        a=TAU*k/8+.39; x,y=cx+math.cos(a)*14.2,cy+math.sin(a)*12.2; w.lathe('so',(x,y,cz),[(1.35,-.5),(1.3,.5),(.85,.8),(.78,4),(.85,8),(1.5,10.5),(3.2,14)],12,jit=.10); w.torch((x-math.cos(a)*.75,y-math.sin(a)*.75,cz+2.8),a+math.pi,9)
    for k in range(3): w.lathe('so',(cx+1,cy+15.0,cz-.2+.35*k),[(4.2-k*.8,0),(4.2-k*.8,.35),(.01,.35)],14)
    w.box('so',(cx+1,cy+15.4,cz+1.7),(3,1.2,1.3)); szobor(w,(cx+1,cy+16.2,cz+.9),-math.pi/2,2.0,'gothic_statue',1.4); [gyertyak(w,(cx+1+sg*2.2,cy+13.6,cz+.9),12,.5,3+sg,i=4) for sg in(-1,1)]
    for x,y in((-50,-90),(-27,-110),(-49,-110),(-28,-89)): krist(x,y,cz,9,1.7)
    w.light((cx,cy,cz+12),(.75,.86,1),16,26,'gomba',False)
    w.ent('kod',(-53.6,-111.4,-17),math.radians(53),id='huba',w=6.4,h=6.5,esik=1); w.ent('boss',(-36,-98,cz+.2),2.8,id='huba',r=15,c=[cx,cz,-cy],esik=1); w.ent('kod2',(-20.5,-87,-17),math.radians(-52),id='huba',w=6,h=6.5,esik=1)
    w.ent('tuz',(-14,-85,-19.8),0,id='huba',esik=1); w.ent('uzenet',(-57,-113.4,-15.6),0,id='huba',esik=1)
    w.ent('zona',(-85,-115,-6),id='banya',s=[110,50,82]); [w.light(p,(.55,.75,1),6,13,'gomba',False) for p in((-8,-83,-20),(10,-68,-30),(6,-52,-38),(-6,-39,-46))]; [gombak(w,x,y,z,5,int(x),0,1.0) for x,y,z in((-7,-81.6,-22.8),(11.6,-69,-32),(8,-52.5,-39.6),(-9.4,-39,-48.8))]
def gombak(w,x,y,z,n=6,seed=0,i=5,sc=1.0):
    g=R(seed)
    for k in range(n): a=g.uniform(0,TAU);q=g.uniform(.1,1.0)*sc;h=g.uniform(.2,.9)*sc; w.lathe('csont',(x+q*math.cos(a),y+q*math.sin(a),z-.1),[(.04*sc,0),(.035*sc,h),(.26*sc*g.uniform(.6,1.2),h+.03),(.16*sc,h+.16*sc),(.01,h+.2*sc)],8,col=False)
    if i: w.light((x,y,z+1.2*sc),(.5,.75,1),i,12,'gomba',False)
def alvilag(w):
    cx,cy,z=4,22,-55; g=R(8); E=lambda x,y,k,a=0,**o: w.ent('el',(x,y,z+.6),a,k=k,esik=1,**o)
    # az Életfa lelógó gyökerei
    for k in range(26):
        a=TAU*k/26+g.uniform(-.1,.1); r0=g.uniform(7,20); r1=g.uniform(10,44) if k%3 else g.uniform(20,40); x1,y1=cx+math.cos(a)*r1,cy+math.sin(a)*r1*.9; 
        if math.hypot(x1-4,y1-26)<18: x1,y1=4+(x1-4)*18/max(1,math.hypot(x1-4,y1-26)),26+(y1-26)*18/max(1,math.hypot(x1-4,y1-26))
        w.sima('kereg',[(cx+math.cos(a)*r0*.6,cy+math.sin(a)*r0*.6,z+38),(cx+math.cos(a)*r0,cy+math.sin(a)*r0,z+27),(cx+math.cos(a+.1)*(r0+r1)/2,cy+math.sin(a+.1)*(r0+r1)/2,z+15),(x1,y1,z+5),(x1+g.uniform(-2,2),y1+g.uniform(-2,2),z-1.5)],lambda t,q=g.uniform(1.0,2.3):q*(1-t*.62),9,jit=.10)
    w.lathe('kereg',(cx,cy+34,z),[(5.2,-1),(3.6,4),(3.0,14),(4.5,26),(8,36)],16,jit=.3)
    for k in range(17): a=TAU*k/17+.2; r=g.uniform(22,46); gombak(w,cx+math.cos(a)*r,cy+math.sin(a)*r*.86,z,int(g.integers(4,8)),k,7,g.uniform(.9,2.2))
    # a felejtettek kopjafái a sekély vízben
    for k in range(70):
        a=g.uniform(0,TAU);r=g.uniform(19,50); x,y=cx+math.cos(a)*r,cy+math.sin(a)*r*.87
        if x>42 and y>22 or y<-14: continue
        kopjafa(w,(x,y,z+.1),g.uniform(0,6),g.uniform(1.4,3.4),k,g.uniform(0,.25))
    w.ent('viz',(cx,cy,z+.42),id='to',s=[124,.2,112]); w.ent('zona',(cx,cy,z+14),id='alvilag',s=[124,40,112])
    w.ent('tuz',(6.5,-19,z+1),0,id='to',esik=1); w.ent('uzenet',(1,-16,z+1),0,id='to',esik=1)
    for x,y,k in((-12,-10,'arny'),(16,-9,'arny'),(-28,6,'arny'),(34,2,'arny'),(-36,30,'arny'),(28,48,'arny'),(-14,52,'arny')): E(x,y,k)
    w.ent('targy',(-44,24,z+1),id='nev_nagy4',esik=1); w.ent('targy',(-20,57,z+1),id='lovag',esik=1); w.ent('targy',(40,48,z+1),id='arnykez',esik=1)
    w.ent('kodkor',(4,26,z+.4),id='gyokerevo',r=17,esik=1); w.ent('boss',(4,34,z+.5),-math.pi/2,id='gyokerevo',r=17,c=[4,z,-26],esik=1)
    # kijárat gyökere: felfelé vezető út a kúthoz
    w.ent('tuz',(56,33,-54),0,id='gyoker',esik=1); [w.light(p,(.55,.75,1),6,13,'gomba',False) for p in((70,35,-46),(83,24,-39),(82,6,-31),(80,-10,-23),(81,-28,-15),(67,-39,-6.5),(52,-37,-1),(43,-47,5))]; [gombak(w,x,y,zz,5,int(x),0,.9) for x,y,zz in((71.6,37.6,-49.4),(85,26,-43),(83,3.6,-34),(82.6,-10,-26.4),(82.4,-28,-18.6),(68,-41.6,-10.6),(52,-34.6,-4.2))]
    w.lathe('lap',(38,-50,2.0),[(.01,0),(4.6,0)],20,flip=True) if 0 else None
def erdo(w):
    m=terep.build(); H=lambda x,y: float(m.H[int(round(x-terep.B['x0'])),int(round(y-terep.B['y0']))])
    E=lambda x,y,k,a=0,**o: w.ent('el',(x,y,92),a,k=k,esik=1,**o)
    # romkápolna
    with w.at(148,62,14.05,.3):
        o=[ablak(x,1.6,1.3,3.8) for x in(3.5,8,12.5)]; M='nyers'; W_,D=16,9.5
        w.wall(M,(-8,-D/2),(8,-D/2),0,7,.9,[*o[:1],dict(x=8,w=2,h=3.2,k='p',trim=('ko',.25,.1)),o[2]],top=rom(16,7,61,.55,.6),found=4); w.wall(M,(8,-D/2),(8,D/2),0,9,.9,[ablak(D/2,1.8,2.2,5)],top=rom(D,9.5,62,.7,.45),found=4); w.wall(M,(8,D/2),(-8,D/2),0,7,.9,o,top=rom(16,7,63,.4,.7),found=4); w.wall(M,(-8,D/2),(-8,-D/2),0,8,.9,[dict(x=D/2,w=2.4,h=3.8,k='p',trim=('ko',.3,.15))],top=rom(D,8,64,.6,.5),found=4)
        w.floor('padlo',-8,8,-D/2,D/2,.06,0); [w.column('ko',(x,y,0),[4.6,2.2,4.6,1.4][i],.38,cap=i%2==0) for i,(x,y) in enumerate(((-3,-2.6),(-3,2.6),(3,-2.6),(3,2.6)))]; torm(w,(1,1,.05),18,4,6,'nyers'); w.box('ko',(6.2,0,.6),(1.1,2.4,1.1)); gyertyak(w,(6.2,0,1.15),8,.4,9); w.ent('tuz',(-.4,0,.06),0,id='erdo')
    [E(x,y,k,a) for x,y,k,a in((74,-22,'farkas',2),(80,-17,'farkas',2.4),(94,-3,'elfij',2),(104,10,'farkas',2.6),(110,18,'farkas',2.6),(116,20,'elf',2),(133,46,'vadasz_e',2.4),(160,84,'farkas',-1.6),(153,90,'farkas',-1.8),(152,104,'vadasz_e',-1.6),(142,116,'elfkat',-1),(109,58,'farkas',.8),(98,96,'farkas',1),(108,103,'vadasz_e',1.4),(57,150,'orzo',0),(53,132,'orzo',2.6),(43,112.6,'elfij',.6))]
    w.ent('mini',(98,80,20),-1.2,k='fanyuvo',id='fanyuvo',esik=1); w.ent('targy',(90,84,40),id='nagyfejsze',esik=1); w.ent('targy',(160,56,40),id='vadasz',esik=1); w.ent('targy',(127,40,40),id='nev_kis4',esik=1); w.ent('targy',(168,96,40),id='ij_',esik=1); w.ent('targy',(86,16,40),id='landzsa',esik=1)
    # szarvas tisztása: kőkör
    for k in range(18):
        a=TAU*k/18; x,y=120+math.cos(a)*29,135+math.sin(a)*29; h=2.6+1.8*math.sin(k*1.7)**2; w.box('ko',(x,y,H(x,y)+h/2-.4),(1.3,.8,h+.8),a+.2*math.sin(k),tx=.25,jit=.08)
    w.ent('boss',(120,142,18.2),-math.pi/2,id='szarvas',r=26,c=[120,18,-135],esik=1); w.ent('kodkor',(120,135,18),id='szarvas',r=28.5,esik=1); w.ent('tuz',(105.5,95,30),0,id='szarvas',esik=1)
    w.ent('zona',(122,60,26),id='erdo',s=[150,70,220])
    w.lathe('ko',(120,135,18.0),[(3.4,-.6),(3.4,.22),(.02,.22)],14)
def var(w):
    z0,z1,z2=60.05,72.05,78.05; M='ko'; E=lambda x,y,z,k,a=0,**o: w.ent('el',(x,y,z+.05),a,k=k,**o)
    w.quad('macska',(-90,32,z0),(-30,32,z0),(-30,85,z0),(-90,85,z0),step=1.6); w.quad('lap',(-72,87.5,z1),(-22,87.5,z1),(-22,136,z1),(-72,136,z1),step=1.6); w.quad('lap',(-21.3,84,z2),(31,84,z2),(31,134,z2),(-21.3,134,z2),step=1.8)
    G=lambda x,wd=3.6,h=4.6,z=3.0:dict(x=x,w=wd,h=h,z=z,k='p',trim=(M,.45,.2))
    def fal(p,q,z,h,op=(),th=2.2,c=True):
        w.wall(M,p,q,z-3,z+h,th,op,found=10); d=(A(*q)-p)/math.dist(p,q); n=A(d[1],-d[0])*(th/2-.2); c and w.crenel(M,A(*p)+n,A(*q)+n,z+h,.42)
    # alsó udvar
    fal((-90,32),(-31,32),z0,9,[G(50)]); fal((-31,32),(-31,85),z0,9); fal((-90,85),(-90,32),z0,9,[G(35.2,4,5.2)])
    fal((-31,86),(-57.4,86),z0,13.4,c=False); fal((-62.6,86),(-90,86),z0,13.4,c=False); 
    for (x,y,h,r_,t) in((-90,32,17,4.2,'crenel'),(-31,32,17,4.2,'cone'),(-90,86,22,4.6,'cone')): w.tower(M,(x,y,z0-3),r_,h,1.0,14,[dict(i=k,w=.5,h=1.8,z=9+3*(k%2),k='f') for k in range(0,14,3)],top=t,roofmat='pala',rh=13,found=12)
    [w.tower(M,(-91,y,z0-3),3.0,15.5,.9,12,[dict(i=k,w=.45,h=1.6,z=9,k='f') for k in(4,6,8)],top='crenel',found=12) for y in(44.6,55)]; w.wall(M,(-86.8,45),(-86.8,54.6),z0+5.6,z0+11,1.2,found=0) if 0 else None
    w.ent('ajto',(-90,49.8,z0),math.pi/2,id='var_nagykapu',st='pecset',w=3.9,h=5.2)
    w.stairs(M,(-60,72.4,z0),(-60,87.5,z1),4.8,M,rail=M,under=z0-1)
    w.ent('ajto',(-40,32,z0),0,id='gyokerhid',st='fa',w=3.6,h=4.6,ny=[0,1])
    w.ent('tuz',(-83,49.8,z0),0,id='var')
    # istálló, raktár, ágyús szekér
    haz(w,(-41,76,z0),0,14,8,201,2,4,3,mat0=M,be=False,teto='pala',jet=.4); haz(w,(-80,76,z0),math.pi/2,10,8,203,2,3.6,3,mat0=M,be=False,teto='pala',jet=.4); szobor(w,(-60,56,z0),-math.pi/2,1.9,'horse_statue_01',2.2)
    w.lathe(M,(-60,56,z0),[(4.6,0),(4.6,.3),(4.0,.3),(4.0,.6),(.01,.6)],8); [w.brazier((x,y,z0),12) for x,y in((-84,43),(-84,56.6),(-64,71.5),(-56,71.5),(-43.4,36),(-36.6,36))]
    w.wall(M,(-74,33),(-74,42),z0-1,z0+4,1.0,top=rom(9,5,71),found=1); w.wall(M,(-46,44),(-46,62),z0-1,z0+3.6,1.0,top=rom(18,4.6,72),found=1); torm(w,(-48,50,z0),14,4,11)
    E(-78,46,z0,'orzo',math.pi); E(-76,56,z0,'orzoij',math.pi); E(-64,49,z0,'orzo',math.pi); E(-55,63,z0,'orzo',math.pi); E(-52,39,z0,'orzoij',2.8); E(-38,60,z0,'lovag_e',math.pi); E(-62,68,z0,'orzo',-math.pi/2)
    w.ent('targy',(-34,79,z0+.1),id='nev_nagy5'); w.ent('targy',(-71,36,z0+.1),id='kapupajzs')
    # felső udvar
    fal((-72,136),(-72,87),z1,7.5); fal((-21,136),(-72,136),z1,7.5); w.tower(M,(-72,136,z1-3),4.4,24,1.0,14,[dict(i=k,w=.5,h=1.8,z=9+3*(k%2),k='f') for k in range(0,14,3)],top='cone',rh=14,found=14)
    w.wall(M,(-21.4,136),(-21.4,84),z1-2,z2+.9,1.2,found=4) if 0 else None
    w.wall(M,(-21.4,112.6),(-21.4,136),z1-1,z2+1.0,1.1,found=3); w.wall(M,(-21.4,84),(-21.4,107.4),z1-1,z2+1.0,1.1,found=3); w.stairs(M,(-31.0,110,z1),(-21.3,110,z2),5.0,M,rail=M)
    szo=[(-52,124),(-34,124),(-52,98),(-34,98)]; [szobor(w,(x,y,z1),-math.pi/2 if y>110 else math.pi/2,1.5,'gothic_statue',2.0) for x,y in szo]; w.lathe(M,(-43,111,z1),[(3.6,0),(3.6,.7),(3.2,.7),(3.2,.25),(.01,.25)],16); w.lathe(M,(-43,111,z1),[(.5,0),(.4,2.2),(1.4,2.5),(1.5,2.7),(.02,2.6)],12)
    # vízköpők: ülő szobroknak látszanak
    for x,y,a in((-66,130,-.8),(-66,94,.8),(-26,131,-2.4),(-27,92,2.4)): w.box(M,(x,y,z1+.6),(2,2,1.2)); w.ent('el',(x,y,z1+1.25),a,k='vizkopo',les=1)
    E(-46,104,z1,'lovag_e',-2.4); E(-39,118,z1,'orzo',-2.6); E(-56,111,z1,'orzo',-1.6); E(-61,120,z1,'orzoij',-1.2); E(-31,104,z1,'orzo',math.pi)
    [w.brazier((x,y,z1),12) for x,y in((-64,90),(-56,90),(-31.5,106),(-31.5,114))]; w.ent('tuz',(-66,111,z1),0,id='var2'); w.ent('targy',(-69,133,z1+.1),id='kasza_') if 0 else None; w.ent('lada',(-24.5,97,z1),math.pi,id='lada_var')
    # Nagyterem: x −19…25, y 90…120
    x0,x1,y0,y1=-19,25,90.5,119.5; HH=17
    wn=lambda L,n:[ablak(L*(i+.5)/n,4.6,2.3,9) for i in range(n)]
    os_=wn(44,7); os_[3]=dict(x=21,w=3.4,h=5,k='p',trim=(M,.4,.2)); w.wall(M,(x0,y0),(x1,y0),z2,z2+HH,1.6,os_,found=6); on=wn(44,7); w.wall(M,(x1,y1),(x0,y1),z2,z2+HH,1.6,on,found=6)
    [mullio(w,(x0,y0),(x1,y0),o,z2,glass='uveg' if i%2 else None) for i,o in enumerate(os_) if i!=3]; [mullio(w,(x1,y1),(x0,y1),o,z2,glass='uveg' if i%3 else None) for i,o in enumerate(on)]
    tp=lambda x:HH+max(0,12*(1-abs(x-14.5)/14.5)); w.wall(M,(x0,y1),(x0,y0),z2,z2+HH,1.6,[dict(x=9.5,w=4,h=6,k='p',trim=(M,.6,.3)),dict(x=14.5,w=5,h=5,z=11,k='o',trim=(M,.4,.2))],top=tp,found=6); w.wall(M,(x1,y0),(x1,y1),z2,z2+HH,1.6,[dict(x=13.5,w=2.4,h=3.8,k='p',trim=(M,.35,.2))],top=tp,found=6)
    w.floor('marvany',x0,x1,y0,y1,z2+.10,0); w.quad('vaszon',(x0+1,104.2,z2+.12),(x1-9,104.2,z2+.12),(x1-9,105.8,z2+.12),(x0+1,105.8,z2+.12),col=False,step=1.5) if 0 else None
    for i in range(6):
        for sg in(-1,1): x=x0+4.4+i*7; y=105+sg*8.6; w.column(M,(x,y,z2+.1),12.4,.72,14); 
    for i in range(5): [w.archrib(M,(x0+4.4+i*7,105+sg*8.6),(x0+11.4+i*7,105+sg*8.6),z2+12.5,3.6,.4) for sg in(-1,1)]
    for i in range(7):
        x=x0+4.4+(i-.0)*6.0; w.beam('gerenda',(x,y0,z2+HH-.2),(x,y1,z2+HH-.2),.5,.6,col=False); [w.beam('gerenda',(x,105+sg*14.5,z2+HH),(x,105,z2+HH+11.6),.4,.45,col=False) for sg in(-1,1)]; w.beam('gerenda',(x,105,z2+HH),(x,105,z2+HH+11),.4,col=False); [w.beam('gerenda',(x,105+sg*7,z2+HH),(x,105,z2+HH+6),.28,col=False) for sg in(-1,1)]
    w.gable('pala',x0,x0+15,y0-.4,y1+.4,z2+HH,12.2,.4,sag=.1); w.gable('pala',x1-14,x1,y0-.4,y1+.4,z2+HH,12.2,.4,sag=.1)
    [w.gable('pala',x0+15,x1-14,y0-.4,y1+.4,z2+HH,12.2,0,sag=.1)] if 0 else None
    [tamfal(w,M,(x0+i*7.33,yy,z2),a,15,2.0,1.4) for i in range(7) for yy,a in((y0-.8,-math.pi/2),(y1+.8,math.pi/2)) if not(yy<100 and i==3) or 1 if not (yy<100 and 2<i<4)]
    # trónus emelvény a keleti végen, átfúrva a gyökerekkel
    w.floor(M,x1-8,x1-.6,97,113,z2+.9,.9); w.stairs(M,(x1-9.6,105,z2+.1),(x1-7.9,105,z2+.9),15,rise=.2)
    for sg in(-1,1): # két trónus, a hetedik szék üres
        with w.at(x1-3.4,105+sg*3.0,z2+.9,math.pi): w.box(M,(0,0,.55),(1.6,1.8,1.1)); w.box(M,(-.7,0,2.2),(.35,1.8,4.0)); [w.box(M,(0,s2*.85,1.35),(1.5,.25,.6)) for s2 in(-1,1)]; fiale(w,M,(-.7,.8,4.1),1.6,.3); fiale(w,M,(-.7,-.8,4.1),1.6,.3)
    for k,(a,b) in enumerate((((26,98,z2+14),(18,101,z2)),((26,113,z2+12),(17.5,110,z2)),((10,122,z2+15),(8,115,z2)),((-6,89,z2+15),(-8,95,z2)))): w.sima('kereg',[a,((a[0]+b[0])/2,(a[1]+b[1])/2+1,(a[2]+b[2])/2+3),b,(b[0]-1.5,b[1],b[2]-2)],lambda t:.9*(1-t*.45),8,jit=.1)
    [zaszlo(w,(x0+4.4+i*7,105+sg*7.7,z2+11.6),0 if sg<0 else math.pi,1.7,6.5,i*2+sg) for i in range(6) for sg in(-1,1)]
    [csillar(w,(x0+7.9+i*7,105,z2+HH+4),11,1.6) for i in range(5)]; [w.torch((x0+4.4+i*7,105+sg*7.8,z2+3.4),-sg*math.pi/2,9) for i in range(0,6,2) for sg in(-1,1)]
    w.ent('kod',(x0,110,z2),math.pi/2,id='ondtas',w=4.0,h=6); w.ent('boss',(12,105,z2+.2),math.pi,id='ondtas',r=20,c=[3,78,-105]); w.ent('kod2',(x0+21,y0,z2),0,id='ondtas',w=3.4,h=5)
    w.ent('ajto',(x1,104,z2),math.pi/2,id='var_kelet',st='fa',w=2.4,h=3.8,ny=[-1,0]); w.quad('lap',(25,98,z2),(34,98,z2),(34,111,z2),(25,111,z2))
    # déli erkély → híd az Életfába
    w.wall(M,(-20.5,84.4),(-1.2,84.4),z2-2,z2+1.1,.7,found=3); w.wall(M,(5.2,84.4),(31,84.4),z2-2,z2+1.1,.7,found=3); w.wall(M,(31,84.4),(31,97),z2-2,z2+1.1,.7,found=3); w.wall(M,(31,111),(31,134),z2-2,z2+1.1,.7,found=3)
    w.ent('tuz',(6.5,87.2,z2),0,id='csarnok'); hid(w,(2,84.6,z2),(0,37.4,80.05),4.6,M,'lap',3,46,romos=lambda t,s:(.44<t<.55 and s<0) or (.7<t<.76)); [w.brazier((x,85.6,z2),12) for x in(-1.6,5.8)]
    [szobor(w,(2+sg*3.4,82.6,z2),-math.pi/2,1.2,'gothic_statue',2.6) for sg in(-1,1)] if 0 else None
    w.ent('uzenet',(-1.5,88.5,z2+.1),0,id='korona'); w.ent('zona',(-30,86,86),id='var',s=[128,56,114])
