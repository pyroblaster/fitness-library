"""Sample the same non-arm skin vertices for the clearance CLI and pose pilot."""
import gzip
import struct

import numpy as np


def load_skin(path, stride=3):
    raw = gzip.decompress(path.read_bytes())
    vertex_count = struct.unpack_from("<I", raw)[0]
    vertex_type = np.dtype([
        ("position", "<i2", 3), ("normal", "i1", 3), ("tissue", "u1"),
        ("row", "<u2"), ("bone1", "u1"), ("bone2", "u1"), ("weight", "u1"), ("region", "u1")
    ])
    vertices = np.frombuffer(raw, dtype=vertex_type, count=vertex_count, offset=4)
    dominant = np.where(vertices["weight"] > 127, vertices["bone2"], vertices["bone1"])
    # Hands and arm skin are excluded from weight intersection tests because
    # gripping and bracing involve contact. Arm joint lengths are checked separately.
    vertices = vertices[np.isin(dominant, [0, 1, 2, 6, 7, 8, 12, 13, 14])][::stride]
    rest = np.column_stack([vertices["position"] / 10000, np.ones(len(vertices))])
    blend = (vertices["weight"] / 255)[:, None]

    def posed_vertices(matrices):
        a = np.einsum("vij,vj->vi", matrices[vertices["bone1"]], rest)
        b = np.einsum("vij,vj->vi", matrices[vertices["bone2"]], rest)
        return (a * (1 - blend) + b * blend)[:, :3]

    return posed_vertices


def cylinder_hits(points, prop):
    start, end, radius = prop[:3]
    start, end = np.asarray(start), np.asarray(end)
    axis = end - start
    length = np.linalg.norm(axis)
    if length < 1e-6:
        return 0
    delta = points - start
    along = delta @ (axis / length)
    radial_squared = np.einsum("ij,ij->i", delta, delta) - along ** 2
    # Allow small contact and mesh-quantization tolerances.
    return np.count_nonzero((along > .001) & (along < length - .001)
                            & (radial_squared < max(0, radius - .002) ** 2))
