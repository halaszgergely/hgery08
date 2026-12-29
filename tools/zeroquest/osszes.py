import sys; sys.path.insert(0,'/home/claude/art'); import kesz; from kesz import *
import hely1
def vilag(only=None):
    w=Vil(); L=[hely1.eletfa,hely1.temeto,hely1.hamuszallas]
    try:
        import hely2; L+=[hely2.varos,hely2.egyhaz]
    except ImportError: pass
    try:
        import hely3; L+=[hely3.banya,hely3.alvilag,hely3.erdo,hely3.var]
    except ImportError: pass
    import szoras; L.append(szoras.szor)
    for f in L:
        if only and f.__name__ not in only: continue
        a=len(w.parts); f(w); print(f.__name__,sum(len(p[4]) for p in w.parts[a:]),flush=True)
    return w
if __name__=='__main__':
    o=[x for x in sys.argv[1:] if not x.isdigit()]; r=[int(x) for x in sys.argv[1:] if x.isdigit()]; w=vilag(o or None); build(w,'/home/claude/zq/adat/vilag.bin',(-215,215,-205,205),rays=r[0] if r else 32); kesz.utdiag(w)
