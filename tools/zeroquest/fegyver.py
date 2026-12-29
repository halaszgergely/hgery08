import bpy
import sys; sys.path.insert(0,'/home/claude/art'); from kit import *
O=(0,.08,0) # a markolat a kéz-socketben
W={}
def wp(f): W[f.__name__]=f; return f
class A:
    def __init__(s,o,off): s.o=o; s.off=np.array(off,float)
    def add(s,vf,mat,sm=35): v,f=vf; v=np.asarray(v)+s.off; s.o.add(v,f,one('handR',len(v)),mat,sm)
def blade(rows,ridge=True):
    """rows: (z, yelső, yhátsó, félvastagság) – rombusz keresztmetszet, vékony éllel"""
    V=[];e=.0012
    for z,a,b,t in rows:
        m=(a+b)/2; w=abs(a-b)/2
        V+=[(e,a,z),(t,m+w*.35,z),(t,m-w*.35,z),(e,b,z),(-e,b,z),(-t,m-w*.35,z),(-t,m+w*.35,z),(-e,a,z)]
    F=grid(len(rows),8,True); F=[q[::-1] for q in F]; F+=[tuple(range(8)),tuple(range((len(rows)-1)*8,len(rows)*8))[::-1]]
    return np.array(V),F
def grip(a,z0,z1,r=.016,mat='leatherB',n=9,ov=.75):
    rows=[]; k=max(4,int((z1-z0)/.018)); V=[]
    for i in range(k+1):
        z=z0+(z1-z0)*i/k; q=r*(1+.10*(i%2)+.12*math.sin(math.pi*i/k))
        for j in range(n): t=2*math.pi*j/n; V.append((math.cos(t)*q*ov,math.sin(t)*q,z))
    a.add((np.array(V),grid(k+1,n,True)+[tuple(range(n))[::-1],tuple(range(k*n,(k+1)*n))]),mat,60)
def lathe(prof,n=14,c=(0,0,0),sq=1.0):
    V=[(math.cos(2*math.pi*j/n)*r*sq+c[0],math.sin(2*math.pi*j/n)*r+c[1],z+c[2]) for z,r in prof for j in range(n)]
    return np.array(V),grid(len(prof),n,True)+[tuple(range(n))[::-1],tuple(range((len(prof)-1)*n,len(prof)*n))]
def plate(pts,t,x=0,ax=0): # síkidom (y,z) vastagítva x mentén
    k=len(pts); V=[(x-t,y,z) for y,z in pts]+[(x+t,y,z) for y,z in pts]; F=[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]
    s=sum(pts[i][0]*pts[(i+1)%k][1]-pts[(i+1)%k][0]*pts[i][1] for i in range(k))
    if s<0: F=[q[::-1] for q in F]
    return np.array(V),F
def rot(vf,ax,a,c=(0,0,0)):
    v,f=vf; from mathutils import Matrix; M=np.array(Matrix.Rotation(a,3,ax)); return (np.asarray(v)-c)@M.T+np.array(c),f
def shift(vf,d): return np.asarray(vf[0])+np.array(d),vf[1]
def guard(a,z,w,t=.012,h=.012,droop=.0,mat='steel',end=1.4):
    P=[(0,y*w,z+droop*abs(y)**2) for y in np.linspace(-1,1,9)]; a.add(tube(P,lambda u:t*(.8+.2*abs(2*u-1)*end) if .02<u<.98 else t*end,8),mat,50)
def pomm(a,z,r,mat='steel'): a.add(lathe([(z-r*.9,r*.35),(z-r*.75,r*.8),(z,r),(z+r*.6,r*.72),(z+r*.95,r*.45)],12,sq=.7),mat,50)
def shaft(a,z0,z1,r=.016,mat='wood',bend=.006,seed=1):
    n=16; a.add(tube([(bend*nz(i*.6,seed),bend*nz(i*.6,seed+9),z0+(z1-z0)*i/n) for i in range(n+1)],lambda t:r*(1+.08*nz(t*9,seed)),9),mat,60)
