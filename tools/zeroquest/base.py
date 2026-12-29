# Kanonikus csontváz (UAL2 orientációk) + emberi alaptest T-pózban, saját súlyokkal → /home/claude/art/base.pkl
import bpy,glob,pickle,numpy as np,mathutils
SRC='/home/claude/src/'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glob.glob(SRC+'opengameart-quaternius-3d-art-2/**/UAL2_Standard.glb',recursive=True)[0])
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
MAP={'root':'root','pelvis':'pelvis','spine_01':'sp1','spine_02':'sp2','spine_03':'sp3','neck_01':'neck','Head':'head'}
for s in 'lr':
    S=s.upper()
    MAP.update({f'clavicle_{s}':'clav'+S,f'upperarm_{s}':'uarm'+S,f'lowerarm_{s}':'larm'+S,f'hand_{s}':'hand'+S,f'middle_01_{s}':'fa'+S,f'middle_02_{s}':'fb'+S,f'thumb_01_{s}':'ta'+S,f'thumb_02_{s}':'tb'+S,f'thigh_{s}':'thigh'+S,f'calf_{s}':'calf'+S,f'foot_{s}':'foot'+S,f'ball_{s}':'ball'+S})
order=[b.name for b in arm.data.bones if b.name in MAP]
names=[MAP[n] for n in order]; W=np.array(arm.matrix_world)
rest={MAP[n]:np.array(arm.matrix_world@arm.data.bones[n].matrix_local) for n in order}
def par(n):
    p=arm.data.bones[n].parent
    while p and p.name not in MAP: p=p.parent
    return MAP[p.name] if p else None
parent={MAP[n]:par(n) for n in order}
head={n:rest[n][:3,3] for n in names}
end={'pelvis':head['sp1'],'sp1':head['sp2'],'sp2':head['sp3'],'sp3':head['neck'],'neck':head['head'],'head':head['head']+[0,0,.26]}
for S in 'LR':
    x=1 if S=='L' else -1
    end.update({'clav'+S:head['uarm'+S],'uarm'+S:head['larm'+S],'larm'+S:head['hand'+S],'hand'+S:head['fa'+S],'fa'+S:head['fb'+S],'fb'+S:head['fb'+S]+[.075*x,0,0],'ta'+S:head['tb'+S],'tb'+S:head['tb'+S]+[.045*x,-.05,-.025],'thigh'+S:head['calf'+S],'calf'+S:head['foot'+S],'foot'+S:head['ball'+S],'ball'+S:head['ball'+S]+[0,-.08,0]})
