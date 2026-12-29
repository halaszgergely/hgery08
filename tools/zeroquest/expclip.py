import pickle,numpy as np,json; from pose import *
import importlib.util,sys
def pack(path,head,arrs):
    import gzip
    off=0;bl=[];head=dict(head);head['buf']={}
    for k,a in arrs.items():
        a=np.ascontiguousarray(a); b=a.tobytes(); pad=(-len(b))%4; head['buf'][k]=[str(a.dtype),off,int(a.size)]; bl.append(b+b'\0'*pad); off+=len(b)+pad
    h=json.dumps(head,separators=(',',':'),ensure_ascii=False).encode(); h+=b' '*((-len(h))%4)
    with gzip.GzipFile(path,'wb',9,mtime=0) as f: f.write(np.array([len(h)],'<u4').tobytes()+h+b''.join(bl))
if __name__=='__main__':
    C=pickle.load(open('clips.pkl','rb')); out={};Q=[];PP=[];o=0
    print('root q',{tuple(np.round(v['q'][0,0],3)) for v in C.values()})
    pel=R0['pelvis'][:3,3]
    for k,v in C.items():
        q=np.array(v['q'],float).copy(); n=len(q)
        for f in range(1,n): 
            s=np.sign((q[f]*q[f-1]).sum(1)); s[s==0]=1; q[f]*=s[:,None]
        p=v['p']+pel; Q.append(np.round(np.clip(q,-1,1)*32767).astype(np.int16)); PP.append(np.round(p*8000).astype(np.int16))
        e=dict(f=n,r=v['fps'],o=o); o+=n
        # penge- és ököl-sebesség → aktív ablak
        if k[0] in 'mtdof' and len(k)<=4 and any(ch.isupper() for ch in k):
            tp={}
            for H in('handR','handL'):
                t=[]
                for f in range(n):
                    G=world(v['q'][f],v['p'][f]); t.append((G[IX[H]]@np.array([0,.08,.85 if k[0]!='f' else .1,1]))[:3])
                t=np.array(t); sp=np.linalg.norm(np.gradient(t,axis=0),axis=1)*v['fps']; tp[H]=(sp,t)
            H='handL' if k[0]=='o' else 'handR'
            if k[0]=='f': H=max(tp,key=lambda h:tp[h][0].max())
            sp,t=tp[H]; i=int(sp[2:-2].argmax())+2; a=b=i; th=sp[i]*.5
            while a>0 and sp[a-1]>th:a-=1
            while b<n-1 and sp[b+1]>th:b+=1
            e['w']=[round(a/v['fps'],3),round((b+1)/v['fps'],3)]; e['h']=H[-1]; e['v']=round(float(sp[i]),1)
            print(k,n,round(n/v['fps'],2),e['w'],H,e['v'],'reach',np.round(-t[a:b+1,1].min(),2),'z',np.round(t[a,2],1),np.round(t[b,2],1))
        out[k]=e
    pack('/home/claude/art/out/mozgas.bin',dict(bones=N,clips=out),dict(q=np.concatenate(Q),p=np.concatenate(PP)))
