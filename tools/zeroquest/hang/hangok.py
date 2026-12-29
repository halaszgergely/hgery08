import sys; sys.path.insert(0,'/home/claude/art/hang'); from zene import *; import json
B='/home/claude/hang/opengameart-sound-effect-'
def fr(p,k=0):
    d_,q_=p.split('/')[:-1],p.split('/')[-1]; F=sorted(glob.glob(B+'/'.join(d_)+'/**/'+q_,recursive=True)); assert F,p; f=F[k%len(F)]
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-ac','1','-ar',str(SR),'/tmp/q.wav'],check=True); a=wavfile.read('/tmp/q.wav')[1].astype(np.float32)/32768; return a
def vag(a,th=.02,elo=60): e=np.abs(a); m=e.max()+1e-9; i=np.argmax(e>m*th); j=len(e)-np.argmax(e[::-1]>m*th*.4); return a[max(0,i-elo):j]/m
def pit(a,k): t=np.arange(int((len(a)-2)/k))*k; i=t.astype(int); f=t-i; return a[i]*(1-f)+a[i+1]*f
def lp(a,f): return sosfilt(butter(2,f,fs=SR,output='sos'),a)
def hp(a,f): return sosfilt(butter(2,f,'high',fs=SR,output='sos'),a)
def env(a,at=.002,rel=None,t=None): n=len(a) if t is None else min(len(a),int(t*SR)); a=a[:n].copy(); e=np.ones(n); k=int(at*SR); e[:k]=np.linspace(0,1,k); r=int((rel or .05)*SR); r=min(r,n); e[-r:]*=np.linspace(1,0,r)**1.5; return a*e
def mix(*L):
    n=max(int(t*SR)+len(a) for a,g,t in L); o=np.zeros(n)
    for a,g,t in L: i=int(t*SR); o[i:i+len(a)]+=a*g
    return o
def ter(a,rt=1.2,w=.3): q=ir(rt)[:,0]; return (np.concatenate([a,np.zeros(int(rt*.8*SR))])+fftconvolve(a,q)[:len(a)+int(rt*.8*SR)]*w) if True else a
def nm(a,g=.9): return a/(np.abs(a).max()+1e-9)*g
rng=np.random.default_rng(2)
def zaj(t,f0,f1,q=.6): # suhogás: söpört sávzaj
    n=int(t*SR); x=rng.normal(0,1,n); o=np.zeros(n); N=24
    for k in range(N): a=n*k//N; b=min(n,n*(k+2)//N); f=f0*(f1/f0)**(k/N); s=sosfilt(butter(2,[f*(1-q/2),min(20000,f*(1+q))],'band',fs=SR,output='sos'),x[a:b]); o[a:b]+=s*np.hanning(b-a)
    return o*np.sin(np.pi*np.linspace(0,1,n)**.7)
