import bpy,sys; sys.path.insert(0,'/home/claude/art'); import rend,re
n,p,rx=sys.argv[1],sys.argv[2],(sys.argv[3] if len(sys.argv)>3 else '')
bpy.ops.wm.read_factory_settings(use_empty=True)
if p.endswith(('.blend')):
    with bpy.data.libraries.load(p) as (a,b): b.objects=a.objects
    for o in b.objects:
        if o: bpy.context.scene.collection.objects.link(o)
elif p.lower().endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=p)
elif p.endswith('.dae'): print('dae'); sys.exit()
else: bpy.ops.import_scene.gltf(filepath=p)
L=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.name.startswith(('Icosphere','bone_','Sphere','Plane','Cylinder','Cube')) and (not rx or re.search(rx,o.name))]
for o in bpy.context.scene.objects: o.hide_render=o not in L; 
for o in L: o.hide_viewport=False
bpy.context.view_layer.update()
print('OBJ',[(o.name,len(o.data.vertices),[round(x,1) for x in o.dimensions]) for o in L][:10],'ACT',[(a.name,int(a.frame_range[1])) for a in bpy.data.actions][:20],'BONES',[len(a.bones) for a in bpy.data.armatures])
rend.setup(360,460,12); rend.shot(f'/tmp/l_{n}.png',L)
