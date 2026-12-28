"""Regional CC BY-SA mesh export. Use the same Blender Python and archive as build_breathing_anatomy.py."""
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
directory = []
vertices, indices = [], []
vertex_count = index_count = 0


def add(key, origin, points, faces, atlas_id=None):
    global vertex_count, index_count
    assert len(points) and len(faces) and faces.max() < len(points), origin
    directory.append(dict(id=key, source=origin, atlasId=atlas_id, first=vertex_count,
                          size=len(points), start=index_count, count=faces.size))
    vertices.append(np.round(points * 10000).astype('<i2'))
    indices.append((faces.astype('<u4') + vertex_count).ravel())
    vertex_count += len(points)
    index_count += faces.size


def original(key, name):
    obj = bpy.data.objects[name + '.r']
    evaluated = obj.evaluated_get(deps)
    mesh = evaluated.to_mesh()
    try:
        mesh.calc_loop_triangles()
        points = np.array([(obj.matrix_world @ v.co)[:] for v in mesh.vertices])
        points = points[:, [0, 2, 1]] * [1, 1, -1]
        faces = np.array([t.vertices[:] for t in mesh.loop_triangles])
        add(key, obj.name, points, faces)
        print(key, len(points), np.round(points.min(0)*1000,1), np.round(points.max(0)*1000,1))
    finally:
        evaluated.to_mesh_clear()


bones = dict(tibia='Tibia', fibula='Fibula', talus='Talus', heel='Calcaneus',
             mt1='First metatarsal bone', proximal='Proximal phalanx of first finger of foot',
             distal='Distal phalanx of first finger of foot', sesamoids='Sesamoid bones of foot',
             navicular='Navicular bone', cuboid='Cuboid bone', medial='Medial cuneiform bone',
             intermediate='Intermediate cuneiform bone', lateral='Lateral cuneiform bone', femur='Femur')
for key, label in bones.items():
    original(key,label)
for i, ordinal in enumerate(['Second','Third','Fourth','Fifth'],2):
    original('mt'+str(i),ordinal+' metatarsal bone')
    for section in ['Proximal','Middle','Distal']:
        original(section.lower()+str(i),section+' phalanx of '+ordinal.lower()+' finger of foot')
for key, name in [('atfl','Anterior talofibular'),('cfl','Calcaneofibular'),
                  ('deltoid','Posterior tibiotalar'),('deltoid','Tibiocalcaneal'),
                  ('deltoid','Tibionavicular')]:
    original(key,name+' ligament')

# The regional pack reuses existing separated tissue surfaces without changing the full atlas.
items = json.loads((ROOT/'data/atlas.json').read_text(encoding='utf-8'))
raw = gzip.decompress((ROOT/'assets/atlas.bin.gz').read_bytes())
n = struct.unpack_from('<I',raw)[0]
coords = np.ndarray((n,3), '<i2', raw, offset=4, strides=(12,2))
triangles = np.frombuffer(raw,'<u4',offset=4+12*n)
for key, name in [('fhl','Flexor hallucis longus'),('ehl','Extensor hallucis longus'),
                  ('ta','Tibialis anterior muscle'),('tp','Tibialis posterior muscle'),
                  ('fl','Fibularis longus muscle'),('fb','Fibularis brevis muscle'),
                  ('soleus','Soleus muscle'),('gastro','Lateral head of gastrocnemius'),
                  ('gastro','Medial head of gastrocnemius'),('achilles','Calcaneal tendon')]:
    found = [(i+1,m) for i,m in enumerate(items) if m['side']=='right' and m['name']==name]
    assert len(found)==(1 if key=='achilles' else 2), name
    for atlas_id,item in found:
        used, faces = np.unique(triangles[item['start']:item['start']+item['count']],return_inverse=True)
        tissue = key+'T' if item['tendon'] and key not in ('achilles','soleus','gastro') else key
        add(tissue,name+'.r',coords[used].astype(float)/10000,faces.reshape(-1,3),atlas_id)

buffer = struct.pack('<I',vertex_count)+np.concatenate(vertices).tobytes()+np.concatenate(indices).tobytes()
(ROOT/'assets/atlas-ankle.bin.gz').write_bytes(gzip.compress(buffer,compresslevel=9,mtime=0))
manifest = dict(region='right-ankle', blendSha256=digest, parts=directory, bytes=len(buffer),
                sha256=hashlib.sha256(buffer).hexdigest())
(ROOT/'data/atlas-ankle.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
