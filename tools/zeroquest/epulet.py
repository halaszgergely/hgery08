from vk import *
R=lambda s:np.random.default_rng(abs(int(s)))
def rom(L,H,seed,lo=.45,amp=.55,st=.75): # romos falkorona: kőtömbönként lépcsőzve
    r=R(seed); X=[0.]; 
    while X[-1]<L: X.append(X[-1]+st*r.uniform(.6,1.5))
    xs=np.array(X); m=(xs[1:]+xs[:-1])/2; hs=np.clip(H*(lo+amp*(vn(m*.17+seed*3.1,m*0+seed,7)*1.3-.1)),.4,H)+r.choice([0,0,.42,-.42],len(m))*.8; hs=np.clip(np.round(hs/.42)*.42,.42,H)
    px=[];ph=[]
    for a,b,h in zip(xs,xs[1:],hs): px+=[a+.012,b-.012];ph+=[h,h]
    f=lambda x: float(np.interp(x,px,ph)); f.xs=px; return f
def ablak(x,z,w=1.2,h=2.6,k='p',trim='ko',**k2): return dict(x=x,z=z,w=w,h=h,k=k,trim=(trim,.22,.12) if trim else None,**k2)
def mullio(s,p0,p1,o,z0,mat='ko',th=.12,glass=None,bars=1):
    """osztókő és rács az ablakban"""
    p0=np.asarray(p0,float);p1=np.asarray(p1,float); d=(p1-p0)/np.linalg.norm(p1-p0); c=p0+d*o['x']; r=o['w']/2; z=z0+o['z']; hs=o['h']-r*1.35
    if o['w']>.9:
        for i in range(1,bars+1): q=c+d*(-r+o['w']*i/(bars+1)); s.beam(mat,(q[0],q[1],z),(q[0],q[1],z+hs+r*(.95 if bars==1 else .75)),th,col=False)
        n=bars+1
        for i in range(n):
            a=c+d*(-r+o['w']*i/n);b=c+d*(-r+o['w']*(i+1)/n); s.archrib(mat,a,b,z+hs-.05,o['w']/n*.75,.06,n=8)
        s.beam(mat,(*(c-d*r),z+hs*.5),(*(c+d*r),z+hs*.5),.07,col=False)
    if glass:
        a=c-d*r;b=c+d*r; s.quad(glass,(*a,z),(*b,z),(*b,z+o['h']),(*a,z+o['h']),step=3,col=True)
def racs(s,p0,p1,z0,z1,n=None,r=.035,mat='vas',col=True): # vasrács
    p0=np.asarray(p0,float);p1=np.asarray(p1,float); L=np.linalg.norm(p1-p0); n=n or int(L/.22)
    for i in range(n+1): q=p0+(p1-p0)*i/n; s.beam(mat,(*q,z0),(*q,z1+.12*(i%2)),r*1.6,col=False)
    for z in(z0+.25,(z0+z1)/2,z1-.2): s.beam(mat,(*p0,z),(*p1,z),r*2,col=False)
    if col: d=(p1-p0)/L; a=math.atan2(d[1],d[0]); m=(p0+p1)/2; s.box(mat,(m[0],m[1],(z0+z1)/2),(L,.15,z1-z0),a,ren=False,step=9)
def tamfal(s,mat,p,rz,h,d=1.3,w=.9,cap='pala',base=1.5): # támpillér: p a fal síkján, rz kifelé
    with s.at(p[0],p[1],p[2],rz):
        s.box(mat,(d/2,0,h*.30-base/2),(d,w,h*.6+base),faces='XyYZ'); s.box(mat,(d*.33,0,h*.6+h*.17),(d*.66,w*.9,h*.34),faces='XyY')
        s.quad(cap,(d+.05,-w*.55,h*.6),(d+.05,w*.55,h*.6),(d*.62,w*.55,h*.6+.8),(d*.62,-w*.55,h*.6+.8),col=False); s.quad(cap,(d*.72,-w*.5,h*.94),(d*.72,w*.5,h*.94),(-.05,w*.5,h*1.06),(-.05,-w*.5,h*1.06),col=False)