def straight(z0,L,w,t,tip=.14,taper=.72,n=14):
    r=[]
    for i in range(n+1):
        u=i/n; k=1-(1-taper)*u; q=max(0,(u-(1-tip))/tip); k*=max(.03,(1-q**1.6)); r.append((z0+L*u,w*k,-w*k,t*(1-.55*u)*max(.2,1-q*.6)))
    return blade(r)
@wp
def torott(a):
    r=[(.13+.40*u,.026*(1-.1*u),-.026*(1-.1*u),.006) for u in np.linspace(0,1,6)]; r+=[(.56,.022,.004,.004),(.60,.020,.012,.002)]; a.add(blade(r),'rust',30); guard(a,.115,.10,mat='rust',t=.011); grip(a,-.11,.105); pomm(a,-.135,.024,'rust')
@wp
def szablya(a):
    r=[]
    for i in range(17):
        u=i/16; z=.12+.86*u; c=-.115*max(0,u-.12)**1.7; w=.021*(1-.12*u)+(.007 if .70<u<.93 else 0); q=max(0,(u-.86)/.14); r.append((z,c+w*(1-q**1.5),c-w*(1-q**2.2)+.012*q,.0052*(1-.5*u)))
    a.add(blade([(z,b,f,t) for z,f,b,t in r][::1] and [(z,f,b,t) for z,f,b,t in r]),'silver',30); guard(a,.105,.085,.0085,droop=.012,mat='gold',end=1.5); a.add(box((0,0,.105),(.022,.05,.03)),'gold',30); grip(a,-.10,.095,.0155); a.add(rot(lathe([(-.03,.014),(0,.019),(.03,.016)],10,sq=.8),'X',.6,(0,0,0)) and shift(rot(lathe([(-.03,.014),(0,.019),(.03,.016)],10,sq=.8),'X',-.7),(0,.012,-.118)),'gold',50)
@wp
def kard(a): a.add(straight(.12,.92,.027,.0065),'steel',30); guard(a,.11,.115,.011,droop=.012); grip(a,-.12,.10); pomm(a,-.148,.028)
@wp
def pallos(a):
    a.add(straight(.20,1.38,.043,.0095,.10,.80),'steel',30); a.add(plate([(-.03,.10),(.03,.10),(.034,.30),(-.034,.30)],.012),'black',30); guard(a,.10,.17,.015,droop=.05,mat='black'); grip(a,-.30,.09,.018); pomm(a,-.335,.036,'black')
@wp
def tor(a): a.add(straight(.09,.34,.019,.006,.35,.8,9),'silver',30); guard(a,.08,.055,.009,droop=-.02,mat='gold'); grip(a,-.075,.075,.014); pomm(a,-.092,.018,'gold')
def axehead(z,L,h,t,bk=.05,hook=.02): # +Y él
    return [(-.02,z-.03),(-bk,z-.025),(-bk-.012,z),(-bk,z+.025),(-.02,z+.03),(L*.5,z+h*.32),(L*.82,z+h*.55),(L*.94,z+h*.42),(L,z+h*.12),(L*1.0,z-h*.15),(L*.93,z-h*.42),(L*.78,z-h*.55-hook),(L*.55,z-h*.30)]
def axeblade(a,z,L,h,t,mat,**k):
    P=axehead(z,L,h,t,**k); V=[];n=len(P)
    for y,zz in P: q=max(.0012,t*(1-max(0,y)/L)**.8); V+=[(q,y,zz),(-q,y,zz)]
    F=[(i*2,((i+1)%n)*2,((i+1)%n)*2+1,i*2+1) for i in range(n)]; 
    c=len(V); V+=[(t,.0,z),(-t,.0,z)]; F+=[(c,((i+1)%n)*2,i*2) for i in range(n)]+[(c+1,i*2+1,((i+1)%n)*2+1) for i in range(n)]; a.add((np.array(V),[q[::-1] for q in F]),mat,30)
