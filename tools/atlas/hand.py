# Makes what the hand's own file adds to the body: its skin, its small ligaments, and the pulleys of the fingers.
#   python tools/atlas/hand.py Startup.blend rawdir outdir     (needs bpy, numpy, scipy and scikit-image; then run hand.mjs)
# The skin and ligaments are Z-Anatomy's. The model has no ring-shaped (annular) pulleys, so they're built here round its own
# flexor tendons, at the places StatPearls gives for them (article 21821).
import bpy, sys, json, re, os, numpy as np
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from skimage import measure
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import object_mesh, to_blender, normals, area

blend, raw, out = sys.argv[-3:]
bpy.ops.wm.open_mainfile(filepath=blend, use_scripts=False)
app = lambda c: np.stack([c[:, 0], c[:, 2], -c[:, 1]], 1)  # Blender's up is z and forwards is -y. The app's are y and z.
unapp = lambda c: np.stack([c[:, 0], -c[:, 2], c[:, 1]], 1)

def mesh(name):
    co, tri, _ = object_mesh(name)
    return app(co.astype(float)), tri.astype(int)

body, at, buf = {}, 0, open(f"{raw}/body.raw", "rb").read()
for m in json.load(open(f"{raw}/body.json")):
    co = np.frombuffer(buf, np.float32, m["v"] * 3, at).reshape(-1, 3); at += m["v"] * 32
    tri = np.frombuffer(buf, np.uint32, m["t"] * 3, at).reshape(-1, 3); at += m["t"] * 12
    if not m["role"]: body[m["name"]] = (app(co.astype(float)), tri.astype(int))

def parts(co, tri):
    """The separate pieces of a mesh."""
    _, inv = np.unique(np.round(co * 2e5).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); t = inv[tri]; n = inv.max() + 1
    k, l = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), shape=(n, n)), directed=False); l = l[inv]
    for i in range(k):
        v = np.where(l == i)[0]; m = np.full(len(co), -1); m[v] = np.arange(len(v))
        yield co[v], m[tri[l[tri[:, 0]] == i]]

def decimate(co, tri, want):
    me = to_blender("d", co, tri); o = bpy.data.objects.new("d", me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new("d", "DECIMATE"); m.ratio = min(1, want / len(tri))
    deps = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(deps), depsgraph=deps); me2.calc_loop_triangles()
    c = np.empty(len(me2.vertices) * 3, np.float32); me2.vertices.foreach_get("co", c)
    t = np.empty(len(me2.loop_triangles) * 3, np.int32); me2.loop_triangles.foreach_get("vertices", t)
    bpy.data.objects.remove(o)
    return c.reshape(-1, 3).astype(float), t.reshape(-1, 3).astype(int)

pieces = []
def add(id, name, kind, rig, co, tri, layer=4, ao=None, no=None):
    if len(tri): pieces.append(dict(id=id, name=name, kind=kind, rig=rig, layer=layer, co=co, tri=tri, no=normals(co, tri) if no is None else no, ao=np.ones(len(co)) if ao is None else ao))

# ---------- the fingers' joints ----------
FINGERS = ["first", "second", "third", "fourth", "fifth"]
CALLED = ["thumb", "index finger", "middle finger", "ring finger", "little finger"]
PHALANX = lambda f: ["Proximal", "Middle", "Distal"] if f else ["Proximal", "Distal"]
bone = {(f, p): body[f"{p} phalanx of {FINGERS[f]} finger of hand.r"][0] for f in range(5) for p in PHALANX(f)}
def rig(f, k):
    """The number src/atlas/moves.ts gives each bone of a finger. k counts from the knuckle."""
    return 25 + k if f == 0 else 13 + (f - 1) * 3 + k
def ends(c):
    q = np.linalg.svd(c - c.mean(0), full_matrices=False)[2][0]; q = q * -np.sign(q[1]); d = (c - c.mean(0)) @ q
    return c.mean(0) + q * d.min(), c.mean(0) + q * d.max()

