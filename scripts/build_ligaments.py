"""Independent CC BY-SA ligament inventory and export. Use the same Blender Python and archive as build_breathing_anatomy.py."""
import argparse
import gzip
import hashlib
import json
import re
import struct
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--blend", type=Path, required=True)
args = parser.parse_args()
digest = hashlib.sha256(args.blend.read_bytes()).hexdigest()
if digest != "9f08a17ea0115fed80b2a73ecdf0a1bc2ab2f6956f37c593ce23d513ea35afcd":
    raise ValueError("Check geometry provenance before changing source versions")
bpy.ops.wm.open_mainfile(filepath=str(args.blend.resolve()), load_ui=False, use_scripts=False)
deps = bpy.context.evaluated_depsgraph_get()
collection = bpy.data.collections['3: Joints']
regional = json.loads((ROOT/'data/atlas-ankle.json').read_text(encoding='utf8'))
aliases = {part['source']: part['id'] for part in regional['parts']}
# Keys are original Blender collection names. Use the most specific applicable group.
regions = {
    'Sacro-iliac joint': 'pelvis', 'Pubic symphysis': 'pelvis',
    'Fibrous joints of pelvic girdle': 'pelvis', 'Sacrotuberous ligament': 'pelvis',
    'Fibrous joints of vertebral column': 'spine', 'Head': 'head', 'Neck': 'neck',
    'Left hand': 'hand', 'Right hand': 'hand', 'Left foot': 'foot', 'Right foot': 'foot',
    'Left upper limb': 'upper-limb', 'Right upper limb': 'upper-limb',
    'Left lower limb': 'lower-limb', 'Right lower limb': 'lower-limb',
    'Thorax': 'thorax', 'Trunk': 'trunk'
}
midline = {'Anterior longitudinal ligament', 'Posterior longitudinal ligament',
           'Median cricothyroid ligament', 'Median thyrohyoid ligament',
           'Superior pubic ligament', 'Inferior pubic ligament', 'Nuchal ligament',
           'Supraspinous ligament'}
# Explicitly named outside Joints. The label and face material must still agree.
external = ['Inguinal ligament', 'Superficial transverse metacarpal ligament', 'Superficial transverse metatarsal ligament']
unresolved = {'Intra-articular ligament of head of rib', 'Ulnopisiform ligament'}
parts, vertices, indices, excluded = [], [], [], []
first = start = 0


def mapped_type(obj, memberships, stem, side, region, face_materials):
    """Classify source evidence, never turn a material, label or group into anatomy."""
    name = obj.name.lower()
    if obj.type != 'MESH':
        return 'label-or-group'
    if name.endswith(('.j', '.i')):
        return 'marker-or-landmark'
    if any(c.startswith('2:') for c in memberships):
        return 'attachment-only'
    if 'ligament' not in name:
        return 'collection-or-material-only'
    if name.startswith(('node of ', 'facet for ', 'fovea for ', 'impression for ')):
        return 'landmark-or-other-tissue'
    if stem == 'Lateral temporomandibular ligament':
        return 'source-side-opposes-atlas-x'
    if stem in unresolved:
        return 'unresolved-side-pair'
    if not obj.data.polygons:
        return 'no-source-faces'
    if 'ligaments' in name or name.startswith('ligamenta '):
        return 'group-without-individual-ids'
    if 'part of ' in name:
        return 'component-only'
    if collection.name not in memberships and stem not in external:
        return 'outside-reviewed-systems'
    if not re.search(r'\bligament\b', stem, re.I):
        return 'unreviewed-name'
    if not side or not region:
        return 'unresolved-location'
    if face_materials != {'Ligament'}:
        return 'unverified-face-material'
    return 'ligament'