@wp
def fokos(a):
    shaft(a,-.34,.60,.0155); axeblade(a,.56,.135,.13,.013,'steel'); a.add(box((0,0,.56),(.036,.044,.07)),'steel',30); a.add(cone((0,0,.59),(0,0,.66),.014,.002,8),'steel'); a.add(lathe([(-.37,.012),(-.355,.021),(-.32,.018)],10),'gold',50)
    for z in(.30,.36,.42): a.add(lathe([(z,.0175),(z+.012,.0185),(z+.024,.0175)],10),'gold',50)
@wp
def buzogany(a):
    shaft(a,-.26,.46,.0165,'dark'); a.add(lathe([(.44,.02),(.47,.030),(.60,.030),(.63,.02),(.67,.012),(.70,.003)],12),'steel',40)
    for k in range(7): a.add(rot(plate([(.02,.455),(.072,.50),(.082,.545),(.066,.59),(.02,.625)],.0045),'Z',2*math.pi*k/7),'steel',30)
    grip(a,-.22,.02,.019); pomm(a,-.265,.024)
@wp
def landzsa(a):
    shaft(a,-.95,1.10,.0155,seed=3); a.add(straight(1.16,.34,.034,.009,.75,1.0,10),'steel',30); a.add(lathe([(1.02,.019),(1.12,.022),(1.17,.012)],10),'steel',50); a.add(plate([(-.09,1.13),(-.02,1.10),(.02,1.10),(.09,1.13),(.085,1.15),(.02,1.135),(-.02,1.135),(-.085,1.15)],.006),'steel',30)
    a.add(tube([(0,.0,1.08),(.03,.04,.99),(.02,.06,.88)],lambda t:.022*(1-t*.8),7),'clothR',60); a.add(lathe([(-1.0,.004),(-.95,.018),(-.88,.017)],9),'steel',50)
@wp
def nagyfejsze(a):
    shaft(a,-.62,.86,.0195,seed=5); axeblade(a,.78,.27,.40,.020,'steel',bk=.03,hook=.05); a.add(rot((lambda P:plate(P,.010))([(0.03,.74),(.17,.77),(.19,.785),(.17,.80),(.03,.82)]),'Z',math.pi),'steel',30); a.add(box((0,0,.78),(.05,.056,.13)),'black',30)
    grip(a,-.50,-.28,.022); grip(a,-.10,.12,.022); a.add(lathe([(-.67,.012),(-.65,.028),(-.60,.022)],10),'black',50)
@wp
def csakany(a):
    shaft(a,-.36,.56,.018,seed=7); P=[(0,y,.55-.55*y*y) for y in np.linspace(-.27,.27,13)]; a.add(tube(P,lambda t:.021*max(.12,1-abs(2*t-1)**1.7*.9),6),'rust',30); a.add(box((0,0,.55),(.045,.07,.055)),'rust',30)
@wp
def aso(a): # sírásó nagyásója
    shaft(a,-.80,.95,.024,seed=8); P=[(-.05,.92),(.05,.92),(.135,.99),(.145,1.28),(.12,1.40),(0,1.52),(-.12,1.40),(-.145,1.28),(-.135,.99)]; a.add(plate(P,.011),'rust',30); a.add(tube([(.012,0,.88),(.02,0,1.05),(.014,0,1.30)],lambda t:.024*(1-t*.7),7),'rust',50); a.add(tube([(-.012,0,.88),(-.02,0,1.05),(-.014,0,1.30)],lambda t:.024*(1-t*.7),7),'rust',50); a.add(tube([(0,-.10,-.80),(0,.10,-.80)],.021,8),'wood',50); a.add(tube([(0,.0,.70),(.0,.0,.92)],.031,9),'rust',50)