def fiale(s,mat,p,h=2.2,r=.35): s.box(mat,(p[0],p[1],p[2]+h*.2),(r*1.6,r*1.6,h*.4),col=False,faces='xXyY'); s.lathe(mat,(p[0],p[1],p[2]+h*.4),[(r*1.15,0),(r*1.1,.08),(r*.62,.1),(.05,h*.6),(.12,h*.63),(.02,h*.7)],4,a0=math.pi/4,a1=TAU+math.pi/4,col=False)
def keret(s,p0,p1,z0,z1,th,op=(),n=None,sg=1,mat='gerenda',seed=0,diag=True): # favázas homlokzat gerendái a fal külső síkján
    p0=np.asarray(p0,float);p1=np.asarray(p1,float); L=np.linalg.norm(p1-p0); d=(p1-p0)/L; nn=A(d[1],-d[0])*(th/2+.02)*sg; P=lambda x,z:(p0[0]+d[0]*x+nn[0],p0[1]+d[1]*x+nn[1],z); r=R(seed)
    for z in(z0+.1,z1-.1): s.beam(mat,P(-.08,z),P(L+.08,z),.2,.14,col=False)
    n=n or max(2,int(L/1.5)); X=[L*i/n for i in range(n+1)]; blk=lambda x:any(o['x']-o['w']/2-.05<x<o['x']+o['w']/2+.05 for o in op)
    for x in X:
        if not blk(x): s.beam(mat,P(min(max(x,.08),L-.08),z0),P(min(max(x,.08),L-.08),z1),.16,.12,col=False)
    for a,b in zip(X,X[1:]):
        if diag and not blk((a+b)/2) and not blk(a+.2) and not blk(b-.2) and r.random()<.55: s.beam(mat,P(a,z0+.1),P(b,z1-.1),.13,.09,col=False) if r.random()<.5 else s.beam(mat,P(b,z0+.1),P(a,z1-.1),.13,.09,col=False)
        elif not blk((a+b)/2): s.beam(mat,P(a,(z0+z1)/2),P(b,(z0+z1)/2),.13,.09,col=False)
    for o in op:
        a,b=o['x']-o['w']/2,o['x']+o['w']/2; zz=z0+o.get('z',0)
        for x in(a,b): s.beam(mat,P(x,zz-.05),P(x,zz+o['h']+.05),.12,.14,col=False)
        s.beam(mat,P(a-.1,zz+o['h']),P(b+.1,zz+o['h']),.14,.16,col=False); 
        if o.get('z',0)>.2: s.beam(mat,P(a-.1,zz),P(b+.1,zz),.12,.2,col=False)
def ajtolap(s,p0,p1,z0,h,mat='fa',nyit=0): # zárt deszkaajtó vasalattal
    p0=np.asarray(p0,float);p1=np.asarray(p1,float); m=(p0+p1)/2; L=np.linalg.norm(p1-p0); a=math.atan2(*(p1-p0)[::-1]); s.box(mat,(*m,z0+h/2),(L,.1,h),a,step=1.5); d=(p1-p0)/L; n=A(d[1],-d[0])*.07
    for z in(.35,h-.45):
        for sg in(-1,1): s.beam('vas',(*(p0+n*sg),z0+z),(*(p1+n*sg),z0+z),.09,.02,col=False)
