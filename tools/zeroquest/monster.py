# lények kivitele: saját csontváz + sütött mozgások
import sys; ARG=sys.argv[1:]; sys.argv=['x']
exec(open('/home/claude/art/export.py').read().split("if __name__")[0])
import mathutils,glob; from mathutils import Matrix,Quaternion,Euler
SRC='/home/claude/src/'
def openb(p):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if p.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=p)
    elif p.endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=p)
    else: bpy.ops.import_scene.gltf(filepath=p)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; return arm
def unpack(name,to):
    im=bpy.data.images[name]; f=f'/tmp/mt_{to}.png'; im.filepath_raw=f; im.file_format='PNG'; im.save(); return f
def setact(a,act):
    if not a.animation_data: a.animation_data_create()
    for t in a.animation_data.nla_tracks: t.mute=True
    a.animation_data.action=act
    if act and act.slots: a.animation_data.action_slot=act.slots[0]
def meshdata(ob,bones,X):
    """X: tárgytér→játéktér (blender z fel, −Y előre) 4×4"""
    me=ob.data; M=X@np.array(ob.matrix_world); v=np.array([x.co for x in me.vertices]); v=(np.c_[v,np.ones(len(v))]@M.T)[:,:3]
    w=np.zeros((len(v),len(bones))); nm={g.index:g.name for g in ob.vertex_groups}
    for i,x in enumerate(me.vertices):
        for g in x.groups:
            n=nm.get(g.group)
            while n and n not in bones: # legközelebbi megtartott ős
                b=ARM.data.bones.get(n); n=b.parent.name if b and b.parent else None
            if n: w[i,bones.index(n)]+=g.weight
    z=w.sum(1)<1e-4; w[z,0]=1; w/=w.sum(1,keepdims=True)
    uv=None
    if me.uv_layers: uv=np.array([l.uv for l in me.uv_layers.active.data])
    return v,[tuple(p.vertices) for p in me.polygons],w,uv
def build_objs(parts):
    L=[]
    for p in parts:
        m=bpy.data.meshes.new('o'); m.from_pydata([tuple(x) for x in p['v']],[],p['f'])
        u=m.uv_layers.new(name='uv0'); 
        if p.get('uv') is not None: u.data.foreach_set('uv',np.asarray(p['uv'],np.float32).ravel())
        m.materials.append(mat.make(p['mat'])); m.shade_smooth(); ob=bpy.data.objects.new('o',m); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; m.set_sharp_from_angle(angle=math.radians(p.get('sm',60))); L.append(ob)
    return L
def bakeclips(arm,bones,X,want,rest):
    """want: név→(action|függvény,lépés,fps[,f0,f1])"""
    sc=bpy.context.scene; W=X@np.array(arm.matrix_world); k=np.linalg.norm(W[:3,0]); Wr=W[:3,:3]/k; Q=[];T=[];C={};o=0
    par={}
    for b in bones:
        p=arm.data.bones[b].parent
        while p and p.name not in bones: p=p.parent
        par[b]=p.name if p else None
    for name,w in want.items():
        act,step,fps=w[:3]
        if callable(act): frames=list(range(w[3]+1)) if len(w)>3 else range(31); setact(arm,None)
        else:
            A=bpy.data.actions[act]; setact(arm,A); f0,f1=(w[3],w[4]) if len(w)>3 else map(int,A.frame_range); frames=list(np.arange(f0,f1+1e-6,step))
        prev=None
        for f in frames:
            if callable(act): act(arm,f/max(1,len(frames)-1)); bpy.context.view_layer.update()
            else: sc.frame_set(int(f),subframe=float(f)%1)
            G={}
            for b in bones:
                M=np.array(arm.pose.bones[b].matrix); g=np.eye(4); r=Wr@M[:3,:3]; r/=np.linalg.norm(r,axis=0); g[:3,:3]=r; g[:3,3]=(W@M[:,3])[:3]; G[b]=g
            q=[];t=[]
            for i,b in enumerate(bones):
                L=G[b] if par[b] is None else np.linalg.inv(G[par[b]])@G[b]; qq=Matrix(L[:3,:3].tolist()).to_quaternion(); qv=np.array([qq.x,qq.y,qq.z,qq.w]); qv/=np.linalg.norm(qv)
                if prev is not None and qv@prev[i]<0: qv=-qv
                q.append(qv); t.append(L[:3,3])
            prev=q; Q.append(q); T.append(t)
        C[name]=dict(f=len(frames),r=fps,o=o); o+=len(frames)
    G={b:np.eye(4) for b in bones}
    for b in bones:
        M=np.array(arm.data.bones[b].matrix_local); r=Wr@M[:3,:3]; r/=np.linalg.norm(r,axis=0); G[b][:3,:3]=r; G[b][:3,3]=(W@M[:,3])[:3]
    return par,G,np.array(Q),np.array(T),C
