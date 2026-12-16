"""Build, validate, and render the Bluey-style Scene Library "Peta Bintang Ruang Tamu".

A coherent 16-shot single-location sequence (960 frames = 40.0s @ 24 fps) featuring ONLY our
Halo cat characters (Popo, Cupi, Bambang, Bobol) copied cleanly from existing verified packs
without modifying any source `.blend` files, reusing Popo's 71-action motion library + 21-shape-key
speech/viseme rig.

Demonstrates full cinematographic coverage in one coherent living-room sequence:
  - All 6 required framings: Wide (WS), Long (LS), Medium (MS), MCU, CU, Insert
  - All 3 required camera angles: Sejajar Mata (eye_level), Rendah (low_angle), Tinggi (high_angle)
  - Strict 180-degree axis continuity (all 16 cameras on the -Y side of Y=0.35 action line)
  - Consistent screen direction & 3 paired Shot/Reverse-Shot eyeline matches + 2 Insert chains

Usage (Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/build_scene_library.py -- --build
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/build_scene_library.py -- --check
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/build_scene_library.py -- --render-qa <raw_dir> [--gpu]
"""

from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
ROOT = THIS_DIR.parents[1]
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))

_COMPOSE_ONLY = "--compose-qa" in sys.argv
if not _COMPOSE_ONLY:
    import bpy
    from mathutils import Vector
    import physical_props as props  # noqa: E402
    from profiles import rgba  # noqa: E402

OUT_DIR = ROOT / "characters" / "popo" / "scene-library"
BLEND_OUT = OUT_DIR / "Scene_Library.blend"
SHOT_JSON = OUT_DIR / "shot.json"
README_OUT = OUT_DIR / "README.md"

FPS = 24
SHOT_LEN = 60
TOTAL_FRAMES = 16 * SHOT_LEN  # 960 frames = 40.0s @ 24 fps
AXIS_Y = 0.35  # 180-degree East-West action line; ALL cameras strictly at Y < AXIS_Y (-Y side)

POPO_DIR = ROOT / "characters" / "popo"
POPO_BICARA_BLEND = POPO_DIR / "bicara" / "Popo_Bicara.blend"

