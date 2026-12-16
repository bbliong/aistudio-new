"""Shared design data for the illustrated feline cast."""

import json
from pathlib import Path

BLENDER_ROOT = Path(__file__).resolve().parents[2]
REPO_ROOT = BLENDER_ROOT.parent
CATS = BLENDER_ROOT / "characters"
SHARED_CATS = REPO_ROOT / "shared" / "characters"
SOURCE = CATS / "popo" / "Popo_Halo.blend"
BATCHES = [
    ("bambang", "belang", "popo"),
    ("bobol", "cupi", "ido", "ireng"),
    ("pobi", "pobo", "poncat", "pontu"),
]
# Fur, outline, breast, brow, nose, smile, ear lining, accent, light fur
PALETTES = {
    "bambang": "F2B782 BB7952 FFE8D1 FFF0D6 482F29 714132 F7B8A7 E49A62 FFF1DF",
    "belang": "413835 241C1B FFE7C4 FFEACA 302329 6C4031 E8A69D EDA950 FFE9C6",
    "popo": "FEF3E4 BF9979 FFE6B6 CBA887 A9614B 91583E FFBDBB F9BA99 FFF8EF",
    "bobol": "ED9F50 A95125 F0A457 FFF1DA 442D27 733C2D FFB6A7 BC6226 FFF1DD",
    "cupi": "FFF6E9 D6BBA3 FCEBD8 C9AD96 EF9286 B26E56 FFBFB5 F7B18E FFFAF5",
    "ido": "48372F 2E211F 48372F EFA64F 30221E 301C18 ECA89F E99645 805E46",
    "ireng": "393432 211C1B 393432 776761 211C1B B39889 A77B71 574D48 564B46",
    "pobi": "B49E92 786157 B49E92 FFEAC9 382C29 614338 ECB1A4 806E68 FFECCF",
    "pobo": "94817C 695551 94817C FFEACA 362823 533B35 EFB3AC BAA294 BCA496",
    "poncat": "FFF5ED B79783 FFF1E7 D8C2B7 392E2B 4B3733 FFB4B2 544C4D FFF7EF",
    "pontu": "FFF6EF B79783 FFF2E9 B79C8F 3A3130 4B3837 FFB4B2 544C4D FFF7EF",
}


def profile(key):
    if key in ("pobi", "pobo"):
        return {
            "gender": "male",
            "defaultScale": 0.70,
            "sizeClass": "small",
            "eyelashes": False,
            "blush": False,
        }
    return json.loads(
        (SHARED_CATS / key / "character-full.json").read_text(encoding="utf-8-sig")
    )["profile"]


def palette(key):
    return dict(
        zip(
            ["fur", "ink", "bib", "brow", "nose", "smile", "pink", "accent", "light"],
            PALETTES[key].split(),
        )
    )


def rgba(h):
    def linear(v):
        c = int(v, 16) / 255
        return c / 12.92 if c < 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return tuple(linear(h[i : i + 2]) for i in [0, 2, 4]) + (1.0,)
