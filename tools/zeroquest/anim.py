import bpy,glob,pickle,json,gzip,numpy as np,mathutils,sys
SRC='/home/claude/src/'; D=pickle.load(open('/home/claude/art/base.pkl','rb')); N=D['names']; P=D['parent']
RT={n:D['rest'][n][:3,:3] for n in N}
UAL1=glob.glob(SRC+'opengameart-quaternius-3d-art-2/**/AnimationLibrary_Godot_Standard.glb',recursive=True)[0]
UAL2=glob.glob(SRC+'opengameart-quaternius-3d-art-2/**/UAL2_Standard.glb',recursive=True)[0]
SSB=SRC+'opengameart-3d-art-2/humanoid-soulslike-animations/playerstraightswordanimations.blend'
FWB=SRC+'opengameart-3d-art-2/humanoid-soulslike-animations/playerfistweaponanimations.blend'
def mapU2():
    m={'root':'root','pelvis':'pelvis','sp1':'spine_01','sp2':'spine_02','sp3':'spine_03','neck':'neck_01','head':'Head'}
    for s in'lr':
        S=s.upper(); m.update({'clav'+S:f'clavicle_{s}','uarm'+S:f'upperarm_{s}','larm'+S:f'lowerarm_{s}','hand'+S:f'hand_{s}','fa'+S:f'middle_01_{s}','fb'+S:f'middle_02_{s}','ta'+S:f'thumb_01_{s}','tb'+S:f'thumb_02_{s}','thigh'+S:f'thigh_{s}','calf'+S:f'calf_{s}','foot'+S:f'foot_{s}','ball'+S:f'ball_{s}'})
    return m
def mapU1():
    m={'root':'root','pelvis':'DEF-hips','sp1':'DEF-spine.001','sp2':'DEF-spine.002','sp3':'DEF-spine.003','neck':'DEF-neck','head':'DEF-head'}
    for S in'LR': m.update({'clav'+S:'DEF-shoulder.'+S,'uarm'+S:'DEF-upper_arm.'+S,'larm'+S:'DEF-forearm.'+S,'hand'+S:'DEF-hand.'+S,'fa'+S:'DEF-f_middle.01.'+S,'fb'+S:'DEF-f_middle.02.'+S,'ta'+S:'DEF-thumb.01.'+S,'tb'+S:'DEF-thumb.02.'+S,'thigh'+S:'DEF-thigh.'+S,'calf'+S:'DEF-shin.'+S,'foot'+S:'DEF-foot.'+S,'ball'+S:'DEF-toe.'+S})
    return m
def mapSS():
    m={'root':'Root','pelvis':'spine','sp1':'spine.001','sp2':'spine.002','sp3':'spine.003','neck':'spine.004','head':'spine.006'}
    for S in'LR': m.update({'clav'+S:'shoulder.'+S,'uarm'+S:'upper_arm.'+S,'larm'+S:'forearm.'+S,'hand'+S:'hand.'+S,'fa'+S:'Palm.'+S+'.001','fb'+S:'Palm.'+S+'.002','ta'+S:'Thumb.'+S+'.001','tb'+S:'Thumb.'+S+'.002','thigh'+S:'thigh.'+S,'calf'+S:'shin.'+S,'foot'+S:'foot.'+S,'ball'+S:'toe.'+S})
    return m
def load(p):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if p.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=p)
    else: bpy.ops.import_scene.gltf(filepath=p)
    return [o for o in bpy.data.objects if o.type=='ARMATURE'][0]
def setact(a,act):
    if not a.animation_data: a.animation_data_create()
    for t in a.animation_data.nla_tracks: t.mute=True
    a.animation_data.action=act
    if act.slots: a.animation_data.action_slot=act.slots[0]
def grab(path,mp,want,flip=False):
    a=load(path); sc=bpy.context.scene; out={}; W=np.array(a.matrix_world); Wr=W[:3,:3]/np.linalg.norm(W[:3,0]); s0=np.linalg.norm(W[:3,0])
    src={n:np.array(a.data.bones[b].matrix_local)[:3,:3] for n,b in mp.items() if b in a.data.bones}
    hp=(W@np.append(np.array(a.data.bones[mp['pelvis']].head_local),1))[:3]; ank=(W@np.append(np.array(a.data.bones[mp['footL']].head_local),1))[2]
    thz=(W@np.append(np.array(a.data.bones[mp['thighL']].head_local),1))[2]
    k=(D['head']['thighL'][2]-D['head']['footL'][2])/(thz-ank)
    AL={n:np.eye(3) for n in N}
    for S in'LR':
        for n,c in(('uarm','larm'),('larm','hand'),('thigh','calf'),('calf','foot')):
            ds=Wr@(np.array(a.data.bones[mp[c+S]].head_local)-np.array(a.data.bones[mp[n+S]].head_local)); dt=D['head'][c+S]-D['head'][n+S]
            AL[n+S]=np.array(mathutils.Vector(dt).rotation_difference(mathutils.Vector(ds)).to_matrix())
        AL['hand'+S]=AL['larm'+S]
    for name,(act,step) in want.items():
        A=bpy.data.actions.get(act)
        if not A: print('HIÁNYZIK',act); continue
        setact(a,A); f0,f1=map(int,A.frame_range); fr=list(range(f0,f1+1,step)); 
        if fr[-1]!=f1: fr.append(f1)
        Q=[];POS=[]
        for f in fr:
            sc.frame_set(f); G={}
            for n in N:
                b=a.pose.bones.get(mp.get(n,''))
                if b is None or n=='root': G[n]=RT[n]; continue
                M=Wr@np.array(b.matrix)[:3,:3]; M/=np.linalg.norm(M,axis=0)
                G[n]=M@np.linalg.inv(Wr@src[n])@AL[n]@RT[n]
            q=[]
            for n in N:
                L=G[n] if P[n] is None else G[P[n]].T@G[n]
                qq=mathutils.Matrix(L.tolist()).to_quaternion(); qq.normalize(); q.append([qq.x,qq.y,qq.z,qq.w])
            Q.append(q); h=(W@np.append(np.array(a.pose.bones[mp['pelvis']].head),1))[:3]; POS.append((h-hp)*k)
        Q=np.array(Q); 
        for i in range(1,len(Q)):
            sg=np.sign((Q[i]*Q[i-1]).sum(1)); sg[sg==0]=1; Q[i]*=sg[:,None]
        out[name]=dict(q=Q.astype(np.float32),p=np.array(POS,dtype=np.float32),fps=sc.render.fps/step if path.endswith('.blend') else sc.render.fps/step)
    return out