CAST_SPECS = {
    "popo": {
        "name": "Popo",
        "role": "Anak kecil utama — pemimpin Peta Bintang (sisi kiri sumbu)",
        "scale": 0.70,
        "source": "characters/popo/bicara/Popo_Bicara.blend",
        "color": (255, 248, 232),
        "screenSide": "left",
    },
    "cupi": {
        "name": "Cupi",
        "role": "Kakak kreatif bermata heterokromia — pemandu peta (sisi kanan meja)",
        "scale": 0.96,
        "source": "characters/cupi/gerak-popo/Cupi_Gerak_Popo.blend",
        "color": (196, 232, 255),
        "screenSide": "right",
    },
    "bambang": {
        "name": "Bambang",
        "role": "Ayah/dewasa tinggi — membawa bintang kayu (sisi kanan belakang)",
        "scale": 1.18,
        "source": "characters/bambang/gerak-popo/Bambang_Gerak_Popo.blend",
        "color": (255, 214, 138),
        "screenSide": "right",
    },
    "bobol": {
        "name": "Bobol",
        "role": "Sahabat kecil ceria — masuk dari pintu kiri membawa bola toska",
        "scale": 0.72,
        "source": "characters/bobol/gerak-popo/Bobol_Gerak_Popo.blend",
        "color": (255, 186, 114),
        "screenSide": "left",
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

ANGLE_LABELS = {
    "eye_level": "Sejajar Mata",
    "low_angle": "Rendah",
    "high_angle": "Tinggi",
}

FRAMING_CODES = {
    "Wide": "WS",
    "Long": "LS",
    "Medium": "MS",
    "MCU": "MCU",
    "CU": "CU",
    "Insert": "INS",
}

# Fixed landmark positions in our single living room location (matching backgrounds/living_room.jpg)
DESK_POS = (0.45, 0.55, 0.0)
DESK_SCALE = 0.72  # top surface z = 0.505 * 0.72 = 0.364

# ============================================================================
# Declarative 16-Shot Bluey-Style Scene Library (960f = 40.0s @ 24 fps)
# ============================================================================
# Camera convention:
#   cam.x = target.x + dist * cos(pitch_cam) * sin(az)
#   cam.y = target.y - dist * cos(pitch_cam) * cos(az)   <-- strictly on -Y side of AXIS_Y!
#   cam.z = target.z - dist * sin(pitch_deg)
# where pitch_deg > 0 means camera is BELOW target looking UP (low_angle),
#       pitch_deg < 0 means camera is ABOVE target looking DOWN (high_angle),
#       |pitch_deg| <= 5 means eye_level.
#
# Screen direction & 180-degree rule:
#   - Popo & Bobol stand on LEFT (X < 0.3), rotZ > 0, gaze.x > 0 -> face/look screen_right (+X)
#   - Cupi & Bambang stand on RIGHT (X > 0.7), rotZ < 0, gaze.x < 0 -> face/look screen_left (-X)
#   - Shot/Reverse-Shot cameras stay strictly on -Y side (az in [-24, +24]).

SHOTS: list[dict] = [
    {
        "id": "S01",
        "title": "Pembuka Ruang Keluarga",
        "beat": "Menetapkan geografi ruang keluarga pastel, sumbu aksi, meja gambar, dan tiga pemeran awal.",
        "start": 1,
        "end": 60,
        "qaFrame": 34,
        "framing": "Wide",
        "angle": "eye_level",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "popo", "screenSide": "left", "lookDir": "screen_right", "pairId": None, "note": "Establishing sumbu 180°: Popo kiri menghadap kanan ke Cupi & Bambang"},
        "camera": {"target": [0.15, 0.45, 1.48], "az": 0.0, "pitch": -2.0, "dist": 10.6, "lens": 48.0},
        "actors": {
            "popo": {"pos": [-1.05, 0.25, 0.0], "rotZ": 26.0, "actions": [("AN_Popo_06_sway", True)], "mood": "happy", "gaze": [0.052, 0.0]},
            "cupi": {"pos": [1.52, 0.45, 0.0], "rotZ": -26.0, "actions": [("AN_Popo_focus_art_and_person", True)], "mood": "warm", "gaze": [-0.052, -0.01]},
            "bambang": {"pos": [2.72, 1.05, 0.0], "rotZ": -22.0, "actions": [("AN_Popo_46_soften", True)], "mood": "warm", "gaze": [-0.048, -0.025]},
        },
        "dialog": [
            {"speaker": "popo", "start": 10, "end": 54, "text": "Wah, ruang tamu cerah sekali! Ayo bikin peta bintang!"},
        ],
        "props": {"bola": "hidden", "bintang": "shelf"},
    },
    {
        "id": "S02",
        "title": "Bobol Masuk dari Pintu Kiri",
        "beat": "Bobol berlari masuk dari pintu lorong kiri membawa bola toska; arah layar kiri-ke-kanan konsisten.",
        "start": 61,
        "end": 120,
        "qaFrame": 94,
        "framing": "Long",
        "angle": "eye_level",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "bobol", "screenSide": "left", "lookDir": "screen_right", "pairId": None, "note": "Gerak masuk dari pintu kiri ke kanan layar; Popo menoleh menyambut lalu tatap ke meja"},
        "camera": {"target": [-0.85, 0.35, 1.38], "az": -8.0, "pitch": -1.5, "dist": 10.6, "lens": 56.0},
        "actors": {
            "bobol": {"pos": [-2.75, 0.22, 0.0], "rotZ": 42.0, "actions": [("AN_Popo_12_kicks", True)], "mood": "excited", "gaze": [0.060, 0.0]},
            "popo": {"pos": [-0.75, 0.28, 0.0], "rotZ": -26.0, "actions": [("AN_Popo_25_glance", True)], "mood": "happy", "gaze": [-0.055, 0.0]},
            "cupi": {"pos": [1.55, 0.48, 0.0], "rotZ": -28.0, "actions": [("AN_Popo_49_present", True)], "mood": "happy", "gaze": [-0.055, 0.0]},
        },
        "dialog": [
            {"speaker": "bobol", "start": 70, "end": 114, "text": "Tunggu aku! Aku bawa bola toska buat main bareng!"},
        ],
        "props": {"bola": "entry_left", "bintang": "shelf"},
    },
    {
        "id": "S03",
        "title": "Dua Sahabat di Meja Peta",
        "beat": "Two-shot Popo (kiri) dan Cupi (kanan) mengapit meja gambar, mengunci posisi sumbu 180°.",
        "start": 121,
        "end": 180,
        "qaFrame": 152,
        "framing": "Medium",
        "angle": "eye_level",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "popo", "screenSide": "left", "lookDir": "screen_right", "pairId": None, "note": "Two-shot seimbang: Popo kiri tatap kanan, Cupi kanan tatap kiri"},
        "camera": {"target": [0.32, 0.38, 1.56], "az": 4.0, "pitch": -2.0, "dist": 9.2, "lens": 68.0},
        "actors": {
            "popo": {"pos": [-0.88, 0.25, 0.0], "rotZ": 34.0, "actions": [("AN_Popo_43_explain", True)], "mood": "excited", "gaze": [0.058, 0.01]},
            "cupi": {"pos": [1.45, 0.42, 0.0], "rotZ": -36.0, "actions": [("AN_Popo_table_hold_talk", True)], "mood": "warm", "gaze": [-0.058, -0.015]},
        },
        "dialog": [
            {"speaker": "popo", "start": 130, "end": 174, "text": "Kita taruh tanda bintang di tengah kertas ini ya!"},
        ],
        "props": {"bola": "left_rug", "bintang": "shelf"},
    },
    {
        "id": "S04",
        "title": "Popo Bertanya ke Kanan",
        "beat": "Pasangan Eyeline A1: MCU Popo di sisi kiri bingkai menatap ke kanan layar menuju Cupi.",
        "start": 181,
        "end": 240,
        "qaFrame": 212,
        "framing": "MCU",
        "angle": "eye_level",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "popo", "screenSide": "left", "lookDir": "screen_right", "pairId": "pair_A", "note": "Pasangan Eyeline A1 (MCU Popo ↔ S05 MCU Cupi): kamera sisi -Y, Popo kiri menatap kanan"},
        "camera": {"target": [-0.62, 0.25, 1.42], "az": 16.0, "pitch": -1.0, "dist": 7.1, "lens": 92.0},
        "actors": {
            "popo": {"pos": [-0.88, 0.25, 0.0], "rotZ": 48.0, "actions": [("AN_Popo_49_present", True)], "mood": "curious", "gaze": [0.064, 0.008]},
            "cupi": {"pos": [1.45, 0.42, 0.0], "rotZ": -36.0, "actions": [("AN_Popo_46_soften", True)], "mood": "warm", "gaze": [-0.058, -0.01]},
        },
        "dialog": [
            {"speaker": "popo", "start": 190, "end": 234, "text": "Tapi keping bintang kayunya di mana ya, Cupi?"},
        ],
        "props": {"bola": "left_rug", "bintang": "shelf"},
    },
    {
        "id": "S05",
        "title": "Cupi Menjawab ke Kiri",
        "beat": "Pasangan Eyeline A2 (reverse shot di sisi -Y yang sama): MCU Cupi di kanan menatap kiri ke Popo.",
        "start": 241,
        "end": 300,
        "qaFrame": 272,
        "framing": "MCU",
        "angle": "eye_level",
        "screenDir": "right_to_left",
        "eyeline": {"subject": "cupi", "screenSide": "right", "lookDir": "screen_left", "pairId": "pair_A", "note": "Pasangan Eyeline A2 (reverse S04, tetap sisi -Y): Cupi kanan menatap kiri, heterokromia tajam"},
        "camera": {"target": [1.14, 0.42, 2.02], "az": -16.0, "pitch": -1.0, "dist": 8.2, "lens": 88.0},
        "actors": {
            "popo": {"pos": [-0.88, 0.25, 0.0], "rotZ": 38.0, "actions": [("AN_Popo_hold_doubt_gaze", True)], "mood": "curious", "gaze": [0.060, 0.01]},
            "cupi": {"pos": [1.45, 0.42, 0.0], "rotZ": -54.0, "actions": [("AN_Popo_43_explain", True)], "mood": "warm", "gaze": [-0.064, -0.012]},
        },
        "dialog": [
            {"speaker": "cupi", "start": 250, "end": 294, "text": "Coba cek dekat meja gambar dan bantal dulu, Po!"},
        ],
        "props": {"bola": "left_rug", "bintang": "shelf"},
    },
    {
        "id": "S06",
        "title": "Insert Peta & Krayon di Meja",
        "beat": "Cut-in sudut tinggi memperlihatkan kertas peta gambar & krayon di meja sesuai arah pandang S05.",
        "start": 301,
        "end": 360,
        "qaFrame": 330,
        "framing": "Insert",
        "angle": "high_angle",
        "screenDir": "neutral_insert",
        "eyeline": {"subject": "meja_gambar", "screenSide": "center", "lookDir": "down_to_prop", "pairId": "insert_A", "note": "Cut-in dari S05 ke meja gambar (top-down high angle); kertas peta + krayon koral/toska utuh"},
        "camera": {"target": [DESK_POS[0], DESK_POS[1], 0.36], "az": 6.0, "pitch": -34.0, "dist": 4.2, "lens": 108.0},
        "actors": {
            "popo": {"pos": [-1.25, 0.25, 0.0], "rotZ": 30.0, "actions": [("AN_Popo_hold_doubt_gaze", True)], "mood": "curious", "gaze": [0.055, -0.02]},
            "cupi": {"pos": [1.65, 0.42, 0.0], "rotZ": -30.0, "actions": [("AN_Popo_focus_art_and_person", True)], "mood": "warm", "gaze": [-0.055, -0.03]},
        },
        "dialog": [],
        "props": {"bola": "left_rug", "bintang": "shelf"},
    },
    {
        "id": "S07",
        "title": "Mencari di Karpet dari Atas",
        "beat": "Long shot sudut tinggi memperlihatkan blocking lantai, bola toska menggelinding, dan posisi tiga anak.",
        "start": 361,
        "end": 420,
        "qaFrame": 392,
        "framing": "Long",
        "angle": "high_angle",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "bobol", "screenSide": "left", "lookDir": "screen_right", "pairId": None, "note": "Sudut tinggi mengungkap ruang lantai & karpet oval penuh; Bobol kiri dorong bola ke arah Popo"},
        "camera": {"target": [-0.15, 0.35, 1.24], "az": -8.0, "pitch": -24.0, "dist": 10.6, "lens": 58.0},
        "actors": {
            "bobol": {"pos": [-2.05, 0.15, 0.0], "rotZ": 18.0, "actions": [("AN_Popo_catch", True)], "mood": "excited", "gaze": [0.058, -0.025]},
            "popo": {"pos": [-0.72, 0.30, 0.0], "rotZ": 22.0, "actions": [("AN_Popo_ball_peek", True)], "mood": "curious", "gaze": [0.045, -0.02]},
            "cupi": {"pos": [1.55, 0.50, 0.0], "rotZ": -30.0, "actions": [("AN_Popo_explain_to_hip", True)], "mood": "warm", "gaze": [-0.055, -0.02]},
        },
        "dialog": [
            {"speaker": "bobol", "start": 370, "end": 414, "text": "Eh, bolaku menggelinding dekat bantal, bukan bintangnya!"},
        ],
        "props": {"bola": "roll_rug", "bintang": "shelf"},
    },
    {
        "id": "S08",
        "title": "Bambang Tiba Membawa Bintang",
        "beat": "Pasangan Eyeline B1: Medium sudut rendah (POV anak) menengadah ke Bambang yang tinggi di sisi kanan.",
        "start": 421,
        "end": 480,
        "qaFrame": 452,
        "framing": "Medium",
        "angle": "low_angle",
        "screenDir": "right_to_left",
        "eyeline": {"subject": "bambang", "screenSide": "right", "lookDir": "screen_left_down", "pairId": "pair_B", "note": "Pasangan Eyeline B1 (Sudut Rendah): kamera rendah menengadah ke Bambang kanan yang menunduk ke kiri"},
        "camera": {"target": [1.80, 0.65, 2.38], "az": -15.0, "pitch": 15.0, "dist": 9.0, "lens": 72.0},
        "actors": {
            "bambang": {"pos": [2.05, 0.65, 0.0], "rotZ": -54.0, "actions": [("AN_Popo_49_present", True)], "mood": "proud", "gaze": [-0.060, -0.048]},
            "popo": {"pos": [-0.88, 0.25, 0.0], "rotZ": 34.0, "actions": [("AN_Popo_06_sway", True)], "mood": "excited", "gaze": [0.060, 0.048]},
        },
        "dialog": [
            {"speaker": "bambang", "start": 430, "end": 474, "text": "Aha! Lihat apa yang Ayah temukan di rak buku!"},
        ],
        "props": {"bola": "front_left", "bintang": "bambang_hand"},
    },
    {
        "id": "S09",
        "title": "Popo Kagum Menengadah",
        "beat": "Pasangan Eyeline B2: CU Popo sudut rendah dari kiri menengadah ke kanan-atas menyambung S08.",
        "start": 481,
        "end": 540,
        "qaFrame": 512,
        "framing": "CU",
        "angle": "low_angle",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "popo", "screenSide": "left", "lookDir": "screen_right_up", "pairId": "pair_B", "note": "Pasangan Eyeline B2 (match vertikal S08 & S10): Popo kiri menengadah kanan-atas ke Bambang"},
        "camera": {"target": [-0.68, 0.25, 1.54], "az": 16.0, "pitch": 13.0, "dist": 6.1, "lens": 106.0},
        "actors": {
            "popo": {"pos": [-0.88, 0.25, 0.0], "rotZ": 36.0, "actions": [("AN_Popo_plead_hands_cheek", True)], "mood": "excited", "gaze": [0.062, 0.050]},
            "bambang": {"pos": [2.05, 0.65, 0.0], "rotZ": -34.0, "actions": [("AN_Popo_46_soften", True)], "mood": "warm", "gaze": [-0.058, -0.048]},
        },
        "dialog": [
            {"speaker": "popo", "start": 490, "end": 534, "text": "Wah! Itu bintang emas untuk peta kita!"},
        ],
        "props": {"bola": "front_left", "bintang": "bambang_hand"},
    },
    {
        "id": "S10",
        "title": "Senyum Bambang Menunduk",
        "beat": "Pasangan Eyeline B3: CU Bambang sudut tinggi menunduk ke kiri-bawah menjawab Popo.",
        "start": 541,
        "end": 600,
        "qaFrame": 572,
        "framing": "CU",
        "angle": "high_angle",
        "screenDir": "right_to_left",
        "eyeline": {"subject": "bambang", "screenSide": "right", "lookDir": "screen_left_down", "pairId": "pair_B", "note": "Pasangan Eyeline B3 (reverse S09, tetap sisi -Y): Bambang kanan menunduk kiri-bawah ke Popo"},
        "camera": {"target": [1.80, 0.65, 2.38], "az": -18.0, "pitch": -16.0, "dist": 8.4, "lens": 82.0},
        "actors": {
            "bambang": {"pos": [2.05, 0.65, 0.0], "rotZ": -56.0, "actions": [("AN_Popo_46_soften", True)], "mood": "warm", "gaze": [-0.064, -0.052]},
            "popo": {"pos": [-0.88, 0.25, 0.0], "rotZ": 36.0, "actions": [("AN_Popo_06_sway", True)], "mood": "happy", "gaze": [0.060, 0.048]},
        },
        "dialog": [
            {"speaker": "bambang", "start": 550, "end": 594, "text": "Ayo pasang sama-sama, tapi Popo yang memimpin ya."},
        ],
        "props": {"bola": "front_left", "bintang": "desk_center"},
    },
    {
        "id": "S11",
        "title": "Insert Bintang Emas di Meja",
        "beat": "Cut-in sejajar permukaan meja memperlihatkan bintang kayu emas tepat di atas kertas peta.",
        "start": 601,
        "end": 660,
        "qaFrame": 630,
        "framing": "Insert",
        "angle": "eye_level",
        "screenDir": "neutral_insert",
        "eyeline": {"subject": "bintang_kayu", "screenSide": "center", "lookDir": "eye_level_prop", "pairId": "insert_B", "note": "Tabletop insert sejajar mata: bintang emas + kertas peta + krayon tanpa tertutup teks"},
        "camera": {"target": [DESK_POS[0] - 0.02, DESK_POS[1], 0.56], "az": -4.0, "pitch": -3.0, "dist": 4.4, "lens": 112.0},
        "actors": {
            "popo": {"pos": [-1.45, 0.25, 0.0], "rotZ": 32.0, "actions": [("AN_Popo_06_sway", True)], "mood": "happy", "gaze": [0.055, -0.02]},
            "cupi": {"pos": [2.25, 0.45, 0.0], "rotZ": -32.0, "actions": [("AN_Popo_46_soften", True)], "mood": "warm", "gaze": [-0.055, -0.02]},
        },
        "dialog": [],
        "props": {"bola": "front_left", "bintang": "desk_center"},
    },
    {
        "id": "S12",
        "title": "Popo Memasang Bintang",
        "beat": "Match on action dari S11: Medium shot Popo gembira memasang bintang disambut Bobol dan Cupi.",
        "start": 661,
        "end": 720,
        "qaFrame": 692,
        "framing": "Medium",
        "angle": "eye_level",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "popo", "screenSide": "left", "lookDir": "screen_right", "pairId": "insert_B", "note": "Match on action dari Insert S11: Popo kiri mengarah ke bintang di meja tengah, Cupi kanan ikut senang"},
        "camera": {"target": [0.05, 0.38, 1.50], "az": -6.0, "pitch": -1.5, "dist": 9.5, "lens": 66.0},
        "actors": {
            "bobol": {"pos": [-1.95, 0.35, 0.0], "rotZ": 28.0, "actions": [("AN_Popo_12_kicks", True)], "mood": "happy", "gaze": [0.055, 0.0]},
            "popo": {"pos": [-0.72, 0.25, 0.0], "rotZ": 28.0, "actions": [("AN_Popo_pickup", True)], "mood": "proud", "gaze": [0.055, -0.01]},
            "cupi": {"pos": [1.55, 0.45, 0.0], "rotZ": -30.0, "actions": [("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [-0.055, -0.01]},
        },
        "dialog": [
            {"speaker": "popo", "start": 670, "end": 714, "text": "Hore! Bintangnya pas sekali di tengah peta!"},
        ],
        "props": {"bola": "front_left", "bintang": "desk_center"},
    },
    {
        "id": "S13",
        "title": "Bobol Mengajak Bertualang",
        "beat": "Pasangan Eyeline C1: MCU Bobol di sisi kiri bingkai mengajak Cupi & Bambang di kanan.",
        "start": 721,
        "end": 780,
        "qaFrame": 752,
        "framing": "MCU",
        "angle": "eye_level",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "bobol", "screenSide": "left", "lookDir": "screen_right", "pairId": "pair_C", "note": "Pasangan Eyeline C1 (MCU Bobol ↔ S14 MCU Rendah Cupi): Bobol kiri menatap kanan"},
        "camera": {"target": [-1.62, 0.32, 1.46], "az": 18.0, "pitch": -1.0, "dist": 7.3, "lens": 90.0},
        "actors": {
            "bobol": {"pos": [-1.92, 0.32, 0.0], "rotZ": 44.0, "actions": [("AN_Popo_redirect_invite_lr", True)], "mood": "excited", "gaze": [0.064, 0.008]},
            "cupi": {"pos": [1.50, 0.45, 0.0], "rotZ": -34.0, "actions": [("AN_Popo_46_soften", True)], "mood": "happy", "gaze": [-0.058, 0.0]},
        },
        "dialog": [
            {"speaker": "bobol", "start": 730, "end": 774, "text": "Sekarang kita main petualangan ruang tamu, yuk!"},
        ],
        "props": {"bola": "front_left", "bintang": "desk_center"},
    },
    {
        "id": "S14",
        "title": "Cupi Siap Memandu Peta",
        "beat": "Pasangan Eyeline C2 (reverse shot sudut rendah, tetap sisi -Y): MCU Cupi di kanan menatap kiri.",
        "start": 781,
        "end": 840,
        "qaFrame": 812,
        "framing": "MCU",
        "angle": "low_angle",
        "screenDir": "right_to_left",
        "eyeline": {"subject": "cupi", "screenSide": "right", "lookDir": "screen_left", "pairId": "pair_C", "note": "Pasangan Eyeline C2 (reverse S13): Cupi kanan menatap kiri dengan sudut rendah penuh semangat"},
        "camera": {"target": [1.22, 0.45, 2.08], "az": -18.0, "pitch": 13.0, "dist": 8.0, "lens": 88.0},
        "actors": {
            "bobol": {"pos": [-1.92, 0.32, 0.0], "rotZ": 38.0, "actions": [("AN_Popo_06_sway", True)], "mood": "happy", "gaze": [0.055, 0.0]},
            "cupi": {"pos": [1.50, 0.45, 0.0], "rotZ": -28.0, "actions": [("AN_Popo_47_point", True)], "mood": "proud", "gaze": [-0.064, -0.01]},
        },
        "dialog": [
            {"speaker": "cupi", "start": 790, "end": 834, "text": "Setuju! Aku jadi pemandu peta bintangnya!"},
        ],
        "props": {"bola": "front_left", "bintang": "desk_center"},
    },
    {
        "id": "S15",
        "title": "Popo Siap Berangkat",
        "beat": "Close-up sejajar mata Popo tersenyum bangga dengan viseme bicara & tatapan hangat ke tim.",
        "start": 841,
        "end": 900,
        "qaFrame": 872,
        "framing": "CU",
        "angle": "eye_level",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "popo", "screenSide": "left", "lookDir": "screen_right", "pairId": None, "note": "CU puncak emosi Popo di sisi kiri menghadap kanan ke tim sebelum wide penutup"},
        "camera": {"target": [-0.68, 0.25, 1.44], "az": 14.0, "pitch": 1.0, "dist": 6.4, "lens": 100.0},
        "actors": {
            "popo": {"pos": [-0.85, 0.25, 0.0], "rotZ": 32.0, "actions": [("AN_Popo_44_rub", True)], "mood": "proud", "gaze": [0.054, 0.005]},
        },
        "dialog": [
            {"speaker": "popo", "start": 850, "end": 894, "text": "Tim Bintang Ruang Tamu siap berangkat!"},
        ],
        "props": {"bola": "front_left", "bintang": "desk_center"},
    },
    {
        "id": "S16",
        "title": "Penutup Empat Sahabat dari Atas",
        "beat": "Wide shot sudut tinggi (bookend S01): keempat karakter berkumpul mengelilingi peta bintang.",
        "start": 901,
        "end": 960,
        "qaFrame": 932,
        "framing": "Wide",
        "angle": "high_angle",
        "screenDir": "left_to_right",
        "eyeline": {"subject": "popo", "screenSide": "left", "lookDir": "screen_right", "pairId": None, "note": "Bookend Wide High-Angle: Bobol & Popo kiri, meja peta tengah, Cupi & Bambang kanan — sumbu 180° utuh"},
        "camera": {"target": [0.15, 0.45, 1.38], "az": 0.0, "pitch": -20.0, "dist": 10.8, "lens": 46.0},
        "actors": {
            "bobol": {"pos": [-2.52, 0.25, 0.0], "rotZ": 26.0, "actions": [("AN_Popo_join_group_huddle", True)], "mood": "happy", "gaze": [0.050, 0.0]},
            "popo": {"pos": [-1.12, 0.15, 0.0], "rotZ": 22.0, "actions": [("AN_Popo_spin_star", True)], "mood": "proud", "gaze": [0.045, 0.008]},
            "cupi": {"pos": [1.62, 0.25, 0.0], "rotZ": -24.0, "actions": [("AN_Popo_laugh_together", True)], "mood": "happy", "gaze": [-0.048, -0.005]},
            "bambang": {"pos": [3.02, 0.72, 0.0], "rotZ": -26.0, "actions": [("AN_Popo_head_pat_receive", True)], "mood": "warm", "gaze": [-0.052, -0.025]},
        },
        "dialog": [
            {"speaker": "popo", "start": 910, "end": 954, "text": "Ayo mulai petualangannya, semuanya!"},
        ],
        "props": {"bola": "front_left", "bintang": "desk_center"},
    },
]