def write(name,ob,bones,par,G,W,anim,img=None,extra={}):
    me=ob.data; me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',vi); nn=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nn); nn=nn.reshape(-1,3); uv=np.empty(nl*2,np.float32); me.uv_layers.active.uv.foreach_get('vector',uv); uv=uv.reshape(-1,2)
    co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    tl=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',tl)
    src=np.arange(len(co)); 
    if 'vi' in me.attributes: src=np.empty(len(co),np.int32); me.attributes['vi'].data.foreach_get('value',src)
    key=np.c_[vi,np.round(nn*60).astype(np.int32),np.round(uv*8192).astype(np.int32)]; u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); T=inv.ravel()[tl]
    vv=co[vi[first]]@YUP.T; no=nn[first]@YUP.T; w=W[src[vi[first]]]; top=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,top,1); ww/=ww.sum(1,keepdims=True); wb=np.round(ww*255).astype(int); wb[:,0]+=255-wb.sum(1)
    mn,mx=vv.min(0),vv.max(0); ext=(mx-mn).max(); pq=np.round((vv-mn)/ext*65535).astype(np.uint16); uq=np.round((uv[first]%1.0001)*65535).clip(0,65535).astype(np.uint16); uq[:,1]=65535-uq[:,1]
    Y4=np.eye(4); Y4[:3,:3]=YUP
    bl=[[n,bones.index(par[n]) if par[n] else -1]+[round(float(x),5) for x in (np.linalg.inv(G[par[n]])@G[n] if par[n] else Y4@G[n])[:3].ravel()] for n in bones]
    h=dict(name=name,mn=[float(x) for x in mn],ext=float(ext),groups=[['b',0,int(len(T))]],bones=bl,em=bool(img and img.get('E') is not None),**extra); arr=dict(pos=pq,nor=oct(no),uv=uq,si=top.astype(np.uint8),sw=wb.astype(np.uint8),idx=T.astype(np.uint16 if len(first)<65536 else np.uint32))
    if anim:
        q,t,C=anim; q=q.copy(); t=t.copy()
        for i,b in enumerate(bones):
            if par[b] is None: # gyökér: Y-fel
                for f in range(len(q)):
                    m=YUP@np.array(Quaternion((q[f,i,3],*q[f,i,:3])).to_matrix()); z=Matrix(m.tolist()).to_quaternion(); q[f,i]=[z.x,z.y,z.z,z.w]; t[f,i]=YUP@t[f,i]
                    if f and q[f,i]@q[f-1,i]<0: q[f,i]*=-1
        rt=np.array([[x[5],x[9],x[13]] for x in bl]); mv=[i for i in range(len(bones)) if np.abs(t[:,i]-rt[i]).max()>.004]; h['clips']=C; h['mv']=mv; arr['q']=np.round(q*32767).astype(np.int16); arr['t']=t[:,mv].astype(np.float32) if mv else np.zeros(1,np.float32)
    if img:
        big=len(img['C'])>1024; save(img['C'],OUT+name+'_c.webp',72 if big else 84); save(img['N'],OUT+name+'_n.webp',60 if big else 86); save(img['ORM'],OUT+name+'_r.webp',50 if big else 75)
        if img.get('E') is not None: Image.fromarray((np.clip(img['E'],0,1)*255).astype(np.uint8)).resize((512,512)).save(OUT+name+'_e.webp','WEBP',quality=80)
    pack(OUT+name+'.bin',h,arr); print('KÉSZ',name,'v',len(first),'t',len(T)//3,'mn',np.round(mn,2),np.round(mx,2),'mv',len(h.get('mv',[])),[os.path.getsize(OUT+f)//1024 for f in sorted(os.listdir(OUT)) if f.startswith((name+'.',name+'_'))],flush=True)
def bakejoin(parts,name,size):
    L=build_objs(parts); off=0
    for ob,p in zip(L,parts):
        a=ob.data.attributes.new('vi','INT','POINT'); a.data.foreach_set('value',np.arange(len(p['v']))+off); off+=len(p['v'])
    for o in bpy.data.objects: o.select_set(False)
    for o in list(bpy.data.objects):
        if o not in L: o.hide_render=True
    for ob in L: ob.select_set(True)
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); ob=L[0]
    n=ob.data.uv_layers.new(name='bake'); ob.data.uv_layers.active=n
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.003,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT')
    ob.data.uv_layers.active=ob.data.uv_layers['bake']; img=bake(ob,name,size); return ob,img
