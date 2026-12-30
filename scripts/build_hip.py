'''Verify the right hip pivot on both native articular surfaces and reuse the leg packer.'''
import gzip
import json
import math
import struct
from build_knee import ROOT, extract


def sphere(points):
    '''Least squares sphere centre from centred coordinates in millimetres.'''
    if len(points)<40:
        raise ValueError('Insufficient articular surface samples')
    mean = [sum(col)/len(points) for col in zip(*points)]
    rows = [[x-m for x,m in zip(p,mean)] for p in points]
    system = [[sum(p[i]*p[j] for p in rows) for j in range(3)] +
              [sum(p[i]*sum(x*x for x in p) for p in rows)/2] for i in range(3)]
    for i in range(3):
        div = system[i][i]
        if abs(div)<1e-8:
            raise ValueError('Singular articular sample')
        system[i] = [x/div for x in system[i]]
        for j in range(3):
            if j!=i:
                system[j] = [x-system[j][i]*y for x,y in zip(system[j],system[i])]
    return [x+row[-1] for x,row in zip(mean,system)]


def tissue_binding(points, pelvis, femur):
    # The capsule passes very near the head. Nearest bone alone can incorrectly
    # pin mid-surface vertices. Limit contacts to the two native ends.
    def nearest(bone):
        return [min(math.dist(p,q) for q in bone) for p in points]

    distances = [nearest(pelvis), nearest(femur)]
    start, end = [points[ds.index(min(ds))] for ds in distances]
    direction = [y-x for x,y in zip(start,end)]
    scale = sum(x*x for x in direction)
    if not scale:
        raise ValueError('Coincident hip ends')
    positions = [sum((x-y)*d for x,y,d in zip(p,start,direction))/scale for p in points]
    fixed = [i for i,t in enumerate(positions) if t<=.2 and distances[0][i]<3]
    moving = [i for i,t in enumerate(positions) if t>=.8 and distances[1][i]<3]
    if not fixed or not moving:
        raise ValueError('Missing end patches')
    return dict(pelvis=fixed, femur=moving, start=list(start), end=list(end))


def build():
    meta, raw = extract('right-hip')
    def vertices(key):
        p, = [x for x in meta['parts'] if x['id']==key]
        start = 4+6*p['first']
        return [tuple(x/10 for x in v) for v in struct.iter_unpack('<hhh',raw[start:start+6*p['size']])]

    # Pack-specific head and socket windows, not anatomical cutoffs.
    femur, pelvis = vertices('femur'), vertices('hipBone')
    head = [p for p in femur if p[0]>-90 and p[1]>852]
    pivot = sphere(head)
    socket = [p for p in pelvis if math.dist(p,pivot)<31]
    centre = sphere(socket)
    if math.dist(centre,pivot)>2 or not 23<sum(math.dist(x,pivot) for x in head)/len(head)<25:
        raise ValueError('Recheck the native hip fit')
    meta['fit'] = dict(unit='mm',head=[round(x,3) for x in pivot],socket=[round(x,3) for x in centre],
                       headSamples=len(head),socketSamples=len(socket))
    for part in meta['parts']:
        if part['pack']=='atlas-ligaments':
            part['binding']=tissue_binding(vertices(part['id']),pelvis,femur)
    return meta, raw


if __name__=='__main__':
    manifest, raw = build()
    (ROOT/'assets/atlas-hip.bin.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    (ROOT/'data/atlas-hip.json').write_bytes((json.dumps(manifest,indent=2)+'\n').encode())
    print(len(manifest['parts']), manifest['fit'])
