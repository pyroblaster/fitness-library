"""Build a licensed respiratory torso from the project's Z-Anatomy assets.

Pass the original verified Blender archive's extracted .blend file. Blender
scripts are disabled. NumPy and Blender Python are development dependencies
only; the resulting compact mesh runs in the browser without them.
"""
import argparse
import gzip
import json
import re
import struct
from pathlib import Path

import numpy as np
import bpy

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--blend", type=Path, required=True, help="Verified Z-Anatomy source .blend file")
args = parser.parse_args()
bpy.ops.wm.open_mainfile(filepath=str(args.blend.resolve()), load_ui=False, use_scripts=False)
atlas = json.loads((ROOT / "data/atlas.json").read_text(encoding="utf-8"))
raw = gzip.decompress((ROOT / "assets/movement.bin.gz").read_bytes())
n = struct.unpack_from("<I", raw)[0]
source_type = np.dtype([
    ("pos", "<i2", 3), ("normal", "i1", 3), ("tissue", "u1"),
    ("row", "<u2"), ("weights", "u1", 4)
])
output_type = np.dtype([
    ("pos", "<i2", 3), ("normal", "i1", 3), ("tissue", "u1"), ("group", "<u2")
])
source = np.frombuffer(raw, dtype=source_type, count=n, offset=4)
triangles = np.frombuffer(raw, dtype="<u4", offset=4+n*16).reshape(-1, 3)
motion_source, motion_triangles = source, triangles
vertices, indices, directory = [], [], []
vertex_count = index_count = 0

def append(name, group, block, faces):
    global vertex_count, index_count
    block["group"] = group
    vertices.append(block)
    indices.append((faces.astype("<u4") + vertex_count).ravel())
    directory.append({"id": name, "group": group, "start": index_count, "count": faces.size})
    vertex_count += len(block)
    index_count += faces.size

def extract(name, group, mask):
    selected = triangles[mask[triangles].all(axis=1)]
    used, remapped = np.unique(selected, return_inverse=True)
    assert len(used) and len(selected), name
    block = np.zeros(len(used), dtype=output_type)
    for field in ("pos", "normal", "tissue"):
        block[field] = source[field][used]
    append(name, group, block, remapped.reshape(-1, 3))

def atlas_mask(predicate):
    ids = [i+1 for i, item in enumerate(atlas) if predicate(item)]
    return np.isin(source["row"], ids)

def names(*terms):
    return lambda item: any(term in item["name"].lower() for term in terms)

def tissue(name, group, terms, tendon=False):
    predicate = names(*terms)
    extract(name, group, atlas_mask(lambda item: predicate(item) and item["tendon"] == tendon))

# Preserve the full-resolution geometry of the principal respiratory muscles
# and pelvic floor. The rest of the contextual musculature uses the already
# reduced movement surfaces to keep the independent cutaway compact.
full = gzip.decompress((ROOT / "assets/atlas.bin.gz").read_bytes())
full_count = struct.unpack_from("<I", full)[0]
full_type = np.dtype([("pos","<i2",3),("normal","i1",3),("tissue","u1"),("row","<u2")])
source = np.frombuffer(full,dtype=full_type,count=full_count,offset=4)
triangles = np.frombuffer(full,dtype="<u4",offset=4+full_count*12).reshape(-1,3)
tissue("diaphragm", 1, ("diaphragm",))
tissue("centralTendon", 2, ("diaphragm",), tendon=True)
tissue("externalIntercostals", 3, ("external intercostal",))
tissue("pelvicFloor", 7, ("pubococcygeus", "iliococcygeus", "puborectalis", "coccygeus muscle"))
source, triangles = motion_source, motion_triangles
tissue("internalIntercostals", 4, ("internal intercostal", "innermost intercostal"))
tissue("deepAbdominals", 5, ("transversus abdominis",))
tissue("abdominalWall", 6, ("rectus abdominis", "abdominal oblique"))
tissue("hipFlexors", 8, ("psoas major", "iliacus muscle"))
tissue("accessory", 9, ("scalenus ", "sternocleidomastoid"))