sides = [(c, t) for n in ("Collateral metacarpophalangeal ligaments.r", "Collateral interphalangeal ligaments of hand.r") for c, t in parts(*mesh(n))]
joints = []  # per finger, from the knuckle out: centre, and the way across from the thumb's side to the little finger's
for f in range(5):
    tops = [ends(bone[f, p])[0] for p in PHALANX(f)]
    row = []
    for k, top in enumerate(tops):
        near = sorted(sides, key=lambda s: np.linalg.norm(s[0].mean(0) - top))[:2]
        near.sort(key=lambda s: s[0].mean(0)[0] if f else -s[0].mean(0)[1] - s[0].mean(0)[0] * 0)
        a, b = near[0][0].mean(0), near[1][0].mean(0)
        if f == 0 and a[0] > b[0]: a, b, near = b, a, near[::-1]
        row.append(dict(at=(a + b) / 2, across=(b - a) / np.linalg.norm(b - a)))
        j = (["mcp", "pip", "dip"] if f else ["mcp", "ip"])[k]
        for (c, t), s, side in zip(near, "ru", ("thumb side", "little finger side")):
            if f == 0: side = "outer side" if s == "r" else "index finger side"
            add(f"hand:{j}-side-{f + 1}{s}", f"Collateral ligament, {CALLED[f]}, {j.upper()} joint, {side}", "ligament", rig(f, k), c, t)
    joints.append(row)

def nearest(p):
    return min(((np.linalg.norm(joints[f][k]["at"] - p), f, k) for f in range(5) for k in range(len(joints[f]))))[1:]
for c, t in parts(*mesh("Palmar interphalangeal ligaments.r")):
    f, k = nearest(c.mean(0)); j = (["mcp", "pip", "dip"] if f else ["mcp", "ip"])[k]
    add(f"hand:plate-{j}-{f + 1}", f"Volar plate, {CALLED[f]}, {j.upper()} joint", "cartilage", rig(f, k - 1), c, t)

# ---------- the pulleys, round the model's own tendons ----------
deep = [body["Flexor digitorum profundus.r"], *(body[n] for n in body if "flexor digitorum superficialis" in n)]
tendon = np.vstack([c for c, _ in deep])
fingers = []
def band(at, along, across, out_, half, wide, tall, foot):
    """A strap arched over the tendon, with its feet on the bone."""
    n, thick = 18, 0.0009; rows = []
    for s in (-half, half):
        for lift in (0, thick):
            for i in range(n + 1):
                a = np.pi * i / n; u = -np.cos(a); v = np.sin(a) ** 0.6
                rows.append(at + along * s + across * u * (wide + lift) + out_ * (foot + v * (tall - foot + lift)))
    co = np.array(rows); r = lambda s, l, i: (s * 2 + l) * (n + 1) + i; q = []
    for i in range(n):
        for a, b, c, d in ((r(0, 1, i), r(0, 1, i + 1), r(1, 1, i + 1), r(1, 1, i)), (r(0, 0, i), r(1, 0, i), r(1, 0, i + 1), r(0, 0, i + 1)), (r(0, 0, i), r(0, 0, i + 1), r(0, 1, i + 1), r(0, 1, i)), (r(1, 0, i), r(1, 1, i), r(1, 1, i + 1), r(1, 0, i + 1))): q += [(a, b, c), (a, c, d)]
    tri = np.array(q); v = co[tri]
    # Each face of its own, so that the strap has crisp edges.
    side = np.repeat(np.tile(np.arange(4), n), 2)
    cc, tt, k = [], [], 0
    for s in range(4):
        t = tri[side == s]; u, inv = np.unique(t, return_inverse=True); cc.append(co[u]); tt.append(inv.reshape(-1, 3) + k); k += len(u)
    co, tri = np.vstack(cc), np.vstack(tt)
    # Facing outwards.
    f = np.cross(co[tri[:, 1]] - co[tri[:, 0]], co[tri[:, 2]] - co[tri[:, 0]]); mid = at + out_ * (foot + tall) / 2
    if ((co[tri].mean(1) - mid) * f).sum(1)[: 2 * n].sum() < 0: tri = tri[:, ::-1]
    return co, tri
