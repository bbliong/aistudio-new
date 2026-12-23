"""Non-destructively upgrade a pilot/Halo candidate .blend from r001 to r002 with 50+ native facial controls.

Preserves 100% of original vertex order, UVs, textures, skin weights, NLA tracks, and all r001 shape keys.
Adds high-impact facial morph targets (Brow Inner/Outer/Down/Angry, EyeWide, LowerLidRaise, PupilDilate,
CheekRaise/Puff, Mouth Pucker/Stretch/Cry/TongueOut, NoseTwitch, and native MouthMBP on Naoki) and exports
a fresh r002 .blend + GLB without modifying r001.

Usage (from repo root):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P blender/tools/production/upgrade_facial_rig.py -- --id ido --source production/candidates/ido/r001/Ido.blend --output production/candidates/ido/r002
"""
from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]


def ensure_basis(obj):
    if obj.data.shape_keys is None:
        obj.shape_key_add(name="Basis", from_mix=False)
    return obj.data.shape_keys.key_blocks["Basis"]


def add_key(obj, name, fn):
    basis = ensure_basis(obj)
    if name in obj.data.shape_keys.key_blocks:
        obj.shape_key_remove(obj.data.shape_keys.key_blocks[name])
    kb = obj.shape_key_add(name=name, from_mix=False)
    for i, v in enumerate(basis.data):
        kb.data[i].co = fn(i, v.co.copy())
    kb.value = 0.0
    return kb


