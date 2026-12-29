# tárgymodellek: Poly Haven (ritkítva) + saját készlet → adat/targyak.bin
import bpy,sys,os,glob,math,numpy as np; sys.path.insert(0,'/home/claude/art')
from PIL import Image; from vk import *; from epulet import *; from expclip import pack; import extex_l as X
SRC='/home/claude/src/mod/';O='/home/claude/zq/adat/tex/'; YUP=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
PH={ # név:(háromszög, méretszorzó, részek, fény, telítettség, szín)
'gothic_statue':(2800,1,None,.16,.3,(1,.98,.95)),'horse_statue_01':(2400,10,None,.09,.3,(1,.98,.95)),'Barrel_01':(700,1,None,.07,.6,(1,.93,.86)),'wine_barrel_01':(1000,1,None,.08,.6,(1,.93,.86)),'wooden_barrels_01':(1700,1,[0,1],.08,.6,(1,.93,.86)),
'wooden_crate_01':(700,1,None,.09,.6,(1,.93,.86)),'wooden_crate_02':(700,1,None,.09,.6,(1,.93,.86)),'wooden_table_02':(400,1,None,.09,.6,(1,.93,.86)),'boulder_01':(700,1,None,.12,.3,(1,.98,.96)),'namaqualand_boulder_04':(1100,1,None,.12,.3,(1,.98,.96)),
'rock_moss_set_01':(1500,1,[0,3],.10,.4,(1,.98,.95)),'tree_stump_01':(900,1,None,.08,.4,(1,.96,.9)),'dead_tree_trunk_02':(1300,1,None,.09,.4,(1,.96,.9)),'root_cluster_01':(2200,1,None,.08,.4,(1,.96,.9)),'fern_02':(700,1,[1],.05,.45,(1.1,.95,.75)),
'GothicCabinet_01':(1500,1,None,.06,.6,(1,.93,.86)),'GothicBed_01':(1600,1,None,.07,.5,(1,.93,.86)),'wooden_bookshelf_worn':(1100,1,None,.08,.6,(1,.93,.86)),'wooden_bucket_01':(500,1,[0],.08,.6,(1,.93,.86)),'marble_bust_01':(1000,1.6,None,.25,.2,(1,.98,.95)),'shrub_03':(1100,2.2,None,.05,.3,(1.1,.95,.8))}
M={}
def ph(n):
    tri,sc,parts,br,sat,tint=PH[n]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glob.glob(SRC+n+'/*.gltf')[0]); L=[o for o in bpy.data.objects if o.type=='MESH']
    L=[L[i] for i in parts] if parts else L; tot=sum(len(o.data.polygons) for o in L); V=[];N=[];U=[];F=[];o0=0; x0=0
    for q,o in enumerate(L):
        bpy.context.view_layer.objects.active=o; [setattr(x,'select_set',0) if 0 else x.select_set(x is o) for x in bpy.data.objects]
        r=min(1,tri/tot); o.data.shape_keys and o.shape_key_clear()
        if r<1: bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.object.mode_set(mode='OBJECT'); o.data.shade_smooth()
        if r<1: d=o.modifiers.new('d','DECIMATE'); d.ratio=r; bpy.ops.object.modifier_apply(modifier='d')
        me=o.data; me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,int); me.loops.foreach_get('vertex_index',vi); nn=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nn); nn=nn.reshape(-1,3); uv=np.empty(nl*2,np.float32); me.uv_layers.active.uv.foreach_get('vector',uv); uv=uv.reshape(-1,2); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); W=np.array(o.matrix_world); co=co@W[:3,:3].T+W[:3,3]; R_=W[:3,:3]/np.linalg.norm(W[:3,0]); nn=nn@R_.T
        t=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',t); k=np.c_[vi,np.round(nn*40).astype(int),np.round(uv*4096).astype(int)]; _,fi,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); v=co[vi[fi]]
        if n in('shrub_03',): v=v-[v[:,0].mean(),v[:,1].mean(),v[:,2].min()]+[.09*math.cos(q*2.4),.09*math.sin(q*2.4),0]
        V.append(v);N.append(nn[fi]);U.append(uv[fi]);F.append(inv.ravel()[t].reshape(-1,3)+o0);o0+=len(fi)
    N=[np.where(np.linalg.norm(q,axis=1,keepdims=True)<.5,[[0,0,1.]],q) for q in N]; V=np.concatenate(V)*sc; V-=[(V[:,0].min()+V[:,0].max())/2,(V[:,1].min()+V[:,1].max())/2,V[:,2].min()]; M[n]=[('ph_'+n,V,np.concatenate(N),np.concatenate(U),np.concatenate(F))]
    # textúra
    T=glob.glob(SRC+n+'/textures/*'); pk=lambda *k:next((f for q in k for f in T if q in os.path.basename(f).lower()),None); c=pk('_diff','_col'); al=pk('alpha','opacity','mask'); s=512 if tri<2000 else 768; im=Image.open(c); a=None
    if im.mode=='RGBA': a=np.asarray(im.resize((s,s)),np.float32)[:,:,3]/255
    if al: a=np.asarray(Image.open(al).convert('L').resize((s,s)),np.float32)/255
    if a is None and pk('.png') and Image.open(pk('.png')).mode=='RGBA': a=np.asarray(Image.open(pk('.png')).resize((s,s)),np.float32)[:,:,3]/255
    x=X.lin(X.L(c,s)); l=(x@[.2126,.7152,.0722])[:,:,None]; x=(l+(x-l)*sat)*np.array(tint); m_=(x@[.2126,.7152,.0722]); w=(a>.5) if a is not None else np.ones((s,s),bool); x*=br/max(1e-4,m_[w].mean()); x=X.srgb(np.clip(x,0,1)); 
    out=(np.dstack([x,a]) if a is not None else x); Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)).save(O+'ph_'+n+'_c.webp','WEBP',quality=74,method=6)
    nr=pk('nor_gl','nor'); arm=pk('_arm','rough'); Image.fromarray((X.L(nr,s)*255).astype(np.uint8)).save(O+'ph_'+n+'_n.webp','WEBP',quality=74,method=6); q=X.L(arm,256); q=np.dstack([q[:,:,0]*0+1,np.clip(q[:,:,1],.35,1),q[:,:,2]*0]); Image.fromarray((q*255).astype(np.uint8)).save(O+'ph_'+n+'_r.webp','WEBP',quality=60)
    print(n,len(M[n][0][4]),'alfa' if a is not None else '',[os.path.getsize(O+'ph_'+n+z)//1024 for z in('_c.webp','_n.webp')],flush=True)
def kit(n,f):
    w=Vil(); w.step=1.6; f(w); by={}
    for p in w.parts: by.setdefault(p[0],[]).append(p)
    out=[]
    for mt,L in by.items():
        o=0;V=[];N=[];U=[];F=[]
        for _,v,nn,u,ff,_z in L: V.append(v);N.append(np.where(np.linalg.norm(nn,axis=1,keepdims=True)<.5,[[0,0,1.]],nn));U.append(u);F.append(ff+o);o+=len(v)
        out.append((mt,np.concatenate(V),np.concatenate(N),np.concatenate(U),np.concatenate(F)))
    M[n]=out; print(n,sum(len(x[4]) for x in out),end='  ')
def harang(w): w.lathe('arany',(0,0,-1.5),[(.78,0),(.76,.06),(.60,.25),(.46,.65),(.42,1.0),(.33,1.2),(.1,1.28)],18); w.lathe('vas',(0,0,-1.5),[(.74,.02),(.55,.28),(.40,.9)],14,flip=True); w.lathe('vas',(0,0,-1.65),[(.02,0),(.13,.08),(.13,.18),(.03,.28),(.03,1.2)],8); w.beam('gerenda',(-2.3,0,-.1),(2.3,0,-.1),.26); w.box('vas',(0,0,-.16),(.4,.32,.2))
def ullo(w): w.lathe('gerenda',(0,0,0),[(.30,0),(.28,.5),(.01,.5)],10); w.box('vas',(0,0,.56),(.34,.26,.12)); w.box('vas',(0,0,.66),(.20,.14,.12)); w.box('vas',(0,0,.80),(.52,.20,.17)); w.lathe('vas',(0,0,0),[],1) if 0 else w.tubep('vas',[(.24,0,.80),(.48,0,.84)],lambda t:.085*(1-t)+.01,7); w.lathe('gerenda',(.8,.45,0),[(.26,0),(.30,.5),(.27,.5),(.25,.3)],9); w.lathe('hamu',(.8,.45,0),[(.27,.42),(.01,.42)],9,flip=False)
def test_(w): w.tubep('vaszon2',[(-.88,0,.12),(-.72,.02,.16),(-.45,0,.20),(0,.02,.22),(.35,0,.20),(.62,.01,.15),(.80,0,.18),(.92,0,.15)],lambda t:.06+.17*math.sin(min(1,t*1.15+.08)*math.pi)**.6,9,jit=.03); [w.tubep('gerenda',[(x+math.cos(a)*0,.215*math.cos(a),.2+.205*math.sin(a)) for a in lin(0,TAU,9)],.014,4) for x in(-.45,0,.38)]
def akaszt(w): w.beam('vaszon2',(0,0,0),(0,0,-1.35),.035); w.tubep('vaszon2',[(0,0,-1.3),(.02,.05,-1.52),(0,0,-1.75),(0,0,-2.2),(.02,0,-2.6),(0,.02,-3.1)],lambda t:[.07,.11,.13,.19,.17,.13,.10,.05][min(7,int(t*7.99))],8,jit=.02)
def lamp(w): w.box('vas',(0,0,-.36),(.17,.17,.02)); w.box('vas',(0,0,-.08),(.17,.17,.02)); w.lathe('vas',(0,0,-.07),[(.12,0),(.02,.09)],4,a0=.785,a1=TAU+.785); [w.beam('vas',(x*.07,y*.07,-.36),(x*.07,y*.07,-.08),.012) for x in(-1,1) for y in(-1,1)]; w.lathe('parazs',(0,0,-.34),[(.03,0),(.045,.07),(.02,.15),(.002,.2)],7)
def fav(sd,h,r,ag,lej=0): return lambda w: fa(w,(0,0,0),h,r,sd,ag,lej)
def csont_(w):
    g=R(4); [w.tubep('csont',[(g.uniform(-.5,.5),g.uniform(-.5,.5),.05+.05*k%3),(g.uniform(-.5,.5),g.uniform(-.5,.5),.08)],.028,5) for k in range(7)]; [w.lathe('csont',(x,y,z),[(.02,0),(.085,.05),(.11,.13),(.10,.2),(.05,.25),(.01,.26)],8) for x,y,z in((.1,.1,.03),(-.25,.2,.02),(.05,-.28,.02))]
def fuves(w): # keresztlapok a kopár fűcsomóhoz
    for k in range(3):
        a=k*math.pi/3; c,s_=math.cos(a)*.55,math.sin(a)*.55; P=np.array([[[-c,-s_,-.03],[-c*1.08,-s_*1.08,.62]],[[c,s_,-.03],[c*1.08,s_*1.08,.62]]]); w.patch('fucsomo',P,np.array([[[0,0],[0,1]],[[1,0],[1,1]]])*2.0)
        mt,V,N,U,F,o=w.parts[-1]; w.parts[-1]=(mt,V,np.tile([0,0,1.],(len(V),1)),U,F,o)
def fucsomo_tex():
    n='grass_medium_01'; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glob.glob(SRC+n+'/*.gltf')[0]); L=[o for o in bpy.data.objects if o.type=='MESH']; g=R(2); sc=bpy.context.scene
    for o in L: o.hide_render=True
    for k in range(46):
        o=L[int(g.integers(len(L)))].copy(); bpy.context.scene.collection.objects.link(o); o.hide_render=False; o.parent=None; o.location=(g.uniform(-.40,.40),g.uniform(-.1,.1),0); s=g.uniform(1.2,2.6)*(1.15-abs(o.location.x)); o.scale=(s*.8,s*.8,s*1.35); o.rotation_mode='XYZ'; o.rotation_euler=(0,0,g.uniform(0,6))
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.type='ORTHO'; cam.ortho_scale=1.1; co.location=(0,-5,.31); co.rotation_euler=(math.pi/2,0,0); sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.render.film_transparent=True; sc.render.resolution_x=768; sc.render.resolution_y=456; wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); sc.view_settings.view_transform='Standard'; sc.render.filepath='/tmp/fu.png'; sc.render.image_settings.color_mode='RGBA'; bpy.ops.render.render(write_still=True)
    im=np.asarray(Image.open('/tmp/fu.png').resize((512,256)),np.float32)/255; c=X.lin(im[:,:,:3]); l=(c@[.2126,.7152,.0722])[:,:,None]; c=(l+(c-l)*.25)*np.array([1.18,1.0,.72]); a=im[:,:,3]; c*=.075/max(1e-4,(c@[.21,.71,.07])[a>.5].mean()); 
    from scipy.ndimage import distance_transform_edt as dt; ix=dt(a<.4,return_indices=True)[1]; c=c[ix[0],ix[1]]; Image.fromarray((np.clip(np.dstack([X.srgb(np.clip(c,0,1)),np.clip(a*1.3,0,1)]),0,1)*255).astype(np.uint8)).save(O+'fucsomo_c.webp','WEBP',quality=80,exact=True)
