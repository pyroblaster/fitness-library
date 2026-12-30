"""Right elbow. Native bone coordinates in mm, independent fixed drawing axes."""
from build_knee import ROOT, extract, read
import gzip
import json
import math
import struct

def circle(ps):
    a,b=[sum(t)/len(ps) for t in zip(*ps)]
    ux=[(p-a,q-b) for p,q in ps]
    xx=sum(i*i for i,j in ux); yy=sum(j*j for i,j in ux);xy=sum(i*j for i,j in ux)
    rx=sum(i*(i*i+j*j)for i,j in ux)/2;ry=sum(j*(i*i+j*j)for i,j in ux)/2
    den=xx*yy-xy**2
    c=a+(rx*yy-ry*xy)/den,b+(ry*xx-rx*xy)/den
    r=sum(math.dist(c,p)for p in ps)/len(ps)
    return c,r,math.sqrt(sum((math.dist(c,p)-r)**2 for p in ps)/len(ps))

def insertion_samples(bones):
    # Closest native vertices are QA probes only. Never render them as footprints.
    graph = read('functional-atlas')['structures']
    atlas = read('atlas')
    src = gzip.decompress((ROOT/'assets/atlas.bin.gz').read_bytes())
    n, = struct.unpack_from('<I',src)
    samples = {}
    for key,code in [('biceps',328),('triceps',336),('brachialis',56),
                     ('pronatorTeres',604),('pronatorQuadratus',462)]:
        row = atlas[code-1]
        assert row['side']=='right' and key[:4].lower() in row['name'].lower()
        bone, = graph[key]['insertionBones']
        indices = struct.unpack_from('<%dI'%row['count'],src,4+12*n+4*row['start'])
        points = [tuple(x/10 for x in struct.unpack_from('<hhh',src,4+12*i)) for i in sorted(set(indices))]
        gap,vertex = min((math.dist(p,q),j) for p in points if p[1]<1140
                         for j,q in enumerate(bones[bone]))
        assert gap<1
        samples[key] = dict(atlasId=code,bone=bone,vertex=vertex,gapMM=round(gap,3))
    return samples


def build():
    meta, raw = extract('right-elbow')
    bones = {}
    for part in meta['parts']:
        start = 4 + 6*part['first']
        bones[part['id']] = [tuple(x/10 for x in v) for v in
                             struct.iter_unpack('<hhh', raw[start:start+6*part['size']])]
    h, r, u = (bones[k] for k in ('humerus','radius','ulna'))
    centers = {}
    def fit(key, section, fixed, coordinate):
        assert len(section)>=12
        center, radius, error = circle(section)
        assert error<1.2 and 6<radius<16
        point = list(map(lambda x:round(x,4), center))
        point.insert(fixed, coordinate)
        centers[key] = point

    def condyle(key, x):
        fit(key, [(y,z) for a,y,z in h if abs(a-x)<3 and y<1113 and (z>-39 or y<1098)],0,x)

    condyle('trochlea',-208)
    condyle('capitulum',-238)
    fit('radialHead',[(x,z) for x,y,z in r if abs(y-1083)<2],1,1083)
    fit('ulnarHead',[(x,z) for x,y,z in u if abs(y-867)<2.5],1,867)
    # Independent check of the trochlear centre against the facing notch.
    distal = [q for q in h if q[1]<1128]
    notch = [(y,z) for x,y,z in u if abs(x+207)<3 and 1081<y<1113 and z<-14
             and min(math.dist((x,y,z),q) for q in distal)<5]
    assert math.dist(circle(notch)[0],centers['trochlea'][1:])<3
    meta['centersMM'] = centers
    meta['probes'] = insertion_samples(bones)
    return meta, raw


if __name__=='__main__':
    manifest, raw = build()
    (ROOT/'assets/atlas-elbow.bin.gz').write_bytes(gzip.compress(raw,mtime=0))
    (ROOT/'data/atlas-elbow.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8')
    print(manifest['centersMM'])
