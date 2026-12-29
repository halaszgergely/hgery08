import bpy,sys,os; sys.path.insert(0,'/home/claude/art'); import rend
n,p=sys.argv[1],sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
if p.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=p)
elif p.endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=p)
else: bpy.ops.import_scene.gltf(filepath=p)
rx=sys.argv[3] if len(sys.argv)>3 else ''
import re
L=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.name.startswith(('Icosphere','bone_','Sphere','Plane')) and (not rx or re.search(rx,o.name))]
for o in bpy.context.scene.objects:
    if o not in L: o.hide_render=True
    else: o.hide_render=False
print('OBJ',[(o.name,len(o.data.vertices)) for o in L][:12])
rend.setup(360,460,12); rend.shot(f'/tmp/l_{n}.png',L)