if __name__=='__main__':
    for n in PH: ph(n)
    fucsomo_tex(); MS['fucsomo']=2.0; MS['vaszon2']=.8
    for n,f in dict(harang=harang,ullo=ullo,zsakolt_test=test_,akasztott=akaszt,lampas=lamp,csontok=csont_,fu=fuves,fa1=fav(3,10,.34,7),fa2=fav(8,12,.42,8,.15),fa3=fav(15,7.5,.26,6),fa4=fav(22,14,.5,9),fa5=fav(31,9,.36,6,.4),kopja1=lambda w:kopjafa(w,(0,0,0),0,1.7,1),kopja2=lambda w:kopjafa(w,(0,0,0),0,2.3,2),**{'sir%d'%k:(lambda w,k=k:sirko(w,(0,0,0),0,[0,2,3,7,11][k])) for k in range(5)}).items(): kit(n,f)
    ch={};B={k:[] for k in('p','n','u','i')}; cv=ci=0
    for n,L in M.items():
        ch[n]=[]
        for mt,V,N,U,F in L:
            V=V@YUP.T;N=N@YUP.T; mn=V.min(0);ex=max(1e-3,(V.max(0)-mn).max()); B['p'].append(np.round((V-mn)/ex*65535).astype(np.uint16)); B['n'].append(np.round(N*127).clip(-127,127).astype(np.int8)); B['u'].append(U.astype(np.float32)); B['i'].append(F.astype(np.uint16)); ch[n].append([mt,cv,len(V),ci,F.size]+[round(float(x),5) for x in(*mn,ex)]); cv+=len(V);ci+=F.size
    pack('/home/claude/zq/adat/targyak.bin',dict(m=ch),{k:np.concatenate(v).reshape(-1) for k,v in B.items()}); print('\nKÉSZ',os.path.getsize('/home/claude/zq/adat/targyak.bin')//1024,'KB')