def haz(s,c,rz,W,D,seed=0,em=2,h0=3.0,h1=2.7,be=False,door='y',dx=None,teto='pala',rom_=0,pince=False,kemeny=True,lepcso=True,feny=True,mat0=None,jet=.45,also=1.0):
    """ház: W (x) × D (y), ajtó a −y oldalon. be=True: bejárható"""
    r=R(seed); mat0=mat0 or r.choice(['nyers','palakofal','ko']); t0=.45;t1=.24; dx=dx if dx is not None else W*.5+r.uniform(-.2,.2)*W
    with s.at(c[0],c[1],c[2],rz):
        q=[(-W/2,-D/2),(W/2,-D/2),(W/2,D/2),(-W/2,D/2)]; o=dict(x=dx,w=1.25,h=2.25,k='r',trim=('ko',.2,.08)); E=[[o],[],[],[]]
        for i,L in((1,D),(2,W),(3,D)):
            for x in np.arange(1.5,L-1.2,2.6):
                if r.random()<.6: E[i].append(dict(x=x+.2,w=.7,h=1.1,z=1.1,k='f'))
        for x in np.arange(1.2,W-.8,2.3):
            if abs(x-dx)>1.4: E[0].append(dict(x=x,w=.8,h=1.15,z=1.05,k='f'))
        for i in range(4): s.wall(mat0,q[i],q[(i+1)%4],0,h0,t0,E[i],found=also,inner='vakolat' if be else mat0,cap=False)
        d=.08
        for i in range(4):
            p0,p1=np.array(q[i]),np.array(q[(i+1)%4]); u=(p1-p0)/np.linalg.norm(p1-p0)
            for w_ in E[i]:
                if w_ is o: continue
                a=p0+u*(w_['x']-w_['w']/2);b=p0+u*(w_['x']+w_['w']/2); z=w_['z']; k=r.random()
                if be and k<.4: racs(s,a,b,z,z+w_['h'],3)
                else: s.quad('uveg' if (k<.75 and feny) else 'fa',(*a,z),(*b,z),(*b,z+w_['h']),(*a,z+w_['h']),step=2); [s.beam('gerenda',(*(a+(b-a)*f),z),(*(a+(b-a)*f),z+w_['h']),.06,col=False) for f in(.5,)]; s.beam('gerenda',(*a,z+w_['h']*.55),(*b,z+w_['h']*.55),.06,col=False)
        if not be: ajtolap(s,(q[0][0]+dx-.62,q[0][1]),(q[0][0]+dx+.62,q[0][1]),0,2.2)
        z=h0; J=0
        for e in range(1,em):
            J=jet if e==1 else jet*1.4; a,b=W/2+J*.25,D/2+J; q2=[(-a,-b),(a,-b),(a,b),(-a,b)]
            hole=None
            if be and lepcso: hole=(W/2-1.75,W/2-.35,-D/2+1.2,-D/2+4.6) 
            s.floor('fa',-a,a,-b,b,z+.18,.18,under='gerenda',hole=hole)
            for x in np.arange(-a+.3,a,.9): s.beam('gerenda',(x,-b-.12,z-.1),(x,b+.12,z-.1),.17,.2,col=False)
            E2=[[],[],[],[]]
            for i,L in((0,2*a),(1,2*b),(2,2*a),(3,2*b)):
                for x in np.arange(1.3,L-1.0,2.2):
                    if r.random()<.72: E2[i].append(dict(x=x+r.uniform(-.1,.2),w=.85,h=1.2,z=.95,k='f'))
            tp=None
            for i in range(4):
                p0,p1=np.array(q2[i]),np.array(q2[(i+1)%4]); L=np.linalg.norm(p1-p0); tp=rom(L,h1-.18,seed+i,.35,.8) if rom_>r.random() else None
                s.wall('vakolat',p0,p1,z+.18,z+h1,t1,E2[i],top=tp,cap=bool(tp),found=0); keret(s,p0,p1,z+.18,z+h1,t1,E2[i],seed=seed+i)
                u=(p1-p0)/L
                for w_ in E2[i]:
                    aa=p0+u*(w_['x']-w_['w']/2);bb=p0+u*(w_['x']+w_['w']/2); zz=z+.18+w_['z']; k=r.random()
                    if k<.30 and be: continue
                    s.quad('uveg' if (k<.7 and feny) else 'fa',(*aa,zz),(*bb,zz),(*bb,zz+w_['h']),(*aa,zz+w_['h']),step=2); mm=(aa+bb)/2; s.beam('gerenda',(*mm,zz),(*mm,zz+w_['h']),.05,col=False); s.beam('gerenda',(*aa,zz+w_['h']*.5),(*bb,zz+w_['h']*.5),.05,col=False)
            z+=h1
        if em==1: a,b=W/2,D/2
        if be and em>1 and lepcso: s.stairs('fa',(W/2-1.05,-D/2+4.6,0),(W/2-1.05,-D/2+1.2,h0+.18),1.2,'gerenda',under=0)
        if be: s.floor('padlo',-W/2,W/2,-D/2,D/2,.06,0)
        # oromfal + tető
        long_=W>=D; rh=(min(W,D)/2+J)*1.25
        if rom_<.6:
            if long_:
                s.gable(teto,-a,a,-b,b,z,rh,.45,sag=.18)
                for sx in(-1,1): s.wall('vakolat',(sx*a,-sx*b) if sx>0 else (-a,b),(sx*a,sx*b) if sx>0 else (-a,-b),z,z+rh,t1,top=lambda x:max(.0,rh*(1-abs(x-b)/b)),cap=False,ends=False)
            else:
                s.gable(teto,-a,a,-b,b,z,rh,.45,sag=.18,ridge='y')
                for sy in(-1,1): s.wall('vakolat',(-sy*-a,sy*b) if sy<0 else (a,b),(-sy*a,sy*b) if sy<0 else (-a,b),z,z+rh,t1,top=lambda x:max(.0,rh*(1-abs(x-a)/a)),cap=False,ends=False)
        if kemeny and rom_<.6: s.box(mat0,(W*.28,D*.18,z+rh*.55),(.85,.7,rh*1.5+1.2)); s.box('ko',(W*.28,D*.18,z+rh*1.3+.65),(1.05,.9,.16),col=False)
        return z
