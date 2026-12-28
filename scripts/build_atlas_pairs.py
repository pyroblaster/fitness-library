"""Build the offline Detailed Atlas counterpart directory from the shipped model."""
import argparse
import gzip
import hashlib
import json
import struct
from collections import Counter
from pathlib import Path

if struct.pack('=I', 1) != struct.pack('<I', 1):
    raise RuntimeError('Atlas index buffers use little-endian uint32')

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/atlas-pairs.json'
OPPOSITE = {'left': 'right', 'right': 'left'}
SUFFIX = {'left': '.l', 'right': '.r'}


def catalogue(stem):
    return json.loads((ROOT / f'data/{stem}.json').read_text(encoding='utf8'))


def bounds(stem, records, stride, manifest=None):
    """Use only the referenced vertices of each independent surface, in 0.1 mm units."""
    raw = gzip.decompress((ROOT / f'assets/{stem}.bin.gz').read_bytes())
    if manifest and hashlib.sha256(raw).hexdigest() != manifest['sha256']:
        raise ValueError(stem)
    n = struct.unpack_from('<I', raw)[0]
    indices = memoryview(raw)[4+n*stride:].cast('I')
    result = {}
    exceptional = {}
    for part in records:
        start, count = part['start'], part['count']
        used = set(indices[start:start+count])
        assert used and max(used) < n and start+count <= len(indices)
        points = [struct.unpack_from('<hhh', raw, 4+i*stride) for i in sorted(used)]
        if part['id'] in (253, 254):
            exceptional[part['id']] = points
        result[part['id']] = [(min(axis), max(axis)) for axis in zip(*points)]
    if exceptional:
        # Row 253 lacks a suffix. Verify the complete indexed point correspondence
        # on the quantization grid before accepting this particular exception.
        left, right = exceptional[253], exceptional[254]
        assert len(left) == len(right)
        for (x,y,z), (u,v,w) in zip(left,right):
            assert max(abs(x+u), abs(y-v), abs(z-w)) <= 1
    return result


def entries():
    directory = catalogue('atlas')
    inventory = catalogue('atlas-tissue-inventory')
    tissues = {}
    for area, group in inventory['byRegion'].items():
        for side, objects in group.items():
            for obj in objects:
                for surface in obj['surfaces']:
                    if 'meshId' not in surface:
                        continue
                    key = surface['meshId']
                    item = directory[key-1]
                    kind = 'tendon' if item['tendon'] else 'muscle'
                    assert key not in tissues and kind == surface['atlasTissue']
                    assert (area, side) == (item['area'], item['side'])
                    slot = surface['slot']
                    tissues[key] = dict(id=key, type=kind, source=obj['source'], name=item['name'],
                                         region=area, side=side, mesh=obj['mesh'], slot=slot,
                                         material=obj['materials'][slot], standalone=item['standalone'],
                                         start=item['start'], count=item['count'])
    assert sorted(tissues) == list(range(1, len(directory)+1))
    assert len({(p['name'], p['side'], p['tendon']) for p in directory}) == len(directory)
    records = [tissues[k] for k in sorted(tissues)]
    boxes = bounds('atlas', records, 12)
    for kind in ('bone', 'ligament'):
        manifest = catalogue('atlas-'+kind+'s')
        assert manifest['blendSha256'] == inventory['source']['blendSha256']
        layer = []
        for p in manifest['parts']:
            assert p['id'].startswith(kind+'.') and p.get('type',kind)==kind
            layer.append(dict(id=p['id'], type=kind, region=p['region'], side=p['side'],
                              source=p['source'], start=p['start'], count=p['count']))
        boxes.update(bounds('atlas-'+kind+'s', layer, 6, manifest))
        records.extend(layer)
    return records, boxes, inventory['source']['blendSha256']


def classify(row, box):
    source, side = row['source'], row['side']
    # The pinned unsuffixed instance uses the right object's mesh data with negative
    # transform determinant. Only allow the audited row, with its original mid tag.
    if row['id'] == 253 and source == 'Iliocostalis colli muscle':
        assert side == 'mid' and row['mesh'] == source and row['slot'] == 0 and box[0][0] > 0
        row.update(atlasSide=side, side='left', evidence='verified-unsuffixed-instance')
        return source
    if side in ('mid', 'midline'):
        assert not source.endswith(('.l','.r')) and box[0][0]<=0<=box[0][1], source
        row.update(status='midline', counterpartId=None)
        return None
    assert side in OPPOSITE and source.endswith(SUFFIX[side]), source
    assert (sum(box[0]) > 0 if side=='left' else sum(box[0]) < 0), source
    return source[:-2]


def compatible(a,b,boxes):
    if (a['type'],a['region'])!=(b['type'],b['region']):
        return False
    if 'slot' in a:
        for field in ('name','mesh','slot','material','standalone'):
            if a[field]!=b[field]:
                return False
    # Both sides must occupy corresponding positions. Do not require identical
    # topology: the parietals and several evaluated ligaments differ in the source.
    for axis, (left, right) in enumerate(zip(boxes[a['id']], boxes[b['id']])):
        other = (-right[1],-right[0]) if axis==0 else right
        if any(abs(x-y) > 60 for x, y in zip(left, other)):
            return False
    return True


def pair(records, boxes):
    candidates = {}
    for row in records:
        stem = classify(row,boxes[row['id']])
        if stem is None:
            continue
        key = (row['type'],stem,row.get('slot'),row['side'])
        if key in candidates:
            raise ValueError(f'Non-unique source key: {key}')
        candidates[key] = row
    for (kind, stem, slot, side), row in candidates.items():
        other = candidates.get((kind,stem,slot,OPPOSITE[side]))
        if other is None:
            row.update(status='missing',counterpartId=None,reason='no-opposite-source-entry')
        elif not compatible(row,other,boxes):
            row.update(status='unresolved',counterpartId=None,reason='metadata-or-location-conflict')
        else:
            row.update(status='paired', counterpartId=other['id'])
            if 'evidence' in other:
                row['evidence'] = other['evidence']


def validate(records):
    lookup = {p['id']: p for p in records}
    assert len(lookup) == len(records) == len({str(key) for key in lookup})
    for key, p in lookup.items():
        target = p['counterpartId']
        if p['status']=='paired':
            q = lookup[target]
            assert target != key and q['counterpartId'] == key and q['status'] == 'paired'
            assert q['side'] == OPPOSITE[p['side']]
            assert q['region'] == p['region'] and q['type'] == p['type']
            assert q.get('slot') == p.get('slot') and q.get('material') == p.get('material')
        else:
            assert target is None
            if p['status']=='midline':
                assert p['side'] in ('mid','midline')
            else:
                assert p['status'] in ('missing','unresolved','unilateral') and p['reason']


def index():
    records, boxes, digest = entries()
    pair(records, boxes)
    validate(records)
    for row in records:
        del row['start'], row['count']
    return dict(version=1,blendSha256=digest,credits='assets/Z-ANATOMY.md',
                inputs=['data/atlas.json','data/atlas-tissue-inventory.json',
                        'data/atlas-bones.json','data/atlas-ligaments.json'],
                counts=dict(Counter(p['status'] for p in records)),entries=records)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    args = parser.parse_args()
    result = index()
    if args.check:
        if result != catalogue('atlas-pairs'):
            raise ValueError('Pairing directory differs from atlas inputs')
    else:
        OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(len(result['entries']),result['counts'])
