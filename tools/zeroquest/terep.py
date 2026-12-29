# Domborzat: magasságmező + barlangok jelentett távolságmezőként, menetelő kockákkal
import numpy as np,math; from vk import vn,fbm,A,lin
B=dict(x0=-215,x1=215,y0=-205,y1=205,z0=-72,z1=96)
FA=(0.,20.) # az Életfa tengelye
def sm(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def segd(X,Y,p,q):
    dx,dy=q[0]-p[0],q[1]-p[1]; t=np.clip(((X-p[0])*dx+(Y-p[1])*dy)/(dx*dx+dy*dy+1e-9),0,1); return np.hypot(X-p[0]-t*dx,Y-p[1]-t*dy),t
def recd(X,Y,cx,cy,w,h,rz=0,r=0):
    c,s=math.cos(-rz),math.sin(-rz); u=(X-cx)*c-(Y-cy)*s; v=(X-cx)*s+(Y-cy)*c; a=np.abs(u)-w/2+r;b=np.abs(v)-h/2+r; return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-r
class Mezo:
    def __init__(s):
        s.x=np.arange(B['x0'],B['x1']+1,1.);s.y=np.arange(B['y0'],B['y1']+1,1.); s.X,s.Y=np.meshgrid(s.x,s.y,indexing='ij'); s.H=np.zeros_like(s.X); s.W=np.ones_like(s.X); s.g={k:np.zeros_like(s.X) for k in('ut','avar','ko','hamu')}
    def lap(s,d,z,bl,warp=None,g=None,ge=2.): # d: távolság (belül negatív)
        k=1-sm(d/bl); s.H=s.H*(1-k)+(z)*k; s.W=np.minimum(s.W,sm((d-1)/6)) if warp is None else s.W
        if g: s.g[g]=np.maximum(s.g[g],1-sm(d/ge))
    def ut(s,P,w,bl,g='ut',z=True):
        """út: P=[(x,y,z)…] félszélesség w, átmenet bl"""
        P=[tuple(map(float,p)) for p in P]; Q=[]; # Catmull–Rom simítás
        for i in range(len(P)-1):
            p0=P[max(0,i-1)];p1=P[i];p2=P[i+1];p3=P[min(len(P)-1,i+2)]
            for t in np.linspace(0,1,7)[:-1]: Q.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3) for a,b,c,d in zip(p0,p1,p2,p3)))
        Q.append(P[-1]); D=np.full_like(s.X,1e9); Z=np.zeros_like(s.X)
        for p,q in zip(Q,Q[1:]): d,t=segd(s.X,s.Y,p,q); m=d<D; D[m]=d[m]; Z[m]=(p[2]+(q[2]-p[2])*t)[m]
        d=D-w; k=1-sm(d/bl); s.H=s.H*(1-k)+Z*k; s.W=np.minimum(s.W,sm((d-.5)/5)); 
        if g: s.g[g]=np.maximum(s.g[g],1-sm((d+.6+1.2*fbm(s.X*.3,s.Y*.3,2,9))/1.6))
        return Q
