# Világépítő készlet (numpy, z fel): felületfoltokból álló épületek, ütközőháló, tárgyak, fények
import numpy as np,math
from contextlib import contextmanager
TAU=2*math.pi
def A(*x): return np.array(x,float)
def lin(a,b,n): return np.linspace(a,b,n)
def h2(x,y,s=0): v=np.sin(x*127.1+y*311.7+s*74.7)*43758.5453; return v-np.floor(v)
def vn(x,y,s=0):
    x=np.asarray(x,float);y=np.asarray(y,float); i=np.floor(x);j=np.floor(y);f=x-i;g=y-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10)
    return (h2(i,j,s)*(1-f)+h2(i+1,j,s)*f)*(1-g)+(h2(i,j+1,s)*(1-f)+h2(i+1,j+1,s)*f)*g
def fbm(x,y,o=4,s=0): 
    t=0;a=.5
    for k in range(o): t=t+a*(vn(x*2**k,y*2**k,s+k)*2-1); a*=.5
    return t
MS={ # anyag: ismétlődés méterben
 'ko':2.6,'nyers':2.4,'palakofal':2.4,'templom':2.2,'padlo':2.6,'lap':2.2,'macska':2.2,'pala':2.0,'zsindely':2.0,'fa':1.6,'gerenda':1.4,'vakolat':2.6,'vas':1.4,'so':3.2,'kereg':4.0,'marvany':2.2,'mozaik':2.4,'vaszon':1.0,'arany':1.0,'hamu':2.0,'csont':1.6,'uveg':1.0,'parazs':1.0,'fold':2.5}
