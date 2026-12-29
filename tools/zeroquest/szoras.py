# fák, sziklák, sírok, fű szórása
from epulet import *; import terep
def szor(w):
    m=terep.build(); w.mez=m; Hm=m.H; gx,gy=np.gradient(Hm); G=np.hypot(gx,gy); g=R(12)
    ix=lambda x,y:(int(round(x-terep.B['x0'])),int(round(y-terep.B['y0'])))
    H=lambda x,y: float(Hm[ix(x,y)]); S=lambda x,y: float(G[ix(x,y)]); M=lambda k,x,y: float(m.g[k][ix(x,y)]); 
    for i,(x,y) in enumerate(getattr(w,'sirok',[])):
        if S(x,y)>.9: continue
        k=['sir0','sir1','sir2','sir3','sir4','kopja1','kopja2','kopja1'][int(g.integers(8))]; w.prop(k,(x,y,H(x,y)-.12),g.uniform(-.3,.3)+(1.2 if k!='kopja1' else 0),g.uniform(.85,1.25),g.uniform(-.12,.12),g.uniform(-.12,.12),col=(.3,1) if i%2 else None)
    P=[]
    def ok(x,y,d): return all((x-a)**2+(y-b)**2>d*d for a,b in P)
    # erdő
    for k in range(2600):
        x,y=g.uniform(62,190),g.uniform(-34,165)
        if M('ut',x,y)>.02 or M('ko',x,y)>.05 or S(x,y)>.8 or math.hypot(x-120,y-135)<31 or math.hypot(x-98,y-78)<17 or abs(x-148)<12 and abs(y-62)<9 or H(x,y)<9 or H(x,y)>34 or not ok(x,y,4.6): continue
        P.append((x,y)); n=['fa1','fa2','fa3','fa4','fa5'][int(g.integers(5))]; w.prop(n,(x,y,H(x,y)),g.uniform(0,TAU),g.uniform(.8,1.35),0,0,col=(.42,3))
        if len(P)>330: break
    print('fák',len(P))
    for k in range(34):
        a=TAU*k/34; r=g.uniform(29.5,33); x,y=120+math.cos(a)*r,135+math.sin(a)*r; M('ut',x,y)<.05 and w.prop(['fa1','fa2','fa4'][k%3],(x,y,H(x,y)),a,1.25,col=(.45,3))
    for x,y in((138,-154),(121,-150),(146,-128),(98,-132),(122,-104),(92,-110),(164,-140),(151,-112),(134,-116),(107,-146)): w.prop(['fa1','fa3','fa5'][int(abs(x))%3],(x,y,H(x,y)),x,1.05,col=(.4,3))
    # sziklák, gyökerek, tuskók
    for k in range(5200):
        x,y=g.uniform(-190,195),g.uniform(-185,170); s=S(x,y); h=H(x,y)
        if h<2 or M('ut',x,y)>.02 or M('ko',x,y)>.02 or not(.12<s<1.3) or math.hypot(x,y-20)<30: continue
        a=M('avar',x,y); hm=M('hamu',x,y)
        if a<.3 and hm<.3 and g.random()>.35: continue
        n=g.choice(['boulder_01','namaqualand_boulder_04','rock_moss_set_01','tree_stump_01','dead_tree_trunk_02','root_cluster_01','shrub_03','fern_02','csontok'],p=np.array([.16,.10,.14,.07,.07,.08,.18,.18,.02] if a>.3 else [.24,.14,.18,.02,.02,.02,.26,.04,.08])); sc=g.uniform(.7,1.5); big=n in('boulder_01','namaqualand_boulder_04','rock_moss_set_01')
        if big and math.hypot(x-110,y+116)<16 or math.hypot(x-120,y-135)<27 or math.hypot(x-99,y-140.6)<4: continue
        w.prop(str(n),(x,y,h-(.25*sc if big else .03)),g.uniform(0,TAU),sc,g.uniform(-.2,.2) if big else 0,g.uniform(-.2,.2) if big else 0,col={'boulder_01':(.65,.8),'namaqualand_boulder_04':(1.1,1.6),'rock_moss_set_01':(1.2,1.0),'tree_stump_01':(.6,.45)}.get(str(n)))
    # fűcsomók (külön, tömör lista)
    F=[]
    for k in range(60000):
        x,y=g.uniform(30,192),g.uniform(-172,166); a=max(M('avar',x,y),M('hamu',x,y)*.75); 
        if a<.4 or M('ut',x,y)>.25 or M('ko',x,y)>.05 or S(x,y)>.75 or vn(x*.12,y*.12,4)<.42 or H(x,y)<4 or H(x,y)>40: continue
        F.append((x,y,H(x,y)-.06,g.uniform(.7,1.6)))
    w.fu=np.array(F[:22000]); print('fű',len(w.fu),'tárgy',len(w.props))
