import sys; sys.path.insert(0,'/home/claude/art'); from anim import *
A={}
A.update(grab(UAL1,mapU1(),{k:(v,1) for k,v in dict(death2='Death01',fix='Fixing_Kneeling',talk='Idle_Talking_Loop',torch='Idle_Torch_Loop',interact='Interact',jog='Jog_Fwd_Loop',land='Jump_Land',fall='Jump_Loop',jump='Jump_Start',pickup='PickUp_Table',push='Push_Loop',roll='Roll',spIn='Spell_Simple_Enter',spIdle='Spell_Simple_Idle_Loop',spShoot='Spell_Simple_Shoot',spOut='Spell_Simple_Exit',walk='Walk_Loop',walkFormal='Walk_Formal_Loop',crouch='Crouch_Idle_Loop',crouchF='Crouch_Fwd_Loop',punch='Punch_Cross',jab='Punch_Jab',idle0='Idle_Loop').items()}))
A.update(grab(UAL2,mapU2(),{k:(v,1) for k,v in dict(chest='Chest_Open',climb='ClimbUp_1m_RM',drink='Consume',plant='Farm_PlantSeed',knock='Hit_Knockback',fold='Idle_FoldArms_Loop',lantern='Idle_Lantern_Loop',no='Idle_No_Loop',rail='Idle_Rail_Loop',guardBreak='Idle_Shield_Break',guard='Idle_Shield_Loop',getup='LayToIdle',throw='OverhandThrow',shieldBash='Shield_OneShot',shieldDash='Shield_Dash_RM',block1h='Sword_Block',dash='Sword_Dash_RM',swA='Sword_Regular_A',swAr='Sword_Regular_A_Rec',swB='Sword_Regular_B',swBr='Sword_Regular_B_Rec',swC='Sword_Regular_C',chop='TreeChopping_Loop',yes='Yes',zIdle='Zombie_Idle_Loop',zAtk='Zombie_Scratch',zWalk='Zombie_Walk_Fwd_Loop',harvest='Farm_Harvest',slideS='Slide_Start').items()}))
ss={}
for d in 'F B L R FL FR BL BR'.split(): ss['w'+d]=('Walk_'+d,2); ss['tw'+d]=('Walk_'+d+'_SS_TH',2)
ss.update(idle=('Idle',4),idle2h=('Idle_SS_TH',4),sprint=('Sprint',2),sprint2h=('Sprint_SS_TH',2),death=('Death',2),
 hitF=('DamageReact_M_F1',1),hitF2=('DamageReact_M_F2',1),hitB=('DamageReact_M_B1',1),hitL=('DamageReact_M_L1',1),hitR=('DamageReact_M_R1',1),flinch=('DamageReact_L_F',1),swapR=('WeaponSwap.R',2))
for a,b in(('m','Main'),('t','TH'),('d','DW')):
    for k,v in(('L1','Light_Attack_01'),('L2','Light_Attack_02'),('L3','Light_Attack_03'),('Cs','Charge01_Start'),('Cc','Charge01_Charge'),('Ch','Charge01_Heavy'),('CH','Charge01_Charged'),('Ds','Charge02_Start'),('Dc','Charge02_Charge'),('Dh','Charge02_Heavy'),('DH','Charge02_Charged'),('Ro','Roll_Attack'),('Ru','Run_Attack')):
        if a=='t' and k=='L3': continue
        ss[a+k]=(f'SS_{b}_{v}',2)
ss['oL1']=('SS_Off_Light_Attack_01',2)
A.update(grab(SSB,mapSS(),ss))
A.update(grab(FWB,mapSS(),dict(fL1=('FW_DW_LightAttack01',2),fL2=('FW_DW_LightAttack02',2),fL3=('FW_DW_LightAttack03',2),fRu=('FW_DW_Run_Attack',2),fDh=('FW_DW_Charge02_Heavy',2),fCh=('FW_DW_Charge01_Heavy',2))))
pickle.dump(A,open('clips.pkl','wb')); print(len(A), sum(v['q'].size*2+v['p'].size*2 for v in A.values())/1e6,'MB')
# kard a kézben (SS): a penge iránya a kanonikus kéz terében
a=load(SSB); setact(a,bpy.data.actions['Idle']); bpy.context.scene.frame_set(10); bpy.context.view_layer.update()
mp=mapSS()
for S,nm in(('R','Longsword'),('L','Longsword.001')):
    o=bpy.data.objects[nm]; dg=bpy.context.evaluated_depsgraph_get(); m=np.array(o.evaluated_get(dg).matrix_world); hm=np.array(a.pose.bones['hand.'+S].matrix)[:3,:3]
    V=np.array([v.co for v in o.data.vertices]); print(nm,V.min(0),V.max(0))
    G=hm@np.linalg.inv(np.array(a.data.bones['hand.'+S].matrix_local)[:3,:3])@RT['hand'+S]
    for ax in range(3): print(' tengely',ax,'kéz-térben',(G.T@(m[:3,ax]/np.linalg.norm(m[:3,ax]))).round(2))
    o0=m[:3,3]-np.array(a.pose.bones['hand.'+S].head); print(' eltolás kéz-térben',(G.T@o0).round(3)*.52)