# 8 focused continuity & angle comparison panels for Pose.png (4x2 grid)
POSE_QA_FRAMES = [
    {"id": "P01", "shot": "S04", "frame": 204, "label": "P01 S04 · Pair A1: Popo MCU -> Kanan"},
    {"id": "P02", "shot": "S05", "frame": 264, "label": "P02 S05 · Pair A2: Cupi MCU <- Kiri"},
    {"id": "P03", "shot": "S08", "frame": 444, "label": "P03 S08 · Pair B1: Bambang MS Rendah"},
    {"id": "P04", "shot": "S09", "frame": 506, "label": "P04 S09 · Pair B2: Popo CU Rendah"},
    {"id": "P05", "shot": "S10", "frame": 564, "label": "P05 S10 · Pair B3: Bambang CU Tinggi"},
    {"id": "P06", "shot": "S11", "frame": 630, "label": "P06 S11 · Insert Bintang (Sejajar)"},
    {"id": "P07", "shot": "S13", "frame": 744, "label": "P07 S13 · Pair C1: Bobol MCU -> Kanan"},
    {"id": "P08", "shot": "S14", "frame": 804, "label": "P08 S14 · Pair C2: Cupi MCU Rendah <-"},
]


# ============================================================================
# Camera Kinematics & Continuity Math
# ============================================================================

