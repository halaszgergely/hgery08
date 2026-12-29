# ruhák sütése és kivitele: export.py név… → /home/claude/art/out/<név>.{bin.gz,_c.webp,_n.webp,_r.webp}
import bpy,sys,json,gzip,os,time; sys.path.insert(0,'/home/claude/art'); import mat; from costume import *; from prev import build,objs
from PIL import Image
OUT='/home/claude/art/out/'; os.makedirs(OUT,exist_ok=True)
CPN=['cpA1','cpA2','cpA3','cpB1','cpB2','cpB3']; ALL=N+CPN
YUP=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
def cape_rest(z0=1.45,z1=.12,depth=.30):
    R={}
    for c,sx in(('A',.17),('B',-.17)):
        p=[np.array([sx*(1+.9*(k/3)**.7),.14+.05+depth*(k/3)**1.3*.55,z0-(z0-z1)*k/3]) for k in range(4)]; p[0][1]=.13
        for k in range(3):
            d=p[k+1]-p[k]; d/=np.linalg.norm(d); x=np.array([1.,0,0]); x-=d*(x@d); x/=np.linalg.norm(x); M=np.eye(4); M[:3,0]=x;M[:3,1]=d;M[:3,2]=np.cross(x,d);M[:3,3]=p[k]; R[f'cp{c}{k+1}']=M
    return R
CR=cape_rest(); RESTW={**R0,**CR}; PAR={**P,'cpA1':'sp3','cpA2':'cpA1','cpA3':'cpA2','cpB1':'sp3','cpB2':'cpB1','cpB3':'cpB2'}
def pack(path,head,arrs):
    off=0;bl=[];head=dict(head);head['buf']={}
    for k,a in arrs.items():
        a=np.ascontiguousarray(a); b=a.tobytes(); pad=(-len(b))%4; head['buf'][k]=[str(a.dtype),off,int(a.size)]; bl.append(b+b'\0'*pad); off+=len(b)+pad
    h=json.dumps(head,separators=(',',':'),ensure_ascii=False).encode(); h+=b' '*((-len(h))%4)
    with gzip.GzipFile(path,'wb',9,mtime=0) as f: f.write(np.array([len(h)],'<u4').tobytes()+h+b''.join(bl))
def oct(n):
    n=n/np.maximum(np.abs(n).sum(1,keepdims=True),1e-9); x=n[:,:2].copy(); m=n[:,2]<0; x[m]=((1-np.abs(n[m][:,[1,0]]))*np.where(n[m][:,:2]>=0,1,-1)); return np.clip(np.round(x*127),-127,127).astype(np.int8)
def bake(ob,name,size):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.use_denoising=False; sc.render.bake.margin=6; sc.render.bake.use_selected_to_active=False
    if not sc.world: sc.world=bpy.data.worlds.new('w')
    bpy.context.view_layer.objects.active=ob; ob.select_set(True); mats=[m for m in ob.data.materials]
    img={}
    def run(kind,typ,cs,spp):
        im=bpy.data.images.new(name+kind,size,size,alpha=False,float_buffer=False); im.colorspace_settings.name=cs
        for m in mats:
            nt=m.node_tree; n=nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); n.name='BAKE'; n.image=im; nt.nodes.active=n; mat.mode(m,'BS' if typ in('NORMAL','AO') else kind)
        _t=time.time(); sc.cycles.samples=spp; bpy.ops.object.bake(type=typ,**({'normal_space':'TANGENT'} if typ=='NORMAL' else {})); a=np.empty(size*size*4,np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); print('PASS',kind,round(time.time()-_t,1),flush=True); return a.reshape(size,size,4)[::-1,:,:3]
    img['C']=run('C','EMIT','sRGB',8); img['E']=run('E','EMIT','sRGB',1) if any(m.name[2:] in mat.EM for m in mats) else None
    R=run('R','EMIT','Non-Color',5)[:,:,0]; M=run('M','EMIT','Non-Color',4)[:,:,0]; A=run('A','AO','Non-Color',12)[:,:,0]; img['N']=run('N','NORMAL','Non-Color',4)
    img['ORM']=np.stack([A,R,M],2); return img