@wp
def porolykal(a): # Huba kalapácsa
    shaft(a,-.62,.98,.026,'dark',seed=9); a.add(box((0,0,.98),(.22,.44,.25)),'stone',25); 
    for s in(-1,1): a.add(box((0,s*.205,.98),(.245,.06,.275)),'black',25); a.add(cone((0,s*.23,.98),(0,s*.31,.98),.07,.01,4),'black',25)
    a.add(box((0,0,.98),(.24,.09,.27)),'black',25); a.add(box((0,.0,.98),(.226,.30,.03)),'ember',25); grip(a,-.50,-.25,.029); grip(a,.0,.25,.029)
@wp
def kasza(a): # Sarolt sarlóslándzsája
    shaft(a,-.85,1.12,.017,'silver',seed=4,bend=.002); r=[]
    for i in range(18):
        u=i/17; an=1.55*u; R=.52; y=R*math.sin(an)*1.15; z=1.10+R*(1-math.cos(an))*.42+.10*math.sin(an*2); r.append((y,z,.05*(1-u)**.6+.002))
    V=[]
    for y,z,w in r: V+=[(.006,y,z+w*.6),(.0012,y,z-w),(-.006,y,z+w*.6)]
    F=grid(18,3,True); a.add((np.array(V),F),'silver',30); a.add(rot((np.array(V)*[1,.35,1]+[0,0,0],F),'Z',math.pi),'gold',30); a.add(lathe([(1.02,.02),(1.06,.034),(1.12,.034),(1.17,.02),(1.36,.004)],10),'gold',50)
    for z in(-.80,-.3,.3,.8): a.add(lathe([(z,.019),(z+.02,.026),(z+.04,.019)],10),'gold',50)
@wp
def eskutarto(a): # Előd kardja
    r=[]
    for i in range(17): u=i/16; w=.040*(1-.25*u)+.004*math.sin(u*22); q=max(0,(u-.9)/.1); r.append((.18+1.30*u,w*(1-q**1.4)+.001,-w*(1-q**1.4)-.001,.0095*(1-.5*u)))
    a.add(blade(r),'silver',30); 
    for s in(-1,1): a.add(box((s*.0085,0,.72),(.002,.012,1.0)),'ember',30); a.add(tube([(0,0,.11),(0,s*.08,.115),(0,s*.15,.16),(0,s*.19,.24),(0,s*.17,.30)],lambda t:.016*(1-t*.75),7),'gold',50); a.add(tube([(0,s*.10,.125),(0,s*.13,.09),(0,s*.17,.08)],lambda t:.010*(1-t*.7),6),'gold',50)
    a.add(lathe([(.08,.02),(.11,.038),(.15,.034),(.20,.02)],12),'gold',50); grip(a,-.27,.085,.018); pomm(a,-.30,.036,'gold')
@wp
def harang(a): # Harangozó nyélre kötött harangja
    shaft(a,-.75,1.05,.024,'dark',seed=2); p=[(0,.30),(.03,.285),(.10,.215),(.24,.165),(.36,.150),(.42,.11),(.45,.04)]; a.add(lathe([(z+.72,r) for z,r in p]+[(1.165,.02)],18),'gold',50); a.add(lathe([(.73,.27),(.80,.19),(1.0,.14)],18),'black',50); a.add(sphere((0,0,.72),.06,10,7),'black',60); a.add(tube([(0,0,1.10),(0,0,1.32)],.03,8),'black',50)
@wp
def bot(a): # regösbot
    shaft(a,-.75,.85,.0165,'wood',bend=.02,seed=11)
    for k in range(4): t=k*math.pi/2; a.add(tube([(0,0,.80),(.05*math.cos(t),.05*math.sin(t),.90),(.075*math.cos(t+.4),.075*math.sin(t+.4),1.02),(.03*math.cos(t+.9),.03*math.sin(t+.9),1.14)],lambda u:.012*(1-u*.75),6),'wood',60)
    a.add(sphere((0,0,.97),.034,10,7),'ember',60)
    for z in(.55,.62): a.add(lathe([(z,.0185),(z+.015,.021),(z+.03,.0185)],9),'gold',50)