def compute_camera_pose(cp: dict) -> tuple[Vector, Vector, float]:
    """Return (cam_location, target_location, pitch_deg).

    Camera is strictly placed on the -Y side of target (az in [-45, +45]).
    pitch > 0 => cam.z < target.z (low angle looking UP).
    pitch < 0 => cam.z > target.z (high angle looking DOWN).
    """
    target = Vector(cp["target"])
    az = math.radians(cp["az"])
    pitch = math.radians(cp["pitch"])
    dist = float(cp["dist"])
    horiz = dist * math.cos(pitch)
    cam_loc = Vector((
        target.x + horiz * math.sin(az),
        target.y - horiz * math.cos(az),
        target.z - dist * math.sin(pitch),
    ))
    return cam_loc, target, float(cp["pitch"])


def compute_screen_right_dot(cp: dict, rot_z_deg: float) -> float:
    """Project actor nose direction onto camera's screen-right vector (>0 faces right, <0 faces left)."""
    cam_loc, target, _ = compute_camera_pose(cp)
    fwd = (target - cam_loc).normalized()
    up_world = Vector((0.0, 0.0, 1.0))
    cam_right = fwd.cross(up_world).normalized()
    rz = math.radians(rot_z_deg)
    # Rest pose faces -Y; positive Z rotation turns face toward +X
    nose = Vector((math.sin(rz), -math.cos(rz), 0.0)).normalized()
    return float(nose.dot(cam_right))


# ============================================================================
# Helpers: Material, Geometry, Rig Loading, Action Normalization, Visemes
# ============================================================================

def flat_mat(name: str, hex_color: str):
    key = f"LibMat_{name}_{hex_color}"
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
    """Open Popo_Bicara.blend as base and append clean copies of Cupi, Bambang, Bobol."""
    bpy.ops.wm.open_mainfile(filepath=str(POPO_BICARA_BLEND))
    sc = bpy.context.scene
    sc.name = "Peta Bintang Ruang Tamu"
    sc.render.fps = FPS
    sc.frame_start = 1
    sc.frame_end = TOTAL_FRAMES
    sc.timeline_markers.clear()

    for obj in list(bpy.data.objects):
        if obj.type == "CAMERA" or obj.name.startswith("Kamera"):
            bpy.data.objects.remove(obj, do_unlink=True)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)

    # Flat pastel warm cream fallback world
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

    # Register Popo (from mainfile)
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
        s_obj.location.z = max(s_obj.location.z, 0.012)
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

    # Append Cupi (heterochromia!), Bambang, and Bobol from Tahap 3 gerak-popo packs
    for cid in ("cupi", "bambang", "bobol"):
        spec = CAST_SPECS[cid]
        cap = spec["name"]
        src_path = ROOT / spec["source"]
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
            s_obj.location.z = max(s_obj.location.z, 0.012)

        for mesh_obj in (mouth, lengan_l, lengan_r):
            sk = mesh_obj.data.shape_keys
            if sk and sk.animation_data and sk.animation_data.drivers:
                for fdrv in sk.animation_data.drivers:
                    for var in fdrv.driver.variables:
                        for tgt in var.targets:
                            if tgt.id_type == "OBJECT":
                                tgt.id = arm

        ad = arm.animation_data_create()
        ad.use_nla = True
        ad.action = None
        for tr in list(ad.nla_tracks):
            ad.nla_tracks.remove(tr)
        root.scale = (spec["scale"],) * 3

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

    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)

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
# Single Coherent Bluey-Style Living Room (Matching backgrounds/living_room.jpg)
# ============================================================================

def build_living_room_and_props() -> dict[str, bpy.types.Object]:
    """Build ONE complete pastel living room with ceiling/walls for low, eye, & high angles."""
    env = make_empty("Ruang_Keluarga_Pastel")

    # Floor extending generously forward (-Y) so high-angle wide/long shots never see floor cutoff
    add_box(env, "Lantai_Dasar", (0.0, -2.5, -0.04), (16.0, 16.0, 0.08), "EAB979", bevel=0.0)
    plank_cols = ("F3C78A", "ECC080", "F7D29B")
    for i in range(20):
        py = -8.2 + i * 0.68
        add_box(env, f"Papan_{i:02d}", (0.0, py, 0.0008), (15.6, 0.62, 0.0016), plank_cols[i % 3], bevel=0.0)

    # Back wall (Y = +4.10) reaching Z = 6.2 so low angles never see void above wall
    wall_y = 4.10
    add_box(env, "Dinding_Belakang", (0.0, wall_y, 3.10), (15.6, 0.16, 6.40), "F9F0C7", bevel=0.0)
    for i in range(22):
        sx = -7.2 + i * 0.68
        add_box(env, f"Garis_Belakang_{i:02d}", (sx, wall_y - 0.085, 3.10), (0.24, 0.01, 6.20), "F2E6B1", bevel=0.0)
    # Baseboard & high crown molding (visible in low-angle shots!)
    add_box(env, "Plin_Belakang", (0.0, wall_y - 0.10, 0.14), (15.6, 0.05, 0.28), "FFF6E4", bevel=0.008)
    add_box(env, "Lis_Plin_Belakang", (0.0, wall_y - 0.12, 0.28), (15.6, 0.03, 0.03), "DEC4A0", bevel=0.0)
    add_box(env, "Lis_Mahkota_Belakang", (0.0, wall_y - 0.11, 4.72), (15.6, 0.10, 0.16), "FFF7E8", bevel=0.01)
    add_box(env, "Lis_Mahkota_Bayangan", (0.0, wall_y - 0.12, 4.62), (15.6, 0.04, 0.04), "DFC7A2", bevel=0.0)

    # Pastel ceiling cove over back half (Y in [0.8, 4.3], Z = 4.82) — cleanly above high-angle camera rays,
    # while framing low-angle shots looking upward with cozy warm architectural ceiling!
    add_box(env, "Langit_Langit", (0.0, 2.55, 4.88), (15.6, 3.55, 0.10), "FBF6E6", bevel=0.0)

    # Side walls (far enough out at X = +/-6.4 so wide/pan cameras never clip)
    for side, sx in (("Kiri", -6.4), ("Kanan", 6.4)):
        add_box(env, f"Dinding_{side}", (sx, 0.5, 3.10), (0.16, 8.0, 6.40), "F6EBC0", bevel=0.0)
        add_box(env, f"Plin_{side}", (sx + (0.09 if sx < 0 else -0.09), 0.5, 0.14), (0.05, 8.0, 0.28), "FFF6E4", bevel=0.0)
        add_box(env, f"LisAtas_{side}", (sx + (0.10 if sx < 0 else -0.10), 0.5, 4.72), (0.10, 8.0, 0.16), "FFF7E8", bevel=0.0)

    # Warm living room oval rug centered on action axis (0, 0.35)
    add_oval(env, "Karpet_Luar", (0.0, 0.35, 0.003), (2.95, 1.68, 0.004), "DE9B84")
    add_oval(env, "Karpet_Tengah", (0.0, 0.35, 0.005), (2.56, 1.42, 0.004), "F5D7BC")
    add_oval(env, "Karpet_Dalam", (0.0, 0.35, 0.007), (1.84, 1.00, 0.004), "EAB196")

    # Left Doorway Arch (matching living_room.jpg left hall opening)
    door = make_empty("Pintu_Lorong_Kiri", env, (-4.15, 3.92, 0.0))
    add_box(door, "Lorong_Dalam", (0.0, 0.06, 1.72), (1.68, 0.05, 3.44), "EFE2BC", bevel=0.0)
    add_box(door, "Lorong_Lantai", (0.0, 0.02, 0.08), (1.68, 0.08, 0.16), "E4B274", bevel=0.0)
    add_box(door, "Kusen_Kiri", (-0.88, -0.04, 1.74), (0.18, 0.16, 3.48), "FFF7E8", bevel=0.02)
    add_box(door, "Kusen_Kanan", (0.88, -0.04, 1.74), (0.18, 0.16, 3.48), "FFF7E8", bevel=0.02)
    add_box(door, "Kusen_Atas", (0.0, -0.04, 3.44), (1.94, 0.16, 0.18), "FFF7E8", bevel=0.02)

    # Coral Pastel Sofa against back wall (center X = 0.0, Y = 3.15)
    sofa = make_empty("Sofa_Koral", env, (0.0, 3.18, 0.0))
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

    # Framed Hill Painting (left of sofa, matching living_room.jpg)
    pic = make_empty("Lukisan_Bukit", env, (-2.15, 3.98, 2.72))
    add_box(pic, "BingkaiLukisan", (0, 0, 0), (1.56, 0.06, 1.08), "C68F6D", 0.03)
    add_box(pic, "KanvasLukisan", (0, -0.035, 0), (1.36, 0.02, 0.88), "FFF5DF", 0.01)
    add_box(pic, "BukitHijau", (-0.18, -0.05, -0.18), (0.92, 0.01, 0.34), "A6D4B2", 0.01)
    add_box(pic, "BukitKrem", (0.24, -0.055, -0.22), (0.82, 0.01, 0.28), "F4C792", 0.01)
    add_oval(pic, "MatahariLukisan", (0.34, -0.055, 0.20), (0.14, 0.01, 0.14), "F8D270")

    # Small side cabinet under painting
    cab = make_empty("Kabinet_Kiri", env, (-2.55, 3.35, 0.0))
    add_box(cab, "BadanKabinet", (0, 0, 0.56), (1.18, 0.56, 0.92), "D89A6D", 0.04)
    add_box(cab, "AtasKabinet", (0, 0, 1.04), (1.26, 0.62, 0.08), "F2BD85", 0.025)

    # Sunlit Pastel Window + Curtains (right-back wall)
    win = make_empty("Jendela_Cerah", env, (3.25, 3.96, 2.68))
    add_box(win, "BingkaiJendela", (0, 0, 0), (1.88, 0.08, 1.72), "FFF7E8", 0.025)
    add_box(win, "KacaLangit", (0, -0.03, 0.15), (1.62, 0.02, 1.15), "C9EAF4", 0.0)
    add_box(win, "KacaDaun", (0, -0.035, -0.52), (1.62, 0.02, 0.42), "A9D9A7", 0.0)
    add_box(win, "PalangJendelaV", (0, -0.05, 0), (0.08, 0.04, 1.66), "FFF7E8", 0.01)
    add_box(win, "PalangJendelaH", (0, -0.05, 0), (1.76, 0.04, 0.08), "FFF7E8", 0.01)
    for sx in (-1.05, 1.05):
        add_box(win, f"Tirai_{sx:.1f}", (sx, -0.09, -0.15), (0.36, 0.08, 2.15), "F8DDD8", 0.04)
    add_box(win, "BatangTirai", (0, -0.12, 0.96), (2.48, 0.06, 0.06), "C88A62", 0.015)

    # Potted plant between sofa & window + wooden bookshelf on far right
    pot = make_empty("Tanaman_Pot", env, (2.10, 3.22, 0.0))
    add_cyl(pot, "PotBunga", (0, 0, 0.28), 0.24, 0.56, "E8B68A")
    add_oval(pot, "DaunPot1", (-0.16, -0.05, 0.80), (0.28, 0.14, 0.22), "7EC496")
    add_oval(pot, "DaunPot2", (0.18, 0.02, 0.88), (0.26, 0.14, 0.24), "90D0A4")
    add_oval(pot, "DaunPot3", (0.0, -0.08, 1.02), (0.22, 0.12, 0.20), "6FB588")

    shelf = make_empty("Rak_Buku_Kanan", env, (4.35, 2.85, 0.0))
    add_box(shelf, "BadanRak", (0, 0, 0.92), (1.16, 0.56, 1.84), "D89A6D", 0.04)
    for rz in (0.48, 1.04, 1.56):
        add_box(shelf, f"IsiRak_{rz:.2f}", (0, -0.06, rz), (0.98, 0.44, 0.42), "EFE0C6", 0.02)
    add_box(shelf, "Buku1", (-0.26, -0.10, 1.08), (0.16, 0.34, 0.34), "E88878", 0.015)
    add_box(shelf, "Buku2", (-0.06, -0.10, 1.06), (0.16, 0.34, 0.30), "7EC4B6", 0.015)
    add_box(shelf, "Buku3", (0.14, -0.10, 1.09), (0.16, 0.34, 0.36), "F6CA6E", 0.015)

    # Floor cushions (fixed landmarks on living-room rug!)
    cush1 = make_empty("Bantal_Lantai_Kiri", env, (-1.85, -0.62, 0.0), (0.72, 0.72, 0.72))
    props.cushion(cush1)
    cush2 = make_empty("Bantal_Lantai_Kanan", env, (2.25, -0.58, 0.0), (0.64, 0.64, 0.64))
    props.cushion(cush2)

    # Hero Fixed Prop: Low Pastel Drawing Desk with Illustrated Map Sheet & Crayons
    desk = make_empty("Meja_Peta_Bintang", env, DESK_POS, (DESK_SCALE, DESK_SCALE, DESK_SCALE))
    props.drawing_sheet(desk)

    # Animated Story Props: Teal Ball & Golden Wooden Star
    staged: dict[str, bpy.types.Object] = {}
    p_ball = make_empty("Prop_Bola_Toska", env, (0.0, 400.0, 0.0), (0.58, 0.58, 0.58))
    props.ball(p_ball)
    staged["bola"] = p_ball

    p_star = make_empty("Prop_Bintang_Emas", env, (0.0, 400.0, 0.0), (0.95, 0.95, 0.95))
    props.star(p_star)
    staged["bintang"] = p_star

    return staged


