"""Apply repaired biped skin weights from dump_weights.mjs JSON to the Blender master.

Run:
  blender -b blender/characters/ido/meshy/Ido_Meshy.blend \
    --python blender/tools/ido_meshy_weights.py -- <weights.json>

The body mesh keeps its original UV-split vertices; each Blender vertex is
matched to the welded GLB node at the same position (glTF x, y, z = Blender
x, z, -y). The object gets the `ido_weight_repair` custom property so rest
exports carry the repair marker and build.mjs does not repair a second time.
"""
import json
import math
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2] / "blender/characters/ido/meshy/Ido_Meshy.blend"


def key_of(x, y, z):
    return "_".join(str(math.floor(v * 1000 + 0.5)) for v in (x, y, z))


def main():
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if not args:
        raise SystemExit("usage: blender -b Ido_Meshy.blend --python ido_meshy_weights.py -- weights.json")
    data = json.loads(Path(args[0]).read_text(encoding="utf-8"))
    weights = data["weights"]
    body = bpy.data.objects["Ido_2_Body"]
    me = body.data
    names = {vg.name for vg in body.vertex_groups}
    assigned = 0
    misses = []
    for v in me.vertices:
        co = v.co
        k = key_of(co.x, co.z, -co.y)
        w = weights.get(k)
        if w is None:
            misses.append((v.index, tuple(round(c, 5) for c in co), k))
            continue
        for bone, _ in w:
            if bone not in names:
                raise ValueError(f"missing vertex group {bone}")
        assigned += 1
    if misses:
        print("idomeshy weights: missing", len(misses), "sample", misses[:8])
        raise SystemExit(1)
    all_idx = list(range(len(me.vertices)))
    for vg in body.vertex_groups:
        vg.remove(all_idx)
    groups = {vg.name: vg for vg in body.vertex_groups}
    for v in me.vertices:
        co = v.co
        w = weights[key_of(co.x, co.z, -co.y)]
        for bone, weight in w:
            groups[bone].add([v.index], weight, 'REPLACE')
    body["ido_weight_repair"] = 1
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT), compress=True, relative_remap=False)
    print(f"idomeshy weights: assigned {assigned} vertices, nodes {len(weights)}, saved {ROOT.name}")


if __name__ == "__main__":
    main()
