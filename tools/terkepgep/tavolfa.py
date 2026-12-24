"""A távoli fák képe (assets/terkep/tavolfa.webp) a fa.py modelljeiből. A tár gyökeréből: python3 -m http.server 8099, majd
   python3 tools/terkepgep/tavolfa.py <three csomag mappája>   (kell: playwright, Chrome, opencv)"""
import os,sys
import base64,io,json
from playwright.sync_api import sync_playwright
from PIL import Image
ITT=os.path.dirname(os.path.abspath(__file__))
N=['fa_hars','fa_juhar','fa_nyir','fa_fenyo','bokor']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page();pg.on('console',lambda m:m.type=='error' and print(m.text[:300]));pg.on('pageerror',lambda e:print(e))
    pg.route('**/tk.html',lambda r:r.fulfill(path=ITT+'/tavolfa.html',content_type='text/html'));pg.route('**/three/**',lambda r:r.fulfill(path=sys.argv[1].rstrip('/')+'/'+r.request.url.split('/three/')[1],content_type='text/javascript'));pg.goto('http://localhost:8099/tk.html');pg.wait_for_function('window.kesz',timeout=60000)
    dek=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
    A=Image.new('RGBA',(4*256,2*384));M={}
    for i,n in enumerate(N[:4]):
        for k in (0,1): u,W,H=pg.evaluate("([n,a])=>fa(n,512,768,null,a)",[n,.6+k*1.57]);A.paste(dek(u).resize((256,384),Image.LANCZOS),(i*256,k*384));M[n]=[round(W*2.04,2),round(H*1.02,2)]
    import numpy as np,cv2
    a=np.array(A);al=a[...,3]>100;q=a[...,:3].astype(np.float32)
    for y in range(2):
        for x in range(4):
            s=(slice(y*384,(y+1)*384),slice(x*256,(x+1)*256));m=al[s];c=q[s];c[~m]=c[m].mean(0);b2=cv2.blur(np.where(m[...,None],q[s],0),(9,9));w=cv2.blur(m.astype(np.float32),(9,9));k=(~m)&(w>.03);c[k]=(b2/np.maximum(w,1e-4)[...,None])[k];q[s]=c
    a[...,:3]=q.astype(np.uint8);cv2.imwrite(ITT+'/../../jatekok/vizfuvar/assets/terkep/tavolfa.webp',cv2.cvtColor(a,cv2.COLOR_RGBA2BGRA),[cv2.IMWRITE_WEBP_QUALITY,88]);print(json.dumps(M));b.close()
