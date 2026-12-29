import sys; sys.argv=['x']
exec(open('/home/claude/art/export.py').read().split("if __name__")[0])
import fegyver as F
def fn(o):
    q=F.ossz(); o.p=q.p
C['fegyverek']=dict(fn=fn); export('fegyverek',2048); print(list(F.W))
