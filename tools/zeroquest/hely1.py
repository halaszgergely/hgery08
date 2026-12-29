# Életfa · Névtelenek sírja · Hamuszállás
from epulet import *
def eletfa(w):
    cx,cy=0,20
    def rad(a,z):
        base=17.5+12*np.exp(-np.maximum(0,z-8)/11)+7*sm01((z-88)/26); rid=1+.075*np.sin(a*9+np.sin(z*.05)*1.3)+.05*np.sin(a*17+z*.04)+.10*(vn(np.cos(a)*3+7,np.sin(a)*3+z*.05,3)-.5)*2
        return base*rid
    def sm01(t): t=np.clip(t,0,1); return t*t*(3-2*t)
    na=120; Z=np.r_[lin(-8,40,26),lin(42,113,50)]; al=lin(0,TAU,na+1); aa,zz=np.meshgrid(al,Z,indexing='ij'); r=rad(aa,zz); P=np.stack([cx+np.cos(aa)*r,cy+np.sin(aa)*r,zz],2); uv=np.stack([aa*22,zz],2)
    dA=math.radians(9) # kapu a kéregben (észak)
    def kivag(P,uv,flip,hole):
        G=P.reshape(-1,3); n0=len(w.parts); c0=len(w.col); w.patch('kereg',P,uv,flip=flip); 
        mt,V,N,U,F,o=w.parts[-1]; k=~hole(V[F].mean(1)); w.parts[-1]=(mt,V,N,U,F[k],o); w.col[-1]=(w.col[-1][0],w.col[-1][1][~hole(w.col[-1][0][w.col[-1][1]].mean(1))])
    lyuk=lambda c:(np.abs(c[:,0]-cx)<2.6)&(c[:,1]>cy)&(c[:,2]>79.5)&(c[:,2]<86.5)
    kivag(P,uv,False,lyuk)
    # belső üreg
    Zi=lin(79,113,28); ai,zi=np.meshgrid(lin(0,TAU,73),Zi,indexing='ij'); ri=11.6+.8*(vn(np.cos(ai)*4,np.sin(ai)*4+zi*.2,8)-.5)*2; Pi=np.stack([cx+np.cos(ai)*ri,cy+np.sin(ai)*ri,zi],2); kivag(Pi,np.stack([ai*11,zi],2),True,lambda c:(np.abs(c[:,0]-cx)<2.2)&(c[:,1]>cy)&(c[:,2]<86))
    # kéregalagút
    al2=lin(-.25,math.pi+.25,13); yy=lin(cy+10.6,cy+20.5,9); a2,y2=np.meshgrid(al2,yy,indexing='ij'); k=2.35+.5*vn(a2*2,y2*.7,4); T=np.stack([cx+np.cos(a2)*k,y2,80+np.maximum(-.3,np.sin(a2))*k*2.1],2); w.patch('kereg',T,np.stack([a2*2.4,y2],2),flip=True)
    w.quad('kereg',(cx-3,cy+9.5,80),(cx+3,cy+9.5,80),(cx+3,cy+21,80),(cx-3,cy+21,80))
    w.lathe('kereg',(cx,cy,80),[(0.01,0),(12.3,0)],36,flip=True)
    a_end=w.spiral('gerenda',(cx,cy),7.4,11.4,80,112,a0=math.radians(-40),turn=TAU*2.9,cw=1,pole=False,rise=.2)
    for i in range(1,26): z=80+i*1.24; a=math.radians(-40)+TAU*2.9*(z-80)/32; w.beam('gerenda',(cx+math.cos(a)*7.5,cy+math.sin(a)*7.5,z-.1),(cx+math.cos(a)*7.5,cy+math.sin(a)*7.5,z+1.05),.14); b=a+TAU*2.9*1.24/32; i<25 and w.beam('gerenda',(cx+math.cos(a)*7.5,cy+math.sin(a)*7.5,z+1),(cx+math.cos(b)*7.5,cy+math.sin(b)*7.5,z+2.24),.10)
    w.lathe('kereg',(cx,cy,80),[(2.6,-1),(1.7,2),(1.5,16),(1.9,28),(3.2,32.0)],14,jit=.12)
    for k in range(6): z=84+k*4.6; a=math.radians(-40)+TAU*2.9*(z-80)/32+.35; w.light((cx+math.cos(a)*10.8,cy+math.sin(a)*10.8,z+2.4),(.55,.75,1),5,11,'gomba',False); w.lathe('csont',(cx+math.cos(a)*11.1,cy+math.sin(a)*11.1,z+1.9),[(.05,0),(.05,.25),(.3,.28),(.04,.5)],7,col=False)
    # a Korona: a kidőlt csúcs csonkja, aréna
    aw=1.25; a0=a_end-aw
    rr=np.r_[.01,3.2,7.2,11.7,lin(14,25,7)]; al=lin(0,TAU,97); a,q=np.meshgrid(al,rr,indexing='ij'); PZ=np.stack([cx+np.cos(a)*q,cy+np.sin(a)*q,112+.10*(vn(np.cos(a)*q*.4,np.sin(a)*q*.4,2)-.5)+np.maximum(0,q-21)**1.6*.35],2)
    def hl(c): ang=(np.arctan2(c[:,1]-cy,c[:,0]-cx)-a0)%TAU; q=np.hypot(c[:,0]-cx,c[:,1]-cy); return (ang<aw)&(q>7.2)&(q<11.7)&(c[:,2]<113)
    kivag(PZ,np.stack([PZ[:,:,0],PZ[:,:,1]],2),True,hl); 
    for t in(7.1,11.9):
        pts=[(cx+math.cos(b)*t,cy+math.sin(b)*t,112) for b in lin(a0,a_end,8)]
        for p,q_ in zip(pts,pts[1:]): w.beam('kereg',(p[0],p[1],112.45),(q_[0],q_[1],112.45),.35,.95); w.quad('kereg',(p[0],p[1],110.5),(q_[0],q_[1],110.5),(q_[0],q_[1],112.1),(p[0],p[1],112.1),flip=t<9)
    p,q_=[(cx+math.cos(a0)*t,cy+math.sin(a0)*t,112.45) for t in(7.1,11.9)]; w.beam('kereg',p,q_,.35,.95)
    # óriáságak
    g=R(5)
    def ag(p,d,L,r,dep,seed):
        h=R(seed); pts=[np.array(p,float)]; d=np.array(d,float); n=7
        for i in range(n): d=d+h.normal(0,.13,3)+np.array([0,0,.05]); d/=np.linalg.norm(d); pts.append(pts[-1]+d*L/n)
        w.tubep('kereg',pts,lambda t:r*(1-t*.72)*(1+.06*math.sin(t*20)),max(5,int(5+r*1.6)),col=dep==0)
        if dep<3:
            for k in range(3 if dep else 4): i=2+int(h.integers(0,n-2)); dd=d+h.normal(0,.62,3); dd/=np.linalg.norm(dd); ag(pts[i],dd,L*h.uniform(.45,.68),r*(1-i/n*.72)*.55,dep+1,seed*7+k+1)
    for k in range(7):
        b=TAU*k/7+.35; e=[.55,.85,.4,1.0,.6,.9,.5][k]; ag((cx+math.cos(b)*15.5,cy+math.sin(b)*15.5,99.5),(math.cos(b)*math.cos(e),math.sin(b)*math.cos(e),math.sin(e)+.45),[62,84,55,90,66,80,58][k],[4.6,6,4.2,6.4,4.8,5.6,4.4][k],0,k+11)
    # kérgek a perem körül (láthatatlan fal is)
    w.lathe('kereg',(cx,cy,112),[(24.4,-1),(24.6,9)],48,flip=True,ren=False)
    for k in range(22): b=TAU*k/22+g.uniform(-.1,.1); w.tubep('kereg',[(cx+math.cos(b)*24,cy+math.sin(b)*24,109),(cx+math.cos(b)*25,cy+math.sin(b)*25,113+g.uniform(0,2)),(cx+math.cos(b+.05)*26,cy+math.sin(b+.05)*26,115+g.uniform(0,5))],lambda t:2.0*(1-t)**.7+.05,7,jit=.2)
    # nagy gyökerek a szakadékba
    for k,(b,L,z1) in enumerate([(-1.0,62,2),(-1.9,58,-8),(-2.6,66,6),(3.05,70,8),(.1,48,6),(-.45,60,9),(.62,52,8)]):
        d=np.array([math.cos(b),math.sin(b)]); q=lambda t,z:(cx+d[0]*t,cy+d[1]*t,z); gyokerut(w,[q(14,30),q(26,24),q(38,14+3*(k%2)),q(L*.8,z1+6),q(L,z1-10)],[6.5,5.4,4.2,3.2,1.6],walk=False,seed=k)
    # Gyökérhíd: vár → Hamuszállás
    gyokerut(w,[(-40,40,58.6),(-40,30,59.6),(-39,16,54.8),(-31,-6,47.6),(-10,-24,41),(12,-35.5,35),(29,-44.6,30.8),(35,-47.5,30.1)],[3.4,3.6,3.9,3.9,3.8,3.6,3.3,3.0],seed=9)
    for i,(x,y,z) in enumerate([(-40.5,24,57.6),(-34.5,2,50.6),(-20,-16.5,44.4),(1,-30.5,38)]): w.lathe('csont',(x,y,z+.1),[(.05,0),(.05,.5),(.4,.54),(.05,.8)],7,col=False); w.light((x,y,z+1.3),(.55,.75,1),3.5,9,'gomba',False)
    w.ent('targy',(-36.6,9,52.4),id='nev_nagy1',esik=1)
    # Korona berendezése
    w.lathe('kereg',(cx,cy-13,112),[(1.6,-.2),(1.1,.5),(1.35,.9)],9,jit=.08); w.ent('kehely',(cx,cy-13,113.0),id='kehely')
    w.ent('boss',(cx,cy-6,112.1),math.pi/2,id='elod',r=21,c=[cx,112,-cy]); w.ent('zona',(cx,cy,118),id='korona',s=[56,22,56])