# --- alaptestek
p=glob.glob(SRC+'opengameart-3d-art-17/**/Human Basemeshes.blend',recursive=True)[0]
with bpy.data.libraries.load(p) as (a,b): b.objects=['basemesh_male_rig','basemesh_male','basemesh_female_rig','basemesh_female']
for o in b.objects: bpy.context.scene.collection.objects.link(o)
bpy.context.view_layer.update()
def conv(kind):
    rig=bpy.data.objects[f'basemesh_{kind}_rig']; me=bpy.data.objects[f'basemesh_{kind}']
    B={x.name:(np.array(rig.matrix_world@x.head_local),np.array(rig.matrix_world@x.tail_local)) for x in rig.data.bones}
    for m in list(me.modifiers):
        if m.type=='ARMATURE': me.modifiers.remove(m)
    for m in me.modifiers:
        if m.type=='SUBSURF': m.levels=1; m.render_levels=1
    dg=bpy.context.evaluated_depsgraph_get(); ev=me.evaluated_get(dg); mm=ev.to_mesh(preserve_all_data_layers=True,depsgraph=dg)
    V=np.array([me.matrix_world@v.co for v in mm.vertices]); F=[tuple(p.vertices) for p in mm.polygons]
    uv=mm.uv_layers.active; UV=[[tuple(uv.data[i].uv) for i in p.loop_indices] for p in mm.polygons] if uv else None
    gn=[g.name for g in me.vertex_groups]; WG=np.zeros((len(V),len(gn)))
    for i,v in enumerate(mm.vertices):
        for g in v.groups: WG[i,g.group]=g.weight
    WG/=np.maximum(WG.sum(1,keepdims=True),1e-9)
    J=lambda n:B[n][0]
    mid=(J('thigh.L')+J('thigh.R'))/2
    seg={'hips':(mid,J('spine'),head['thighL']*[0,1,1],head['sp1']),'spine':(J('spine'),J('chest'),head['sp1'],head['sp2']),
         'chest':(J('chest'),J('neck'),head['sp2'],head['neck']),'neck':(J('neck'),J('head'),head['neck'],head['head']),'head':(J('head'),B['head'][1],head['head'],head['head']+(B['head'][1]-J('head'))*.98)}
    for S in 'LR':
        s='.'+S
        seg.update({'shoulder'+s:(J('shoulder'+s),J('upper_arm'+s),head['clav'+S],head['uarm'+S]),'upper_arm'+s:(J('upper_arm'+s),J('forearm'+s),head['uarm'+S],head['larm'+S]),'forearm'+s:(J('forearm'+s),J('hand'+s),head['larm'+S],head['hand'+S]),
          'thigh'+s:(J('thigh'+s),J('shin'+s),head['thigh'+S],head['calf'+S]),'shin'+s:(J('shin'+s),J('foot'+s),head['calf'+S],head['foot'+S])})
    def basis(d,up):
        d=d/np.linalg.norm(d); x=np.cross(up,d); x/=np.linalg.norm(x); return np.stack([x,d,np.cross(x,d)],1)
    def xf(a0,a1,b0,b1,upA,upB,k=None):
        A=basis(a1-a0,upA); C=basis(b1-b0,upB); s=np.linalg.norm(b1-b0)/np.linalg.norm(a1-a0); k=k or 1.0
        R=C@np.diag([k,s,k])@A.T; return R,b0-R@a0
    T={}
    Y=np.array([0,1.,0])
    for n,(a0,a1,b0,b1) in seg.items():
        if n in('hips','spine','chest','neck','head'):
            s=np.linalg.norm(b1-b0)/np.linalg.norm(a1-a0); s=min(s,1.1); R=np.diag([.97,1,s]); T[n]=(R,b0-R@a0)
        else: T[n]=xf(a0,a1,b0,b1,Y,Y)
    # kéz: az alkarral együtt fordul, de vízszintesen kinyújtva, tenyér lefelé
    for S in 'LR':
        s='.'+S; h0=J('hand'+s); k1=B['palm.02'+s][1]; x=1 if S=='L' else -1
        # tenyérsík: ujj irány d, hüvelyk irány t
        d=k1-h0; t=B['thumb.01'+s][0]-h0; n=np.cross(d,t); 
        A=np.stack([d/np.linalg.norm(d),0*d,n/np.linalg.norm(n)],1); A[:,1]=np.cross(A[:,2],A[:,0])
        td=np.array([x,0,0.]); tt=np.array([0,-1.,-.12]); tn=np.cross(td,tt); C=np.stack([td,0*td,tn/np.linalg.norm(tn)],1); C[:,1]=np.cross(C[:,2],C[:,0])
        R=C@A.T*1.0; TH=(R,head['hand'+S]-R@h0)
        for g in gn:
            if g.endswith(s) and (g.startswith(('hand','palm','thumb','f_'))): T[g]=TH
        # láb: lefelé álló talp, előre (−y)
        f0=J('foot'+s); f1=B['toe'+s][1]; d=(f1-f0)*[1,1,0]; a=np.arctan2(d[0],-d[1]); c,q=np.cos(-a),np.sin(-a); R=np.array([[c,-q,0],[q,c,0],[0,0,1]]); R=np.array([[np.cos(a),np.sin(a),0],[-np.sin(a),np.cos(a),0],[0,0,1]])
        dd=R@d; 
        if abs(dd[0])>1e-3: R=R.T
        t0=head['foot'+S]-R@f0; t0[2]=head['foot'+S][2]-f0[2]
        for g in ('foot'+s,'toe'+s,'heel'+s): T[g]=(R,t0)
    out=np.zeros_like(V)
    for j,g in enumerate(gn):
        if g in T: R,t=T[g]; out+=WG[:,j:j+1]*(V@R.T+t)
        elif WG[:,j].sum()>0: print('nincs',g)
    # súlyok → kanonikus
    w=np.zeros((len(V),len(names))); ix={n:i for i,n in enumerate(names)}
    def add(g,n,f=1): w[:,ix[n]]+=WG[:,gn.index(g)]*f if g in gn else 0
    add('hips','pelvis'); add('spine','sp1'); z=out[:,2]; k=np.clip((z-1.17)/.17,0,1); add('chest','sp2',1-k); add('chest','sp3',k); add('neck','neck'); add('head','head')
    for S in 'LR':
        s='.'+S
        for a,c in(('shoulder','clav'),('upper_arm','uarm'),('forearm','larm'),('hand','hand'),('thigh','thigh'),('shin','calf'),('foot','foot'),('heel','foot'),('toe','ball')): add(a+s,c+S)
        for q in('palm.01','palm.02','palm.03','palm.04'): add(q+s,'hand'+S)
        for f in('index','middle','ring','pinky'): add(f'f_{f}.01{s}','fa'+S); add(f'f_{f}.02{s}','fb'+S); add(f'f_{f}.03{s}','fb'+S)
        add('thumb.01'+s,'ta'+S); add('thumb.02'+s,'tb'+S); add('thumb.03'+s,'tb'+S)
    w/=np.maximum(w.sum(1,keepdims=True),1e-9); ev.to_mesh_clear()
    print(kind,len(V),out.min(0).round(3),out.max(0).round(3)); return dict(v=out,f=F,uv=UV,w=w)
D=dict(names=names,parent=parent,rest=rest,head=head,end=end,male=conv('male'),female=conv('female'))
pickle.dump(D,open('/home/claude/art/base.pkl','wb')); print(len(names),names)