def stage_story_props(staged: dict[str, bpy.types.Object]):
    """Keyframe Teal Ball & Golden Star cleanly across the 16 shots with continuity."""
    r_ball = 0.349 * 0.58
    park = (0.0, 400.0, 0.0)

    ball = staged["bola"]
    star = staged["bintang"]
    ball.location = park
    ball.keyframe_insert("location", frame=1)
    star.location = (4.30, 2.72, 1.98)
    star.keyframe_insert("location", frame=1)

    ball_states = {
        "hidden": park,
        "entry_left": (-2.55, -0.18, r_ball),
        "left_rug": (-1.52, -0.35, r_ball),
        "front_left": (-1.45, -0.45, r_ball),
    }
    star_states = {
        "shelf": ((4.30, 2.72, 1.98), (0.0, 0.0, 0.0)),
        "bambang_hand": ((1.42, 0.30, 1.66), (0.0, 0.0, -0.25)),
        "desk_center": ((DESK_POS[0] - 0.03, DESK_POS[1] - 0.02, 0.58), (0.0, 0.0, -0.08)),
    }

    for shot in SHOTS:
        f0, f1 = shot["start"], shot["end"]
        b_mode = shot["props"]["bola"]
        s_mode = shot["props"]["bintang"]

        if b_mode == "roll_rug":
            # Smooth ball roll across rug in S07 (F361..420)
            for f, bx, by in (
                (f0, -1.70, -0.28),
                (f0 + 30, -1.10, -0.38),
                (f1, -0.62, -0.42),
            ):
                ball.location = (bx, by, r_ball)
                ball.rotation_euler = (0.0, bx / r_ball, 0.0)
                ball.keyframe_insert("location", frame=f)
                ball.keyframe_insert("rotation_euler", frame=f)
        else:
            bloc = ball_states[b_mode]
            ball.location = bloc
            ball.rotation_euler = (0.0, 0.0, 0.0)
            ball.keyframe_insert("location", frame=f0)
            ball.keyframe_insert("rotation_euler", frame=f0)
            ball.keyframe_insert("location", frame=f1)

        sloc, srot = star_states[s_mode]
        star.location = sloc
        star.rotation_euler = srot
        star.keyframe_insert("location", frame=f0)
        star.keyframe_insert("rotation_euler", frame=f0)
        star.keyframe_insert("location", frame=f1)
        star.keyframe_insert("rotation_euler", frame=f1)

    # Constant jumps between shots (smooth roll inside S07)
    for name, obj in staged.items():
        if not (obj.animation_data and obj.animation_data.action):
            continue
        for fc in iter_fcurves(obj.animation_data.action):
            for kp in fc.keyframe_points:
                if name == "bola" and 361 <= kp.co[0] <= 420:
                    kp.interpolation = "BEZIER"
                else:
                    kp.interpolation = "CONSTANT"
            fc.update()


# ============================================================================
# Character Animation, Gaze-Lead, Blinks, Mood, & Speech Lip-Sync
# ============================================================================

def animate_cast_and_speech(cast: dict[str, dict], catalog_actions: dict[str, bpy.types.Action]):
    park_xy = {
        "popo": (0.0, 420.0, 0.0),
        "cupi": (4.0, 420.0, 0.0),
        "bambang": (8.0, 420.0, 0.0),
        "bobol": (12.0, 420.0, 0.0),
    }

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

    face_actions: dict[str, bpy.types.Action] = {}
    for cid in cast:
        fa = bpy.data.actions.new(f"AN_Face_{cid.capitalize()}")
        fa.use_fake_user = True
        face_actions[cid] = fa

    for cid, info in cast.items():
        sk = info["mouth"].data.shape_keys
        for kb in sk.key_blocks:
            if kb.name not in ("Basis", "Jaw Mid", "Jaw Open"):
                kb.value = 0.0
                kb.keyframe_insert("value", frame=1)

    # 1) Place body NLA strips & stage world locations per shot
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
                strip.extrapolation = "NOTHING"
                if hasattr(act, "slots") and len(act.slots) > 0:
                    strip.action_slot = act.slots[0]
                strip.action_frame_start = a_start
                strip.action_frame_end = a_end
                if seg_len > a_len * 1.45:
                    strip.repeat = seg_len / a_len
                    strip.scale = 1.0
                else:
                    strip.repeat = 1.0
                    strip.scale = seg_len / a_len
                strip.frame_end = float(seg_end)
                cursor = seg_end + 1

    for cid, info in cast.items():
        root = info["root"]
        if root.animation_data and root.animation_data.action:
            for fc in iter_fcurves(root.animation_data.action):
                for kp in fc.keyframe_points:
                    kp.interpolation = "CONSTANT"
                fc.update()

    # 2) Face acting (gaze-lead, mood lids, natural blinks avoiding QA frames, Mulut Manual + visemes)
    mood_presets = {
        "happy":   {"smile_lid": 0.0, "top_lid": 0.0,  "bot_lid": 0.0, "squint": 0.22, "brow_y": 0.008, "mouth_expr": "Smile"},
        "warm":    {"smile_lid": 0.0, "top_lid": 0.04, "bot_lid": 0.0, "squint": 0.20, "brow_y": 0.006, "mouth_expr": "Smile"},
        "proud":   {"smile_lid": 0.0, "top_lid": 0.0,  "bot_lid": 0.0, "squint": 0.28, "brow_y": 0.012, "mouth_expr": "Grin"},
        "excited": {"smile_lid": 0.0, "top_lid": 0.0,  "bot_lid": 0.0, "squint": 0.0,  "brow_y": 0.018, "mouth_expr": "Smile"},
        "curious": {"smile_lid": 0.0, "top_lid": 0.06, "bot_lid": 0.0, "squint": 0.0,  "brow_y": 0.014, "mouth_expr": "Basis"},
    }

    protected_qa_frames = {int(s["qaFrame"]) for s in SHOTS} | {int(p["frame"]) for p in POSE_QA_FRAMES}

    for cid, info in cast.items():
        arm = info["arm"]
        sk = info["mouth"].data.shape_keys
        head_pb = arm.pose.bones["Head"]
        gaze_pb = arm.pose.bones["Gaze"]
        brow_l = arm.pose.bones["Brow.L"]
        brow_r = arm.pose.bones["Brow.R"]

        ad = arm.animation_data
        ad.use_nla = False
        ad.action = face_actions[cid]

        head_pb["Mulut Manual"] = 1.0
        for p in ("Blink.L", "Blink.R", "Kelopak Senyum", "Kelopak Atas.L", "Kelopak Atas.R",
                  "Kelopak Bawah.L", "Kelopak Bawah.R", "Squint Bawah.L", "Squint Bawah.R"):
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

            for f in (f0, f1):
                head_pb["Mulut Manual"] = 1.0
                head_pb.keyframe_insert('["Mulut Manual"]', frame=f)

            mid = (f0 + f1) // 2
            for f, (dx, dz) in (
                (f0, (gx * 0.65, gz * 0.65)),
                (min(f1, f0 + 4), (gx, gz)),
                (mid, (gx * 1.08, gz)),
                (f1, (gx, gz)),
            ):
                gaze_pb.location = (dx, 0.0, dz)
                gaze_pb.keyframe_insert("location", frame=f)

            for f, factor in ((f0, 0.88), (min(f1, f0 + 10), 1.0), (f1, 1.0)):
                head_pb["Kelopak Senyum"] = mood["smile_lid"] * factor
                head_pb["Kelopak Atas.L"] = mood["top_lid"] * factor
                head_pb["Kelopak Atas.R"] = mood["top_lid"] * factor
                head_pb["Kelopak Bawah.L"] = mood["bot_lid"] * factor
                head_pb["Kelopak Bawah.R"] = mood["bot_lid"] * factor
                head_pb["Squint Bawah.L"] = mood["squint"] * factor
                head_pb["Squint Bawah.R"] = mood["squint"] * factor
                for p in ("Kelopak Senyum", "Kelopak Atas.L", "Kelopak Atas.R",
                          "Kelopak Bawah.L", "Kelopak Bawah.R", "Squint Bawah.L", "Squint Bawah.R"):
                    head_pb.keyframe_insert(f'["{p}"]', frame=f)
                brow_l.location = (0.0, mood["brow_y"] * factor, 0.0)
                brow_r.location = (0.0, mood["brow_y"] * factor, 0.0)
                brow_l.keyframe_insert("location", frame=f)
                brow_r.keyframe_insert("location", frame=f)

            # Single natural blink safely clear of QA frames
            head_pb["Blink.L"] = 0.0
            head_pb["Blink.R"] = 0.0
            head_pb.keyframe_insert('["Blink.L"]', frame=f0)
            head_pb.keyframe_insert('["Blink.R"]', frame=f0)
            bf_cand = f0 + 16
            if bf_cand + 4 < f1 and not any(abs(bf_cand - qf) <= 6 for qf in protected_qa_frames):
                for bf, bv in ((bf_cand - 2, 0.0), (bf_cand, 1.0), (bf_cand + 3, 0.0)):
                    head_pb["Blink.L"] = bv
                    head_pb["Blink.R"] = bv
                    head_pb.keyframe_insert('["Blink.L"]', frame=bf)
                    head_pb.keyframe_insert('["Blink.R"]', frame=bf)
            head_pb["Blink.L"] = 0.0
            head_pb["Blink.R"] = 0.0
            head_pb.keyframe_insert('["Blink.L"]', frame=f1)
            head_pb.keyframe_insert('["Blink.R"]', frame=f1)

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

        if sk.animation_data and sk.animation_data.action:
            for fc in iter_fcurves(sk.animation_data.action):
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"
                fc.update()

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
    step = span / max(1, len(visemes))
    if step < 3.0:
        stride = max(1, int(round(3.2 / step)))
        visemes = visemes[::stride]
        step = span / max(1, len(visemes))

    all_keys = VISEME_NAMES + EXPR_MOUTH_NAMES
    for idx, vis in enumerate(visemes):
        f = int(round(f_start + idx * step))
        if f > f_end:
            break
        for kname in all_keys:
            val = 0.88 if (vis != "REST" and kname == vis) else 0.0
            sk.key_blocks[kname].value = val
            sk.key_blocks[kname].keyframe_insert("value", frame=f)

    for kname in all_keys:
        sk.key_blocks[kname].value = 0.0
        sk.key_blocks[kname].keyframe_insert("value", frame=f_end)