for f in range(1, 5):
    J = joints[f]; tip = ends(bone[f, "Distal"])[1]; P = [J[0]["at"], J[1]["at"], J[2]["at"], tip]; rope = []
    def station(k, t):
        """A point t of the way along phalanx k (0 to 2), with the tendon that lies in front of it."""
        at_ = P[k] + (P[k + 1] - P[k]) * t; along = (P[k + 1] - P[k]) / np.linalg.norm(P[k + 1] - P[k])
        if t == 0 and k:  # At a joint, half way between the two bones.
            along = along + (P[k] - P[k - 1]) / np.linalg.norm(P[k] - P[k - 1]); along /= np.linalg.norm(along)
        across = J[min(k, 2)]["across"]; across = across - along * (across @ along); across /= np.linalg.norm(across); o = np.cross(along, across); o *= np.sign(o[2])
        d = tendon - at_; m = (abs(d @ along) < 0.0022) & (abs(d @ across) < 0.0055) & (d @ o > 0) & (d @ o < 0.013)
        s = d[m] if m.sum() > 5 else d[np.argsort((d ** 2).sum(1))[:12]]
        return at_, along, across, o, s @ across, s @ o
    for name, k, t, half, r_ in (("a1", 0, 0.0, 0.0032, 0), ("a2", 0, 0.34, 0.0062, 0), ("a3", 1, 0.0, 0.0014, 0), ("a4", 1, 0.48, 0.0034, 1), ("a5", 2, 0.0, 0.0012, 1)):
        at_, along, across, o, u, v = station(k, t); mid = (u.min() + u.max()) / 2; wide = max((u.max() - u.min()) / 2 + 0.0009, 0.0032); tall = v.max() + 0.0006
        bones = np.vstack([bone[f, p] for p in PHALANX(f)]); d = bones - at_; near = (abs(d @ along) < half + 0.002) & (abs(d @ across) < 0.012); foot = max(0.0008, np.percentile((d @ o)[near], 88) - 0.0022) if near.sum() > 3 else 0.002
        c, t_ = band(at_ + across * mid, along, across, o, half, wide, tall, min(foot, tall - 0.002))
        add(f"hand:{name}-{f + 1}", f"{name.upper()} pulley, {CALLED[f]}", "pulley", rig(f, r_), c, t_)
        for s in ((-1, 1) if half > 0.003 else (0,)):
            rope.append(dict(under=name, rig=rig(f, r_) if name != "a1" else (5 if s < 0 else rig(f, 0)), at=(at_ + across * mid + along * half * s * 0.95 + o * ((v.min() + v.max()) / 2)).round(5).tolist()))
    palm = P[0] + (P[0] - P[1]) * 0.0 + np.array([0, 0.03, 0]); d = tendon - palm; m = (abs(d[:, 1]) < 0.002) & (abs(d[:, 0] - 0) < 0.008) & (d[:, 2] > 0); start = tendon[m].mean(0) if m.sum() > 4 else palm + [0, 0, 0.008]
    end = station(2, 0.3); fingers.append(dict(finger=f + 1, rope=[dict(rig=5, at=start.round(5).tolist()), *rope, dict(rig=rig(f, 2), at=(end[0] + end[3] * np.median(end[5])).round(5).tolist())]))

