import bpy,os,glob,math
T='/home/claude/src/tex/'
def tx(n,k):
    for f in sorted(glob.glob(T+n+'/*')):
        b=os.path.basename(f).lower()
        if {'c':('_diff_','_color'),'n':('_nor_gl','normalgl'),'r':('_rough_','_roughness'),'m':('metalness',),'a':('_ao_','ambientocclusion')}[k][0] in b or {'c':'_color','n':'normalgl','r':'_roughness','m':'metalness','a':'ambientocclusion'}[k] in b:
            if b.endswith(('.jpg','.png')): return f
# név: (textúra, méret m, szín szorzó, telítettség, fényerő, érdesség (szorzó,eltolás), fém, normál-erő, élkopás szín/erő, piszok)
S={
 'steel':('rusty_metal_04',.9,(.62,.64,.68),.25,1.0,(.55,.12),1,.35,((.75,.77,.8),.8),.75),
 'silver':('rust_coarse_01',.6,(.78,.80,.84),.05,1.9,(.45,.08),1,.3,((.95,.96,1),.7),.7),
 'black':('rust_coarse_01',.7,(.20,.20,.22),.35,1.1,(.6,.16),1,.4,((.42,.42,.44),.7),.7),
 'rust':('rusty_metal_05',.8,(.75,.62,.55),.7,.9,(.9,.05),.75,.6,((.5,.45,.42),.4),.8),
 'gold':('rust_coarse_01',.6,(1.0,.70,.30),.5,1.9,(.5,.12),1,.35,((1,.82,.5),.8),.8),
 'mail':('Chainmail004',.16,(.42,.42,.45),.3,1.0,(.8,.1),1,1.0,None,.6),
 'leather':('fabric_leather_01',.5,(.55,.45,.40),.7,.8,(1,.05),0,.8,((.40,.30,.22),.5),.7),
 'leatherB':('Leather030',.35,(.30,.27,.26),.5,.9,(1,.1),0,.8,((.3,.26,.22),.4),.7),
 'linen':('rough_linen',.35,(.62,.55,.44),0,.62,(1,.0),0,.5,None,.8),
 'cloth':('Fabric066',.3,(.30,.27,.25),.3,.8,(1,.05),0,.35,None,.8),
 'clothB':('Fabric066',.3,(.10,.10,.12),.2,.9,(1,.05),0,.35,None,.8),
 'clothR':('Fabric066',.3,(.34,.07,.06),.8,.8,(1,.05),0,.35,None,.85),
 'clothW':('Fabric066',.3,(.80,.77,.70),.25,.85,(1,.0),0,.35,None,.85),
 'clothG':('Fabric066',.3,(.16,.19,.13),.5,.8,(1,.05),0,.35,None,.85),
 'fur':('Fabric045',.5,(.22,.17,.13),.5,.8,(1,.15),0,1.6,None,.9),
 'wood':('dark_wooden_planks',.7,(.7,.6,.5),.7,.8,(1,.0),0,.8,((.35,.26,.18),.3),.7),
 'bone':('marble_cliff_03',.6,(.80,.72,.58),.4,.9,(.9,.1),0,.5,((.85,.8,.68),.4),.9),
 'skin':('brown_mud_dry',.9,(.62,.52,.46),.45,1.35,(.55,.32),0,.45,None,.85),
 'skinP':('marble_cliff_03',.8,(.66,.64,.62),.2,.85,(.5,.35),0,.3,None,.8),
 'stone':('stone_block_wall',.8,(.62,.60,.58),.2,1.6,(1,.05),0,.7,((.6,.58,.55),.4),.9),
 'dark':('Fabric066',.4,(.02,.02,.022),.0,.5,(1,.3),0,.3,None,.2),
 'bark':('tree_bark_03',.6,(.55,.5,.45),.4,.8,(1,.0),0,1.2,None,.9),
}
OV={}
def over(name,base,color=None,normal=None,mix=1.0,gain=2.0,tint=(1,1,1),ns=1.0): S[name]=S[base]; OV[name]=(color,normal,mix,gain,tint,ns)
EM={'ember':((1,.25,.03),1.0),'eye':((1,.55,.2),1.0),'pale':((.6,.8,1),1.0),'red':((1,.05,.02),1.0)}
def make(name):
    m=bpy.data.materials.get('Z_'+name)
    if m: return m
    m=bpy.data.materials.new('Z_'+name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; N.clear()
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); em.name='EM'; bs=N.new('ShaderNodeBsdfPrincipled'); bs.name='BS'
    def val(v): n=N.new('ShaderNodeValue'); n.outputs[0].default_value=v; return n.outputs[0]
    def rgb(c): n=N.new('ShaderNodeRGB'); n.outputs[0].default_value=(*c,1); return n.outputs[0]
    def mth(op,a,b,c=None,cl=False):
        n=N.new('ShaderNodeMath'); n.operation=op; n.use_clamp=cl
        for i,x in enumerate((a,b,c)):
            if x is None: continue
            if isinstance(x,(int,float)): n.inputs[i].default_value=x
            else: L.new(x,n.inputs[i])
        return n.outputs[0]
    def mixc(f,a,b,bt='MIX'):
        n=N.new('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=bt
        for i,x in ((0,f),(6,a),(7,b)):
            if isinstance(x,(int,float)): n.inputs[i].default_value=x
            elif isinstance(x,tuple): n.inputs[i].default_value=(*x,1)
            else: L.new(x,n.inputs[i])
        return n.outputs[2]
    em_=(0,0,0)
    if name in EM:
        c,e=EM[name]; C=rgb(c); R=val(.6); M=val(0); em_=c; nrm=None; E=rgb(c)
    else:
        t,sz,tint,sat,br,(rk,ro),metal,ns,edge,dirt=S[name]
        tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/sz,)*3; L.new(tc.outputs['Object'],mp.inputs[0])
        def img(k,cs):
            f=tx(t,k)
            if not f: return None
            n=N.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(f,check_existing=True); n.image.colorspace_settings.name=cs; n.projection='BOX'; n.projection_blend=.25; L.new(mp.outputs[0],n.inputs[0]); return n.outputs[0]
        c=img('c','sRGB'); hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=sat; hs.inputs['Value'].default_value=br; L.new(c,hs.inputs['Color'])
        # a textúra világosság-mintája marad, az átlagszínt a festék adja
        C=mixc(1.0,hs.outputs[0],tuple(min(1,x*1.6) for x in tint),'MULTIPLY')
        if name.startswith('skin'): C=mixc(.55,C,tuple(x*.62 for x in tint))
        nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=5; nz.inputs['Detail'].default_value=6; L.new(tc.outputs['Object'],nz.inputs['Vector'])
        var=mth('MULTIPLY_ADD',nz.outputs[0],1.1,.45); C=mixc(1.0,C,mixc(var,(.55,.52,.5),(1.15,1.13,1.1)),'MULTIPLY')
        r=img('r','Non-Color'); R=mth('MULTIPLY_ADD',r,rk,ro,cl=True) if r else val(.6)
        M=val(metal)
        n=img('n','Non-Color'); bu=N.new('ShaderNodeNormalMap'); bu.inputs['Strength'].default_value=ns; bu.space='TANGENT'
        # dobozvetítésnél a tangens-normál helyett a színből vett domborítás
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=min(1,ns); bp.inputs['Distance'].default_value=.006*sz/.5*max(1,ns); bw=N.new('ShaderNodeRGBToBW'); L.new(c,bw.inputs[0]); L.new(bw.outputs[0],bp.inputs['Height']); nrm=bp.outputs[0]
        ao=N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value=.09; ao.samples=8
        occ=mth('POWER',ao.outputs['AO'],1.6); C=mixc(1.0,C,mixc(occ,tuple(1-dirt*x for x in(1,1.02,1.05)),(1,1,1)),'MULTIPLY')
        if metal: # rozsda a mélyedésekben, fényes élek
            rn=N.new('ShaderNodeTexNoise'); rn.inputs['Scale'].default_value=9; rn.inputs['Detail'].default_value=8; L.new(tc.outputs['Object'],rn.inputs['Vector'])
            k=mth('MULTIPLY',mth('SUBTRACT',rn.outputs[0],.50,cl=True),5.0,cl=True); k=mth('MULTIPLY',k,mth('SUBTRACT',1.25,occ),cl=True); k=mth('MULTIPLY',k,.75)
            if name in('steel','black','mail','silver'): C=mixc(k,C,(.16,.075,.035)); M=mth('SUBTRACT',M,mth('MULTIPLY',k,.7)); R=mth('ADD',R,mth('MULTIPLY',k,.35),cl=True)
        if edge:
            bv=N.new('ShaderNodeBevel'); bv.samples=6; bv.inputs['Radius'].default_value=.012; g=N.new('ShaderNodeNewGeometry'); vm=N.new('ShaderNodeVectorMath'); vm.operation='DOT_PRODUCT'; L.new(bv.outputs[0],vm.inputs[0]); L.new(g.outputs['Normal'],vm.inputs[1])
            e=mth('MULTIPLY',mth('SUBTRACT',1.0,vm.outputs['Value']),14.0,cl=True); e=mth('MULTIPLY',e,mth('MULTIPLY',nz.outputs[0],edge[1]*1.5),cl=True); C=mixc(e,C,edge[0]); 
            if metal: R=mth('SUBTRACT',R,mth('MULTIPLY',e,.18),cl=True)
        if name in OV:
            fc,fn,mx,ga,ti,nst=OV[name]; uvm=N.new('ShaderNodeUVMap'); uvm.uv_map='uv0'
            if fc:
                n=N.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(fc,check_existing=True); L.new(uvm.outputs[0],n.inputs[0]); t=mixc(1.0,n.outputs[0],tuple(ga*x for x in ti),'MULTIPLY'); C=mixc(mx,C,t)
            if fn:
                n=N.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(fn,check_existing=True); n.image.colorspace_settings.name='Non-Color'; L.new(uvm.outputs[0],n.inputs[0]); nm=N.new('ShaderNodeNormalMap'); nm.uv_map='uv0'; nm.inputs['Strength'].default_value=nst; L.new(n.outputs[0],nm.inputs['Color']); L.new(nm.outputs[0],bp.inputs['Normal'])
        E=rgb((0,0,0))
    ch={'C':C,'R':R,'M':M,'E':E}
    for k,s in ch.items():
        fr=N.new('NodeReroute'); fr.name='CH_'+k; L.new(s,fr.inputs[0])
    L.new(N['CH_C'].outputs[0],bs.inputs['Base Color']); L.new(N['CH_R'].outputs[0],bs.inputs['Roughness']); L.new(N['CH_M'].outputs[0],bs.inputs['Metallic'])
    if nrm: L.new(nrm,bs.inputs['Normal'])
    if name in EM: L.new(N['CH_E'].outputs[0],bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value=2
    L.new(bs.outputs[0],out.inputs[0]); return m
def mode(m,k):
    nt=m.node_tree; o=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]
    if k=='BS': nt.links.new(nt.nodes['BS'].outputs[0],o.inputs[0]); return
    nt.links.new(nt.nodes['CH_'+k].outputs[0],nt.nodes['EM'].inputs[0]); nt.links.new(nt.nodes['EM'].outputs[0],o.inputs[0])