# ============================================================================
# Perspective Telephoto Cameras & Timeline Markers (Strict 180-Degree Side)
# ============================================================================

def build_cameras_and_markers():
    sc = bpy.context.scene
    cam_coll = bpy.data.collections.new("Kamera Pustaka")
    sc.collection.children.link(cam_coll)

    for shot in SHOTS:
        cdata = bpy.data.cameras.new(f"Cam_{shot['id']}")
        cobj = bpy.data.objects.new(f"Kamera_{shot['id']}", cdata)
        cam_coll.objects.link(cobj)
        cp = shot["camera"]
        cam_loc, target, _ = compute_camera_pose(cp)
        cobj.location = cam_loc
        direction = target - cam_loc
        cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        cobj.data.type = "PERSP"
        cobj.data.sensor_fit = "HORIZONTAL"
        cobj.data.sensor_width = 36.0
        cobj.data.lens = float(cp["lens"])
        cobj.data.clip_start = 0.1
        cobj.data.clip_end = 100.0

        mk = sc.timeline_markers.new(
            f"{shot['id']}_{FRAMING_CODES[shot['framing']]}_{shot['angle']}", frame=shot["start"]
        )
        mk.camera = cobj
        if shot["id"] == "S01":
            sc.camera = cobj

    # Zero-bounce flat Emission Cycles (crisp 480x360 @ 50% of 960x720)
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.cycles.diffuse_bounces = 0
    sc.cycles.glossy_bounces = 0
    sc.cycles.transmission_bounces = 0
    sc.cycles.volume_bounces = 0
    sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = 960
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 50
    sc.render.fps = FPS
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.compression = 15
    sc.render.use_persistent_data = True
    sc.render.use_simplify = True
    sc.render.simplify_subdivision_render = 1
    sc.render.dither_intensity = 0.0
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"


# ============================================================================
# Metadata (shot.json) & Package README.md
# ============================================================================

def write_metadata_and_readme():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    used_actions = set()
    framings_seen = {}
    angles_seen = {}
    shots_meta = []

    for s in SHOTS:
        cp = s["camera"]
        cam_loc, target, pitch_deg = compute_camera_pose(cp)
        shot_actions = {}
        actor_facing = {}
        for cid, cfg in s["actors"].items():
            alist = [a for a, _ in cfg["actions"]]
            shot_actions[cid] = alist
            used_actions.update(alist)
            actor_facing[cid] = {
                "pos": cfg["pos"],
                "rotZ": cfg["rotZ"],
                "gaze": cfg["gaze"],
                "screenRightDot": round(compute_screen_right_dot(cp, cfg["rotZ"]), 3),
            }

        framings_seen[s["framing"]] = framings_seen.get(s["framing"], 0) + 1
        angles_seen[s["angle"]] = angles_seen.get(s["angle"], 0) + 1

        shots_meta.append({
            "id": s["id"],
            "title": s["title"],
            "beat": s["beat"],
            "start": s["start"],
            "end": s["end"],
            "length": s["end"] - s["start"] + 1,
            "durationSec": round((s["end"] - s["start"] + 1) / FPS, 2),
            "qaFrame": s["qaFrame"],
            "framing": s["framing"],
            "framingCode": FRAMING_CODES[s["framing"]],
            "angle": s["angle"],
            "angleLabel": ANGLE_LABELS[s["angle"]],
            "camera": f"Kamera_{s['id']}",
            "cameraPos": [round(cam_loc.x, 3), round(cam_loc.y, 3), round(cam_loc.z, 3)],
            "targetPos": [round(target.x, 3), round(target.y, 3), round(target.z, 3)],
            "azimuthDeg": cp["az"],
            "pitchDeg": pitch_deg,
            "dist": cp["dist"],
            "lensMm": cp["lens"],
            "axisSide": "south_minus_y",
            "axisY": AXIS_Y,
            "screenDir": s["screenDir"],
            "eyeline": s["eyeline"],
            "characters": list(s["actors"].keys()),
            "actorStaging": actor_facing,
            "actions": shot_actions,
            "dialog": s["dialog"],
            "props": s["props"],
        })

    eyeline_pairs = [
        {
            "pairId": "pair_A",
            "shots": ["S04", "S05"],
            "type": "shot_reverse_shot_eye_level",
            "description": "MCU Popo (kiri, tatap screen_right) ↔ MCU Cupi (kanan, tatap screen_left) di sisi -Y yang sama.",
        },
        {
            "pairId": "pair_B",
            "shots": ["S08", "S09", "S10"],
            "type": "vertical_eyeline_low_high",
            "description": "MS Rendah Bambang (kanan, screen_left_down) ↔ CU Rendah Popo (kiri, screen_right_up) ↔ CU Tinggi Bambang (kanan, screen_left_down).",
        },
        {
            "pairId": "pair_C",
            "shots": ["S13", "S14"],
            "type": "shot_reverse_shot_angle_contrast",
            "description": "MCU Sejajar Bobol (kiri, screen_right) ↔ MCU Rendah Cupi (kanan, screen_left).",
        },
        {
            "pairId": "insert_A",
            "shots": ["S05", "S06"],
            "type": "look_to_insert",
            "description": "Cupi merujuk meja gambar di S05 → Insert sudut tinggi kertas peta & krayon di S06.",
        },
        {
            "pairId": "insert_B",
            "shots": ["S11", "S12"],
            "type": "insert_to_match_action",
            "description": "Insert sejajar bintang emas di meja (S11) → MS Popo memasang bintang ke peta (S12).",
        },
    ]

    payload = {
        "id": "popo_bluey_scene_library",
        "title": "Peta Bintang Ruang Tamu — Pustaka Scene Gaya Bluey",
        "location": "Ruang Keluarga Pastel (1 lokasi tunggal bergaya shared/backgrounds/living_room.jpg)",
        "docPath": "docs/SCENE-LIBRARY.md",
        "generator": "tools/halo_cats/build_scene_library.py",
        "fps": FPS,
        "totalFrames": TOTAL_FRAMES,
        "durationSec": round(TOTAL_FRAMES / FPS, 2),
        "resolution": {"width": 480, "height": 360, "baseWidth": 960, "baseHeight": 720, "percentage": 50},
        "axis180": {
            "lineY": AXIS_Y,
            "axisDir": "east_west_x",
            "cameraSide": "south_minus_y",
            "rule": "Seluruh kamera berada pada Y < 0.35 (-Y) menghadap +Y; Popo & Bobol konsisten di sisi kiri menatap kanan, Cupi & Bambang di sisi kanan menatap kiri.",
        },
        "coverage": {
            "framings": framings_seen,
            "angles": angles_seen,
        },
        "eyelinePairs": eyeline_pairs,
        "cast": {k: {kk: vv for kk, vv in v.items() if kk != "color"} for k, v in CAST_SPECS.items()},
        "usedCatalogActions": sorted(used_actions),
        "shotCount": len(shots_meta),
        "shots": shots_meta,
        "qaFrames": [s["qaFrame"] for s in SHOTS],
        "poseQaFrames": POSE_QA_FRAMES,
    }
    SHOT_JSON.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    lines = [
        "# Pustaka Scene Gaya Bluey — *Peta Bintang Ruang Tamu*",
        "",
        f"- **Rangkaian koheren:** `{len(SHOTS)}` shot dalam **1 lokasi tunggal** (Ruang Keluarga Pastel), `{TOTAL_FRAMES}` frame (`{TOTAL_FRAMES / FPS:.1f}` detik @ `{FPS}` fps).",
        "- **Pemeran (karakter Halo kita saja):** `Popo` (0,70), `Cupi` (0,96 — heterokromia utuh), `Bambang` (1,18), `Bobol` (0,72).",
        f"- **Cakupan framing lengkap (6/6):** Wide ({framings_seen['Wide']}), Long ({framings_seen['Long']}), Medium ({framings_seen['Medium']}), MCU ({framings_seen['MCU']}), CU ({framings_seen['CU']}), Insert ({framings_seen['Insert']}).",
        f"- **Cakupan angle lengkap (3/3):** Sejajar Mata ({angles_seen['eye_level']}), Rendah ({angles_seen['low_angle']}), Tinggi ({angles_seen['high_angle']}).",
        "- **Kontinuitas sumbu 180°:** Seluruh 16 kamera di sisi selatan (`Y < 0.35`, menghadap `+Y`), arah layar konsisten (`Popo`/`Bobol` kiri → kanan, `Cupi`/`Bambang` kanan → kiri), dengan **3 pasangan eyeline match** (`S04↔S05`, `S08↔S09↔S10`, `S13↔S14`) dan **2 rantai insert** (`S05→S06`, `S11→S12`).",
        f"- **Pustaka gerak dipakai:** `{len(used_actions)}` Action unik dari katalog 71 gerak Popo + rig viseme bicara `SM_Rongga mulut`.",
        "- **Dokumentasi lengkap & panduan pakai ulang:** `docs/SCENE-LIBRARY.md`",
        "- **Generator reproduksibel:** `tools/halo_cats/build_scene_library.py`",
        "",
        "## Berkas Paket",
        "",
        "- `Scene_Library.blend` — File adegan Blender 5.3 terkompresi (seluruh tekstur ter-pack, 4 rig lengkap Halo cats, 16 kamera persp telephoto, 1 set ruang keluarga pastel).",
        "- `shot.json` — Metadata terstruktur seluruh 16 shot (framing, angle, posisi/target kamera, azimuth/pitch/lens, sumbu 180°, pasangan eyeline, pemeran, Action pustaka, dialog).",
        "- `Ringkas.png` — Contact sheet `4×4` seluruh 16 shot berlabel ID, framing, angle, dan judul beat.",
        "- `Pose.png` — Contact sheet `4×2` detail pasangan eyeline match, sudut rendah/tinggi, dan insert prop.",
        "",
        "## Perintah Rebuild & Verifikasi",
        "",
        "```bash",
        "BLENDER=/home/bbliong/tools/blender-5.3.0-linux-x64/blender",
        "$BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_scene_library.py -- --build",
        "$BLENDER -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_scene_library.py -- --check",
        "```",
        "",
    ]
    README_OUT.write_text("\n".join(lines), encoding="utf-8")