# ---------- the small ligaments and sheaths ----------
NAMED = {
    "Scapholunate interosseous ligament": "scapholunate", "Lunotriquetral interosseous ligament": "lunotriquetral", "Palmar lunotriquetral ligament": "lunotriquetral",
    "Radioscaphocapitate ligament": "radioscaphocapitate", "Radiocapitate ligament": "radioscaphocapitate", "Dorsal radiocarpal ligament": "dorsal-radiocarpal", "Dorsal intercarpal ligaments": "dorsal-intercarpal", "Dorsal scaphotriquetral ligament": "dorsal-intercarpal",
    "Dorsal radio-ulnar ligament": "dorsal-radioulnar", "Palmar radio-ulnar ligament": "palmar-radioulnar", "Ulnolunate ligament": "ulnolunate", "Ulnotriquetral ligament": "ulnotriquetral", "Ulnocapitate ligament": "ulnocapitate", "Dorsal ulnocarpal ligament": "dorsal-ulnocarpal",
    "Palmar scaphotriquetral ligament": "palmar-intercarpal", "Scaphocapitate ligament": "palmar-intercarpal", "Triquetrocapitate ligament": "palmar-intercarpal", "Triquetrohamate ligament": "palmar-intercarpal", "Palmar capitohamate ligament": "palmar-intercarpal", "Palmar trapezoideocapitate ligament": "palmar-intercarpal", "Scaphotrapeziotrapezoidal ligament": "palmar-intercarpal", "Pisohamate ligament": "pisohamate", "Pisometacarpal ligament": "pisometacarpal", "Pisotriquetral ligament": "palmar-intercarpal",
    "Palmar carpometacarpal ligaments": "palmar-carpometacarpal", "Dorsal carpometacarpal ligaments": "dorsal-carpometacarpal", "Palmar metacarpal ligaments": "metacarpal-ligaments", "Dorsal metacarpal ligaments": "metacarpal-ligaments", "Deep transverse metacarpal ligament": "deep-transverse-metacarpal",
    "Common flexor tendon sheath": "sheath-common-flexor", "Tendon sheath of flexor pollicis longus": "sheath-fpl", "Tendon sheath of flexor carpi radialis": "sheath-fcr", "Tendon sheath - abd. pollicis longus - ext. pollicis brevis": "sheath-1", "Tendon sheath of extensors carpi radialis": "sheath-2", "Tendon sheath of extensor pollicis longus": "sheath-3", "Tendon sheath of extensor digitorum and extensor indicis": "sheath-4", "Tendon sheath of extensor digiti minimi manus": "sheath-5", "Tendon sheath of extensor carpi ulnaris": "sheath-6",
}
for name, id in NAMED.items():
    co, tri = mesh(f"{name}.r"); sheath = id.startswith("sheath")
    want = 700 if sheath else 300
    if len(tri) > want: co, tri = decimate(co, tri, want)
    elif len(tri) < 25: co, tri = co[tri].reshape(-1, 3), np.arange(len(tri) * 3).reshape(-1, 3)  # Flat, so every face keeps its own edge.
    add(f"hand:{id}", name, "sheath" if sheath else "ligament", 5, co, tri, 3 if sheath else 4)

# ---------- one smooth skin from the model's separate patches ----------
STEP, TOP = 0.0008, 0.956
skins = [o.name for o in bpy.data.objects if o.name.endswith(".r") and o.type == "MESH" and re.match(r"(Palmar|Dorsal) surfaces of digits of hand|Palm\.|Dorsum of hand|(Anterior|Posterior) region of (wrist|forearm)|(Lateral|Medial) border of forearm|Radial foveola", o.name)]
tris = np.vstack([c[t] for c, t in map(mesh, skins)]); tris = tris[tris[:, :, 1].min(1) < TOP + 0.01]
lo = tris.reshape(-1, 3).min(0) - 0.006; lo[1] = max(lo[1], 0.68); size = np.ceil((np.array([tris[:, :, 0].max(), TOP, tris[:, :, 2].max()]) + [0.006, 0, 0.006] - lo) / STEP).astype(int)
grid = np.zeros(size, bool)
for a, b, c in tris:
    n = int(max(np.linalg.norm(b - a), np.linalg.norm(c - a), np.linalg.norm(c - b)) / STEP * 1.6) + 2
    i, j = np.meshgrid(np.arange(n + 1), np.arange(n + 1)); m = i + j <= n; u, v = i[m] / n, j[m] / n
    p = np.round((a + (b - a) * u[:, None] + (c - a) * v[:, None] - lo) / STEP).astype(int); ok = ((p >= 0) & (p < size)).all(1); grid[tuple(p[ok].T)] = True
