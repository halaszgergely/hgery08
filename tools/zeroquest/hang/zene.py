# Zenekar VSCO-2-CE (CC0) hangmintákból + szintetizált kórus; saját szerzemények
import numpy as np,glob,os,re,sys,pickle,subprocess
from scipy.io import wavfile; from scipy.signal import fftconvolve,resample_poly,butter,sosfilt,sosfiltfilt
from scipy.ndimage import uniform_filter1d
R='/home/claude/hang/VSCO-2-CE/'; SR=44100; OUT='/home/claude/zq/adat/zene/'; os.makedirs(OUT,exist_ok=True)
PC={'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
def midi(s): m=re.match(r'([a-g])([#b]?)(-?\d)',s); return PC[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
def rd(f):
    import soundfile
    a,sr=soundfile.read(f,dtype='float32',always_2d=True); a=a[:,:2] if a.shape[1]>1 else np.repeat(a,2,1)
    if sr!=SR: from math import gcd; g=gcd(sr,SR); a=resample_poly(a,SR//g,sr//g,axis=0).astype(np.float32)
    return a
def f0(x,pc,lo=20,hi=110): # alaphang: a névből vett hangosztályhoz legközelebbi oktáv autokorrelációval
    m=x.mean(1); i=int(np.argmax(uniform_filter1d(np.abs(m),2000))); s=m[i+4000:i+4000+16384]; 
    if len(s)<8192: s=m[len(m)//4:len(m)//4+16384]
    s=s-s.mean(); n=len(s); F=np.fft.rfft(s*np.hanning(n),2*n); ac=np.fft.irfft(np.abs(F)**2)[:n]; ac/=ac[0]+1e-9; best=None
    for o in range(0,9):
        if not lo<=12*(o+1)+pc<=hi: continue
        for dt in np.linspace(-.6,.6,25):
            f=440*2**((12*(o+1)+pc-69+dt)/12); L=SR/f
            if L<20 or L>n/2.2: continue
            v=np.interp(L,np.arange(n),ac)*(1+.012*o)
            if best is None or v>best[0]: best=(v,12*(o+1)+pc,dt)
    return best[1],best[2]
class Ins:
    def __init__(s,d,rx=r'_([A-G]#?)(\d)[_.]',vel=None,rel=.35,att=0,g=1.,pan=0,hos=True,perc=False,lo=20,hi=110):
        s.S=[]; s.rel=rel;s.att=att;s.g=g;s.pan=pan;s.hos=hos
        c='/tmp/ins_'+re.sub(r'\W','_',d)+'.pkl'
        if os.path.exists(c): s.S=pickle.load(open(c,'rb')); return
        for f in sorted(glob.glob(R+glob.escape(d)+'/*.wav')):
            b=os.path.basename(f); m=re.search(rx,b)
            if not m: continue
            x=rd(f); e=np.abs(x).max(1); k=np.argmax(e>e.max()*.02); x=x[max(0,k-200):]; p,dt=f0(x,(PC[m[1][0].lower()]+(1 if '#' in m[1] else 0))%12,lo,hi); v=re.search(r'_(v\d|pp|p|mp|mf|f|ff)[_.]',b); v={'v1':.35,'v2':.65,'v3':1,'pp':.2,'p':.35,'mp':.5,'mf':.65,'f':.9,'ff':1}.get(v[1],.6) if v else .6; r=np.sqrt((x**2).mean()); s.S.append((p,dt,v,x/(np.abs(x).max()+1e-9)))
        assert s.S,d; pickle.dump(s.S,open(c,'wb'))
    def note(s,m,dur,vel,rng):
        P=min(abs(a[0]-m) for a in s.S); C=[a for a in s.S if abs(a[0]-m)==P]; V=min(abs(a[2]-vel) for a in C); C=[a for a in C if abs(a[2]-vel)<V+.05]; p,dt,v,x=C[rng.integers(len(C))]
        k=2**((m-p-dt)/12); n=int((dur+s.rel)*SR); need=int(n*k)+2; 
        if len(x)<need and s.hos: # meghosszabbítás áttűnéssel a kitartott részből
            a,b=int(len(x)*.30),int(len(x)*.72); mid=x[a:b]; X=int(.25*SR); y=x[:b].copy(); w=np.linspace(0,1,X)[:,None]
            while len(y)<need: y=np.concatenate([y[:-X],y[-X:]*np.sqrt(1-w)+mid[:X]*np.sqrt(w),mid[X:]])
            x=y
        t=np.arange(min(n,int((len(x)-2)/k)))*k; i=t.astype(int); f=(t-i)[:,None].astype(np.float32); y=x[i]*(1-f)+x[i+1]*f; e=np.ones(len(y),np.float32); r=int(s.rel*SR); d=int(dur*SR)
        if len(y)>d: q=len(y)-d; e[d:]=np.cos(np.linspace(0,1,q)*np.pi/2)**1.5
        if s.att: a=min(len(y),int(s.att*SR)); e[:a]*=np.linspace(0,1,a)**1.2
        return y*e[:,None]*(vel**1.3)*s.g
def korus(m,dur,vel,rng,vow='a',n=7,att=.55,rel=.9):
    N=int((dur+rel)*SR); t=np.arange(N)/SR; f=440*2**((m-69)/12); F={'a':[(730,90,1),(1090,110,.55),(2440,160,.28),(3300,250,.14)],'o':[(480,80,1),(850,100,.45),(2350,170,.12),(3100,250,.07)],'u':[(320,70,1),(700,90,.25),(2300,200,.05)]}[vow]; out=np.zeros((N,2))
    for v in range(n):
        d=rng.normal(0,7); vib=.0045*np.sin(2*np.pi*(4.8+rng.uniform(-.5,.6))*t+rng.uniform(0,6))*np.clip(t/1.2,0,1); dr=np.cumsum(rng.normal(0,1,N//2000+2)); dr=np.interp(t*SR/2000,np.arange(len(dr)),dr)*.0006; ph=2*np.pi*np.cumsum(f*2**(d/1200)*(1+vib+dr))/SR; s=np.zeros(N); K=int(min(26,5200/f))
        for k in range(1,K+1): fk=f*k; g=sum(a*np.exp(-.5*((fk-c)/(b*1.6))**2) for c,b,a in F)+.02; s+=np.sin(ph*k+rng.uniform(0,6))*g/k**.55
        no=rng.normal(0,1,N); no=sosfilt(butter(2,[900,3200],'band',fs=SR,output='sos'),no)*.05; pa=(v+.5)/n; y=(s+no)*np.clip((t-rng.uniform(0,.08))/att,0,1)**1.4; out[:,0]+=y*np.sqrt(1-pa); out[:,1]+=y*np.sqrt(pa)
    e=np.ones(N); d=int(dur*SR); e[d:]=np.cos(np.linspace(0,1,N-d)*np.pi/2)**1.6; return (out*e[:,None]/n*.62*vel).astype(np.float32)
def ir(rt=3.4,pre=.02,lp=5200,seed=1):
    r=np.random.default_rng(seed); n=int(rt*1.25*SR); t=np.arange(n)/SR; x=r.normal(0,1,(n,2))*np.exp(-6.9*t/rt)[:,None]; hi=sosfilt(butter(2,lp,fs=SR,output='sos'),x,axis=0); lo=sosfilt(butter(2,1500,fs=SR,output='sos'),x,axis=0); m=np.exp(-t*1.6)[:,None]; y=hi*m+lo*(1-m); y=sosfilt(butter(1,120,'high',fs=SR,output='sos'),y,axis=0); y[:int(.006*SR)]*=.2; return np.concatenate([np.zeros((int(pre*SR),2)),y])/np.sqrt((y**2).sum(0)).mean()
class Dal:
    def __init__(s,bpm,hossz,seed=1): s.b=60/bpm; s.N=int((hossz*s.b+7)*SR); s.h=hossz; s.dry=np.zeros((s.N,2),np.float32); s.wet=np.zeros((s.N,2),np.float32); s.r=np.random.default_rng(seed)
    def put(s,y,t,g=1.,wet=.5,pan=0):
        i=int(t*SR); 
        if i<0: y=y[-i:]; i=0
        n=min(len(y),s.N-i); 
        if n<=0: return
        p=np.array([np.sqrt(max(0,1-pan)),np.sqrt(max(0,1+pan))]); y=y[:n]*g*p; s.dry[i:i+n]+=y*(1-wet*.55); s.wet[i:i+n]+=y*wet
    def n(s,ins,t,d,m,v=.6,wet=.5,hum=.012,g=1.):
        if isinstance(m,str): m=midi(m)
        s.put(ins.note(m,d*s.b,min(1,v*(1+s.r.normal(0,.05))),s.r),t*s.b+s.r.normal(0,hum),g,wet,ins.pan)
    def seq(s,ins,t,txt,v=.6,wet=.5,leg=1.0,tr=0,g=1.): # "d4:1 f4:.5 -:1 (d4,f4):2"
        for x in txt.split():
            a,d=x.split(':'); d=float(d); ac=1.25 if a.endswith('!') else 1; a=a.rstrip('!')
            if a!='-':
                for q in a.strip('()').split(','): s.n(ins,t,d*leg,midi(q)+tr,v*ac,wet,g=g)
            t+=d
        return t
    def k(s,t,d,ch,v=.5,vow='a',n=6): [s.put(korus(midi(c) if isinstance(c,str) else c,d*s.b,v,s.r,vow,n),t*s.b,1,.75,(i/(max(1,len(ch)-1))-.5)*.5) for i,c in enumerate(ch)]
    def ut(s,P,t,k,v=.7,wet=.5,hang=None):
        X=P[k]
        if k=='tim':
            m=midi(hang or 'd2'); 
            while m<40: m+=12
            q=min(X,key=lambda a:abs(a[0]-m)+s.r.random()*.3); f=2**((m-q[0])/12); x=q[2]; tt=np.arange(int((len(x)-2)/f))*f; i=tt.astype(int); y=x[i]
        else: y=X[s.r.integers(len(X))]
        s.put(y*v**1.4,t*s.b+s.r.normal(0,.006),1.,wet)
    def perg(s,P,t,d,hang='d2',v0=.15,v1=.8): # üstdob-tremoló
        n=int(d*s.b*13); [s.ut(P,t+d*i/n,'tim',v0+(v1-v0)*(i/n)**1.5,.6,hang) for i in range(n)]
    def ki(s,nev,wet=.62,rt=3.4,loop=True,cel=-17.5):
        w=np.stack([fftconvolve(s.wet[:,c],ir(rt)[:,c]) for c in(0,1)],1)[:s.N]; x=s.dry+w*wet; L=int(s.h*s.b*SR)
        if loop: # a farok a dal elejére lapolva → zökkenőmentes ismétlés
            y=x[:L].copy(); q=x[L:]; y[:len(q)]+=q; x=y
        x=sosfiltfilt(butter(1,32,'high',fs=SR,output='sos'),x,axis=0); r=np.sqrt(uniform_filter1d((x**2).mean(1),int(.4*SR))); lvl=np.sqrt(np.mean(np.sort(r**2)[-len(r)//2:])); x=x/lvl*10**(cel/20); x=np.tanh(x*1.05)/1.05; pk=np.abs(x).max(); x*=min(1,.95/pk)
        wavfile.write('/tmp/z.wav',SR,(x*32767).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/z.wav','-c:a','libmp3lame','-b:a','112k',OUT+nev+'.mp3'],check=True); print(nev,round(len(x)/SR,1),'s',os.path.getsize(OUT+nev+'.mp3')//1024,'KB csúcs',round(pk,2),flush=True)
def zenekar():
    I={}
    I['vn']=Ins('Strings/Violin Section/susVib',g=.55,att=.10,rel=.5,pan=-.45); I['vns']=Ins('Strings/Violin Section/Spic',g=.6,rel=.25,pan=-.45,hos=False); I['vnt']=Ins('Strings/Violin Section/Trem',g=.45,att=.15,rel=.5,pan=-.4)
    I['va']=Ins('Strings/Viola Section/susvib',g=.55,att=.10,rel=.5,pan=-.1); I['vas']=Ins('Strings/Viola Section/spic',g=.6,rel=.25,pan=-.1,hos=False)
    I['vc']=Ins('Strings/Cello Section/susvib',g=.65,att=.07,rel=.5,pan=.3); I['vcs']=Ins('Strings/Cello Section/spic',g=.8,rel=.25,pan=.3,hos=False); I['vct']=Ins('Strings/Cello Section/trem',g=.5,att=.2,rel=.5,pan=.3)
    I['cb']=Ins('Strings/Solo Contrabass/SusVib',rx=r'_([A-G]#?)(\d)_',g=.7,att=.05,rel=.5,pan=.45); I['cbs']=Ins('Strings/Solo Contrabass/Spic',lo=28,hi=62,rx=r'_([A-G]#?)(\d)_',g=.9,rel=.3,pan=.45,hos=False)
    I['sv']=Ins('Strings/Solo Violin/Arco Vib',g=.6,att=.05,rel=.45,pan=-.12); I['hp']=Ins('Strings/Harp',g=.7,rel=1.6,pan=-.3,hos=False)
    I['hn']=Ins('Brass/F Horn/sus',g=.6,att=.03,rel=.4,pan=-.25); I['hns']=Ins('Brass/F Horn/stac',g=.8,rel=.3,pan=-.25,hos=False); I['tb']=Ins('Brass/Tenor Trombone/sus',g=.6,att=.02,rel=.35,pan=.2); I['tbs']=Ins('Brass/Tenor Trombone/stac',g=.8,rel=.3,pan=.2,hos=False); I['tu']=Ins('Brass/Tuba/sus',g=.7,att=.02,rel=.35,pan=.3)
    I['fl']=Ins('Woodwinds/Flute/susvib',g=.5,att=.05,rel=.4,pan=.05); I['ob']=Ins('Woodwinds/Oboe/Vib',g=.45,att=.04,rel=.35,pan=.1)
    return I
def orgona():
    o=Ins.__new__(Ins); o.S=[]; o.rel=.5;o.att=.03;o.g=.5;o.pan=0;o.hos=True
    for f in sorted(glob.glob(R+'Keys/Organ/Loud/Rode_Man3Open_*.wav')): k=int(re.search(r'_(\d+)\.wav',f)[1]); x=rd(f); e=np.abs(x).max(1); i=np.argmax(e>e.max()*.02); o.S.append([k,0,.6,x[i:]/(np.abs(x).max()+1e-9)])
    for s in o.S: s[0]+=35
    return o
def utok():
    P={}; L=lambda p:[rd(f) for f in sorted(glob.glob(R+p))]; nm=lambda X,g:[x[np.argmax(np.abs(x).max(1)>np.abs(x).max()*.03):]/np.abs(x).max()*g for x in X]
    P['nagy']=nm(L('VSCO 1 Percussion/drums/other/ethnic/giant/mallet/*_f*_*.wav'),1.); P['dob']=nm(L('VSCO 1 Percussion/drums/bass/*.wav')[:6],1.); P['gong']=nm([rd(f) for f in sorted(glob.glob(R+'VSCO 1 Percussion/varMetal/Gong/**/*.wav',recursive=True))][:4],.8); P['cin']=nm(L('VSCO 1 Percussion/varMetal/Cymbals/clash/*.wav')[:4],.6); P['sus']=nm(L('VSCO 1 Percussion/varMetal/Cymbals/susp/*.wav')[:6],.6)
    T=[]
    for f in sorted(glob.glob(R+'Percussion/Timpani/Timpani*_Hit_v3*.wav')):
        x=rd(f); x=x/np.abs(x).max(); q=x.mean(1)[2000:2000+32768]; q=q*np.hanning(len(q)); F=np.abs(np.fft.rfft(q,65536)); k=F[60:800].argmax()+60; T.append((69+12*np.log2(k*SR/65536/440),0,x))
    P['tim']=T; print('üstdob',sorted({round(t[0],1) for t in T})); return P
