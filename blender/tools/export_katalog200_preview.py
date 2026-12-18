"""Ekspor Katalog 200 ke GLB animasi-only + manifest untuk preview terpisah.

Halaman preview: rig-gambar/katalog200.html (studio.bbliong.io/katalog200).
Showcase utama tidak disentuh: halo_clips_all.glb/manifest lama tidak diubah.

Keluaran (shared/animations/):
- katalog200_popo_<a|c|d>.glb   50 klip per kategori dari ARM_Popo (step 2),
                              dimuat lazy per kategori oleh halaman preview
- katalog200_naoki_<b|d>.glb    50 klip per kategori dari ARM_Naoki (tulang
                              jari dibuang: GLB Naoki live tangan donor)
- katalog200_manifest.json   daftar klip per karakter/kategori + deskripsi
- katalog200_<popo|naoki>_face.json  morph mulut + kanal semantik wajah
                              (mata/alis/tatapan/mood) per klip dari properti
                              Head K200_*; tidak ikut GLB armature-only
- katalog200_<popo|naoki>_hands.json curl per jari turunan rotasi Finger*1

Jalankan:
  blender -b --python blender/tools/export_katalog200_preview.py
"""
import json
import re
import time
from pathlib import Path

import bpy

REPO = Path(__file__).resolve().parents[2]
ANIM = REPO / "shared" / "animations"
MOUTH = ["Jaw Mid", "Jaw Open", "Mouth A", "Mouth I", "Mouth U", "Mouth E",
         "Mouth O", "Mouth MBP", "Mouth FV", "Mouth SZ", "Mouth L", "Mouth TD",
         "Smile", "Grin", "Laugh", "Frown", "Quiver", "Snarl", "Smirk.L", "Smirk.R"]
HAND_KEYS = ("Kepal", "Buka", "Tunjuk", "Genggam")
CAT_LABEL = {"A": "A · Kucing", "B": "B · Bayi", "C": "C · Kartun Anak", "D": "D · Ekspresi"}


def fcurves(act):
    return [fc for layer in act.layers for strip in layer.strips
            for bag in strip.channelbags for fc in bag.fcurves]


def sample(fc, length):
    vals = [round(min(1.0, max(0.0, fc.evaluate(i))), 3)
            for i in range(1, length + 1, 2)]
    return vals[:1] if vals and min(vals) == max(vals) else vals


def collect():
    acts = [a for a in bpy.data.actions if a.name.startswith("K200_")]
    acts.sort(key=lambda a: a.name)
    out = {}
    for a in acts:
        length = int(round(a.frame_range[1]))
        out[a.name] = (a, length)
    return out


def entry(char, name, act, length):
    m = re.match(r"K200_([ABCD])(\d\d)_", name)
    cat, num = m.group(1), int(m.group(2))
    prop = act.get("katalog200_properti", "-")
    return {
        "character": char,
        "action": name,
        "code": f"{cat}{num:02d}",
        "category": cat,
        "categoryLabel": CAT_LABEL[cat],
        "index": num,
        "title": act.get("katalog200_nama", name),
        "description": act.get("katalog200_deskripsi", ""),
        "requiresProp": None if prop in ("-", "", None) else prop,
        "propKind": act.get("katalog200_prop_kind"),
        "propAnchor": act.get("katalog200_prop_anchor"),
        "propColor": [float(x) for x in act.get("katalog200_prop_warna", "0.9,0.65,0.3").split(",")],
        "feasibility": act.get("katalog200_kelayakan", ""),
        "pack": f"k200-{cat.lower()}",
        "length": length,
        "durationSec": round(length / 24.0, 3),
        "soloClean": prop in ("-", "", None),
    }


SEM = ["BlinkL","BlinkR","SquintL","SquintR","LidL","LidR","SmileEyes",
       "BrowHappy","BrowSad","BrowMad","GazeX","GazeY","Tears","Flush",
       "MoodLaugh","MoodCry","MoodAngry","MoodFear","MoodShy"]

