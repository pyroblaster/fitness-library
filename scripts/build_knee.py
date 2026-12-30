'''Repack native right limb surfaces for the knee and hip viewers. Run after the ankle, bone and ligament builders.'''
from pathlib import Path
import gzip
import hashlib
import json
import struct

ROOT = Path(__file__).resolve().parents[1]


def read(key):
    return json.loads((ROOT/'data'/(key+'.json')).read_bytes())


def extract(region='right-knee'):
    if region=='right-hand':
        required={'indexProximal','indexMiddle'}
        sources=[('atlas-bones',sorted(required))]
    elif region=='right-elbow':
        required={'humerus','radius','ulna'}
        sources=[('atlas-bones',sorted(required))]
    elif region=='right-shoulder':
        required={'manubrium','scapula','clavicle','humerus','ulna','radius'}
        sources=[('atlas-bones',sorted(required))]
    elif region in ('right-knee','right-hip'):
        hip = region=='right-hip'
        bones = ['patella','hipBone'] if hip else ['patella']
        bands = ['pubofemoral','ischiofemoral'] if hip else ['acl','pcl','lcl']
        required=set(bones+bands+['femur','tibia','fibula','talus','distal'])
        sources=[('atlas-ankle', None), ('atlas-bones', bones), ('atlas-ligaments', bands)]
    else:
        raise ValueError(region)
    graph = read('functional-atlas')['structures']
    xyz, faces, parts = bytearray(), [], []
    source_hash = read(sources[0][0])['blendSha256']
    for key, ids in sources:
        manifest = read(key)
        assert manifest['blendSha256'] == source_hash
        raw = gzip.decompress((ROOT/'assets'/(key+'.bin.gz')).read_bytes())
        assert hashlib.sha256(raw).hexdigest() == manifest['sha256']
        n, = struct.unpack_from('<I', raw)
        lookup = {graph[k]['geometry']['parts'][0]['id']:k for k in ids or []}
        for part in manifest['parts']:
            name = part['id']
            if ids is None:
                if graph[name]['type'] != 'bone':
                    continue
                alias = name
            elif name in lookup:
                alias = lookup[name]
                assert part['side']==graph[alias]['side']
            else:
                continue
            first, size = part['first'], part['size']
            offset = 4+6*n+4*part['start']
            part_faces = struct.unpack_from('<%dI' % part['count'], raw, offset)
            assert first<=min(part_faces)<=max(part_faces)<first+size<=n
            start = len(xyz)//6
            parts.append(dict(id=alias,source=part['source'],pack=key,nativeId=name,atlasId=None,
                              first=start,size=size,start=len(faces),count=len(part_faces)))
            xyz.extend(raw[4+6*first:4+6*(first+size)])
            faces.extend(start+i-first for i in part_faces)
    assert {p['id'] for p in parts} >= required
    buffer = struct.pack('<I',len(xyz)//6)+xyz+struct.pack('<%dI'%len(faces),*faces)
    return dict(region=region,blendSha256=source_hash,sha256=hashlib.sha256(buffer).hexdigest(),
                bytes=len(buffer),parts=parts),buffer


if __name__=='__main__':
    manifest, raw = extract()
    (ROOT/'assets/atlas-knee.bin.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    (ROOT/'data/atlas-knee.json').write_bytes((json.dumps(manifest,indent=2)+'\n').encode())
    print(len(manifest['parts']),len(raw),manifest['sha256'])
