# textúra letöltése a CC0-tükörből: ft.py név [név…]
import sys,subprocess,os,re,urllib.request,urllib.parse,json
S='/home/claude/src/'; cat={}
for l in open('/tmp/cat.tsv'):
    t=l.rstrip('\n').split('\t'); cat.setdefault(t[3],t[2])
def tree(r):
    d=S+'_t_'+r
    if not os.path.isdir(d): subprocess.run(['git','clone','-q','--filter=blob:none','--no-checkout','--depth','1','https://github.com/zuujis-cc0/'+r+'.git',d],check=True)
    return subprocess.run(['git','-C',d,'ls-tree','-r','--name-only','-z','HEAD'],capture_output=True,text=True).stdout.split('\0')
def files(n): r=cat[n]; return r,[f for f in tree(r) if f.startswith(n+'/')]
if __name__=='__main__':
    for n in sys.argv[1:]:
        if n.startswith('?'): r,F=files(n[1:]); print(r,[f.split('/',1)[1] for f in F][:40]); continue
        if n not in cat: print('nincs',n); continue
        r,F=files(n); os.makedirs(S+'tex/'+n,exist_ok=True)
        for f in F:
            b=os.path.basename(f)
            if re.search(r'\.(jpg|png|webp|zip|glb)$',b,re.I) and not re.search(r'_?(2k|4k|8k|16k|2K|4K|8K)',b,re.I):
                o=S+'tex/'+n+'/'+b
                if not os.path.exists(o):
                    try: urllib.request.urlretrieve(f'https://raw.githubusercontent.com/zuujis-cc0/{r}/main/'+urllib.parse.quote(f),o)
                    except Exception as e: print(n,b,e)
        print(n,[ (x,os.path.getsize(S+'tex/'+n+'/'+x)//1024) for x in os.listdir(S+'tex/'+n)])
