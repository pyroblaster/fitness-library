"""Audit Detailed Atlas surface assignments. No geometry is written."""
import argparse
import gzip
import hashlib
import json
import re
import struct
from collections import Counter, defaultdict
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--blend", type=Path, required=True)
parser.add_argument("--check", action="store_true", help="Compare against the committed inventory")
args = parser.parse_args()
digest = hashlib.sha256(args.blend.read_bytes()).hexdigest()
if digest != "9f08a17ea0115fed80b2a73ecdf0a1bc2ab2f6956f37c593ce23d513ea35afcd":
    raise ValueError("Check geometry provenance before changing source versions")
bpy.ops.wm.open_mainfile(filepath=str(args.blend.resolve()), load_ui=False, use_scripts=False)
directory = ROOT / 'data/atlas.json'
geometry = ROOT / 'assets/atlas.bin.gz'
items = json.loads(directory.read_text(encoding='utf8'))
raw = gzip.decompress(geometry.read_bytes())
n = struct.unpack_from('<I', raw)[0]
xyz = np.ndarray((n, 3), '<i2', raw, offset=4, strides=(12, 2))
tissues = np.ndarray(n, 'u1', raw, offset=13, strides=(12,))
codes = np.ndarray(n, '<u2', raw, offset=14, strides=(12,))
indices = np.frombuffer(raw, '<u4', offset=4+n*12)
rows = defaultdict(list)
for code, row in enumerate(items, 1):
    key = row['name'] + {'right': '.r', 'left': '.l', 'mid': ''}[row['side']]
    faces = indices[row['start']:row['start']+row['count']]
    assert faces.size == row['count'] and faces.max() < n and faces.size % 3 == 0
    assert (codes[faces] == code).all() and (tissues[faces] == 1+row['tendon']).all()
    rows[key].append((code, row))


def surface_signature(points):
    # Compare quantized triangle multisets independently of face order and winding.
    v = np.sort(points.astype('<i2').reshape(-1, 3, 3).view('V6').reshape(-1, 3), axis=1)
    return hashlib.sha256(np.sort(v.view('V18').ravel()).tobytes()).hexdigest()


def inspect(obj):
    evaluated = obj.evaluated_get(deps)
    mesh = evaluated.to_mesh()
    try:
        mesh.calc_loop_triangles()
        points = np.array([(obj.matrix_world @ v.co)[:] for v in mesh.vertices])
        coords = np.round(points[:, [0, 2, 1]] * [10000, 10000, -10000])
        faces = np.array([t.vertices[:] for t in mesh.loop_triangles])
        assert len(faces) and np.isfinite(coords).all() and abs(coords).max() < 32768, obj.name
        slots = np.array([t.material_index for t in mesh.loop_triangles])
        names = [m.name if m else None for m in mesh.materials]
        return [(name,coords[faces[slots==i]]) for i,name in enumerate(names)]
    finally:
        evaluated.to_mesh_clear()


collection = bpy.data.collections['4: Muscular system']
# The evaluated level-zero diaphragm matches both shipped ranges. Never save the blend.
modifier = bpy.data.objects['Diaphragm'].modifiers['Subdivision']
assert modifier.type == 'SUBSURF' and modifier.levels == 1
modifier.levels = 0
deps = bpy.context.evaluated_depsgraph_get()
# A material label alone is insufficient. Exceptions refer to exact pinned names.
excluded_materials = {'Ligament','Cartilage','Fascia','Articular capsule','Bursa'}
sheets = {'Epicranial aponeurosis', 'Iliotibial tract', 'Tendinous arch of levator ani',
          'Trochlea of superior oblique muscle', 'Common tendinous ring'}
regions = {'Muscles of head':'head', 'Head':'head', 'Neck':'neck', 'Back':'back',
           'Muscles of foot':'foot', 'Muscles of hand':'hand', 'Right lower limb':'lower',
           'Left lower limb':'lower', 'Right upper limb':'upper', 'Left upper limb':'upper',
           'Abdomen':'abdomen', 'Trunk':'trunk'}