def temeto(w):
    # kripta (kezdőhely): sziklába vájt kamra a domb alatt
    w.ent('zona',(152,-166,9),id='sir',s=[20.6,9,13.6])
    with w.at(152,-166,6):
        W,D,H=20,13,5.2; q=[(-W/2,-D/2),(W/2,-D/2),(W/2,D/2),(-W/2,D/2)]
        w.wall('ko',q[0],q[1],0,H,1.2,found=2); w.ent('kezdo',(6.6,-2.6,.1),math.radians(150)); w.box('ko',(7.4,-4.6,.3),(1.15,2.3,.6),.1); w.box('ko',(5.4,-5.2,.1),(1.2,2.4,.16),1.1); w.wall('ko',q[1],q[2],0,H,1.2,found=2); w.wall('ko',q[2],q[3],0,H,1.2,found=2); w.wall('ko',q[3],q[0],0,H,1.2,[dict(x=6.5,w=2.6,h=3.6,k='p',trim=('ko',.35,.2))],found=2)
        w.floor('padlo',-W/2-.6,W/2+.6,-D/2-.6,D/2+.6,.08,0)
        for i in range(3): w.vault('ko',-W/2+i*W/3,-W/2+(i+1)*W/3,-D/2,0,2.7,2.3,'ko',5); w.vault('ko',-W/2+i*W/3,-W/2+(i+1)*W/3,0,D/2,2.7,2.3,'ko',5)
        [w.column('ko',(-W/2+i*W/3,0,0),2.75,.36) for i in(1,2)]; w.quad('ko',(-W/2,-D/2,H),(W/2,-D/2,H),(W/2,D/2,H),(-W/2,D/2,H)); w.gable('pala',-W/2,W/2,-D/2,D/2,H,4.5,.5)
        for i in range(6): x=-7.2+i*2.9; (x<4.2) and (w.box('ko',(x,-D/2+1.5,.45),(1.15,2.3,.9)),w.box('ko',(x+.15*(i%2),-D/2+1.55,.98),(1.3,2.45,.18),.06*(i%3)))
        for i in range(5): x=-5.6+i*2.9; w.box('ko',(x,D/2-1.6,.45),(1.15,2.3,.9)); (i!=2) and w.box('ko',(x,D/2-1.6,.98),(1.3,2.45,.18),.03*i)
        gyertyak(w,(-3,-4.2,1.08),9,.4,1); gyertyak(w,(3.2,4.8,1.08),8,.4,2); gyertyak(w,(8.8,3.2,.08),12,.6,3,i=4)
        w.ent('uzenet',(3.4,-1.2,.1),0,id='kezdet'); w.ent('targy',(-1.5,-.4,.15),id='kezdo_fegyver'); w.ent('el',(-7,1.2,.1),0,k='elf0',ul=1); w.ent('el',(-4.2,-2.6,.1),.4,k='elf0')
    # út menti sírok
    g=R(4); P=[]
    U=[(141,-166),(136,-152),(126,-140),(116,-128),(110,-116)]
    dp=lambda x,y:min(float(np.hypot(*(np.array(p)+(np.array(q)-p)*t-[x,y]))) for p,q in zip(U,U[1:]) for t in lin(0,1,8))
    for k in range(900):
        x,y=g.uniform(98,168),g.uniform(-172,-104); d=dp(x,y)
        if d<3.6 or math.hypot(x-110,y+116)<16.5 or abs(x-152)<12 and abs(y+166)<9 or any(math.hypot(x-a,y-b)<1.75 for a,b in P) or math.hypot(x-133,y+138)>46: continue
        P.append((x,y))
        if len(P)>240: break
    w.sirok=P
    # kaputorony az arénához
    with w.at(113.4,-127.2,13.8,math.radians(24)):
        w.wall('nyers',(-9,0),(-2.2,0),0,3.2,.8,top=rom(6.8,3.2,3),found=3); w.wall('nyers',(2.2,0),(9,0),0,3.2,.8,top=rom(6.8,3.2,8),found=3); [w.box('ko',(x,0,2.0),(1.2,1.3,4.6)) for x in(-2.2,2.2)]; [szobor(w,(x,0,4.3),-math.pi/2,1.0,'gothic_statue',.1) for x in(-2.2,2.2)]
        w.ent('kod',(0,.2,.1),0,id='siraso',w=3.4,h=4.2)
    # aréna: rom kör, ledőlt oszlopok, a nagy kopjafák
    for k in range(20):
        a=TAU*k/20+.1; x,y=110+math.cos(a)*18.2,-116+math.sin(a)*18.2
        if math.hypot(x-113.4,y+127.2)<6 or math.hypot(x-104,y+99)<5.5: continue
        kopjafa(w,(x,y,14.6),a,4.6+.8*math.sin(k*2.3),k,.05*math.sin(k)); 
    w.lathe('ko',(110,-116,14.2),[(19,-1),(19,9)],40,flip=True,ren=False) if False else None
    halom(w,'fold',(116.5,-111,15),2.0,1.0,9); halom(w,'fold',(103,-119,15),1.7,.9,9); halom(w,'fold',(108,-104.5,15),1.9,1.1,9)
    w.ent('boss',(108,-110,15.1),-.9,id='siraso',r=17,c=[110,15,116]); w.ent('kod2',(103,-100.6,16.4),math.radians(28),id='siraso',w=5,h=4)
    w.ent('tuz',(103.4,-97.6,17.6),2.5,id='sir'); w.ent('zona',(130,-138,18),id='temeto',s=[95,40,84])
    for x,y,k in((134,-148,'elf'),(127,-143,'elf'),(130.5,-134,'elf'),(119,-133,'elfkat'),(121,-126,'elf')): w.ent('el',(x,y,30),g.uniform(0,6),k=k,esik=1)
    w.ent('targy',(140.5,-140,30),id='nev_kis1',esik=1); w.ent('targy',(150,-150,30),id='kulacs_mag1',esik=1); w.ent('targy',(101,-127,30),id='tor',esik=1)