for obj in sorted(bpy.data.objects, key=lambda x: x.name):
    source = obj.name
    memberships = sorted(c.name for c in obj.users_collection)
    materials = [m.name if m else '' for m in getattr(obj.data, 'materials', [])]
    if not ('ligament' in source.lower() or (obj.type == 'MESH' and 'Ligament' in materials)
            or any('ligament' in c.lower() for c in memberships)):
        continue
    face_materials = {materials[f.material_index] if f.material_index < len(materials) else ''
                      for f in obj.data.polygons} if obj.type == 'MESH' else set()
    stem = re.sub(r'\.[lr]$', '', source)
    side = 'midline' if source in midline else {'.r': 'right', '.l': 'left'}.get(source[-2:])
    region = next((value for key, value in regions.items() if key in memberships), None)
    if stem == 'Inguinal ligament':
        region = 'abdomen'
    decision = mapped_type(obj, memberships, stem, side, region, face_materials)
    if decision != 'ligament':
        excluded.append(dict(source=source, sourceType=obj.type, reason=decision))
        continue
    if side != 'midline':
        opposite = 'Left ' if side == 'right' else 'Right '
        assert not any(c.startswith(opposite) for c in memberships), source
        assert source[:-1]+('l' if side == 'right' else 'r') in bpy.data.objects, source
    evaluated = obj.evaluated_get(deps)
    mesh = evaluated.to_mesh()
    try:
        assert all(mesh.materials[f.material_index].name == 'Ligament' for f in mesh.polygons), source
        mesh.calc_loop_triangles()
        xyz = np.array([(obj.matrix_world @ v.co)[:] for v in mesh.vertices])
        coords = np.round(xyz[:, [0, 2, 1]] * [10000, 10000, -10000])
        faces = np.array([t.vertices[:] for t in mesh.loop_triangles])
        mean_x = coords[:, 0].mean()
        if side == 'midline':
            assert coords[:, 0].min() <= 0 <= coords[:, 0].max(), source
        else:
            assert (mean_x < 0 if side == 'right' else mean_x > 0), source
        assert len(coords) and np.isfinite(coords).all() and abs(coords).max() < 32768, source
        assert faces.size and faces.min() >= 0 and faces.max() < len(coords), source
        # Small source triangles can collapse on the shared 0.1 mm grid.
        a, b, c = coords[faces].transpose(1, 0, 2)
        valid = np.any(np.cross(b-a, c-a) != 0, axis=1)
        faces = faces[valid]
        assert faces.size, source
        key = 'ligament.' + re.sub('[^a-z0-9.]+', '-', source.lower()).replace('-.', '.').strip('-')
        part = dict(id=key, source=source, type='ligament', side=side, region=region,
                    collections=memberships, material='Ligament', first=first, size=len(coords),
                    start=start, count=faces.size)
        part['removedDegenerate'] = int((~valid).sum())
        if source in aliases:
            part['regionalId'] = aliases[source]
        parts.append(part)
        vertices.append(coords.astype('<i2'))
        indices.append((faces.astype('<u4') + first).ravel())
        first += len(coords)
        start += faces.size
    finally:
        evaluated.to_mesh_clear()

raw = struct.pack('<I', first) + np.concatenate(vertices).tobytes() + np.concatenate(indices).tobytes()
packed = gzip.compress(raw, compresslevel=9, mtime=0)
credits = (ROOT/'assets/Z-ANATOMY.md').read_text(encoding='utf8').splitlines()
# Only explicitly reviewed queries. A gap means no exact standalone surface in this revision.
gaps = ['Patellar ligament', 'Medial collateral ligament of ankle',
        'Lateral collateral ligament of ankle', 'Bifurcate ligament',
        'Coracoclavicular ligament', 'Tibial collateral ligament', 'Iliofemoral ligament']
missing = []
for name in gaps:
    assert not any(o.name in (name, name+'.l', name+'.r') and o.type == 'MESH'
                   and len(o.data.polygons) for o in bpy.data.objects)
    missing.append(dict(source=name, reason='no-exact-standalone-mesh'))
assert len(set(p['id'] for p in parts)) == len(parts)
manifest = dict(missing=missing, version=1, collection=collection.name, inventory=excluded, blendSha256=digest,
                attribution=credits[2].split('are adaptations of ')[-1], archive=credits[4],
                license='CC BY-SA 4.0', credits='assets/Z-ANATOMY.md',
                changes='Evaluated, triangulated, axis-converted and quantized per source object. Zero-area triangles omitted.',
                sourceSystem='Z-Anatomy', sourceMember='Z-Anatomy/Startup.blend',
                coordinates='Blender (X,Z,-Y), 10000 units/m',
                asset='assets/atlas-ligaments.bin.gz', bytes=len(raw), compressedBytes=len(packed),
                sha256=hashlib.sha256(raw).hexdigest(), compressedSha256=hashlib.sha256(packed).hexdigest(),
                objects=len(parts), vertices=first, triangles=start//3, parts=parts)
(ROOT/manifest['asset']).write_bytes(packed)
(ROOT/'data/atlas-ligaments.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False)+'\n', encoding='utf8')
print(len(excluded), 'excluded')
print(len(parts), first, start//3, len(raw), len(packed))