def save(a,p,q=86): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(p,'WEBP',quality=q,method=6)
def export(name,size=1024):
    t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); o=build(name); L=objs(o)
    W=[];S=[]
    slots=[]
    for p in o.p:
        if p['slot'] not in slots: slots.append(p['slot'])
    for p,ob in zip(o.p,L):
        w=np.c_[p['w'],np.zeros((len(p['w']),6))]
        if 'cape' in p:
            t,s=p['cape'].T; k=np.clip(t*3.0,0,3); w[:]=0; cb=np.clip(.5+s*.5,0,1) # s>0 → +x = A oszlop
            for q in range(4):
                e=np.clip(1-np.abs(k-.5*0-q),0,1) if q else np.clip(1-k,0,1)
                if q==0: w[:,ALL.index('sp3')]+=e
                else: w[:,ALL.index(f'cpA{q}')]+=e*cb; w[:,ALL.index(f'cpB{q}')]+=e*(1-cb)
        W.append(w); at=ob.data.attributes.new('slot','INT','FACE'); at.data.foreach_set('value',np.full(len(ob.data.polygons),slots.index(p['slot'])))
        vi=ob.data.attributes.new('vi','INT','POINT'); vi.data.foreach_set('value',np.arange(len(p['v']))+sum(len(x) for x in W[:-1]))
        for m in list(ob.modifiers): bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier=m.name)
    W=np.vstack(W)
    for ob in L: ob.select_set(True)
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); ob=L[0]; me=ob.data
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.0025,area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT')
    img=bake(ob,name,size)
    q=88; save(img['C'],OUT+name+'_c.webp',84); save(img['N'],OUT+name+'_n.webp',88); save(img['ORM'],OUT+name+'_r.webp',80)
    if img['E'] is not None:
        e=img['E']; Image.fromarray((np.clip(e,0,1)*255).astype(np.uint8)).resize((size//2,size//2)).save(OUT+name+'_e.webp','WEBP',quality=80)
    me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',vi); nn=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nn); nn=nn.reshape(-1,3); uv=np.empty(nl*2,np.float32); me.uv_layers.active.uv.foreach_get('vector',uv); uv=uv.reshape(-1,2)
    co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); src=np.empty(len(me.vertices),np.int32); me.attributes['vi'].data.foreach_get('value',src)
    sl=np.empty(len(me.polygons),np.int32); me.attributes['slot'].data.foreach_get('value',sl)
    tl=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',tl); tp=np.empty(len(me.loop_triangles),np.int32); me.loop_triangles.foreach_get('polygon_index',tp); ts=sl[tp]
    key=np.c_[vi,np.round(nn*60).astype(np.int32),np.round(uv*8192).astype(np.int32)]; u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    order=np.argsort(ts,kind='stable'); T=inv[tl].reshape(-1,3)[order]; grp=[]; 
    for i,s in enumerate(slots): c=int((ts==i).sum()); a=int((ts<i).sum()); grp.append([s,a*3,c*3])
    vv=co[vi[first]]@YUP.T; no=nn[first]@YUP.T; w=W[src[vi[first]]]; top=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,top,1); ww/=ww.sum(1,keepdims=True); wb=np.round(ww*255).astype(int); wb[:,0]+=255-wb.sum(1)
    mn,mx=vv.min(0),vv.max(0); ext=(mx-mn).max(); pq=np.round((vv-mn)/ext*65535).astype(np.uint16); uq=np.clip(np.round(uv[first]*[1,1]*65535),0,65535).astype(np.uint16); uq[:,1]=65535-uq[:,1]
    bones=[[n,ALL.index(PAR[n]) if PAR[n] else -1]+[round(float(x),5) for x in (np.linalg.inv(RESTW[PAR[n]])@RESTW[n] if PAR[n] else np.block([[YUP,np.zeros((3,1))],[np.zeros((1,3)),np.ones((1,1))]])@RESTW[n])[:3].ravel()] for n in ALL]
    pack(OUT+name+'.bin',dict(name=name,mn=[float(x) for x in mn],ext=float(ext),groups=grp,bones=bones,em=img['E'] is not None),dict(pos=pq,nor=oct(no),uv=uq,si=top.astype(np.uint8),sw=wb.astype(np.uint8),idx=(T.astype(np.uint16) if len(first)<65536 else T.astype(np.uint32))))
    print('KÉSZ',name,'v',len(first),'t',len(T),slots,round(time.time()-t0),'s',[os.path.getsize(OUT+f)//1024 for f in sorted(os.listdir(OUT)) if f.startswith((name+'.',name+'_'))],flush=True)
if __name__=='__main__':
    for n in sys.argv[1:]: 
        a=n.split(':'); export(a[0],int(a[1]) if len(a)>1 else 1024)