# ============================================================================
# Build & Numeric Check (--build / --check)
# ============================================================================

def build_scene():
    cast = setup_base_scene_and_cast()
    catalog_actions = load_needed_catalog_actions()
    staged_props = build_living_room_and_props()
    stage_story_props(staged_props)
    animate_cast_and_speech(cast, catalog_actions)
    build_cameras_and_markers()

    bpy.ops.file.pack_all()
    bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    bpy.context.preferences.filepaths.save_version = 0

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT), compress=True)
    write_metadata_and_readme()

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

    # Verify required framing & angle coverage
    req_framings = {"Wide", "Long", "Medium", "MCU", "CU", "Insert"}
    req_angles = {"eye_level", "low_angle", "high_angle"}
    got_framings = {s["framing"] for s in meta["shots"]}
    got_angles = {s["angle"] for s in meta["shots"]}
    assert req_framings.issubset(got_framings), f"Missing framings: {req_framings - got_framings}"
    assert req_angles.issubset(got_angles), f"Missing angles: {req_angles - got_angles}"

    # Verify timeline markers, 180-degree side, angle pitch bounds, and unobstructed camera sightlines
    markers = {m.frame: m for m in sc.timeline_markers}
    depsgraph = bpy.context.evaluated_depsgraph_get()
    cursor = 1
    max_cam_y = -1e9
    for s in meta["shots"]:
        assert s["start"] == cursor, (s["id"], s["start"], cursor)
        assert s["start"] <= s["qaFrame"] <= s["end"]
        mk = markers.get(s["start"])
        assert mk is not None and mk.camera is not None, f"Missing marker/camera for {s['id']}"
        cam = mk.camera
        assert cam.name == s["camera"], (cam.name, s["camera"])

        # Strict 180-degree check: camera strictly on -Y side of AXIS_Y (0.35)
        max_cam_y = max(max_cam_y, cam.location.y)
        assert cam.location.y < AXIS_Y - 1.5, f"Camera {s['id']} crossed 180-deg line: y={cam.location.y}"
        assert abs(s["azimuthDeg"]) <= 35.0, f"Azimuth too wide on {s['id']}: {s['azimuthDeg']}"

        # Strict angle-pitch correspondence
        pitch = s["pitchDeg"]
        if s["angle"] == "low_angle":
            assert pitch >= 10.0, f"{s['id']} low_angle pitch too small: {pitch}"
            assert cam.location.z < s["targetPos"][2] - 0.5, f"{s['id']} low_angle cam.z not below target"
        elif s["angle"] == "high_angle":
            assert pitch <= -14.0, f"{s['id']} high_angle pitch not steep enough: {pitch}"
            assert cam.location.z > s["targetPos"][2] + 1.0, f"{s['id']} high_angle cam.z not above target"
        else:
            assert -5.0 <= pitch <= 5.0, f"{s['id']} eye_level pitch out of range: {pitch}"

        # Verify no ceiling/wall obstructs camera -> target ray at qaFrame
        sc.frame_set(int(s["qaFrame"]))
        bpy.context.view_layer.update()
        tgt = Vector(s["targetPos"])
        ray_vec = tgt - cam.location
        ray_dist = ray_vec.length
        hit, hit_loc, _, _, hit_obj, _ = sc.ray_cast(depsgraph, cam.location, ray_vec.normalized(), distance=max(0.1, ray_dist - 0.8))
        if hit and hit_obj is not None:
            assert not hit_obj.name.startswith(("Dinding_", "Langit_Langit", "Lantai_Dasar")), (
                f"Camera sightline obstructed in {s['id']} by {hit_obj.name} at {hit_loc}"
            )
        cursor = s["end"] + 1
    assert cursor - 1 == TOTAL_FRAMES

    # Verify packed textures (4 characters x 4 textures = 16+)
    imgs = [i for i in bpy.data.images if i.name != "Render Result"]
    assert len(imgs) >= 16, f"Expected >=16 packed textures (4 cats x 4), got {len(imgs)}"
    for img in imgs:
        assert img.packed_file is not None, f"Unpacked image: {img.name}"
        assert img.size[0] > 0 and img.size[1] > 0, f"Empty image: {img.name}"

    # Verify all 4 rigs, 4-finger meshes, 21 viseme shape keys, drivers, & eye shaders (including Cupi heterochromia!)
    for cid, spec in CAST_SPECS.items():
        cap = spec["name"]
        arm = bpy.data.objects[f"ARM_{cap}"]
        mouth = bpy.data.objects[f"{cap}_SM_Rongga_mulut"]
        assert len(arm.pose.bones) == 38, (cid, len(arm.pose.bones))
        assert len(mouth.data.shape_keys.key_blocks) == 21, (cid, len(mouth.data.shape_keys.key_blocks))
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

    # Numeric pose, floor contact, non-overlap, screen direction, & viseme checks
    max_foot_ik = 0.0
    max_hand_ik = 0.0
    min_foot_world_z = 1e9
    min_char_sep = 1e9
    active_viseme_hits = 0

    for s in SHOTS:
        for f in sorted({s["start"], s["qaFrame"], s["end"]}):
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

            cids = list(active_hips.keys())
            for i in range(len(cids)):
                for j in range(i + 1, len(cids)):
                    sep = (active_hips[cids[i]] - active_hips[cids[j]]).length
                    min_char_sep = min(min_char_sep, sep)
                    assert sep >= 0.72, ("char_clip", s["id"], f, cids[i], cids[j], sep)

            for cid in CAST_SPECS:
                if cid not in s["actors"]:
                    root = bpy.data.objects[f"{CAST_SPECS[cid]['name']} • Skala"]
                    assert root.location.y > 200.0, ("actor_leak", s["id"], cid, root.location.y)

        # Check evaluated 3D head/gaze eyeline direction on paired shot/reverse-shot scenes
        ey = s["eyeline"]
        if ey["pairId"] in ("pair_A", "pair_B", "pair_C") and ey["subject"] in CAST_SPECS:
            sc.frame_set(int(s["qaFrame"]))
            bpy.context.view_layer.update()
            cap = CAST_SPECS[ey["subject"]]["name"]
            arm = bpy.data.objects[f"ARM_{cap}"]
            cam_loc, tgt_loc, _ = compute_camera_pose(s["camera"])
            cam_fwd = (tgt_loc - cam_loc).normalized()
            cam_right = cam_fwd.cross(Vector((0.0, 0.0, 1.0))).normalized()
            head_w = arm.matrix_world @ arm.pose.bones["Head"].head
            gaze_w = arm.matrix_world @ arm.pose.bones["Gaze"].head
            face_xy = Vector((gaze_w.x - head_w.x, gaze_w.y - head_w.y, 0.0)).normalized()
            eval_dot = float(face_xy.dot(cam_right))
            if ey["lookDir"].startswith("screen_right"):
                assert eval_dot > 0.15, (
                    f"Eyeline mismatch {s['id']} ({ey['subject']}): expected screen_right (>0.15), got {eval_dot:.3f}"
                )
            elif ey["lookDir"].startswith("screen_left"):
                assert eval_dot < -0.15, (
                    f"Eyeline mismatch {s['id']} ({ey['subject']}): expected screen_left (<-0.15), got {eval_dot:.3f}"
                )

        # Check viseme activates cleanly mid-dialogue
        for d in s["dialog"]:
            sp = d["speaker"]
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

    assert active_viseme_hits >= 10, f"Too few active speech viseme hits: {active_viseme_hits}"
    print(
        f"[check] PASS Scene_Library.blend: 16 shots, {TOTAL_FRAMES}f, "
        f"maxCamY={max_cam_y:.2f} (<{AXIS_Y}), "
        f"maxFootIK={max_foot_ik:.5f}, maxHandIK={max_hand_ik:.5f}, "
        f"minFootWorldZ={min_foot_world_z:.4f}, minCharSep={min_char_sep:.3f}, "
        f"visemeHits={active_viseme_hits}, textures={len(imgs)}",
        flush=True,
    )