grid = ndimage.binary_closing(np.pad(grid, 3), iterations=2)[3:-3, 3:-3, 3:-3]
for y in range(grid.shape[1]): grid[:, y] = ndimage.binary_fill_holes(grid[:, y])
lab, n = ndimage.label(grid); grid = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1
soft = ndimage.gaussian_filter(np.pad(grid, 4).astype(np.float32), 1.5)
co, tri, _, _ = measure.marching_cubes(soft, 0.5); co = (co - 4) * STEP + lo
co, tri = decimate(co, tri[:, ::-1], 17000)
if (np.einsum("ij,ij->i", co[tri[:, 0]], np.cross(co[tri[:, 1]], co[tri[:, 2]])).sum()) < 0: tri = tri[:, ::-1]
wide = ndimage.gaussian_filter(np.pad(grid, 8).astype(np.float32), 5)
smooth = ndimage.gaussian_filter(np.pad(grid, 8).astype(np.float32), 2.2)
p = ((co - lo) / STEP + 8).T; no = -np.stack([ndimage.map_coordinates(g, p, order=1, mode="nearest") for g in np.gradient(smooth)], 1); no /= np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9)
p = ((co + no * 0.003 - lo) / STEP + 8).T
shade = np.clip(1.25 - 1.5 * ndimage.map_coordinates(wide, p, order=1, mode="nearest"), 0.35, 1)
add("hand:skin", "Skin", "skin", 0, co, tri, 0, shade, no)
skin = cKDTree(co), no
co, tri, _ = object_mesh("Nail plate.r"); co = app(co.astype(float)); co, tri = decimate(co, tri, 1100)
# The skin was smoothed over them, so they're lifted to sit on it.
co = co + skin[1][skin[0].query(co)[1]] * 0.0011
add("hand:nails", "Nails", "nail", 0, co, tri, 0)

meta, data = [], bytearray()
for p in pieces:
    meta.append(dict(id=p["id"], name=p["name"], kind=p["kind"], rig=p["rig"], layer=p["layer"], v=len(p["co"]), t=len(p["tri"])))
    for a, ty in ((p["co"], np.float32), (p["no"], np.float32), (p["ao"], np.float32), (p["tri"], np.uint32)): data += np.ascontiguousarray(a).astype(ty).tobytes()
def bend(a, b): return float(np.degrees(np.arccos(np.clip(a @ b / np.linalg.norm(a) / np.linalg.norm(b), -1, 1))))
bones = []
for f in range(5):
    tip = ends(bone[f, "Distal"])[1]; P = [ends(body[f"{FINGERS[f].capitalize()} metacarpal bone.r"][0])[0], *(j["at"] for j in joints[f]), tip]
    bones.append(dict(finger=f + 1, joints=[dict(at=j["at"].round(5).tolist(), across=j["across"].round(4).tolist()) for j in joints[f]], tip=tip.round(5).tolist(), base=P[0].round(5).tolist(), rest=[round(bend(P[i + 1] - P[i], P[i + 2] - P[i + 1])) for i in range(len(P) - 2)]))
json.dump(dict(pieces=meta, fingers=bones, ropes=fingers), open(f"{out}/hand.json", "w")); open(f"{out}/hand.raw", "wb").write(data)
print("DONE", len(pieces), sum(len(p["tri"]) for p in pieces)); print("DONE", json.dumps(bones)[:3000])
