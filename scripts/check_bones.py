"""Validate the static bone bundle without Blender or a browser."""
import gzip
import hashlib
import json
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


m, binary, points, indices = read('atlas-bones')
regional, _, other, old_indices = read('atlas-ankle')
assert m['blendSha256'] == regional['blendSha256']
assert m['asset'] == 'assets/atlas-bones.bin.gz'
assert (ROOT / m['credits']).is_file() and (ROOT / 'assets/CC-BY-SA-4.0.txt').is_file()
assert len(binary) == m['compressedBytes'] and hashlib.sha256(binary).hexdigest() == m['compressedSha256']
assert len(points) == m['vertices'] and len(indices) == m['triangles'] * 3
parts = m['parts']
assert len(parts) == m['objects'] == len({p['id'] for p in parts}) == 210
by_source = {p['source']: p for p in parts}
assert len(by_source) == len(parts)
assert Counter(p['region'] for p in parts) == dict(head=29, spine=26, thorax=27, pelvis=2,
    hand=54, foot=54, **{'upper-limb':10, 'lower-limb':8})
assert Counter(p['side'] for p in parts) == dict(right=87, left=87, midline=36)
first = start = 0
for p in parts:
    assert p['first'] == first and p['start'] == start
    assert p['size'] > 0 and p['count'] > 0 and p['count'] % 3 == 0
    faces = indices[start:start+p['count']]
    assert faces.min() >= first and faces.max() < first+p['size']
    a, b, c = points[faces].astype('i8').reshape(-1, 3, 3).transpose(1, 0, 2)
    assert np.any(np.cross(b-a, c-a), axis=1).all(), p['source']
    if p['side'] != 'midline':
        right = p['side'] == 'right'
        assert p['source'].endswith('.r' if right else '.l')
        assert (points[faces, 0].mean() < 0) == right
        assert p['source'][:-2]+('.l' if right else '.r') in by_source
    first += p['size']
    start += p['count']
assert first == len(points) and start == len(indices)
assert points[:, 1].min() >= 0 and 16000 < points[:, 1].max() < 19000
matches = 0
for old in regional['parts']:
    if old['source'] not in by_source:
        continue
    part = by_source[old['source']]
    assert part['regionalId'] == old['id'] and part['size'] == old['size']
    assert np.array_equal(points[part['first']:part['first']+part['size']],
                          other[old['first']:old['first']+old['size']])
    matches += 1
assert matches == 30
print(len(parts), 'objects,', matches, 'aligned,', len(points), 'vertices,', len(indices)//3,
      'triangles,', len(binary), 'compressed bytes,', m['bytes'], 'raw bytes')
print('Omitted zero-area triangles:', sum(p['removedDegenerate'] for p in parts))
