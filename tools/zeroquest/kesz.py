# világ összerakása: domborzat + épületek + sütés + kivitel
import numpy as np,sys,time,json,math,pickle,os; sys.path.insert(0,'/home/claude/art')
import terep; from vk import *; import sut
from expclip import pack
from skimage.measure import marching_cubes
import fast_simplification
CEL=48.; YUP=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
def terepmesh(region=None,red=.62,cache=True):
    x0,x1,y0,y1=region or (terep.B['x0'],terep.B['x1'],terep.B['y0'],terep.B['y1']); key=f"/tmp/terep_{x0}_{x1}_{y0}_{y1}.pkl"; m=terep.build()
    if cache and os.path.exists(key) and os.path.getmtime(key)>os.path.getmtime('/home/claude/art/terep.py'): return (m,)+pickle.load(open(key,'rb'))
    z0,z1=terep.B['z0'],terep.B['z1']; f,C=terep.sdf(m,x0,x1,y0,y1,z0,z1); vol=np.maximum(f,-C); pad=vol.copy(); 
    v,F,_,_=marching_cubes(pad,0); gx,gy,gz=np.gradient(vol); from scipy.ndimage import map_coordinates
    n0=len(F); v2,F2=fast_simplification.simplify(v.astype(np.float32),F.astype(np.int32),target_reduction=red,agg=4)
    n=np.stack([map_coordinates(g,v2.T,order=1,mode='nearest') for g in(gx,gy,gz)],1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    a=v2[F2]; fn=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); 
    if (fn*n[F2].mean(1)).sum()<0: F2=F2[:,::-1]
    cs=map_coordinates(C,v2.T,order=1,mode='nearest'); V=v2+[x0,y0,z0]; r=(V.astype(np.float32),F2.astype(np.int32),n.astype(np.float32),cs.astype(np.float32)); pickle.dump(r,open(key,'wb')); print('domborzat',n0,'→',len(F2),flush=True); return (m,)+r
def oct(n):
    n=n/np.maximum(np.abs(n).sum(1,keepdims=True),1e-9); x=n[:,:2].copy(); m=n[:,2]<0; x[m]=((1-np.abs(n[m][:,[1,0]]))*np.where(n[m][:,:2]>=0,1,-1)); return np.clip(np.round(x*127),-127,127).astype(np.int8)