def Xf(s,rz=0,t=(0,0,0)):
    c,q=math.cos(rz),math.sin(rz); M=np.eye(4); M[:3,:3]=np.array([[c,-q,0],[q,c,0],[0,0,1]])*s; M[:3,3]=t; return M
MO={}
def mo(f): MO[f.__name__]=f; return f
def defb(arm,ex=('IK',)): return [b.name for b in arm.data.bones if not b.name.startswith(ex)]
@mo
def farkas():
    global ARM; ARM=a=openb(SRC+'opengameart-3d-art-7/3d-wolf-animation-for-game/wolf_1.blend'); f=unpack('wolf_female.png','wolf'); mat.over('FA','fur',f,None,.62,.85,(.30,.28,.30)); X=Xf(1.32); B=[b.name for b in a.data.bones]
    v,F,w,uv=meshdata(bpy.data.objects['wolf_female'],B,X); w_={k:('wolf_'+k,1,24) for k in('attack01','cry','die','idle','jump','land','run','walk')}
    par,G,q,t,C=bakeclips(a,B,X,w_,0); ob,img=bakejoin([dict(v=v,f=F,uv=uv,mat='FA')],'farkas',1024); write('farkas',ob,B,par,G,w,(q,t,C),img)
@mo
def verfarkas():
    global ARM; ARM=a=openb(SRC+'opengameart-3d-art-24/warwolf/WarWolf.blend'); B=[b.name for b in a.data.bones if 'Eye' not in b.name and '.02' not in b.name and '.03' not in b.name]
    X=Xf(.50); o=bpy.data.objects['Wolf Man']; print([ (m.name if m else None) for m in o.data.materials]); T={'Wolf':('WereWolf_Diff.png','WereWolf.png'),'Wolf_Legs':('WereWolf_Legs_Diff.psd','untitled.002')}
    f1=unpack('WereWolf_Diff.png','ww1'); n1=unpack('WereWolf.png','ww1n'); f2=unpack('WereWolf_Legs_Diff.psd','ww2'); n2=unpack('untitled.002','ww2n'); f3=unpack('afadfdf.png','ww3'); n3=unpack('untitled.003','ww3n')
    mat.over('W1','fur',f1,n1,.75,.8,(.75,.72,.74)); mat.over('W2','fur',f2,n2,.75,.8,(.75,.72,.74)); mat.over('W3','fur',f3,n3,.75,.8,(.75,.72,.74))
    v,F,w,uv=meshdata(o,B,X); P=[];mi=[p.material_index for p in o.data.polygons]; nm=[m.name if m else '' for m in o.data.materials]; st=[p.loop_start for p in o.data.polygons]; used=sorted(set(mi)); print('MI',{nm[i]:mi.count(i) for i in used}); WW=[]
    for i in used:
        fs=[k for k in range(len(F)) if mi[k]==i]; vs=sorted({x for k in fs for x in F[k]}); ix={x:j for j,x in enumerate(vs)}; u=np.concatenate([uv[st[k]:st[k]+len(F[k])] for k in fs]); n=nm[i]
        P.append(dict(v=v[vs],f=[tuple(ix[x] for x in F[k]) for k in fs],uv=u,mat={'Wolf':'W1','Wolf_Legs':'W2'}.get(n,'W3' if n=='Material.005' else 'rust' if n in('Material.003','Material.004','Material','Material.002') else 'fur'))); WW.append(w[vs])
    want={'charge':('Charge',.5,12),'die':('Die-1',.25,12),'jump':('Jump',.5,24),'land':('Land',.5,12),'roar':('Roar',.25,12),'run':('Run',.5,30),'swL':('Swipe-Left',.25,14),'swR':('Swipe-Right',.25,14),'swU':('Swipe-Up',.25,14),'throw':('Throw',.5,12)}
    par,G,q,t,C=bakeclips(a,B,X,want,0); ob,img=bakejoin(P,'verfarkas',1024); write('verfarkas',ob,B,par,G,np.vstack(WW),(q,t,C),img)
@mo
def vizkopo():
    global ARM; ARM=a=openb(SRC+'opengameart-3d-art-26/daemon-statue-with-riganimations/demon_statue3.blend'); f=unpack('statue','statue'); mat.over('VK','stone',f,None,.55,1.0,(.8,.8,.82)); B=[b.name for b in a.data.bones]; o=bpy.data.objects['Circle.001']
    X=Xf(.95); v,F,w,uv=meshdata(o,B,X); par,G,q,t,C=bakeclips(a,B,X,{'attack':('attack',1,24),'die':('die',1,24),'spell':('spell',1,24),'idle':('idle1',1,24),'idle2':('idle2',1,24),'idle3':('idle3',1,24)},0); ob,img=bakejoin([dict(v=v,f=F,uv=uv,mat='VK')],'vizkopo',1024); write('vizkopo',ob,B,par,G,w,(q,t,C),img)