def char_sidecars(actions, char):
    face, hands = {}, {}
    for name, (act, length) in actions.items():
        by_path = {}
        for fc in fcurves(act):
            by_path.setdefault(fc.data_path, fc)
        morphs = {}
        for key in MOUTH:
            cands = [by_path.get(f'pose.bones["Head"]["K200_Mouth_{key}"]'),
                     by_path.get(f'key_blocks["{key}"].value'),
                     by_path.get(f'pose.bones["Head"]["{key}"]')]
            vals = None
            for fc in cands:
                if fc is None:
                    continue
                v = sample(fc, length)
                if any(v):
                    if vals is None:
                        vals = v
                    else:
                        n = max(len(vals), len(v))
                        vals = [max(vals[min(i, len(vals) - 1)], v[min(i, len(v) - 1)])
                                for i in range(n)]
            if vals:
                morphs[key] = vals
        sem = {}
        for key in SEM:
            fc = by_path.get(f'pose.bones["Head"]["K200_{key}"]')
            if fc is None:
                continue
            # gaze boleh negatif: sample() meng-clamp 0..1, jadi khusus
            if key in ("GazeX", "GazeY"):
                vals = [round(max(-1.0, min(1.0, fc.evaluate(i))), 3)
                        for i in range(1, length + 1, 2)]
                vals = vals[:1] if vals and min(vals) == max(vals) else vals
            else:
                vals = sample(fc, length)
            if any(vals):
                sem[key] = vals
        if morphs or sem:
            face[name] = {"mouth": morphs, "sem": sem}
        fingers = {}
        for fname in ("Thumb", "Index", "Middle", "Pinky"):
            per_side = []
            for side in ("L", "R"):
                fc = next((f for f in fcurves(act)
                           if f.data_path == f'pose.bones["Finger{fname}1.{side}"].rotation_euler'
                           and f.array_index == 0), None)
                if fc is None:
                    continue
                per_side.append([round(min(1.0, max(0.0, (-fc.evaluate(i) * 57.29578 - 4) / 48)), 3)
                                 for i in range(1, length + 1, 2)])
            if not per_side:
                continue
            n = max(len(v) for v in per_side)
            avg = [round(sum(v[min(i, len(v) - 1)] for v in per_side) / len(per_side), 3)
                   for i in range(n)]
            if any(avg):
                fingers[fname] = avg[:1] if min(avg) == max(avg) else avg
        hands[name] = fingers
    (ANIM / f"katalog200_{char}_face.json").write_text(
        json.dumps({"fps": 12, "clips": face}, separators=(",", ":")) + "\n", encoding="utf-8")
    (ANIM / f"katalog200_{char}_hands.json").write_text(
        json.dumps({"fps": 12, "clips": hands}, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"[k200] sidecar {char} wajah {len(face)} klip, tangan {len(hands)} klip", flush=True)


def strip_finger_bones(arm_name):
    # Exporter force-sampling membake semua tulang; GLB Naoki live tidak punya
    # tulang jari, jadi tulangnya dibuang dari armature (di memori saja).
    arm = bpy.data.objects[arm_name]
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    removed = 0
    for eb in list(arm.data.edit_bones):
        if eb.name.startswith("Finger"):
            arm.data.edit_bones.remove(eb)
            removed += 1
    bpy.ops.object.mode_set(mode="OBJECT")
    print(f"[k200] tulang jari Naoki dibuang: {removed}", flush=True)


def export_armature(arm_name, actions, out_glb):
    arm = bpy.data.objects[arm_name]
    for obj in list(bpy.data.objects):
        if obj is not arm:
            bpy.data.objects.remove(obj, do_unlink=True)
    arm.parent = None
    arm.scale = (1.0, 1.0, 1.0)
    arm.location = (0.0, 0.0, 0.0)
    arm.rotation_euler = (0.0, 0.0, 0.0)
    ad = arm.animation_data
    ad.action = None
    ad.use_nla = True
    for tr in list(ad.nla_tracks):
        ad.nla_tracks.remove(tr)
    for act in list(bpy.data.actions):
        if act.name not in actions:
            bpy.data.actions.remove(act)
    for name, (act, length) in actions.items():
        act.use_frame_range = True
        act.frame_start = 1.0
        act.frame_end = float(length)
        tr = ad.nla_tracks.new()
        tr.name = name
        strip = tr.strips.new(name, 1, act)
        strip.action_frame_start = 1.0
        strip.action_frame_end = float(length)
        if hasattr(act, "slots") and act.slots:
            strip.action_slot = act.slots[0]
    bpy.context.view_layer.objects.active = arm
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.data.objects:
        o.select_set(False)
    arm.select_set(True)
    t0 = time.time()
    bpy.ops.export_scene.gltf(
        filepath=str(out_glb), export_format="GLB", use_selection=True,
        export_animations=True, export_animation_mode="NLA_TRACKS",
        export_force_sampling=True, export_frame_step=2,
        export_optimize_animation_size=True, export_yup=True)
    print(f"[k200] {len(actions)} klip -> {out_glb.name} "
          f"({out_glb.stat().st_size / 1024 / 1024:.2f} MB) {time.time() - t0:.1f}s", flush=True)


def export_categories(blend, arm_name, char, cats, manifest, strip_fingers=False):
    """Ekspor satu GLB per kategori (lazy-load); blend dibuka ulang tiap
    kategori karena export_armature membuang Action lain dari memori."""
    glb_by_cat = {}
    for cat in cats:
        bpy.ops.wm.open_mainfile(filepath=str(blend))
        actions = {n: v for n, v in collect().items()
                   if v[0].get("katalog200_kategori") == cat}
        assert len(actions) == 50, f"{char} {cat} {len(actions)} != 50"
        if strip_fingers:
            strip_finger_bones(arm_name)
        out = ANIM / f"katalog200_{char}_{cat.lower()}.glb"
        export_armature(arm_name, actions, out)
        glb_by_cat[cat] = f"/shared/animations/{out.name}"
    manifest["characters"][char]["glbByCategory"] = glb_by_cat


def main():
    ANIM.mkdir(parents=True, exist_ok=True)
    manifest = {"fps": 24, "bakedStep": 2, "characters": {}}

    bpy.ops.wm.open_mainfile(filepath=str(REPO / "blender/characters/popo/Popo.blend"))
    popo = collect()
    assert len(popo) == 150, f"Popo K200 {len(popo)} != 150"
    char_sidecars(popo, "popo")
    manifest["characters"]["popo"] = {
        "metaUrl": "/shared/characters/popo/popo_showcase_meta.json",
        "categories": ["A", "C", "D"],
        "clips": [entry("popo", n, a, l) for n, (a, l) in popo.items()],
    }

    bpy.ops.wm.open_mainfile(filepath=str(REPO / "blender/characters/naoki/Naoki.blend"))
    naoki = collect()
    assert len(naoki) == 100, f"Naoki K200 {len(naoki)} != 100"
    char_sidecars(naoki, "naoki")
    manifest["characters"]["naoki"] = {
        "metaUrl": "/shared/characters/naoki/naoki_2d_flat_meta.json",
        "categories": ["B", "D"],
        "clips": [entry("naoki", n, a, l) for n, (a, l) in naoki.items()],
    }

    export_categories(REPO / "blender/characters/popo/Popo.blend",
                      "ARM_Popo", "popo", ["A", "C", "D"], manifest)
    export_categories(REPO / "blender/characters/naoki/Naoki.blend",
                      "ARM_Naoki", "naoki", ["B", "D"], manifest, strip_fingers=True)

    manifest["totalClips"] = sum(len(c["clips"]) for c in manifest["characters"].values())
    (ANIM / "katalog200_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[k200] manifest {manifest['totalClips']} klip", flush=True)


if __name__ == "__main__":
    main()