def puffan(f=70,t=.25,p=.5): n=int(t*SR); u=np.arange(n)/SR; return np.sin(2*np.pi*np.cumsum(f*(1+p*np.exp(-u*40)))/SR)*np.exp(-u*16)
S={}; V=lambda n,L: S.__setitem__(n,L)
sw=lambda k: vag(fr('9/20-sword*/sword.*.ogg',k)); cl=lambda k: vag(fr('9/20-sword*/sword_clash*.ogg',k)); imp=lambda k: vag(fr('9/10-impact*/impact*.ogg',k)); tow=lambda k: vag(fr('12/40-wet*/*.flac',k)); br=lambda k: vag(fr('8/fleshy*/*.wav',k)); mw=lambda k: vag(fr('8/medieval*/*.wav',k)); hit=lambda k: vag(fr('10/75-cc0*/bfh1_hit*.ogg',k)); cr=lambda n: vag(fr('10/80-cc0*/'+n+'.ogg')); mon=lambda k: vag(fr('9/16-monster*/*.ogg',k)); zom=lambda n: vag(fr('10/zombie*/'+n+'.wav'))
V('lend',[nm(mix((env(zaj(.28,500+60*k,2600,.7)),1,0),(hp(pit(sw(k),.95+.05*k),1800)[:int(.3*SR)],.10,.03)),.55) for k in range(4)])
V('lendn',[nm(mix((zaj(.45,180,1300,.8),1,0),(puffan(60,.4,0)*.3,.5,.05)),.75) for k in range(3)])
V('talal',[nm(mix((env(tow(k*3)),.9,0),(env(br(k),t=.35),.55,.01),(puffan(75),.7,0),(hp(mw(k*5),2500)[:int(.2*SR)],.12,0)),.9) for k in range(5)])
V('pajzs',[nm(mix((imp(k),.9,0),(puffan(95,.2),.6,0),(env(cl(k),t=.35),.25,0)),.85) for k in range(4)])
V('harit',[nm(ter(mix((cl(k+2),1,0),(pit(cl(k),1.5),.5,.004),(puffan(120,.15),.4,0)),1.6,.35),.95) for k in range(2)])
V('torik',[nm(ter(mix((pit(imp(3),.6),1,0),(vag(fr('10/75-cc0*/bfh1_breaking*.ogg',1)),.7,.02),(puffan(50,.5),1,0)),1.4,.3),.95)])
V('krit0',[nm(mix((pit(sw(4),.8),1,0),(zaj(.3,900,3000),.4,0)),.6)]); V('krit',[nm(ter(mix((pit(tow(5),.7),1,0),(br(3),.9,.02),(br(6),.7,.10),(puffan(48,.6),1.1,0)),1.3,.25),1)])
V('gurul',[nm(lp(mix((vag(fr('11/footsteps-l*/step_cloth1.ogg')),1,0),(vag(fr('11/footsteps-l*/step_cloth3.ogg')),1,.12),(vag(fr('11/footsteps-l*/step_lth2.ogg')),.9,.28),(puffan(70,.2),.35,.1)),4200),.55)])
V('lep_ko',[nm(mix((vag(fr('11/footsteps-l*/step_lth*.ogg',k)),1,0),(hp(vag(fr('11/footsteps-l*/step_metal*.ogg',k)),900),.18,0)),.4) for k in range(4)]); V('lep_fold',[nm(lp(vag(fr('11/footsteps-l*/step_cloth*.ogg',k)),3600),.4) for k in range(4)]); V('lep_viz',[nm(vag(fr('10/40-cc0*/splash_0*.ogg',k))[:int(.5*SR)],.35) for k in range(4)])
V('erkezik',[nm(mix((puffan(62,.3),1,0),(tow(8),.5,0),(vag(fr('11/footsteps-l*/step_metal.ogg')),.4,0)),.8)])
V('gyogy',[nm(ter(mix((vag(fr('12/spell-sounds/healing.ogg')),1,0),),1.5,.3),.6)]); V('csere',[nm(mix((vag(fr('11/footsteps-l*/step_metal (2).ogg')),1,0),(pit(sw(7),1.2),.5,.05)),.5)])
V('igez',[nm(ter(pit(vag(fr('12/3-dark*/fout-01.flac')),1.0),1.8,.4),.6)]); V('verzes',[nm(mix((br(8),1,0),(br(1),.8,.05),(vag(fr('10/40-cc0*/slime_0*.ogg',2)),.8,.05)),.95)])
V('morog',[nm(vag(fr('8/dog-growl/*.ogg'))[:int(1.4*SR)],.7),nm(pit(mon(3),1.2),.7)]); V('morog_hal',[nm(pit(mon(8),1.35),.7)]); V('harap',[nm(mix((pit(mon(1),1.4)[:int(.5*SR)],.8,0),(br(2),.6,.12)),.8) for k in range(1)])
V('nyog',[nm(pit(zom(f'zombieYell{k}'),.92),.55) for k in(1,3,5,8,9)]); V('elf_hal',[nm(pit(zom(f'zombieDeath{k}'),.92),.65) for k in(1,2,3,4)])
V('ko',[nm(ter(lp(vag(fr('10/75-cc0*/bfh1_falling*.ogg',2)),2500),1.2,.3),.8)]); V('szarvas',[nm(ter(mix((pit(vag(fr('9/wolf-monster*/*.mp3')),.62),.7,0),(pit(vag(fr('9/bear*/bear_01.ogg')),.7),.7,.05),(korus(50,1.6,.8,rng,'o',5,.3,1.0)[:,0],.5,0)),2.8,.5),.95)]); V('szarvas_hal',[nm(ter(mix((pit(vag(fr('9/wolf-monster*/*.mp3')),.5),1,0),(korus(45,3,.8,rng,'a',6,.4,2)[:,0],.7,.3)),3.4,.6),.95)])
V('uvolt',[nm(ter(mix((pit(cr('monster_06'),.7),1,0),(pit(mon(5),.62),.8,.03)),2.0,.35),.95),nm(ter(pit(cr('troll_03'),.75),2,.35),.95)])
V('robb',[nm(ter(mix((puffan(42,.8,1.2),1.3,0),(lp(vag(fr('10/75-cc0*/bfh1_breaking*.ogg',k)),3000),.6,0),(lp(rng.normal(0,1,int(.6*SR))*np.exp(-np.arange(int(.6*SR))/SR*9),900),.5,0)),1.6,.3),1) for k in range(2)])
V('tuzgomb',[nm(vag(fr('11/fireball-1/*.wav'))[:int(1.6*SR)],.75)]); V('nyil',[nm(mix((zaj(.16,1500,4000),.7,0),(pit(vag(fr('10/100-cc0*/wood_hit*.ogg',2)),1.4),.8,0)),.6)]); V('nyil_ut',[nm(mix((vag(fr('10/100-cc0*/wood_hit*.ogg',4)),1,0),),.6)])
V('villam',[nm(ter(mix((vag(fr('12/spell-sounds/electricspell2.ogg')),.7,0),(hp(rng.normal(0,1,int(.25*SR))*np.exp(-np.arange(int(.25*SR))/SR*30),1200),.8,0),(puffan(38,1.2,1.5),1.2,.02)),3.0,.5),1)])
V('tuz_gy',[nm(ter(mix((vag(fr('11/fireball-1/*.wav')),.8,0),(korus(50,2.4,.7,rng,'a',6,.5,2)[:,0],.6,.2),(korus(57,2.4,.7,rng,'a',6,.5,2)[:,0],.6,.2),(puffan(45,1),.7,0)),3.6,.6),.85)])
hpq=Ins('Strings/Harp',g=.7,rel=1.6,hos=False)
arp=lambda L,g=.12: mix(*[(hpq.note(m,.6,.6,rng)[:,0],1,k*g) for k,m in enumerate(L)])
V('felvesz',[nm(ter(arp([74,81]),2,.5),.5)]); V('szint',[nm(ter(mix((arp([50,57,62,65,69,74],.09),1,0),(korus(62,1.8,.6,rng,'a',5,.4,1.2)[:,0],.5,.2)),3,.5),.7)]); V('nev',[nm(ter(arp([86,81]),1.8,.6),.22)])
V('ajto',[nm(ter(mix((pit(vag(fr('10/100-cc0*/door_open*.ogg',0)),.6),1,0),(pit(vag(fr('10/100-cc0*/wood_squeak*.ogg',1)),.55),.6,.3),(puffan(50,.4),.5,1.1)),1.8,.35),.8)]); V('racs',[nm(ter(mix(*[(pit(vag(fr('10/75-cc0*/bfh1_metal_hit*.ogg',k)),.7),.5+.1*(k%2),k*.16) for k in range(9)]),1.6,.35),.7)])
V('lift',[nm(ter(mix(*[(lp(pit(vag(fr('10/100-cc0*/metal*.ogg',k)),.6),1800),.5,k*.35) for k in range(7)]),1.6,.4),.6)]); V('menu',[nm(vag(fr('10/100-cc0*/wood_hit*.ogg',1))[:int(.09*SR)],.25)]); V('ok',[nm(ter(arp([69]),1.0,.3),.3)]); V('nem',[nm(lp(vag(fr('10/100-cc0*/wood_hit*.ogg',0)),900)[:int(.2*SR)],.4)])
V('kod',[nm(ter(mix((lp(zaj(1.8,200,900,1),4000),1,0),(korus(45,1.2,.5,rng,'u',5,.5,1)[:,0],.6,0)),3,.6),.7)]); V('ullo',[nm(ter(pit(cl(4),.8),1.0,.25),.6),nm(ter(pit(cl(1),.75),1.0,.25),.6)]); V('hollo',[nm(vag(fr('10/crow-caw/*.wav')),.4)])
V('sziv',[nm(mix((puffan(50,.25,.4),1,0),(puffan(44,.25,.4),.8,.24)),.6)]); V('csont',[nm(br(k),.5) for k in range(2)]); V('torel',[nm(vag(fr('10/75-cc0*/bfh1_breaking*.ogg',k)),.7) for k in range(3)]); V('fold',[nm(ter(lp(vag(fr('12/sand-spell/*.flac')),3500),1,.2),.8)]); V('suhan',[nm(zaj(.6,250,1800,1),.6)])
V('harang',[nm(ter(sum(np.exp(-np.arange(int(5*SR))/SR*d)*np.sin(2*np.pi*f*np.arange(int(5*SR))/SR)*a for f,a,d in((98,.8,.7),(196,1,.9),(233,.7,1.1),(294,.5,1.4),(392,.6,1.6),(587,.3,2.4),(784,.2,3))),4,.5),.8)])
o=[];J={};p=0; gap=int(.06*SR)
for n,L in S.items():
    J[n]=[]
    for a in L: a=env(a,.001,.03).astype(np.float32); J[n].append([round(p/SR,4),round(len(a)/SR,4)]); o+=[a,np.zeros(gap,np.float32)]; p+=len(a)+gap
