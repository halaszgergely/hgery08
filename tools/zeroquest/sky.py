import sys,os,urllib.request,numpy as np; sys.path.insert(0,'/home/claude/art'); from ft import *
import bpy
from PIL import Image
n=sys.argv[1]; r,F=files(n); f=[x for x in F if '_2k' in x and x.endswith(('.hdr','.exr'))][0]; o=S+'tex/'+os.path.basename(f)
if not os.path.exists(o): urllib.request.urlretrieve(f'https://raw.githubusercontent.com/zuujis-cc0/{r}/main/'+f,o)
im=bpy.data.images.load(o); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1,:,:3]; print(w,h,a.max(),np.percentile(a,[5,50,95]))
l=a.sum(2); 
from scipy.ndimage import uniform_filter; b=uniform_filter(l,15); y,x=np.unravel_index(b.argmax(),b.shape); print('nap u,v',x/w,y/h)
np.save('/home/claude/art/sky.npy',a[::4,::4])
g=lambda c:np.clip(np.where(c<.0031308,c*12.92,1.055*np.power(np.maximum(c,1e-6),1/2.4)-.055),0,1)
W,H=4096,1152
from scipy.ndimage import zoom,map_coordinates,gaussian_filter
rng=np.random.default_rng(5)
def fb(per,octv,seed): # a vízszintesen csempéző zaj: gömbre vetített 2D rács
    r=np.random.default_rng(seed); out=np.zeros((H,W),np.float32); amp=1
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    for o in range(octv):
        n=per*2**o; m=max(4,int(n*H/W*2.2)); gnd=r.random((m+3,n)).astype(np.float32); out+=amp*map_coordinates(gnd,[yy/H*m,xx/W*n],order=3,mode='grid-wrap'); amp*=.55
    return (out-out.mean())/out.std()
top=a[:int(h*.5625)]; big=np.stack([zoom(np.log1p(top[:,:,k]*4),(H/top.shape[0],W/w),order=3) for k in range(3)],2)
warp=fb(24,3,1); d=fb(40,6,2); yy,xx=np.mgrid[0:H,0:W]; d=map_coordinates(d,[yy+warp*14,xx+warp*30],order=1,mode='wrap'); 
lo=gaussian_filter(big.mean(2),6); hi=big.mean(2)-gaussian_filter(big.mean(2),40); el=1-yy/(H/1.125); k=np.clip(el*6,0,1)*np.clip(.35+np.abs(hi)*3,0,1); lig=d*.085*k
c=np.expm1(np.maximum(0,big+lig[:,:,None]))/4
# hangulat: tompább, komorabb ég, borostyán a nap körül
m=np.percentile(c[:H//2],50); c=c/m; lum=c.mean(2,keepdims=True); c=lum+(c-lum)*.80; c*=np.array([1.04,.97,.95]); zen=np.clip(el,0,1)[:,:,None]; c*=(1-.45*zen**.8); 
np.save('/home/claude/art/sky_lin.npy',c[::8,::8].astype(np.float32)); t=c*.42; t=t*(1+t/16)/(1+t)
o8=(g(t)*255+rng.random((H,W,1))).clip(0,255).astype(np.uint8); Image.fromarray(o8).save('/home/claude/art/out/eg.webp','WEBP',quality=82,method=6); Image.fromarray(o8).resize((2048,576)).save('/tmp/sky.png'); print(os.path.getsize('/home/claude/art/out/eg.webp')//1024,'KB')
