"""Validate the ligament inventory and mesh without Blender or a browser."""
import gzip
import hashlib
import json
import re
import struct
from collections import Counter
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]


def read(stem):
    manifest = json.loads((ROOT / f'data/{stem}.json').read_text(encoding='utf8'))
    packed = (ROOT / f'assets/{stem}.bin.gz').read_bytes()
    raw = gzip.decompress(packed)
    assert len(raw) == manifest['bytes']
    assert hashlib.sha256(raw).hexdigest() == manifest['sha256']
    n = struct.unpack_from('<I', raw)[0]
    points = np.frombuffer(raw, '<i2', n*3, 4).reshape(-1, 3)
    faces = np.frombuffer(raw, '<u4', offset=4+n*6)
    return manifest, packed, points, faces


m, binary, points, indices = read('atlas-ligaments')
regional, _, other, old_indices = read('atlas-ankle')
assert m['blendSha256'] == regional['blendSha256']
assert m['asset'] == 'assets/atlas-ligaments.bin.gz'
assert (ROOT / m['credits']).is_file() and (ROOT / 'assets/CC-BY-SA-4.0.txt').is_file()
assert len(binary) == m['compressedBytes'] and hashlib.sha256(binary).hexdigest() == m['compressedSha256']
assert len(points) == m['vertices'] and len(indices) == m['triangles'] * 3
parts = m['parts']
assert len(parts) == m['objects'] == len({p['id'] for p in parts}) == 234
by_source = {p['source']: p for p in parts}
assert len(by_source) == len(parts)
bones = json.loads((ROOT / 'data/atlas-bones.json').read_text(encoding='utf8'))
assert m['blendSha256'] == bones['blendSha256']
assert m['archive'] == bones['archive'] and m['license'] == bones['license']
assert m['attribution'] == bones['attribution'] and m['sourceMember'].endswith('.blend')
assert m['collection'].startswith('3:') and m['license']=='CC BY-SA 4.0'
assert len(binary) < m['bytes'] == 4+6*len(points)+4*len(indices)
assert {p['region'] for p in parts} == {'head','neck','spine','thorax','abdomen','pelvis',
                                       'upper-limb','lower-limb','hand','foot'}
inventory = {p['source']:p['reason'] for p in m['inventory']}
assert len(inventory) == len(m['inventory']) == 191
assert not set(inventory).intersection(by_source)
assert inventory['Interosseous membrane of leg.r']=='collection-or-material-only'
assert inventory['Patellar ligament.or']=='attachment-only'
assert inventory['Lateral temporomandibular ligament.l']=='source-side-opposes-atlas-x'
assert inventory['Intertransverse ligaments.r']=='no-source-faces'
assert len(m['missing'])==7
for gap in m['missing']:
    assert not any(gap['source']+suffix in by_source for suffix in ('','.r','.l'))
assert Counter(p['side'] for p in parts) == dict(right=113, left=113, midline=8)
first = start = 0
for p in parts:
    name = p['source']
    assert p['type']=='ligament' and p['material']=='Ligament'
    assert re.search(r'\bligament\b', name, re.I)
    assert not re.search(r'part of |facet for |attachment|tendon|capsule|membrane|retinaculum', name, re.I)
    assert p['id']=='ligament.'+re.sub('[^a-z0-9.]+','-',name.lower()).replace('-.','.').strip('-')
    assert m['collection'] in p['collections'] or any(c.startswith('4:') for c in p['collections'])
    assert p['first'] == first and p['start'] == start
    assert p['size'] > 0 and p['count'] > 0 and p['count'] % 3 == 0
    faces = indices[start:start+p['count']]
    assert faces.min() >= first and faces.max() < first+p['size']
    a, b, c = points[faces].astype('i8').reshape(-1, 3, 3).transpose(1, 0, 2)
    assert np.any(np.cross(b-a, c-a), axis=1).all(), p['source']
    if p['side'] == 'midline':
        assert points[faces,0].min() <= 0 <= points[faces,0].max()
    else:
        right = p['side'] == 'right'
        assert p['source'].endswith('.r' if right else '.l')
        assert (points[faces, 0].mean() < 0) == right
        assert p['source'][:-2]+('.l' if right else '.r') in by_source
    first += p['size']
    start += p['count']
assert first == len(points) and start == len(indices)
assert points[:, 1].min() >= 0 and 15000 < points[:, 1].max() < 19000
matches = 0
for old in regional['parts']:
    if old['source'] not in by_source:
        continue
    part = by_source[old['source']]
    assert part['regionalId'] == old['id'] and part['size'] == old['size']
    assert np.array_equal(points[part['first']:part['first']+part['size']],
                          other[old['first']:old['first']+old['size']])
    # The ankle viewer consumes the original face ordering except collapsed triangles.
    old_faces = old_indices[old['start']:old['start']+old['count']]-old['first']
    triangles = old_faces.reshape(-1,3)
    a,b,c = other[triangles+old['first']].astype('i8').transpose(1,0,2)
    valid = np.any(np.cross(b-a,c-a),axis=1)
    assert np.array_equal(triangles[valid].ravel(),indices[part['start']:part['start']+part['count']]-part['first'])
    matches += 1
assert matches == 5
assert matches == len([p for p in parts if 'regionalId' in p])
assert len({points[p['first']:p['first']+p['size']].tobytes() for p in parts}) == len(parts)
assert sum(p['removedDegenerate'] for p in parts) == 136
assert all(p['reason']=='no-exact-standalone-mesh' for p in m['missing'])
print(len(parts), 'objects,', matches, 'aligned,', len(points), 'vertices,', len(indices)//3,
      'triangles,', len(binary), 'compressed bytes,', m['bytes'], 'raw bytes')
print('Omitted zero-area triangles:', sum(p['removedDegenerate'] for p in parts))
