import json,struct
def load(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); o=20+n; m=struct.unpack('<I',b[o:o+4])[0]; return j,bytearray(b[o+8:o+8+m])
def save(f,j,b):
    s=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); s+=b' '*(-len(s)%4); b=bytes(b)+b'\0'*(-len(b)%4)
    open(f,'wb').write(b'glTF'+struct.pack('<III',2,28+len(s)+len(b),len(s))+b'JSON'+s+struct.pack('<I',len(b))+b'BIN\0'+b)