x=np.concatenate(o); wavfile.write('/tmp/s.wav',SR,(np.clip(x,-1,1)*32767).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/s.wav','-c:a','libmp3lame','-b:a','80k',OUT+'../hangok.mp3'],check=True); json.dump(J,open(OUT+'../hangok.json','w'),separators=(',',':')); print(len(J),'hang',round(p/SR),'s',os.path.getsize(OUT+'../hangok.mp3')//1024,'KB')
def kor(a,n,T=None,g=.5,br_='64k',st=False):
    a=a[:int(T*SR)] if T else a; X=int(2.0*SR); w=np.linspace(0,1,X); y=a[:-X].copy(); y[:X]=y[:X]*np.sqrt(w)+a[-X:]*np.sqrt(1-w); r=np.sqrt((y**2).mean()); y=y/r*.08*g/.5; y=np.tanh(y); wavfile.write('/tmp/k.wav',SR,(y*32767).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/k.wav','-c:a','libmp3lame','-b:a',br_,OUT+n+'.mp3'],check=True); print(n,round(len(y)/SR,1),os.path.getsize(OUT+n+'.mp3')//1024,'KB')
wd=fr('9/mild-wind*/*.wav'); kor(lp(hp(wd,70),3500),'szel',40,.5); dn=fr('11/loopable-dungeon*/*.ogg'); kor(dn,'barlang',50,.5); dr=fr('10/water-drops/*.mp3'); n=min(len(dr),len(dn),int(45*SR)); kor(nm(dr[:n])*.7+nm(dn[:n])*.4+lp(rng.normal(0,1,n),90)*.6,'to',45,.5)
fi=fr('9/fireplace*/*.wav'); kor(hp(fi,60),'tuz',14,.5); n=int(40*SR); w2=np.resize(wd,n); kor(lp(w2,1400)*1.2+hp(np.resize(fr('11/wind/Wind2.ogg'),n),200)*.35,'erdo',40,.45)