def location(source, groups, records):
    if records:
        return records[0][1]['area'], records[0][1]['side']
    area = next((region for c, region in regions.items() if c in groups), 'unknown')
    suffix = source.rsplit('.', 1)[-1]
    side = {'l':'left', 'r':'right', 'ol':'left', 'or':'right'}.get(suffix, 'unknown')
    return area, side


def classify(stem, name, assignments, scope):
    if stem in sheets:
        return 'ambiguous', 'named-connective-structure'
    if 'sheath' in stem.lower():
        return 'unavailable', 'sheath-not-tendon'
    if '2: Muscular insertions' in scope:
        return 'unavailable', 'attachment-only'
    if name == 'Tendon' and len(assignments)>1:
        return 'mapped' if 'Muscles' in scope else 'ambiguous', 'material-patch'
    if name == 'Tendon' and re.search(r'\btendon\b', stem, re.I):
        return 'mapped', 'named-tendon'
    if name == 'Tendon':
        return 'ambiguous', 'material-only'
    if 'tendon' in stem.lower():
        return 'ambiguous', 'name-material-conflict'
    if 'Muscles' in scope and name and name not in excluded_materials:
        return 'mapped', 'muscle-surface'
    return 'unavailable', 'other-tissue'


groups = defaultdict(lambda:defaultdict(list))
counts = Counter()
seen = set()
fingerprints = {}
ignored = Counter()
reviewed = set()
for obj in sorted(bpy.data.objects, key=lambda x:x.name):
    if obj.type != 'MESH':
        continue
    source = obj.name
    memberships = sorted(c.name for c in obj.users_collection)
    slots = [slot.material.name if slot.material else None for slot in obj.material_slots]
    stem = re.sub(r'\.(?:[oe]?[lr])$', '', source)
    key = source.replace('(', '').replace(')', '')
    records = rows.get(key, [])
    named = re.search(r'\b(?:tendon|tendinous)\b', stem, re.I)
    if collection.name not in memberships and 'Tendon' not in slots and not named:
        continue
    primary_candidate = ('Muscles' in memberships and obj.data.polygons
                         and not excluded_materials.intersection(slots))
    if not records and 'Tendon' not in slots and not named and not primary_candidate:
        ignored['nonCandidate'] += 1
        continue
    if not obj.data.polygons and not slots:
        ignored['noSurfaceOrMaterial'] += 1
        continue
    region, side = location(source, memberships, records)
    entry = dict(source=source, mesh=obj.data.name, materials=slots, surfaces=[])
    if not records:
        entry['collections'] = memberships
    if stem == 'Iliocostalis colli muscle' and side=='mid':
        entry['review'] = 'unsuffixed-positive-x-with-right-peer-preserve-mid'
    if source == 'Diaphragm':
        entry['subdivision'] = 0
    if records:
        assert key not in reviewed
        reviewed.add(key)
    assigned = inspect(obj) if obj.data.polygons else []
    used = [i for i,(_,tri) in enumerate(assigned) if len(tri)]
    for i,(name,tri) in enumerate(assigned):
        if not len(tri):
            continue
        category, reason = classify(stem, name, used, memberships)
        if category == 'unavailable':
            entry['surfaces'].append(dict(status=category, reason=reason, slot=i, triangles=len(tri)))
            continue
        matches = []
        sig = surface_signature(tri)
        for code, row in records:
            ids = indices[row['start']:row['start']+row['count']]
            if ids.size != tri.size//3:
                continue
            existing = xyz[ids].reshape(-1,3,3)
            exact = surface_signature(existing) == sig
            if exact or np.abs(tri-existing).max() <= 1:
                matches.append((code, row, 'exact' if exact else 'grid-tolerance'))
        assert len(matches)<=1,source
        surface = dict(slot=i, triangles=len(tri), reason=reason)
        if sig in fingerprints:
            surface['sameGeometryAs'] = fingerprints[sig]
            category = 'ambiguous'
        fingerprints[sig] = [source,i]
        if matches:
            code,row,quality = matches[0]
            assert code not in seen and row['side']==side and row['area']==region
            seen.add(code)
            surface.update(meshId=code, atlasTissue='tendon' if row['tendon'] else 'muscle',
                           standalone=row['standalone'], match=quality)
            if reason=='muscle-surface':
                assert not row['tendon']
            if name=='Tendon':
                assert row['tendon']
        elif category=='mapped':
            category='missing'
        surface['status']=category
        entry['surfaces'].append(surface)
    if not entry['surfaces']:
        entry['surfaces'].append(dict(status='unavailable',reason='no-source-faces',slot=None,triangles=0))
    if 'Tendon' in slots and not any(slots[i]=='Tendon' for i in used):
        entry['surfaces'].append(dict(status='unavailable', reason='unused-tendon-slots',
            slots=[i for i,name in enumerate(slots) if name=='Tendon'],triangles=0))
    if slots.count('Tendon')>1:
        entry['reviewSlots']='repeated-material-reference'
    for surface in entry['surfaces']:
        counts[surface['status']] += 1
    groups[region][side].append(entry)
