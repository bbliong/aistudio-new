"""Perbaiki parenting objek tangan rig jari v2 di master yang sudah terlanjur.

Akar masalah tangan copot di showcase: objek SM_Tangan*/SM_GarisTelapak*
dibuat tanpa parent dengan skala objek = skala root (0,7 kucing / 0,68
Naoki). Ekspor showcase menormalkan skala root ke 1, tetapi objek tanpa
parent mempertahankan skalanya, jadi posisi mesh tangan di GLB terkalikan
0,7 sedangkan tulang dan mesh lengan berada di ruang armature penuh.
Hasilnya tangan tampil kecil, melayang, dan terpisah dari pergelangan.

Script ini mem-parent-kan objek tangan ke hierarki yang sama dengan mesh
lengan (kucing: parent SM_Lengan; Naoki: armature) dengan keep_transform,
memverifikasi matrix_world tidak berubah, lalu menyimpan master.

Usage (per master):
  blender -b blender/characters/popo/Popo.blend --factory-startup \
      --disable-autoexec --python-exit-code 1 \
      -P blender/tools/halo_cats/fix_hand_parenting.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))

from finger_rig_trial import parent_keep_world  # noqa: E402

HAND_PREFIXES = ("SM_Tangan", "SM_GarisTelapak")


def main() -> None:
    filepath = Path(bpy.data.filepath)
    assert filepath.exists(), filepath
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    lengan = bpy.data.objects.get("SM_Lengan.L")
    parent = lengan.parent if lengan is not None and lengan.parent else arm
    fixed = []
    for obj in list(bpy.data.objects):
        if obj.type != "MESH" or not obj.name.startswith(HAND_PREFIXES):
            continue
        if obj.parent is parent:
            continue
        before = obj.matrix_world.copy()
        parent_keep_world(obj, parent)
        bpy.context.view_layer.update()
        after = obj.matrix_world
        drift = max(abs(before[r][c] - after[r][c]) for r in range(4) for c in range(4))
        assert drift < 1e-5, f"{obj.name}: matrix_world berubah {drift}"
        fixed.append(obj.name)
    bpy.ops.wm.save_as_mainfile(filepath=str(filepath), compress=True)
    print(f"[fix-tangan] {filepath.name}: parent -> {parent.name}: {fixed}")


if __name__ == "__main__":
    main()
