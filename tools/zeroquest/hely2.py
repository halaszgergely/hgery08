# Porhalom (város) · Fehéregyház
from epulet import *
def varos(w):
    Zl,Zm,Zu=20.05,25.05,30.05
    T=lambda x,y,z,rz=-math.pi/2: w.torch((x,y,z),rz)
    # burkolat a teraszokon
    [w.quad('macska',(x0,y0,Zl),(x1,y0,Zl),(x1,y1,Zl),(x0,y1,Zl),step=1.6) for x0,x1,y0,y1 in((-72.6,1,-151,-121.6),(-79,-72.6,-151,-146.5),(-79,-72.6,-134.6,-121.6))]; w.quad('macska',(-80,-121.5,Zm),(3,-121.5,Zm),(3,-93.6,Zm),(-80,-93.6,Zm),step=1.6); w.quad('macska',(-80,-93.5,Zu),(3.5,-93.5,Zu),(3.5,-63,Zu),(-80,-63,Zu),step=1.6)
    # támfalak (lépcsőnyílásokkal)
    w.wall('nyers',(-80,-121.6),(-63.2,-121.6),Zl-1,Zm+.9,.9,found=3); w.wall('nyers',(-59.8,-121.6),(2,-121.6),Zl-1,Zm+.9,.9,found=3)
    w.wall('ko',(-80,-93.6),(-71.6,-93.6),Zm-1,Zu+.9,.9,found=3); w.wall('ko',(-68.2,-93.6),(3,-93.6),Zm-1,Zu+.9,.9,found=3)
    w.stairs('ko',(-61.5,-130.4,Zl),(-61.5,-121.2,Zm),3.3,'nyers',rail='ko'); w.stairs('ko',(-69.9,-102.4,Zm),(-69.9,-93.2,Zu),3.3,'nyers',rail='ko')
    # keleti városkapu
    w.wall('nyers',(1.6,-122),(1.6,-93),Zm-2,Zm+7.5,2.0,[dict(x=10.6,z=2,w=3.6,h=4.4,k='p',trim=('ko',.4,.2))],found=8); [w.crenel('ko',(1.6+o,-122),(1.6+o,-93),Zm+7.5,.42) for o in(.8,)]; [w.tower('nyers',(2.0,y,Zm-3),2.7,14,.7,12,[dict(i=k,w=.45,h=1.5,z=9,k='f') for k in(0,3,9)],top=t,roofmat='zsindely',rh=7,found=8) for y,t in((-116.4,'cone'),(-106.4,'crenel'))]
    T(-.1,-114.4,Zm+3,math.pi); T(-.1,-108.4,Zm+3,math.pi)
    # külső falak dél és nyugat felé (romos)
    w.wall('nyers',(-80,-152),(2,-152),Zl-1,Zl+6.5,1.8,top=rom(82,7.5,31,.62,.5),found=9); w.wall('nyers',(2,-152),(2,-122),Zl-1,Zl+5,1.8,top=rom(30,6,33,.6,.5),found=9); w.wall('nyers',(-80,-93),(-80,-136.4),Zl-1,Zl+9,1.8,top=rom(43.4,10,35,.62,.4),found=9); w.wall('nyers',(-80,-136.4),(-80,-150),Zl+3.6,Zl+9,1.8,top=rom(13.6,5.4,36,.7,.4),found=0)
    w.wall('ko',(-80,-62.6),(-80,-93),Zu-2,Zu+6.5,1.8,[dict(x=15.4,z=2,w=3.6,h=4.4,k='p',trim=('ko',.4,.2))],found=10); w.wall('ko',(3.4,-62.6),(-80,-62.6),Zu-2,Zu+4.6,1.6,top=rom(83.4,6.6,37,.7,.4),found=10); w.wall('ko',(3.4,-93),(3.4,-62.6),Zu-2,Zu+6,1.8,[dict(x=26.2,z=2,w=3.4,h=4.2,k='p',trim=('ko',.4,.2))],found=10)
    [w.tower('ko',(-80,y,Zu-3),2.6,13.5,.7,12,[dict(i=k,w=.45,h=1.5,z=9,k='f') for k in(0,3,6)],top='crenel',found=9) for y in(-73.2,-81.8)]
    # --- középső terasz: főutca (y −107), házsorok
    r=R(77)
    H=lambda x,y,rz,W,D,sd,em=3,**k: haz(w,(x,y,k.pop('z',Zm)),rz,W,D,sd,em,**k)
    x=-6.5
    for i,(W,D,em) in enumerate([(8,7.5,3),(7,7.5,2),(9,7.5,3),(7.5,7.5,4),(8,7.5,2),(7,7.5,3)]): # északi sor (ajtó délre)
        H(x-W/2,-98.2,0,W,D,100+i,em,teto='pala' if i%2 else 'zsindely',be=i in(2,),rom_=.9 if i==4 else 0); x-=W+(0.7 if i!=2 else 2.6)
    x=-5
    for i,(W,D,em) in enumerate([(7,6.4,2),(8.5,6.4,3),(7,6.4,3),(8,6.4,2),(8.5,6.4,3)]): # déli sor (ajtó északra)
        H(x-W/2,-117.0,math.pi,W,D,120+i,em,teto='zsindely' if i%2 else 'pala',be=i in(1,3),rom_=.9 if i==3 else 0); x-=W+(.7 if i!=1 else 3.2)
    H(-76,-107,math.pi/2,8,6,131,3)
    # kút, szekér, akasztófa
    w.lathe('ko',(-31,-107.6,Zm),[(1.4,0),(1.4,.85),(1.1,.85),(1.1,-.5)],14); [w.beam('gerenda',(-31+s*1.25,-107.6,Zm),(-31+s*1.25,-107.6,Zm+2.6),.16) for s in(-1,1)]; w.gable('zsindely',-32.6,-29.4,-108.7,-106.5,Zm+2.5,.9,.2)
    with w.at(-52,-106,Zm,.5): # szekér
        w.box('fa',(0,0,.95),(3.2,1.7,.12)); [w.box('fa',(0,s*.85,1.25),(3.2,.07,.6)) for s in(-1,1)]; [w.lathe('gerenda',(x,s*1.02,.0),[],1) if 0 else w.tubep('gerenda',[(x+math.cos(a)*.62,s*1.05,.62+math.sin(a)*.62) for a in lin(0,TAU,15)],.06,5,col=False) for x in(-.95,.95) for s in(-1,1)]; [w.beam('gerenda',(x+math.cos(a)*.6,s*1.05,.62+math.sin(a)*.6),(x-math.cos(a)*.6,s*1.05,.62-math.sin(a)*.6),.05,col=False) for x in(-.95,.95) for s in(-1,1) for a in(0,1.05,2.09)]; w.beam('gerenda',(1.6,.4,.85),(3.6,.4,.15),.09); w.beam('gerenda',(1.6,-.4,.85),(3.6,-.4,.15),.09); [w.prop('zsakolt_test',(-.8+k*.8,.2*(-1)**k,1.05),k*.4+1.5,1) for k in range(3)]
    for x,y in((-14,-104.2),(-40,-110.8),(-64,-104)): w.brazier((x,y,Zm),10)
    for i,(x,y) in enumerate([(-9,-103.2),(-19.5,-111.9),(-47,-103.3),(-57,-111.8),(-72,-112)]): T(x,y+(.0),Zm+2.3,-math.pi/2 if y>-107 else math.pi/2) if 0 else None
    with w.at(-60.5,-110.3,Zm): [w.beam('gerenda',(x,0,0),(x,0,4.6),.22) for x in(-2,2)]; w.beam('gerenda',(-2.6,0,4.6),(2.6,0,4.6),.24); [w.prop('akasztott',(x,0,4.5),x,1) for x in(-1.1,.9)]
    for i,(x,y,z) in enumerate([(-3,-103.6,Zm),(-22,-111.2,Zm),(-39.2,-103,Zm),(-66,-112.5,Zm),(-73,-99,Zm)]): w.prop(['wooden_crate_01','wooden_barrels_01','Barrel_01','wooden_crate_02','wine_barrel_01'][i],(x,y,z),i,1,col=(.45,.8))
    E=lambda x,y,z,k,a=0,**o: w.ent('el',(x,y,z+.05),a,k=k,**o)
    E(-11,-107,Zm,'elf',0); E(-16,-105,Zm,'elf',.4); E(-24.5,-109,Zm,'elfkat',0); E(-33.6,-105.6,Zm,'elf',.2,ul=1); E(-37,-108.6,Zm,'elf',.3); E(-46,-108,Zm,'elfkat',0); E(-49.4,-104.2,Zm,'elfij',.1); E(-58,-106,Zm,'elf',0); E(-66,-104,Zm,'elfkat',.4); E(-24,-98,Zm,'elf',-1.4,ul=1); E(-20.5,-117,Zm,'elfkat',1.6)
    w.ent('targy',(-26.4,-96.2,Zm+3.3),id='zsoldos'); w.ent('targy',(-15,-118.3,Zm+.1),id='tarcsa'); w.ent('targy',(-43.6,-113.2,Zm+.1),id='nev_kis2'); w.ent('tuz',(-7.4,-106.4,Zm),0,id='varos'); w.ent('uzenet',(-5.2,-109.6,Zm+.1),0,id='varos')
    # --- alsó terasz: szegénynegyed és a bányakapu
    for i,(x,y,rz,W,D,em) in enumerate([(-10,-128.5,0,8,7,2),(-20.5,-128,0,7,7,2),(-31,-128.4,0,8.5,6.6,1),(-43,-128.6,0,8,6.6,2),(-8,-145.4,math.pi,8,7,1),(-19,-146,math.pi,8,6.4,2),(-31,-145.6,math.pi,7.6,6.6,2),(-43.5,-146,math.pi,9,6.6,1),(-56,-146.4,math.pi,7,6,2)]): H(x,y,rz,W,D,150+i,em,z=Zl,teto='zsindely',mat0='palakofal',be=i in(2,7),rom_=.9 if i in(1,5) else 0)
    for x,y in((-15,-136.5),(-37,-138),(-58,-137)): w.brazier((x,y,Zl),9)
    [w.prop('zsakolt_test',(-50+g*1.0,-135.6+.4*math.sin(g*2),Zl+.05),g*.7,1) for g in range(6)]; halom(w,'hamu',(-48,-140.6,Zl),2.2,1.1,9)
    E(-14,-139,Zl,'elf',0); E(-24,-136,Zl,'elfkat',.2); E(-33,-139.5,Zl,'elf',0); E(-46,-137,Zl,'kutya',0); E(-48,-133.6,Zl,'kutya',.6); E(-60,-135,Zl,'elf',.5); E(-65,-141,Zl,'banyasz',0); w.ent('targy',(-43.5,-146,Zl+.1),id='fokos'); w.ent('targy',(-5.4,-137,Zl+.1),id='nev_kis3'); w.ent('lada',(-31,-127,Zl+.1),-math.pi/2,id='lada_varos')
    # bányakapu
    with w.at(-72.4,-140.3,Zl-.05,math.radians(118)):
        for y in(0,2.4): [w.beam('gerenda',(sg*2.0,y,0),(sg*1.75,y,3.5),.34) for sg in(-1,1)]; w.beam('gerenda',(-2.5,y,3.55),(2.5,y,3.55),.38)
        [w.box('nyers',(sg*4.2,.6,2.2),(4.2,1.4,5.4)) for sg in(-1,1)]; w.box('nyers',(0,.6,5.0),(12.6,1.4,2.4)); w.ent('ajto',(0,-.2,0),0,id='banya',st='racs',w=3.4,h=3.4,kulcs='banyakulcs')
    w.torch((-70.6,-137.2,Zl+2.4),math.radians(20)); 
    # csille-sín
    # --- felső terasz: sikátor → tér
    w.wall('nyers',(-66.6,-93),(-66.6,-62.6),Zu-1,Zu+5.2,1.0,found=2); # nyugati udvar fala
    for i,(x,W,em,be) in enumerate([(-59.5,8.6,3,True),(-49.6,8.4,2,False),(-39.8,8.8,3,False),(-30,8.4,2,False)]): H(x,-87.0,math.pi if i else math.pi,W,6.0,170+i,em,z=Zu,be=False,teto='pala' if i%2 else 'zsindely',jet=.3)
    # sikátor: y −93 … −90.2 között szabad; keletre nyílt udvar
    w.wall('nyers',(-66.6,-90.3),(-63.9,-90.3),Zu-1,Zu+4,.6) ; w.wall('nyers',(-25.6,-90),(-25.6,-84),Zu-1,Zu+4.4,.7,found=1); w.wall('nyers',(-25.6,-84),(-25.6,-62.6),Zu-1,Zu+5.4,1.2,[dict(x=6.8,z=1,w=4.0,h=4.6,k='p',trim=('ko',.45,.2))],found=2)
    E(-73,-88,Zu,'elfkat',1); E(-72,-83,Zu,'elf',0,ul=1); E(-60,-91.7,Zu,'kutya',math.pi); E(-44,-91.7,Zu,'elf',math.pi); E(-31,-91.6,Zu,'elfkat',math.pi); E(-15,-84,Zu,'orzo',math.pi/2); E(-4,-91,Zu,'elfij',2.4); E(-12,-72,Zu,'elf',1.2)
    H(-9.5,-88.2,math.pi/2,7.5,7,181,2,z=Zu); H(-17.5,-67,-math.pi/2,6.6,6.6,182,3,z=Zu); [w.brazier((x,y,Zu),10) for x,y in((-21,-81.4),(-21,-72.8),(-4,-79))]
    w.ent('ajto',(2.5,-66.8,Zu),math.pi/2,id='kapu_varos',st='racs',w=3.2,h=4.2,ny=[-1,0]); w.ent('uzenet',(-22,-79.8,Zu+.1),0,id='kond'); w.ent('kod',(-25.6,-77.2,Zu),math.pi/2,id='kond',w=4.0,h=4.6); w.ent('targy',(-74.6,-65.6,Zu+.1),id='buzogany')
    # tér: Kond arénája x −65…−26, y −83.6…−63
    [w.brazier((x,y,Zu),12) for x,y in((-29,-66),(-29,-82),(-63,-66),(-63,-82))]
    with w.at(-45,-73.5,Zu): # vesztőhely közepén négy cölöp (Kond „felnégyelt”)
        w.lathe('ko',(0,0,0),[(2.6,0),(2.6,.28),(2.1,.28),(2.1,.56),(.01,.56)],8); w.lathe('ko',(0,0,.56),[(.5,0),(.38,2.6),(.6,2.8),(.6,3.0),(.02,3.1)],8)
        for a in(.8,2.4,3.9,5.5): w.lathe('gerenda',(math.cos(a)*1.6,math.sin(a)*1.6,.3),[(.14,0),(.12,4.4),(.02,4.9)],6); lakanc(w,(math.cos(a)*1.6,math.sin(a)*1.6,4.4),1.6)
    # városháza az északi oldalon
    haz(w,(-46,-60.2+(-1.2),Zu),0,14,5.4,190,3,3.6,3.0,mat0='ko',jet=.5); szobor(w,(-34.5,-66,Zu),-math.pi/2,1.2,'horse_statue_01',1.4); torm(w,(-56,-68,Zu),12,3,5)
    w.ent('boss',(-52,-74,Zu+.1),0,id='kond',r=19,c=[-45,30,74]); w.wall('ko',(-66.6,-84),(-64,-84),Zu,Zu+4,.6)
    w.ent('kod2',(-66.6,-77.8,Zu),math.pi/2,id='kond',w=4,h=4.4)
    w.ent('tuz',(-73,-76.2,Zu),0,id='ter'); w.ent('zona',(-38,-107,34),id='varos',s=[84,40,92])