@mo
def hollo():
    global ARM; ARM=a=openb(SRC+'opengameart-3d-art-24/raven-0/raven_0.blend'); f=unpack('raven','raven'); mat.over('HO','fur',f,None,.8,.7); B=[b.name for b in a.data.bones]; o=bpy.data.objects['raven_mesh']; bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers):
        if m.type=='MIRROR': bpy.ops.object.modifier_apply(modifier=m.name)
    X=Xf(.24); v,F,w,uv=meshdata(o,B,X); par,G,q,t,C=bakeclips(a,B,X,{'fly':('fly',1,30),'stand':('stand',1,24)},0); ob,img=bakejoin([dict(v=v,f=F,uv=uv,mat='HO')],'hollo',512); write('hollo',ob,B,par,G,w,(q,t,C),img)
@mo
def fanyuvo(): # az erdő fatörzses óriása
    global ARM; ARM=a=openb(SRC+'opengameart-3d-art-24/forest-monster/forest-monster_0/forest-monster-final.blend'); f=unpack('forest-monster-skin1.png','fm'); n=unpack('forest-monster-norm.png','fmn'); mat.over('FM','bark',f,n,.72,.8,(.82,.86,.8)); B=[b.name for b in a.data.bones if not b.name.startswith('IK')]
    X=Xf(.165); P=[];WW=[]; import vk,epulet
    for nme,mt in(('Monster','FM'),): v,F,w,uv=meshdata(bpy.data.objects[nme],B,X); P.append(dict(v=v,f=F,uv=uv,mat=mt)); WW.append(w)
    W_=X@np.array(a.matrix_world); hb=(W_@np.append(np.array(a.data.bones['Tree'].head_local),1))[:3]; tb=(W_@np.append(np.array(a.data.bones['Tree'].tail_local),1))[:3]; print('FA',hb,tb)
    vw=vk.Vil(); epulet.fa(vw,(hb[0],hb[1]+.15,hb[2]-.2),5.2,.34,8,10,.0); epulet.fa(vw,(hb[0]+.5,hb[1]+.35,hb[2]-.6),3.4,.2,3,7,.35); epulet.fa(vw,(hb[0]-.55,hb[1]+.3,hb[2]-.5),3.0,.2,15,6,-.4)
    for _m,v,_n,_u,f,_o in vw.parts: w=np.zeros((len(v),len(B))); w[:,B.index('Tree')]=1; P.append(dict(v=v,f=[tuple(int(i) for i in x) for x in f],uv=None,mat='bark')); WW.append(w)
    par,G,q,t,C=bakeclips(a,B,X,{'attack':('Attack',1,24),'die':('Dying',1,24),'idle':('Idle',3,8),'hold':('Melee_Hold',1,24),'walk':('Walk',1,24)},0); ob,img=bakejoin(P,'fanyuvo',1024); write('fanyuvo',ob,B,par,G,np.vstack(WW),(q,t,C),img)
def R3(rx=0,ry=0,rz=0): return Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X')
def kf(keys,t,k,d=0.0):
    K=[(x[0],x[1][k]) for x in keys if k in x[1]]
    if not K: return d
    if t<=K[0][0]: return K[0][1]
    for (a,u),(b,v) in zip(K,K[1:]):
        if t<=b: s=(t-a)/(b-a); s=s*s*(3-2*s); return u+(v-u)*s
    return K[-1][1]
FEET={'fl':'IK-Fronleg_L','fr':'IK-Frontleg_R','bl':'IK-Backleg_L','br':'IK-Backleg_R'}
def deerpose(a,g,piv=(0,-.9,0)):
    rb=lambda n:a.data.bones[n].matrix_local; pv=Matrix.Translation(piv); B=Matrix.Translation((g('x'),g('y'),g('z')))@pv@R3(g('p'),g('r'),g('w'))@pv.inverted()
    def st(n,M): a.pose.bones[n].matrix=M@rb(n)
    for n in('IK-Hip','IK-BacklegTarget_L','IK-BacklegTarget_R','IK-FrontlegTarget_L','IK-FrontlegTarget_R'): st(n,B)
    st('IK-Backbone',B)
    hp=Matrix.Translation(rb('IK-Backbone').translation); H=B@hp@R3(g('np'),0,g('nw'))@hp.inverted()@Matrix.Translation((g('hx'),g('hy'),g('hz'))); c=Matrix.Translation(rb('IK-Head').translation); st('IK-Head',H@c@R3(g('hp'),g('hr'),g('hw'))@c.inverted())
    for k,n in FEET.items(): c=Matrix.Translation(rb(n).translation); st(n,Matrix.Translation((g(k+'x'),g(k+'y'),g(k+'z')))@c@R3(g(k+'p'))@c.inverted())
