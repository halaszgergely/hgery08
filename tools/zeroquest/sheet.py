import bpy,sys; sys.path.insert(0,'/home/claude/art'); import rend; from pose import *
A=pickle.load(open('/home/claude/art/clips.pkl','rb'))
def me(name,v,f,col=(.6,.55,.5)):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(x) for x in v],[],[tuple(x) for x in f]); m.shade_smooth(); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o)
    mt=bpy.data.materials.new(name); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(*col,1); m.materials.append(mt); return o
def sword(G,S,L=1.1):
    h=G[IX['hand'+S]]; b=np.array([[x,.08+y,z] for x in(-.01,.01) for y in(-.03,.03) for z in(-.12,L)]); v=(h[:3,:3]@b.T).T+h[:3,3]
    return v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); L=sys.argv[2].split(','); K=int(sys.argv[3]) if len(sys.argv)>3 else 7; two='D' in (sys.argv[4] if len(sys.argv)>4 else '')
    B=D['male']; 
    for r,c in enumerate(L):
        a=A[c]; n=len(a['q'])
        for k in range(K):
            i=round(k*(n-1)/(K-1)); G=world(a['q'][i],a['p'][i]); v=skin(B['v'],B['w'],G)+[k*1.9,0,-r*2.3]; me('b',v,B['f'])
            s,f=sword(G,'R'); me('s',s+[k*1.9,0,-r*2.3],f,(.8,.2,.1))
            if two: s,f=sword(G,'L'); me('s',s+[k*1.9,0,-r*2.3],f,(.1,.2,.8))
    rend.setup(K*170,len(L)*200,6); rend.shot(sys.argv[1],az=float(sys.argv[5]) if len(sys.argv)>5 else 35,el=6,fill=1.0)
