import json,struct,gzip,numpy as np
T={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Uint16Array':'<u2','Int16Array':'<i2','Int32Array':'<i4','Int8Array':'i1'}
def load(f):
    b=gzip.decompress(open(f,'rb').read());n=struct.unpack('<I',b[4:8])[0];d=json.loads(b[8:8+n]);o=8+n;out={}
    for off in (o,(o+3)//4*4,(o+7)//8*8):
        if off+max(a['offset']+a['length']*np.dtype(T[a['type']]).itemsize for a in d['arrays'])<=len(b): base=off
    for a in d['arrays']: out[a['name']]=np.frombuffer(b,T[a['type']],a['length'],base+a['offset'])
    return d['meta'],out