NC=.8
def nav(w,S,rgb,sun,arr,tv,tf,cv,cf,b0,QS):
    # járható padlócellák (rétegenként), fényükkel; elérhetőség a kezdőponttól
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    V=np.concatenate([tv,cv]).astype(np.float32);F=np.concatenate([tf,np.asarray(cf)+len(tv)]).astype(int); sc=rs.EmbreeScene(); TriangleMesh(sc,V[F]); a=V[F]; n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    xs=np.arange(-208,208,NC);ys=np.arange(-200,200,NC); X,Y=np.meshgrid(xs,ys,indexing='ij'); O=np.stack([X.ravel(),Y.ravel(),np.full(X.size,135.)],1).astype(np.float32); D=np.tile(np.array([[0,0,-1]],np.float32),(len(O),1)); act=np.arange(len(O)); CX=[];CZ=[];prev=np.full(len(O),1e3)
    for k in range(40):
        if not len(act): break
        r=sc.run(O[act],D[act],np.full(len(act),400,np.float32),output=1); pid=r['primID']; t=r['tfar']; h=pid>=0; act=act[h]; z=O[act,2]-t[h]; up=np.abs(n[pid[h],2]); clr=prev[act]-z
        g=(up>.62)&(clr>1.75)&(z<131); CX.append(act[g]);CZ.append(z[g]); prev[act]=np.where((n[pid[h],2]!=9),z,prev[act]); O[act,2]=z-.03
    ci=np.concatenate(CX);z=np.concatenate(CZ); od=np.lexsort((z,ci)); ci=ci[od];z=z[od]; ny=len(ys); st=np.searchsorted(ci,np.arange(len(O)+1))
    # kapcsolat 4 irányban
    from collections import deque
    N=len(ci); nb=np.full((N,4),-1,int); ix=ci//ny;iy=ci%ny
    for d,(dx,dy) in enumerate(((1,0),(-1,0),(0,1),(0,-1))):
        jx,jy=ix+dx,iy+dy; ok=(jx>=0)&(jx<len(xs))&(jy>=0)&(jy<ny); c2=np.where(ok,jx*ny+jy,0); best=np.full(N,-1); bd=np.full(N,.76)
        for l in range(12):
            j=st[c2]+l; v=ok&(j<st[c2+1]); jj=np.where(v,j,0); dz=np.abs(z[jj]-z); b=v&(dz<bd); best[b]=jj[b]; bd[b]=dz[b]
        nb[:,d]=best
    # falátlövés-vizsgálat derékmagasságban
    P=np.stack([xs[ix],ys[iy],z],1).astype(np.float32)
    for d in range(4):
        i=np.where(nb[:,d]>=0)[0]; j=nb[i,d]; bad=np.zeros(len(i),bool); sv=np.array([[0,1,0],[0,1,0],[1,0,0],[1,0,0]][d],np.float32)
        for h,of in((.36,0),(.36,.27),(.36,-.27),(.9,0),(.9,.27),(.9,-.27),(1.4,0)):
            o=P[i]+[0,0,h]+sv*of; e=P[j]+[0,0,h]+sv*of; dv=e-o; L=np.linalg.norm(dv,axis=1); r=sc.run(o.astype(np.float32),(dv/L[:,None]).astype(np.float32),(L+.16).astype(np.float32),output=1); bad|=r['primID']>=0
        mp=(P[i]+P[j])/2; top=np.maximum(P[i,2],P[j,2])+.45; o=np.c_[mp[:,:2],top].astype(np.float32); r=sc.run(o,np.tile(np.array([[0,0,-1]],np.float32),(len(o),1)),np.full(len(o),3,np.float32),output=1); zm=np.where(r['primID']>=0,top-r['tfar'],-99); dz=np.abs(P[i,2]-P[j,2]); bad|=(dz>.24)&(np.abs(zm-mp[:,2])>.13); bad|=zm<mp[:,2]-.6
        nb[i[bad],d]=-1
    s0=[e for e in w.ents if e['t']=='kezdo']; from scipy.spatial import cKDTree; kd=cKDTree(P); 
    def leej(e):
        p=np.array(e['p']); 
        if e.get('esik'):
            c=np.where((np.abs(P[:,0]-p[0])<.9)&(np.abs(P[:,1]-p[1])<.9)&(P[:,2]<p[2]+1.5)&((nb>=0).sum(1)>1))[0]
            if len(c): return c[np.argmax(P[c,2])]
        return kd.query(p)[1]
    seed=[leej(e) for e in s0]+[leej(e) for e in w.ents if e['t']=='tuz']
    lab=np.full(N,-1); 
    for q,s_ in enumerate(seed):
        if lab[s_]>=0: continue
        dq=deque([s_]); lab[s_]=q
        while dq:
            i=dq.popleft()
            for j in nb[i]:
                if j>=0 and lab[j]<0: lab[j]=q; dq.append(j)
    nm=[e.get('id','kezdo') for e in w.ents if e['t']=='kezdo']+[e['id'] for e in w.ents if e['t']=='tuz']; print('NAV cellák',N,'elérhető szigetek:',{q:(int((lab==q).sum()),[nm[k] for k,s_ in enumerate(seed) if lab[s_]==q]) for q in sorted(set(lab[lab>=0]))})
    w.nav=dict(P=P,lab=lab,nb=nb,nm=nm,seed=seed,kd=kd)
    # ellenőrzés: minden bejegyzés talajon?
    for e in w.ents:
        if e['t'] in('el','boss','targy','npc','tuz','lada','mini'):
            p=np.array(e['p']); c=np.where((np.abs(P[:,0]-p[0])<.9)&(np.abs(P[:,1]-p[1])<.9))[0]
            if e.get('esik'): c=c[P[c,2]<p[2]+1.5]; 
            if not len(c): print('!! nincs padló',e['t'],e.get('id',e.get('k')),p); continue
            c=c[lab[c]>=0] if (lab[c]>=0).any() else c; j=c[np.argmin(np.abs(P[c,2]-p[2]))] if not e.get('esik') else c[np.argmax(P[c,2])]
            if lab[j]<0: print('!! elszigetelt',e['t'],e.get('id',e.get('k')),p)
            if e.get('esik'): e['p'][2]=round(float(P[j,2]),2)
            elif abs(P[j,2]-p[2])>.6: print('! magasság',e['t'],e.get('id',e.get('k')),p,P[j,2])
            e.pop('esik',None)
    k=lab>=0; I=np.where(k)[0]; smp=P[I]+[0,0,1.0]; E=np.zeros((len(I),3)); vis=np.zeros(len(I)); rng=np.random.default_rng(3); RF=S.alb[:,None]*(rgb+sun[:,None]*np.maximum(0,S.N@sut.NAP)[:,None]*sut.SUNC)[S.F].mean(1)
    for q in range(40): d=rng.normal(size=(len(I),3)); d/=np.linalg.norm(d,axis=1,keepdims=True); pid,t,_,_=S.hit(smp,d); c=np.zeros((len(I),3)); h=pid>=0; c[~h]=sut.sky(d[~h]); c[h]=RF[pid[h]]; E+=np.minimum(c,4)/40
    for q in range(3): r=S.occ(smp+[0,0,q*.45-.5],np.tile(sut.NAP,(len(I),1)),np.full(len(I),500.)); vis+=((r!=0) if r.dtype!=bool else ~r)/3
    kt=cKDTree(smp)
    for l in w.lights:
        i=np.array(kt.query_ball_point(l['p'],l['r'])); 
        if not len(i): continue
        dv=l['p']-smp[i]; r=np.linalg.norm(dv,axis=1)+1e-3; o=S.occ(smp[i],dv/r[:,None],np.maximum(.05,r-.4)); v=(o!=0) if o.dtype!=bool else ~o; E[i]+=(v*l['i']*.45/(r*r+.6)*np.maximum(0,1-(r/l['r'])**2)**2)[:,None]*np.array(l['c'])*.55
    arr['nx']=ix[I].astype(np.uint16);arr['ny']=iy[I].astype(np.uint16);arr['nz']=np.round((P[I,2]+80)*250).clip(0,65535).astype(np.uint16);arr['nl']=np.round(np.c_[np.clip(np.sqrt(E/2),0,1),vis]*255).astype(np.uint8)
    re=np.full(N,-1); re[I]=np.arange(len(I)); q=nb[I]; arr['nk']=((q[:,0]>=0)*1+(q[:,1]>=0)*2+(q[:,2]>=0)*4+(q[:,3]>=0)*8).astype(np.uint8); print('NAV kivitel',len(I))
