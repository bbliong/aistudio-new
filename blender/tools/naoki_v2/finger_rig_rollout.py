"""Rollout rig jari v2 ke master Naoki.blend (proof disetujui user).

Tangan kapsul chubby megar + tulang per jari 4x2 ruas x2 tangan, bentuk
mengikuti proof Popo (`finger_rig_trial.HAND_PARTS/FINGERS`) diskala 0,55
ke proporsi Naoki, material kulit Aprikot yang sudah ada. Mesh tangan lama
`Naoki • tangan` disembunyikan (tidak dihapus) agar reversibel.

Basis tangan = sumbu tulang Hand: X menyebar (ibu jari di -X/medial),
Y arah jari, Z depan telapak. Curl = rotation_euler.x positif.

Usage:
  blender -b blender/characters/naoki/Naoki.blend --factory-startup \
      --disable-autoexec --python-exit-code 1 \
      -P blender/tools/naoki_v2/finger_rig_rollout.py -- --check
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
HALO_DIR = THIS_DIR.parent / "halo_cats"
if str(HALO_DIR) not in sys.path:
    sys.path.insert(0, str(HALO_DIR))

from finger_rig_trial import FINGERS, HAND_PARTS, bone_name, finger_weights, parent_keep_world, smoothstep

SCALE = 0.55


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)

    import bmesh
    import bpy
    from mathutils import Matrix, Vector

    repo = Path(__file__).resolve().parents[3]
    master = repo / "blender" / "characters" / "naoki" / "Naoki.blend"
    assert Path(bpy.data.filepath).resolve() == master.resolve(), bpy.data.filepath
    arm = bpy.data.objects["ARM_Naoki"]
    actions_before = sorted(a.name for a in bpy.data.actions)

    def basis(side_str):
        bone = arm.data.bones[f"Hand{side_str}"]
        m = bone.matrix_local
        axes = [Vector((m[0][c], m[1][c], m[2][c])).normalized() for c in range(3)]
        return bone.head_local.copy(), axes

    def to_arm(side_str, x, d, z):
        origin, (ax, ay, az) = basis(side_str)
        return origin + (ax * x + ay * d + az * z) * SCALE

    # Tulang jari.
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    ebones = arm.data.edit_bones
    for name in [b.name for b in ebones if b.name.startswith("Finger")]:
        ebones.remove(ebones[name])
    created = []
    for side_str in (".L", ".R"):
        origin, axes = basis(side_str)
        hand = ebones[f"Hand{side_str}"]
        for finger, (base, mid, tip) in FINGERS.items():
            pts = [to_arm(side_str, *p) for p in (base, mid, tip)]
            parent = hand
            for seg in (1, 2):
                eb = ebones.new(bone_name(finger, seg, side_str))
                eb.head = pts[seg - 1]
                eb.tail = pts[seg]
                eb.parent = parent
                eb.use_connect = seg == 2
                eb.use_deform = True
                mat = Matrix.Identity(4)
                for col, axis in enumerate(axes):
                    for row in range(3):
                        mat[row][col] = axis[row]
                mat.translation = pts[seg - 1]
                eb.matrix = mat
                eb.length = (pts[seg] - pts[seg - 1]).length
                parent = eb
                created.append(eb.name)
    bpy.ops.object.mode_set(mode="OBJECT")
    for name in created:
        arm.pose.bones[name].rotation_mode = "XYZ"

    # Material kontur cokelat lembut untuk inverted hull.
    kontur = bpy.data.materials.get("Kontur tangan")
    if kontur is None:
        kontur = bpy.data.materials.new("Kontur tangan")
        kontur.use_nodes = True
        nodes = kontur.node_tree.nodes
        nodes.clear()
        out = nodes.new("ShaderNodeOutputMaterial")
        emit = nodes.new("ShaderNodeEmission")
        emit.inputs["Color"].default_value = (0.42, 0.27, 0.17, 1.0)
        kontur.node_tree.links.new(emit.outputs["Emission"], out.inputs["Surface"])

    for side_str in (".L", ".R"):
        for name in (f"SM_Tangan{side_str}", f"SM_TanganKontur{side_str}"):
            old = bpy.data.objects.get(name)
            if old:
                bpy.data.objects.remove(old, do_unlink=True)
        parts = []
        for (cx, cd, cz), (rx, rd, rz), rot in HAND_PARTS:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, location=(0, 0, 0))
            ob = bpy.context.active_object
            a = math.radians(rot)
            for v in ob.data.vertices:
                px, py, pz = v.co.x * rx, v.co.y * rd, v.co.z * rz
                qx = px * math.cos(a) - py * math.sin(a)
                qd = px * math.sin(a) + py * math.cos(a)
                v.co = to_arm(side_str, cx + qx, cd + qd, cz + pz)
            ob.matrix_world = arm.matrix_world.copy()
            parts.append(ob)
        bpy.ops.object.select_all(action="DESELECT")
        for ob in parts:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        hand = bpy.context.active_object
        hand.name = f"SM_Tangan{side_str}"
        hand.data.name = hand.name
        hand.data.materials.append(bpy.data.materials["Aprikot"])
        for poly in hand.data.polygons:
            poly.use_smooth = True
        # Skinning analitik di koordinat paw (balik dari posisi armature).
        origin, axes = basis(side_str)
        groups = {}
        for name in [f"Hand{side_str}", f"Forearm{side_str}"] + [
                bone_name(f, s, side_str) for f in FINGERS for s in (1, 2)]:
            groups[name] = hand.vertex_groups.new(name=name)
        for v in hand.data.vertices:
            rel = (v.co - origin) / SCALE
            x, d = rel.dot(axes[0]), rel.dot(axes[1])
            fore_w = 0.85 * (1.0 - smoothstep(-0.06, 0.04, d))
            rest = 1.0 - fore_w
            fracs = finger_weights(x, d)
            total = sum(w1 + w2 for w1, w2 in fracs.values())
            groups[f"Forearm{side_str}"].add([v.index], fore_w, "REPLACE")
            groups[f"Hand{side_str}"].add([v.index], rest * (1.0 - total), "REPLACE")
            for finger, (w1, w2) in fracs.items():
                groups[bone_name(finger, 1, side_str)].add([v.index], rest * w1, "REPLACE")
                groups[bone_name(finger, 2, side_str)].add([v.index], rest * w2, "REPLACE")
        mod = hand.modifiers.new("Naoki • deformasi", "ARMATURE")
        mod.object = arm
        sub = hand.modifiers.new("Permukaan • quad", "SUBSURF")
        sub.levels = 1
        sub.render_levels = 1
        hand["finger_rig"] = "v2-megar"

        outline = hand.copy()
        outline.data = hand.data.copy()
        outline.name = f"SM_TanganKontur{side_str}"
        outline.data.name = outline.name
        bpy.context.scene.collection.objects.link(outline)
        bm = bmesh.new()
        bm.from_mesh(outline.data)
        bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
        bm.to_mesh(outline.data)
        bm.free()
        outline.data.materials.clear()
        outline.data.materials.append(kontur)
        dsp = outline.modifiers.new("Kontur • ketebalan", "DISPLACE")
        dsp.strength = -0.0085
        dsp.mid_level = 0.0
        # Parent ke armature seperti mesh Naoki lain: tanpa ini skala root
        # 0,68 terbake ke posisi GLB dan tangan copot dari pergelangan.
        parent_keep_world(hand, arm)
        parent_keep_world(outline, arm)

    old_hand = bpy.data.objects.get("Naoki • tangan")
    if old_hand:
        old_hand.name = "Naoki • tangan (lama)"
        old_hand.hide_render = True
        old_hand.hide_viewport = True
    arm["finger_rig"] = "v2-megar"

    finger_bones = [b for b in arm.data.bones if b.name.startswith("Finger")]
    assert len(finger_bones) == 16, [b.name for b in finger_bones]
    assert sorted(a.name for a in bpy.data.actions) == actions_before
    bpy.ops.wm.save_as_mainfile(filepath=str(master), compress=True)
    print(f"[rollout-naoki] 16 tulang jari + tangan megar -> {master.name}")
    if args.check:
        print("[rollout-naoki] check OK")


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