def surface(name, group, points, faces):
    points = np.asarray(points, dtype=float)
    faces = np.asarray(faces, dtype="<u4")
    normals = np.zeros_like(points)
    tri = points[faces]
    face_normals = np.cross(tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0])
    for axis in range(3):
        np.add.at(normals, faces[:, axis], face_normals)
    norms = np.linalg.norm(normals, axis=1)
    normals /= np.maximum(norms[:, None], 1e-8)
    block = np.zeros(len(points), dtype=output_type)
    block["pos"] = np.rint(points*10000).astype("<i2")
    block["normal"] = np.rint(normals*127).astype("i1")
    block["tissue"] = 1
    append(name, group, block, faces)

def xyz(point):
    # Same metre convention as the existing project atlas.
    return [point.x, point.z, -point.y]

def object_mesh(name):
    obj = bpy.data.objects[name]
    if obj.type == "CURVE":
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = evaluated.to_mesh()
        matrix = obj.matrix_world
    else:
        evaluated, mesh, matrix = None, obj.data, obj.matrix_world
    try:
        mesh.calc_loop_triangles()
        points = np.array([xyz(matrix @ v.co) for v in mesh.vertices])
        faces = np.array([tuple(t.vertices) for t in mesh.loop_triangles], dtype="<u4")
        assert len(points) and len(faces), name
        return points, faces
    finally:
        if evaluated:
            evaluated.to_mesh_clear()

def from_objects(label, group, object_names):
    points, faces, offset = [], [], 0
    for name in object_names:
        p, f = object_mesh(name)
        points.append(p); faces.append(f+offset); offset += len(p)
    surface(label,group,np.concatenate(points),np.concatenate(faces))

rib_names = [o.name for o in bpy.data.objects
             if o.type == "MESH" and re.fullmatch(r"(?:Costal cartilage of )?(?:[A-Za-z]+) rib\.[lr]",o.name,re.I)]
assert len(rib_names) >= 44, rib_names
spine_names = [o.name for o in bpy.data.objects if o.type == "MESH" and
               (re.fullmatch(r"Vertebra (?:C[3-7]|T\d+|L\d+)", o.name) or
                re.fullmatch(r"Intervertebral disc (?:C[3-7]|T\d+|L\d+)-(?:C\d+|T\d+|L\d+|S1)",o.name))]
from_objects("skeleton",0,rib_names+spine_names+[
    "Body of sternum","Manubrium of sternum","Clavicle.l","Clavicle.r",
    "Hip bone.l","Hip bone.r","Sacrum","Coccyx"
])
from_objects("rightLung",10,["Superior lobe of right lung","Middle lobe of right lung","Inferior lobe of right lung"])
from_objects("leftLung",11,["Superior lobe of left lung","Inferior lobe of left lung"])
bronchi = ["Left main bronchus","Right main bronchus","Left superior lobar bronchus",
           "Left inferior lobar bronchus","Right superior lobar bronchus",
           "Right inferior lobar bronchus","Intermediate bronchus.r","Middle lobar bronchus.r"]
from_objects("airway",12,["Trachea"]+bronchi)

# Illustrative airflow markers follow the source airway centerlines.
trachea,_ = object_mesh("Trachea")
top = trachea[trachea[:,1] > trachea[:,1].max()-.004].mean(axis=0)
bottom = trachea[trachea[:,1] < trachea[:,1].min()+.004].mean(axis=0)
airway_paths=[]
for name in bronchi[:2]:
    obj=bpy.data.objects[name]
    spline=max(obj.data.splines,key=lambda s:len(s.bezier_points) if s.type=="BEZIER" else len(s.points))
    control=([point.co for point in spline.bezier_points] if spline.type=="BEZIER"
             else [point.co.xyz for point in spline.points])
    path=np.array([xyz(obj.matrix_world @ p) for p in control])
    if np.linalg.norm(path[-1]-bottom)<np.linalg.norm(path[0]-bottom):
        path=path[::-1]
    airway_paths.append([top.tolist(),bottom.tolist()]+path.tolist())

payload = (struct.pack("<I", vertex_count) + np.concatenate(vertices).tobytes()
           + np.concatenate(indices).astype("<u4").tobytes())
(ROOT / "assets/breathing-anatomy.bin.gz").write_bytes(gzip.compress(payload, mtime=0))
(ROOT / "data/breathing-anatomy.json").write_text(
    json.dumps({"vertices": vertex_count, "parts": directory, "airwayPaths": airway_paths}, indent=2)+"\n", encoding="utf-8"
)
print(f"{vertex_count} vertices, {index_count//3} triangles, {len(payload):,} decoded bytes")