def _nyugati_kapu_kivagas(w): pass
def egyhaz(w):
    z=42.05; g=R(9)
    w.quad('lap',(-189,-80,z-.02),(-104,-80,z-.02),(-104,8,z-.02),(-189,8,z-.02),step=1.8)
    w.ent('zona',(-146,-36,62),id='egyhaz',s=[92,60,98])
    # előudvar
    w.wall('templom',(-106.5,-54),(-106.5,-78),z,z+4.4,1.2,top=rom(24,4.4,41,.6,.5),found=6); w.wall('templom',(-106.5,2),(-106.5,-42),z,z+4.4,1.2,top=rom(44,4.4,42,.6,.5),found=6); w.wall('templom',(-106,-78),(-186,-78),z,z+4.2,1.2,top=rom(80,4.2,43,.6,.5),found=6); w.wall('templom',(-187,-78),(-187,6),z,z+4.4,1.2,top=rom(84,4.4,44,.6,.5),found=6)
    [w.box('templom',(-106.5,y,z+2.6),(1.8,1.8,5.2)) for y in(-53.6,-42.4)]; [szobor(w,(-106.5,y,z+4.9),0,1.1,'gothic_statue',.4) for y in(-53.6,-42.4)]
    w.ent('tuz',(-111,-60,z),0,id='egyhaz')
    [szobor(w,(x,y,z),math.pi/2 if y<-38 else -math.pi/2,1.15,'gothic_statue',1.5) for x in(-110.5,-115.5) for y in(-44.5,-31.5)]
    for k in range(26):
        x,y=g.uniform(-119,-109),(g.uniform(-28,0) if k%2 else g.uniform(-76,-64)); sirko(w,(x,y,z),g.uniform(-.2,.2)+math.pi/2,k)
    E=lambda x,y,k,a=0,**o: w.ent('el',(x,y,z+.1),a,k=k,**o)
    E(-116,-52,'pap',0); E(-114,-33,'elfkat',0); E(-112,-22,'elf',.2); E(-116,-12,'pap',-.6); E(-115,-68,'elfkat',.5)
    # --- székesegyház: helyi x nyugatra
    with w.at(-122,-38,z,math.pi):
        M='templom'; HN=22; HA=10; B_=6.0; nb=4; Lh=nb*B_
        # homlokzat
        w.wall(M,(0,12.4),(0,-12.4),0,HN+2,1.6,[dict(x=12.4,w=4.6,h=7.6,k='p',trim=('ko',.8,.5)),dict(x=12.4,w=7.2,h=7.2,z=11.2,k='o',trim=('ko',.5,.3)),ablak(4.2,3.2,1.8,5.4),ablak(20.6,3.2,1.8,5.4)],top=lambda x:HN+2+max(0,9.5*(1-abs(x-12.4)/6.8)) if abs(x-12.4)<6.8 else HA+5.5,found=5)
        for k in range(12): a=TAU*k/12; w.beam('ko',(0,math.cos(a)*.7,14.8+math.sin(a)*.7),(0,math.cos(a)*3.5,14.8+math.sin(a)*3.5),.16,col=False)
        w.tubep('ko',[(0,math.cos(a)*1.9,14.8+math.sin(a)*1.9) for a in lin(0,TAU,25)],.10,5,col=False); w.tubep('ko',[(0,math.cos(a)*.7,14.8+math.sin(a)*.7) for a in lin(0,TAU,17)],.12,5,col=False)
        w.quad('uveg',(-.1,3.5,11.3),(-.1,-3.5,11.3),(-.1,-3.5,18.3),(-.1,3.5,18.3),col=False,step=3)
        w.stairs('ko',(-3.6,0,0),(-1.0,0,.55),9,rise=.18); w.box('ko',(-.2,0,.27),(2.2,9.6,.56))
        for sg in(-1,1): sztorony(w,M,(2.4,sg*16.2,0),7.4,33,1.0,[(k,dict(x=3.7,w=1.7,h=6,z=24,k='p',trim=('ko',.2,.12))) for k in range(4)]+[(k,dict(x=3.7,w=1.3,h=4.4,z=13,k='p',trim=('ko',.2,.12))) for k in(0,1,2,3)],top='sisak' if sg>0 else 'rom',rh=21,found=6); torm(w,(-5,-16,0),16,4,8,M,(.4,1.3))
        # árkádfalak + gádorfal
        for sg in(-1,1):
            op=[]
            for b in range(nb): x=b*B_+3; op+=[dict(x=x,w=4.5,h=8.2,k='p',trim=('ko',.35,.14)),dict(x=x-1.1,z=10.6,w=1.2,h=2.2,k='p'),dict(x=x+1.1,z=10.6,w=1.2,h=2.2,k='p'),dict(x=x,z=14.4,w=2.5,h=5.4,k='p',trim=('ko',.22,.12))]
            p,q=((0,6.4),(Lh,6.4)); 
            if sg<0: w.wall(M,(0,-6.4),(Lh,-6.4),0,HN,1.3,op,found=1,ends=False)
            else: w.wall(M,(Lh,6.4),(0,6.4),0,HN,1.3,[dict(o,x=Lh-o['x']) for o in op],found=1,ends=False)
            for b in range(nb+1): w.lathe('ko',(b*B_,sg*5.75,0),[(.34,0),(.30,15)],8,col=False); w.box('ko',(b*B_,sg*6.4,.3),(1.9,1.9,.6)); w.box('ko',(b*B_,sg*6.4,5.0),(1.8,1.7,.28),col=False); w.lathe('ko',(b*B_,sg*5.7,14.6),[(.3,0),(.62,.5),(.66,.6)],8,col=False)
            for b in range(nb): x=b*B_+3; mullio(w,(0,sg*6.4),(Lh,sg*6.4),dict(x=x,z=14.4,w=2.5,h=5.4),0,glass='uveg' if (b+sg)%3 else None)
            # oldalhajó
            oa=[ablak(b*B_+3,2.4,2.2,5.4) for b in range(nb)]
            if sg<0: w.wall(M,(0,-12.4),(Lh,-12.4),0,HA,1.1,oa,found=4,ends=False)
            else: w.wall(M,(Lh,12.4),(0,12.4),0,HA,1.1,[dict(o,x=Lh-o['x']) for o in oa],found=4,ends=False)
            for i,o in enumerate(oa): mullio(w,(0,sg*12.4),(Lh,sg*12.4),o,0,glass='uveg' if i%2 else None)
            for b in range(nb): (b!=2 or sg>0) and w.vault('vakolat',b*B_,(b+1)*B_,min(sg*6.9,sg*11.9),max(sg*6.9,sg*11.9),5.6,3.4,'ko',5)
            a_=[(0,sg*13,HA),(Lh,sg*13,HA),(Lh,sg*6.9,HA+3.6),(0,sg*6.9,HA+3.6)]; w.quad('pala',*a_,flip=sg>0); w.quad('fa',*[(p[0],p[1],p[2]-.15) for p in a_],flip=sg<0,col=False)
            for b in range(nb+1): x=b*B_; tamfal(w,M,(x,sg*12.9,0),sg*math.pi/2,14,1.8,1.1); fiale(w,M,(x,sg*13.6,13.6),4.2,.55); pts=[(x,sg*(13.4-6.2*t),13+5.2*math.sin(t*1.5)) for t in lin(0,1,7)]; [w.beam('ko',p,q,.5,.6,col=False) for p,q in zip(pts,pts[1:])]
        for b in range(nb): b!=1 and w.vault('vakolat',b*B_,(b+1)*B_,-5.8,5.8,15.2,5.8,'ko',6); w.archrib('ko',(b*B_,-5.8),(b*B_,5.8),15.2,5.8,.22)
        torm(w,(9,1,0),14,3.2,3,M,(.3,1.1)); [w.gable('pala',x0,x1,-7,7,HN,9.4,.3,sag=.1) for x0,x1 in((0,6.5),(11.5,Lh))]
        w.floor('mozaik',-.8,Lh+.1,-12.4,12.4,.55,.5)
        # keresztház és kórus = aréna
        X0,X1,Y=Lh,Lh+21,15.5; HX=24
        def nagy(p,q,op): w.wall(M,p,q,0,HX,1.4,op,found=6,ends=False)
        W3=lambda L,n:[ablak(L*(i+.5)/n,5.5,2.6,13.5) for i in range(n)]
        nagy((X0,-Y),(X1,-Y),W3(21,3)); nagy((X1,Y),(X0,Y),W3(21,3)[:1]+W3(21,3)[2:]+[dict(x=10.5,w=2.6,h=4.4,k='p',trim=('ko',.35,.2))]); 
        for sg in(-1,1): 
            for i,o in enumerate(W3(21,3)): (sg<0 or i!=1) and mullio(w,(X0,sg*Y),(X1,sg*Y),o,0,glass='uveg' if i!=2 else None,bars=2)
            w.wall(M,(X0,-Y) if sg<0 else (X0,12.4),(X0,-12.4) if sg<0 else (X0,Y),0,HX,1.4,ends=False,found=4) if 0 else None
            w.wall(M,(X0,sg*Y),(X0,sg*6.4),0,HX,1.3,[dict(x=6.0,w=3.6,h=7.2,k='p',trim=('ko',.3,.15))],found=4,ends=False)
        w.wall(M,(X0,6.4),(X0,-6.4),14.5,HX,1.3,ends=False,found=0); w.archrib('ko',(X0,-5.9),(X0,5.9),9.0,6.0,.45)
        ap=[(X1,-Y),(X1,-6.6),(X1+4.6,-6.6),(X1+8.6,-2.8),(X1+8.6,2.8),(X1+4.6,6.6),(X1,6.6),(X1,Y)]
        for i,(p,q) in enumerate(zip(ap,ap[1:])): LL=math.dist(p,q); o=[ablak(LL/2,4.6,min(2.4,LL-1.6),13.5)] if i in(2,3,4) else []; nagy(p,q,o); [mullio(w,p,q,x,0,glass='uveg') for x in o]
        w.floor('mozaik',X0,X1,-Y,Y,.55,.5); w.floor('marvany',X1,X1+8.6,-6.6,6.6,.85,.6); w.stairs('ko',(X1-1.0,0,.55),(X1+.1,0,.85),12,rise=.15)
        # boltozat: sarkokon maradt, középen nyitott
        for bx in(0,2): [w.vault('vakolat',X0+7*bx,X0+7*bx+7,y0,y0+7.75,16.5,6.6,'ko',6) for y0 in(-15.5,-7.75,0,7.75) if not(bx==0 and y0 in(-7.75,))]
        w.vault('vakolat',X0+7,X0+14,-15.5,-7.75,16.5,6.6,'ko',6); w.quad('pala',(X1,-7,HX),(X1+9,-7,HX),(X1+9,7,HX),(X1,7,HX)); w.lathe('vakolat',(X1+2,0,17.4),[(6.8*math.cos(t),5.2*math.sin(t)) for t in lin(0,1.55,7)],16,flip=True,col=False)
        [w.column('ko',(X0+7*i,sg*7.75,.55),15.95,.72,14) for i in(1,2) for sg in(-1,1)]; torm(w,(X0+10.5,3,.55),12,2.6,4,M,(.3,.9))
        # oltár: csontokból és nevekből
        w.box('marvany',(X1+5.6,0,1.5),(1.3,3.4,1.3)); w.box('marvany',(X1+5.6,0,2.2),(1.6,3.8,.14),col=False); gyertyak(w,(X1+5.6,0,2.27),16,.6,1,i=6); [gyertyak(w,(X1+3.0,sg*5.0,.85),22,.9,2+sg,i=5) for sg in(-1,1)]; [gyertyak(w,(X0+1.4,sg*12.8,.55),18,.9,5+sg,i=5) for sg in(-1,1)]; w.prop('nagy_ikon',(X1+8.0,0,.85),math.pi,1.0) if 0 else None
        szobor(w,(X1+7.4,0,.85),math.pi,2.6,'gothic_statue',2.2)
        [zaszlo(w,(x,sg*(Y-.9),15.5),0 if sg<0 else math.pi,2.2,9,int(x+sg*5)) for x in(X0+7,X0+14) for sg in(-1,1)]; [zaszlo(w,(b*B_,sg*5.35,9.6),0 if sg<0 else math.pi,1.1,4.6,b*3+sg) for b in(1,2,3) for sg in(-1,1)]
        for b in range(nb):
            for sg in(-1,1): (b*3+sg)%4 and pad_(w,(b*B_+2.0,sg*3.0,.55),math.pi/2+.1*math.sin(b*5+sg),3.6); (b+sg)%3 and pad_(w,(b*B_+4.4,sg*3.0,.55),math.pi/2+.14*math.sin(b*7+sg),3.6)
        csillar(w,(3,0,20.6),12,1.4); csillar(w,(15,0,20.6),12,1.4); csillar(w,(21,0,20.6),11.5,1.4)
        [w.torch((b*B_,sg*5.4,3.2),-sg*math.pi/2,9) for b in(1,2,3) for sg in(-1,1)]
        e=lambda x,y,k,a=0,**o: w.ent('el',(x,y,.65),a,k=k,**o)
        e(5,1.2,'elfkat',math.pi); e(9.5,-3,'pap',math.pi); e(14.5,2.6,'pap',math.pi); e(18,-.5,'orzo',math.pi); e(7,9.4,'elf',math.pi,ul=1); e(16,-9.6,'pap',math.pi/2); e(20.6,9.4,'elfkat',math.pi)
        w.ent('targy',(1.6,9.6,.6),id='barat'); w.ent('targy',(22.4,-9.6,.6),id='nev_nagy2'); w.ent('lada',(21.8,13.4,.55),math.pi,id='lada_egyhaz') if 0 else None
        w.ent('kod',(X0,0,.55),math.pi/2,id='sarolt',w=11.4,h=9); [w.ent('kod',(X0,sg*(9.5),.55),math.pi/2,id='sarolt',w=3.6,h=6.4) for sg in(-1,1)]
        w.ent('boss',(X0+14,0,.6),math.pi,id='sarolt',r=16,c=[-122-X0-10.5,42,38]); w.ent('kod2',(X0+10.5,Y,.55),0,id='sarolt',w=2.6,h=4.4)
    # kerengő északon: (−166…−142, −20…2)
    x0,x1,y0,y1=-168.5,-144.5,-20.6,2.0; w.quad('macska',(x0+4,y0+4,z+.04),(x1-4,y0+4,z+.04),(x1-4,y1-4,z+.04),(x0+4,y1-4,z+.04))
    q=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]; qi=[(x0+4,y0+4),(x1-4,y0+4),(x1-4,y1-4),(x0+4,y1-4)]
    for i in range(4):
        a,b=q[i],q[(i+1)%4]; L=math.dist(a,b); i and w.wall('templom',a,b,z,z+4.6,.8,([dict(x=L-3.0,w=2.6,h=3.6,k='p',trim=('ko',.3,.15))] if i==1 else []),found=5)
        a,b=qi[i],qi[(i+1)%4]; L=math.dist(a,b); n=int(L/2.7); w.wall('ko',a,b,z,z+4.2,.5,[dict(x=L*(k+.5)/n,w=L/n-.45,h=3.5 if k==n//2 else 2.7,z=0 if k==n//2 else .8,k='p') for k in range(n)],found=1)
        a,b,c,d=q[i],q[(i+1)%4],qi[(i+1)%4],qi[i]; w.quad('zsindely',(*a,z+5.6),(*b,z+5.6),(*c,z+4.2),(*d,z+4.2)); w.quad('fa',(*a,z+5.4),(*b,z+5.4),(*c,z+4.05),(*d,z+4.05),flip=True,col=False)
    fa(w,((x0+x1)/2,(y0+y1)/2,z),9,.4,50); w.ent('tuz',(-149.6,-17.6,z),0,id='kerengo'); [gyertyak(w,(x0+1,y,z),9,.4,int(-y),i=3) for y in(-16,-4)]; E(-166.4,-8,'pap',0); E(-156,.2,'pap',-1.5); w.ent('targy',(-166.6,.2,z+.1),id='gyogyitas')
    # híd a várhoz
    w.wall('templom',(-126,5.0),(-136,5.0),z,z+7,1.6,[dict(x=5,w=4,h=5,k='p',trim=('ko',.45,.2))],found=8); hid(w,(-131,5.5,42),(-91.5,50,59.9),5.4,'ko','lap',4,52,romos=lambda t,s:(.32<t<.42 and s>0) or (.62<t<.7 and s<0))
    [w.brazier((x,y,z),12) for x,y in((-128,2),(-134,2),(-109,-54.5),(-109,-41.5),(-119.6,-44),(-119.6,-32))]
    w.ent('targy',(-128,-71,z+.1),id='pallos'); w.ent('el',(-112,26,51.6),2.6,k='orzo'); w.ent('el',(-121.5,16,47.4),2.6,k='elfij')