def dk(keys): return lambda a,t: deerpose(a,lambda k:kf(keys,t,k))
def gait(st,lift,ph,bob,head=0):
    def f(a,t):
        v={}
        for k,o in ph.items():
            u=(t+o)%1; 
            if u<.62: s=u/.62; v[k+'y']=-st+2*st*s; v[k+'z']=0; v[k+'p']=0
            else: s=(u-.62)/.38; q=s*s*(3-2*s); v[k+'y']=st-2*st*q; v[k+'z']=lift*math.sin(math.pi*s); v[k+'p']=.9*math.sin(math.pi*s)*(1 if k[0]=='b' else 1)
        v['z']=bob*math.sin(4*math.pi*t); v['np']=head+.05*math.sin(4*math.pi*t+1); v['hy']=.12*math.sin(4*math.pi*t); deerpose(a,lambda k:v.get(k,0.0))
    return f
@mo
def szarvas():
    global ARM; ARM=a=openb(SRC+'opengameart-3d-art-24/old-deer-male/deer1.blend'); fb=unpack('body','db'); nb=unpack('deer-body-normal.png','dbn'); fh=unpack('head','dh'); nh=unpack('deer-head-normal.png','dhn'); fa=unpack('deer-antlers.png','da'); na=unpack('deer-antlers-normal.png','dan')
    mat.S['holt']=('marble_cliff_03',.7,(.50,.49,.50),.15,.95,(.6,.35),0,.5,None,.9); mat.over('SB','holt',None,nb); mat.over('SH','holt',None,nh); mat.over('SA','bark',None,na)
    s=.86; X=Xf(s,0,(0,1.1*s,0.0)); B=[b for b in defb(a) if b!='Main']; P=[];WW=[]
    for n,m in(('Body','SB'),('Head','SH'),('Horns','SA'),('Eyes','eye')): v,F,w,uv=meshdata(bpy.data.objects[n],B,X); P.append(dict(v=v,f=F,uv=uv,mat=m)); WW.append(w)
    import kit
    hd=np.zeros(len(B)); hd[B.index('Head')]=1
    def ad(vf,m,w=None): P.append(dict(v=np.asarray(vf[0]),f=[tuple(q) for q in vf[1]],uv=None,mat=m)); WW.append(np.repeat((hd if w is None else w)[None],len(vf[0]),0))
    hv=P[2]['v']; zc=hv[:,2]; print('AGANCS',hv.min(0),hv.max(0)); c=np.array([0,(hv[:,1].min()+hv[:,1].max())/2,hv[:,2].min()+(np.ptp(zc))*.62])
    ad(kit.sphere(tuple(c),.30,20,14),'ember') # a Nap maradéka
    for k in range(9): # aranyláncok és foszlányok az agancson
        q=hv[np.random.default_rng(k).integers(len(hv))]; ad(kit.tube([q,q+[.02,.03,-.35],q+[.0,.05,-.7-.3*(k%3)]],lambda t:.030*(1-t*.8),5),'linen' if k%2 else 'gold')
    par0=None
    for n in('IK-Hip',): pass
    D0={}
    I=[(0,D0)]
    idle=dk([(0,dict(z=0,np=0,hw=0)),(.5,dict(z=-.05,np=.07,hw=.10)),(1,dict(z=0,np=0,hw=0))])
    walk=gait(.55,.42,{'fl':.0,'br':.25+.0,'fr':.5,'bl':.75},.05); trot=gait(.95,.7,{'fl':.0,'br':.05,'fr':.5,'bl':.55},.12,.12)
    low=dict(np=.75,hp=-.35,p=.10,z=-.15)
    paw=dk([(0,D0|dict(np=0,hp=0,p=0,z=0,fry=0,frz=0,frp=0)),(.25,low|dict(fry=0,frz=0)),(.38,dict(fry=-.7,frz=.55,frp=.6)),(.52,dict(fry=.7,frz=.02,frp=.2)),(.62,dict(fry=-.6,frz=.5,frp=.6)),(.78,dict(fry=.7,frz=.02,frp=.2)),(.9,low|dict(fry=0,frz=0,frp=0)),(1,low)])
    def gore(s): return dk([(0,dict(np=0,nw=0,hp=0,hr=0,w=0,y=0,z=0,p=0,fly=0,fry=0,flz=0)),(.36,dict(np=.55,nw=-1.0*s,hp=-.1,hr=.5*s,w=-.28*s,y=.45,z=-.25,p=.08,fly=0,flz=0)),(.46,dict(np=.72,nw=-.7*s,hp=-.3,fly=-.6,flz=.35)),(.58,dict(np=.70,nw=1.05*s,hp=-.3,hr=-.6*s,w=.34*s,y=-.75,z=-.3,p=.12,fly=-1.0,flz=0,fry=-.3)),(.72,dict(np=.45,nw=1.1*s,hp=-.1,hr=-.4*s,w=.3*s,y=-.6)),(1,dict(np=0,nw=0,hp=0,hr=0,w=0,y=0,z=0,p=0,fly=0,fry=0,flz=0))])
    toss=dk([(0,dict(np=0,hp=0,y=0,z=0,p=0,fly=0,fry=0)),(.38,dict(np=1.0,hp=-.75,y=.35,z=-.45,p=.22,fly=0,fry=0)),(.46,dict(np=1.05,hp=-.8,y=.1,z=-.5,p=.25,fly=-.6,fry=-.6)),(.58,dict(np=-.55,hp=.55,y=-.9,z=.2,p=-.22,fly=-.9,fry=-.9)),(.74,dict(np=-.4,hp=.4,y=-.8,z=.05,p=-.12)),(1,dict(np=0,hp=0,y=0,z=0,p=0,fly=0,fry=0))])
    Z0=dict(p=0,z=0,y=0,np=0,hp=0,flz=0,fly=0,frz=0,fry=0,flp=0,frp=0)
    rear=dk([(0,Z0),(.14,dict(p=.14,z=-.3,y=.2,np=.3,hp=0)),(.40,dict(p=-.85,z=.85,y=.35,np=-.1,hp=.7,flz=2.9,fly=-.3,frz=2.5,fry=-.8,flp=1.2,frp=1.0)),(.52,dict(p=-.9,z=.9,y=.3,np=-.1,hp=.75,flz=3.1,fly=-.7,frz=2.9,fry=-.4,flp=1.2,frp=1.2)),(.62,dict(p=.20,z=-.35,y=-.35,np=.45,hp=-.2,flz=0,fly=-.55,frz=0,fry=-.55,flp=0,frp=0)),(.76,dict(p=.14,z=-.3,y=-.3,np=.4,hp=-.2,flz=0,frz=0)),(1,Z0)])
    kick=dk([(0,dict(p=0,z=0,y=0,np=0,blz=0,bly=0,brz=0,bry=0,blp=0,brp=0)),(.30,dict(p=-.10,z=-.25,y=-.1,np=.2,blz=0,bly=0,brz=0,bry=0)),(.44,dict(p=.42,z=.15,y=-.25,np=.35,blz=1.6,bly=.6,brz=1.5,bry=.5,blp=1.2,brp=1.2)),(.54,dict(p=.46,z=.2,y=-.35,np=.4,blz=2.2,bly=2.3,brz=2.1,bry=2.2,blp=1.7,brp=1.7)),(.72,dict(p=.1,z=-.1,blz=.3,bly=.4,brz=.3,bry=.4,blp=.2,brp=.2)),(1,dict(p=0,z=0,y=0,np=0,blz=0,bly=0,brz=0,bry=0,blp=0,brp=0))])
    J0=dict(p=0,z=0,np=0,hp=0,**{k+c:0 for k in FEET for c in'yzp'})
    leap=dk([(0,J0),(.22,dict(p=.02,z=-.85,np=.25,hp=.1,**{k+c:0 for k in FEET for c in'yzp'})),(.36,dict(p=-.38,z=.25,np=-.1,flz=1.5,fly=-.6,frz=1.4,fry=-.3,flp=1,frp=1,blz=.1,bly=.6,brz=.1,bry=.6,blp=.5,brp=.5)),(.55,dict(p=0,z=.45,np=.2,flz=1.4,fly=-.8,frz=1.3,fry=-.6,flp=.8,frp=.8,blz=1.4,bly=.9,brz=1.3,bry=.7,blp=1.2,brp=1.2)),(.70,dict(p=.30,z=.05,np=.35,flz=.1,fly=-.5,frz=.1,fry=-.4,flp=0,frp=0,blz=1.2,bly=.3,brz=1.1,bry=.2)),(.80,dict(p=.08,z=-.75,np=.5,hp=-.2,**{k+c:0 for k in FEET for c in'yzp'})),(1,J0)])
    bell=dk([(0,dict(np=0,hp=0,p=0,z=0)),(.2,dict(np=.4,hp=-.3,p=.05,z=-.15)),(.42,dict(np=-.75,hp=1.0,p=-.10,z=.05)),(.72,dict(np=-.8,hp=1.05,p=-.1,z=.05,hw=.15)),(1,dict(np=0,hp=0,p=0,z=0,hw=0))])
    hit=dk([(0,dict(np=0,p=0,z=0,w=0,hr=0,nw=0)),(.25,dict(np=.5,p=.12,z=-.5,w=.12,hr=.35,nw=.5)),(.6,dict(np=.65,p=.15,z=-.75,w=.10,hr=.2,nw=.3)),(1,dict(np=0,p=0,z=0,w=0,hr=0,nw=0))])
    down=dict(p=.30,z=-1.45,np=.95,hp=-.35,hr=.15,fly=1.0,fry=.7,flz=.05,frz=.05,flp=1.3,frp=1.3); stag=dk([(0,dict(np=0,p=0,z=0,hp=0,hr=0,fly=0,fry=0,flz=0,frz=0,flp=0,frp=0)),(.12,down),(.75,down),(1,dict(np=0,p=0,z=0,hp=0,hr=0,fly=0,fry=0,flz=0,frz=0,flp=0,frp=0))])
    die=dk([(0,dict(np=0,p=0,z=0,hp=0,r=0,hr=0,x=0,fly=0,fry=0,flp=0,frp=0,bly=0,bry=0,flx=0,blx=0,frx=0,brx=0)),(.2,dict(np=-.6,hp=.8,p=-.15,z=.1)),(.42,down|dict(r=0,x=0)),(.62,down|dict(r=.35,x=.3)),(.80,dict(p=.05,z=-2.0,r=1.25,x=.9,np=.35,hp=0,hr=.4,flx=-1.3,frx=-1.2,blx=-1.4,brx=-1.2,flz=.5,frz=.1,blz=.6,brz=.15,fly=.2,fry=-.1,bly=.3,bry=.2)),(1,dict(p=.05,z=-2.12,r=1.42,x=1.0,np=.25,hp=.0,hr=.3,flx=-1.4,frx=-1.3,blx=-1.5,brx=-1.3,flz=.5,frz=.1,blz=.6,brz=.15,fly=.2,fry=-.1,bly=.3,bry=.2))])
    graze=dict(p=.32,z=-.25,np=1.15,hp=-.1); wake=dk([(0,graze),(.25,graze),(.55,dict(p=0,z=0,np=-.2,hp=.2)),(1,dict(p=0,z=0,np=0,hp=0))])
    want=dict(idle=(idle,1,24,71),walk=(walk,1,24,31),trot=(trot,1,24,17),paw=(paw,1,24,44),goreL=(gore(1),1,24,38),goreR=(gore(-1),1,24,38),toss=(toss,1,24,40),rear=(rear,1,24,56),kick=(kick,1,24,34),leap=(leap,1,24,42),bell=(bell,1,24,70),hit=(hit,1,24,24),stag=(stag,1,24,110),die=(die,1,24,86),wake=(wake,1,24,84))
    for k,v in (('graze',(dk([(0,graze),(.5,graze|dict(np=1.08)),(1,graze)]),1,24,60)),): want[k]=v
    want['run']=('Run',.5,38)
    par,G,q,t,C=bakeclips(a,B,X,want,0); ob,img=bakejoin(P,'szarvas',2048); write('szarvas',ob,B,par,G,np.vstack(WW),(q,t,C),img)
