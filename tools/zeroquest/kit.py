# Páncél- és ruhakészítő: testre illesztett hálók numpy-ban
import numpy as np,pickle,sys,math
sys.path.insert(0,'/home/claude/art')
from pose import D,N,P,R0,IX,skin,world
from mathutils.bvhtree import BVHTree
from mathutils import Vector,noise as mn
H=D['head'];EN=D['end']
def nz(x,y=0,z=0): return mn.noise(Vector((x,y,z)))
def fbm(x,y=0,z=0,o=3):
    s=0;a=1
    for i in range(o): s+=a*nz(x,y,z); x*=2.1;y*=2.1;z*=2.1;a*=.5
    return s
class Body:
    def __init__(s,kind): 
        b=D[kind]; s.v=b['v'];s.f=b['f'];s.w=b['w']; s.bvh=BVHTree.FromPolygons([tuple(x) for x in s.v],s.f); s.uv=b['uv']
        from scipy.spatial import cKDTree; s.kd=cKDTree(s.v)
    def near(s,v,k=6,only=None,power=2):
        d,i=s.kd.query(v,k=k); a=1/np.maximum(d,1e-4)**power; a/=a.sum(1,keepdims=True); w=np.einsum('vk,vkb->vb',a,s.w[i])
        if only is not None:
            m=np.zeros(len(N)); 
            for n in only: m[IX[n]]=1
            w=w*m+1e-6*m; w/=w.sum(1,keepdims=True)
        return w
def one(n,k): w=np.zeros((k,len(N))); w[:,IX[n]]=1; return w
def mix(d,k): 
    w=np.zeros((k,len(N))); t=sum(d.values())
    for n,x in d.items(): w[:,IX[n]]=x/t
    return w
class Out:
    def __init__(s): s.p=[]; s.slot='c'
    def add(s,v,f,w,mat,smooth=40,uvk=1.0): s.p.append(dict(v=np.asarray(v,float),f=[tuple(int(i) for i in x) for x in f],w=np.asarray(w,float),mat=mat,sm=smooth,uvk=uvk,slot=s.slot)); return s.p[-1]
    def mirror(s,start):
        for p in list(s.p[start:]):
            v=p['v']*[-1,1,1]; w=p['w'].copy()
            for n in N:
                if n.endswith('L') and n[:-1]+'R' in IX: a,b=IX[n],IX[n[:-1]+'R']; w[:,[a,b]]=w[:,[b,a]]
            s.slot,old=p['slot'],s.slot; s.add(v,[x[::-1] for x in p['f']],w,p['mat'],p['sm']); s.slot=old
def grid(nu,nv,close=False):
    F=[]; m=nv if close else nv-1
    for i in range(nu-1):
        for j in range(m): a=i*nv+j;b=i*nv+(j+1)%nv; F.append((a,b,b+nv,a+nv))
    return F
AX={ # tengely: kezdő, vég, felfelé (θ=0 iránya: elöl −y), oldalirány
 'torso':((0,.01,0),(0,.01,1),(0,-1,0)),'head':((0,-.01,0),(0,-.01,1),(0,-1,0))}
def frame(name):
    if name in AX: o,e,u=map(np.array,AX[name]); return o.astype(float),np.array([0,0,1.]),np.array([0,-1.,0]),np.array([1.,0,0]),1.0
    a,b=H[name],EN[name]; L=np.linalg.norm(b-a); d=(b-a)/L
    u=np.array([0,-1.,0]) if name.startswith(('thigh','calf')) else np.array([0,0,1.]); u=u-d*(u@d); u/=np.linalg.norm(u); s=np.cross(u,d) if True else 0
    return a,d,u,s,L