class Vil:
    def __init__(s): s.parts=[]; s.col=[]; s.props=[]; s.lights=[]; s.ents=[]; s.M=np.eye(4); s.step=1.1; s.seed=0; s.cull=[]
    # ---- helyi koordináták
    @contextmanager
    def at(s,x=0,y=0,z=0,rz=0,sc=1):
        old=s.M; c,q=math.cos(rz),math.sin(rz); s.M=old@np.array([[c*sc,-q*sc,0,x],[q*sc,c*sc,0,y],[0,0,sc,z],[0,0,0,1.]]); yield s; s.M=old
    def w(s,p): p=np.asarray(p,float); return p@s.M[:3,:3].T+s.M[:3,3]
    def yaw(s): return math.atan2(s.M[1,0],s.M[0,0])
    # ---- alap: rácsfolt
    def patch(s,mat,P,uv=None,flip=False,col=True,ren=True,jit=0,smooth=True,lapos=False):
        P=np.asarray(P,float); nu,nv=P.shape[:2]
        if uv is None:
            a=np.linalg.norm(np.diff(P,axis=0),axis=2).mean(1); b=np.linalg.norm(np.diff(P,axis=1),axis=2).mean(0); uv=np.stack(np.meshgrid(np.r_[0,np.cumsum(a)],np.r_[0,np.cumsum(b)],indexing='ij'),2)
        Q=s.w(P.reshape(-1,3)); 
        if jit: Q=Q+(np.stack([vn(Q[:,0]*1.7+Q[:,2]*1.3,Q[:,1]*1.7,k) for k in(1,2,3)],1)-.5)*2*jit
        G=Q.reshape(nu,nv,3); du=np.gradient(G,axis=0); dv=np.gradient(G,axis=1); n=np.cross(du,dv); l=np.linalg.norm(n,axis=2,keepdims=True); 
        bad=l[:,:,0]<1e-9
        if bad.any(): m=n[~bad]; n[bad]=m.mean(0) if len(m) else [0,0,1]; l=np.linalg.norm(n,axis=2,keepdims=True)
        n=n/np.maximum(l,1e-9); i=np.arange(nu*nv).reshape(nu,nv); a=i[:-1,:-1].ravel();b=i[1:,:-1].ravel();c=i[1:,1:].ravel();d=i[:-1,1:].ravel(); F=np.r_[np.c_[a,b,c],np.c_[a,c,d]]
        if flip: F=F[:,::-1]; n=-n
        ar=np.linalg.norm(np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]),axis=1); F=F[ar>1e-7]
        if ren: s.parts.append((str(mat),Q,n.reshape(-1,3),np.asarray(uv,float).reshape(-1,2)/MS.get(mat,2.),F,col or ar.sum()>16))
        if col:
            if lapos:
                c=[i[0,0],i[-1,0],i[-1,-1],i[0,-1]]; f_=np.array([[0,1,2],[0,2,3]]); f_=f_[:,::-1] if flip else f_; s.col.append((Q[c],f_))
            else: s.col.append((Q,F))
    def quad(s,mat,a,b,c,d,step=None,uv0=None,**k):
        """a→b az u, a→d a v irány; az a,b,c,d felől nézve óramutatóval ellentétes = kifelé"""
        a,b,c,d=map(lambda q:np.asarray(q,float),(a,b,c,d)); st=step or s.step; Lu=max(np.linalg.norm(b-a),np.linalg.norm(c-d)); Lv=max(np.linalg.norm(d-a),np.linalg.norm(c-b)); nu=max(2,int(math.ceil(Lu/st))+1); nv=max(2,int(math.ceil(Lv/st))+1)
        U,V=np.meshgrid(lin(0,1,nu),lin(0,1,nv),indexing='ij'); U=U[:,:,None];V=V[:,:,None]; P=(a*(1-U)+b*U)*(1-V)+(d*(1-U)+c*U)*V
        o=(0,0) if uv0 is None else uv0; s.patch(mat,P,np.concatenate([U*Lu+o[0],V*Lv+o[1]],2),lapos=True,**k)
    def box(s,mat,c,size,rz=0,step=None,faces='xXyYzZ',tx=0,**k):
        x,y,z=c; a,b,h=np.array(size)/2; q=[(-a,-b),(a,-b),(a,b),(-a,b)]; cr,sr=math.cos(rz),math.sin(rz); q=[(x+u*cr-v*sr,y+u*sr+v*cr) for u,v in q]; z0,z1=z-h,z+h
        lo=[A(*p,z0) for p in q]; hi=[A(x+(p[0]-x)*(1-tx),y+(p[1]-y)*(1-tx),z1) for p in q]; F={'y':(0,1),'X':(1,2),'Y':(2,3),'x':(3,0)}
        for f,(i,j) in F.items():
            if f in faces: s.quad(mat,lo[i],lo[j],hi[j],hi[i],step,uv0=(x+y,z0),**k)
        if 'Z' in faces: s.quad(mat,hi[0],hi[1],hi[2],hi[3],step,**k)
        if 'z' in faces: s.quad(mat,lo[3],lo[2],lo[1],lo[0],step,**k)
    def beam(s,mat,p,q,w=.2,h=None,**k):
        p=np.asarray(p,float);q=np.asarray(q,float); h=h or w; d=q-p; L=np.linalg.norm(d); d/=L; u=np.cross(d,[0,0,1.]); u=u if np.linalg.norm(u)>.05 else np.cross(d,[0,1.,0]); u/=np.linalg.norm(u); v=np.cross(u,d); a=[u*w/2*i+v*h/2*j for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4): j=(i+1)%4; s.quad(mat,p+a[i],q+a[i],q+a[j],p+a[j],**k)
        s.quad(mat,p+a[0],p+a[1],p+a[2],p+a[3],flip=False,**k); s.quad(mat,q+a[1],q+a[0],q+a[3],q+a[2],**k)
    def lathe(s,mat,c,prof,n=12,a0=0,a1=TAU,flip=False,squash=(1,1),**k):
        """prof: (r,z) alulról fel"""
        if len(prof)>1 and a1-a0>6.2 and squash==(1,1): # nagy vízszintes lapok külön, síkvetített uv-val
            sp=[i for i in range(len(prof)-1) if abs(prof[i][1]-prof[i+1][1])<.03 and abs(prof[i][0]-prof[i+1][0])>.55]
            if sp:
                c_=np.asarray(c,float); last=0
                for i in sp:
                    if i>last: s.lathe(mat,c,prof[last:i+1],n,a0,a1,flip,squash,**k)
                    r0,r1=prof[i][0],prof[i+1][0]; m=max(2,int(abs(r1-r0)/1.2)+1); t=lin(a0,a1,n+1); P=np.zeros((n+1,m,3)); q=lin(r0,r1,m); z=lin(prof[i][1],prof[i+1][1],m)
                    P[:,:,0]=c_[0]+np.cos(t)[:,None]*q; P[:,:,1]=c_[1]+np.sin(t)[:,None]*q; P[:,:,2]=c_[2]+z; s.patch(mat,P,P[:,:,:2].copy(),flip=flip,**k); last=i+1
                if last<len(prof)-1: s.lathe(mat,c,prof[last:],n,a0,a1,flip,squash,**k)
                return
        c=np.asarray(c,float); t=lin(a0,a1,n+1); P=np.zeros((n+1,len(prof),3)); uv=np.zeros((n+1,len(prof),2)); rm=max(r for r,z in prof); d=0
        for j,(r,z) in enumerate(prof):
            if j: d+=math.hypot(r-prof[j-1][0],z-prof[j-1][1])
            P[:,j,0]=c[0]+np.cos(t)*r*squash[0];P[:,j,1]=c[1]+np.sin(t)*r*squash[1];P[:,j,2]=c[2]+z; uv[:,j,0]=t*rm; uv[:,j,1]=d
        s.patch(mat,P,uv,flip=flip,**k)
    def tubep(s,mat,path,r,n=8,**k):
        P=np.asarray(path,float); m=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); u=np.cross(T[0],[0,0,1.]); u=u if np.linalg.norm(u)>.1 else np.cross(T[0],[0,1.,0]); u/=np.linalg.norm(u); O=np.zeros((n+1,m,3)); uv=np.zeros((n+1,m,2)); L=0
        for i in range(m):
            u=u-T[i]*(u@T[i]); u/=np.linalg.norm(u); v=np.cross(T[i],u); rr=r(i/(m-1)) if callable(r) else r; t=lin(0,TAU,n+1); O[:,i]=P[i]+rr*(np.cos(t)[:,None]*u+np.sin(t)[:,None]*v); L+=np.linalg.norm(P[i]-P[i-1]) if i else 0; uv[:,i,0]=t*max(.3,rr); uv[:,i,1]=L
        s.patch(mat,O,uv,**k)
    def sima(s,mat,path,r,n=8,k=5,**kw): # Catmull–Rom görbén futó cső
        P=np.asarray(path,float); Q=[]
        for i in range(len(P)-1):
            a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
            for t in lin(0,1,k+1)[:-1]: Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
        Q.append(P[-1]); s.tubep(mat,Q,r,n,**kw)
    # ---- fal nyílásokkal
    def wall(s,mat,p0,p1,z0,z1,th=.6,op=(),top=None,topmat=None,ends=True,jit=0,inner=None,frame=None,cap=True,found=0,col=True,mats=None):
        """op: dict(x közép, w, h, z=küszöb (z0-hoz), k='p'|'r'|'f' csúcs/kör/egyenes). top(x)->magasság z0 felett"""
        p0=np.asarray(p0,float);p1=np.asarray(p1,float); d=p1-p0; L=np.linalg.norm(d); d/=L; nn=A(d[1],-d[0]); H=z1-z0; inner=inner or mat
        xs=set(np.round(lin(0,L,max(2,int(math.ceil(L/s.step))+1)),4)); O=[]
        for o in op:
            o=dict(z=0,k='p')|o; a,b=o['x']-o['w']/2,o['x']+o['w']/2; xs={x for x in xs if not(a-.12<x<b+.12)}|{0.,round(L,4)}; m=o.get('n',5 if o['k']!='f' else 1); 
            for t in lin(0,1,2*m+1): xs.add(round(a+(b-a)*t,4))
            r=o['w']/2; o['a']=a;o['b']=b; hs=o['h']-({'p':r*1.35,'r':r,'f':0,'o':r}[o['k']]); o['fz']=(lambda x,o=o,r=r:o['z']+(r-r*math.sqrt(max(0,1-min(1,abs(x-o['x'])/r)**2)) if o['k']=='o' else 0)); 
            def af(x,o=o,r=r,hs=hs):
                u=min(1,abs(x-o['x'])/r); 
                if o['k']=='f': return o['z']+o['h']
                if o['k'] in 'ro': return o['z']+hs+r*math.sqrt(max(0,1-u*u))
                R=(r*1.35)**2/(2*r)+r/2; return o['z']+hs+math.sqrt(max(0,R*R-(R-r+u*r)**2))
            o['f']=af; O.append(o)
        xs|={round(float(x),4) for x in getattr(top,'xs',()) if 0<x<L and not any(o['x']-o['w']/2-.02<x<o['x']+o['w']/2+.02 for o in op)}; xs=sorted(xs); T=lambda x:(top(x) if top else H)
        lt=(th/2)
        def P3(x,off,z): return A(p0[0]+d[0]*x+nn[0]*off,p0[1]+d[1]*x+nn[1]*off,z0+z)
        for xa,xb in zip(xs,xs[1:]):
            if xb-xa<5e-5: continue
            xm=(xa+xb)/2; iv=[[(-found,-found),(T(xa),T(xb))]]
            for o in O:
                if o['a']<xm<o['b']:
                    nv=[]
                    for lo,hi in iv:
                        s0=(o['fz'](xa),o['fz'](xb)); s1=(o['f'](xa),o['f'](xb))
                        if s0[0]>lo[0]+1e-3: nv.append([lo,(min(hi[0],s0[0]),min(hi[1],s0[1]))])
                        if s1[0]<hi[0]-1e-3 or s1[1]<hi[1]-1e-3: nv.append([(max(lo[0],s1[0]),max(lo[1],s1[1])),hi])
                    iv=nv
            for lo,hi in iv:
                if hi[0]-lo[0]<1e-3 and hi[1]-lo[1]<1e-3: continue
                hm=max(hi[0]-lo[0],hi[1]-lo[1]); nr=max(2,int(math.ceil(hm/s.step))+1)
                for sg,mt in((1,mat),(-1,inner)):
                    P=np.zeros((2,nr,3)); uv=np.zeros((2,nr,2))
                    for k,x in enumerate((xa,xb)):
                        zz=lin(lo[k],hi[k],nr); 
                        for q in range(nr): P[k,q]=P3(x,sg*lt,zz[q]); uv[k,q]=(x*(1 if sg>0 else -1),zz[q])
                    s.patch(mt,P,uv,flip=sg<0,jit=jit,col=col,lapos=True)
            if cap: # falkorona
                t0,t1=T(xa),T(xb); s.quad(topmat or mat,P3(xa,lt,t0),P3(xb,lt,t1),P3(xb,-lt,t1),P3(xa,-lt,t0),jit=jit,col=col)
        for i in range(1,len(xs)-1): # lépcsős tető függőleges lapjai kihagyva (folytonos profil)
            pass
        for o in O:
            m=frame or inner; seg=[x for x in xs if o['a']-1e-4<=x<=o['b']+1e-4]
            for x,sg in((o['a'],1),(o['b'],-1)):
                zt=o['f'](x); 
                if zt-o['z']>1e-3 and o['k']!='o': s.quad(m,P3(x,lt,o['z']),P3(x,-lt,o['z']),P3(x,-lt,zt),P3(x,lt,zt),flip=sg<0,col=col)
            for xa,xb in zip(seg,seg[1:]): s.quad(m,P3(xa,lt,o['f'](xa)),P3(xa,-lt,o['f'](xa)),P3(xb,-lt,o['f'](xb)),P3(xb,lt,o['f'](xb)),col=False)
            if o['k']=='o':
                for xa,xb in zip(seg,seg[1:]): s.quad(m,P3(xa,-lt,o['fz'](xa)),P3(xa,lt,o['fz'](xa)),P3(xb,lt,o['fz'](xb)),P3(xb,-lt,o['fz'](xb)),col=False)
            elif o['z']>0: s.quad(m,P3(o['a'],-lt,o['z']),P3(o['a'],lt,o['z']),P3(o['b'],lt,o['z']),P3(o['b'],-lt,o['z']),col=col)
            if o.get('trim'): # kőkeret
                tm,tw,td=o['trim']; pts=([(o['a'],o['z'])] if o['k']!='o' else [])+[(x,o['f'](x)) for x in seg]+([(o['b'],o['z'])] if o['k']!='o' else [(x,o['fz'](x)) for x in seg[-2::-1]]); pts=np.array(pts); g=np.gradient(pts,axis=0); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9); g[0]=g[-1]=0;g[0,1]=1;g[-1,1]=-1 if o['k']!='o' else 1; ou=np.c_[-g[:,1],g[:,0]]
                for sg in o.get('sides',(1,-1)):
                    prof=[(0,0),(0,td),(tw*.6,td),(tw,td*.35),(tw,0)]; P=np.zeros((len(prof),len(pts),3)); uv=np.zeros((len(prof),len(pts),2)); ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
                    for a_,(u,v) in enumerate(prof):
                        for b_ in range(len(pts)): x,z=pts[b_]+ou[b_]*u; P[a_,b_]=P3(x,sg*(lt+v),z); uv[a_,b_]=(ln[b_],u+v)
                    s.patch(tm,P,uv,flip=sg>0,col=False)
        if ends:
            for x,sg in((0,-1),(L,1)): s.quad(mat,P3(x,-lt,-found),P3(x,lt,-found),P3(x,lt,T(x)),P3(x,-lt,T(x)),flip=sg>0,jit=jit,col=col)
    def crenel(s,mat,p0,p1,z,th=.45,h=1.0,w=1.1,gap=.8,base=.55,skip=None,off=0):
        p0=np.asarray(p0,float);p1=np.asarray(p1,float); L=np.linalg.norm(p1-p0); d=(p1-p0)/L; rz=math.atan2(d[1],d[0]); m=(p0+p1)/2; s.box(mat,(m[0],m[1],z+base/2),(L,th,base),rz); n=max(1,int(L/(w+gap))); g=L/n
        for i in range(n):
            if skip and skip(i): continue
            q=p0+d*(g*(i+.5)); s.box(mat,(q[0],q[1],z+base+h/2),(w,th,h),rz,faces='xXyYZ')
    def column(s,mat,p,h,r=.4,n=12,base=True,cap=True,mat2=None,col=True):
        x,y,z=p; m=mat2 or mat
        s.lathe(mat,(x,y,z),[(r,.35*base),(r*.985,h*.5),(r*.95,h-(.6 if cap else 0))],n,col=col)
        if base: s.box(m,(x,y,z+.09),(r*3,r*3,.18),faces='xXyYZ',col=False); s.lathe(m,(x,y,z+.18),[(r*1.42,0),(r*1.45,.07),(r*1.2,.12),(r*1.25,.17),(r,.2)],n,col=False)
        if cap: s.lathe(m,(x,y,z+h-.62),[(r*.95,0),(r*1.12,.05),(r*1.0,.10),(r*1.15,.3),(r*1.55,.46)],n,col=False); s.box(m,(x,y,z+h-.08),(r*3.2,r*3.2,.16),col=False)
    def vault(s,mat,x0,x1,y0,y1,z,h,rib=None,n=6,pt=1.25):
        """keresztboltozat a téglalap fölé (z: vállmagasság, h: zárókő magassága felette)"""
        def ar(u): u=np.abs(u*2-1); R=(pt*pt+1)/2; return np.sqrt(np.maximum(0,R*R-(R-1+u)**2))/pt
        U=lin(0,1,2*n+1); a,b=np.meshgrid(U,U,indexing='ij'); H=np.maximum(ar(a),ar(b)); P=np.stack([x0+(x1-x0)*a,y0+(y1-y0)*b,z+h*H],2); s.patch(mat,P,np.stack([P[:,:,0]+H*h*.5,P[:,:,1]+H*h*.5],2),flip=True)
        if rib:
            for sg in(0,1): t=U; pth=np.c_[x0+(x1-x0)*t,(y0+(y1-y0)*(t if sg==0 else 1-t)),z+h*ar(t)-.04]; s.tubep(rib,pth,.13,6,col=False)
            s.lathe(rib,((x0+x1)/2,(y0+y1)/2,z+h-.28),[(.02,0),(.22,.04),(.30,.14),(.26,.26)],8,col=False)
    def archrib(s,mat,p0,p1,z,h,r=.2,pt=1.25,n=12,sq=True):
        p0=np.asarray(p0,float);p1=np.asarray(p1,float); t=lin(0,1,n+1); u=np.abs(t*2-1); R=(pt*pt+1)/2; H=np.sqrt(np.maximum(0,R*R-(R-1+u)**2))/pt; pth=np.c_[p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t,z+h*H]; s.tubep(mat,pth,r,4 if sq else 7,col=False)
    def stairs(s,mat,p0,p1,w,side=None,rise=.19,rail=None,under=None):
        """p0 alsó, p1 felső él közepe"""
        p0=np.asarray(p0,float);p1=np.asarray(p1,float); d=p1[:2]-p0[:2]; L=np.linalg.norm(d); d/=L; H=p1[2]-p0[2]; n=max(1,int(round(H/rise))); r=H/n; t=L/n; u=A(d[1],-d[0])*w/2
        def P(x,sg,z): q=p0[:2]+d*x+u*sg; return A(q[0],q[1],z)
        for i in range(n):
            z=p0[2]+r*i; s.quad(mat,P(t*i,-1,z),P(t*i,1,z),P(t*i,1,z+r),P(t*i,-1,z+r),col=False,step=1.6); s.quad(mat,P(t*i,-1,z+r),P(t*i,1,z+r),P(t*(i+1),1,z+r),P(t*(i+1),-1,z+r),col=False,step=1.6)
        s.quad(mat,P(-.15,-1,p0[2]),P(-.15,1,p0[2]),P(L,1,p1[2]),P(L,-1,p1[2]),ren=False,step=3)
        b=under if under is not None else p0[2]-1.0
        for sg in(-1,1): s.quad(side or mat,P(0,sg,b),P(L,sg,b),P(L,sg,p1[2]),P(0,sg,p0[2]+r),flip=sg<0)
        s.quad(side or mat,P(L,-1,b),P(L,1,b),P(L,1,p1[2]),P(L,-1,p1[2]),flip=True)
        if rail:
            for sg in(-1,1): s.beam(rail,P(0,sg*1.0,p0[2]+.9),P(L,sg*1.0,p1[2]+.9),.22,.18); [s.box(rail,(*P(L*q,sg*1.0,0)[:2],p0[2]+H*q+.45),(.22,.22,.95)) for q in lin(.02,.98,max(2,int(L/2.5)+1))]
    def floor(s,mat,x0,x1,y0,y1,z,th=.3,under=None,hole=None,step=None):
        if hole:
            a,b,c,d=hole
            for X0,X1,Y0,Y1 in((x0,a,y0,y1),(b,x1,y0,y1),(a,b,y0,c),(a,b,d,y1)):
                if X1-X0>.02 and Y1-Y0>.02: s.floor(mat,X0,X1,Y0,Y1,z,th,under)
            return
        s.quad(mat,(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z),step,uv0=(x0,y0)); 
        if th: s.quad(under or mat,(x0,y1,z-th),(x1,y1,z-th),(x1,y0,z-th),(x0,y0,z-th),step); [s.quad(under or mat,a,b,b+A(0,0,th),a+A(0,0,th)) for a,b in((A(x0,y0,z-th),A(x1,y0,z-th)),(A(x1,y0,z-th),A(x1,y1,z-th)),(A(x1,y1,z-th),A(x0,y1,z-th)),(A(x0,y1,z-th),A(x0,y0,z-th)))]
    def gable(s,mat,x0,x1,y0,y1,z,h,over=.5,under='fa',th=.16,sag=.12,hole=None,ridge='x',col=True):
        """nyeregtető, gerinc x (vagy y) mentén"""
        if ridge=='y':
            with s.at(0,0,0,math.pi/2): s.gable(mat,y0,y1,-x1,-x0,z,h,over,under,th,sag,hole,'x',col); return
        cy=(y0+y1)/2; W=(y1-y0)/2; nx=max(3,int((x1-x0+2*over)/s.step)+1); k=h/W
        for sg in(-1,1):
            ny=max(3,int(math.hypot(W+over,h)/s.step)+1); X=lin(x0-over,x1+over,nx); V=lin(0,1,ny); a,b=np.meshgrid(X,V,indexing='ij'); y=cy+sg*(W+over)*(1-b); z_=z+h-(W+over)*(1-b)*k; sg_=np.sin((a-x0)/(x1-x0)*math.pi)*sag*np.sin(b*math.pi*.5+.6); P=np.stack([a,y,z_-sg_+th],2); uv=np.stack([a,b*math.hypot(W+over,h)],2)
            s.patch(mat,P,uv,flip=sg>0,jit=.03,col=col); s.patch(under,P-[0,0,th],uv,flip=sg<0,col=False)
            e=P[:,0]; s.patch(under,np.stack([e-[0,0,th],e],1),flip=sg>0,col=False)
            for i in(0,-1): e=P[i]; s.patch(under,np.stack([e-[0,0,th],e],1),flip=(sg<0)==(i==0),col=False)
        s.beam(mat,(x0-over,cy,z+h+th*.9),(x1+over,cy,z+h+th*.9),.3,.2,col=False)
    def cone(s,mat,c,r,h,n=12,over=.4,under='fa'):
        s.lathe(mat,c,[((r+over)*(1-t)**.92+.03,-over*.8+(h+over*.8)*t) for t in lin(0,1,7)],n,jit=.02); s.lathe(under,c,[(r+over,-over*.8),(.05,h*.1)],n,flip=True,col=False); s.lathe('vas',(c[0],c[1],c[2]+h-.1),[(.09,0),(.05,.4),(.16,.5),(.05,.62),(.01,1.5)],6,col=False)
    def tower(s,mat,c,r,h,th=.7,n=16,op=(),floors=(),top='crenel',inner=None,roofmat='pala',rh=None,found=3,floor='fa',hole=None):
        x,y,z=c; ang=[TAU*i/n for i in range(n+1)]; P=[A(x+r*math.cos(a),y+r*math.sin(a)) for a in ang]
        for i in range(n):
            L=np.linalg.norm(P[i+1]-P[i]); o=[dict(q,x=L/2,w=min(q['w'],L-.15)) for q in op if q['i']%n==i]; s.wall(mat,P[i],P[i+1],z,z+h,th,o,ends=False,cap=False,found=found,inner=inner)
        ro,ri=r*1.0+th/2,r-th/2
        if top=='crenel':
            s.lathe(mat,(x,y,z+h),[(ro,-1.0),(ro+.12,-.75),(ro+.12,-.55),(ro+.42,-.12),(ro+.42,1.0)],n); s.lathe(mat,(x,y,z+h),[(ri-.0,-.0),(ro-.02,0)],n,flip=True); s.lathe(mat,(x,y,z+h),[(ro-.02,0),(ro-.02,1.0)],n,flip=True); s.lathe(mat,(x,y,z+h),[(ro+.42,1.0),(ro-.02,1.0)],n)
            for i in range(0,n): a=TAU*(i+.5)/n; q=ro+.2; s.box(mat,(x+q*math.cos(a),y+q*math.sin(a),z+h+1.4),(.44,TAU*q/n*.55,.85),a)
        elif top=='cone': s.lathe(mat,(x,y,z+h),[(ro,-.5),(ro+.25,-.1),(ro+.25,.1),(ri,.1)],n); s.cone(roofmat,(x,y,z+h+.1),ro+.1,rh or r*2.4,n)
        for f in floors: s.lathe(floor,(x,y,f),[(.0 if hole is None else hole,0),(ri+.05,0)],n,flip=True); s.lathe(floor,(x,y,f-.25),[(.0 if hole is None else hole,0),(ri+.05,0)],n); hole and s.lathe(floor,(x,y,f),[(hole,-.25),(hole,0)],n,flip=True)
    def spiral(s,mat,c,ri,ro,z0,z1,a0=0,turn=None,cw=1,pole=True,rise=.2,under=True):
        x,y=c; H=z1-z0; n=max(3,int(round(H/rise))); r=H/n; turn=turn or H/3.4*TAU; da=turn/n*cw; m=max(2,int((ro-ri)/1.1)+1)
        def P(R,a,z): return A(x+R*math.cos(a),y+R*math.sin(a),z)
        for i in range(n):
            a,b=a0+da*i,a0+da*(i+1); z=z0+r*(i+1); s.quad(mat,P(ri,a,z),P(ro,a,z),P(ro,b,z),P(ri,b,z),flip=cw<0,col=False); s.quad(mat,P(ri,a,z-r),P(ro,a,z-r),P(ro,a,z),P(ri,a,z),flip=cw<0,col=False)
            s.quad(mat,P(ri,a,z-r),P(ro,a,z-r),P(ro,b,z),P(ri,b,z),ren=False,flip=cw<0,step=9)
            if under: s.quad(mat,P(ri,b,z-r-.18),P(ro,b,z-r-.18),P(ro,a,z-2*r-.18),P(ri,a,z-2*r-.18),flip=cw<0,col=False)
        if pole and ri>.05: s.lathe(mat,(x,y,z0),[(ri,-.2),(ri,H+1.1)],8)
        return a0+turn*cw
    # ---- tárgyak, fények, bejegyzések
    def prop(s,n,p,rz=0,sc=1,rx=0,ry=0,col=None): s.props.append((n,s.w(p),rz+s.yaw(),sc,rx,ry,None)); col and s.lathe('ko',(p[0],p[1],p[2]),[(col[0]*sc,-.1),(col[0]*sc,col[1]*sc),(.01,col[1]*sc+.02)],6,ren=False)
    def light(s,p,c=(1,.55,.22),i=9.,r=13.,kind='faklya',fl=True): s.lights.append(dict(p=s.w(p),c=c,i=i,r=r,k=kind,fl=fl))
    def ent(_w,t,p,rz=0,**k): _w.ents.append(dict(t=t,p=[round(float(x),3) for x in _w.w(p)],a=round(rz+_w.yaw(),4),**k))
    def torch(s,p,rz=0,i=8.): # fali fáklya: p a falsíkon, rz a fal kifelé mutató iránya
        x,y,z=p; dx,dy=math.cos(rz),math.sin(rz); s.beam('vas',(x,y,z),(x+dx*.32,y+dy*.32,z+.10),.05,col=False); s.lathe('vas',(x+dx*.34,y+dy*.34,z),[(.03,-.12),(.05,.1),(.10,.26),(.09,.30)],7,col=False); s.light((x+dx*.36,y+dy*.36,z+.45),i=i)
    def brazier(s,p,i=12.,sc=1.):
        x,y,z=p; [s.beam('vas',(x+math.cos(a)*.42*sc,y+math.sin(a)*.42*sc,z),(x+math.cos(a+.6)*.2*sc,y+math.sin(a+.6)*.2*sc,z+.95*sc),.05*sc,col=False) for a in(0,2.09,4.19)]; s.lathe('vas',(x,y,z+.8*sc),[(.10*sc,0),(.34*sc,.12*sc),(.40*sc,.30*sc),(.36*sc,.30*sc),(.05,.16*sc)],10); s.lathe('parazs',(x,y,z+1.0*sc),[(.36*sc,.02),(.02,.10)],8,flip=True,col=False); s.light((x,y,z+1.55*sc),i=i,r=16,kind='kosar')
