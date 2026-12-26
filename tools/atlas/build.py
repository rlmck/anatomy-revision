# Turns the parts listed in parts.json into light meshes for the phone, one raw file per pack. pack.mjs then compresses them.
#   blender -b --factory-startup --disable-autoexec Startup.blend -P tools/atlas/build.py -- parts.json outdir pack [regex]
# With a regex, only the model objects it matches are meshed again. Everything else in the pack is kept exactly as it was.
import bpy, sys, json, os, re, math, mathutils, numpy as np, time, random
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

parts_file, out, pack, *rest = sys.argv[sys.argv.index("--") + 1:]
only = re.compile(rest[0]) if rest else None
cfg = json.load(open(parts_file)); t0 = time.time()
# Triangles per square metre of surface. The skin of the figure is about 2 square metres.
DENSITY = {"muscle": 105e3, "tendon": 60e3, "bone": 95e3, "cartilage": 80e3, "ligament": 90e3, "nerve": 1e9, "artery": 1e9, "vein": 1e9, "lung": 90e3, "airway": 400e3, "valve": 2.2e6}
if pack == "brain": DENSITY["nerve"] = 330e3
if pack == "heart": DENSITY.update(artery=1.1e6, vein=1.1e6, muscle=1.2e6)

# The skull is made of small bones that are looked at one by one, and the nose is all edges, so they get more than their size would.
# The ligaments and labrum of the hip are looked at close up on its page.
DETAIL = [(r"^(Nasal bone|Nasal septal|Lateral process of nasal|Major alar)", 1e9), (r"^(Sphenoid|Ethmoid|Maxilla|Zygomatic|Lacrimal|Palatine|Vomer|Inferior nasal concha)", 330e3), (r"^(Frontal|Parietal|Occipital|Temporal) bone", 170e3),
          (r"^(Acetabular labrum|Transverse acetabular|Articular capsule of hip|Descending part of iliofem|Transverse part of iliofem|Ischiofemoral|Pubofemoral|Ligament of head of femur)", 1e9)]

pieces = []  # structure id, side (0 midline, 1 right), role (0 body, 1 origin, 2 insertion), co, tri, tendon, normals, layer
def take(sid, name, kind, layer, role):
    co, tri, ten = object_mesh(name)
    if not len(tri): return
    want = int(area(co, tri) * next((d for n, d in DETAIL if re.match(n, name)), DENSITY[kind]))
    want = max(want, min(len(tri), 160))
    if kind in ("nerve", "artery", "vein") and bpy.data.objects[name].type == "CURVE": want = len(tri)
    n0 = normals(co, tri)
    if len(tri) > want * 1.1:
        me = to_blender("d", co, tri); o = bpy.data.objects.new("d", me); bpy.context.scene.collection.objects.link(o)
        m = o.modifiers.new("d", "DECIMATE"); m.ratio = want / len(tri)
        deps = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(deps), depsgraph=deps)
        me2.calc_loop_triangles()
        c2 = np.empty(len(me2.vertices) * 3, np.float32); me2.vertices.foreach_get("co", c2); c2 = c2.reshape(-1, 3)
        t2 = np.empty(len(me2.loop_triangles) * 3, np.int32); me2.loop_triangles.foreach_get("vertices", t2); t2 = t2.reshape(-1, 3)
        tree = mathutils.kdtree.KDTree(len(co))
        for i, p in enumerate(co): tree.insert(p, i)
        tree.balance()
        near = np.array([tree.find(p)[1] for p in c2], np.int32)
        ten, n1 = ten[near], n0[near]
        n2 = normals(c2, t2); flip = (n1 * n2).sum(1) < 0.2  # Thin sheets have a back: don't borrow a normal from the wrong face.
        n1[flip] = n2[flip]
        co, tri, n0 = c2, t2, n1
        bpy.data.objects.remove(o); bpy.data.meshes.remove(me); bpy.data.meshes.remove(me2)
    if kind in ("tendon", "ligament"): ten = np.ones(len(co), np.float32)
    pieces.append(dict(name=name, id=sid, side=1 if name.endswith("r") and "." in name[-5:] else 0, role=role, co=co, tri=tri, ten=ten, nor=n0, layer=layer, kind=kind))

chosen = [s for s in cfg["structures"] if s["pack"] == pack]
for s in chosen:
    for n in s["objects"]:
        if not only or only.search(n): take(s["id"], n, s["kind"], s["layer"], 0)
