"""Independent CC BY-SA bone export. Use the same Blender Python and archive as build_breathing_anatomy.py."""
import argparse
import gzip
import hashlib
import json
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
# Explicit source inventory. The skeletal collection also contains non-bone surfaces.
ordinals = "First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth".split()
objects = {}


def register(region, names, paired=False):
    for name in names:
        for suffix, side in ([('.r', 'right'), ('.l', 'left')] if paired else [('', 'midline')]):
            source = name + suffix
            assert source not in objects
            objects[source] = (region, side)


register('head', ['Frontal bone', 'Occipital bone', 'Sphenoid bone', 'Ethmoid bone',
                  'Mandible', 'Vomer', 'Hyoid bone'])
register('head', ['Parietal bone', 'Temporal bone', 'Inferior nasal concha bone',
                  'Lacrimal bone', 'Nasal bone', 'Maxilla', 'Palatine bone',
                  'Zygomatic bone', 'Malleus', 'Incus', 'Stapes'], True)
register('spine', ['Atlas (C1)', 'Axis (C2)', 'Sacrum', 'Coccyx'])
for prefix, first, last in [('C', 3, 7), ('T', 1, 12), ('L', 1, 5)]:
    register('spine', [f'Vertebra {prefix}{i}' for i in range(first, last+1)])
register('thorax', ['Manubrium of sternum', 'Body of sternum', 'Xiphoid process'])
register('thorax', [s+' rib' for s in ordinals], True)
register('upper-limb', ['Clavicle', 'Scapula', 'Humerus', 'Radius', 'Ulna'], True)
register('hand', [s+' bone' for s in 'Capitate Hamate Lunate Pisiform Scaphoid Trapezium Trapezoid Triquetrum'.split()], True)
register('pelvis', ['Hip bone'], True)
register('lower-limb', ['Femur', 'Patella', 'Tibia', 'Fibula'], True)
register('foot', ['Talus', 'Calcaneus', 'Navicular bone', 'Cuboid bone',
                  'Medial cuneiform bone', 'Intermediate cuneiform bone',
                  'Lateral cuneiform bone', 'Sesamoid bones of foot'], True)
for region, stem in [('hand', 'metacarpal'), ('foot', 'metatarsal')]:
    for i, ordinal in enumerate(ordinals[:5]):
        register(region, [f'{ordinal} {stem} bone'], True)
        for level in ('Proximal', 'Middle', 'Distal'):
            if i or level != 'Middle':
                register(region, [f'{level} phalanx of {ordinal.lower()} finger of {region}'], True)

collection = bpy.data.collections['1: Skeletal system']
regional = json.loads((ROOT/'data/atlas-ankle.json').read_text(encoding='utf8'))
aliases = {part['source']: part['id'] for part in regional['parts']}
parts, vertices, indices = [], [], []
first = start = 0
for source, (region, side) in sorted(objects.items()):
    obj = collection.objects[source]
    assert obj.type == 'MESH'
    evaluated = obj.evaluated_get(deps)
    mesh = evaluated.to_mesh()
    try:
        mesh.calc_loop_triangles()
        xyz = np.array([(obj.matrix_world @ v.co)[:] for v in mesh.vertices])
        coords = np.round(xyz[:, [0, 2, 1]] * [10000, 10000, -10000])
        faces = np.array([t.vertices[:] for t in mesh.loop_triangles])
        assert len(coords) and np.isfinite(coords).all() and abs(coords).max() < 32768, source
        assert faces.size and faces.min() >= 0 and faces.max() < len(coords), source
        # Small source triangles can collapse on the shared 0.1 mm grid.
        a, b, c = coords[faces].transpose(1, 0, 2)
        valid = np.any(np.cross(b-a, c-a) != 0, axis=1)
        faces = faces[valid]
        assert faces.size, source
        key = 'bone.' + source.lower().replace(' ', '-').replace('(', '').replace(')', '')
        part = dict(id=key, source=source, side=side, region=region, first=first,
                    size=len(coords), start=start, count=faces.size)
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
manifest = dict(version=1, collection=collection.name, blendSha256=digest,
                attribution=credits[2].split('are adaptations of ')[-1], archive=credits[4],
                license='CC BY-SA 4.0', credits='assets/Z-ANATOMY.md',
                changes='Evaluated, triangulated, axis-converted and quantized per source object. Zero-area triangles omitted.',
                asset='assets/atlas-bones.bin.gz', bytes=len(raw), compressedBytes=len(packed),
                sha256=hashlib.sha256(raw).hexdigest(), compressedSha256=hashlib.sha256(packed).hexdigest(),
                objects=len(parts), vertices=first, triangles=start//3, parts=parts)
(ROOT/manifest['asset']).write_bytes(packed)
(ROOT/'data/atlas-bones.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False)+'\n', encoding='utf8')
print(len(parts), first, start//3, len(raw), len(packed))