@mo
def gyokerevo(): # Töhötöm: emberforma, a saját mozgáskészlettel
    global ARM; import mathutils
    ARM=a=openb(SRC+'opengameart-3d-art-2/horror-monster-0/horror_monster_fbx/Monster_Rigged_2chainFingers.fbx'); setact(a,None); ob=bpy.data.objects['Male']; mx='mixamorig:'
    m={'pelvis':'Hips','sp1':'Spine','sp2':'Spine1','sp3':'Spine2','neck':'Neck','head':'Head'}
    for S,L in(('L','Left'),('R','Right')): m.update({'clav'+S:L+'Shoulder','uarm'+S:L+'Arm','larm'+S:L+'ForeArm','hand'+S:L+'Hand','fa'+S:L+'HandIndex1','fb'+S:L+'HandIndex2','ta'+S:L+'HandThumb1','tb'+S:L+'HandThumb2','thigh'+S:L+'UpLeg','calf'+S:L+'Leg','foot'+S:L+'Foot','ball'+S:L+'ToeBase'})
    for pb in a.pose.bones: pb.matrix_basis=Matrix()
    bpy.context.view_layer.update(); W=np.array(a.matrix_world); hd={n:(W@np.append(np.array(a.data.bones[mx+b].head_local),1))[:3] for n,b in m.items()}; ztop=max((ob.matrix_world@v.co).z for v in ob.data.vertices)
    H0=D['head']; k=(H0['thighL'][2]-H0['footL'][2])/(hd['thighL'][2]-hd['footL'][2]); print('láb arány',k,'mag',ztop,{n:np.round(hd[n],2) for n in('pelvis','head','handL','footL','thighL')})
    # nyers háló a csontok elforgatásával T-pózba (végtag-irányok egyeztetése)
    from collections import OrderedDict
    v=np.array([ob.matrix_world@x.co for x in ob.data.vertices]); inv={mx+b:n for n,b in m.items()}; w=np.zeros((len(v),len(N))); g2={g.index:g.name for g in ob.vertex_groups}
    for i,x in enumerate(ob.data.vertices):
        for g in x.groups:
            b=g2[g.group]
            while b not in inv: b=a.data.bones[b].parent.name
            w[i,IX[inv[b]]]+=g.weight
    w/=np.maximum(w.sum(1,keepdims=True),1e-6); J={n:hd.get(n,np.zeros(3)) for n in N}; J['root']=np.zeros(3); CH={'uarm':'larm','larm':'hand','thigh':'calf','calf':'foot'}; Gm={}
    for n in N: # világ-transzform: új ízület + forgatás
        p=P[n]
        if p is None or n=='pelvis': Gm[n]=(np.eye(3),J[n].copy()); continue
        Rp,tp=Gm[p]; pos=Rp@(J[n]-J[p])+tp; b=n[:-1]
        if b in CH: ds=J[CH[b]+n[-1]]-J[n]; dt=H0[CH[b]+n[-1]]-H0[n]; R=np.array(mathutils.Vector(ds).rotation_difference(mathutils.Vector(dt)).to_matrix())
        elif b in('hand','foot','fa','fb','ta','tb','ball'): R=Rp if b!='foot' else np.eye(3)
        else: R=Rp if b=='clav' or n in('neck','head','sp1','sp2','sp3') else np.eye(3)
        Gm[n]=(R,pos)
    nv=np.zeros_like(v)
    for n in N: R,pos=Gm[n]; nv+=w[:,[IX[n]]]*((v-J[n])@R.T+pos)
    sc=2.15; nv*=sc; zmin=nv[:,2].min(); nv[:,2]-=zmin; G={}
    for n in N: G[n]=np.eye(4); G[n][:3,:3]=R0[n][:3,:3]; G[n][:3,3]=Gm[n][1]*sc-[0,0,zmin] if n!='root' else 0
    for x,q in zip(ob.data.vertices,nv): x.co=q
    for md in list(ob.modifiers): ob.modifiers.remove(md)
    ob.parent=None; ob.matrix_world=Matrix(); bpy.context.view_layer.update(); d=ob.modifiers.new('d','DECIMATE'); d.ratio=.36; bpy.context.view_layer.objects.active=ob; ob.data.shape_key_clear() if ob.data.shape_keys else None; bpy.ops.object.modifier_apply(modifier='d')
    from scipy.spatial import cKDTree; co=np.array([ob.matrix_world@x.co for x in ob.data.vertices]); dd,ii=cKDTree(nv).query(co,k=3); a_=1/np.maximum(dd,1e-5); a_/=a_.sum(1,keepdims=True); w2=np.einsum('vk,vkb->vb',a_,w[ii]); 
    for x,q in zip(ob.data.vertices,co): x.co=q
    ob.matrix_world=Matrix(); d_=SRC+'opengameart-3d-art-2/horror-monster-0/horror_monster_fbx/'; L=lambda f:np.asarray(Image.open(d_+f).convert('RGB').resize((2048,2048)),np.float32)/255
    c=L('Monster_baseMap.png'); mk=L('Monster_Default_MaskMap.png'); ma=np.asarray(Image.open(d_+'Monster_Default_MaskMap.png').convert('RGBA').resize((2048,2048)),np.float32)/255; l=c.mean(2,keepdims=True); c=(l+(c-l)*.30)*[.62,.60,.62]; orm=np.stack([mk[:,:,1],np.clip(1.15-ma[:,:,3]*.8,.42,1),mk[:,:,0]*0],2)
    par={n:P[n] for n in N}; write('gyokerevo',ob,N,par,G,w2,None,dict(C=c,N=L('Monster_normal.png'),ORM=orm),dict(hk=float(G['pelvis'][2,3]/R0['pelvis'][2,3])))
if __name__=='__main__':
    for n in ARG: MO[n]()