def bounds(obj):
    basis = ensure_basis(obj)
    xs = [v.co.x for v in basis.data]
    ys = [v.co.y for v in basis.data]
    zs = [v.co.z for v in basis.data]
    return (min(xs), max(xs)), (min(ys), max(ys)), (min(zs), max(zs))


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / max(1e-6, edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def upgrade_halo(cid: str):
    # 1. Alis.L / Alis.R: asymmetric BrowInnerUp, BrowOuterUp, BrowDown, BrowAngry
    for side, sign in (("L", 1.0), ("R", -1.0)):
        brow = bpy.data.objects.get(f"Alis.{side}")
        if brow and brow.type == "MESH":
            (x0, x1), _, _ = bounds(brow)
            span = max(1e-4, x1 - x0)

            def inner_w(co, s=sign, lo=x0, hi=x1, sp=span):
                # Inner edge is closer to x=0
                u = (co.x - lo) / sp if s > 0 else (hi - co.x) / sp
                return 1.0 - smoothstep(0.15, 0.85, u)

            def outer_w(co, s=sign, lo=x0, hi=x1, sp=span):
                u = (co.x - lo) / sp if s > 0 else (hi - co.x) / sp
                return smoothstep(0.15, 0.85, u)

            add_key(brow, f"BrowInnerUp.{side}", lambda _i, co: Vector((co.x, co.y, co.z + 0.055 * inner_w(co))))
            add_key(brow, f"BrowOuterUp.{side}", lambda _i, co: Vector((co.x, co.y, co.z + 0.055 * outer_w(co))))
            add_key(brow, f"BrowDown.{side}", lambda _i, co: Vector((co.x, co.y, co.z - 0.045)))
            add_key(brow, f"BrowAngry.{side}", lambda _i, co: Vector((co.x, co.y, co.z - 0.055 * inner_w(co) + 0.032 * outer_w(co))))

    # 2. SM_Mata.L/R + Lashes: EyeWide, LowerLidRaise, PupilDilate
    for side in ("L", "R"):
        eye = bpy.data.objects.get(f"SM_Mata.{side}")
        if eye and eye.type == "MESH":
            (x0, x1), (y0, y1), (z0, z1) = bounds(eye)
            cx, cy, cz = (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5
            # Slot 0 is the white/pupil eye surface; slot 1 is the black outline rim.
            inner_eye_verts = {
                vi for poly in eye.data.polygons if poly.material_index == 0 for vi in poly.vertices
            }
            add_key(
                eye,
                f"EyeWide.{side}",
                lambda _i, co, cx=cx, cz=cz: Vector((
                    cx + (co.x - cx) * 1.04,
                    co.y,
                    cz + (co.z - cz) * 1.08 + 0.014,
                )),
            )
            squint_kb = eye.data.shape_keys.key_blocks.get(f"Squint.{side}")
            if squint_kb is not None:
                basis_eye = eye.data.shape_keys.key_blocks["Basis"].data
                add_key(
                    eye,
                    f"LowerLidRaise.{side}",
                    lambda i, co, sq=squint_kb.data, bs=basis_eye, z0=z0, cz=cz: (
                        co + (sq[i].co - bs[i].co) * (0.78 * (1.0 - smoothstep(z0, cz + 0.02, co.z)))
                        if co.z < cz + 0.02 else co
                    ),
                )
            else:
                zh = max(1e-4, (z1 - z0) * 0.5)
                add_key(
                    eye,
                    f"LowerLidRaise.{side}",
                    lambda _i, co, z0=z0, zh=zh: Vector((
                        co.x,
                        co.y,
                        co.z + 0.045 * (1.0 - smoothstep(z0, z0 + zh, co.z)),
                    )),
                )
            add_key(
                eye,
                f"PupilDilate.{side}",
                lambda i, co, cx=cx, cy=cy, cz=cz, inner=inner_eye_verts: (
                    Vector((
                        cx + (co.x - cx) * 1.10,
                        co.y - 0.004,
                        cz + (co.z - cz) * 1.10,
                    ))
                    if (i in inner and co.y < cy - 0.02)
                    else co
                ),
            )
        for lash_name in (f"Lash 1.{side}", f"Lash 2.{side}"):
            lash = bpy.data.objects.get(lash_name)
            if lash and lash.type == "MESH":
                add_key(lash, f"EyeWide.{side}", lambda _i, co: Vector((co.x, co.y, co.z + 0.034)))

    # 3. Blush.L / Blush.R: CheekRaise, BlushPop
    for side, sign in (("L", 1.0), ("R", -1.0)):
        blush = bpy.data.objects.get(f"Blush.{side}")
        if blush and blush.type == "MESH":
            (x0, x1), (y0, y1), (z0, z1) = bounds(blush)
            cx, cy, cz = (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5
            add_key(blush, f"CheekRaise.{side}", lambda _i, co, s=sign: Vector((co.x + 0.010 * s, co.y - 0.003, co.z + 0.036)))
            add_key(blush, f"BlushPop.{side}", lambda _i, co, cx=cx, cy=cy, cz=cz: Vector((
                cx + (co.x - cx) * 1.22,
                cy + (co.y - cy) * 1.02 - 0.004,
                cz + (co.z - cz) * 1.22,
            )))

    # 4. SM_Kepala: CheekPuff.L / CheekPuff.R — pure lateral silhouette puff (dY=0 so it NEVER clips Blush/Eyes!)
    head = bpy.data.objects.get("SM_Kepala")
    if head and head.type == "MESH":
        for side, sign in (("L", 1.0), ("R", -1.0)):
            def cheek_puff(_i, co, s=sign):
                dx = (co.x - 0.44 * s) / 0.22
                dy = (co.y + 0.24) / 0.36
                dz = (co.z + 0.16) / 0.20
                r2 = dx * dx + dy * dy + dz * dz
                if r2 >= 1.0:
                    return co
                w = (1.0 - r2) ** 2
                return Vector((co.x + 0.068 * s * w, co.y, co.z + 0.008 * w))
            add_key(head, f"CheekPuff.{side}", cheek_puff)

    # 5. SM_Hidung + Kilau hidung: NoseTwitch
    for nname in ("SM_Hidung", "Kilau hidung"):
        nose = bpy.data.objects.get(nname)
        if nose and nose.type == "MESH":
            add_key(nose, "NoseTwitch", lambda _i, co: Vector((co.x, co.y - 0.008, co.z + 0.022)))

    # 6. SM_Rongga mulut: Mouth Pucker, Mouth Stretch, Mouth Cry, Tongue Out
    mouth = bpy.data.objects.get("SM_Rongga mulut")
    if mouth and mouth.type == "MESH":
        (x0, x1), (y0, y1), (z0, z1) = bounds(mouth)
        cx, cy, cz = (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5
        xh = max(1e-4, (x1 - x0) * 0.5)
        zh = max(1e-4, (z1 - z0) * 0.5)
        add_key(mouth, "Mouth Pucker", lambda _i, co, cx=cx, cz=cz: Vector((cx + (co.x - cx) * 0.68, co.y - 0.018, cz + (co.z - cz) * 0.92)))
        add_key(mouth, "Mouth Stretch", lambda _i, co, cx=cx, cz=cz: Vector((cx + (co.x - cx) * 1.24, co.y, cz + (co.z - cz) * 1.08)))
        add_key(mouth, "Mouth Cry", lambda _i, co, cx=cx, xh=xh: Vector((
            co.x,
            co.y,
            co.z - 0.036 * min(1.0, abs(co.x - cx) / xh) + 0.014 * (1.0 - min(1.0, abs(co.x - cx) / xh)),
        )))
        add_key(mouth, "Tongue Out", lambda _i, co, cx=cx, cz=cz, xh=xh, zh=zh: (
            (lambda w: Vector((co.x, co.y - 0.045 * w, co.z - 0.022 * w)))(
                (1.0 - smoothstep(0.0, xh * 0.65, abs(co.x - cx))) * (1.0 - smoothstep(cz - zh * 0.9, cz + zh * 0.15, co.z))
            )
        ))


def vertex_mask_from_key(obj, key_name, eps=1e-4):
    sks = obj.data.shape_keys
    if not sks or key_name not in sks.key_blocks:
        return set()
    basis = sks.key_blocks["Basis"].data
    target = sks.key_blocks[key_name].data
    return {i for i in range(len(basis)) if (target[i].co - basis[i].co).length > eps}


def upgrade_naoki():
    # 1. Naoki_Face3D: derive new mouth & eye morphs from artist-calibrated expanded keys
    # Note: on Naoki_Face3D, SmileSmall/MouthFrown (30 verts) and MouthOpen/MouthO (72 verts)
    # are collapsed to a tiny dot in Basis and pop out in their keys (disjoint from MouthActive).
    face = bpy.data.objects.get("Naoki_Face3D")
    if face and face.type == "MESH":
        sk = face.data.shape_keys.key_blocks
        basis = sk["Basis"].data

        # 1a. Closed lip-line keys (30 verts matching SmileSmall)
        smile_verts = vertex_mask_from_key(face, "SmileSmall")
        if smile_verts:
            smile_data = sk["SmileSmall"].data
            sxs = [smile_data[i].co.x for i in smile_verts]
            szs = [smile_data[i].co.z for i in smile_verts]
            scx = (min(sxs) + max(sxs)) * 0.5
            scz = sum(szs) / len(szs)
            sxh = max(1e-4, (max(sxs) - min(sxs)) * 0.5)

            # Native bilabial M/B/P lip-seal morph: crisp pressed horizontal closed lip
            add_key(
                face,
                "MouthMBP",
                lambda i, co, sd=smile_data, sv=smile_verts, scx=scx, scz=scz: (
                    Vector((
                        scx + (sd[i].co.x - scx) * 0.84,
                        sd[i].co.y,
                        scz + (sd[i].co.z - scz) * 0.16 - 0.002,
                    ))
                    if i in sv
                    else co
                ),
            )
            add_key(
                face,
                "Smirk_L",
                lambda i, co, sd=smile_data, sv=smile_verts, scx=scx, scz=scz, sxh=sxh: (
                    Vector((
                        sd[i].co.x + 0.005 * max(0.0, (sd[i].co.x - scx) / sxh),
                        sd[i].co.y,
                        scz + (sd[i].co.z - scz) * 0.45 + 0.015 * max(0.0, (sd[i].co.x - scx) / sxh) - 0.004 * max(0.0, (scx - sd[i].co.x) / sxh),
                    ))
                    if i in sv
                    else co
                ),
            )
            add_key(
                face,
                "Smirk_R",
                lambda i, co, sd=smile_data, sv=smile_verts, scx=scx, scz=scz, sxh=sxh: (
                    Vector((
                        sd[i].co.x - 0.005 * max(0.0, (scx - sd[i].co.x) / sxh),
                        sd[i].co.y,
                        scz + (sd[i].co.z - scz) * 0.45 + 0.015 * max(0.0, (scx - sd[i].co.x) / sxh) - 0.004 * max(0.0, (sd[i].co.x - scx) / sxh),
                    ))
                    if i in sv
                    else co
                ),
            )

        # 1b. Open-mouth keys (72 verts matching MouthO / MouthOpen)
        open_verts = vertex_mask_from_key(face, "MouthOpen")
        o_verts = vertex_mask_from_key(face, "MouthO")
        if o_verts:
            odata = sk["MouthO"].data
            oxs = [odata[i].co.x for i in o_verts]
            ozs = [odata[i].co.z for i in o_verts]
            ocx = (min(oxs) + max(oxs)) * 0.5
            ocz = (min(ozs) + max(ozs)) * 0.5
            add_key(
                face,
                "MouthPucker",
                lambda i, co, od=odata, ov=o_verts, ocx=ocx, ocz=ocz: (
                    Vector((
                        ocx + (od[i].co.x - ocx) * 0.64,
                        od[i].co.y - 0.003,
                        ocz + (od[i].co.z - ocz) * 0.72,
                    ))
                    if i in ov
                    else co
                ),
            )
        if open_verts:
            opdata = sk["MouthOpen"].data
            opxs = [opdata[i].co.x for i in open_verts]
            opzs = [opdata[i].co.z for i in open_verts]
            opcx = (min(opxs) + max(opxs)) * 0.5
            opcz = (min(opzs) + max(opzs)) * 0.5
            add_key(
                face,
                "MouthStretch",
                lambda i, co, opd=opdata, opv=open_verts, opcx=opcx, opcz=opcz: (
                    Vector((
                        opcx + (opd[i].co.x - opcx) * 1.24,
                        opd[i].co.y,
                        opcz + (opd[i].co.z - opcz) * 1.04,
                    ))
                    if i in opv
                    else co
                ),
            )

        # 1c. Eyes: derive EyeWide from LidHappy (upper lid arch ONLY, zero lower sclera bleed),
        # LowerLidRaise from 0.42 * (BlinkBot_L + BlinkBot_R), and PupilDilate from -0.85 * PupilShrink.
        lid_happy_verts = vertex_mask_from_key(face, "LidHappy")
        if lid_happy_verts:
            lh_data = sk["LidHappy"].data
            add_key(
                face,
                "EyeWide",
                lambda i, co, lh=lh_data, bs=basis, lv=lid_happy_verts: (
                    bs[i].co + (lh[i].co - bs[i].co) * 1.18 if i in lv else co
                ),
            )

        bot_l_verts = vertex_mask_from_key(face, "BlinkBot_L")
        bot_r_verts = vertex_mask_from_key(face, "BlinkBot_R")
        if bot_l_verts or bot_r_verts:
            bl_data = sk["BlinkBot_L"].data
            br_data = sk["BlinkBot_R"].data
            add_key(
                face,
                "LowerLidRaise",
                lambda i, co, bl=bl_data, br=br_data, bs=basis, lv=bot_l_verts, rv=bot_r_verts: (
                    bs[i].co + (bl[i].co - bs[i].co) * 0.42
                    if i in lv
                    else (bs[i].co + (br[i].co - bs[i].co) * 0.42 if i in rv else co)
                ),
            )

        pupil_verts = vertex_mask_from_key(face, "PupilShrink")
        if pupil_verts:
            ps_data = sk["PupilShrink"].data
            add_key(
                face,
                "PupilDilate",
                lambda i, co, ps=ps_data, bs=basis, pv=pupil_verts: (
                    bs[i].co + (bs[i].co - ps[i].co) * 0.85 if i in pv else co
                ),
            )

    # 2. Naoki_Senyum: BrowInnerUp_L/R, BrowOuterUp_L/R, CheekRaise_L/R, CheekPuff
    senyum = bpy.data.objects.get("Naoki_Senyum")
    if senyum and senyum.type == "MESH":
        basis = senyum.data.shape_keys.key_blocks["Basis"].data
        for side, sign in (("L", 1.0), ("R", -1.0)):
            b_verts = vertex_mask_from_key(senyum, f"BrowLift_{side}") | vertex_mask_from_key(senyum, f"BrowAngry_{side}")
            if b_verts:
                bxs = [basis[i].co.x for i in b_verts]
                bx0, bx1 = min(bxs), max(bxs)
                bspan = max(1e-4, bx1 - bx0)

                def b_inner(co, s=sign, lo=bx0, hi=bx1, sp=bspan):
                    u = (co.x - lo) / sp if s > 0 else (hi - co.x) / sp
                    return 1.0 - smoothstep(0.15, 0.85, u)

                def b_outer(co, s=sign, lo=bx0, hi=bx1, sp=bspan):
                    u = (co.x - lo) / sp if s > 0 else (hi - co.x) / sp
                    return smoothstep(0.15, 0.85, u)

                add_key(senyum, f"BrowInnerUp_{side}", lambda i, co, bv=b_verts, fn=b_inner: Vector((co.x, co.y, co.z + 0.022 * fn(co))) if i in bv else co)
                add_key(senyum, f"BrowOuterUp_{side}", lambda i, co, bv=b_verts, fn=b_outer: Vector((co.x, co.y, co.z + 0.022 * fn(co))) if i in bv else co)

            # Soft toddler cheek raise — strictly below lower eye socket (Z <= 1.155)
            def cheek_raise(_i, co, s=sign):
                if co.z > 1.155:
                    return co
                dx = (co.x - 0.23 * s) / 0.11
                dy = (co.y + 0.27) / 0.14
                dz = (co.z - 1.09) / 0.065
                r2 = dx * dx + dy * dy + dz * dz
                if r2 >= 1.0:
                    return co
                w = (1.0 - r2) ** 2
                return Vector((co.x + 0.012 * s * w, co.y - 0.006 * w, co.z + 0.014 * w))
            add_key(senyum, f"CheekRaise_{side}", cheek_raise)

        # Chubby toddler cheek puff — strictly below lower eye socket (Z <= 1.145) & lateral to mouth
        def cheek_puff(_i, co):
            if co.z > 1.145 or abs(co.x) < 0.10:
                return co
            s = 1.0 if co.x >= 0 else -1.0
            dx = (co.x - 0.25 * s) / 0.13
            dy = (co.y + 0.24) / 0.16
            dz = (co.z - 1.075) / 0.070
            r2 = dx * dx + dy * dy + dz * dz
            if r2 >= 1.0:
                return co
            w = (1.0 - r2) ** 2
            return Vector((co.x + 0.036 * s * w, co.y - 0.012 * w, co.z + 0.004 * w))
        add_key(senyum, "CheekPuff", cheek_puff)


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--id", required=True)
    cli.add_argument("--source", type=Path, required=True)
    cli.add_argument("--output", type=Path, required=True)
    cli.add_argument("--native-gaze", action="store_true", help="Use the original painted eyes on Naoki r002")
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])

    cid = args.id.strip().lower()
    cap = cid.capitalize()
    src = args.source.resolve()
    out_dir = args.output.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    out_blend = out_dir / f"{cap}.blend"
    out_glb = out_dir / ("naoki-senyum-ke-jahil-3d.glb" if cid == "naoki" else f"{cid}_showcase.glb")

    if (out_dir / "READY.json").exists():
        cli.error(f"Refusing to overwrite sealed package {out_dir}")

    bpy.ops.wm.open_mainfile(filepath=str(src), load_ui=False, use_scripts=False)

    if args.native_gaze:
        if cid != "naoki" or out_blend.exists() or out_glb.exists():
            cli.error("Choose an empty Naoki revision directory")
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        from naoki_native_face import build
        build(bpy.data.objects["Naoki_Senyum"], add_key)
    elif cid == "naoki":
        upgrade_naoki()
    else:
        upgrade_halo(cid)

    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend), compress=True)

    if cid == "naoki":
        bpy.ops.export_scene.gltf(
            filepath=str(out_glb),
            export_format="GLB",
            use_selection=False,
            export_apply=False,
            export_animations=True,
            export_animation_mode="NLA_TRACKS",
            export_nla_strips=True,
            export_skins=True,
            export_morph=True,
            export_morph_animation=True,
            export_optimize_animation_size=True,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14,
            export_draco_normal_quantization=10,
            export_draco_texcoord_quantization=12,
            export_image_format="WEBP",
            export_image_quality=88,
            export_yup=True,
        )
    else:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in bpy.data.objects:
            if obj.type in ("MESH", "ARMATURE", "EMPTY"):
                obj.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=str(out_glb),
            export_format="GLB",
            use_selection=True,
            export_apply=False,
            export_texcoords=True,
            export_normals=True,
            export_materials="EXPORT",
            export_image_format="AUTO",
            export_skins=True,
            export_morph=True,
            export_morph_normal=False,
            export_animations=False,
            export_draco_mesh_compression_enable=True,
            export_yup=True,
        )

    morphs = sorted({
        k.name for o in bpy.data.objects
        if o.type == "MESH" and o.data.shape_keys
        for k in list(o.data.shape_keys.key_blocks)[1:]
    })
    print(f"Upgraded {cid} -> {out_blend.name} ({out_blend.stat().st_size} B), {out_glb.name} ({out_glb.stat().st_size} B), unique morphs={len(morphs)}")


if __name__ == "__main__":
    main()