assert seen == set(range(1,len(items)+1)) and set(rows)==reviewed
assert set(np.unique(codes[indices])) == seen | {0}
objects = [x for region in groups.values() for entries in region.values() for x in entries]
surfaces = [s for obj in objects for s in obj['surfaces']]
source = json.loads((ROOT/'data/atlas-ligaments.json').read_text(encoding='utf8'))
assert source['blendSha256'] == digest
report = {
    'version': 1,
    'source': {k:source[k] for k in ('archive','sourceMember','blendSha256','license','credits','attribution')},
    'collection': collection.name,
    'blender': bpy.app.version_string,
    'matchGridMm': 0.1,
    'mappingKey': ['source','slot'],
    'manifestSha256': hashlib.sha256(directory.read_bytes().replace(b'\r\n', b'\n')).hexdigest(),
    'atlasRawSha256': hashlib.sha256(raw).hexdigest(),
    'scope': 'Candidate muscle and tendon assignments in this pinned model only. Material patches are not independent tendon identifications.',
    'counts': {**{k:counts[k] for k in ('mapped','missing','ambiguous','unavailable')},
               'sourceObjects':len(objects), 'mappedRows':len(seen),
               'atlasTissues':Counter(s['atlasTissue'] for s in surfaces if 'meshId' in s),
               'matches':Counter(s['match'] for s in surfaces if 'match' in s),
               'repeatedSlotObjects':sum('reviewSlots' in x for x in objects),
               'duplicateGeometry':sum('sameGeometryAs' in s for s in surfaces)},
    'excluded':ignored,
    'missing':[dict(region=r,side=side,source=x['source'],slot=t['slot'])
               for r,group in groups.items() for side,entries in group.items()
               for x in entries for t in x['surfaces'] if t['status']=='missing'],
    'byRegion':groups
}
# Keep the source audit reproducible. Join editorial evidence only to reviewed slots.
review_path = 'data/atlas-tissue-review.json'
review = json.loads((ROOT/review_path).read_text(encoding='utf8'))
assert review['blendSha256'] == digest
flagged = {(obj['source'], s['slot']): (obj, s) for obj in objects
           for s in obj['surfaces'] if s['status']=='ambiguous'}
assert len(flagged) == 12 and len(review['pairs']) == 6
for review_id, pair in review['pairs'].items():
    assert {rec['source'][-2:] for rec in pair['records']} == {'.l','.r'}
    assert pair['reviewStatus'] == ('open' if pair['unresolved'] else 'resolved')
    for rec in pair['records']:
        obj, surface = flagged.pop((rec['source'], rec['slot']))
        assert obj['materials'][rec['slot']] == rec['assignedMaterial']
        assert surface.get('meshId') == rec['meshId']
        surface['reviewId'] = review_id
assert not flagged
report['reviewFile'] = review_path
output = ROOT/'data/atlas-tissue-inventory.json'
encoded = json.dumps(report,indent=2,ensure_ascii=False)+'\n'
if args.check:
    if output.read_text(encoding='utf8') != encoded:
        raise ValueError('Inventory differs from pinned source or atlas')
else:
    output.write_text(encoded,encoding='utf8')
print(report['counts'])