def build(w,out,region=None,rays=40,red=.62,bounce=2):
    t0=time.time(); m,tv,tf,tn,cs=terepmesh(region,red); from scipy.ndimage import map_coordinates
    ij=[tv[:,0]-terep.B['x0'],tv[:,1]-terep.B['y0']]; mg=lambda k:map_coordinates(m.g[k],ij,order=1,mode='nearest'); hh=map_coordinates(m.H,ij,order=1,mode='nearest'); und=(tv[:,2]<hh-2.5)|(cs<1.2)&(tv[:,2]<hh-1.0)
    so=np.clip(1-(np.hypot(tv[:,0]+80,tv[:,1]+112)-62)/14,0,1)*und*(tv[:,2]<17); sp=np.stack([np.maximum(mg('ut'),mg('ko'))*(1-und*1),mg('avar')*(1-und*1),mg('hamu')*(1-und*1),so],1)
    # összes geometria egyben
    G=[('terep',tv,tn,np.zeros((len(tv),2)),tf,np.ones(len(tf),bool))]; PID=[np.zeros(len(tv),int)]
    by={}
    for p in w.parts: by.setdefault(p[0],[]).append(p)
    for mt,L in by.items():
        o=0;V=[];N=[];U=[];F=[];Z=[]
        for _,v,n,u,f,z in L: PID.append(np.full(len(v),len(PID))); V.append(v);N.append(n);U.append(u);F.append(f+o);Z.append(np.full(len(f),z));o+=len(v)
        G.append((mt,np.concatenate(V),np.concatenate(N),np.concatenate(U),np.concatenate(F),np.concatenate(Z)))
    V=np.concatenate([g[1] for g in G]);N=np.concatenate([g[2] for g in G]); off=np.cumsum([0]+[len(g[1]) for g in G]); F=np.concatenate([g[4]+o for g,o in zip(G,off)]); alb=np.concatenate([np.full(len(g[4]),sut.ALB.get(g[0],.16)) for g in G]); print('össz csúcs',len(V),'három',len(F),{g[0]:len(g[4]) for g in G},flush=True)
    occ=np.concatenate([g[5] for g in G]); S=sut.Sut(V,F[occ],alb[occ],N); rgb,sun=S.run(V,N,w.lights,rays,bounce); enc=np.clip(np.sqrt(np.maximum(rgb,0)/2),0,1); Lq=np.c_[enc,sun]; Lq=np.round(Lq*255).astype(np.uint8)
    b0=np.array([-240.,-240.,-80.]); QS=65535/480.; cells={}; tot=0
    PIDS=np.concatenate(PID); vag_n=0
    chunks=[];BUF={k:[] for k in('pos','nor','uv','li','sp','idx')}; cnt=dict(v=0,i=0,s=0)
    for g,o in zip(G,off):
        mt,v,n,u,f=g[:5]; c=v[f].mean(1); big=mt in('tavol',); ck=np.floor(c[:,:2]/CEL).astype(int); zk=(c[:,2]<-3).astype(int); key=(ck[:,0]+50)*1000+(ck[:,1]+50)*10+zk; order=np.argsort(key,kind='stable'); ks,st=np.unique(key[order],return_index=True); st=list(st)+[len(order)]
        for a,b in zip(st,st[1:]):
            ff=f[order[a:b]]; vs,inv=np.unique(ff,return_inverse=True); ff=inv.reshape(-1,3); vv=v[vs]
            uu=u[vs].copy(); 
            if mt!='terep': # uv-eltolás: a számábrázolás miatt a cella közepéhez
                pi=np.unique(PIDS[o+vs],return_inverse=True)[1].ravel(); cn=np.bincount(pi); mu=np.stack([np.bincount(pi,uu[:,k])/cn for k in(0,1)],1); uu-=np.floor(mu)[pi]; vag_n+=int((np.abs(uu)>31.9).any(1).sum()); uu=np.clip(uu,-31.9,31.9) # laponként külön
            q=np.round((vv-b0)*QS).clip(0,65535).astype(np.uint16)[:,[0,2,1]]; q[:,2]=65535-q[:,2]
            nn=oct(n[vs]@YUP.T); BUF['pos'].append(q); BUF['nor'].append(nn); BUF['uv'].append(np.round(uu*1024).astype(np.int16)); BUF['li'].append(Lq[o+vs]); 
            if mt=='terep': BUF['sp'].append(np.round(sp[vs]*255).astype(np.uint8))
            i32=len(vs)>65535; BUF['idx'].append(ff.astype(np.uint32).ravel()); chunks.append([mt,cnt['v'],len(vs),cnt['i'],ff.size]+([cnt['s']] if mt=='terep' else [])); cnt['v']+=len(vs); cnt['i']+=ff.size; cnt['s']+=len(vs) if mt=='terep' else 0
    arr={k:np.concatenate(v) for k,v in BUF.items() if v}; idx=arr['idx']; # különbségi kódolás a tömöríthetőségért
    arr['idx']=idx
    # ütköző: épületek + domborzat
    cv=[];cf=[];o=0
    for v,f in w.col: cv.append(v);cf.append(f+o);o+=len(v)
    if cv:
        cv=np.concatenate(cv);cf=np.concatenate(cf); q=np.round(cv*50).astype(np.int64); _,fi,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); cv=cv[fi]; cf=inv.ravel()[cf]; cf=cf[(cf[:,0]!=cf[:,1])&(cf[:,1]!=cf[:,2])&(cf[:,0]!=cf[:,2])]
        arr['cp']=(np.round((cv-b0)*QS).clip(0,65535).astype(np.uint16)[:,[0,2,1]]); arr['cp'][:,2]=65535-arr['cp'][:,2]; arr['ci']=cf.astype(np.uint32).ravel()
    nav(w,S,rgb,sun,arr,tv,tf,cv if len(cv) else np.zeros((0,3)),cf if len(cv) else np.zeros((0,3),int),b0,QS)
    if w.props: # fedett helyről a szórt növényzet és kő eltávolítása
        sz={'fern_02','shrub_03','boulder_01','namaqualand_boulder_04','rock_moss_set_01','tree_stump_01','dead_tree_trunk_02','root_cluster_01','fa1','fa2','fa3','fa4','fa5','sir0','sir1','sir2','sir3','sir4'}
        def fedett(P): r=S.sc.run((P+[0,0,3.2]).astype(np.float32),np.tile(np.array([[0,0,-1]],np.float32),(len(P),1)),np.full(len(P),9.,np.float32),output=1); return (r['primID']>=0)&(r['primID']>=len(tf))&(r['tfar']<3.6)
        bad=fedett(np.array([p[1] for p in w.props])); w.props=[p for p,b in zip(w.props,bad) if not(b and p[0] in sz)]
        if getattr(w,'fu',None) is not None: b=fedett(w.fu[:,:3]+[0,0,.06]); print('fedett fű',int(b.sum()),'tárgy',int(bad.sum())); w.fu=w.fu[~b]
    # tárgyak: megvilágítás a helyükön
    pr=[]
    if w.props:
        PP=np.array([p[1] for p in w.props]); smp=np.repeat(PP+[0,0,.5],1,0); up=np.tile([0,0,1.],(len(PP),1)); 
        class _: pass
        S2=S; Lr=[]; E=np.zeros((len(PP),3)); vis=np.zeros(len(PP))
        rng=np.random.default_rng(3); fd=S.F; RF=S.alb[:,None]*(rgb+sun[:,None]*np.maximum(0,N@sut.NAP)[:,None]*sut.SUNC)[S.F].mean(1)
        for k in range(48): d=rng.normal(size=(len(PP),3)); d[:,2]=np.abs(d[:,2])*1.0+(-.25 if k%3==0 else 0); d/=np.linalg.norm(d,axis=1,keepdims=True); pid,t,_,_=S.hit(smp,d); c=np.zeros((len(PP),3)); h=pid>=0; c[~h]=sut.sky(d[~h]); c[h]=RF[pid[h]]; E+=np.minimum(c,4)/48
        for k in range(4): d=np.tile(sut.NAP,(len(PP),1)); r=S.occ(smp+[0,0,k*.4],d,np.full(len(PP),500.)); vis+=((r!=0) if r.dtype!=bool else ~r)/4
        for l in w.lights:
            d=np.linalg.norm(PP+[0,0,.7]-l['p'],axis=1); k=np.where(d<l['r'])[0]
            for i in k: r=S.occ((smp[i:i+1]),((l['p']-smp[i])/max(d[i],1e-3))[None],np.array([max(.1,np.linalg.norm(l['p']-smp[i])-.35)])); ok=(r!=0) if r.dtype!=bool else ~r; E[i]+=ok[0]*l['i']*.5/(d[i]**2+.6)*max(0,1-(d[i]/l['r'])**2)**2*np.array(l['c'])*.55
        e=np.clip(np.sqrt(E/2),0,1)
        for (n,p,rz,sc,rx,ry,col),a,vz in zip(w.props,e,vis): pr.append([n]+[round(float(x),2) for x in(p[0],p[2],-p[1])]+[round(rz,3),round(sc,3),round(rx,3),round(ry,3)]+[int(x*255) for x in a]+[int(vz*255)])
    if getattr(w,'fu',None) is not None:
        P4=w.fu; from scipy.spatial import cKDTree; d,ii=cKDTree(tv).query(P4[:,:3]); P4=P4.copy(); P4[:,2]=np.minimum(P4[:,2],P4[:,2]); arr['fp']=np.round((P4[:,:3]-b0)*QS).clip(0,65535).astype(np.uint16)[:,[0,2,1]]; arr['fp'][:,2]=65535-arr['fp'][:,2]; arr['fl']=np.c_[Lq[ii]]; arr['fs']=np.round(P4[:,3]*100).astype(np.uint8)
    pn=sorted({p[0] for p in pr}); arr['tg']=np.array([[pn.index(p[0])]+p[1:] for p in pr],np.float32) if pr else np.zeros((0,12),np.float32)
    tops=lambda p:[round(float(p[0]),3),round(float(p[2]),3),round(float(-p[1]),3)]
    head=dict(nav=[-208,-200,NC,len(np.arange(-208,208,NC)),len(np.arange(-200,200,NC))],chunks=chunks,props=pn,b0=[-240,-80,-240],q=480/65535,lights=[dict(p=tops(l['p']),c=[round(x,3) for x in l['c']],i=l['i'],r=l['r'],k=l['k'],fl=l['fl']) for l in w.lights],ents=[{**e,'p':tops(e['p'])} for e in w.ents])
    pack(out,head,{k:v.reshape(-1) for k,v in arr.items()}); print('uv-vágás',vag_n); print('KÉSZ',out,os.path.getsize(out)//1024,'KB darab',len(chunks),'csúcs',cnt['v'],'három',cnt['i']//3,'ütk',len(cf) if len(cv) else 0,round(time.time()-t0),'s',flush=True)
    return S,rgb,sun,V,F,N
def utdiag(w):
    P,lab=w.nav['P'],w.nav['lab']; import terep
    pol={n:[(p[0],p[1],p[2]) for p in L] for n,L in terep.BAR}; pol['felfele']=[(102,142,18),(84,146,24),(66,150,31),(48,150,38),(33,145,44.5),(44,136,50.5),(60,128,57.5),(52,117,63.5),(41,109,70),(33,104,76.5),(28,104,78)]; pol['spir']=[(7.2*math.cos(-.7+.5*k)*1.3,20+9.4*math.sin(-.7+.5*k),80+32*.5*k/18.2) for k in range(37)]; pol['varlepcso']=[(-60,70,60),(-60,92,72)]; pol['csarnok']=[(-34,110,72),(-10,108,78),(2,92,78),(2,84,78),(0,40,80),(0,30,80),(0,20,80)]; pol['gyh']=[(-40,40,60),(-40,30,59.6),(-39,16,54.8),(-31,-6,47.6),(-10,-24,41),(12,-35.5,35),(29,-44.6,30.8),(35,-47.5,30.1)]
    for n,L in pol.items():
        o=[]
        for a,b in zip(L,L[1:]):
            m=max(1,int(np.linalg.norm(np.subtract(b,a))/2.0))
            for t in range(m):
                p=np.array(a)+(np.array(b)-a)*t/m; c=np.where((np.abs(P[:,0]-p[0])<1.3)&(np.abs(P[:,1]-p[1])<1.3)&(np.abs(P[:,2]-p[2])<2.6))[0]
                l=[x for x in lab[c] if x>=0]; o.append((str(max(set(l),key=l.count)) if l else ('?' if len(c) else '.'))+('' if len(c)==0 or l else ''))
        print('UT',n,' '.join(o))