def kapu(s,p0,p1,z,w,h,th,mat='ko',hz=7,torony=None): # falkapu: átjáró, csipkézet
    p0=np.asarray(p0,float);p1=np.asarray(p1,float); L=np.linalg.norm(p1-p0); s.wall(mat,p0,p1,z,z+hz,th,[dict(x=L/2,w=w,h=h,k='p',trim=('ko',.35,.18))],found=2); d=(p1-p0)/L; n=A(d[1],-d[0]); [s.crenel(mat,p0+n*(th/2+.05)*g,p1+n*(th/2+.05)*g,z+hz,.4) for g in(1,-1)]
def hid(s,p0,p1,w,mat='ko',ut='macska',iv=2,h=14,par=1.0,th=1.0,romos=None): # kőhíd: alsó ívek, mellvéd
    p0=np.asarray(p0,float);p1=np.asarray(p1,float); d=p1-p0; L=np.linalg.norm(d[:2]); a=math.atan2(d[1],d[0]); sl=(p1[2]-p0[2])/L
    with s.at(p0[0],p0[1],p0[2],a):
        zz=lambda x:sl*x; n=max(2,int(L/1.2)); W=w/2
        s.quad(ut,(0,-W,0),(L,-W,zz(L)),(L,W,zz(L)),(0,W,0))
        cw=L/iv; pil=1.6
        def und(x):
            u=(x%cw)-cw/2; r=(cw-pil)/2
            if abs(u)>=r: return -h
            return -th-(1-math.sqrt(max(0,1-(u/r)**2)))*min(r*1.1,h-2)
        X=sorted(set(list(lin(0,L,int(L/.9)+1))+[cw*i+pil/2*g for i in range(iv+1) for g in(-1,1) if 0<cw*i+pil/2*g<L]+[cw*i+pil/2*g+1e-3*g for i in range(iv+1) for g in(-1,1) if 0<cw*i+pil/2*g<L]))
        for sg in(-1,1):
            for x0,x1 in zip(X,X[1:]):
                a0,a1=und(x0),und(x1); 
                if x1-x0<.01: continue
                hm=-min(a0,a1); nr=max(2,int(hm/1.4)+1); P=np.zeros((2,nr,3)); uv=np.zeros((2,nr,2))
                for k,(x,b) in enumerate(((x0,a0),(x1,a1))):
                    for q,z in enumerate(lin(b,0,nr)): P[k,q]=(x,sg*W,zz(x)+z); uv[k,q]=(x,z)
                s.patch(mat,P,uv,flip=sg>0)
        for x0,x1 in zip(X,X[1:]):
            a0,a1=und(x0),und(x1); s.quad(mat,(x0,-W,zz(x0)+a0),(x0,W,zz(x0)+a0),(x1,W,zz(x1)+a1),(x1,-W,zz(x1)+a1),step=2.2)
        for sg in(-1,1):
            if par:
                sk=romos or (lambda x,sg:False); m=int(L/2.2)
                for i in range(m):
                    if sk((i+.5)/m,sg): continue
                    x0,x1=L*i/m,L*(i+1)/m; y=sg*(W-.18); s.beam(mat,(x0,y,zz(x0)+par/2),(x1,y,zz(x1)+par/2),.36,par); 
                    if i%3==0: s.box(mat,(x0+.2,y,zz(x0)+par*.62),(.5,.5,par*1.25))
