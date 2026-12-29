# Poly Haven modell letöltése (1k gltf): fm.py név…
import sys,os,urllib.request,urllib.parse; sys.path.insert(0,'/home/claude/art'); from ft import *
for n in sys.argv[1:]:
    if n not in cat: print('nincs',n); continue
    r,F=files(n); 
    for f in F:
        p=f.split('/')
        if '1k' not in p[1:2]: continue
        o=S+'mod/'+n+'/'+'/'.join(p[2:]); os.makedirs(os.path.dirname(o),exist_ok=True)
        if not os.path.exists(o):
            try: urllib.request.urlretrieve(f'https://raw.githubusercontent.com/zuujis-cc0/{r}/main/'+urllib.parse.quote(f),o)
            except Exception as e: print(n,e)
    print(n,[x for x in os.listdir(S+'mod/'+n)] if os.path.isdir(S+'mod/'+n) else F[:4])