fresh = list(pieces)
if only:  # The rest as they are now, for the shadows and for writing back.
    layer_of = {n: s["layer"] for s in chosen for n in s["objects"]}
    old_meta = json.load(open(f"{out}/{pack}.json")); buf = open(f"{out}/{pack}.raw", "rb").read(); at = 0; kept = []
    def read(ty, n):
        global at
        a = np.frombuffer(buf, ty, n, at).copy(); at += n * 4
        return a
    for m in old_meta:
        p = dict(m, co=read(np.float32, m["v"] * 3).reshape(-1, 3), nor=read(np.float32, m["v"] * 3).reshape(-1, 3), ao=read(np.float32, m["v"]), ten=read(np.float32, m["v"]), tri=read(np.uint32, m["t"] * 3).reshape(-1, 3), layer=layer_of.get(m["name"], 4))
        kept.append(p)
    new = {p["name"]: p for p in fresh}
    # Each one goes back in its old place, so the file changes as little as it can.
    pieces = [new.pop(p["name"], p) if not p["role"] else p for p in kept]
    pieces = [p for p in pieces if not p["role"]] + list(new.values()) + [p for p in pieces if p["role"]]
print("meshed", len(pieces), sum(len(p["tri"]) for p in pieces), round(time.time() - t0), "s", flush=True)

# Soft shadow where surfaces meet, worked out once here. A piece is only shaded by things at its own depth or deeper, so
# nothing stays dark after the muscle that covered it is peeled away.
rnd = random.Random(1); rays = []
for i in range(20):
    u = (i + 0.5) / 20; r = math.sqrt(u); a = i * 2.399963
    rays.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
rays = np.array(rays)
reach = {"brain": 0.012, "heart": 0.012}.get(pack, 0.028)
for layer in sorted({p["layer"] for p in pieces}):
    v, t, k = [], [], 0
    for p in pieces:
        if p["layer"] < layer or p["role"]: continue
        for sx in ((1, -1) if p["side"] else (1,)):
            v.append(p["co"] * [sx, 1, 1]); t.append(p["tri"] + k); k += len(p["co"])
    tree = BVHTree.FromPolygons(np.vstack(v).tolist(), np.vstack(t).tolist())
    for p in pieces:
        if p["layer"] != layer or p["role"] or not any(p is f for f in fresh): continue
        ao = np.ones(len(p["co"]), np.float32)
        for i, (c, n) in enumerate(zip(p["co"], p["nor"])):
            n = mathutils.Vector(n); a = n.orthogonal().normalized(); b = n.cross(a); o = mathutils.Vector(c) + n * 0.0006; s = 0
            for x, y, z in rays:
                h = tree.ray_cast(o, a * x + b * y + n * z, reach)
                if h[3] is not None: s += 1 - h[3] / reach
            ao[i] = 1 - s / len(rays)
        p["ao"] = ao
print("shaded", round(time.time() - t0), "s", flush=True)

if pack == "body" and not only:  # Attachments sit a hair above the bone and are never decimated.
    first = len(pieces)
    for key, names in cfg["patches"].items():
        sid, role = key.split("|")
        for n in names:
            take(sid, n, "ligament", 4, 1 if role == "o" else 2)
    for p in pieces[first:]:
        p["ao"] = np.ones(len(p["co"]), np.float32); p["ten"] = np.zeros(len(p["co"]), np.float32)
    bones = [p for p in pieces if p["kind"] == "bone"]
    marks = []
    v, t, k = [], [], 0
    for p in bones: v.append(p["co"]); t.append(p["tri"] + k); k += len(p["co"])
    tree = BVHTree.FromPolygons(np.vstack(v).tolist(), np.vstack(t).tolist())
    for m in cfg["landmarks"]:
        best, pts = landmark(m["label"], tree)
        marks.append(dict(id=m["id"], name=m["name"], at=[round(x, 4) for x in best[0]], normal=[round(x, 3) for x in best[1]], off=round(best[2], 4)))
        print("landmark", m["name"], marks[-1]["at"], "gap mm", round(best[2] * 1000, 1))
    json.dump(marks, open(f"{out}/landmarks.json", "w"))

meta, data = [], bytearray()
for p in pieces:
    meta.append(dict(name=p["name"], id=p["id"], side=p["side"], role=p["role"], kind=p["kind"], v=len(p["co"]), t=len(p["tri"])))
    for a, ty in ((p["co"], np.float32), (p["nor"], np.float32), (p["ao"], np.float32), (p["ten"], np.float32), (p["tri"], np.uint32)):
        data += a.astype(ty).tobytes()
json.dump(meta, open(f"{out}/{pack}.json", "w")); open(f"{out}/{pack}.raw", "wb").write(data)
print("wrote", pack, "pieces", len(meta), "tris", sum(m["t"] for m in meta), "verts", sum(m["v"] for m in meta), round(time.time() - t0), "s")