def szobor(s,p,rz=0,sc=1,n='gothic_statue',tal=1.0): s.box('ko',(p[0],p[1],p[2]+tal/2),(1.1*sc,1.1*sc,tal),rz); s.box('ko',(p[0],p[1],p[2]+tal-.06),(1.3*sc,1.3*sc,.12),rz,col=False); s.prop(n,(p[0],p[1],p[2]+tal),rz,sc)
def kopjafa(s,p,rz=0,h=1.7,seed=0,tilt=0): # faragott sírjel
    r=R(seed); prof=[(.11,0),(.11,h*.45),(.07,h*.48),(.13,h*.53),(.13,h*.58),(.06,h*.62),(.12,h*.68),(.12,h*.74),(.05,h*.78),(.11,h*.84),(.12,h*.9),(.02,h)]
    s.lathe('gerenda',(0,0,0),[],4) if 0 else None
    c=np.asarray(p,float); t=lin(math.pi/4,TAU+math.pi/4,5); P=np.zeros((5,len(prof),3)); dx,dy=math.cos(rz)*tilt,math.sin(rz)*tilt
    for j,(q,z) in enumerate(prof): P[:,j]=np.c_[c[0]+np.cos(t+rz)*q*1.3+dx*z,c[1]+np.sin(t+rz)*q*1.3+dy*z,np.full(5,c[2]-.15+z)]
    s.patch('gerenda',P,None,col=False)
def sirko(s,p,rz=0,seed=0):
    r=R(seed); k=r.integers(4); h=r.uniform(.8,1.3); t=r.uniform(-.10,.10)
    with s.at(p[0],p[1],p[2]-.12,rz):
        if k<2: s.wall('ko',(-.38,0),(.38,0),0,h,.16,top=(lambda x:h*(.72+.28*math.sqrt(max(0,1-((x-.38)/.385)**2)))),ends=True,col=True)
        elif k==2: s.box('ko',(0,0,h*.55),(.20,.16,h*1.3)); s.box('ko',(0,0,h*.85),(.72,.16,.2),col=False); s.box('ko',(0,0,.12),(.7,.45,.3))
        else: s.box('ko',(0,-.7,.18),(.85,1.7,.36)); s.box('ko',(0,-.7,.40),(1.0,1.85,.1),col=False)
def halom(s,mat,p,r,h,n=9,seed=0): s.lathe(mat,(p[0],p[1],p[2]-.1),[(r*(1+.0),0),(r*.8,h*.45),(r*.45,h*.85),(.02,h)],n,jit=.12)
def gyokerut(s,P,r,w=None,mat='kereg',n=14,walk=True,seed=0,top=None): # óriásgyökér, járható lapos háttal
    P=np.asarray(P,float); from scipy.interpolate import CubicSpline; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; cs=CubicSpline(L,P); m=int(L[-1]/1.3)+2; t=lin(0,L[-1],m); Q=cs(t); T=cs(t,1); T/=np.linalg.norm(T,axis=1,keepdims=True); rr=np.interp(t,L,r) if np.ndim(r) else np.full(m,float(r)); O=np.zeros((n+1,m,3)); uv=np.zeros((n+1,m,2)); a=lin(-math.pi/2,TAU-math.pi/2,n+1)
    for i in range(m):
        u=np.cross(T[i],[0,0,1.]); u/=max(1e-6,np.linalg.norm(u)); v=np.cross(u,T[i]); 
        for j in range(n+1):
            k=rr[i]*(1+.16*(vn(np.cos(a[j])*2.2+seed*3.7,t[i]*.13+np.sin(a[j])*2.2,seed)-.5)*2+.05*math.sin(a[j]*5+t[i]*.4)); x,y=math.cos(a[j])*k,math.sin(a[j])*k
            if walk: y=min(y,rr[i]*.42+.10*vn(t[i]*.5,x*.8,seed)) if abs(x)<rr[i]*.97 else y
            O[j,i]=Q[i]+u*x+v*(y-(rr[i]*.42 if walk else 0)); uv[j,i]=(a[j]*rr[i],t[i])
    s.patch(mat,O,uv,flip=True)
    return Q
