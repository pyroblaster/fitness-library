from build_knee import ROOT, extract, read
import gzip
import json
import math
import struct


def build():
    meta,packed=extract('right-hand')
    # Third digit sets the transverse direction only. It is never exported.
    g=read('functional-atlas')['structures']
    raw=gzip.decompress((ROOT/'assets/atlas-bones.bin.gz').read_bytes())
    def pts(k):
        p=next(x for x in read('atlas-bones')['parts']if x['id']==g[k]['geometry']['parts'][0]['id'])
        return [tuple(i/10 for i in v)for v in struct.iter_unpack('<hhh',raw[4+p['first']*6:4+(p['first']+p['size'])*6])]
    P,M=map(pts,['indexProximal','indexMiddle'])
    g['third']={'geometry':{'parts':[{'id':'bone.proximal-phalanx-of-third-finger-of-hand.r'}]}}
    def mean(ps):return [sum(a)/len(ps) for a in zip(*ps)]
    def diff(a,b):return [x-y for x,y in zip(a,b)]
    def norm(a):return [x/math.hypot(*a) for x in a]
    def dot(a,b):return sum(x*y for x,y in zip(a,b))
    def cross(a,b):return [a[i-2]*b[i-1]-a[i-1]*b[i-2] for i in range(3)]
    contact=[p for p in P if min(math.dist(p,q) for q in M)<2.2]
    D=norm(diff(mean(M),mean(P)))
    T=diff(mean(pts('third')),mean(P))
    V=norm(cross(D,T))
    X=norm(cross(V,D))
    C=mean(contact)
    def circle(ps):
        a,b=[sum(t)/len(ps) for t in zip(*ps)]
        ux=[(p-a,q-b) for p,q in ps]
        xx=sum(i*i for i,j in ux); yy=sum(j*j for i,j in ux);xy=sum(i*j for i,j in ux)
        rx=sum(i*(i*i+j*j)for i,j in ux)/2;ry=sum(j*(i*i+j*j)for i,j in ux)/2
        den=xx*yy-xy**2
        c=a+(rx*yy-ry*xy)/den,b+(ry*xx-rx*xy)/den
        r=sum(math.dist(c,p)for p in ps)/len(ps)
        return c,r,math.sqrt(sum((math.dist(c,p)-r)**2 for p in ps)/len(ps))
    def fit(sign):
        ps=[(dot(diff(p,C),D),dot(diff(p,C),V)) for p in contact if sign*dot(diff(p,C),X)>.6]
        (u,v),r,err=circle(ps)
        assert len(ps)>=12 and 2<r<6 and err<.6
        return [round(x+u*y+v*z,4)for x,y,z in zip(C,D,V)]
    a,b=fit(-1),fit(1)

    # Fit the pivot from both condyles. Independent radii can skew the
    # centre-to-centre line, so constrain the hinge to the local transverse.
    center=mean([a,b])
    meta['axisMM']=[[round(v+offset*x,4) for v,x in zip(center,X)] for offset in (-2,2)]
    return meta,packed


if __name__=='__main__':
    manifest,raw=build()
    (ROOT/'assets/atlas-pip.bin.gz').write_bytes(gzip.compress(raw,mtime=0))
    (ROOT/'data/atlas-pip.json').write_bytes((json.dumps(manifest,indent=2)+'\n').encode())
    print(manifest['axisMM'])
