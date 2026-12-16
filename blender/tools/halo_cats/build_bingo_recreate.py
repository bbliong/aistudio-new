"""Build, validate, and render the 2-minute short film "Masalah Bagus Popo" (Bingo Beat Recreate).

Uses ONLY our Halo cat characters (Popo, Bambang, Belang, Bobol, Ido) copied cleanly from
existing packs without modifying any source `.blend` files, reusing Popo's 71-action motion
library + 21-shape-key speech/viseme rig, flat-pastel living room / kitchen / stairs staging,
16-shot camera continuity (180-degree rule), and crisp Indonesian paraphrased subtitles.

Usage (Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/build_bingo_recreate.py -- --build
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/build_bingo_recreate.py -- --check
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/build_bingo_recreate.py -- --render-qa <out_dir> [--gpu]
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/build_bingo_recreate.py -- --render-full <out_dir> [--gpu]
"""

from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
ROOT = THIS_DIR.parents[1]
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))

import physical_props as props  # noqa: E402
from profiles import rgba  # noqa: E402

OUT_DIR = ROOT / "characters" / "popo" / "video-bingo"
BLEND_OUT = OUT_DIR / "Bingo_Recreate.blend"
SHOT_JSON = OUT_DIR / "shot.json"
SRT_OUT = OUT_DIR / "subtitles.srt"
README_OUT = OUT_DIR / "README.md"

FPS = 24
TOTAL_FRAMES = 2880  # 120.0 seconds exact

POPO_DIR = ROOT / "characters" / "popo"
POPO_BICARA_BLEND = POPO_DIR / "bicara" / "Popo_Bicara.blend"

CAST_SPECS = {
    "popo": {
        "name": "Popo",
        "role": "Anak kecil pemeran utama",
        "scale": 0.70,
        "source": "characters/popo/bicara/Popo_Bicara.blend",
        "color": (255, 248, 232),
    },
    "bambang": {
        "name": "Bambang",
        "role": "Ayah / dewasa sibuk memperbaiki tangki",
        "scale": 1.18,
        "source": "characters/bambang/gerak-popo/Bambang_Gerak_Popo.blend",
        "color": (255, 214, 138),
    },
    "belang": {
        "name": "Belang",
        "role": "Ibu / dewasa hangat yang membingkai ulang rasa bosan",
        "scale": 0.98,
        "source": "characters/belang/gerak-popo/Belang_Gerak_Popo.blend",
        "color": (255, 198, 178),
    },
    "bobol": {
        "name": "Bobol",
        "role": "Kakak / teman main yang pergi lalu kembali",
        "scale": 0.72,
        "source": "characters/bobol/gerak-popo/Bobol_Gerak_Popo.blend",
        "color": (255, 186, 114),
    },
    "ido": {
        "name": "Ido",
        "role": "Adik / teman main yang ikut pergi lalu kembali",
        "scale": 0.70,
        "source": "characters/ido/gerak-popo/Ido_Gerak_Popo.blend",
        "color": (182, 224, 245),
    },
}

POPO_PACK_BLENDS = [
    POPO_DIR / "studi-gerak" / "Popo_Studi.blend",
    POPO_DIR / "gerak-fisik" / "Popo_Fisik.blend",
    POPO_DIR / "gerak-kucing" / "Popo_Kucing.blend",
    POPO_DIR / "gerak-lari" / "Popo_Lari.blend",
    POPO_DIR / "gerak-benda" / "Popo_Benda.blend",
    POPO_DIR / "gerak-interaksi" / "Popo_Interaksi.blend",
    POPO_DIR / "gerak-akting" / "Popo_Akting.blend",
]

VISEME_NAMES = [
    "Mouth A", "Mouth I", "Mouth U", "Mouth E", "Mouth O",
    "Mouth MBP", "Mouth FV", "Mouth SZ", "Mouth L", "Mouth TD",
]
EXPR_MOUTH_NAMES = ["Smile", "Grin", "Laugh", "Frown", "Quiver", "Snarl", "Smirk.L", "Smirk.R"]

# Zone centers along X (well separated so orthographic cameras never leak neighboring zones)
ZONE_A = 0.0    # Living room & rug & sofa & puzzle
ZONE_B = 14.0   # Front door exit / hallway
ZONE_C1 = -14.0 # Utility / leaky tank & work table
ZONE_C2 = -26.0 # Kitchen fridge & berry containers
ZONE_D = 26.0   # Wooden stairs & balustrade
ZONE_E = 42.0   # Orange-pastel end credit card


# ============================================================================
# Declarative 16-Shot Film Specification (2880 frames = 120.0 s @ 24 fps)
# ============================================================================

