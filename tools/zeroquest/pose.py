import numpy as np,pickle
D=pickle.load(open('/home/claude/art/base.pkl','rb')); N=D['names'];P=D['parent'];R0={n:D['rest'][n] for n in N}
I0=np.array([np.linalg.inv(R0[n]) for n in N]); IX={n:i for i,n in enumerate(N)}
def q2m(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def world(q,p,off=None):
    G=np.zeros((len(N),4,4))
    for i,n in enumerate(N):
        L=np.eye(4); L[:3,:3]=q2m(q[i])
        if P[n] is None: L[:3,3]=R0[n][:3,3]; G[i]=L; continue
        t=(np.linalg.inv(R0[P[n]])@R0[n])[:3,3] if off is None else off[n]
        L[:3,3]=t
        G[i]=G[IX[P[n]]]@L
        if n=='pelvis': G[i][:3,3]+=p
    return G
def skin(v,w,G):
    M=G@I0; vh=np.c_[v,np.ones(len(v))]; return np.einsum('vb,bij,vj->vi',w,M[:,:3],vh)
