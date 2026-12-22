# Lists every object in the Z-Anatomy model, for parts.mjs.
#   blender -b --factory-startup --disable-autoexec Startup.blend -P tools/atlas/list.py -- list.json
import bpy, json, sys

rows = []
for o in bpy.data.objects:
    d = o.data
    rows.append([
        o.name, o.type, o.parent.name if o.parent else None, [c.name for c in o.users_collection],
        len(d.polygons) if o.type == "MESH" else 0,
        [m.name if m else None for m in d.materials] if o.type in ("MESH", "CURVE") else [],
        [m.type for m in o.modifiers], [round(x, 3) for x in o.matrix_world.translation],
    ])
json.dump({"o": rows, "c": {c.name: [k.name for k in c.children] for c in bpy.data.collections}}, open(sys.argv[sys.argv.index("--") + 1], "w"))
