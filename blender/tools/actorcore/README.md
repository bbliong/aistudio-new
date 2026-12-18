# Uji motion ActorCore untuk Naoki

Persiapan memakai motion gratis ActorCore (Reallusion) di rig Naoki kita.
Master `blender/characters/naoki/Naoki.blend` dan showcase live tidak diubah;
semua hasil uji berupa file terpisah.

## 1. FBX upload

`blender/exports/actorcore-uji/Naoki_ActorCore.fbx` (tidak di-commit, besar):

- Mesh Meshy utuh (hoodie/popok/rambut) di-decimate 443 rb -> ~53 rb vertex
  + tangan rig jari `SM_Tangan.L/R`.
- Rig deform FK 39 tulang bernama jelas: Root, Hips, Spine, Chest, Neck,
  Head, Gaze, Brow.L/R, Shoulder/UpperArm/Forearm/Hand + 4 jari x2 ruas
  per tangan, Thigh/Shin/Foot per kaki. Tulang IK/pole dibuang.
- Pose rest A-pose, tinggi ~0,95 m, kaki di z=0, sumbu FBX standar
  (forward -Z, up Y).

Regenerasi:

```bash
blender -b blender/characters/naoki/Naoki.blend \
  -P blender/tools/actorcore/export_naoki_fbx.py -- \
  blender/exports/actorcore-uji/Naoki_ActorCore.fbx
```

Upload file itu ke ActorCore/AccuRIG, tempel motion gratis
(Idle/Walk/Stand Talk/Dance), lalu unduh FBX animasinya dengan
preset **Blender**.

## 2. Retarget ke rig Naoki

```bash
cp blender/characters/naoki/Naoki.blend /tmp/Naoki_salinan.blend
blender -b /tmp/Naoki_salinan.blend \
  -P blender/tools/actorcore/retarget_actorcore.py -- \
  --fbx <motion_actorcore.fbx> --action AC_Idle --out /tmp/Naoki_AC.blend
```

- Kenali nama tulang ActorCore/CC (`CC_Base_Hip`, `CC_Base_L_Upperarm`, ...),
  Mixamo, dan nama rig kita sendiri.
- Rotasi delta dari rest sumber diterapkan ke rest Naoki per frame,
  di-keyframe jadi Action baru mulai frame 1.
- Koreksi proporsi bayi: translasi Hips diskalakan rasio tinggi pinggul
  Naoki/sumber supaya langkah dewasa tidak membuat Naoki melayang.
- Constraint IK dimatikan di file hasil; master tidak disentuh. Action hasil
  baru digabung ke master sesudah dinilai user.

## Yang masih kurang

- Akun Reallusion untuk mengunduh motion gratis ActorCore (belum ada di
  server); motion berbayar kena poin.
- Uji dummy memakai Action kita sendiri sudah lolos (lihat log uji), tetapi
  motion ActorCore asli belum pernah dicoba: nama tulang/preset FBX mereka
  bisa beda dari alias yang disiapkan, dan hasil retarget mocap dewasa ke
  proporsi bayi biasanya perlu cleanup kaki meluncur/tangan menembus hoodie.
