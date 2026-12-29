import glob,os,sys,numpy as np
from PIL import Image
S='/home/claude/src/tex/';O='/home/claude/zq/adat/tex/'
T={ # név:(forrás, átlagfény, telítettség, szín, kontraszt, normál-erő, fém)
'ko':('medieval_blocks_03',.150,.45,(1,.98,.95),1.1,1.2,0),'nyers':('castle_wall_slates',.135,.30,(1,.97,.93),.95,1.2,0),'palakofal':('broken_wall',.12,.30,(.97,.98,1),1.0,1.2,0),'templom':('white_sandstone_blocks_02',.27,.35,(1,.98,.95),1.0,1.0,0),
'padlo':('monastery_stone_floor',.115,.40,(1,.98,.96),1.05,1.0,0),'lap':('stone_tiles_02',.16,.4,(1,.99,.96),1.25,1.2,0),'macska':('cobblestone_05',.11,.4,(1,.98,.95),1.1,1.2,0),'pala':('roof_slates_02',.075,.25,(.93,.96,1.05),1.0,1.3,0),'zsindely':('grey_roof_tiles',.07,.35,(1,.97,.95),1.0,1.2,0),
'fa':('old_planks_02',.085,.7,(1,.92,.85),1.1,1.1,0),'gerenda':('dark_wooden_planks',.055,.7,(1,.92,.84),1.1,1.0,0),'vakolat':('worn_mossy_plasterwall',.21,.55,(1,.96,.90),1.1,1.2,0),'vas':('rusty_metal_04',.075,.45,(1,.95,.92),.9,.7,.8),'so':('rock_boulder_dry',.42,.30,(1,.96,.94),.9,1.3,0),
'kereg':('pine_bark',.085,.28,(1,.95,.90),1.15,1.6,0),'marvany':('marble_01',.30,.22,(1,.98,.96),1.2,1.0,0),'mozaik':('old_mosaic_floor',.12,.6,(1,.97,.92),1.3,1.0,0),'vaszon':('Fabric045',.075,.0,(1.9,.32,.28),1.2,1.0,0),'arany':('rust_coarse_01',.30,.6,(1.25,.92,.50),1.0,.5,1),'csont':('marble_cliff_03',.26,.35,(1,.95,.85),1.0,1.0,0),
'szikla':('marble_cliff_03',.125,.22,(1,.98,.97),1.0,1.5,0),'szikla2':('rock_wall_10',.10,.30,(1,.96,.93),1.1,1.3,0),'fold':('brown_mud_dry',.085,.45,(1,.96,.92),1.1,1.1,0),'avar':('leaves_forest_ground',.085,.55,(1.05,.95,.85),1.0,1.1,0),'fu':('forest_leaves_03',.055,.6,(1.02,1,.88),1.1,1.1,0),'hamu':('burned_ground_01',.10,.30,(1,.97,.96),1.0,1.0,0),'kavics':('rocks_ground_06',.14,.35,(1,.97,.94),1.0,1.2,0)}
def pick(n,ks):
    F=[f for f in glob.glob(S+n+'/*') if f.lower().endswith(('jpg','png'))]
    for k in ks:
        for f in F:
            if k in os.path.basename(f).lower(): return f
L=lambda f,s:np.asarray(Image.open(f).convert('RGB').resize((s,s),Image.LANCZOS),np.float32)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055)
tot=0
for k,(n,m,sat,tint,con,ns,met) in T.items():
    c=lin(L(pick(n,['_diff','_col_','_color']),1024)); ao=pick(n,['_ao_','ambientocc']); 
    if ao: c=c*L(ao,1024)[:,:,:1]**.8
    l=(c@[.2126,.7152,.0722])[:,:,None]; mu=l.mean(); c=l+(c-l)*sat; c=np.maximum(c,1e-5)*np.array(tint); l=np.maximum((c@[.2126,.7152,.0722])[:,:,None],1e-5); c=c/l*(l/l.mean())**con; c=c*m/(c@[.2126,.7152,.0722]).mean()
    # nagy léptékű egyenetlenség kisimítása, hogy ne látsszon a csempézés
    from scipy.ndimage import gaussian_filter; b=gaussian_filter((c@[.33,.34,.33]),160,mode='wrap'); c=c*(b.mean()/b)[:,:,None]**.7
    nf=pick(n,['nor_gl','normalgl']); fl=False
    if not nf: nf=pick(n,['nor_dx','normaldx','_nor_']); fl=True
    N=L(nf,1024)*2-1; 
    if fl: N[:,:,1]*=-1
    N[:,:,:2]*=ns; N/=np.linalg.norm(N,axis=2,keepdims=True); rf=pick(n,['_arm_','rough_ao','_rough','roughness']); R=L(rf,512) if rf else np.full((512,512,3),.8); R=R[:,:,1] if ('_arm' in rf or 'rough_ao' in rf) else R[:,:,0]; mf=pick(n,['metal']); 
    M=np.full((512,512),float(met))
    if n=='rusty_metal_04': M=np.clip(L(pick(n,['_diff']),512).mean(2)*2.2-.3,0,1)*.9
    im=lambda a,f,q:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(O+f,'WEBP',quality=q,method=6)
    im(srgb(np.clip(c,0,1)),k+'_c.webp',72); Image.fromarray(((np.clip(N,-1,1)*.5+.5)*255+.5).astype(np.uint8)).resize((768,768),Image.LANCZOS).save(O+k+'_n.webp','WEBP',quality=74,method=6); im(np.stack([np.ones_like(R),np.clip(R*1.0,.25,1),M],2),k+'_r.webp',60)
    tot+=sum(os.path.getsize(O+k+x) for x in('_c.webp','_n.webp','_r.webp')); print(k,[os.path.getsize(O+k+x)//1024 for x in('_c.webp','_n.webp','_r.webp')],end=' ',flush=True)
print('össz',tot//1024,'KB')