UTAK={}
def build():
    m=Mezo(); X,Y=m.X,m.Y; n1=fbm(X/70,Y/70,4,1); n2=fbm(X/22,Y/22,4,5); r=np.hypot(X,Y)
    m.H=-15+n1*5+n2*2.0; X0,Y0=X,Y; wx=fbm(X/34,Y/34,3,41)*11; wy=fbm(X/34,Y/34,3,42)*11
    # --- nagy formák
    ridge=lambda cx,cy,rx,ry,h,p=1.0: h*np.exp(-(((X-cx)/rx)**2+((Y-cy)/ry)**2)**p)
    # peremhegység
    edge=sm((np.maximum(np.abs(X)/215,np.abs(Y)/205)-.80)/.17); m.H=m.H+edge*(52+n1*26+n2*10)
    X=X0+wx; Y=Y0+wy # hullámos szélű fennsíkok
    # erdő
    d=recd(X,Y,122,62,128,190,0,40)+n2*9; k=1-sm(d/26); m.H=m.H*(1-k)+(15+n1*6+n2*2.6)*k; m.g['avar']=np.maximum(m.g['avar'],1-sm((d-4)/14))
    # temető dombja
    d=recd(X,Y,130,-138,84,84,0,30)+n2*6; k=1-sm(d/18); m.H=m.H*(1-k)+(9+n2*2.2+sm((Y+168)/60)*5)*k; m.g['hamu']=np.maximum(m.g['hamu'],1-sm((d-2)/12))
    # hegy a bánya fölött és a gyökérjárat fölött
    d=recd(X,Y,-112,-122,58,72,0,16)+n2*4; k=1-sm(d/16); m.H=np.maximum(m.H,m.H*(1-k)+(15+n1*7+n2*3)*k)
    d=recd(X,Y,-150,-122,40,60,0,14)+n2*4; k=1-sm(d/20); m.H=np.maximum(m.H,m.H*(1-k)+(20+n1*12)*k)
    d=np.minimum.reduce([segd(X,Y,a,b)[0] for a,b in zip([(84,30),(86,12),(78,-2),(85,-16),(80,-32),(64,-40)],[(86,12),(78,-2),(85,-16),(80,-32),(64,-40),(50,-38)])])-11+n2*4; k=1-sm(d/14); m.H=np.maximum(m.H,m.H*(1-k)+(10+n2*4)*k)
    # Hamuszállás szirtje
    d=recd(X,Y,50,-62,52,42,0,10)+n2*3; m.lap(d,30,15,g='ko',ge=3)
    # város teraszai
    d=recd(X,Y,-38,-106,86,96,0,8)+n2*2.5; k=1-sm(d/13); T=20+sm((Y0+121)/4)*5+sm((Y0+93)/4)*5; m.H=m.H*(1-k)+T*k; m.W=np.minimum(m.W,sm((d-1)/5)); m.g['ut']=np.maximum(m.g['ut'],1-sm(d/3))
    # Fehéregyház fennsíkja
    d=recd(X,Y,-146,-36,84,86,0,16)+n2*4; m.lap(d,42,17,g='ko',ge=3)
    # Vár szirtje: két udvar + csarnok
    d=np.minimum(recd(X,Y,-60,62,58,58,0,10),recd(X,Y,-20,105,100,58,0,12))+n2*3; k=1-sm(d/20); z=60+sm((Y0-83)/6)*12+sm((X0+24)/5)*sm((Y0-83)/6)*6; m.H=m.H*(1-k)+z*k; m.W=np.minimum(m.W,sm((d-1)/6)); m.g['ko']=np.maximum(m.g['ko'],1-sm(d/3))
    # a fa töve
    d=np.hypot(X-FA[0],Y-FA[1])-34+n2*5; k=1-sm(d/22); m.H=np.maximum(m.H,m.H*(1-k)+(16+n2*4)*k)
    X,Y=X0,Y0
    # --- aréna- és terep-padok
    m.lap(np.hypot(X-110,Y+116)-17,15,9,g='hamu')
    m.lap(np.hypot(X-120,Y-135)-28,18,14,g='avar'); m.lap(np.hypot(X-98,Y-78)-17,12,10,g='avar'); m.lap(recd(X,Y,148,62,26,20,.3,3),14,7,g='ko')
    m.lap(recd(X,Y,152,-166,26,20,0,3),6,8,g='hamu')
    # --- utak
    U=UTAK; m.lap(recd(X,Y,150,-62,60,24,.2,10)+n2*5,44+n1*14,26); U['temeto']=m.ut([(141,-166,6),(136,-152,8),(126,-140,10),(116,-128,13.5),(110,-116,15)],3.0,7,'ut')
    U['hegyre']=m.ut([(110,-116,15),(100,-102,17),(97,-88,20),(92,-76,24),(84,-68,28),(73,-66,30)],3.0,6)
    U['alsovaros']=m.ut([(46,-84,30),(46,-92,28.5),(37,-104,26),(28,-111,25)],2.8,5) # innen híd a szurdok fölött → (0,-112,25)... 
    U['erdobe']=m.ut([(56,-42,30),(62,-32,28.5),(76,-20,24.5),(92,-6,20),(108,14,17),(122,34,15.5),(136,52,14.2),(147,62,14)],2.8,8)
    U['tisztas']=m.ut([(122,34,15.5),(112,56,13.5),(101,74,12)],2.4,7); U['szarvas']=m.ut([(147,62,14),(156,84,15.5),(150,106,17),(136,122,18),(122,134,18)],2.6,8); U['kor']=m.ut([(98,78,12),(104,98,14.5),(116,116,17.6),(120,130,18)],2.2,7)
    U['felfele']=m.ut([(102,142,18),(84,146,24),(66,150,31),(48,150,38),(33,145,44.5),(44,136,50.5),(60,128,57.5),(52,117,63.5),(41,109,70),(33,104,76.5),(28,104,78)],2.5,4.5,'ut')
    U['egyhaz']=m.ut([(-78,-78,30),(-90,-76,33),(-100,-68,36.5),(-108,-58,39.6),(-114,-48,42)],3.0,6)
    m.H+= (fbm(X/3.1,Y/3.1,3,3)*.22+fbm(X/9,Y/9,3,8)*.5)*np.clip(m.W*1.6,.10,1)
    return m
