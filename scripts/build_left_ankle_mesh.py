"""Pack native left surfaces after checking the paired catalogue against the right rig."""
import gzip
import hashlib
import json
import struct
import numpy as np
from build_left_ankle import ROOT, generate, read, REGION


def mesh(path, stride=6):
    raw = gzip.decompress((ROOT/path).read_bytes())
    n, = struct.unpack_from('<I',raw)
    return (np.ndarray((n,3),'<i2',raw,4,(stride,2)),
            np.frombuffer(raw,'<u4',offset=4+n*stride))


def build():
    db = generate(read('functional-atlas'))
    right = read('atlas-ankle')
    reference, _ = mesh('assets/atlas-ankle.bin.gz')
    assert set(p['id'] for p in right['parts'])=={
        k for k,p in db['structures'].items() if p['region']==db['region'] and p['type']!='joint'}
    layers = {}
    for key in ('atlas-bones','atlas-ligaments'):
        layer = read(key)
        assert layer['blendSha256']==right['blendSha256']
        xyz,indices = mesh(layer['asset'])
        for part in layer['parts']:
            layers[part['id']] = (part,xyz,indices)
    tissues = read('atlas')
    vertices, triangles = mesh('assets/atlas.bin.gz',12)
    points, faces, parts = [], [], []
    first = start = 0
    for part in right['parts']:
        key = db['structures'][part['id']]['counterpart']['id']
        source = part['source'][:-2]+'.l'
        surface, = [s for s in db['structures'][key]['geometry']['parts']
                    if s['source']==source and (part['atlasId'] is None or s['rightId']==part['atlasId'])]
        code = surface['id']
        if isinstance(code,int):
            row=tissues[code-1]
            assert row['side']=='left' and row['name']+'.l'==surface['source']
            used,local = np.unique(triangles[row['start']:row['start']+row['count']],return_inverse=True)
            xyz=vertices[used]
        else:
            row,coords,indices=layers[code]
            assert row['source']==surface['source'] and row['side']=='left'
            xyz=coords[row['first']:row['first']+row['size']]
            local=indices[row['start']:row['start']+row['count']].astype(int)-row['first']
        # Check the authored frame in 0.1 mm storage units. Export only the native left data.
        ref=reference[part['first']:part['first']+part['size']]
        assert xyz.shape==ref.shape and np.max(np.abs(xyz.astype(int)*[-1,1,1]-ref))<=1, key
        assert xyz[:,0].mean()>0 and local.size and local.size%3==0, key
        assert 0<=local.min()<=local.max()<len(xyz), key
        parts.append(dict(id=key,source=surface['source'],atlasId=code if isinstance(code,int) else None,
                          pairId=code,first=first,size=len(xyz),start=start,count=local.size))
        points.append(xyz)
        faces.append((local.ravel()+first).astype('<u4'))
        first+=len(xyz)
        start+=local.size
    assert len({p['pairId'] for p in parts})==len(parts)==54
    raw=struct.pack('<I',first)+np.concatenate(points).tobytes()+np.concatenate(faces).tobytes()
    manifest=dict(region=REGION,blendSha256=right['blendSha256'],parts=parts,bytes=len(raw),
                  sha256=hashlib.sha256(raw).hexdigest())
    return manifest,raw


if __name__=='__main__':
    manifest,raw=build()
    (ROOT/'assets/atlas-ankle-left.bin.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    (ROOT/'data/atlas-ankle-left.json').write_bytes((json.dumps(manifest,indent=2)+'\n').encode())
    print(len(manifest['parts']),len(raw),manifest['sha256'])
