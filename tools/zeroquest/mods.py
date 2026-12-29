import bpy,sys,glob,os; sys.path.insert(0,'/home/claude/art'); import rend
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
M=sorted(os.listdir('/home/claude/src/mod')); C=11; info=[]
for i,n in enumerate(M):
    g=glob.glob(f'/home/claude/src/mod/{n}/*.gltf')
    if not g: continue
    pre=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=g[0]); new=[o for o in bpy.data.objects if o not in pre]
    ms=[o for o in new if o.type=='MESH']; bpy.context.view_layer.update(); mn,mx=rend.bounds(ms); s=1.6/max(mx-mn); f=sum(len(o.data.polygons) for o in ms); info.append(f"{i}:{n} {f} {tuple(round(x,1) for x in mx-mn)}")
    e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e)
    for o in new:
        if o.parent is None: o.parent=e
    c=(mn+mx)/2; e.scale=(s,)*3; e.location=Vector(((i%C)*1.9,0,-(i//C)*1.9))-c*s
print('\n'.join(info))
rend.setup(C*150,((len(M)-1)//C+1)*150,8); rend.shot('/tmp/mods.png',az=25,el=0,fill=1.0)