# --- barlangok: (pontok, sugár, padlómagasság-arány)
def zaj(X,Y,Z): return (vn(X*.23+5,Y*.23+Z*.17,21)+vn(X*.6,Y*.6+Z*.5,22)*.45-.72)*2.0
def capsule(P,X,Y,Z,rf=.62,fl=.45):
    """alagút-SDF egy egész töröttvonalra: a padló folytonosan követi a legközelebbi tengelypontot"""
    H=np.full(X.shape,1e3); Zf=np.zeros(X.shape); Rr=np.ones(X.shape); W=np.zeros(X.shape)
    for (ax,ay,az,ar),(bx,by,bz,br) in zip(P,P[1:]):
        dx,dy=bx-ax,by-ay; t=np.clip(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy+1e-9),0,1); h=np.hypot(X-ax-t*dx,Y-ay-t*dy); w=np.exp(-np.minimum(h,60)*2.2)+1e-30; Zf+=w*(az+(bz-az)*t); Rr+=w*(ar+(br-ar)*t); W+=w; H=np.minimum(H,h)
    Zf/=W; Rr=(Rr-1)/W; z=Z-Zf; return np.maximum(np.hypot(H,(z-Rr*.55)*.86)-Rr+zaj(X,Y,Z),-(z-.22*(vn(X*.35,Y*.35,5)-.5))*.9)
def room(X,Y,Z,c,rx,ry,h,dome=1.0):
    q=np.hypot((X-c[0])/rx,(Y-c[1])/ry); z=Z-c[2]; e=np.sqrt(q*q+(np.maximum(z,0)/h)**2); return np.maximum((e-1)*min(rx,ry,h)+zaj(X,Y,Z)*1.4,-(z-.25*(vn(X*.22,Y*.22,5)-.5))*.9)
