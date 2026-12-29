import bpy,sys; sys.path.insert(0,'/home/claude/art'); import rend,mat; from costume import *; from pose import *
CL=pickle.load(open('/home/claude/art/clips.pkl','rb'))
def build(name):
    c=C[name]; o=Out(); c['fn'](o); return o
def objs(o,G=None,off=(0,0,0),sc=1,nm='o'):
    L=[]
    for k,p in enumerate(o.p):
        v=p['v'] if G is None else skin(p['v'],p['w'],G); v=v*sc+np.array(off)
        if G is not None and 'cape' in p: pass
        m=bpy.data.meshes.new(nm); m.from_pydata([tuple(x) for x in v],[],p['f']); m.materials.append(mat.make(p['mat'])); m.shade_smooth()
        ob=bpy.data.objects.new(nm,m); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
        try: bpy.ops.object.shade_auto_smooth(angle=math.radians(p['sm']))
        except Exception as e: m.set_sharp_from_angle(angle=math.radians(p['sm']))
        ob.select_set(False); L.append(ob)
    return L
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); names=sys.argv[2].split(','); views=[float(x) for x in (sys.argv[3] if len(sys.argv)>3 else '25,155').split(',')]; clip=(sys.argv[4] if len(sys.argv)>4 else 'idle:0').split(':')
    n=0;tris=[]
    for nm in names:
        o=build(nm); tris.append((nm,sum(len(f)-2 for p in o.p for f in p['f'])))
        a=CL[clip[0]]; i=int(float(clip[1])*(len(a['q'])-1)); G=world(a['q'][i],a['p'][i])
        for az in views:
            r=math.radians(-az); R=np.array([[math.cos(r),-math.sin(r),0],[math.sin(r),math.cos(r),0],[0,0,1]])
            for ob in objs(o,G,(0,0,0)):
                me=ob.data; co=np.array([v.co for v in me.vertices])@R.T+[n*1.45,0,0]; me.vertices.foreach_set('co',co.ravel()); me.update()
            n+=1
    print('TRI',tris); rend.setup(int(sys.argv[5]) if len(sys.argv)>5 else 380*n,620,24)
    Z=float(sys.argv[6]) if len(sys.argv)>6 else 0
    if Z: rend.setup(n*300,420,24)
    b=(Vector((-.6,-.5,Z-.45)),Vector((n*1.45-.85,.5,Z+.45))) if Z else (Vector((-.72,-.5,-.05)),Vector((n*1.45-.73,.5,2.2))); rend.shot(sys.argv[1],az=0,el=5,fill=1.0,b=b)