@wp
def ij(a): # visszacsapó íj; +Y felé hajlik a húr... a markolat a kézben
    for s in(-1,1): a.add(tube([(0,0,0),(0,.02,s*.16),(0,.07,s*.34),(0,.06,s*.52),(0,-.02,s*.66),(0,-.06,s*.74)],lambda t:.017*(1-.45*t),7),'bone',60)
    grip(a,-.08,.08,.019); a.add(tube([(0,-.055,-.735),(0,-.055,0),(0,-.055,.735)],.0022,4),'linen',60)
@wp
def nyil(a): a.add(tube([(0,0,-.38),(0,0,.36)],.0042,6),'wood',60); a.add(straight(.35,.07,.010,.004,.9,1,5),'steel',30); [a.add(rot(plate([(.004,-.37),(.022,-.36),(.022,-.30),(.004,-.26)],.0008),'Z',2.094*k),'linen',30) for k in range(3)]
# pajzsok: külső oldal a −X felé... a bal kézfej/alkar előtt; síkja Y–Z
def disc(R,dome,ny,nz_,f): # f(y,z)->bent?
    pass
def dome(a,R,h,mat,rings=6,n=28,t=.012,sq=(1,1),wob=0):
    V=[(-h,0,0)]
    for i in range(1,rings+1):
        r=R*i/rings
        for j in range(n): q=2*math.pi*j/n; V.append((-h*(1-(i/rings)**2),math.cos(q)*r*sq[0]*(1+wob*nz(q*2,i)),math.sin(q)*r*sq[1]*(1+wob*nz(q*2,i))))
    F=[(0,1+(j+1)%n,1+j) for j in range(n)]
    for i in range(rings-1):
        for j in range(n): p=1+i*n+j;q=1+i*n+(j+1)%n; F.append((p,q,q+n,p+n))
    V=np.array(V); nn=normals(V,F)
    if nn[0][0]>0: F=[q[::-1] for q in F]
    v,f=thick(V,F,t,'full'); a.add((v,f),mat,40)
@wp
def kerekpajzs(a):
    dome(a,.31,.055,'wood',t=.014); a.add(tube([(-.002,.312*math.cos(q),.312*math.sin(q)) for q in np.linspace(0,2*math.pi,33)[:-1]],.011,6,True),'rust',60)
    v,f=lathe([(0,.095),(.02,.09),(.05,.06),(.065,.01)],14); a.add((np.c_[-v[:,2]-.045,v[:,1],v[:,0]],f),'rust',50); [a.add((np.c_[-.012-.045*(1-(r/.31)**2)+0*0,[0]],[]),'rust') for r in []]
    for k in range(8): q=k*math.pi/4; a.add(sphere((-.022,.22*math.cos(q),.22*math.sin(q)),.012,6,4),'rust',60)
@wp
def tarcsa(a): # huszárpajzs: felül hátul szárnyasan felfutó
    P=[(-.23,-.26),(-.12,-.36),(.04,-.38),(.17,-.31),(.23,-.18),(.24,.0),(.235,.16),(.20,.20),(.0,.24),(-.12,.33),(-.21,.47),(-.25,.44),(-.265,.2),(-.265,-.05)]
    k=len(P); V=[(-.07,0,-.02)]; 
    for r in(.35,.7,1.0):
        for y,z in P: V.append((-.07*(1-(abs(y*r)/.27)**2),y*r,-.02*(1-r)+z*r))
    F=[(0,1+(j+1)%k,1+j) for j in range(k)]+[(1+i*k+j,1+i*k+(j+1)%k,1+(i+1)*k+(j+1)%k,1+(i+1)*k+j) for i in range(2) for j in range(k)]; V=np.array(V); nn=normals(V,F)
    if nn[0][0]>0: F=[q[::-1] for q in F]
    a.add(thick(V,F,.014,'full'),'leatherB',40); a.add(tube([tuple(V[1+2*k+j]) for j in range(k)],.010,6,True),'gold',60)
    a.add(tube([(-.075,0,-.33),(-.083,0,-.1),(-.083,0,.1),(-.07,0,.22)],.011,6),'gold',60); a.add(tube([(-.05,-.20,.02),(-.083,0,.02),(-.05,.19,.02)],.010,6),'gold',60); a.add(sphere((-.085,0,.02),.032,10,6),'gold',60)