def fit(B,name,ts,nth,off,th0=0,th1=2*math.pi,rmax=.3,sm=2,rmin=.02,rad=None):
    """hengerháló a test köré; ts: helyek a tengelyen (végtagnál 0..1, törzsnél méter), off(t,θ)->eltolás; θ=0 elöl/felül"""
    o,d,u,s,L=frame(name); close=abs(th1-th0-2*math.pi)<1e-6; TH=np.linspace(th0,th1,nth,endpoint=not close); R=np.zeros((len(ts),nth)); C=[]
    for i,t in enumerate(ts):
        c=o+d*t*L; 
        if name=='torso': c=c+np.array([0,.02 if t<1.1 else .02+.02*min(1,(t-1.1)/.3),0])
        C.append(c)
        for j,th in enumerate(TH):
            q=u*math.cos(th)+s*math.sin(th); h=B.bvh.ray_cast(Vector(c+q*rmax),Vector(-q),rmax) if rad is None else None
            R[i,j]=max(rmin,np.linalg.norm(np.array(h[0])-c)) if h and h[0] is not None else (rad(t,th) if rad else rmin)
    for _ in range(sm):
        R2=R.copy(); a=np.roll(R,1,1);b=np.roll(R,-1,1)
        if not close: a[:,0]=R[:,0]; b[:,-1]=R[:,-1]
        R2=(R*2+a+b)/4; up=np.vstack([R2[:1],R2[:-1]]);dn=np.vstack([R2[1:],R2[-1:]]); R=(R2*2+up+dn)/4
    V=[]
    for i,t in enumerate(ts):
        for j,th in enumerate(TH):
            q=u*math.cos(th)+s*math.sin(th); r=R[i,j]+off(t,th); V.append(C[i]+q*r)
    return np.array(V),grid(len(ts),nth,close),(len(ts),nth,close)
def normals(v,f):
    n=np.zeros_like(v)
    for q in f:
        a,b,c=v[q[0]],v[q[1]],v[q[2]]; m=np.cross(b-a,c-a)
        for i in q: n[i]+=m
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def thick(v,f,t,rim=True):
    """lemezvastagság: befelé eltolt hátlap + perem"""
    n=normals(v,f); k=len(v); v2=np.vstack([v,v-n*t]); f2=list(f)
    E={}
    for q in f:
        for a,b in zip(q,q[1:]+q[:1]): E[(a,b)]=E.get((a,b),0)+1
    for (a,b) in list(E):
        if (b,a) not in E: f2.append((b,a,a+k,b+k))
    if rim=='full': f2+= [tuple(i+k for i in q[::-1]) for q in f]
    return v2,f2
def tube(path,r,n=6,close=False,prof=None):
    P0=np.array(path,float); m=len(P0); V=[];
    T=np.roll(P0,-1,0)-np.roll(P0,1,0) if close else np.gradient(P0,axis=0); T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-9)
    u=np.cross(T[0],[0,0,1.]); u=u if np.linalg.norm(u)>.1 else np.cross(T[0],[0,1.,0]); u/=np.linalg.norm(u)
    for i in range(m):
        u=u-T[i]*(u@T[i]); u/=np.linalg.norm(u); s=np.cross(T[i],u); rr=r(i/(m-1)) if callable(r) else r
        for j in range(n): a=2*math.pi*j/n; V.append(P0[i]+(u*math.cos(a)+s*math.sin(a))*rr)
    F=[]; 
    for i in range(m if close else m-1):
        for j in range(n): a=i*n+j;b=i*n+(j+1)%n; i2=(i+1)%m; F.append((a,b,i2*n+(j+1)%n,i2*n+j))
    if not close: F+= [tuple(range(n))[::-1],tuple((m-1)*n+j for j in range(n))]
    return np.array(V),F
def edge(info,row): nu,nv,c=info; return [row%nu*nv+j for j in range(nv)]
def box(c,s,R=None):
    s=np.array(s)/2; v=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)])*s; v=v@(R.T if R is not None else np.eye(3))+np.array(c)
    return v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def sphere(c,r,n=8,m=6,sc=(1,1,1)):
    V=[];
    for i in range(m+1):
        a=math.pi*i/m
        for j in range(n): b=2*math.pi*j/n; V.append(np.array([math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a)])*r*np.array(sc)+np.array(c))
    return np.array(V),[(a,a+n,b+n,b) for i in range(m) for a,b in[(i*n+j,i*n+(j+1)%n) for j in range(n)]]
def cone(p0,p1,r0,r1,n=8):
    return tube([p0,p1],lambda t:r0+(r1-r0)*t,n)
def smoothw(v,f,w,it=3):
    from collections import defaultdict; A=defaultdict(set)
    for q in f:
        for a,b in zip(q,q[1:]+q[:1]): A[a].add(b);A[b].add(a)
    for _ in range(it): w=np.array([ (w[i]+w[list(A[i])].mean(0))/2 if A[i] else w[i] for i in range(len(v))])
    return w