def hamuszallas(w):
    z=30; C=[(31.5,-46.5),(70,-46.5),(70.5,-77.5),(30.5,-77.5)]
    # körfal
    def fal(p,q,op=(),h=5.6): w.wall('nyers',p,q,z,z+h,1.7,op,found=6); d=np.array(q)-p; d=d/np.linalg.norm(d); n=A(d[1],-d[0])*.62; w.crenel('ko',np.array(p)+n,np.array(q)+n,z+h,.42)
    G=lambda x,wd=3.4,h=4.0:dict(x=x,w=wd,h=h,k='p',trim=('ko',.35,.2))
    fal((31.5,-46.5+0),(31.5,-46.5+0.01)) if 0 else None
    P=[A(*c) for c in C]
    fal(P[3],P[2],[G(15.5)]); fal(P[2],P[1],[G(11.5)]); fal(P[1],P[0],[G(14.0),G(35.0,3.6,4.2)]); fal(P[0],P[3],[G(19.5)])
    for i,(x,y) in enumerate(C): w.tower('nyers',(x,y,z),3.1,9.5+2*(i%2),.8,12,[dict(i=k,w=.5,h=1.6,z=6.4,k='f') for k in(1,4,7,10)],top='cone' if i in(0,2) else 'crenel',roofmat='zsindely',rh=7.5,floors=(z+5.6,),found=8)
    w.quad('macska',(30,-79,z+.05),(72,-79,z+.05),(72,-45,z+.05),(30,-45,z+.05))
    # templomvár
    with w.at(37.5,-61.5,z,0):
        L,W2,H=24,6.2,9.5; wn=lambda xs:[ablak(x,2.6,1.5,4.6) for x in xs]
        o1=wn((3,8.5,14,20)); o2=wn((3,14,20))+[dict(x=8.5,w=1.8,h=2.9,k='p',trim=('ko',.25,.12))]
        w.wall('nyers',(0,-W2),(L,-W2),0,H,1.1,o2,found=3,inner='vakolat'); w.wall('nyers',(L,W2),(0,W2),0,H,1.1,[dict(o,x=L-o['x']) for o in o1],found=3,inner='vakolat',top=None)
        [mullio(w,(0,-W2),(L,-W2),o,0,glass='uveg') for o in o2 if o['w']<1.6]; [mullio(w,(0,W2),(L,W2),o,0,glass=None if i==1 else 'uveg') for i,o in enumerate(o1)]
        w.wall('nyers',(0,W2),(0,-W2),0,H+9,1.1,[dict(x=W2,w=2.6,h=4.4,k='p',trim=('ko',.5,.3)),dict(x=W2,w=2.4,h=2.4,z=7.4,k='o',trim=('ko',.25,.15))],top=lambda x:H+9*(1-abs(x-W2)/W2)+.3,found=3,inner='vakolat')
        w.wall('nyers',(L,-W2),(L,W2),0,H+9,1.1,[dict(x=W2,w=7.0,h=7.5,k='p',trim=('ko',.4,.2))],top=lambda x:H+9*(1-abs(x-W2)/W2)+.3,found=3,inner='vakolat')
        # szentély (sokszögű)
        ap=[(L,-4.2),(L+4,-4.2),(L+6.4,-1.8),(L+6.4,1.8),(L+4,4.2),(L,4.2)]
        for i,(p,q) in enumerate(zip(ap,ap[1:])): LL=math.dist(p,q); o=[ablak(LL/2,2.4,1.1,4.2)] if i in(1,2,3) else []; w.wall('nyers',p,q,0,8,.9,o,found=3,inner='vakolat',ends=False); [mullio(w,p,q,x,0,glass='uveg') for x in o]
        w.lathe('pala',(L+2.0,0,8),[(5.6*(1-t)+.05,5.2*t) for t in lin(0,1,6)],12); w.lathe('vakolat',(L+2.0,0,6.8),[(5.0*math.cos(t),3.4*math.sin(t)) for t in lin(0,1.55,6)],12,flip=True,col=False)
        w.floor('padlo',-.4,L+6.8,-W2-.4,W2+.4,.12,0); w.stairs('ko',(L-1.2,0,.12),(L+.3,0,.62),6.5,rise=.17); w.floor('padlo',L+.3,L+6.6,-4.4,4.4,.62,.5)
        w.gable('pala',0,L,-W2-.1,W2+.1,H,9.2,.35,sag=.2) if False else None
        # fedélszék: a tető közepe beszakadt
        for x0,x1 in((0,8.8),(15,L)): w.gable('pala',x0,x1,-W2-.3,W2+.3,H,9.2,.25,sag=.15)
        for x in np.arange(1,L,2.6): w.beam('gerenda',(x,-W2,H-.1),(x,W2,H-.1),.3,.34); [w.beam('gerenda',(x,sg*W2,H),(x,0,H+8.8),.24,.28,col=False) for sg in(-1,1)]; w.beam('gerenda',(x,0,H),(x,0,H+8.6),.22,col=False)
        [tamfal(w,'nyers',(x,sg*(W2+.5),0),sg*math.pi/2,H*.95,1.2,.9) for x in(.3,5.7,11.3,17,23.6) for sg in(-1,1)]
        w.ent('tuz',(11.7,0,.12),0,id='hamu'); csillar(w,(4.0,0,H-.1),4.2,1.0); csillar(w,(18.5,0,H-.1),4.4,1.0)
        for i,x in enumerate((3.4,5.0,16.0,17.6)): [pad_(w,(x,sg*3.4,.12),math.pi/2+.08*math.sin(i*3+sg),3.2) for sg in(-1,1)]
        w.box('ko',(L+3.8,0,1.15),(1.1,2.6,1.05)); w.box('ko',(L+3.8,0,1.72),(1.3,2.9,.12),col=False); gyertyak(w,(L+3.8,0,1.78),9,.5,3); gyertyak(w,(L+1.4,3.2,.62),14,.6,4); gyertyak(w,(L+1.4,-3.2,.62),12,.6,5); gyertyak(w,(11.7,5.2,.12),8,.4,6,i=2)
        szobor(w,(L+5.6,0,.6),math.pi,1.5,'gothic_statue',.9)
        [zaszlo(w,(x,sg*(W2-.6),7.6),0 if sg<0 else math.pi,1.3,4.0,int(x*3+sg)) for x in(5.8,11.3,17) for sg in(-1,1)]
        w.ent('npc',(L-3.0,-2.2,.12),math.radians(160),id='emese'); w.ent('npc',(9.2,3.0,.12),math.radians(-40),id='regos'); torm(w,(12,2.8,.1),9,2.0,3,'pala',(.15,.4))
        # harangtorony
        sztorony(w,'nyers',(-1.5,W2+3.4,0),5.4,19,.8,[(k,dict(x=2.7,w=1.6,h=3.4,z=14,k='p')) for k in range(4)]+[(0,dict(x=2.7,w=1.2,h=2.3,k='p'))],top='sisak',rh=11,roof='zsindely',floors=(6,13)); w.prop('harang',(-1.5,W2+3.4,16.4),0,1.0)
    # műhely (Vasverő) – a déli falnál
    with w.at(60,-73.2,z+.05):
        [w.beam('gerenda',(x,y,0),(x,y,h),.24) for x in(-5,0,5) for y,h in((-2.6,4.2),(2.6,3.0))]; w.quad('zsindely',(-5.6,3.2,2.9),(-5.6,-3.6,4.5),(5.6,-3.6,4.5),(5.6,3.2,2.9),flip=True); w.quad('fa',(-5.6,3.2,2.75),(5.6,3.2,2.75),(5.6,-3.6,4.35),(-5.6,-3.6,4.35),flip=True,col=False); [w.beam('gerenda',(-5.2,y,h),(5.2,y,h),.22,col=False) for y,h in((-2.6,4.15),(2.6,2.95))]
        w.box('palakofal',(-3.4,-1.7,.55),(2.2,1.7,1.1)); w.box('palakofal',(-3.4,-2.2,2.4),(1.7,.9,2.8),tx=.35); w.lathe('parazs',(-3.4,-1.5,1.12),[(.55,0),(.02,.18)],9,flip=False,col=False); w.light((-3.4,-.9,1.7),(1,.5,.18),11,13,'kosar')
        w.prop('ullo',(-.9,-.3,0),.3); w.prop('wine_barrel_01',(3.6,-2.0,0),0,1,col=(.4,1)); w.prop('Barrel_01',(4.5,-1.5,0),1,1,col=(.35,1)); w.prop('wooden_table_02',(1.6,-2.0,0),0,1.1,col=(.7,.9)); w.ent('npc',(-1.9,-.4,0),math.radians(70),id='emod')
    # árus kunyhója
    with w.at(64.5,-50.6,z+.05,0): haz(w,(0,0,0),0,6.4,5,11,1,2.9,be=False,teto='zsindely',mat0='palakofal',kemeny=True); w.box('gerenda',(0,-3.5,.5),(2.6,.7,1.0)); w.prop('wooden_crate_02',(-2.2,-3.4,0),.4,1,col=(.4,.7)); w.ent('npc',(0,-5.2,0),-math.pi/2,id='arus'); w.torch((1.9,-2.8,2.0),-math.pi/2)
    # kút – felvonó az Alvilágból
    w.lathe('ko',(38,-50,z),[(2.9,-29),(2.9,1.0),(2.45,1.0),(2.45,-29)],18); w.lathe('nyers',(38,-50,2),[(2.45,0),(2.45,29)],18,flip=True) if 0 else None
    [w.beam('gerenda',(38+sg*2.7,-50,z+1),(38+sg*2.7,-50,z+4.6),.3) for sg in(-1,1)]; w.beam('gerenda',(34.6,-50,z+4.6),(41.4,-50,z+4.6),.32); w.gable('zsindely',35.2,40.8,-51.8,-48.2,z+4.6,1.7,.4)
    w.ent('lift',(38,-50,z+1.02),0,id='kut',z0=round(2.0,2),z1=z+1.02,r=2.4); w.stairs('ko',(38,-54.6,z+.05),(38,-52.6,z+1.0),2.2,rise=.19); w.box('ko',(38,-52.7,z+.98),(2.2,.5,.08))
    # kapuk
    pass
    for x,y,a in((66.5,-64,0),(66.5,-68.5,0),(44,-74.8,-math.pi/2),(48.6,-74.8,-math.pi/2)): w.brazier((x,y,z+.05),9)
    fa(w,(52,-51.5,z),8,.3,21); [sirko(w,(46+i*1.7,-50.2+.3*(i%2),z+.05),.1*i,i+40) for i in range(6)]
    [w.prop('wooden_crate_01',(33.4,-73+i*.9,z+.05),i*.4,1,col=(.4,.8)) for i in range(2)]; w.prop('wooden_barrels_01',(34.2,-70.2,z+.05),0,1,col=(.8,1))
    w.ent('zona',(51,-62,z+12),id='hamu',s=[46,30,36]); w.ent('targy',(67.4,-75.4,z+.1),id='kulacs_mag2')
    # híd az alsóvárosba, híd a felsővárosba
    hid(w,(28.6,-110.6,25),(2,-111.4,25),4.6,'nyers','macska',2,34); hid(w,(31,-66,30),(3,-66.8,30),4.6,'ko','macska',2,40)
