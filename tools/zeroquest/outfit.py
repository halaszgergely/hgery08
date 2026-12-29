import sys; sys.path.insert(0,'/home/claude/art'); from kit import *
pi=math.pi; lin=np.linspace
def sst(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def front(th,p=2): return max(0,math.cos(th))**p
def back(th,p=2): return max(0,-math.cos(th))**p
def limbw(B,v,name):
    S=name[-1]; ok={'uarm':['clav','uarm','larm'],'larm':['uarm','larm','hand'],'thigh':['pelvis','thigh','calf'],'calf':['thigh','calf','foot']}[name[:-1]]
    return B.near(v,only=[n if n=='pelvis' else n+S for n in ok])
# ---------- alapdarabok ----------
def tunic(B,o,mat='cloth',z0=.90,z1=1.50,puff=.012,amp=.006,seed=0,nth=26,cut=False):
    v,f,i=fit(B,'torso',lin(z0,z1,13),nth,lambda t,th:puff+amp*fbm(th*2.2,t*9,seed)+.02*sst(1.02,.9,t),rmax=.225,sm=2)
    if cut: f=[q for q in f if not(1.12<v[list(q)].mean(0)[2]<1.40 and abs(v[list(q)].mean(0)[0])<.155)]
    o.add(v,f,B.near(v,only=['pelvis','sp1','sp2','sp3','neck','clavL','clavR','thighL','thighR']),mat)
def sleeve(B,o,mat='cloth',t0=-.12,t1=1.0,puff=.01,amp=.007,seed=0,part='uarmL'):
    v,f,i=fit(B,part,lin(t0,t1,8),12,lambda t,th:puff+amp*fbm(th*2,t*5,seed+7),rmax=.14,sm=1); o.add(v,f,limbw(B,v,part),mat)
def legs(B,o,mat='cloth',puff=.012,seed=0,t0=-.12):
    v,f,i=fit(B,'thighL',lin(t0,1.03,9),14,lambda t,th:puff+.006*fbm(th*2,t*5,seed),rmax=.16,sm=1); 
    v[:,0]=np.maximum(v[:,0],.004); o.add(v,f,limbw(B,v,'thighL'),mat)
    v,f,i=fit(B,'calfL',lin(-.05,.95,9),12,lambda t,th:puff*.9+.005*fbm(th*2,t*5,seed+3),rmax=.13,sm=1); o.add(v,f,limbw(B,v,'calfL'),mat)
def boot(B,o,mat='leather',top=.35,puff=.014,sole=True):
    v,f,i=fit(B,'calfL',lin(top,.98,7),14,lambda t,th:puff+.012*sst(top+.12,top,t),rmax=.13,sm=1); o.add(v,f,limbw(B,v,'calfL'),mat)
    # lábfej: a test hálójának kihízlalt része
    shell(B,o,lambda c:c[2]<.12 and c[0]>0,.012,mat,it=2)
def shell(B,o,pred,d,mat,it=2,only=None,t=0):
    F=[q for q in B.f if pred(B.v[list(q)].mean(0))]; ids=sorted({i for q in F for i in q}); m={a:b for b,a in enumerate(ids)}; v=B.v[ids].copy(); f=[tuple(m[i] for i in q) for q in F]; n=normals(B.v,B.f)[ids]; v=v+n*d
    v=smoothw(v,f,v,it); w=B.w[ids]; 
    if t: v,f=thick(v,f,t); w=np.vstack([w,w])
    return o.add(v,f,w,mat)
def glove(B,o,mat='leather',d=.006): shell(B,o,lambda c:c[0]>.725,d,mat,1)
def cuirass(B,o,mat='steel',trim=None,z0=1.05,z1=1.46,bulge=.03,keel=.02,nth=28):
    def off(t,th):
        c=math.exp(-((t-1.30)/.12)**2); w=math.exp(-((t-1.10)/.05)**2)
        return .034+bulge*c*front(th,1)+.012*c*back(th,1)-.004*w+keel*math.exp(-(th if th<pi else th-2*pi)**2/.02)*c*.6+.012*sst(z0+.05,z0,t)
    v,f,i=fit(B,'torso',lin(z0,z1,13),nth,off,rmax=.20,sm=4)
    # karnyílás: a vállaknál leveszünk belőle
    keep=[q for q in f if not(all(abs(v[a][0])>.135 and v[a][2]>1.375 for a in q))]
    v2,f2=thick(v,keep,.006); w=mix({'sp3':.75,'sp2':.25},len(v2)); zz=v2[:,2]; k=np.clip((zz-1.08)/.2,0,1)[:,None]; w=mix({'sp1':.6,'sp2':.4},len(v2))*(1-k)+mix({'sp3':.8,'sp2':.2},len(v2))*k
    o.add(v2,f2,w,mat,35)
    if trim:
        for row in(0,): 
            r=edge(i,row); tv,tf=tube(v[r],.008,6,True); o.add(tv,tf,mix({'sp1':.6,'sp2':.4},len(tv)),trim)
        r=edge(i,-1); tv,tf=tube(v[r]+[0,0,.0],.008,6,True); o.add(tv,tf,mix({'sp3':1},len(tv)),trim)
def faulds(B,o,mat='steel',n=4,z0=1.08,z1=.86,flare=.05,nth=28,trim=None):
    for k in range(n):
        a=z0+(z1-z0)*k/n; b=z0+(z1-z0)*(k+1.35)/n
        v,f,i=fit(B,'torso',lin(a,b,3),nth,lambda t,th:.026+flare*(z0-t)/(z0-z1)+.008*(a-t)/(a-b),rmax=.22,sm=5); v2,f2=thick(v,f,.005)
        x=v2[:,0:1]; L=np.clip(.5+x/.16,0,1); u=(k+.5)/n; w=(1-u*.55)*mix({'pelvis':1},len(v2))+u*.55*(L*mix({'thighL':1},len(v2))+(1-L)*mix({'thighR':1},len(v2))); o.add(v2,f2,w,mat,35)
def tassets(B,o,mat='steel',z0=.96,z1=.70,nk=3,th0=-.75,th1=1.0,d=.05):
    for k in range(nk):
        a=(z0-z1)*k/nk; b=(z0-z1)*(k+1.3)/nk; tz=lambda z:(H['thighL'][2]-z)/.4
        v,f,i=fit(B,'thighL',lin(tz(z0-a),tz(z0-b),3),9,lambda t,th:d-.006*k+.01*((t-tz(z0-a))/.2)+.012*math.exp(-th*th/.05),th0,th1,rmax=.17,sm=5); v2,f2=thick(v,f,.005,'full'); o.add(v2,f2,mix({'thighL':.8,'pelvis':.2},len(v2)),mat,35)
def pauldron(B,o,mat='steel',nl=3,size=1.0,trim=None,spike=0,wide=1.9):
    c=np.array([.196,.05,1.418]); R=np.array([.100,.108,.100])*size
    def cap(a0,a1,g,mt,u,tr):
        V=[];nu,nv=5,15
        for i in range(nu):
            a=a0+(a1-a0)*i/(nu-1)
            for j in range(nv):
                b=-wide+2*wide*j/(nv-1); q=1+g+.07*math.exp(-b*b/.02); V.append(c+np.array([math.sin(a)*R[0]*1.25,math.sin(b)*(math.cos(a)*.62+.38)*R[1],math.cos(b)*(math.cos(a)*.55+.45)*R[2]])*q)
        v,f=np.array(V),grid(nu,nv); v2,f2=thick(v,f,.006,'full'); o.add(v2,f2,mix({'clavL':1-u,'uarmL':u},len(v2)),mt,38)
        if tr: tv,tf=tube(v[-nv:],.0065,5); o.add(tv,tf,mix({'clavL':1-u,'uarmL':u},len(tv)),tr)
    cap(-.95,.60,.06,mat,.35,trim)
    for k in range(nl):
        v,f,i=fit(B,'uarmL',lin(.20+.13*k,.40+.13*k,3),13,lambda t,th:(.030-.005*k)*size+.012*(t-.2-.13*k)/.2+.004*math.exp(-th*th/.05),-1.75,1.75,rmax=.15,sm=4); v2,f2=thick(v,f,.005,'full'); u=.55+.15*k; o.add(v2,f2,mix({'clavL':1-u,'uarmL':u},len(v2)),mat,38)
        if trim: tv,tf=tube(v[-13:],.005,5); o.add(tv,tf,mix({'clavL':1-u,'uarmL':u},len(tv)),trim)
    for q in range(spike):
        a=-.5+.5*q; p=c+np.array([.02+.05*q,0,.105*size]); v,f=cone(p,p+np.array([.05+.03*q,-.0,.12*size]),.017,.002,6); o.add(v,f,mix({'clavL':.65,'uarmL':.35},len(v)),mat,30)
def rerebrace(B,o,mat='steel'):
    v,f,i=fit(B,'uarmL',lin(.42,.86,4),14,lambda t,th:.014+.006*math.cos(th),rmax=.14,sm=3); v2,f2=thick(v,f,.005); o.add(v2,f2,one('uarmL',len(v2)),mat,38)
def couter(B,o,mat='steel',s=1.0):
    j=H['larmL']; V=[];nu,nv=4,11
    for i in range(nu):
        a=pi*.5*i/(nu-1)*.95
        for k in range(nv): b=2*pi*k/(nv-1); V.append(j+np.array([math.sin(a)*math.cos(b)*.062,.052*math.cos(a)*1.15+.012,math.sin(a)*math.sin(b)*.058])*s)
    v,f=np.array(V),grid(nu,nv); v2,f2=thick(v,[q[::-1] for q in f],.005,'full'); o.add(v2,f2,mix({'uarmL':.5,'larmL':.5},len(v2)),mat,38)
    v,f,i=fit(B,'uarmL',lin(.86,1.13,5),14,lambda t,th:.017+.004*math.sin(t*46),rmax=.14,sm=3); o.add(v,f,B.near(v,only=['uarmL','larmL']),mat,38)
def vambrace(B,o,mat='steel',trim=None,flare=.022):
    v,f,i=fit(B,'larmL',lin(.16,1.0,7),14,lambda t,th:.013+flare*sst(.75,1.0,t)+.006*sst(.3,.16,t),rmax=.12,sm=3); v2,f2=thick(v,f,.005); o.add(v2,f2,mix({'larmL':1},len(v2)),mat,38)
    if trim: r=edge(i,-1); tv,tf=tube(v[r],.006,5,True); o.add(tv,tf,one('larmL',len(tv)),trim)
def gauntlet(B,o,mat='steel'):
    shell(B,o,lambda c:c[0]>.72,.007,'leatherB',1)
    # kézfejlemezek
    for k in range(4):
        x=.755+k*.030; V=[]
        for i in range(2):
            for j in range(7): a=-.95+1.9*j/6; V.append([x+i*.036,.055+math.sin(a)*.062-.0,1.441+.010+.030*math.cos(a)+.004*(1-i)+(.002*k)])
        v,f=np.array(V),grid(2,7); v2,f2=thick(v,f,.004,'full'); o.add(v2,f2,one('handL' if k<3 else 'faL',len(v2)),mat,38)
def cuisse(B,o,mat='steel'):
    v,f,i=fit(B,'thighL',lin(.22,.88,6),13,lambda t,th:.016+.010*math.exp(-th*th/.06),-1.9,1.9,rmax=.16,sm=4); v2,f2=thick(v,f,.005); o.add(v2,f2,one('thighL',len(v2)),mat,38)
def poleyn(B,o,mat='steel',s=1.0):
    j=H['calfL']+[0,-.012,0]; V=[];nu,nv=5,13
    for i in range(nu):
        a=pi*.5*i/(nu-1)
        for k in range(nv): b=2*pi*k/(nv-1); V.append(j+np.array([math.sin(a)*math.cos(b)*.070,-.074*math.cos(a)-.0,math.sin(a)*math.sin(b)*.078])*s)
    v,f=np.array(V),grid(nu,nv); v2,f2=thick(v,f,.005,'full'); o.add(v2,f2,mix({'thighL':.5,'calfL':.5},len(v2)),mat,38)
def greave(B,o,mat='steel',trim=None):
    v,f,i=fit(B,'calfL',lin(.08,.93,8),15,lambda t,th:.013+.010*math.exp(-th*th/.05)+.010*sst(.2,.06,t)+.008*sst(.8,.95,t),rmax=.13,sm=4); v2,f2=thick(v,f,.005); o.add(v2,f2,one('calfL',len(v2)),mat,38)
    if trim: r=edge(i,0); tv,tf=tube(v[r],.006,5,True); o.add(tv,tf,one('calfL',len(tv)),trim)
def sabaton(B,o,mat='steel'):
    shell(B,o,lambda c:c[2]<.125 and c[0]>0,.010,'leatherB',2)
    for k in range(5):
        y=.03-.045*k; V=[]
        for i in range(2):
            for j in range(8): a=-1.45+2.9*j/7; r=.052-.002*k-(k==4)*.006*i; hz=[.115,.085,.062,.05,.042][k]*(1-.10*i); V.append([.089+math.sin(a)*r*1.02,y-i*.054,.006+math.cos(a)*hz*.98+.004*(1-i)])
        v,f=np.array(V),grid(2,8); v2,f2=thick(v,[q[::-1] for q in f],.004,'full'); o.add(v2,f2,one('footL' if k<3 else 'ballL',len(v2)),mat,38)
def belt(B,o,mat='leather',z=1.03,h=.045,tilt=0,buckle='steel',off=.03,pouch=True):
    v,f,i=fit(B,'torso',lin(z-h/2,z+h/2,2),28,lambda t,th:off+tilt*math.sin(th),rmax=.22,sm=6); v[:,2]+=tilt*v[:,0]*4; v2,f2=thick(v,f,.008,'full'); w=mix({'pelvis':.7,'sp1':.3},len(v2)); o.add(v2,f2,w,mat,30)
    y=v[:,1].min(); b,bf=box((0,y-.002,z),(.06,.014,h*1.25)); o.add(b,bf,mix({'pelvis':.7,'sp1':.3},len(b)),buckle,20)
    if pouch:
        for x,yy in((.15,-.03),(-.13,-.075)): b,bf=box((x,yy,z-.07),(.075,.05,.09)); o.add(b,bf,mix({'pelvis':1},len(b)),mat,20)
def tabard(B,o,mat='clothR',z0=1.0,z1=.45,w0=.30,w1=.36,back_=True,tat=.10,seed=0,mid=0,dz=0):
    for side in((-1,1) if back_ else(-1,)):
        nu,nv=11,13; V=[]
        y0=-.135 if side<0 else .155
        for i in range(nu):
            t=i/(nu-1)
            for j in range(nv):
                s=j/(nv-1)*2-1; L=(z0-z1)*(1+tat*(fbm(s*5,seed,side*3)*1.0+.5*nz(s*17,seed+3)))
                x=s*(w0+(w1-w0)*t)/2; fold=.014*t*math.sin(s*9+seed)+.012*t*nz(s*3,t*2,seed); cur=.055*(1-abs(s)**2)
                V.append([x,y0+side*(cur*.6-.02+.05*t+fold)+0,z0-L*t+dz])
        v,f=np.array(V),grid(nu,nv); 
        if side>0: f=[q[::-1] for q in f]
        v2,f2=thick(v,f,.006,'full'); t=np.clip((z0-v2[:,2:3])/(z0-z1),0,1); Lk=np.clip(.5+v2[:,0:1]/.22,0,1); a=t**.9*.62; w=(1-a)*mix({'pelvis':1},len(v2))+a*(Lk*mix({'thighL':1},len(v2))+(1-Lk)*mix({'thighR':1},len(v2))); o.add(v2,f2,w,mat,50)
def skirt(B,o,mat='cloth',z0=1.04,z1=.35,flare=.12,tat=.10,seed=0,nth=30,folds=9,amp=.02,open_=0,nu=11,off=.022,only=None):
    th0,th1=(open_,2*pi-open_) if open_ else(0,2*pi)
    v,f,i=fit(B,'torso',lin(z0,max(.9,z1),3),nth,lambda t,th:off,th0,th1,rmax=.22,sm=6); nu0,nv,cl=i; r0=v[:nv]; V=[]
    for q in range(nu):
        t=q/(nu-1)
        for j in range(nv):
            th=th0+(th1-th0)*j/(nv if cl else nv-1); p=r0[j]; dr=np.array([p[0],p[1]-.02,0]); dr/=np.linalg.norm(dr)+1e-9
            L=(z0-z1)*(1+tat*(fbm(math.cos(th)*3,math.sin(th)*3,seed)+.5*nz(math.cos(th)*11,math.sin(th)*11,seed)))
            e=flare*(t**.8)+amp*t*math.sin(th*folds+seed)+amp*.8*t*nz(math.cos(th)*2,math.sin(th)*2,t*2+seed); V.append(p*[1,1,0]+[0,0,z0]+dr*e*[1,1.1,0]-np.array([0,0,L*t]))
    v=np.array(V); f=grid(nu,nv,cl); v2,f2=thick(v,f,.005,'full'); t=np.clip((z0-v2[:,2:3])/(z0-.35),0,1); Lk=np.clip(.5+v2[:,0:1]/.24,0,1); a=np.clip(t*1.15,0,1)**.9*.78
    leg=lambda S:(1-np.clip((.55-v2[:,2:3])/.3,0,1)*.45)*mix({'thigh'+S:1},len(v2))+np.clip((.55-v2[:,2:3])/.3,0,1)*.45*mix({'calf'+S:1},len(v2))
    o.add(v2,f2,(1-a)*mix({'pelvis':1},len(v2))+a*(Lk*leg('L')+(1-Lk)*leg('R')),mat,55)
def scarf(B,o,mat='cloth',z0=1.40,z1=1.56,puff=.035,seed=0,amp=.02):
    ts=lin(z0,z1,7); v,f,i=fit(B,'torso',ts,24,lambda t,th:puff*math.sin(pi*(t-z0)/(z1-z0))**.7+.012+amp*fbm(th*1.5,t*14,seed),rmax=.16,sm=3); o.add(v,f,B.near(v,only=['sp3','neck','clavL','clavR']),mat,55)
def mantle(B,o,mat='cloth',z0=1.18,z1=1.53,r0=.26,r1=.09,tat=.18,seed=0,nth=32,drop=.0,t=.006,fy=1.0):
    """vállra boruló gallér / köpeny: fent a nyak, lent a vállakon túl"""
    nu=9;V=[]
    for i in range(nu):
        u=i/(nu-1)
        for j in range(nth):
            th=2*pi*j/nth; s,c=math.sin(th),math.cos(th); rx=r1+(r0-r1)*u**.75; ry=(r1*.95+(r0*.70-r1*.95)*u**.8)*(1+(fy-1)*u); sh=.09*abs(s)**1.5*(1-abs(u-.55)*1.2)
            L=(z1-z0)*u**1.15*(1+tat*(fbm(c*3,s*3,seed)+.6*nz(c*12,s*12,seed))*u); fo=.012*u*math.sin(th*11+seed)
            V.append([s*(rx+fo),.03-c*(ry+fo),z1-L+sh*u*.6-.02*u*max(0,c)-drop*u])
    v=np.array(V); f=[q for q in grid(nu,nth,True)]; v2,f2=thick(v,f,t,'full'); w=B.near(v2,k=10,only=['sp3','clavL','clavR','neck','uarmL','uarmR','sp2']); 
    m=np.zeros(len(N)); 
    for n in('uarmL','uarmR'): m[IX[n]]=1
    w=w*(1-m*.45); w/=w.sum(1,keepdims=True); o.add(v2,f2,smoothw(v2,f2,w,4),mat,55)
def cape(B,o,mat='clothB',z0=1.47,z1=.12,w0=.36,w1=.95,tat=.10,seed=0,nu=17,nv=19,depth=.30):
    """hosszú palást hátul; a súlyok a palástcsontokra (cp*) mennek"""
    V=[];W=[]
    for i in range(nu):
        t=i/(nu-1)
        for j in range(nv):
            s=j/(nv-1)*2-1; L=(z0-z1)*(1+tat*(fbm(s*4,seed)+.55*nz(s*15,seed)))
            wd=(w0+(w1-w0)*t**.7)/2; x=s*wd; fold=(.012+.045*t)*math.sin(s*10+seed+t*.8)+.03*t*nz(s*2.5,t*2,seed); y=.115+.05*math.sin(min(1,t*3)*pi/2)+depth*t**1.3*(.55+.0*s)-abs(s)**2.2*(.13*(1-t)+.02)+fold; z=z0-L*t+(.02 if i==0 else 0)-abs(s)**2*.05*(1-t)
            V.append([x,y,z]); W.append((t,s))
    v,f=np.array(V),[q[::-1] for q in grid(nu,nv)]; v2,f2=thick(v,f,.007,'full'); o.add(v2,f2,mix({'sp3':1},len(v2)),mat,60); o.p[-1]['cape']=np.array(W+W)
def hood(B,o,mat='cloth',deep=.05,seed=0,open_=.62,peak=.05,face=True,sz=1.0):
    nu,nv=13,20;V=[]
    for i in range(nu):
        u=i/(nu-1) # 0 = tarkó/nyakalap … 1 = arcnyílás pereme
        for j in range(nv):
            a=2*pi*j/(nv-1)*.5*1.0; b=(j/(nv-1)*2-1)*pi*.80   # b: körbe a fej fölött (0=fejtető)
            ph=pi*.98*(1-u*.62) # hátulról előre
            r=np.array([.112,.135+0*u,.150])*sz; y=math.cos(ph)*-1; q=math.sin(ph)**.8 if ph<pi else 0; q=max(q,.02)
            x=math.sin(b)*q*r[0]*1.12; z=math.cos(b)*q*r[2]*(1.0 if abs(b)<pi/2 else 1.25)
            yy=-.012+ (-math.cos(ph))*r[1]*1.05 -deep*sst(.6,1,u); z+=peak*math.exp(-b*b/.18)*(sst(.75,.15,u)*.3+sst(.5,1,u)*.7)
            V.append([x+.006*fbm(b*2,u*3,seed),yy*1.0+.006*nz(b*3,u*4,seed),1.665+z+.0*u])
    v=np.array(V); f=grid(nu,nv); v2,f2=thick(v,f,.008,'full'); 
    k=np.clip((v2[:,2:3]-1.50)/.08,0,1); o.add(v2,f2,k*one('head',len(v2))+(1-k)*mix({'neck':.6,'sp3':.4},len(v2)),mat,55)
    if face: sv,sf=sphere((0,-.028,1.655),.088,12,10,(1,1.02,1.25)); o.add(sv,sf,one('head',len(sv)),'dark',60)
def eyes(o,mat='eye',y=-.128,z=1.672,x=.032,r=.0075):
    for s in(-1,1): v,f=sphere((s*x,y,z),r,6,4,(1.3,.6,.7)); o.add(v,f,one('head',len(v)),mat)
def helm(B,o,mat='steel',kind='great',trim=None):
    ns=28; w=lambda v:one('head',len(v))
    def rings(P):
        V=[]
        for z,rx,ryf,ryb,k in P:
            for j in range(ns): th=2*pi*j/ns; s,c=math.sin(th),math.cos(th); ry=ryf if c>0 else ryb; e=1+k*math.exp(-(min(th,2*pi-th))**2/.03); V.append([s*rx,-.012-c*ry*e,z])
        v=np.array(V); return v,grid(len(P),ns,True)
    if kind=='great':
        P=[(1.505,.108,.128,.115,.06),(1.55,.110,.134,.118,.08),(1.60,.111,.138,.120,.10),(1.645,.110,.139,.120,.10),(1.668,.110,.139,.120,.10),(1.682,.109,.137,.120,.10),(1.73,.104,.126,.116,.08),(1.775,.092,.108,.104,.06),(1.806,.066,.078,.078,.04),(1.818,.028,.034,.034,0),(1.820,.004,.005,.005,0)]
        v,f=rings(P); slit=[q for q in f if (1.660<v[list(q)].mean(0)[2]<1.680 and v[list(q)].mean(0)[1]<-.05 and abs(v[list(q)].mean(0)[0])>.012)]; 
        f=[q for q in f if q not in slit]; v2,f2=thick(v,f,.007); o.add(v2,f2,w(v2),mat,35)
        sv,sf=sphere((0,-.016,1.655),.099,12,8,(1,1.1,1.3)); o.add(sv,sf,w(sv),'dark')
        # szemrés pereme, homlokél, szegecses kereszt
        for z in(1.655,1.693):
            p=[[math.sin(a)*.114,-.014-math.cos(a)*.142*(1+.10*math.exp(-a*a/.03)),z] for a in lin(-1.35,1.35,15)]; tv,tf=tube(p,.006,5); o.add(tv,tf,w(tv),trim or mat)
        p=[[0,-.014-.156,1.52],[0,-.014-.158,1.60],[0,-.014-.157,1.68],[0,-.014-.140,1.735],[0,-.014-.112,1.785],[0,-.05,1.822],[0,.03,1.826],[0,.08,1.80]]; tv,tf=tube(p,.0085,5); o.add(tv,tf,w(tv),trim or mat)
        for a in(.45,.62,.79,-.45,-.62,-.79):
            for z in(1.56,1.59,1.62): b,bf=box((math.sin(a)*.1135,-.014-math.cos(a)*.1415,z),(.010,.012,.016)); o.add(b,bf,w(b),'dark')
    elif kind=='kettle':
        P=[(1.655,.165,.180,.175,0),(1.668,.150,.165,.160,0),(1.690,.112,.128,.122,.03),(1.73,.106,.122,.116,.06),(1.775,.088,.102,.098,.08),(1.80,.058,.068,.066,.05),(1.815,.004,.005,.005,0)]
        v,f=rings(P); v2,f2=thick(v,f,.006); o.add(v2,f2,w(v2),mat,35)
    elif kind=='sallet':
        P=[(1.60,.112,.120,.175,0),(1.625,.112,.132,.160,.05),(1.655,.111,.137,.138,.08),(1.675,.110,.137,.128,.08),(1.72,.104,.126,.118,.08),(1.77,.086,.102,.102,.07),(1.80,.056,.066,.068,.04),(1.812,.004,.005,.005,0)]
        v,f=rings(P); f=[q for q in f if not(1.655<v[list(q)].mean(0)[2]<1.676 and v[list(q)].mean(0)[1]<-.06 and abs(v[list(q)].mean(0)[0])>.010)]; v2,f2=thick(v,f,.006); o.add(v2,f2,w(v2),mat,35); sv,sf=sphere((0,-.016,1.655),.098,12,8,(1,1.05,1.3)); o.add(sv,sf,w(sv),'dark')
        p=[[0,-.150,1.60],[0,-.158,1.68],[0,-.138,1.735],[0,-.10,1.785],[0,-.02,1.818],[0,.07,1.80],[0,.12,1.73]]; tv,tf=tube(p,.007,5); o.add(tv,tf,w(tv),trim or mat)
    elif kind=='bucket':
        P=[(1.49,.120,.135,.128,0),(1.52,.118,.134,.127,0),(1.60,.117,.134,.126,0),(1.655,.116,.133,.125,0),(1.680,.116,.133,.125,0),(1.74,.114,.130,.124,0),(1.80,.110,.126,.120,0),(1.812,.100,.115,.110,0),(1.815,.004,.005,.005,0)]
        v,f=rings(P); f=[q for q in f if not(1.655<v[list(q)].mean(0)[2]<1.68 and v[list(q)].mean(0)[1]<-.07)]; v2,f2=thick(v,f,.009); o.add(v2,f2,w(v2),mat,35); sv,sf=sphere((0,-.012,1.655),.100,12,8,(1,1.1,1.3)); o.add(sv,sf,w(sv),'dark')
        for z in(1.645,1.692): tv,tf=tube([[math.sin(a)*.120,-.012-math.cos(a)*.137,z] for a in lin(0,2*pi,24,endpoint=False)],.007,5,True); o.add(tv,tf,w(tv),trim or mat)
def coif(B,o,mat='mail'):
    v,f,i=fit(B,'head',lin(1.44,1.76,10),22,lambda t,th:.016,.62,2*pi-.62,rmax=.2,sm=2); o.add(v,f,B.near(v,only=['head','neck','sp3']),mat,60)
    # fejtető
    sv,sf=sphere((0,-.005,1.69),.108,18,10,(.92,1.12,.98)); keep=[q for q in sf if sv[list(q)].mean(0)[2]>1.735]; o.add(sv,keep,one('head',len(sv)),mat,60)

def antlers(o,s=1.0,mat='bone',n=5,seed=0,base=(.055,-.01,1.775),tilt=.5):
    import random; r=random.Random(seed)
    def br(p,d,L,rad,dep):
        pts=[p]; 
        for i in range(5): d=d+np.array([.10*s,-.02,.16]) if dep==0 else d+np.array([0,-.05,.22]); d/=np.linalg.norm(d); pts.append(pts[-1]+d*L/5)
        v,f=tube(pts,lambda t:rad*(1-t*.8),6); o.add(v,f,one('head',len(v)),mat,50)
        if dep<2:
            for q in range(n-dep*2): k=1+int(3.6*q/(n-1 or 1)); br(pts[k],np.array([r.uniform(-.5,.9),r.uniform(-1,.2),r.uniform(.3,1)]),L*(.42-.10*dep),rad*.6,dep+1)
    k=len(o.p); br(np.array(base),np.array([tilt+.5,.25,.6]),.55*s,.020*s,0); o.mirror(k)
def crown(o,mat='gold',n=9,h=.10,z=1.76,r=.105,y=-.012,branch=False,seed=0):
    v,f=tube([[math.sin(a)*r,y-math.cos(a)*r*1.18,z] for a in lin(0,2*pi,28,endpoint=False)],.012,6,True); o.add(v,f,one('head',len(v)),mat,40)
    import random; q=random.Random(seed)
    for i in range(n):
        a=2*pi*i/n; H_=h*(1.35 if i==0 else q.uniform(.7,1.1)); p=np.array([math.sin(a)*r,y-math.cos(a)*r*1.18,z]); e=p+np.array([math.sin(a)*.03,-math.cos(a)*.03,H_])
        if branch:
            pts=[p]; d=np.array([math.sin(a)*.25,-math.cos(a)*.25,1.]); 
            for k in range(6): d=d+np.array([q.uniform(-.4,.4),q.uniform(-.4,.4),.2]); d/=np.linalg.norm(d); pts.append(pts[-1]+d*H_*.32)
            v,f=tube(pts,lambda t:.010*(1-t*.85),5); o.add(v,f,one('head',len(v)),mat,50)
            v,f=tube([pts[3],pts[3]+np.array([q.uniform(-1,1)*.05,q.uniform(-1,1)*.05,.07])],lambda t:.006*(1-t*.8),4); o.add(v,f,one('head',len(v)),mat,50)
        else: v,f=cone(p,e,.011,.002,5); o.add(v,f,one('head',len(v)),mat,30)
def body(B,o,mat='skin',thin=0,pred=None):
    F=[q for q in B.f if pred is None or pred(B.v[list(q)].mean(0))]; ids=sorted({i for q in F for i in q}); m={a:b for b,a in enumerate(ids)}; n=normals(B.v,B.f)
    v=B.v.copy()
    if thin: # aszott test: bordák, beesett has, kiálló csontok
        for i in range(len(v)):
            x,y,z=v[i]; k=1.0
            if 1.05<z<1.18 and abs(x)<.2: v[i]-=n[i]*thin*.030*math.sin((z-1.05)/.13*pi)*(1 if y<.05 else .4)
            if 1.18<z<1.40 and abs(x)<.17: v[i]+=n[i]*thin*.008*math.sin(z*150+abs(x)*22)
            if z<.9 or abs(x)>.22: v[i]-=n[i]*thin*.009
    o.add(v[ids],[tuple(m[i] for i in q) for q in F],B.w[ids],mat,60)
def wraps(B,o,part='larmL',mat='linen',t0=.15,t1=1.0,n=9,seed=0):
    ph=0
    def off(t,th): u=(t*n+th/(2*pi)); return .006+.006*abs(math.sin(u*pi))+.003*nz(th,t*6,seed)
    v,f,i=fit(B,part,lin(t0,t1,n*3),12,off,rmax=.14,sm=1); o.add(v,f,limbw(B,v,part),mat,30)
def chain(o,pts,w,mat='black',r=.012,link=.045):
    P=np.array(pts,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=int(d[-1]/(link*.72))
    for i in range(n):
        t=d[-1]*(i+.5)/n; c=np.array([np.interp(t,d,P[:,a]) for a in range(3)]); c2=np.array([np.interp(min(d[-1],t+.01),d,P[:,a]) for a in range(3)]); T=c2-c; T/=np.linalg.norm(T)+1e-9; u=np.cross(T,[.3,.8,.5]); u/=np.linalg.norm(u); s=np.cross(T,u)
        if i%2: u,s=s,u
        v,f=tube([c+T*math.cos(a)*link/2+u*math.sin(a)*link*.32 for a in lin(0,2*pi,8,endpoint=False)],r*.55,4,True); o.add(v,f,w(len(v)) if callable(w) else w,mat,60)
def widesleeve(B,o,mat='cloth',trim=None,k=1.0):
    j=H['larmL']; nu,nv=8,14;V=[]
    for i in range(nu):
        t=i/(nu-1); x=.40+t*.36
        for q in range(nv):
            a=2*pi*q/nv; r=.066+.018*t; dr=max(0,-math.cos(a))**1.5*.20*t**1.4*k; V.append([x+.02*t*max(0,-math.cos(a)),.068+math.sin(a)*r*(1-.2*dr/.2),1.441+math.cos(a)*r-dr+.006*nz(a*2,t*4,3)])
    v,f=np.array(V),grid(nu,nv,True); f=[q[::-1] for q in f]; v2,f2=thick(v,f,.005,'full'); o.add(v2,f2,B.near(v2,only=['uarmL','larmL']),mat,60)
    if trim: tv,tf=tube(v[-nv:],.007,5,True); o.add(tv,tf,one('larmL',len(tv)),trim)
def mask(B,o,mat='gold'):
    nu,nv=9,11;V=[]
    for i in range(nu):
        z=1.565+.20*i/(nu-1); u=(z-1.665)/.105
        for j in range(nv):
            a=-1.15+2.3*j/(nv-1); r=math.sqrt(max(.05,1-u*u*.75)); x=math.sin(a)*.088*r; y=-.012-.128*r*math.cos(a)**.7
            y-=.020*math.exp(-(x/.012)**2)*(1 if 1.625<z<1.68 else .2); y+=.016*math.exp(-((abs(x)-.034)/.016)**2-((z-1.672)/.013)**2); V.append([x,y,z])
    v,f=np.array(V),grid(nu,nv); v2,f2=thick(v,f,.004,'full'); o.add(v2,f2,one('head',len(v2)),mat,60)
    for s in(-1,1): a,b=box((s*.034,-.1235,1.672),(.026,.012,.007)); o.add(a,b,one('head',len(a)),'dark')
    a,b=box((0,-.137,1.603),(.030,.010,.004)); o.add(a,b,one('head',len(a)),'dark')
def hollowface(B,o,mat='skin',eye='eye',hair=False):
    nu,nv=25,36;V=[]
    for i in range(nu):
        z=1.505+.268*i/(nu-1); u=(z-1.672)/.112; r=math.sqrt(max(.0009,1-u*u)) if u>0 else math.sqrt(max(.30,1-u*u*.62))
        for j in range(nv):
            a=2*pi*j/nv; ca,sa=math.cos(a),math.sin(a); fr=max(0,ca); jaw=math.exp(-((z-1.575)/.035)**2); nk=sst(1.575,1.515,z)
            w=.079*r*(1-.16*jaw*fr)*(1-.18*nk); x=sa*w; yb=(.100 if ca<0 else .113)*r; y=.004-ca*yb*(1-.30*nk*fr)-.012*jaw*fr
            y+=.03*nk*(1 if ca>0 else .2)
            if ca>.05:
                g=lambda cx,cz,sx,sz:math.exp(-((abs(x)-cx)/sx)**2-((z-cz)/sz)**2)
                y+=.027*g(.032,1.670,.017,.014); y-=.011*g(.032,1.694,.024,.008); y-=.010*g(.050,1.640,.016,.012); y+=.014*g(.045,1.603,.014,.020); y-=.022*math.exp(-(x/.010)**2-((z-1.645)/.022)**2); y+=.012*g(0,1.600,.024,.005); y-=.007*g(0,1.560,.022,.014)
            V.append([x,y,z])
    V.append([0,.0,1.785]); v=np.array(V); f=grid(nu,nv,True)+[(nv*(nu-1)+j,nv*(nu-1)+(j+1)%nv,nu*nv) for j in range(nv)]; k=np.clip((v[:,2:3]-1.50)/.06,0,1); o.add(v,f,k*one('head',len(v))+(1-k)*one('neck',len(v)),mat,70)
    if eye:
        for s in(-1,1): a,b=sphere((s*.032,-.078,1.670),.010,8,6); o.add(a,b,one('head',len(a)),'dark'); a,b=sphere((s*.032,-.0865,1.670),.0035,5,4); o.add(a,b,one('head',len(a)),eye)
def sack(B,o,mat='linen'):
    v,f,i=fit(B,'head',lin(1.44,1.80,13),24,lambda t,th:.022+.012*fbm(th*2,t*16,4)+.02*sst(1.50,1.44,t)-.006*math.exp(-((t-1.52)/.012)**2),rmax=.2,sm=2); top=v[-24:].mean(0); 
    k=len(v); v=np.vstack([v,[top+[0,0,.03]]]); f=f+[(k-24+j,k-24+(j+1)%24,k) for j in range(24)]; o.add(v,f,np.vstack([B.near(v[:-1],only=['head','neck']),one('head',1)]),mat,60)
    for s in(-1,1): a,b=sphere((s*.034,-.137,1.672),.013,8,6,(1.2,.5,.8)); o.add(a,b,one('head',len(a)),'dark')
    a,b=sphere((-.034,-.143,1.672),.004,6,4); o.add(a,b,one('head',len(a)),'eye')
    tv,tf=tube([[math.sin(a)*.078,-.004-math.cos(a)*.082,1.525] for a in lin(0,2*pi,18,endpoint=False)],.008,5,True); o.add(tv,tf,mix({'neck':.6,'head':.4},len(tv)),'leather')
def wings(o,mat='gold'):
    k=len(o.p)
    for q in range(7):
        a=.35+q*.17; L=.34-.022*q; p0=np.array([.10,-.02+.012*q,1.70+.010*q]); d=np.array([.30+.02*q,.35+.10*q,math.cos(a)*1.0]); d/=np.linalg.norm(d); s=np.cross(d,[1,0,0.]); s/=np.linalg.norm(s); V=[]
        for i in range(5):
            t=i/4; w=.026*math.sin(pi*min(1,.25+t*.85))**.7+.002; c=p0+d*L*t+np.array([.03,0,0])*t*t
            for e in(-1,0,1): V.append(c+s*w*e+np.array([.006*(1-abs(e)),0,0]))
        v,f=thick(np.array(V),grid(5,3),.004,'full'); o.add(v,f,one('head',len(v)),mat,30)
    v,f=sphere((.112,-.02,1.70),.028,8,6,(.5,1,1)); o.add(v,f,one('head',len(v)),mat); o.mirror(k)
def beard(B,o,mat='fur'):
    for s in range(26):
        x=-.05+.1*(s%13)/12; r=s//13; p=np.array([x,-.098-.01*r+abs(x)*.5,1.575+abs(x)*.9]); v,f=tube([p,p+[x*.1,-.022,-.05],p+[x*.05,-.012,-.12-.03*nz(s*1.3)]],lambda t:.013*(1-t*.8),5); o.add(v,f,mix({'head':.8,'sp3':.2},len(v)),mat,60)
    sv,sf=sphere((0,.01,1.70),.092,16,10,(.95,1.12,.95)); keep=[q for q in sf if sv[list(q)].mean(0)[1]>-.02 and sv[list(q)].mean(0)[2]>1.62]; o.add(sv,keep,one('head',len(sv)),mat,60)
def hairback(B,o,mat='linen'):
    for s in range(22):
        a=-2.2+4.4*s/21+pi; x,y=math.sin(a)*.078,-.004-math.cos(a)*.092; p=np.array([x,y,1.745]); L=.42+.12*nz(s*2.2); v,f=tube([p,p+[x*.35,y*.35+.01,-.10],p+[x*.5,.05,-.10-L*.5],p+[x*.4+.02*nz(s*3.),.08,-.10-L]],lambda t:.011*(1-t*.8),4); o.add(v,f,mix({'head':.55,'sp3':.45},len(v)),mat,60)
    sv,sf=sphere((0,.004,1.690),.094,16,10,(.93,1.10,.98)); keep=[q for q in sf if sv[list(q)].mean(0)[2]>1.735 or (sv[list(q)].mean(0)[1]>.0 and sv[list(q)].mean(0)[2]>1.60)]; o.add(sv,keep,one('head',len(sv)),mat,60)

def tatter(B,o,mat='linen',z0=1.06,z1=1.46,hole=.0,seed=0,puff=.012):
    v,f,i=fit(B,'torso',lin(z0,z1,20),44,lambda t,th:puff+.006*fbm(math.cos(th)*2,t*8,seed),rmax=.205,sm=2); f=[q for q in f if fbm(v[q[0]][0]*7+3,v[q[0]][2]*7,seed+v[q[0]][1]*6)+.35*nz(v[q[0]][0]*30,v[q[0]][2]*30)>hole]; v=v+np.array([[nz(a*40,b*40,c*40+1)*.014,0,nz(a*40,b*40,c*40+9)*.016] for a,b,c in v]); v2,f2=thick(v,f,.003); o.add(v2,f2,B.near(v2,only=['sp1','sp2','sp3','pelvis']),mat,50)
def tube_w(B,o,v,f,mat): o.add(v,f,B.near(v),mat)