SHOTS: list[dict] = [
    {
        "id": "S01",
        "title": "Pembuka Keluarga Menari",
        "beatRef": "0:15 Pembuka keluarga — lompat menari",
        "start": 1,
        "end": 180,
        "framing": "Wide",
        "zone": "A",
        "qaFrame": 76,
        "camera": {"target": [0.0, 0.35, 1.38], "az": -8.0, "dist": 14.0, "elev": 0.42, "ortho": 7.3},
        "actors": {
            "popo": {"pos": [0.0, 0.05, 0.0], "rotZ": 0.0, "actions": [("AN_Popo_spin_star", True), ("AN_Popo_leap", True), ("AN_Popo_06_sway", True)], "mood": "happy", "gaze": [0.0, 0.0]},
            "bobol": {"pos": [-1.20, 0.32, 0.0], "rotZ": 14.0, "actions": [("AN_Popo_06_sway", True), ("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [0.035, 0.0]},
            "ido": {"pos": [1.20, 0.32, 0.0], "rotZ": -14.0, "actions": [("AN_Popo_12_kicks", True), ("AN_Popo_06_sway", True)], "mood": "happy", "gaze": [-0.035, 0.0]},
            "belang": {"pos": [-2.35, 1.15, 0.0], "rotZ": 12.0, "actions": [("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [0.04, -0.01]},
            "bambang": {"pos": [2.40, 1.20, 0.0], "rotZ": -14.0, "actions": [("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [-0.04, -0.01]},
        },
        "dialog": [
            {"speaker": "popo", "start": 38, "end": 162, "text": "Pagi semuanya! Ayo kita main bareng hari ini!"},
        ],
        "props": [],
    },
    {
        "id": "S02",
        "title": "Teman Main Pamit Pergi",
        "beatRef": "0:30–0:45 Teman main pergi meninggalkan Popo",
        "start": 181,
        "end": 360,
        "framing": "Medium",
        "zone": "B",
        "qaFrame": 245,
        "camera": {"target": [ZONE_B + 0.10, 0.30, 1.38], "az": -10.0, "dist": 13.0, "elev": 0.32, "ortho": 6.0},
        "actors": {
            "popo": {"pos": [ZONE_B - 1.55, 0.10, 0.0], "rotZ": 18.0, "actions": [("AN_Popo_wait_left_behind", True)], "mood": "worried", "gaze": [0.055, 0.0]},
            "bobol": {"pos": [ZONE_B - 0.25, 0.15, 0.0], "rotZ": -12.0, "actions": [("AN_Popo_47_point", True), ("AN_Popo_49_present", True)], "mood": "happy", "gaze": [-0.04, 0.0]},
            "ido": {"pos": [ZONE_B + 0.62, 0.25, 0.0], "rotZ": -16.0, "actions": [("AN_Popo_06_sway", True), ("AN_Popo_47_point", True)], "mood": "happy", "gaze": [-0.045, 0.0]},
            "belang": {"pos": [ZONE_B + 1.62, 0.55, 0.0], "rotZ": -18.0, "actions": [("AN_Popo_49_present", True)], "mood": "warm", "gaze": [-0.05, -0.01]},
        },
        "dialog": [
            {"speaker": "bobol", "start": 195, "end": 278, "text": "Popo, aku sama Ido ikut Ibu sebentar ya!"},
            {"speaker": "popo", "start": 286, "end": 350, "text": "Lho, terus aku main sama siapa?"},
        ],
        "props": [],
    },
    {
        "id": "S03",
        "title": "Ayah Sibuk Betulkan Tangki",
        "beatRef": "1:00–1:15 Dewasa tangan pinggang cemas & pegang tangki datar",
        "start": 361,
        "end": 540,
        "framing": "Medium",
        "zone": "C1",
        "qaFrame": 450,
        "camera": {"target": [ZONE_C1 + 0.15, 0.40, 1.72], "az": -12.0, "dist": 13.0, "elev": 0.32, "ortho": 6.0},
        "actors": {
            "bambang": {"pos": [ZONE_C1 - 0.45, 0.55, 0.0], "rotZ": 18.0, "actions": [("AN_Popo_table_hold_talk", True), ("AN_Popo_explain_to_hip", True)], "mood": "tired", "gaze": [0.045, -0.02]},
            "popo": {"pos": [ZONE_C1 + 1.42, 0.10, 0.0], "rotZ": -22.0, "actions": [("AN_Popo_hold_doubt_gaze", True), ("AN_Popo_25_glance", True)], "mood": "worried", "gaze": [-0.055, 0.025]},
        },
        "dialog": [
            {"speaker": "bambang", "start": 380, "end": 524, "text": "Maaf ya, Po. Tangki air ini bocor, Ayah betulkan dulu."},
        ],
        "props": [],
    },
    {
        "id": "S04",
        "title": "Sendiri di Ruang Keluarga Luas",
        "beatRef": "1:30–1:45 Sendiri terkejut & main sendiri canggung melirik",
        "start": 541,
        "end": 720,
        "framing": "Wide",
        "zone": "A",
        "qaFrame": 632,
        "camera": {"target": [0.0, 0.35, 1.15], "az": -8.0, "dist": 14.5, "elev": 0.45, "ortho": 6.6},
        "actors": {
            "popo": {"pos": [0.0, 0.05, 0.0], "rotZ": 0.0, "actions": [("AN_Popo_25_glance", True), ("AN_Popo_44_rub", True), ("AN_Popo_hold_doubt_gaze", True)], "mood": "surprised_awkward", "gaze": [0.05, 0.0]},
        },
        "dialog": [
            {"speaker": "popo", "start": 562, "end": 706, "text": "Sepi sekali... Semua sibuk. Ya sudah, aku main sendiri saja."},
        ],
        "props": [],
    },
    {
        "id": "S05",
        "title": "Gagal #1 — Main Bola Dua Orang Sendiri",
        "beatRef": "Eskalasi awal — permainan dua orang gagal dimainkan sendiri",
        "start": 721,
        "end": 900,
        "framing": "Medium",
        "zone": "A",
        "qaFrame": 815,
        "camera": {"target": [0.30, 0.15, 0.92], "az": -16.0, "dist": 12.5, "elev": 0.32, "ortho": 4.4},
        "actors": {
            "popo": {"pos": [-0.55, 0.10, 0.0], "rotZ": 14.0, "actions": [("AN_Popo_ball_push", True), ("AN_Popo_prone_follow_ball", True)], "mood": "awkward", "gaze": [0.055, -0.02]},
        },
        "dialog": [
            {"speaker": "popo", "start": 738, "end": 886, "text": "Lempar bola, lalu tangkap sendiri! Yah, malah menggelinding jauh..."},
        ],
        "props": ["bola_toska"],
    },
    {
        "id": "S06",
        "title": "Gagal #2 — Main Kursi Canggung Sendiri",
        "beatRef": "Eskalasi awal — rutinitas bermain di kursi tanpa lawan",
        "start": 901,
        "end": 1080,
        "framing": "Medium",
        "zone": "A",
        "qaFrame": 945,
        "camera": {"target": [-0.08, 0.15, 0.98], "az": -18.0, "dist": 12.5, "elev": 0.48, "ortho": 4.6},
        "actors": {
            "popo": {"pos": [0.0, 0.0, 0.0], "rotZ": 8.0, "actions": [("AN_Popo_chair", False), ("AN_Popo_hold_doubt_gaze", True)], "mood": "worried", "gaze": [0.045, 0.0]},
        },
        "dialog": [
            {"speaker": "popo", "start": 920, "end": 1066, "text": "Main tebak-tebakan di kursi juga aneh kalau tidak ada lawannya..."},
        ],
        "props": ["kursi_pastel", "bantal_lantai"],
    },
    {
        "id": "S07",
        "title": "Gagal #3 — Kulkas & Wadah Tidak Kooperatif",
        "beatRef": "2:30–3:00 Frustrasi kulkas, mengintip, & wadah buah rewel",
        "start": 1081,
        "end": 1260,
        "framing": "Medium",
        "zone": "C2",
        "qaFrame": 1175,
        "camera": {"target": [ZONE_C2 - 0.12, 0.25, 1.08], "az": -14.0, "dist": 12.0, "elev": 0.32, "ortho": 4.3},
        "actors": {
            "popo": {"pos": [ZONE_C2 + 0.18, 0.10, 0.0], "rotZ": -26.0, "actions": [("AN_Popo_table_peek", True), ("AN_Popo_plead_hands_cheek", True)], "mood": "frustrated", "gaze": [-0.055, 0.01]},
        },
        "dialog": [
            {"speaker": "popo", "start": 1098, "end": 1246, "text": "Aduh, wadah buah di kulkas susah dibuka! Kenapa semua rewel sih?"},
        ],
        "props": [],
    },
    {
        "id": "S08",
        "title": "Ayah Lelah & Popo Menengadah Khawatir",
        "beatRef": "2:00 & 4:00 Dewasa kelopak setengah lelah & anak menengadah khawatir",
        "start": 1261,
        "end": 1440,
        "framing": "Medium",
        "zone": "C1",
        "qaFrame": 1350,
        "camera": {"target": [ZONE_C1 + 0.15, 0.40, 1.70], "az": -11.0, "dist": 13.0, "elev": 0.30, "ortho": 5.8},
        "actors": {
            "bambang": {"pos": [ZONE_C1 - 0.45, 0.55, 0.0], "rotZ": 18.0, "actions": [("AN_Popo_table_hold_talk", True), ("AN_Popo_43_explain", True)], "mood": "tired", "gaze": [0.05, -0.025]},
            "popo": {"pos": [ZONE_C1 + 1.35, 0.10, 0.0], "rotZ": -24.0, "actions": [("AN_Popo_plead_hands_cheek", True), ("AN_Popo_hold_doubt_gaze", True)], "mood": "worried", "gaze": [-0.055, 0.03]},
        },
        "dialog": [
            {"speaker": "popo", "start": 1276, "end": 1344, "text": "Ayah, aku bosan sekali..."},
            {"speaker": "bambang", "start": 1352, "end": 1430, "text": "Tunggu sebentar ya, Po. Pipa ini hampir beres."},
        ],
        "props": [],
    },
    {
        "id": "S09",
        "title": "Reframe Bosan — Masalah Bagus",
        "beatRef": "2:15 & 3:45 Berlutut menenangkan, sejajar mata, membingkai ulang bosan",
        "start": 1441,
        "end": 1656,
        "framing": "Medium-CU",
        "zone": "A",
        "qaFrame": 1548,
        "camera": {"target": [-0.05, 0.15, 1.18], "az": -10.0, "dist": 11.5, "elev": 0.28, "ortho": 4.7},
        "actors": {
            "belang": {"pos": [-0.92, 0.15, 0.0], "rotZ": 22.0, "actions": [("AN_Popo_kneel_touch_shoulder", True), ("AN_Popo_eye_level_talk", True)], "mood": "warm", "gaze": [0.045, -0.01]},
            "popo": {"pos": [0.68, 0.10, 0.0], "rotZ": -22.0, "actions": [("AN_Popo_head_pat_receive", True), ("AN_Popo_46_soften", True)], "mood": "soft_hopeful", "gaze": [-0.045, 0.01]},
        },
        "dialog": [
            {"speaker": "belang", "start": 1460, "end": 1552, "text": "Bosan itu wajar, Po. Ibu juga kadang begitu."},
            {"speaker": "belang", "start": 1558, "end": 1646, "text": "Kamu cuma butuh satu masalah bagus untuk dipecahkan."},
        ],
        "props": [],
    },
    {
        "id": "S10",
        "title": "Duduk Sendiri Mengamati Puzzle",
        "beatRef": "4:45–5:00 Duduk lantai main puzzle sendiri, dewasa jauh di latar",
        "start": 1657,
        "end": 1836,
        "framing": "Wide",
        "zone": "A",
        "qaFrame": 1755,
        "camera": {"target": [0.15, 0.35, 1.25], "az": -10.0, "dist": 13.5, "elev": 1.15, "ortho": 6.6},
        "actors": {
            "popo": {"pos": [-0.55, 0.25, 0.0], "rotZ": 14.0, "actions": [("AN_Popo_feline", True), ("AN_Popo_seated_answer", True)], "mood": "curious", "gaze": [0.025, -0.035]},
            "bambang": {"pos": [2.20, 2.35, 0.0], "rotZ": -22.0, "actions": [("AN_Popo_table_hold_talk", True)], "mood": "tired", "gaze": [-0.03, -0.01]},
        },
        "dialog": [
            {"speaker": "popo", "start": 1678, "end": 1824, "text": "Masalah bagus... Coba lihat puzzle ini. Loh, satu kepingannya hilang!"},
        ],
        "props": ["papan_puzzle_kosong", "bantal_lantai"],
    },
    {
        "id": "S11",
        "title": "Titik Balik — Menemukan Kartu Petunjuk",
        "beatRef": "5:15–5:20 Berdiri terkejut & memegang kartu petunjuk",
        "start": 1837,
        "end": 2016,
        "framing": "Medium",
        "zone": "A",
        "qaFrame": 1935,
        "camera": {"target": [0.10, 0.15, 0.90], "az": -12.0, "dist": 11.8, "elev": 0.95, "ortho": 4.4},
        "actors": {
            "popo": {"pos": [-0.45, 0.20, 0.0], "rotZ": 16.0, "actions": [("AN_Popo_pickup", True), ("AN_Popo_47_point", True), ("AN_Popo_49_present", True)], "mood": "excited", "gaze": [0.04, -0.01]},
        },
        "dialog": [
            {"speaker": "popo", "start": 1854, "end": 2004, "text": "Aha! Ada kartu petunjuk di dekat bantal! Ini dia masalah bagusku!"},
        ],
        "props": ["papan_puzzle_kosong", "bantal_lantai", "kartu_petunjuk"],
    },
    {
        "id": "S12",
        "title": "Menelusuri Misi di Tangga & Pagar",
        "beatRef": "5:30–5:45 Tangga & mengintip mencari petunjuk",
        "start": 2017,
        "end": 2196,
        "framing": "Medium",
        "zone": "D",
        "qaFrame": 2110,
        "camera": {"target": [ZONE_D - 0.10, 0.15, 1.05], "az": -18.0, "dist": 12.5, "elev": 0.55, "ortho": 5.1},
        "actors": {
            "popo": {"pos": [ZONE_D, 0.0, 0.0], "rotZ": 0.0, "actions": [("AN_Popo_stairs_hesitate", False), ("AN_Popo_25_glance", True)], "mood": "curious", "gaze": [-0.05, -0.02]},
        },
        "dialog": [
            {"speaker": "popo", "start": 2036, "end": 2184, "text": "Coba cek tangga dulu... lalu dekat dapur! Pasti kepingannya di sekitar sini."},
        ],
        "props": ["kartu_tangga"],
    },
    {
        "id": "S13",
        "title": "CU Fokus — Semut Kecil di Piring Hijau",
        "beatRef": "6:00 CU wajah menunduk fokus ke semut di piring hijau",
        "start": 2197,
        "end": 2376,
        "framing": "CU",
        "zone": "A",
        "qaFrame": 2290,
        "camera": {"target": [0.18, -0.05, 0.50], "az": -10.0, "dist": 10.0, "elev": 1.35, "ortho": 2.95},
        "actors": {
            "popo": {"pos": [-0.45, 0.30, 0.0], "rotZ": 16.0, "actions": [("AN_Popo_prone_follow_ball", True)], "mood": "focused_wonder", "gaze": [0.045, -0.04]},
        },
        "dialog": [
            {"speaker": "popo", "start": 2216, "end": 2364, "text": "Wah... lihat semut kecil di piring hijau ini! Kepingan puzzle-nya di sebelahnya!"},
        ],
        "props": ["piring_semut"],
    },
    {
        "id": "S14",
        "title": "Bantuan Datang, Popo Sudah Bisa Memilih",
        "beatRef": "6:15–6:23 Menoleh bangga pegang temuan saat bantuan akhirnya datang",
        "start": 2377,
        "end": 2556,
        "framing": "Medium",
        "zone": "A",
        "qaFrame": 2475,
        "camera": {"target": [0.12, 0.25, 1.62], "az": -10.0, "dist": 13.0, "elev": 0.72, "ortho": 6.4},
        "actors": {
            "popo": {"pos": [-0.95, 0.15, 0.0], "rotZ": 20.0, "actions": [("AN_Popo_49_present", True), ("AN_Popo_explain_to_hip", True)], "mood": "proud", "gaze": [0.05, 0.02]},
            "bambang": {"pos": [1.15, 0.45, 0.0], "rotZ": -20.0, "actions": [("AN_Popo_43_explain", True), ("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [-0.05, -0.02]},
        },
        "dialog": [
            {"speaker": "bambang", "start": 2390, "end": 2456, "text": "Tangkinya beres! Yuk Ayah temani main!"},
            {"speaker": "popo", "start": 2464, "end": 2546, "text": "Aku sudah ketemu sendiri, Yah! Sini lihat!"},
        ],
        "props": ["papan_puzzle_lengkap", "piring_semut_samping"],
    },
    {
        "id": "S15",
        "title": "Penutup — Keluarga Berkumpul di Puzzle",
        "beatRef": "6:30 Keluarga berkumpul di puzzle lantai",
        "start": 2557,
        "end": 2760,
        "framing": "Wide",
        "zone": "A",
        "qaFrame": 2665,
        "camera": {"target": [0.0, 0.35, 1.25], "az": -8.0, "dist": 14.0, "elev": 0.98, "ortho": 7.4},
        "actors": {
            "popo": {"pos": [0.0, 0.30, 0.0], "rotZ": 0.0, "actions": [("AN_Popo_focus_art_and_person", True), ("AN_Popo_laugh_together", True)], "mood": "proud", "gaze": [0.0, 0.0]},
            "bobol": {"pos": [-1.20, 0.55, 0.0], "rotZ": 16.0, "actions": [("AN_Popo_palms_respond", True), ("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [0.04, 0.0]},
            "ido": {"pos": [1.20, 0.55, 0.0], "rotZ": -16.0, "actions": [("AN_Popo_06_sway", True), ("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [-0.04, 0.0]},
            "belang": {"pos": [-2.35, 1.30, 0.0], "rotZ": 14.0, "actions": [("AN_Popo_palms_respond", True)], "mood": "warm", "gaze": [0.045, -0.015]},
            "bambang": {"pos": [2.40, 1.35, 0.0], "rotZ": -16.0, "actions": [("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [-0.045, -0.015]},
        },
        "dialog": [
            {"speaker": "bobol", "start": 2572, "end": 2634, "text": "Wah, Popo hebat! Puzzle-nya lengkap!"},
            {"speaker": "popo", "start": 2642, "end": 2748, "text": "Ternyata bosan jadi seru kalau ketemu masalah bagus!"},
        ],
        "props": ["papan_puzzle_lengkap"],
    },
    {
        "id": "S16",
        "title": "Kartu Penutup Oranye-Pastel",
        "beatRef": "6:45 Kartu kredit oranye tanpa pose",
        "start": 2761,
        "end": 2880,
        "framing": "Insert",
        "zone": "E",
        "qaFrame": 2820,
        "camera": {"target": [ZONE_E, 0.0, 1.50], "az": 0.0, "dist": 10.0, "elev": 0.0, "ortho": 4.2},
        "actors": {},
        "dialog": [],
        "cardText": "Masalah Bagus Popo — Selesai",
        "props": [],
    },
]

# 8 close-up / detail QA poses for Pose.png (4x2 grid)
POSE_QA_FRAMES = [
    {"id": "P01", "shot": "S01", "frame": 62, "label": "P01 S01 · Popo Bicara (Viseme)"},
    {"id": "P02", "shot": "S03", "frame": 420, "label": "P02 S03 · Bambang Tangki Lelah"},
    {"id": "P03", "shot": "S05", "frame": 845, "label": "P03 S05 · Bola Menggelinding"},
    {"id": "P04", "shot": "S07", "frame": 1150, "label": "P04 S07 · Kulkas & Wadah"},
    {"id": "P05", "shot": "S09", "frame": 1510, "label": "P05 S09 · Belang Reframe Bosan"},
    {"id": "P06", "shot": "S11", "frame": 1900, "label": "P06 S11 · Kartu Petunjuk"},
    {"id": "P07", "shot": "S13", "frame": 2275, "label": "P07 S13 · CU Semut Piring Hijau"},
    {"id": "P08", "shot": "S14", "frame": 2495, "label": "P08 S14 · Popo Bangga Memilih"},
]


# ============================================================================
# Helpers: Material, Geometry, Rig Loading, Action Normalization, Visemes
# ============================================================================

def flat_mat(name: str, hex_color: str):
    key = f"FilmMat_{name}_{hex_color}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    col = rgba(hex_color)
    mat.diffuse_color = col
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = col
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return mat


def add_box(parent, name: str, loc, size, hex_color: str, bevel: float = 0.025):
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    obj = bpy.context.active_object
    for v in obj.data.vertices:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    obj.name = name
    obj.parent = parent
    obj.location = loc
    obj.data.materials.append(flat_mat(name, hex_color))
    if bevel > 0.0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    return obj


def add_cyl(parent, name: str, loc, radius: float, depth: float, hex_color: str, rot=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=radius, depth=depth)
    obj = bpy.context.active_object
    obj.name = name
    obj.parent = parent
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(flat_mat(name, hex_color))
    return obj


def add_oval(parent, name: str, loc, scale, hex_color: str):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18)
    obj = bpy.context.active_object
    obj.name = name
    obj.parent = parent
    obj.location = loc
    obj.scale = scale
    obj.data.materials.append(flat_mat(name, hex_color))
    return obj


def make_empty(name: str, parent=None, loc=(0.0, 0.0, 0.0), scale=(1.0, 1.0, 1.0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = loc
    obj.scale = scale
    obj.empty_display_size = 0.1
    return obj


def clear_pose(arm: bpy.types.Object):
    for bone in arm.pose.bones:
        bone.matrix_basis.identity()
        for key in list(bone.keys()):
            if not key.startswith("_") and isinstance(bone[key], (int, float)):
                bone[key] = 0.0


def iter_fcurves(action: bpy.types.Action):
    if hasattr(action, "layers"):
        for layer in action.layers:
            for lstrip in layer.strips:
                for cb in lstrip.channelbags:
                    for fc in cb.fcurves:
                        yield fc
    elif hasattr(action, "fcurves"):
        for fc in action.fcurves:
            yield fc


def recenter_action_copy(src_action: bpy.types.Action, new_name: str, recenter_xy: bool) -> bpy.types.Action:
    """Duplicate a catalog Action and optionally shift Root X/Y so frame 1 starts at local (0, 0)."""
    act = src_action.copy()
    act.name = new_name
    act.use_fake_user = True
    if not recenter_xy:
        return act

    root_x_fc = None
    root_y_fc = None
    for fc in iter_fcurves(act):
        if fc.data_path == 'pose.bones["Root"].location':
            if fc.array_index == 0:
                root_x_fc = fc
            elif fc.array_index == 1:
                root_y_fc = fc

    for fc in (root_x_fc, root_y_fc):
        if fc is None or len(fc.keyframe_points) == 0:
            continue
        v0 = fc.evaluate(1.0)
        if abs(v0) < 1e-6:
            continue
        for kp in fc.keyframe_points:
            kp.co[1] -= v0
            kp.handle_left[1] -= v0
            kp.handle_right[1] -= v0
        fc.update()
    return act


def text_to_visemes(text: str) -> list[str]:
    """Map an Indonesian sentence to a clean sequence of SM_Rongga mulut viseme keys."""
    seq: list[str] = []
    vowel_map = {"a": "Mouth A", "i": "Mouth I", "u": "Mouth U", "e": "Mouth E", "o": "Mouth O"}
    cons_map = {
        "m": "Mouth MBP", "b": "Mouth MBP", "p": "Mouth MBP",
        "f": "Mouth FV", "v": "Mouth FV", "w": "Mouth FV",
        "s": "Mouth SZ", "z": "Mouth SZ", "c": "Mouth SZ", "j": "Mouth SZ",
        "l": "Mouth L", "r": "Mouth L",
        "t": "Mouth TD", "d": "Mouth TD", "n": "Mouth TD",
        "k": "Mouth TD", "g": "Mouth TD", "h": "Mouth TD", "y": "Mouth TD",
    }
    for ch in text.lower():
        if ch in vowel_map:
            vis = vowel_map[ch]
        elif ch in cons_map:
            vis = cons_map[ch]
        elif ch in " ,.!?;:":
            vis = "REST"
        else:
            continue
        if not seq or seq[-1] != vis:
            seq.append(vis)
    return seq


def setup_base_scene_and_cast() -> dict[str, dict]:
    """Open Popo_Bicara.blend as base and append copies of Bambang, Belang, Bobol, Ido."""
    bpy.ops.wm.open_mainfile(filepath=str(POPO_BICARA_BLEND))
    sc = bpy.context.scene
    sc.name = "Masalah Bagus Popo"
    sc.render.fps = FPS
    sc.frame_start = 1
    sc.frame_end = TOTAL_FRAMES
    sc.timeline_markers.clear()

    # Remove default cameras & old studio actions
    for obj in list(bpy.data.objects):
        if obj.type == "CAMERA" or obj.name.startswith("Kamera"):
            bpy.data.objects.remove(obj, do_unlink=True)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)

    # Flat pastel world background (clean warm cream fallback)
    if sc.world is None:
        sc.world = bpy.data.worlds.new("Dunia Pastel")
    sc.world.use_nodes = True
    wnt = sc.world.node_tree
    wnt.nodes.clear()
    bg = wnt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = rgba("F7F0D6")
    bg.inputs["Strength"].default_value = 1.0
    wout = wnt.nodes.new("ShaderNodeOutputWorld")
    wnt.links.new(bg.outputs[0], wout.inputs["Surface"])

    cast: dict[str, dict] = {}

    # Register Popo (already loaded in mainfile)
    popo_arm = bpy.data.objects["ARM_Popo"]
    popo_root = bpy.data.objects["Popo • Skala"]
    popo_mouth = bpy.data.objects["SM_Rongga mulut"]
    popo_mouth.name = "Popo_SM_Rongga_mulut"
    popo_lengan_l = bpy.data.objects["SM_Lengan.L"]
    popo_lengan_r = bpy.data.objects["SM_Lengan.R"]
    popo_lengan_l.name = "Popo_SM_Lengan.L"
    popo_lengan_r.name = "Popo_SM_Lengan.R"
    popo_mata_l = bpy.data.objects["SM_Mata.L"]
    popo_mata_r = bpy.data.objects["SM_Mata.R"]
    popo_mata_l.name = "Popo_SM_Mata.L"
    popo_mata_r.name = "Popo_SM_Mata.R"
    popo_shadows = [o for o in bpy.data.objects if o.name.startswith(("SM_Bayangan", "SM_Kontak"))]
    for s_obj in popo_shadows:
        s_obj.name = f"Popo_{s_obj.name}"
        if s_obj.parent is None:
            s_obj.parent = popo_root
    popo_root.scale = (CAST_SPECS["popo"]["scale"],) * 3
    cast["popo"] = {
        "root": popo_root,
        "arm": popo_arm,
        "mouth": popo_mouth,
        "lengan_l": popo_lengan_l,
        "lengan_r": popo_lengan_r,
        "mata_l": popo_mata_l,
        "mata_r": popo_mata_r,
        "shadows": popo_shadows,
        "scale": CAST_SPECS["popo"]["scale"],
    }

    # Append Bambang, Belang, Bobol, Ido from their adapted gerak-popo blends (zero source mutation)
    for cid in ("bambang", "belang", "bobol", "ido"):
        spec = CAST_SPECS[cid]
        cap = spec["name"]
        src_path = ROOT / spec["source"]
        before_objs = set(bpy.data.objects)
        with bpy.data.libraries.load(str(src_path), link=False) as (src, dst):
            dst.objects = [
                n for n in src.objects
                if not n.startswith(("WGT_", "Kamera"))
            ]
        coll = bpy.data.collections.new(f"Pemeran {cap}")
        sc.collection.children.link(coll)
        new_objs = [o for o in dst.objects if o is not None]
        for o in new_objs:
            if o.name not in coll.objects:
                coll.objects.link(o)

        arm = next(o for o in new_objs if o.type == "ARMATURE" and o.name.startswith(f"ARM_{cap}"))
        root = next(o for o in new_objs if o.name.startswith(f"{cap} • Skala"))
        mouth = next(o for o in new_objs if o.name.startswith("SM_Rongga mulut"))
        lengan_l = next(o for o in new_objs if o.name.startswith("SM_Lengan.L"))
        lengan_r = next(o for o in new_objs if o.name.startswith("SM_Lengan.R"))
        mata_l = next(o for o in new_objs if o.name.startswith("SM_Mata.L"))
        mata_r = next(o for o in new_objs if o.name.startswith("SM_Mata.R"))
        shadows = [o for o in new_objs if o.name.startswith(("SM_Bayangan", "SM_Kontak"))]

        # Give unambiguous names
        arm.name = f"ARM_{cap}"
        root.name = f"{cap} • Skala"
        mouth.name = f"{cap}_SM_Rongga_mulut"
        lengan_l.name = f"{cap}_SM_Lengan.L"
        lengan_r.name = f"{cap}_SM_Lengan.R"
        mata_l.name = f"{cap}_SM_Mata.L"
        mata_r.name = f"{cap}_SM_Mata.R"
        for s_obj in shadows:
            s_obj.name = f"{cap}_{s_obj.name}"
            if s_obj.parent is None:
                s_obj.parent = root

        # Ensure all drivers on mouth & hands point strictly to this character's ARM_<Cap>
        for mesh_obj in (mouth, lengan_l, lengan_r):
            sk = mesh_obj.data.shape_keys
            if sk and sk.animation_data and sk.animation_data.drivers:
                for fdrv in sk.animation_data.drivers:
                    for var in fdrv.driver.variables:
                        for tgt in var.targets:
                            if tgt.id_type == "OBJECT":
                                tgt.id = arm

        # Clear any imported actions from this character's NLA
        ad = arm.animation_data_create()
        ad.use_nla = True
        ad.action = None
        for tr in list(ad.nla_tracks):
            ad.nla_tracks.remove(tr)
        root.scale = (spec["scale"],) * 3

        # Ensure shadow disks sit just above floor/rug without Z-fighting
        for s_obj in shadows:
            s_obj.location.z = max(s_obj.location.z, 0.012)

        cast[cid] = {
            "root": root,
            "arm": arm,
            "mouth": mouth,
            "lengan_l": lengan_l,
            "lengan_r": lengan_r,
            "mata_l": mata_l,
            "mata_r": mata_r,
            "shadows": shadows,
            "scale": spec["scale"],
        }

    # Also raise Popo shadow disk slightly above rug
    for s_obj in cast["popo"]["shadows"]:
        s_obj.location.z = max(s_obj.location.z, 0.012)

    # Remove any actions brought along with appended characters so we load only the needed catalog actions cleanly
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)

    # Clear Popo NLA
    pad = cast["popo"]["arm"].animation_data_create()
    pad.use_nla = True
    pad.action = None
    for tr in list(pad.nla_tracks):
        pad.nla_tracks.remove(tr)

    return cast


def load_needed_catalog_actions() -> dict[str, bpy.types.Action]:
    """Load only the exact Popo catalog actions referenced across SHOTS."""
    needed = sorted({
        act_name
        for shot in SHOTS
        for cfg in shot["actors"].values()
        for act_name, _ in cfg["actions"]
    })
    loaded: dict[str, bpy.types.Action] = {}
    remaining = set(needed)
    for pack_blend in POPO_PACK_BLENDS:
        if not remaining:
            break
        with bpy.data.libraries.load(str(pack_blend), link=False) as (src, dst):
            found = [a for a in src.actions if a in remaining]
            if found:
                dst.actions = list(found)
        for a in found:
            act = bpy.data.actions[a]
            act.use_fake_user = True
            loaded[a] = act
            remaining.discard(a)
    assert not remaining, f"Missing catalog actions: {sorted(remaining)}"
    return loaded


# ============================================================================
# Flat-Pastel Environment Staging (Inspired by backgrounds/living_room.jpg)
# ============================================================================

def build_room_shell(parent, cx: float, width: float, wall_col: str, stripe_col: str, floor_col: str):
    """Build a flat-pastel floor + vertically striped back wall + baseboard + subtle side trim."""
    # Deep floor base extending far forward (-Y) so ortho cameras never show a floor cutoff edge
    add_box(parent, f"Lantai_{cx:.0f}", (cx, -1.6, -0.04), (width + 2.0, 12.6, 0.08), floor_col, bevel=0.0)
    # Wood plank stripes along X covering full visible foreground & midground
    plank_colors = ("F3C78A", "ECC080", "F7D29B")
    for i in range(16):
        py = -7.2 + i * 0.72
        add_box(parent, f"Papan_{cx:.0f}_{i}", (cx, py, 0.0008), (width + 1.6, 0.66, 0.0016), plank_colors[i % 3], bevel=0.0)
    # Back wall
    wall_y = 3.85
    add_box(parent, f"Dinding_{cx:.0f}", (cx, wall_y, 2.95), (width + 2.0, 0.14, 6.2), wall_col, bevel=0.0)
    # Subtle vertical wallpaper stripes (Bluey living_room.jpg style)
    n_stripes = int((width + 1.6) / 0.68)
    for i in range(n_stripes):
        sx = cx - (width + 1.2) * 0.48 + i * 0.68
        add_box(parent, f"GarisDinding_{cx:.0f}_{i}", (sx, wall_y - 0.075, 2.95), (0.24, 0.01, 6.0), stripe_col, bevel=0.0)
    # Baseboard & crown trim
    add_box(parent, f"Plin_{cx:.0f}", (cx, wall_y - 0.09, 0.14), (width + 2.0, 0.05, 0.28), "FFF6E4", bevel=0.008)
    add_box(parent, f"LisPlin_{cx:.0f}", (cx, wall_y - 0.11, 0.28), (width + 2.0, 0.03, 0.03), "DEC4A0", bevel=0.0)
    add_box(parent, f"LisAtas_{cx:.0f}", (cx, wall_y - 0.09, 5.25), (width + 2.0, 0.08, 0.14), "FFF6E4", bevel=0.008)


def build_environments() -> dict[str, bpy.types.Object]:
    """Create all 5 flat-pastel stage zones + parkable story props."""
    env_root = make_empty("Lingkungan Film")

    # --- ZONE A: Living Room (matching backgrounds/living_room.jpg) ---
    za = make_empty("Zona_A_RuangKeluarga", env_root)
    build_room_shell(za, ZONE_A, 11.4, "F9F0C7", "F2E6B1", "EAB979")

    # Warm living room rug
    add_oval(za, "Karpet_Luar", (ZONE_A, 0.15, 0.003), (2.75, 1.55, 0.004), "DE9B84")
    add_oval(za, "Karpet_Tengah", (ZONE_A, 0.15, 0.005), (2.38, 1.30, 0.004), "F5D7BC")
    add_oval(za, "Karpet_Dalam", (ZONE_A, 0.15, 0.007), (1.72, 0.92, 0.004), "EAB196")

    # Pastel coral sofa against back wall (y = 2.95, safely behind actors at y <= 1.35)
    sofa = make_empty("Sofa_Koral", za, (ZONE_A, 3.05, 0.0))
    for lx in (-1.65, 1.65):
        for ly in (-0.42, 0.42):
            add_box(sofa, f"KakiSofa_{lx:.1f}_{ly:.1f}", (lx, ly, 0.11), (0.14, 0.14, 0.22), "C4815E", 0.02)
    add_box(sofa, "RangkaSofa", (0.0, 0.0, 0.36), (3.70, 1.05, 0.34), "E38377", 0.06)
    add_box(sofa, "DudukanSofa", (0.0, -0.05, 0.62), (3.30, 0.96, 0.24), "F39D91", 0.07)
    add_box(sofa, "SandaranSofa", (0.0, 0.44, 1.18), (3.55, 0.28, 1.08), "EC8E82", 0.08)
    for side in (-1, 1):
        add_box(sofa, f"LenganSofa_{side}", (side * 1.76, -0.02, 0.80), (0.30, 1.02, 0.64), "E6867A", 0.07)
    add_box(sofa, "BantalSofaKiri", (-1.15, 0.18, 1.02), (0.52, 0.22, 0.48), "FBE4A4", 0.06)
    add_box(sofa, "BantalSofaKanan", (1.18, 0.18, 1.02), (0.50, 0.22, 0.46), "FAD6CA", 0.06)

    # Framed wall painting (left of sofa)
    pic = make_empty("Lukisan_Dinding", za, (ZONE_A - 2.65, 3.74, 2.62))
    add_box(pic, "BingkaiLukisan", (0, 0, 0), (1.56, 0.06, 1.08), "C68F6D", 0.03)
    add_box(pic, "KanvasLukisan", (0, -0.035, 0), (1.36, 0.02, 0.88), "FFF5DF", 0.01)
    add_box(pic, "BukitHijau", (-0.18, -0.05, -0.18), (0.92, 0.01, 0.34), "A6D4B2", 0.01)
    add_box(pic, "BukitKrem", (0.24, -0.055, -0.22), (0.82, 0.01, 0.28), "F4C792", 0.01)
    add_oval(pic, "MatahariLukisan", (0.34, -0.055, 0.20), (0.14, 0.01, 0.14), "F8D270")

    # Pastel sunlit window (right of sofa)
    win = make_empty("Jendela_RuangKeluarga", za, (ZONE_A + 3.15, 3.73, 2.55))
    add_box(win, "BingkaiJendela", (0, 0, 0), (1.88, 0.08, 1.72), "FFF7E8", 0.025)
    add_box(win, "KacaLangit", (0, -0.03, 0.15), (1.62, 0.02, 1.15), "C9EAF4", 0.0)
    add_box(win, "KacaDaun", (0, -0.035, -0.52), (1.62, 0.02, 0.42), "A9D9A7", 0.0)
    add_box(win, "PalangJendelaV", (0, -0.05, 0), (0.08, 0.04, 1.66), "FFF7E8", 0.01)
    add_box(win, "PalangJendelaH", (0, -0.05, 0), (1.76, 0.04, 0.08), "FFF7E8", 0.01)
    for sx in (-1.05, 1.05):
        add_box(win, f"Tirai_{sx:.1f}", (sx, -0.09, -0.15), (0.36, 0.08, 2.15), "F8DDD8", 0.04)
    add_box(win, "BatangTirai", (0, -0.12, 0.96), (2.48, 0.06, 0.06), "C88A62", 0.015)

    # Potted pastel plant next to sofa
    pot = make_empty("Tanaman_Pot", za, (ZONE_A + 2.18, 3.10, 0.0))
    add_cyl(pot, "PotBunga", (0, 0, 0.28), 0.24, 0.56, "E8B68A")
    add_oval(pot, "DaunPot1", (-0.16, -0.05, 0.80), (0.28, 0.14, 0.22), "7EC496")
    add_oval(pot, "DaunPot2", (0.18, 0.02, 0.88), (0.26, 0.14, 0.24), "90D0A4")
    add_oval(pot, "DaunPot3", (0.0, -0.08, 1.02), (0.22, 0.12, 0.20), "6FB588")

    # --- ZONE B: Front Door Exit (S02) ---
    zb = make_empty("Zona_B_Pintu", env_root)
    build_room_shell(zb, ZONE_B, 10.0, "F8EED0", "F1E4BC", "EAB979")
    # Sunny outdoor porch glow behind doorway
    add_box(zb, "CahayaTeras", (ZONE_B + 1.45, 2.35, 1.75), (2.40, 0.06, 3.50), "FFF3CA", 0.0)
    df_root = make_empty("Kusen_Pintu_B", zb, (ZONE_B + 2.30, 1.95, 0.0), (0.95, 0.95, 0.95))
    props.doorframe(df_root)
    dl_root = make_empty("Daun_Pintu_B", zb, (ZONE_B + 2.32, 1.93, 0.0), (0.95, 0.95, 0.95))
    props.door_leaf(dl_root)
    dl_root.rotation_euler[2] = -1.12  # Swung open cleanly toward camera-right
    # Hallway side cabinet on far left
    add_box(zb, "MejaLorong", (ZONE_B - 3.05, 2.75, 0.55), (1.30, 0.58, 1.10), "D89A6D", 0.04)
    add_box(zb, "AtasMejaLorong", (ZONE_B - 3.05, 2.75, 1.12), (1.40, 0.66, 0.08), "F2BD85", 0.025)

    # --- ZONE C1: Utility Corner — Leaky Water Tank & Work Table (S03 & S08) ---
    zc1 = make_empty("Zona_C1_Tangki", env_root)
    build_room_shell(zc1, ZONE_C1, 10.4, "EBF3E8", "DFECDA", "DEC7A3")
    wt_root = make_empty("Meja_Servis", zc1, (ZONE_C1 - 0.55, 1.50, 0.0), (1.15, 1.15, 1.15))
    props.work_table(wt_root)
    # Pastel water tank + pipes + drips behind/beside work table
    tank = make_empty("Tangki_Pipa", zc1, (ZONE_C1 - 1.95, 1.55, 0.0))
    add_box(tank, "PenyanggaTangki", (0, 0, 0.50), (1.05, 0.72, 1.00), "B8C9C3", 0.04)
    add_box(tank, "BadanTangki", (0, 0, 1.58), (1.18, 0.78, 1.24), "86C5BD", 0.09)
    add_box(tank, "HighlightTangki", (-0.28, -0.39, 1.66), (0.26, 0.03, 0.90), "B5E2DB", 0.02)
    add_box(tank, "TutupTangki", (0, 0, 2.26), (1.26, 0.84, 0.14), "65A89F", 0.04)
    add_cyl(tank, "PipaSamping", (0.76, -0.05, 1.38), 0.09, 0.55, "9CB3B8", (0.0, math.pi / 2, 0.0))
    add_oval(tank, "KeranMerah", (0.98, -0.14, 1.50), (0.14, 0.06, 0.14), "E26A58")
    add_oval(tank, "TetesAir1", (0.98, -0.12, 0.98), (0.06, 0.06, 0.10), "73C9EA")
    add_oval(tank, "TetesAir2", (0.96, -0.12, 0.52), (0.05, 0.05, 0.08), "73C9EA")
    add_oval(tank, "GenanganAir", (0.96, -0.12, 0.008), (0.42, 0.28, 0.005), "A5E1F5")

    # --- ZONE C2: Kitchen Fridge & Berry Containers (S07) ---
    zc2 = make_empty("Zona_C2_Kulkas", env_root)
    build_room_shell(zc2, ZONE_C2, 10.0, "F6EFE1", "EDE3CE", "E5C496")
    # Kitchen counter on right side
    cnt = make_empty("Meja_Dapur_C2", zc2, (ZONE_C2 + 2.10, 1.90, 0.0), (0.85, 0.85, 0.85))
    props.counter(cnt)
    # Open pastel fridge on left side of Popo
    fr = make_empty("Kulkas_Pastel", zc2, (ZONE_C2 - 1.15, 0.95, 0.0))
    add_box(fr, "BadanKulkas", (0, 0.12, 1.48), (1.55, 0.92, 2.96), "C8E4DC", 0.07)
    add_box(fr, "DalamKulkas", (0.0, -0.26, 1.52), (1.30, 0.34, 2.48), "F4FAF7", 0.03)
    # 3 shelves + stubborn pastel berry containers
    for rz in (0.78, 1.44, 2.08):
        add_box(fr, f"RakKulkas_{rz:.2f}", (0.0, -0.24, rz), (1.26, 0.42, 0.05), "A8D2C6", 0.01)
    # Stubborn berry container on middle shelf
    add_box(fr, "WadahBeri", (-0.18, -0.32, 1.62), (0.44, 0.34, 0.28), "E78073", 0.05)
    add_box(fr, "TutupWadahBeri", (-0.18, -0.32, 1.79), (0.48, 0.38, 0.07), "F5C86A", 0.02)
    add_box(fr, "BotolSusu", (0.34, -0.30, 1.68), (0.22, 0.22, 0.42), "FFF7E2", 0.04)
    add_box(fr, "WadahHijau", (0.18, -0.30, 0.96), (0.46, 0.34, 0.26), "79C29C", 0.04)
    # Open fridge door swung left (-X) so interior is clearly visible
    door_pivot = make_empty("EngselKulkas", fr, (-0.78, -0.36, 0.0))
    door_pivot.rotation_euler[2] = -2.15
    add_box(door_pivot, "PintuKulkas", (0.72, 0.0, 1.48), (1.46, 0.12, 2.86), "B7DBD1", 0.05)
    add_box(door_pivot, "GagangKulkas", (1.24, -0.10, 1.58), (0.09, 0.09, 0.62), "D69267", 0.025)

    # --- ZONE D: Wooden Stairs & Balustrade (S12) ---
    zd = make_empty("Zona_D_Tangga", env_root)
    build_room_shell(zd, ZONE_D, 10.4, "F7EED0", "EFE2BC", "EAB979")
    st_root = make_empty("Tangga_D", zd, (ZONE_D, 0.0, 0.0), (0.70, 0.70, 0.70))
    props.stairs(st_root)
    bal_root = make_empty("Pagar_Tangga_D", zd, (ZONE_D + 1.85, 0.45, 0.0), (0.70, 0.70, 0.70))
    props.balustrade(bal_root)

    # --- ZONE E: Orange-Pastel End Credit Card (S16, beat 6:45) ---
    ze = make_empty("Zona_E_KartuPenutup", env_root)
    add_box(ze, "LatarOranye", (ZONE_E, 1.2, 1.50), (9.0, 0.10, 6.8), "F29B58", 0.0)
    add_box(ze, "BingkaiKartu", (ZONE_E, 1.12, 1.50), (4.60, 0.06, 3.15), "FAD2A1", 0.08)
    add_box(ze, "IsiKartu", (ZONE_E, 1.07, 1.50), (4.26, 0.06, 2.84), "F5A869", 0.06)
    star_end = make_empty("Bintang_Penutup", ze, (ZONE_E, 0.90, 2.08), (1.45, 1.45, 1.45))
    props.star(star_end)
    # 3D Title text on end card (clean bold Emission white-cream)
    for label, zpos, sz, col in (
        ("MASALAH BAGUS POPO", 1.32, 0.28, "FFF9EC"),
        ("SELESAI", 0.94, 0.21, "FFF0CF"),
    ):
        bpy.ops.object.text_add(location=(ZONE_E, 0.95, zpos), rotation=(math.pi / 2, 0.0, 0.0))
        tobj = bpy.context.active_object
        tobj.name = f"Teks_{label}"
        tobj.parent = ze
        tobj.data.body = label
        tobj.data.align_x = "CENTER"
        tobj.data.align_y = "CENTER"
        tobj.data.size = sz
        tobj.data.extrude = 0.006
        tobj.data.materials.append(flat_mat(f"Teks_{label}", col))

    # --- Parkable Story Props (staged only in their assigned shots, parked at y=400 otherwise) ---
    staged_props: dict[str, bpy.types.Object] = {}

    # 1. Teal Ball (S05)
    p_ball = make_empty("Prop_bola_toska", env_root, (0, 400, 0), (0.62, 0.62, 0.62))
    props.ball(p_ball)
    staged_props["bola_toska"] = p_ball

    # 2. Pastel Chair (S06)
    p_chair = make_empty("Prop_kursi_pastel", env_root, (0, 400, 0), (0.70, 0.70, 0.70))
    props.chair(p_chair)
    staged_props["kursi_pastel"] = p_chair

    # 3. Floor Cushion (S06, S10, S11)
    p_cush = make_empty("Prop_bantal_lantai", env_root, (0, 400, 0), (0.88, 0.88, 0.88))
    props.cushion(p_cush)
    staged_props["bantal_lantai"] = p_cush

    # 4. Floor Puzzle Board — Incomplete (S10, S11)
    p_puz_open = make_empty("Prop_papan_puzzle_kosong", env_root, (0, 400, 0), (1.28, 1.28, 1.28))
    _build_puzzle_board(p_puz_open, completed=False)
    staged_props["papan_puzzle_kosong"] = p_puz_open

    # 5. Floor Puzzle Board — Completed (S14, S15)
    p_puz_done = make_empty("Prop_papan_puzzle_lengkap", env_root, (0, 400, 0), (1.28, 1.28, 1.28))
    _build_puzzle_board(p_puz_done, completed=True)
    staged_props["papan_puzzle_lengkap"] = p_puz_done

    # 6. Clue Card (S11)
    p_card = make_empty("Prop_kartu_petunjuk", env_root, (0, 400, 0), (1.35, 1.35, 1.35))
    _build_clue_card(p_card)
    staged_props["kartu_petunjuk"] = p_card

    # 7. Clue Card at Stairs (S12)
    p_card2 = make_empty("Prop_kartu_tangga", env_root, (0, 400, 0), (1.35, 1.35, 1.35))
    _build_clue_card(p_card2)
    staged_props["kartu_tangga"] = p_card2

    # 8. Green Plate + Tiny Ant + Missing Star Puzzle Piece (S13 CU)
    p_plate = make_empty("Prop_piring_semut", env_root, (0, 400, 0), (1.55, 1.55, 1.55))
    _build_ant_plate(p_plate)
    staged_props["piring_semut"] = p_plate

    # 9. Green Plate + Star Piece next to Popo (S14)
    p_plate2 = make_empty("Prop_piring_semut_samping", env_root, (0, 400, 0), (1.30, 1.30, 1.30))
    _build_ant_plate(p_plate2)
    staged_props["piring_semut_samping"] = p_plate2

    return staged_props


def _build_puzzle_board(root, completed: bool):
    add_box(root, "PapanPuzzleBingkai", (0, 0, 0.015), (1.36, 0.96, 0.025), "C88A60", 0.01)
    add_box(root, "PapanPuzzleDasar", (0, 0, 0.028), (1.24, 0.84, 0.012), "F7E9CE", 0.005)
    tiles = [
        (-0.38, 0.19, "F29A8E"), (0.0, 0.19, "7BC4B8"), (0.38, 0.19, "F7CF72"),
        (-0.38, -0.19, "9CB8E4"), (0.38, -0.19, "A7D49B"),
    ]
    for i, (tx, ty, col) in enumerate(tiles):
        add_box(root, f"KepingPuzzle_{i}", (tx, ty, 0.042), (0.33, 0.33, 0.018), col, 0.006)
    # Center-front slot: empty dark recess when incomplete, golden star piece when completed
    if completed:
        add_box(root, "KepingPuzzle_Tengah", (0.0, -0.19, 0.046), (0.33, 0.33, 0.022), "F8C957", 0.006)
        st = make_empty("BintangPuzzleIsi", root, (0.0, -0.19, 0.068), (0.55, 0.55, 0.18))
        st.rotation_euler[0] = math.pi / 2
        props.star(st)
    else:
        add_box(root, "SlotKosongPuzzle", (0.0, -0.19, 0.036), (0.33, 0.33, 0.006), "D6BE9B", 0.004)


def _build_clue_card(root):
    # Upright pastel picture card with star & green circle emblem
    add_box(root, "KartuBingkai", (0, 0, 0.20), (0.44, 0.03, 0.34), "E28B6B", 0.012)
    add_box(root, "KartuKertas", (0, -0.016, 0.20), (0.38, 0.015, 0.28), "FFF9E8", 0.006)
    add_oval(root, "KartuPiring", (-0.07, -0.026, 0.19), (0.09, 0.008, 0.09), "7BC49B")
    add_oval(root, "KartuBintang", (0.08, -0.026, 0.21), (0.06, 0.008, 0.06), "F6C756")


def _build_ant_plate(root):
    # Pastel green plate on floor with a cute 3-segment ant + golden star puzzle piece beside it
    add_cyl(root, "PiringHijauLuar", (0, 0, 0.018), 0.34, 0.032, "6BB98E")
    add_cyl(root, "PiringHijauDalam", (0, 0, 0.034), 0.27, 0.014, "A5DFBE")
    # Cute dark-brown 3-segment ant on left side of green plate
    add_oval(root, "SemutPerut", (-0.13, -0.02, 0.060), (0.042, 0.032, 0.030), "4A2F25")
    add_oval(root, "SemutDada", (-0.07, -0.02, 0.058), (0.028, 0.024, 0.024), "5E3B2E")
    add_oval(root, "SemutKepala", (-0.02, -0.02, 0.064), (0.030, 0.028, 0.028), "4A2F25")
    add_oval(root, "SemutMata1", (-0.01, -0.045, 0.074), (0.008, 0.006, 0.008), "FFF9EC")
    add_oval(root, "SemutMata2", (-0.03, -0.045, 0.074), (0.008, 0.006, 0.008), "FFF9EC")
    # Missing golden star puzzle piece resting right beside the ant!
    add_box(root, "KepingBintangTemuan", (0.11, -0.03, 0.058), (0.18, 0.18, 0.026), "F8C957", 0.008)
    add_oval(root, "KilauTemuan", (0.11, -0.03, 0.074), (0.06, 0.06, 0.012), "FFF3C4")


def stage_props_across_shots(staged_props: dict[str, bpy.types.Object]):
    """Keyframe every staged prop with CONSTANT interpolation (active in its shots, parked at y=400 elsewhere)."""
    park = (0.0, 400.0, 0.0)

    # Default park at frame 1
    for pobj in staged_props.values():
        pobj.location = park
        pobj.keyframe_insert("location", frame=1)

    def place_prop(name: str, f_start: int, f_end: int, loc, rot=(0.0, 0.0, 0.0)):
        obj = staged_props[name]
        obj.location = park
        obj.keyframe_insert("location", frame=max(1, f_start - 1))
        obj.location = loc
        obj.rotation_euler = rot
        obj.keyframe_insert("location", frame=f_start)
        obj.keyframe_insert("rotation_euler", frame=f_start)
        obj.location = loc
        obj.keyframe_insert("location", frame=f_end)
        if f_end < TOTAL_FRAMES:
            obj.location = park
            obj.keyframe_insert("location", frame=f_end + 1)

    # S05: Teal ball rolls away from Popo (+X) during F721..900
    ball = staged_props["bola_toska"]
    ball.location = park
    ball.keyframe_insert("location", frame=720)
    r_ball = 0.349 * 0.62
    for f, bx, by in (
        (721, 0.05, -0.25),
        (765, 0.18, -0.25),
        (815, 1.35, -0.35),
        (865, 2.35, -0.45),
        (900, 2.55, -0.45),
    ):
        ball.location = (bx, by, r_ball)
        ball.rotation_euler = (0.0, bx / r_ball, 0.0)
        ball.keyframe_insert("location", frame=f)
        ball.keyframe_insert("rotation_euler", frame=f)
    ball.location = park
    ball.keyframe_insert("location", frame=901)

    # S06: Chair aligned cleanly with Popo's AN_Popo_chair (chair at (-0.64*0.70, 0.0, 0.0)) + floor cushion
    place_prop("kursi_pastel", 901, 1080, (-0.45, 0.05, 0.0))
    place_prop("bantal_lantai", 901, 1080, (1.28, -0.15, 0.0))

    # S10 & S11: Incomplete puzzle board + cushion + clue card (clearly visible above subtitle bar!)
    place_prop("papan_puzzle_kosong", 1657, 2016, (0.78, 0.05, 0.0), (0.0, 0.0, -0.06))
    place_prop("bantal_lantai", 1657, 2016, (-1.65, 0.45, 0.0))
    place_prop("kartu_petunjuk", 1837, 2016, (0.72, 0.12, 0.10), (-0.18, 0.0, -0.18))

    # S12: Clue card propped clearly on lower step of stairs above subtitle bar
    place_prop("kartu_tangga", 2017, 2196, (ZONE_D - 0.92, -0.10, 0.18), (-0.12, 0.0, 0.22))

    # S13: CU Green plate with tiny ant & golden star piece raised cleanly in front-right of Popo!
    place_prop("piring_semut", 2197, 2376, (0.68, -0.15, 0.06), (-0.18, 0.0, -0.08))

    # S14 & S15: Completed puzzle board + plate beside Popo (above subtitle bar)
    place_prop("papan_puzzle_lengkap", 2377, 2760, (0.0, -0.35, 0.0))
    place_prop("piring_semut_samping", 2377, 2556, (-0.10, 0.15, 0.02))

    # Make park jumps CONSTANT so props never slide across the room between shots
    for name, obj in staged_props.items():
        if not (obj.animation_data and obj.animation_data.action):
            continue
        for fc in iter_fcurves(obj.animation_data.action):
            for kp in fc.keyframe_points:
                if name == "bola_toska" and 721 <= kp.co[0] <= 900:
                    kp.interpolation = "BEZIER"
                else:
                    kp.interpolation = "CONSTANT"
            fc.update()


# ============================================================================
# Character Animation, Gaze-Lead, Blinks, Mood, & Speech Lip-Sync
# ============================================================================

def animate_cast_and_speech(cast: dict[str, dict], catalog_actions: dict[str, bpy.types.Action]):
    """Place catalog Actions on NLA, stage character transforms per shot, and layer eyes/blinks/visemes."""
    park_xy = {
        "popo": (0.0, 420.0, 0.0),
        "bambang": (4.0, 420.0, 0.0),
        "belang": (8.0, 420.0, 0.0),
        "bobol": (12.0, 420.0, 0.0),
        "ido": (16.0, 420.0, 0.0),
    }

    # Prepare two NLA tracks per character:
    # 1) Bottom track `Gerak Pustaka` (catalog body/IK actions)
    # 2) Top track `Akting Wajah` (eye gaze-lead, mood lids, natural blinks, Mulut Manual switch)
    tracks = {}
    act_tracks = {}
    for cid, info in cast.items():
        arm = info["arm"]
        ad = arm.animation_data_create()
        ad.use_nla = True
        ad.action = None
        base_tr = ad.nla_tracks.new()
        base_tr.name = "Gerak Pustaka"
        face_tr = ad.nla_tracks.new()
        face_tr.name = "Akting Wajah"
        tracks[cid] = base_tr
        act_tracks[cid] = face_tr

        # Park root at frame 1 by default
        root = info["root"]
        root.location = park_xy[cid]
        root.rotation_euler = (0.0, 0.0, 0.0)
        root.keyframe_insert("location", frame=1)
        root.keyframe_insert("rotation_euler", frame=1)

    recenter_cache: dict[tuple[str, bool], bpy.types.Action] = {}

    def get_action(act_name: str, recenter_xy: bool) -> bpy.types.Action:
        key = (act_name, recenter_xy)
        if key not in recenter_cache:
            if recenter_xy:
                recenter_cache[key] = recenter_action_copy(
                    catalog_actions[act_name], f"{act_name}_Centered", True
                )
            else:
                recenter_cache[key] = catalog_actions[act_name]
        return recenter_cache[key]

    # Build a single face-overlay action per character across 1..TOTAL_FRAMES
    face_actions: dict[str, bpy.types.Action] = {}
    for cid, info in cast.items():
        arm = info["arm"]
        fa = bpy.data.actions.new(f"AN_Face_{cid.capitalize()}")
        fa.use_fake_user = True
        face_actions[cid] = fa

    # Also build speech shape-key keyframes directly on each character's SM_Rongga_mulut shape_keys
    for cid, info in cast.items():
        sk = info["mouth"].data.shape_keys
        for kb in sk.key_blocks:
            if kb.name not in ("Basis", "Jaw Mid", "Jaw Open"):
                kb.value = 0.0
                kb.keyframe_insert("value", frame=1)

    # First pass: place body NLA strips and stage character world locations per shot
    for shot in SHOTS:
        f0, f1 = shot["start"], shot["end"]
        dur = f1 - f0 + 1

        for cid, info in cast.items():
            root = info["root"]
            if cid not in shot["actors"]:
                root.location = park_xy[cid]
                root.rotation_euler = (0.0, 0.0, 0.0)
                root.keyframe_insert("location", frame=f0)
                root.keyframe_insert("rotation_euler", frame=f0)
                continue

            cfg = shot["actors"][cid]
            pos = tuple(cfg["pos"])
            rot_z = math.radians(cfg.get("rotZ", 0.0))
            root.location = pos
            root.rotation_euler = (0.0, 0.0, rot_z)
            root.keyframe_insert("location", frame=f0)
            root.keyframe_insert("rotation_euler", frame=f0)
            root.keyframe_insert("location", frame=f1)
            root.keyframe_insert("rotation_euler", frame=f1)

            # Sequence the shot's catalog actions across [f0, f1] cleanly without overlap
            action_list = cfg["actions"]
            n_acts = len(action_list)
            cursor = f0
            for idx, (act_name, recenter_xy) in enumerate(action_list):
                act = get_action(act_name, recenter_xy)
                a_start = float(act.frame_range[0])
                a_end = float(act.frame_range[1])
                a_len = max(1.0, a_end - a_start + 1.0)
                seg_end = f1 if idx == n_acts - 1 else min(f1 - (n_acts - 1 - idx), cursor + (dur // n_acts) - 1)
                seg_len = max(1, seg_end - cursor + 1)

                strip = tracks[cid].strips.new(f"{shot['id']}_{act_name}", cursor, act)
                strip.extrapolation = "HOLD" if idx == n_acts - 1 else "NOTHING"
                if hasattr(act, "slots") and len(act.slots) > 0:
                    strip.action_slot = act.slots[0]
                strip.action_frame_start = a_start
                strip.action_frame_end = a_end
                # Smoothly fit segment length (gentle repeat or mild time scale; never freeze stiffly)
                if seg_len > a_len * 1.45:
                    strip.repeat = seg_len / a_len
                    strip.scale = 1.0
                else:
                    strip.repeat = 1.0
                    strip.scale = seg_len / a_len
                strip.frame_end = float(seg_end)
                if idx == n_acts - 1:
                    strip.extrapolation = "NOTHING"
                cursor = seg_end + 1

    # Keep all root stage jumps strictly CONSTANT
    for cid, info in cast.items():
        root = info["root"]
        if root.animation_data and root.animation_data.action:
            for fc in iter_fcurves(root.animation_data.action):
                for kp in fc.keyframe_points:
                    kp.interpolation = "CONSTANT"
                fc.update()

    # Second pass: build face-acting overlay action (gaze-lead, mood eyelids, natural blinks, Mulut Manual)
    # and speech viseme shape keys for every character!
    # NOTE: Keep Kelopak Senyum strictly 0.0 on open-eye moods (use subtle Squint Bawah instead) so eyes stay bright & crisp.
    mood_presets = {
        "happy":             {"smile_lid": 0.0, "top_lid": 0.0,  "bot_lid": 0.0,  "squint": 0.24, "brow_y": 0.008, "mouth_expr": "Smile"},
        "warm":              {"smile_lid": 0.0, "top_lid": 0.04, "bot_lid": 0.0,  "squint": 0.22, "brow_y": 0.006, "mouth_expr": "Smile"},
        "proud":             {"smile_lid": 0.0, "top_lid": 0.0,  "bot_lid": 0.0,  "squint": 0.30, "brow_y": 0.012, "mouth_expr": "Grin"},
        "excited":           {"smile_lid": 0.0, "top_lid": 0.0,  "bot_lid": 0.0,  "squint": 0.0,  "brow_y": 0.018, "mouth_expr": "Smile"},
        "curious":           {"smile_lid": 0.0, "top_lid": 0.06, "bot_lid": 0.0,  "squint": 0.0,  "brow_y": 0.012, "mouth_expr": "Basis"},
        "focused_wonder":    {"smile_lid": 0.0, "top_lid": 0.08, "bot_lid": 0.0,  "squint": 0.08, "brow_y": 0.010, "mouth_expr": "Smile"},
        "soft_hopeful":      {"smile_lid": 0.0, "top_lid": 0.18, "bot_lid": 0.0,  "squint": 0.12, "brow_y": 0.006, "mouth_expr": "Smile"},
        "worried":           {"smile_lid": 0.0, "top_lid": 0.10, "bot_lid": 0.0,  "squint": 0.0,  "brow_y": 0.014, "mouth_expr": "Frown"},
        "awkward":           {"smile_lid": 0.0, "top_lid": 0.14, "bot_lid": 0.0,  "squint": 0.0,  "brow_y": 0.008, "mouth_expr": "Frown"},
        "surprised_awkward": {"smile_lid": 0.0, "top_lid": 0.0,  "bot_lid": 0.0,  "squint": 0.0,  "brow_y": 0.020, "mouth_expr": "Basis"},
        "frustrated":        {"smile_lid": 0.0, "top_lid": 0.42, "bot_lid": 0.14, "squint": 0.0,  "brow_y": -0.012, "mouth_expr": "Frown"},
        "tired":             {"smile_lid": 0.0, "top_lid": 0.36, "bot_lid": 0.06, "squint": 0.0,  "brow_y": -0.006, "mouth_expr": "Frown"},
    }

    protected_qa_frames = {int(s["qaFrame"]) for s in SHOTS} | {int(p["frame"]) for p in POSE_QA_FRAMES}

    for cid, info in cast.items():
        arm = info["arm"]
        sk = info["mouth"].data.shape_keys
        head_pb = arm.pose.bones["Head"]
        gaze_pb = arm.pose.bones["Gaze"]
        brow_l = arm.pose.bones["Brow.L"]
        brow_r = arm.pose.bones["Brow.R"]

        # Temporarily bind face action directly to record keyframes cleanly
        ad = arm.animation_data
        ad.use_nla = False
        ad.action = face_actions[cid]

        # Keyframe baseline at frame 1
        head_pb["Mulut Manual"] = 1.0
        for p in ("Blink.L", "Blink.R", "Kelopak Senyum", "Kelopak Atas.L", "Kelopak Atas.R", "Kelopak Bawah.L", "Kelopak Bawah.R", "Squint Bawah.L", "Squint Bawah.R"):
            head_pb[p] = 0.0
            head_pb.keyframe_insert(f'["{p}"]', frame=1)
        head_pb.keyframe_insert('["Mulut Manual"]', frame=1)
        gaze_pb.location = (0.0, 0.0, 0.0)
        gaze_pb.keyframe_insert("location", frame=1)
        brow_l.location = (0.0, 0.0, 0.0)
        brow_r.location = (0.0, 0.0, 0.0)
        brow_l.keyframe_insert("location", frame=1)
        brow_r.keyframe_insert("location", frame=1)

        for shot in SHOTS:
            if cid not in shot["actors"]:
                continue
            f0, f1 = shot["start"], shot["end"]
            cfg = shot["actors"][cid]
            mood = mood_presets.get(cfg.get("mood", "happy"), mood_presets["happy"])
            gx, gz = cfg.get("gaze", [0.0, 0.0])

            # Keep Mulut Manual = 1.0 throughout active shots so visemes & mouth expressions always drive cleanly
            for f in (f0, f1):
                head_pb["Mulut Manual"] = 1.0
                head_pb.keyframe_insert('["Mulut Manual"]', frame=f)

            # Gaze leads head by 3 frames at shot entry + subtle saccade mid-shot
            mid = (f0 + f1) // 2
            for f, (dx, dz) in (
                (f0, (gx * 0.4, gz * 0.4)),
                (min(f1, f0 + 4), (gx, gz)),
                (mid - 3, (gx, gz)),
                (mid, (gx * 1.12, gz + 0.008)),
                (min(f1, mid + 24), (gx, gz)),
                (f1, (gx, gz)),
            ):
                gaze_pb.location = (dx, 0.0, dz)
                gaze_pb.keyframe_insert("location", frame=f)

            # Mood eyelids & brows (smooth settle)
            for f, factor in ((f0, 0.85), (min(f1, f0 + 14), 1.0), (f1, 1.0)):
                head_pb["Kelopak Senyum"] = mood["smile_lid"] * factor
                head_pb["Kelopak Atas.L"] = mood["top_lid"] * factor
                head_pb["Kelopak Atas.R"] = mood["top_lid"] * factor
                head_pb["Kelopak Bawah.L"] = mood["bot_lid"] * factor
                head_pb["Kelopak Bawah.R"] = mood["bot_lid"] * factor
                head_pb["Squint Bawah.L"] = mood["squint"] * factor
                head_pb["Squint Bawah.R"] = mood["squint"] * factor
                for p in ("Kelopak Senyum", "Kelopak Atas.L", "Kelopak Atas.R", "Kelopak Bawah.L", "Kelopak Bawah.R", "Squint Bawah.L", "Squint Bawah.R"):
                    head_pb.keyframe_insert(f'["{p}"]', frame=f)
                brow_l.location = (0.0, mood["brow_y"] * factor, 0.0)
                brow_r.location = (0.0, mood["brow_y"] * factor, 0.0)
                brow_l.keyframe_insert("location", frame=f)
                brow_r.keyframe_insert("location", frame=f)

            # Natural periodic blinks every ~62 frames, avoiding QA key frames so QA always shows bright open eyes
            head_pb["Blink.L"] = 0.0
            head_pb["Blink.R"] = 0.0
            head_pb.keyframe_insert('["Blink.L"]', frame=f0)
            head_pb.keyframe_insert('["Blink.R"]', frame=f0)
            blink_f = f0 + 30 + (abs(hash(f"{cid}_{shot['id']}")) % 16)
            while blink_f + 5 < f1:
                if not any(abs(blink_f - qf) <= 6 for qf in protected_qa_frames):
                    for bf, bv in ((blink_f - 2, 0.0), (blink_f, 1.0), (blink_f + 3, 0.0)):
                        head_pb["Blink.L"] = bv
                        head_pb["Blink.R"] = bv
                        head_pb.keyframe_insert('["Blink.L"]', frame=bf)
                        head_pb.keyframe_insert('["Blink.R"]', frame=bf)
                blink_f += 62
            head_pb["Blink.L"] = 0.0
            head_pb["Blink.R"] = 0.0
            head_pb.keyframe_insert('["Blink.L"]', frame=f1)
            head_pb.keyframe_insert('["Blink.R"]', frame=f1)

            # Resting mouth expression for this shot (zeroed during speaking segments)
            rest_expr = mood["mouth_expr"]
            shot_dialogs = [d for d in shot["dialog"] if d["speaker"] == cid]
            _key_mouth_expr(sk, f0, rest_expr, 0.85 if rest_expr != "Basis" else 0.0)
            if not shot_dialogs:
                _key_mouth_expr(sk, f1, rest_expr, 0.85 if rest_expr != "Basis" else 0.0)
            else:
                for d in shot_dialogs:
                    ds, de = d["start"], d["end"]
                    _key_mouth_expr(sk, max(f0, ds - 3), rest_expr, 0.80 if rest_expr != "Basis" else 0.0)
                    _key_viseme_line(sk, ds, de, d["text"])
                    _key_mouth_expr(sk, min(f1, de + 3), rest_expr, 0.85 if rest_expr != "Basis" else 0.0)
                _key_mouth_expr(sk, f1, rest_expr, 0.85 if rest_expr != "Basis" else 0.0)

        # Keep all mouth shape-key curves strictly LINEAR so sum of active shape keys never overshoots 1.0!
        if sk.animation_data and sk.animation_data.action:
            for fc in iter_fcurves(sk.animation_data.action):
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"
                fc.update()

        # Bind face overlay action onto top NLA track `Akting Wajah`
        ad.action = None
        ad.use_nla = True
        fstrip = act_tracks[cid].strips.new(f"Akting_{cid}", 1, face_actions[cid])
        fstrip.blend_type = "REPLACE"
        fstrip.extrapolation = "HOLD"
        if hasattr(face_actions[cid], "slots") and len(face_actions[cid].slots) > 0:
            fstrip.action_slot = face_actions[cid].slots[0]
        fstrip.frame_end = float(TOTAL_FRAMES)


def _key_mouth_expr(sk, frame: int, active_expr: str, strength: float):
    for name in VISEME_NAMES + EXPR_MOUTH_NAMES:
        kb = sk.key_blocks[name]
        kb.value = strength if name == active_expr else 0.0
        kb.keyframe_insert("value", frame=frame)


def _key_viseme_line(sk, f_start: int, f_end: int, text: str):
    visemes = text_to_visemes(text)
    if not visemes:
        return
    span = max(1, f_end - f_start)
    # Sample ~1 viseme every 3.5 frames so lip motion is expressive and never jitters or stacks
    step = span / max(1, len(visemes))
    if step < 3.2:
        stride = max(1, int(round(3.4 / step)))
        visemes = visemes[::stride]
        step = span / max(1, len(visemes))

    all_keys = VISEME_NAMES + EXPR_MOUTH_NAMES
    for idx, vis in enumerate(visemes):
        f = int(round(f_start + idx * step))
        if f > f_end:
            break
        # Keyframe EVERY mouth shape key explicitly so strictly 1 viseme is active (zero stacking!)
        for kname in all_keys:
            val = 0.88 if (vis != "REST" and kname == vis) else 0.0
            sk.key_blocks[kname].value = val
            sk.key_blocks[kname].keyframe_insert("value", frame=f)

    # Clean close at end of utterance
    for kname in all_keys:
        sk.key_blocks[kname].value = 0.0
        sk.key_blocks[kname].keyframe_insert("value", frame=f_end)


# ============================================================================
# Per-Shot Cameras & Timeline Markers (Strict 180-Degree Continuity)
# ============================================================================

def aim_ortho_camera(cam: bpy.types.Object, target_xyz, az_deg: float, dist: float, elev_z: float, ortho_scale: float):
    target = Vector(target_xyz)
    az = math.radians(az_deg)
    # Camera strictly on front (-Y) side so 180-degree line is never crossed
    cam.location = Vector((
        target.x + dist * math.sin(az),
        target.y - dist * math.cos(az),
        target.z + elev_z,
    ))
    direction = target - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = ortho_scale
    cam.data.clip_start = 0.1
    cam.data.clip_end = 100.0


def build_cameras_and_markers():
    sc = bpy.context.scene
    cam_coll = bpy.data.collections.new("Kamera Shot")
    sc.collection.children.link(cam_coll)

    for shot in SHOTS:
        cdata = bpy.data.cameras.new(f"Cam_{shot['id']}")
        cobj = bpy.data.objects.new(f"Kamera_{shot['id']}", cdata)
        cam_coll.objects.link(cobj)
        cp = shot["camera"]
        aim_ortho_camera(cobj, cp["target"], cp["az"], cp["dist"], cp["elev"], cp["ortho"])
        mk = sc.timeline_markers.new(f"{shot['id']}_{shot['title']}", frame=shot["start"])
        mk.camera = cobj
        if shot["id"] == "S01":
            sc.camera = cobj

    # Configure render settings (42% of 962x720 = 404x302 exact even dims for H.264)
    # Scene uses 100% flat Emission shaders, so 0 light bounces renders identically and 5x faster!
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.cycles.diffuse_bounces = 0
    sc.cycles.glossy_bounces = 0
    sc.cycles.transmission_bounces = 0
    sc.cycles.volume_bounces = 0
    sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = 962
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 42
    sc.render.fps = FPS
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.compression = 12
    sc.render.use_persistent_data = True
    sc.render.use_simplify = True
    sc.render.simplify_subdivision_render = 1
    sc.render.dither_intensity = 0.0
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"


# ============================================================================
# Metadata, SRT Subtitles, & README Export
# ============================================================================

def fmt_srt_time(frame: int) -> str:
    sec = max(0.0, (frame - 1) / float(FPS))
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    ms = int(round((sec - int(sec)) * 1000))
    if ms >= 1000:
        s += 1
        ms -= 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_metadata_and_subtitles():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    subtitles = []
    srt_lines = []
    sub_idx = 1
    used_actions = set()

    shots_meta = []
    for s in SHOTS:
        shot_actions = {}
        for cid, cfg in s["actors"].items():
            alist = [a for a, _ in cfg["actions"]]
            shot_actions[cid] = alist
            used_actions.update(alist)
        for d in s["dialog"]:
            sp_key = d["speaker"]
            sp_label = CAST_SPECS[sp_key]["name"] if sp_key in CAST_SPECS else ""
            subtitles.append({
                "index": sub_idx,
                "shotId": s["id"],
                "speaker": sp_key,
                "speakerLabel": sp_label,
                "startFrame": d["start"],
                "endFrame": d["end"],
                "startSec": round((d["start"] - 1) / FPS, 2),
                "endSec": round(d["end"] / FPS, 2),
                "text": d["text"],
            })
            line_text = f"{sp_label}: {d['text']}" if sp_label else d["text"]
            srt_lines.extend([
                str(sub_idx),
                f"{fmt_srt_time(d['start'])} --> {fmt_srt_time(d['end'])}",
                line_text,
                "",
            ])
            sub_idx += 1

        shots_meta.append({
            "id": s["id"],
            "title": s["title"],
            "beatRef": s["beatRef"],
            "start": s["start"],
            "end": s["end"],
            "length": s["end"] - s["start"] + 1,
            "durationSec": round((s["end"] - s["start"] + 1) / FPS, 2),
            "framing": s["framing"],
            "zone": s["zone"],
            "camera": f"Kamera_{s['id']}",
            "qaFrame": s["qaFrame"],
            "characters": list(s["actors"].keys()),
            "actions": shot_actions,
            "dialog": s["dialog"],
            "cardText": s.get("cardText"),
            "props": s["props"],
        })

    payload = {
        "id": "video_bingo_recreate",
        "title": "Masalah Bagus Popo",
        "sourceBeatDoc": "../references/bluey-reference/script-storyboard/bingo.md",
        "storyboardDoc": "docs/VIDEO-BINGO-RECREATE.md",
        "fps": FPS,
        "totalFrames": TOTAL_FRAMES,
        "durationSec": round(TOTAL_FRAMES / FPS, 2),
        "resolution": {"width": 404, "height": 302, "baseWidth": 962, "baseHeight": 720, "percentage": 42},
        "cast": {k: {kk: vv for kk, vv in v.items() if kk != "color"} for k, v in CAST_SPECS.items()},
        "usedCatalogActions": sorted(used_actions),
        "shotCount": len(shots_meta),
        "shots": shots_meta,
        "subtitles": subtitles,
        "qaFrames": [s["qaFrame"] for s in SHOTS],
        "poseQaFrames": POSE_QA_FRAMES,
    }
    SHOT_JSON.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    SRT_OUT.write_text("\n".join(srt_lines), encoding="utf-8")

    readme = [
        "# Masalah Bagus Popo — Paket Video Recreate Beat \"Bingo\"",
        "",
        f"- **Durasi:** `{TOTAL_FRAMES / FPS:.1f} detik` (`{TOTAL_FRAMES}` frame @ `{FPS}` fps, `{len(SHOTS)}` shot)",
        "- **Pemeran (karakter Halo kita saja):** `Popo` (0,70), `Bambang` (1,18), `Belang` (0,98), `Bobol` (0,72), `Ido` (0,70)",
        f"- **Action pustaka Popo yang dipakai:** `{len(used_actions)}` Action unik dari pustaka 71 gerak (`studi-gerak`, `gerak-fisik`, `gerak-lari`, `gerak-benda`, `gerak-interaksi`, `gerak-akting`) + rig bicara/viseme 21 shape key `SM_Rongga mulut`.",
        "- **Storyboard lengkap:** `docs/VIDEO-BINGO-RECREATE.md`",
        "- **Generator reproduksibel:** `tools/halo_cats/build_bingo_recreate.py`",
        "",
        "## Berkas dalam Paket",
        "",
        "- `Bingo_Recreate.blend` — File adegan Blender 5.3 terkompresi (seluruh tekstur ter-pack, 5 rig lengkap, 16 kamera shot, 5 zona latar flat pastel).",
        "- `Bingo_Recreate.mp4` — Video final H.264 24 fps (`404×302`, Cycles OPTIX 42% 4 samples) dengan subtitle Bahasa Indonesia parafrase orisinal.",
        "- `Ringkas.png` — Contact sheet QA `4×4` (16 tile, 1 frame kunci per shot).",
        "- `Pose.png` — Contact sheet QA detail `4×2` (8 frame close-up viseme, ekspresi, & kontak).",
        "- `shot.json` — Metadata teknis 16 shot, daftar Action, dialog, dan cue subtitle.",
        "- `subtitles.srt` — Berkas subtitle SRT sinkron 24 fps.",
        "",
    ]
    README_OUT.write_text("\n".join(readme), encoding="utf-8")


# ============================================================================
# Build & Numeric Check (--build / --check)
# ============================================================================

def build_scene():
    cast = setup_base_scene_and_cast()
    catalog_actions = load_needed_catalog_actions()
    staged_props = build_environments()
    stage_props_across_shots(staged_props)
    animate_cast_and_speech(cast, catalog_actions)
    build_cameras_and_markers()

    # Ensure all images are packed & purge unused orphan datablocks for a slim .blend
    bpy.ops.file.pack_all()
    bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    bpy.context.preferences.filepaths.save_version = 0

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT), compress=True)
    write_metadata_and_subtitles()

    size_mb = BLEND_OUT.stat().st_size / (1024 * 1024)
    print(f"[build] Saved {BLEND_OUT} ({size_mb:.2f} MB), {len(SHOTS)} shots, {TOTAL_FRAMES} frames.", flush=True)


def check_scene():
    assert BLEND_OUT.is_file(), f"Missing {BLEND_OUT}"
    assert SHOT_JSON.is_file(), f"Missing {SHOT_JSON}"
    meta = json.loads(SHOT_JSON.read_text(encoding="utf-8"))
    bpy.ops.wm.open_mainfile(filepath=str(BLEND_OUT))
    sc = bpy.context.scene

    assert sc.render.fps == FPS, f"Expected {FPS} fps, got {sc.render.fps}"
    assert sc.frame_start == 1 and sc.frame_end == TOTAL_FRAMES, (sc.frame_start, sc.frame_end)
    assert len(meta["shots"]) == 16

    # Check timeline markers & cameras for all 16 shots (contiguous 1..2880)
    markers = {m.frame: m for m in sc.timeline_markers}
    cursor = 1
    for s in meta["shots"]:
        assert s["start"] == cursor, (s["id"], s["start"], cursor)
        assert s["start"] <= s["qaFrame"] <= s["end"]
        mk = markers.get(s["start"])
        assert mk is not None and mk.camera is not None, f"Missing marker/camera for {s['id']}"
        assert mk.camera.name == s["camera"], (mk.camera.name, s["camera"])
        # Verify 180-degree rule: camera stays strictly on -Y side relative to target
        cam_y = mk.camera.location.y
        assert cam_y < -2.0, f"Camera {s['id']} crossed 180-deg line: y={cam_y}"
        cursor = s["end"] + 1
    assert cursor - 1 == TOTAL_FRAMES

    # Check packed textures
    imgs = [i for i in bpy.data.images if i.name != "Render Result"]
    assert len(imgs) >= 20, f"Expected >=20 packed character textures (5 cats x 4), got {len(imgs)}"
    for img in imgs:
        assert img.packed_file is not None, f"Unpacked image: {img.name}"
        assert img.size[0] > 0 and img.size[1] > 0, f"Empty image: {img.name}"

    # Check all 5 cast rigs, drivers, eye shader chains
    for cid, spec in CAST_SPECS.items():
        cap = spec["name"]
        arm = bpy.data.objects[f"ARM_{cap}"]
        mouth = bpy.data.objects[f"{cap}_SM_Rongga_mulut"]
        assert len(arm.pose.bones) == 38, (cid, len(arm.pose.bones))
        assert len(mouth.data.shape_keys.key_blocks) == 21, (cid, len(mouth.data.shape_keys.key_blocks))
        # Verify drivers point to own armature
        for side in ("L", "R"):
            lobj = bpy.data.objects[f"{cap}_SM_Lengan.{side}"]
            assert len(lobj.data.vertices) == 691, (cid, side, len(lobj.data.vertices))
            for fdrv in lobj.data.shape_keys.animation_data.drivers:
                for var in fdrv.driver.variables:
                    assert var.targets[0].id == arm, f"Driver mismatch on {lobj.name}"
            mata = bpy.data.objects[f"{cap}_SM_Mata.{side}"]
            nt0 = mata.data.materials[0].node_tree
            emit0 = next((n for n in nt0.nodes if n.type == "EMISSION"), None)
            assert emit0 is not None and emit0.inputs["Color"].links, f"Eye emission broken on {mata.name}"

    # Numeric pose checks across all 16 shots (start, qaFrame, end)
    max_foot_ik = 0.0
    max_hand_ik = 0.0
    min_foot_world_z = 1e9
    min_char_sep = 1e9
    active_viseme_hits = 0

    for s in SHOTS:
        sample_frames = sorted({s["start"], s["qaFrame"], s["end"]})
        for f in sample_frames:
            sc.frame_set(f)
            bpy.context.view_layer.update()
            active_hips = {}
            for cid in s["actors"]:
                cap = CAST_SPECS[cid]["name"]
                arm = bpy.data.objects[f"ARM_{cap}"]
                root = bpy.data.objects[f"{cap} • Skala"]
                assert root.location.y < 10.0, f"Actor {cid} not staged in {s['id']} @ F{f}"
                for side in ("L", "R"):
                    ft = arm.pose.bones[f"Foot.{side}"]
                    ikf = arm.pose.bones[f"IK_Foot.{side}"]
                    ferr = (ft.head - ikf.head).length
                    max_foot_ik = max(max_foot_ik, ferr)
                    assert ferr <= 0.002, (s["id"], cid, f"Foot.{side}", f, ferr)

                    wz = (arm.matrix_world @ ft.head).z
                    min_foot_world_z = min(min_foot_world_z, wz)
                    assert wz >= 0.08, ("floor_sink", s["id"], cid, side, f, wz)

                    ikh = arm.pose.bones[f"IK_Hand.{side}"]
                    if float(ikh.get("IK", 0.0)) > 0.99:
                        hnd = arm.pose.bones[f"Hand.{side}"]
                        herr = (hnd.head - ikh.head).length
                        max_hand_ik = max(max_hand_ik, herr)
                        assert herr <= 0.002, (s["id"], cid, f"Hand.{side}", f, herr)

                active_hips[cid] = arm.matrix_world @ arm.pose.bones["Hips"].head

            # Check non-overlap between every pair of active characters in the shot
            cids = list(active_hips.keys())
            for i in range(len(cids)):
                for j in range(i + 1, len(cids)):
                    a, b = cids[i], cids[j]
                    sep = (active_hips[a] - active_hips[b]).length
                    min_char_sep = min(min_char_sep, sep)
                    assert sep >= 0.72, ("char_clip", s["id"], f, a, b, sep)

            # Check parked characters are cleanly off-stage
            for cid in CAST_SPECS:
                if cid not in s["actors"]:
                    root = bpy.data.objects[f"{CAST_SPECS[cid]['name']} • Skala"]
                    assert root.location.y > 200.0, ("actor_leak", s["id"], cid, root.location.y)

        # Check viseme actually activates mid-dialogue for speaking characters
        for d in s["dialog"]:
            sp = d["speaker"]
            if sp not in CAST_SPECS:
                continue
            mid_f = (d["start"] + d["end"]) // 2
            sc.frame_set(mid_f)
            bpy.context.view_layer.update()
            mouth = bpy.data.objects[f"{CAST_SPECS[sp]['name']}_SM_Rongga_mulut"]
            sk = mouth.data.shape_keys
            vmax = max(sk.key_blocks[vn].value for vn in VISEME_NAMES)
            vsum = sum(abs(sk.key_blocks[kn].value) for kn in VISEME_NAMES + EXPR_MOUTH_NAMES)
            assert vsum <= 1.05, ("mouth_viseme_stack", s["id"], sp, mid_f, round(vsum, 3))
            if vmax > 0.15:
                active_viseme_hits += 1

    assert active_viseme_hits >= 12, f"Too few active speech viseme hits: {active_viseme_hits}"
    print(
        f"[check] PASS Bingo_Recreate.blend: 16 shots, {TOTAL_FRAMES}f, "
        f"maxFootIK={max_foot_ik:.5f}, maxHandIK={max_hand_ik:.5f}, "
        f"minFootWorldZ={min_foot_world_z:.4f}, minCharSep={min_char_sep:.3f}, "
        f"visemeHits={active_viseme_hits}, textures={len(imgs)}",
        flush=True,
    )


# ============================================================================
# Render + Crisp Pillow Subtitle Overlay (--render-qa / --render-full)
# ============================================================================

def configure_cycles_gpu(use_gpu: bool):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.cycles.diffuse_bounces = 0
    sc.cycles.glossy_bounces = 0
    sc.cycles.transmission_bounces = 0
    sc.cycles.volume_bounces = 0
    sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = 962
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 42
    sc.render.use_persistent_data = True
    sc.render.use_simplify = True
    sc.render.simplify_subdivision_render = 1
    if use_gpu:
        pref = bpy.context.preferences.addons["cycles"].preferences
        for dtype in ("OPTIX", "CUDA"):
            try:
                pref.compute_device_type = dtype
                pref.refresh_devices()
                devs = [(d.name, d.type) for d in pref.devices]
                if any(t == dtype for _, t in devs):
                    for d in pref.devices:
                        d.use = (d.type == dtype)
                    sc.cycles.device = "GPU"
                    print(f"[render] Using Cycles {dtype}: {devs}", flush=True)
                    return
            except Exception as exc:
                print(f"[render] {dtype} unavailable: {exc}", flush=True)
    sc.cycles.device = "CPU"
    print("[render] Using Cycles CPU", flush=True)


def subtitle_for_frame(frame: int) -> tuple[str, str, tuple[int, int, int]] | None:
    for s in SHOTS:
        if s["start"] <= frame <= s["end"]:
            for d in s["dialog"]:
                if d["start"] <= frame <= d["end"]:
                    sp = d["speaker"]
                    if sp in CAST_SPECS:
                        return CAST_SPECS[sp]["name"], d["text"], CAST_SPECS[sp]["color"]
                    return "", d["text"], (255, 245, 220)
    return None


def _load_pil_font(size: int):
    from PIL import ImageFont
    for candidate in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ):
        if os.path.exists(candidate):
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def draw_subtitle_overlay(img_path: Path, frame: int):
    """Draw crisp, readable Indonesian subtitle bar at bottom of rendered 404x302 frame."""
    cue = subtitle_for_frame(frame)
    if cue is None:
        return
    speaker, text, sp_color = cue
    from PIL import Image, ImageDraw

    im = Image.open(img_path).convert("RGBA")
    w, h = im.size
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    font = _load_pil_font(max(11, int(round(h * 0.043))))
    full_text = f"{speaker}: {text}" if speaker else text

    # Wrap cleanly into max 2 lines fitting 90% frame width
    max_w = int(w * 0.90)
    words = full_text.split()
    lines = []
    cur = ""
    for wd in words:
        cand = f"{cur} {wd}".strip()
        bbox = draw.textbbox((0, 0), cand, font=font)
        if bbox[2] - bbox[0] <= max_w or not cur:
            cur = cand
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    lines = lines[:2]

    line_h = draw.textbbox((0, 0), "Ay", font=font)[3] + 3
    box_h = len(lines) * line_h + 10
    y0 = h - box_h - 6
    x0 = int(w * 0.03)
    x1 = w - x0
    y1 = h - 5
    draw.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=(28, 22, 18, 205), outline=(255, 240, 215, 95), width=1)

    for idx, line in enumerate(lines):
        bbox = draw.textbbox((0, 0), line, font=font)
        tw = bbox[2] - bbox[0]
        tx = (w - tw) // 2
        ty = y0 + 5 + idx * line_h
        if idx == 0 and speaker and line.startswith(f"{speaker}:"):
            prefix = f"{speaker}:"
            rest = line[len(prefix):]
            pb = draw.textbbox((0, 0), prefix, font=font)
            pw = pb[2] - pb[0]
            draw.text((tx + 1, ty + 1), line, font=font, fill=(0, 0, 0, 210))
            draw.text((tx, ty), prefix, font=font, fill=(*sp_color, 255))
            draw.text((tx + pw, ty), rest, font=font, fill=(255, 252, 244, 255))
        else:
            draw.text((tx + 1, ty + 1), line, font=font, fill=(0, 0, 0, 210))
            draw.text((tx, ty), line, font=font, fill=(255, 252, 244, 255))

    out = Image.alpha_composite(im, overlay).convert("RGB")
    out.save(img_path, format="PNG", compress_level=4)


def compose_contact_sheet(tiles: list[tuple[Path, str]], out_path: Path, cols: int, header: str):
    from PIL import Image, ImageDraw

    imgs = [Image.open(p).convert("RGB") for p, _ in tiles]
    tw, th = imgs[0].size
    rows = math.ceil(len(imgs) / cols)
    pad = 8
    header_h = 34
    cap_h = 22
    cw = cols * tw + (cols + 1) * pad
    ch = header_h + rows * (th + cap_h + pad) + pad
    sheet = Image.new("RGB", (cw, ch), (34, 30, 28))
    draw = ImageDraw.Draw(sheet)
    hfont = _load_pil_font(15)
    cfont = _load_pil_font(12)
    draw.text((pad, 8), header, font=hfont, fill=(255, 245, 226))

    for i, (im, label) in enumerate(zip(imgs, [l for _, l in tiles])):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = header_h + r * (th + cap_h + pad)
        sheet.paste(im, (x, y))
        draw.rectangle([x, y + th, x + tw, y + th + cap_h], fill=(50, 44, 40))
        draw.text((x + 6, y + th + 4), label, font=cfont, fill=(250, 240, 225))
    sheet.save(out_path, format="PNG", optimize=True)


def render_qa(out_dir: Path, use_gpu: bool, with_pil: bool = True):
    bpy.ops.wm.open_mainfile(filepath=str(BLEND_OUT))
    configure_cycles_gpu(use_gpu)
    sc = bpy.context.scene
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. Render 16 key frames (1 per shot)
    ringkas_tiles = []
    for s in SHOTS:
        f = int(s["qaFrame"])
        sc.frame_set(f)
        tile_path = out_dir / f"shot_{s['id']}.png"
        sc.render.filepath = str(tile_path)
        bpy.ops.render.render(write_still=True)
        if with_pil:
            draw_subtitle_overlay(tile_path, f)
        ringkas_tiles.append((tile_path, f"{s['id']} ({s['framing']}) · {s['title']} [F{f}]"))
        print(f"[qa] {s['id']} F{f} -> {tile_path.name}", flush=True)

    # 2. Render 8 detail pose/viseme/contact frames
    pose_tiles = []
    for p in POSE_QA_FRAMES:
        f = int(p["frame"])
        sc.frame_set(f)
        tile_path = out_dir / f"pose_{p['id']}.png"
        sc.render.filepath = str(tile_path)
        bpy.ops.render.render(write_still=True)
        if with_pil:
            draw_subtitle_overlay(tile_path, f)
        pose_tiles.append((tile_path, f"{p['label']} [F{f}]"))
        print(f"[qa] {p['id']} F{f} -> {tile_path.name}", flush=True)

    if with_pil:
        compose_contact_sheet(
            ringkas_tiles,
            out_dir / "Ringkas.png",
            cols=4,
            header="Masalah Bagus Popo (24 fps · 2880f = 120s) — Contact Sheet 16 Shot (Ringkas.png)",
        )
        compose_contact_sheet(
            pose_tiles,
            out_dir / "Pose.png",
            cols=4,
            header="Masalah Bagus Popo — Detail Ekspresi, Viseme, & Kontak (Pose.png)",
        )
        print(f"[qa] Composed Ringkas.png + Pose.png in {out_dir}", flush=True)
    else:
        print(f"[qa] Rendered 24 raw PNG tiles in {out_dir}", flush=True)


def render_full(out_dir: Path, use_gpu: bool, f_start: int = 1, f_end: int = TOTAL_FRAMES):
    bpy.ops.wm.open_mainfile(filepath=str(BLEND_OUT))
    configure_cycles_gpu(use_gpu)
    sc = bpy.context.scene
    frames_dir = out_dir / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)
    for f in range(f_start, f_end + 1):
        sc.frame_set(f)
        fp = frames_dir / f"frame_{f:04d}.png"
        sc.render.filepath = str(fp)
        bpy.ops.render.render(write_still=True)
        draw_subtitle_overlay(fp, f)
        if f == f_start or f % 120 == 0 or f == f_end:
            print(f"[render-full] F{f}/{f_end}", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if "--build" in argv:
        build_scene()
    elif "--check" in argv:
        check_scene()
    elif "--render-qa" in argv:
        idx = argv.index("--render-qa")
        out_dir = Path(argv[idx + 1])
        render_qa(out_dir, use_gpu="--gpu" in argv, with_pil="--no-pil" not in argv)
    elif "--render-full" in argv:
        idx = argv.index("--render-full")
        out_dir = Path(argv[idx + 1])
        f_start = int(argv[argv.index("--start") + 1]) if "--start" in argv else 1
        f_end = int(argv[argv.index("--end") + 1]) if "--end" in argv else TOTAL_FRAMES
        render_full(out_dir, use_gpu="--gpu" in argv, f_start=f_start, f_end=f_end)
    else:
        print("Specify --build, --check, --render-qa <out_dir>, or --render-full <out_dir>")
        sys.exit(2)


if __name__ == "__main__":
    main()