def fa(s,p,h=9,r=.32,seed=0,ag=7,lej=0): # kopár fa
    g=R(seed); p=np.asarray(p,float); n=7; d=g.normal(0,.10,(n,2)).cumsum(0); tr=[(p[0]+d[i,0]*i*.35+lej*i*.3,p[1]+d[i,1]*i*.35,p[2]-.4+h*i/(n-1)) for i in range(n)]; s.tubep('kereg',tr,lambda t:r*(1-t)**.75*(1+.9*max(0,1-t*9))+.03,7,col=False); x,y,z=p; s.lathe('kereg',(x,y,z),[(r*1.05,-.3),(r*.9,2.6)],6,ren=False)
    for k in range(ag):
        i=g.uniform(.32,.95); j=int(i*(n-1)); q=np.array(tr[j])+(np.array(tr[min(n-1,j+1)])-np.array(tr[j]))*(i*(n-1)-j); a=g.uniform(0,TAU); L=h*(1.05-i)*g.uniform(.45,.8); e=g.uniform(.15,.7); pts=[q]; dr=np.array([math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)])
        for m in range(4): dr=dr+g.normal(0,.22,3)+[0,0,.05]; dr/=np.linalg.norm(dr); pts.append(pts[-1]+dr*L/4)
        rr=r*(1-i)**.75*.62+.025; s.tubep('kereg',pts,lambda t:rr*(1-t)+.012,5,col=False)
        for b in range(2+int(h>7)):
            f=g.uniform(.35,.95)*3.9; m=int(f); q2=pts[m]+(pts[m+1]-pts[m])*(f-m); dd=dr+g.normal(0,.7,3); dd/=np.linalg.norm(dd); s.tubep('kereg',[q2,q2+dd*L*.22,q2+dd*L*.38+g.normal(0,.12,3)*L],lambda t:rr*.42*(1-t)+.008,4,col=False)
def sztorony(s,mat,c,a,h,th=.9,op=(),top='sisak',rh=14,rot=0,found=3,roof='pala',inner=None,floors=()): # szögletes torony; op: (oldal 0..3, dict)
    x,y,z=c; r=a/2
    with s.at(x,y,z,rot):
        q=[(-r,-r),(r,-r),(r,r),(-r,r)]
        for i in range(4): s.wall(mat,q[i],q[(i+1)%4],0,h,th,[dict(o) for k,o in op if k==i],found=found,ends=False,cap=False,inner=inner)
        for qx,qy in q: s.box(mat,(qx,qy,h*.5-1),(1.1,1.1,h+2),faces='xXyYZ')
        for zz in(h*.33,h*.66,h-.2): [s.beam('ko',(q[i][0]*1.08,q[i][1]*1.08,zz),(q[(i+1)%4][0]*1.08,q[(i+1)%4][1]*1.08,zz),.28,.24,col=False) for i in range(4)]
        for f in floors: s.floor('fa',-r,r,-r,r,f,.25)
        R0=r+.45
        if top=='sisak': 
            s.lathe(roof,(0,0,h),[((R0*1.55)*(1-t)**.85*math.sqrt(1)+.05,rh*t) for t in lin(0,1,9)],8,a0=math.pi/8,a1=TAU+math.pi/8); [fiale(s,mat,(qx,qy,h),rh*.32,.7) for qx,qy in q]; s.quad('ko',(-R0,-R0,h),(R0,-R0,h),(R0,R0,h),(-R0,R0,h)); s.lathe('vas',(0,0,h+rh-.3),[(.1,0),(.05,2.2)],5,col=False); s.box('vas',(0,0,h+rh+1.2),(1.0,.08,.09),col=False)
        elif top=='crenel': s.floor('lap',-R0,R0,-R0,R0,h,.4); [s.crenel(mat,(q[i][0]*1.12,q[i][1]*1.12),(q[(i+1)%4][0]*1.12,q[(i+1)%4][1]*1.12),h,.45) for i in range(4)]
        elif top=='rom': pass
        elif top=='gula': [s.quad(roof,(q[i][0]*1.2,q[i][1]*1.2,h),(q[(i+1)%4][0]*1.2,q[(i+1)%4][1]*1.2,h),(.02,.02,h+rh),(-.02,.02,h+rh)) for i in range(4)]
