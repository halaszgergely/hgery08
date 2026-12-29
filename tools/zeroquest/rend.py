import bpy,math,mathutils
def setup(w=420,h=560,s=24):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=s; sc.cycles.use_denoising=False; sc.cycles.max_bounces=3
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.film_transparent=False
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.10,.11,.13,1); wd.node_tree.nodes['Background'].inputs[1].default_value=1.0
def bounds(objs):
    dg=bpy.context.evaluated_depsgraph_get(); mn=mathutils.Vector((1e9,)*3); mx=-mn
    for o in objs:
        e=o.evaluated_get(dg)
        for c in e.bound_box:
            v=e.matrix_world@mathutils.Vector(c); mn=mathutils.Vector(map(min,mn,v)); mx=mathutils.Vector(map(max,mx,v))
    return mn,mx
def shot(path,objs=None,az=30,el=8,fill=1.08,hide=(),b=None):
    sc=bpy.context.scene; objs=objs or [o for o in sc.objects if o.type=='MESH' and not o.hide_render]
    mn,mx=b or bounds(objs); c=(mn+mx)/2; r=(mx-mn).length/2
    for n in ('_cam','_k','_f','_r'):
        o=bpy.data.objects.get(n)
        if o: bpy.data.objects.remove(o)
    cd=bpy.data.cameras.new('_cam'); cam=bpy.data.objects.new('_cam',cd); sc.collection.objects.link(cam); cd.type='ORTHO'; cd.ortho_scale=(lambda w,h,X,Y: max(w,h*X/Y) if X>=Y else max(h,w*Y/X))(max(mx.x-mn.x,mx.y-mn.y) if b is None else mx.x-mn.x,mx.z-mn.z,sc.render.resolution_x,sc.render.resolution_y)*fill; cd.clip_end=r*40
    a,e=math.radians(az),math.radians(el); d=mathutils.Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
    cam.location=c+d*r*6; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); sc.camera=cam
    for n,az2,el2,en,col,sz in (('_k',az-45,45,3.2,(1,.93,.82),.2),('_f',az+60,15,.8,(.6,.75,1),.6),('_r',az+170,35,3.0,(.7,.82,1),.2)):
        l=bpy.data.lights.new(n,'SUN'); l.energy=en; l.color=col; l.angle=sz; lo=bpy.data.objects.new(n,l); sc.collection.objects.link(lo)
        a,e=math.radians(az2),math.radians(el2); lo.rotation_euler=mathutils.Vector((-math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),-math.sin(e))).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=path; bpy.ops.render.render(write_still=True)