BAR=[ # (név, pontok) – x,y,padló z,r
 ('banya1',[(-70,-139,20,3.0),(-75,-140.6,20,3.0),(-86,-146,14.8,2.8),(-100,-146,8.6,2.8),(-112,-138.5,2.4,3.0),(-114,-131,-1,3.4),(-116,-124,-1,3.6)]),
 ('banya2',[(-112,-118,-1,3.2),(-105.5,-114.5,-1,3.2),(-98,-110.5,-4.4,2.7),(-91,-112,-7.4,2.8),(-87,-114.5,-9,3.2),(-80,-118,-9,3.2),(-72,-119.6,-9,3),(-66,-121,-11.6,2.8),(-58,-115,-15.6,3),(-55,-112.5,-17,3.4),(-46,-105,-17,3.6)]),
 ('banya3',[(-117,-114,-1,3),(-118.5,-108.6,-1,3.2),(-120.5,-104.4,-3,3.4),(-121,-98,-3,3.6),(-113.4,-95,-3,3),(-104,-91,-5.6,2.6),(-94,-97,-8,2.5),(-88.5,-108,-9,2.8),(-83,-114,-9,3)]),
 ('le',[(-30,-94,-17,3.4),(-20.5,-87,-17,3.4),(-6,-84,-23,2.9),(8,-74,-30.2,2.9),(12,-60,-36.2,2.9),(3,-49.5,-42.2,3),(-8,-42,-47.8,3.1),(-3,-31,-53,3.6),(1,-26,-55,4.2),(4,-18,-55,4.4)]),
 ('fel',[(48,30,-55,4),(58.5,30,-55,3.6),(70,36,-49.6,3),(82,28,-43.6,2.8),(84,12,-36.8,2.8),(76,-2,-30,2.8),(84,-16,-23.3,2.8),(80,-32,-16.6,2.8),(66,-40,-9.8,2.8),(54,-36,-4.6,2.8),(45.5,-43.5,.0,3),(42.5,-47,2,3.2),(38,-50,2,3.4)]),
]
AKNA=[(38,-50,2,33,2.95)]
TEREM=[((-38,-100,-17),20,17,17),((-116,-120,-1),11,11,8),((-121,-98,-3),8,7,8),((-80,-118,-9),8,6.5,7),((4,22,-55),56,50,31),((38,-50,2),5,5,7)]
def sdf(m,x0,x1,y0,y1,z0,z1):
    ix=slice(int(x0-B['x0']),int(x1-B['x0'])+1); iy=slice(int(y0-B['y0']),int(y1-B['y0'])+1); H=m.H[ix,iy];W=m.W[ix,iy]; X=m.X[ix,iy];Y=m.Y[ix,iy]; gx,gy=np.gradient(m.H); G=np.sqrt(1+np.minimum(gx**2+gy**2,9))[ix,iy]
    from scipy.ndimage import map_coordinates
    out=np.zeros((X.shape[0],X.shape[1],int(z1-z0)+1),np.float32); st=np.clip((G-1.25)/1.0,0,1)*W
    for k in range(out.shape[2]):
        z=z0+k; a=(fbm(X/13+3,Y/13+z/9.,3,11))*8*st; b=(fbm(X/13,Y/13-z/9.+7,3,17))*8*st; s_=np.sin(z*.55+n3(X,Y)*5)*1.1*st
        h=map_coordinates(m.H,[X-B['x0']+a+s_,Y-B['y0']+b+s_],order=1,mode='nearest') if st.max()>0 else H
        out[:,:,k]=np.clip((z-h)/G,-6,6)
    Z=np.arange(z0,z1+1)[None,None,:]; X3=X[:,:,None]+0*Z;Y3=Y[:,:,None]+0*Z;Z3=0*X[:,:,None]+Z
    C=np.full(out.shape,1e3,np.float32)
    def put(f,lo,hi):
        a0=max(0,int(lo[0]-x0)-1);a1=min(out.shape[0],int(hi[0]-x0)+2);b0=max(0,int(lo[1]-y0)-1);b1=min(out.shape[1],int(hi[1]-y0)+2);c0=max(0,int(lo[2]-z0)-1);c1=min(out.shape[2],int(hi[2]-z0)+2)
        if a0>=a1 or b0>=b1 or c0>=c1: return
        S=(slice(a0,a1),slice(b0,b1),slice(c0,c1)); C[S]=np.minimum(C[S],f(X3[S],Y3[S],Z3[S]))
    for n,P in BAR:
        a=np.array(P); r=a[:,3].max()*2+3; put(lambda x,y,z,P=P:capsule(P,x,y,z),(a[:,0].min()-r,a[:,1].min()-r,a[:,2].min()-3),(a[:,0].max()+r,a[:,1].max()+r,a[:,2].max()+r))
    for c,rx,ry,h in TEREM: put(lambda a,b,z,c=c,rx=rx,ry=ry,h=h:room(a,b,z,c,rx,ry,h),(c[0]-rx-3,c[1]-ry-3,c[2]-3),(c[0]+rx+3,c[1]+ry+3,c[2]+h+3))
    for x,y,a,b,r in AKNA:
        C=np.minimum(C,np.maximum(np.hypot(X3-x,Y3-y)-r+.35,np.maximum(a-Z3,Z3-b)))
    return out,C
def n3(X,Y): return vn(X/31,Y/31,33)
if __name__=='__main__':
    from PIL import Image; m=build(); H=m.H; gx,gy=np.gradient(H); sh=np.clip(.55+.35*(-gx*.7+gy*.7)/np.sqrt(1+gx**2+gy**2),0,1); import matplotlib; cm=matplotlib.colormaps['terrain']((H+15)/100)[:,:,:3]; im=(np.clip(cm*sh[:,:,None]*1.3,0,1)*255).astype(np.uint8); im=Image.fromarray(im.transpose(1,0,2)[::-1]).resize((1290,1230)); im.save('/tmp/terep.png')