@wp
def kapupajzs(a):
    V=[];n=9;m=12
    for i in range(m+1):
        z=-.62+1.22*i/m; top=.10*(1-(2*0)**2)
        for j in range(n): y=-.30+.60*j/(n-1); zz=z+(.10*(1-(y/.30)**2) if i==m else 0)-(.05*(1-(y/.3)**2) if i==0 else 0); V.append((-.10*(1-(y/.30)**2),y,zz))
    V=np.array(V); F=grid(m+1,n); nn=normals(V,F)
    if nn[len(V)//2][0]>0: F=[q[::-1] for q in F]
    a.add(thick(V,F,.018,'full'),'wood',40)
    for z in(-.5,0.,.5): a.add(tube([(-.10*(1-(y/.30)**2)-.006,y,z) for y in np.linspace(-.305,.305,9)],.014,5),'black',40)
    E=[tuple(V[j]) for j in range(n)]+[tuple(V[i*n+n-1]) for i in range(1,m+1)]+[tuple(V[m*n+j]) for j in range(n-2,-1,-1)]+[tuple(V[i*n]) for i in range(m-1,0,-1)]; a.add(tube(E,.013,6,True),'black',60); a.add(tube([(-.112,0,-.6),(-.112,0,.62)],.014,5),'black',40)
@wp
def kulacs(a): a.add(lathe([(-.10,.02),(-.095,.05),(-.03,.075),(.03,.066),(.07,.03),(.11,.022),(.12,.028)],12,sq=.6),'leather',50); a.add(lathe([(.115,.018),(.145,.016)],8),'wood'); a.add(sphere((0,.0,-.02),.03,8,6,(1.6,.5,.5)),'gold')
@wp
def lampas(a):
    a.add(box((0,0,-.22),(.10,.10,.012)),'black',25); a.add(box((0,0,-.06),(.10,.10,.012)),'black',25); a.add(cone((0,0,-.055),(0,0,-.01),.062,.012,4),'black',25); [a.add(tube([(x*.044,y*.044,-.22),(x*.044,y*.044,-.06)],.005,5),'black') for x in(-1,1) for y in(-1,1)]; a.add(lathe([(-.21,.016),(-.15,.016),(-.13,.009),(-.10,.001)],8),'ember'); a.add(tube([(0,.02*math.cos(q),.02*math.sin(q)) for q in np.linspace(0,2*math.pi,11)[:-1]],.004,5,True),'black')
@wp
def kehely(a): a.add(lathe([(-.09,.05),(-.08,.048),(-.06,.014),(-.01,.012),(0,.022),(.02,.012),(.04,.03),(.07,.055),(.13,.062),(.125,.055),(.07,.045)],16),'gold',50); a.add(lathe([(.10,.052),(.101,.001)],16),'red')
def ossz():
    o=Out(); L=list(W)
    for i,k in enumerate(L): o.slot=k; W[k](A(o,(i*3.0,0,0) if False else (i*3.0,.08,0)))
    return o
if __name__=='__main__' and sys.argv[1]=='prev':
    import bpy,rend; from prev import objs; bpy.ops.wm.read_factory_settings(use_empty=True); L=list(W); o=ossz()
    for p in o.p:
        i=L.index(p['slot']); v=p['v']-[i*3.0,0,0]; R=np.array([[.25,-.97,0],[.97,.25,0],[0,0,1]]); p['v']=v@R.T+[(i%13)*.55,0,-(i//13)*2.6]
    objs(o); rend.setup(1500,1000,24); rend.shot('/tmp/f.png',az=0,el=4,fill=1.,b=(Vector((-.5,-.5,-3.8)),Vector((7,.5,1.6)))); print('TRI',sum(len(f)-2 for p in o.p for f in p['f']))