# ============================================================================
# Render QA Stills & Compose Contact Sheets (Ringkas.png + Pose.png)
# ============================================================================

def configure_cycles(use_gpu: bool):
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
    sc.render.resolution_x = 960
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 50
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


def render_qa_raw(raw_dir: Path, use_gpu: bool):
    bpy.ops.wm.open_mainfile(filepath=str(BLEND_OUT))
    configure_cycles(use_gpu)
    sc = bpy.context.scene
    raw_dir.mkdir(parents=True, exist_ok=True)

    for s in SHOTS:
        f = int(s["qaFrame"])
        sc.frame_set(f)
        out_p = raw_dir / f"shot_{s['id']}.png"
        sc.render.filepath = str(out_p)
        bpy.ops.render.render(write_still=True)
        print(f"[qa] {s['id']} ({s['framing']}/{s['angle']}) F{f} -> {out_p.name}", flush=True)

    for p in POSE_QA_FRAMES:
        f = int(p["frame"])
        sc.frame_set(f)
        out_p = raw_dir / f"pose_{p['id']}.png"
        sc.render.filepath = str(out_p)
        bpy.ops.render.render(write_still=True)
        print(f"[qa] {p['id']} ({p['shot']}) F{f} -> {out_p.name}", flush=True)


def _load_pil_font(size: int):
    from PIL import ImageFont
    for cand in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ):
        if os.path.exists(cand):
            return ImageFont.truetype(cand, size)
    return ImageFont.load_default()


def _overlay_subtitle_and_badge(img_path: Path, shot_meta: dict, frame: int):
    from PIL import Image, ImageDraw

    im = Image.open(img_path).convert("RGBA")
    w, h = im.size
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)

    # Top-left clean framing + angle badge (compact, never blocking heads)
    bfont = _load_pil_font(max(11, int(round(h * 0.036))))
    ftext = shot_meta["framing"] if shot_meta["framing"] == shot_meta["framingCode"] else f"{shot_meta['framing']} ({shot_meta['framingCode']})"
    badge = f"{shot_meta['id']} · {ftext} · {shot_meta['angleLabel']}"
    bb = draw.textbbox((0, 0), badge, font=bfont)
    bw, bh = bb[2] - bb[0], bb[3] - bb[1]
    draw.rounded_rectangle([8, 7, 20 + bw, 15 + bh], radius=6, fill=(32, 26, 22, 198), outline=(255, 240, 210, 120), width=1)
    draw.text((14, 10), badge, font=bfont, fill=(255, 246, 224, 255))

    # Top-right compact eyeline/axis badge for shot-library clarity
    efont = _load_pil_font(max(10, int(round(h * 0.031))))
    ey = shot_meta["eyeline"]
    arrow = {"screen_right": "→", "screen_left": "←", "screen_right_up": "↗", "screen_left_down": "↙", "down_to_prop": "↓", "eye_level_prop": "◎"}.get(ey["lookDir"], "•")
    ebadge = f"180°-Y {arrow} {shot_meta['pitchDeg']:+.0f}°"
    eb = draw.textbbox((0, 0), ebadge, font=efont)
    ew, eh = eb[2] - eb[0], eb[3] - eb[1]
    draw.rounded_rectangle([w - ew - 18, 7, w - 8, 15 + eh], radius=6, fill=(38, 52, 54, 195), outline=(190, 232, 225, 115), width=1)
    draw.text((w - ew - 13, 10), ebadge, font=efont, fill=(224, 252, 246, 255))

    # Bottom subtitle bar only if speaker active on this frame
    cue = None
    for d in shot_meta["dialog"]:
        if d["start"] <= frame <= d["end"]:
            sp = d["speaker"]
            cue = (CAST_SPECS[sp]["name"], d["text"], CAST_SPECS[sp]["color"])
            break

    if cue is not None:
        speaker, text, sp_col = cue
        sfont = _load_pil_font(max(11, int(round(h * 0.039))))
        full_text = f"{speaker}: {text}"
        max_w = int(w * 0.92)
        words = full_text.split()
        lines, cur = [], ""
        for wd in words:
            cand = f"{cur} {wd}".strip()
            if draw.textbbox((0, 0), cand, font=sfont)[2] <= max_w or not cur:
                cur = cand
            else:
                lines.append(cur)
                cur = wd
        if cur:
            lines.append(cur)
        lines = lines[:2]

        lh = draw.textbbox((0, 0), "Ay", font=sfont)[3] + 3
        box_h = len(lines) * lh + 8
        y0, y1 = h - box_h - 6, h - 5
        x0, x1 = int(w * 0.03), w - int(w * 0.03)
        draw.rounded_rectangle([x0, y0, x1, y1], radius=7, fill=(28, 22, 18, 200), outline=(255, 240, 215, 95), width=1)
        for idx, line in enumerate(lines):
            tw = draw.textbbox((0, 0), line, font=sfont)[2]
            tx = (w - tw) // 2
            ty = y0 + 4 + idx * lh
            if idx == 0 and line.startswith(f"{speaker}:"):
                pref = f"{speaker}:"
                rest = line[len(pref):]
                pw = draw.textbbox((0, 0), pref, font=sfont)[2]
                draw.text((tx + 1, ty + 1), line, font=sfont, fill=(0, 0, 0, 210))
                draw.text((tx, ty), pref, font=sfont, fill=(*sp_col, 255))
                draw.text((tx + pw, ty), rest, font=sfont, fill=(255, 252, 244, 255))
            else:
                draw.text((tx + 1, ty + 1), line, font=sfont, fill=(0, 0, 0, 210))
                draw.text((tx, ty), line, font=sfont, fill=(255, 252, 244, 255))

    return Image.alpha_composite(im, ov).convert("RGB")


def _compose_sheet(tiles: list[tuple[object, str]], out_path: Path, cols: int, header: str):
    from PIL import Image, ImageDraw

    tw, th = tiles[0][0].size
    rows = math.ceil(len(tiles) / cols)
    pad, header_h, cap_h = 8, 38, 24
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * pad, header_h + rows * (th + cap_h + pad) + pad), (34, 30, 28))
    draw = ImageDraw.Draw(sheet)
    hfont = _load_pil_font(16)
    cfont = _load_pil_font(12)
    draw.text((pad, 9), header, font=hfont, fill=(255, 245, 226))
    for i, (im, label) in enumerate(tiles):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = header_h + r * (th + cap_h + pad)
        sheet.paste(im, (x, y))
        draw.rectangle([x, y + th, x + tw, y + th + cap_h], fill=(50, 44, 40))
        draw.text((x + 6, y + th + 5), label, font=cfont, fill=(250, 240, 225))
    sheet.save(out_path, format="PNG", optimize=True)


def compose_qa_sheets(raw_dir: Path, out_dir: Path):
    meta = json.loads(SHOT_JSON.read_text(encoding="utf-8"))
    by_id = {s["id"]: s for s in meta["shots"]}
    out_dir.mkdir(parents=True, exist_ok=True)

    ringkas_tiles = []
    for s in meta["shots"]:
        im = _overlay_subtitle_and_badge(raw_dir / f"shot_{s['id']}.png", s, int(s["qaFrame"]))
        short_t = s["title"][:26] + ("…" if len(s["title"]) > 26 else "")
        cap = f"{s['id']} [{s['framingCode']}/{s['angleLabel']}] · {short_t} [F{s['qaFrame']}]"
        ringkas_tiles.append((im, cap))

    _compose_sheet(
        ringkas_tiles,
        out_dir / "Ringkas.png",
        cols=4,
        header="Peta Bintang Ruang Tamu — Pustaka Scene Gaya Bluey 16 Shot (6 Framing · 3 Angle · Sumbu 180°)",
    )

    pose_tiles = []
    for pq in meta["poseQaFrames"]:
        s = by_id[pq["shot"]]
        im = _overlay_subtitle_and_badge(raw_dir / f"pose_{pq['id']}.png", s, int(pq["frame"]))
        pose_tiles.append((im, f"{pq['label']} [F{pq['frame']}]"))

    _compose_sheet(
        pose_tiles,
        out_dir / "Pose.png",
        cols=4,
        header="Peta Bintang Ruang Tamu — Detail Pasangan Eyeline Match, Sudut Rendah/Tinggi, & Insert (Pose.png)",
    )
    print(f"[compose] Wrote {out_dir / 'Ringkas.png'} & {out_dir / 'Pose.png'}", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    if "--build" in argv:
        build_scene()
    elif "--check" in argv:
        check_scene()
    elif "--render-qa" in argv:
        idx = argv.index("--render-qa")
        raw_dir = Path(argv[idx + 1])
        render_qa_raw(raw_dir, use_gpu="--gpu" in argv)
    elif "--compose-qa" in argv:
        idx = argv.index("--compose-qa")
        compose_qa_sheets(Path(argv[idx + 1]), Path(argv[idx + 2]))
    else:
        print("Specify --build, --check, --render-qa <raw_dir> [--gpu], or --compose-qa <raw_dir> <out_dir>")
        sys.exit(2)


if __name__ == "__main__":
    main()