def pad_(s,p,rz=0,l=3.0): # templomi pad
    with s.at(p[0],p[1],p[2],rz): s.box('fa',(0,0,.45),(l,.38,.07),col=False); s.box('fa',(0,.2,.72),(l,.06,.5),col=False); [s.box('fa',(x,.05,.35),(.08,.5,.7),col=False) for x in(-l/2,l/2)]; s.box('fa',(0,.05,.4),(l,.5,.8),ren=False,step=9)
def gyertyak(s,p,n=7,r=.5,seed=0,fl=True,i=3.):
    g=R(seed)
    for k in range(n): a=g.uniform(0,TAU);q=r*math.sqrt(g.random());h=g.uniform(.08,.3); s.lathe('csont',(p[0]+q*math.cos(a),p[1]+q*math.sin(a),p[2]),[(.045,0),(.035,h),(.005,h)],6,col=False); s.lathe('parazs',(p[0]+q*math.cos(a),p[1]+q*math.sin(a),p[2]+h+.01),[(.004,0),(.018,.03),(.003,.09)],5,col=False)
    if fl: s.light((p[0],p[1],p[2]+.6),i=i,r=8,kind='gyertya')
def zaszlo(s,p,rz,w=1.4,h=4.5,seed=0,mat='vaszon'): # függő, rongyos zászló; p a felső középpont
    g=R(seed); n=9;m=10; P=np.zeros((n,m,3)); uv=np.zeros((n,m,2)); L=h*(1-.35*g.random(n))
    with s.at(p[0],p[1],p[2],rz):
        for i in range(n):
            for j in range(m): u=(i/(n-1)-.5)*w;t=j/(m-1); P[i,j]=(u,.07*math.sin(i*1.9+t*3+seed)*t+.05,-L[i]*t); uv[i,j]=(u,-L[i]*t)
        s.patch(mat,P,uv,col=False); s.beam('gerenda',(-w/2-.15,0.05,.04),(w/2+.15,.05,.04),.07,col=False)
def torm(s,p,n=10,r=2.5,seed=0,mat='ko',sz=(.25,.8)): # kőtörmelék
    g=R(seed)
    for k in range(n): a=g.uniform(0,TAU);q=r*math.sqrt(g.random()); z=g.uniform(*sz); s.box(mat,(p[0]+q*math.cos(a),p[1]+q*math.sin(a),p[2]+z*.25),(z*g.uniform(.8,1.8),z,z*g.uniform(.5,.9)),g.uniform(0,3),step=2,col=z>.5)
def lakanc(s,p,h,r=.05): s.beam('vas',(p[0],p[1],p[2]),(p[0],p[1],p[2]-h),r,col=False)
def csillar(s,p,h=5,r=1.1): # láncon függő kerékcsillár
    x,y,z=p; lakanc(s,p,h-.6); t=[(x+r*math.cos(a),y+r*math.sin(a),z-h) for a in lin(0,TAU,13)]; [s.beam('vas',a,b,.07,.12,col=False) for a,b in zip(t,t[1:])]; [s.beam('vas',(x,y,z-h+.6),t[i],.04,col=False) for i in(0,3,6,9)]
    for i in range(0,12,2): s.lathe('csont',(t[i][0],t[i][1],z-h+.05),[(.045,0),(.04,.2),(.01,.2)],6,col=False); s.lathe('parazs',(t[i][0],t[i][1],z-h+.26),[(.004,0),(.022,.035),(.003,.11)],5,col=False)
    s.light((x,y,z-h+.4),i=9,r=15,kind='gyertya')
