# Fénysütés: égbolt + nap-visszaverődés + fáklyák, csúcsonként, embree-vel
import numpy as np,math,time
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
NAP=np.array([-.80,-.52,.36]); NAP=NAP/np.linalg.norm(NAP); SUNC=np.array([1,.72,.45])*3.0/math.pi
ALB={'templom':.42,'so':.5,'marvany':.45,'vakolat':.33,'csont':.35,'terep':.16,'kereg':.13,'fa':.13,'gerenda':.1,'pala':.1,'zsindely':.1,'vas':.1,'parazs':.9,'arany':.4}
SKY=np.load('/home/claude/art/sky_lin.npy'); SKY=np.minimum(SKY,6.0)
def sky(d):
    h,w=SKY.shape[:2]; az=np.arctan2(-d[:,1],d[:,0]); s=math.atan2(-NAP[1],NAP[0]); u=(.6064+(az-s)/(2*math.pi))%1; v=np.arccos(np.clip(d[:,2],-1,1))/math.pi/.5625; c=SKY[np.clip((v*h).astype(int),0,h-1),np.clip((u*w).astype(int),0,w-1)]*.62; b=np.clip(d[:,2]*4+.5,0,1)[:,None]; return c*b+np.array([.20,.19,.21])*(1-b)
class Sut:
    def __init__(s,V,F,mat_alb,N): # V csúcsok, F háromszögek, alb háromszögenként
        s.V=V.astype(np.float32); s.F=F; s.N=N.astype(np.float32); s.alb=mat_alb.astype(np.float32); s.sc=rs.EmbreeScene(); s.mesh=TriangleMesh(s.sc,s.V[F].astype(np.float32)); 
        a=s.V[F]; n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); s.fn=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    def occ(s,o,d,t): return s.sc.run(o.astype(np.float32),d.astype(np.float32),t.astype(np.float32),query='OCCLUDED')
    def hit(s,o,d,t=400.): r=s.sc.run(o.astype(np.float32),d.astype(np.float32),np.full(len(o),t,np.float32),output=1); return r['primID'],r['tfar'],r['u'],r['v']
    def run(s,P,N,lights,rays=48,bounce=2,verb=True):
        """P,N: mintapontok (a hálók csúcsai sorban ugyanazok, mint V) → rgb, nap"""
        n=len(P); O=(P+N*.045).astype(np.float32); t0=time.time(); rng=np.random.default_rng(1)
        ndl=np.maximum(0,N@NAP); vis=np.zeros(n,np.float32); m=ndl>.0
        for k in range(4): # kissé lágy nap
            j=NAP+rng.normal(0,.012,(m.sum(),3)); j/=np.linalg.norm(j,axis=1,keepdims=True); r=s.occ(O[m],j,np.full(m.sum(),500.)); vis[m]+=(r!=0) if r.dtype!=bool else ~r
        vis/=4; 
        # hátrafelé néző csúcsoknál is kell a nap-láthatóság a normál-térképhez → marad 0
        T=np.zeros((n,3),np.float32)
        from scipy.spatial import cKDTree; kd=cKDTree(P)
        for l in lights:
            i=np.array(kd.query_ball_point(l['p'],l['r'])); 
            if len(i)==0: continue
            d=l['p']-O[i]; r=np.linalg.norm(d,axis=1); d/=r[:,None]; c=(N[i]*d).sum(1); k=c>0; i=i[k]; 
            if len(i)==0: continue
            d=d[k];r=r[k];c=c[k]; o=s.occ(O[i],d,r-.35); v=(o!=0) if o.dtype!=bool else ~o; f=l['i']*c/(r*r+.6)*np.maximum(0,1-(r/l['r'])**2)**2; T[i]+=(f*v)[:,None]*np.array(l['c'])*.55
        if verb: print('nap+fáklya',round(time.time()-t0),'s',flush=True)
        L=T.copy(); direct=T+vis[:,None]*ndl[:,None]*SUNC; Lf=lambda E:s.alb[:,None]*E[s.F].mean(1)
        env=np.zeros((n,3),np.float32)
        for b in range(bounce):
            Rf=Lf(direct+env); acc=np.zeros((n,3),np.float32); R=rays if b==bounce-1 else rays//3
            # rétegzett koszinuszos irányok, csúcsonként elforgatva
            ax=np.where(np.abs(N[:,2:3])<.9,[[0,0,1.]],[[1.,0,0]]); t1=np.cross(ax,N); t1/=np.maximum(np.linalg.norm(t1,axis=1,keepdims=True),1e-9); t2=np.cross(N,t1); ro=rng.random(n)
            for k in range(R):
                u=(k+.5)/R; ph=2*math.pi*(k*.618034+ro); sr=math.sqrt(u); d=(t1*(np.cos(ph)*sr)[:,None]+t2*(np.sin(ph)*sr)[:,None]+N*math.sqrt(1-u)).astype(np.float32); pid,t,_,_=s.hit(O,d); h=pid>=0; c=np.zeros((n,3),np.float32); c[~h]=sky(d[~h]); 
                q=pid[h]; back=(s.fn[q]*d[h]).sum(1)>0; cc=Rf[q]; cc[back]*=.5; c[h]=cc; acc+=np.minimum(c,4)
            env=acc/R; 
            if verb: print('visszaverődés',b,round(time.time()-t0),'s',flush=True)
        return T+env,vis
