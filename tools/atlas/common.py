# Shared by build.py (the live 3D model) and plates.py (the printed pictures).
import bpy, bmesh, math, mathutils, numpy as np, re

# What a piece is made of, from the material the model gives each face.
BONE, MUSCLE, TENDON, CARTILAGE, LIGAMENT, NERVE, ARTERY, VEIN, LUNG, AIRWAY, VALVE = range(11)
KINDS = {"bone": BONE, "muscle": MUSCLE, "tendon": TENDON, "cartilage": CARTILAGE, "ligament": LIGAMENT, "nerve": NERVE, "artery": ARTERY, "vein": VEIN, "lung": LUNG, "airway": AIRWAY, "valve": VALVE}


def is_tendon(material):
    return bool(material) and material.name.startswith(("Tendon", "Fascia", "Ligament"))


def object_mesh(name, bevel=None):
    """The finished shape of one object in world space: points, triangles, and how much of each point is tendon."""
    o = bpy.data.objects[name]
    if o.type == "CURVE":
        o.data.resolution_u = min(o.data.resolution_u, 5)
        o.data.bevel_resolution = 1 if bevel is None else bevel
        o.data.use_fill_caps = True
    deps = bpy.context.evaluated_depsgraph_get()
    if o.type == "CURVE":
        deps.update()
        ev = o.evaluated_get(deps)
        me = bpy.data.meshes.new_from_object(ev, depsgraph=deps)
    else:
        me = o.data.copy()
        for m in o.modifiers:  # Thin sheets only have a thickness through a modifier.
            if m.type in ("SOLIDIFY", "SUBSURF", "MIRROR") and not re.search(r"\.[oe]\d*[lr]$", name):
                deps.update()
                me = bpy.data.meshes.new_from_object(o.evaluated_get(deps), depsgraph=deps)
                break
    me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0:
        me.flip_normals()
    me.calc_loop_triangles()
    n = len(me.vertices)
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    tri = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("vertices", tri); tri = tri.reshape(-1, 3)
    slot = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get("material_index", slot)
    mats = [is_tendon(m) for m in o.data.materials] or [False]
    face = np.array([mats[min(i, len(mats) - 1)] for i in slot], np.float32) if len(slot) else np.zeros(0, np.float32)
    ten = np.zeros(n, np.float32); cnt = np.zeros(n, np.float32)
    for k in range(3):
        np.add.at(ten, tri[:, k], face); np.add.at(cnt, tri[:, k], 1)
    ten /= np.maximum(cnt, 1)
    edges = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    for _ in range(3):  # Soften the join, which is a saw-tooth in the model.
        s = np.zeros(n, np.float32); c = np.zeros(n, np.float32)
        for a, b in ((0, 1), (1, 0)):
            np.add.at(s, edges[:, a], ten[edges[:, b]]); np.add.at(c, edges[:, a], 1)
        ten = 0.5 * ten + 0.5 * s / np.maximum(c, 1)
    bpy.data.meshes.remove(me)
    return co, tri, ten


def to_blender(name, co, tri):
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(co)); me.vertices.foreach_set("co", co.astype(np.float32).ravel())
    me.loops.add(len(tri) * 3); me.loops.foreach_set("vertex_index", tri.astype(np.int32).ravel())
    me.polygons.add(len(tri)); me.polygons.foreach_set("loop_start", np.arange(0, len(tri) * 3, 3, dtype=np.int32))
    me.update(calc_edges=True); me.validate()
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    return me


def area(co, tri):
    a, b, c = co[tri[:, 0]], co[tri[:, 1]], co[tri[:, 2]]
    return float(np.linalg.norm(np.cross(b - a, c - a), axis=1).sum() / 2)


def normals(co, tri):
    a, b, c = co[tri[:, 0]], co[tri[:, 1]], co[tri[:, 2]]
    f = np.cross(b - a, c - a); n = np.zeros_like(co)
    for k in range(3):
        np.add.at(n, tri[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def landmark(label, bone_tree):
    """Where the model's own pointer for a landmark touches the bone: the end of its line nearest to a bone."""
    o = bpy.data.objects[label]
    deps = bpy.context.evaluated_depsgraph_get()
    me = o.evaluated_get(deps).to_mesh()
    pts = [o.matrix_world @ v.co for v in me.vertices]
    o.evaluated_get(deps).to_mesh_clear()
    best = None
    for p in pts:
        hit = bone_tree.find_nearest(p)
        if hit[0] is not None and (best is None or hit[3] < best[2]):
            best = (hit[0], hit[1], hit[3])
    return best, pts
