"""Build all remaining 8 Halo cat Meshy variants (Popo, Cupi, Belang, Bobol, Ireng, Pobi/Taytay, Pobo, Pontu).

Reuses the 26-bone Meshy armature, cycles baking, smooth PBR + emissive Halo shader,
female Lash/Blush patches, and fluffy-tail transplant helpers from `build_meshy_variants.py`.

Usage (Blender 5.3):
  blender -b --factory-startup --python-exit-code 1 \
      -P blender/tools/build_all_meshy_cats.py -- --chars all --qa --rest <rest_dir>
"""

from __future__ import annotations

import math
import sys
from math import radians
from pathlib import Path

import bmesh
import bpy

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
HALO_CATS_DIR = THIS_DIR / "halo_cats"
for p in (THIS_DIR, HALO_CATS_DIR):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from profiles import palette  # noqa: E402
from build_meshy_variants import (  # noqa: E402
    BLENDER_ROOT,
    MESHY_MODELS,
    ShaderDSL,
    attach_pbr_maps,
    bake_color_socket_to_atlas,
    build_26_bone_rig,
    clean_whiskers,
    enable_cycles_gpu,
    extract_bambang_tail_bmesh,
    finalize_halo_pbr_shader,
    import_meshy_glb,
    level_stance,
    linear,
    paint_halo_oval_eyes,
    render_meshy_qa,
    replace_poncat_tail,
    rgb,
    smooth,
)


def dist2_ellipse(d: ShaderDSL, x, cx: float, rx: float, y, cy: float, ry: float, blur: float = 0.20):
    """Return smooth 0..1 mask inside normalized ellipse ((x-cx)/rx)^2 + ((y-cy)/ry)^2 <= 1."""
    dx = d.calc("DIVIDE", d.calc("SUBTRACT", x, cx), rx)
    dy = d.calc("DIVIDE", d.calc("SUBTRACT", y, cy), ry)
    r2 = d.calc("ADD", d.calc("MULTIPLY", dx, dx), d.calc("MULTIPLY", dy, dy))
    return d.smooth(r2, 1.0 + blur, 1.0 - blur)


def apply_standard_face(d: ShaderDSL, base, r, g, b, rg, ox, oy, oz, in_body_uv, nose_hex: str, heterochromia: bool = False, eye_x: float = 0.155, eye_z: float = 1.385, eye_ring_hex: str | None = None, sclera_hex: str = "FFF7F0"):
    """Paint nose and canonical Halo tall-oval eyes (black ring + white/blue sclera + vertical oval pupil)."""
    center_x = d.calc("ABSOLUTE", ox)
    # Pink/dark nose on snout tip
    nose_tip = d.calc("MULTIPLY", d.smooth(center_x, 0.062, 0.032), d.smooth(r, linear(33), linear(47)))
    nose_mask = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", nose_tip, d.calc("MULTIPLY", d.smooth(oz, 1.17, 1.21), d.smooth(oz, 1.31, 1.27))),
        d.smooth(oy, -0.50, -0.54),
    )
    base = d.mix(base, nose_hex, nose_mask)
    return paint_halo_oval_eyes(
        d,
        base,
        ox,
        oy,
        oz,
        in_body_uv,
        fur_hex="FFF7F0",
        eye_x=eye_x,
        eye_z=eye_z,
        heterochromia=heterochromia,
        sclera_hex=sclera_hex,
        outer_halo_hex=eye_ring_hex,
        wipe_old=False,
    )


# ---------------------------------------------------------------------------
# Coat Shader Builders (matching lineup illustration + profiles.py / coats.py)
# ---------------------------------------------------------------------------
def coat_popo(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    center_x = d.calc("ABSOLUTE", ox)
    base = rgb(pal["fur"])  # #FEF3E4
    # Subtle warm cream highlight on snout & belly
    muzzle = d.calc("MULTIPLY", d.smooth(center_x, 0.16, 0.09), d.calc("MULTIPLY", d.smooth(oy, -0.40, -0.52), d.smooth(oz, 1.32, 1.24)))
    base = d.mix(base, pal["light"], muzzle)
    # Iconic buttercream scalloped chest bib (#FFE6B6)
    wave = d.calc("MULTIPLY", d.calc("SINE", d.calc("MULTIPLY", ox, 32.0)), 0.045)
    bib_z_lo = d.calc("ADD", 0.56, wave)
    bib_mask = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", d.smooth(center_x, 0.21, 0.12), d.smooth(oy, -0.22, -0.34)),
        d.calc("MULTIPLY", d.smooth(oz, 0.99, 0.93), d.smooth(d.calc("SUBTRACT", oz, bib_z_lo), -0.02, 0.04)),
    )
    base = d.mix(base, pal["bib"], d.calc("MULTIPLY", bib_mask, in_body_uv))
    # Pink inner ears (#FFBDBB)
    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], d.calc("MULTIPLY", blush_ear, in_body_uv))
    # 3 tiny warm-tan Popo cheek freckles (#CBA887) per Halo Bintik canon
    for fx, fz in ((0.215, 1.245), (0.245, 1.220), (0.265, 1.250)):
        dot = d.calc("MULTIPLY", dist2_ellipse(d, center_x, fx, 0.011, oz, fz, 0.011, blur=0.35), d.smooth(oy, -0.35, -0.45))
        base = d.mix(base, pal["brow"], dot)
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body_uv, "A9614B", eye_x=ex, eye_z=ez, sclera_hex="FFF7F0")


def coat_cupi(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    center_x = d.calc("ABSOLUTE", ox)
    base = rgb(pal["fur"])  # #FFF6E9
    # Subtle soft warm breast oval
    bib = d.calc("MULTIPLY", dist2_ellipse(d, ox, 0.0, 0.22, oz, 0.72, 0.26), d.smooth(oy, -0.18, -0.32))
    base = d.mix(base, pal["bib"], d.calc("MULTIPLY", bib, in_body_uv))
    # Pink inner ears (#FFBFB5)
    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], d.calc("MULTIPLY", blush_ear, in_body_uv))
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body_uv, "EF9286", heterochromia=True, eye_x=ex, eye_z=ez)


def coat_belang(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    center_x = d.calc("ABSOLUTE", ox)
    base = rgb(pal["fur"])  # #413835 dark calico base
    # White/cream snout + chest + belly bib (#FFE7C4)
    muzzle_cream = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", d.smooth(center_x, 0.19, 0.11), d.smooth(oy, -0.30, -0.44)),
        d.calc("MULTIPLY", d.smooth(oz, 1.35, 1.25), d.smooth(oz, 0.96, 1.06)),
    )
    belly_cream = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", d.smooth(center_x, 0.23, 0.13), d.smooth(oy, -0.18, -0.32)),
        d.calc("MULTIPLY", d.smooth(oz, 1.04, 0.96), d.smooth(oz, 0.28, 0.38) if n == 2 else d.smooth(oz, 0.42, 0.54)),
    )
    base = d.mix(base, pal["bib"], d.calc("MAXIMUM", muzzle_cream, belly_cream))

    # Calico orange patches (#EDA950): right ear cap & brow accent, left cheek spot, hip spots, tail spot
    ear_orange_r = d.calc("MULTIPLY", d.smooth(ox, -0.05, -0.12), d.smooth(oz, 1.48, 1.58))
    ear_orange_l = d.calc("MULTIPLY", d.smooth(ox, 0.16, 0.24), d.smooth(oz, 1.55, 1.66))
    cheek_orange_l = d.calc("MULTIPLY", dist2_ellipse(d, ox, 0.28, 0.11, oz, 1.16, 0.11), d.smooth(oy, -0.05, -0.25))
    flank_orange = d.calc(
        "MAXIMUM",
        d.calc("MULTIPLY", dist2_ellipse(d, oy, 0.15 if n == 2 else 0.30, 0.22, oz, 0.45 if n == 2 else 0.72, 0.18), d.smooth(ox, -0.05, -0.15)),
        d.calc("MULTIPLY", dist2_ellipse(d, oy, 0.08 if n == 2 else 0.22, 0.18, oz, 0.58 if n == 2 else 0.80, 0.16), d.smooth(ox, 0.06, 0.16)),
    )
    tail_orange = d.calc("MULTIPLY", d.smooth(oy, 0.32 if n == 2 else 0.52, 0.42 if n == 2 else 0.62), d.smooth(oz, 0.52 if n == 2 else 1.18, 0.34 if n == 2 else 0.92))
    calico_orange = d.calc("MAXIMUM", d.calc("MAXIMUM", ear_orange_r, ear_orange_l), d.calc("MAXIMUM", cheek_orange_l, d.calc("MAXIMUM", flank_orange, tail_orange)))
    base = d.mix(base, pal["accent"], calico_orange)

    # Cream paws (#FFE9C6)
    if n == 2:
        gloves = d.smooth(center_x, 0.455, 0.485)
        boots = d.calc("MULTIPLY", d.smooth(oz, 0.22, 0.17), d.smooth(center_x, 0.32, 0.24))
        paws = d.calc("MAXIMUM", gloves, boots)
    else:
        paws = d.smooth(oz, 0.20, 0.14)
    base = d.mix(base, pal["light"], paws)

    # Pink inner ears (#E8A69D)
    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], blush_ear)
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body_uv, "E0888A", eye_x=ex, eye_z=ez)


def coat_bobol(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    center_x = d.calc("ABSOLUTE", ox)
    base = rgb(pal["fur"])  # #ED9F50 warm orange tabby
    # Cream muzzle, chest/belly oval, paws, and tail tip (#FFF1DD)
    muzzle = d.calc("MULTIPLY", d.smooth(center_x, 0.11, 0.06), d.calc("MULTIPLY", d.smooth(oy, -0.44, -0.52), d.smooth(oz, 1.29, 1.22)))
    belly = d.calc(
        "MULTIPLY",
        d.smooth(center_x, 0.21, 0.12),
        d.calc("MULTIPLY", d.smooth(oy, -0.20, -0.34), d.calc("MULTIPLY", d.smooth(oz, 1.00, 0.90), d.smooth(oz, 0.30, 0.40) if n == 2 else d.smooth(oz, 0.44, 0.56))),
    )
    if n == 2:
        paws = d.calc("MAXIMUM", d.smooth(center_x, 0.455, 0.485), d.calc("MULTIPLY", d.smooth(oz, 0.20, 0.15), d.smooth(center_x, 0.32, 0.24)))
        tail_tip = d.calc("MULTIPLY", d.smooth(oy, 0.45, 0.54), d.smooth(oz, 0.44, 0.52))
    else:
        paws = d.smooth(oz, 0.18, 0.12)
        tail_tip = d.calc("MULTIPLY", d.smooth(oy, 0.50, 0.62), d.smooth(oz, 1.12, 1.24))
    cream_mask = d.calc("MAXIMUM", d.calc("MAXIMUM", muzzle, belly), d.calc("MAXIMUM", paws, tail_tip))

    # Tabby stripes (#BC6226): forehead M bars, cheek bars, side body bands, fluffy tail rings
    fore_bar = d.calc(
        "MULTIPLY",
        d.smooth(d.calc("ABSOLUTE", d.calc("SINE", d.calc("MULTIPLY", ox, 44.0))), 0.60, 0.85),
        d.calc("MULTIPLY", d.smooth(center_x, 0.13, 0.08), d.calc("MULTIPLY", d.smooth(oy, -0.28, -0.40), d.calc("MULTIPLY", d.smooth(oz, 1.50, 1.56), d.smooth(oz, 1.76, 1.68)))),
    )
    cheek_bars = d.calc(
        "MULTIPLY",
        d.smooth(d.calc("ABSOLUTE", d.calc("SINE", d.calc("MULTIPLY", oz, 52.0))), 0.62, 0.86),
        d.calc("MULTIPLY", d.calc("MULTIPLY", d.smooth(center_x, 0.18, 0.24), d.smooth(oy, -0.10, -0.22)), d.calc("MULTIPLY", d.smooth(oz, 1.10, 1.16), d.smooth(oz, 1.38, 1.32))),
    )
    side_bars = d.calc(
        "MULTIPLY",
        d.smooth(d.calc("SINE", d.calc("MULTIPLY", oz, 26.0)), 0.45, 0.80),
        d.calc("MULTIPLY", d.smooth(center_x, 0.18, 0.27), d.calc("MULTIPLY", d.smooth(oz, 0.28, 0.36), d.smooth(oz, 0.94, 0.84))),
    )
    tail_rings = d.calc(
        "MULTIPLY",
        d.smooth(d.calc("ABSOLUTE", d.calc("SINE", d.calc("MULTIPLY", oz, 32.0))), 0.52, 0.82),
        d.calc("SUBTRACT", 1.0, in_body_uv),
    )
    stripes = d.calc("MULTIPLY", d.calc("MAXIMUM", d.calc("MAXIMUM", fore_bar, cheek_bars), d.calc("MAXIMUM", side_bars, tail_rings)), d.calc("SUBTRACT", 1.0, cream_mask))
    base = d.mix(base, pal["accent"], stripes)
    base = d.mix(base, pal["light"], cream_mask)

    # Pink inner ears (#FFB6A7)
    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], d.calc("MULTIPLY", blush_ear, in_body_uv))
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body_uv, pal["nose"], eye_x=ex, eye_z=ez)


def coat_ireng(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    center_x = d.calc("ABSOLUTE", ox)
    base = rgb(pal["fur"])  # #393432 sleek black
    # Subtle soft dark-slate paws (#574D48) so toes & limbs separate cleanly
    if n == 2:
        paws = d.calc("MAXIMUM", d.smooth(center_x, 0.455, 0.49), d.calc("MULTIPLY", d.smooth(oz, 0.20, 0.14), d.smooth(center_x, 0.32, 0.24)))
    else:
        paws = d.smooth(oz, 0.18, 0.11)
    base = d.mix(base, pal["accent"], paws)
    # Warm muted inner ears (#A77B71)
    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], blush_ear)
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body_uv, pal["nose"], eye_x=ex, eye_z=ez, eye_ring_hex="8F7F77")


def coat_pobi(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    # Taytay: warm grey-taupe (#B49E92) with asymmetric cream fur cheek/ear/flank tufts (#FFECCF) & darker taupe accent (#806E68)
    center_x = d.calc("ABSOLUTE", ox)
    base = rgb(pal["fur"])  # #B49E92
    # Cream cheek fur tufts (like #9 Taytay in lineup!) + side torso fluff tuft
    wave = d.calc("MULTIPLY", d.calc("SINE", d.calc("MULTIPLY", oz, 42.0)), 0.03)
    cheek_tufts = d.calc(
        "MULTIPLY",
        dist2_ellipse(d, ox, -0.26, 0.15, oz, 1.18, 0.12),
        d.smooth(d.calc("ADD", oy, wave), -0.15, -0.32),
    )
    flank_tuft = d.calc(
        "MULTIPLY",
        dist2_ellipse(d, ox, 0.16, 0.14, oz, 0.62 if n == 2 else 0.78, 0.12),
        d.smooth(d.calc("ADD", oy, wave), -0.12, -0.30),
    )
    base = d.mix(base, pal["light"], d.calc("MAXIMUM", cheek_tufts, flank_tuft))
    # Darker taupe (#806E68) ear accent & subtle tail base
    ear_dark = d.calc("MULTIPLY", d.smooth(ox, -0.08, -0.16), d.smooth(oz, 1.56, 1.66))
    tail_spot = d.calc("MULTIPLY", dist2_ellipse(d, ox, 0.0, 0.14, oz, 0.42 if n == 2 else 1.00, 0.16), d.smooth(oy, 0.28 if n == 2 else 0.48, 0.38 if n == 2 else 0.58))
    base = d.mix(base, pal["accent"], d.calc("MAXIMUM", ear_dark, tail_spot))
    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], blush_ear)
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body_uv, pal["nose"], eye_x=ex, eye_z=ez)


def coat_pobo(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    # Pobo: darker warm umber-grey (#94817C) with soft lighter taupe-cream flank tuft (#BAA294)
    base = rgb(pal["fur"])  # #94817C
    wave = d.calc("MULTIPLY", d.calc("SINE", d.calc("MULTIPLY", oz, 42.0)), 0.03)
    flank_tuft = d.calc(
        "MULTIPLY",
        dist2_ellipse(d, ox, -0.12, 0.15, oz, 0.58 if n == 2 else 0.74, 0.11),
        d.smooth(d.calc("ADD", oy, wave), -0.10, -0.28),
    )
    tail_accent = d.calc("MULTIPLY", d.smooth(oy, 0.34 if n == 2 else 0.54, 0.46 if n == 2 else 0.64), d.smooth(oz, 0.48 if n == 2 else 1.12, 0.32 if n == 2 else 0.90))
    base = d.mix(base, pal["accent"], d.calc("MAXIMUM", flank_tuft, tail_accent))
    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], blush_ear)
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body_uv, pal["nose"], eye_x=ex, eye_z=ez)


def coat_ido(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    # Ido: rich dark chocolate (#48372F) with warm amber head/flank/tail spots (#E99645) per lineup #7
    base = rgb(pal["fur"])  # #48372F
    amber_head = d.calc(
        "MULTIPLY",
        dist2_ellipse(d, ox, -0.14, 0.19, oz, 1.46, 0.22),
        d.smooth(oy, 0.05, -0.25),
    )
    amber_cheek = d.calc(
        "MULTIPLY",
        dist2_ellipse(d, ox, 0.24, 0.08, oz, 1.24, 0.07),
        d.smooth(oy, -0.12, -0.32),
    )
    amber_flank = d.calc(
        "MULTIPLY",
        dist2_ellipse(d, ox, -0.20, 0.14, oz, 0.56 if n == 2 else 0.72, 0.13),
        d.smooth(oy, 0.20, -0.10),
    )
    amber_tail = d.calc(
        "MULTIPLY",
        d.smooth(oy, 0.34 if n == 2 else 0.54, 0.44 if n == 2 else 0.64),
        d.smooth(oz, 0.50 if n == 2 else 1.15, 0.34 if n == 2 else 0.94),
    )
    amber = d.calc("MAXIMUM", d.calc("MAXIMUM", amber_head, amber_cheek), d.calc("MAXIMUM", amber_flank, amber_tail))
    base = d.mix(base, pal["accent"], amber)
    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], blush_ear)
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body_uv, pal["nose"], eye_x=ex, eye_z=ez)


def coat_pontu(d: ShaderDSL, n: int, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal):
    # Pontu: female twin of Poncat with BOTH ears + symmetrical temple caps in charcoal (#544C4D)!
    center_x = d.calc("ABSOLUTE", ox)
    is_tail = d.calc(
        "MULTIPLY",
        d.smooth(uv_u, 0.914, 0.920),
        d.calc("MULTIPLY", d.smooth(uv_v, 0.335, 0.343), d.smooth(uv_v, 0.495, 0.487)),
    )
    in_body = d.calc("SUBTRACT", 1.0, is_tail)
    base = rgb(pal["fur"])  # #FFF6EF

    # Symmetrical BOTH ears + top temple caps (#544C4D)
    ear_cap_metric = d.calc("ADD", oz, d.calc("MULTIPLY", center_x, 0.62))
    ear_cap = d.calc("MULTIPLY", d.smooth(ear_cap_metric, 1.70, 1.74), d.smooth(center_x, 0.04, 0.11))
    base = d.mix(base, "544C4D", ear_cap)

    blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
    base = d.mix(base, pal["pink"], d.calc("MULTIPLY", blush_ear, in_body))

    if n == 2:
        gloves = d.smooth(center_x, 0.455, 0.485)
        boots = d.calc("MULTIPLY", d.smooth(oz, 0.25, 0.20), d.calc("MULTIPLY", d.smooth(oy, 0.16, 0.10), d.smooth(center_x, 0.34, 0.27)))
        base = d.mix(base, "544C4D", gloves)
        base = d.mix(base, "544C4D", boots)
        rump_dy = d.calc("SUBTRACT", oz, 0.42)
        rump_r = d.calc("ADD", d.calc("MULTIPLY", ox, ox), d.calc("MULTIPLY", rump_dy, rump_dy))
        rump_spot = d.calc("MULTIPLY", d.smooth(rump_r, 0.105, 0.080), d.smooth(oy, 0.08, 0.14))
    else:
        leg_sides = d.smooth(center_x, 0.055, 0.125)
        front_legs = d.calc("MULTIPLY", d.calc("MULTIPLY", d.smooth(oy, -0.05, -0.14), d.smooth(oz, 0.49, 0.40)), leg_sides)
        base = d.mix(base, "544C4D", front_legs)
        hind_pads = d.calc("MULTIPLY", d.smooth(oy, 0.14, 0.22), d.smooth(oz, 0.045, 0.020))
        base = d.mix(base, pal["pink"], hind_pads)
        rump_dz = d.calc("SUBTRACT", oz, 0.80)
        rump_r = d.calc("ADD", d.calc("MULTIPLY", ox, ox), d.calc("MULTIPLY", rump_dz, rump_dz))
        rump_spot = d.calc("MULTIPLY", d.smooth(rump_r, 0.105, 0.080), d.smooth(oy, 0.30, 0.38))

    base = d.mix(base, "544C4D", d.calc("MAXIMUM", rump_spot, is_tail))
    ex = 0.155 if n == 2 else 0.162
    ez = 1.402 if n == 2 else 1.382
    return apply_standard_face(d, base, r, g, b, rg, ox, oy, oz, in_body, "F29EA0", eye_x=ex, eye_z=ez)


# ---------------------------------------------------------------------------
# Unified Cat Specs & Build Runner
# ---------------------------------------------------------------------------
CAT_SPECS = {
    "popo":   {"cap": "Popo",   "scale": 0.70, "fluffy_tail": True,  "coat": coat_popo,   "lid": "FEF3E4"},
    "cupi":   {"cap": "Cupi",   "scale": 0.96, "fluffy_tail": True,  "coat": coat_cupi,   "lid": "FFF6E9"},
    "belang": {"cap": "Belang", "scale": 0.98, "fluffy_tail": False, "coat": coat_belang, "lid": "413835", "lid_line": "1B1412"},
    "bobol":  {"cap": "Bobol",  "scale": 0.72, "fluffy_tail": True,  "coat": coat_bobol,  "lid": "ED9F50"},
    "ido":    {"cap": "Ido",    "scale": 0.70, "fluffy_tail": False, "coat": coat_ido,    "lid": "48372F", "lid_line": "1B1412"},
    "ireng":  {"cap": "Ireng",  "scale": 1.00, "fluffy_tail": False, "coat": coat_ireng,  "lid": "393432", "lid_line": "776761"},
    "pobi":   {"cap": "Pobi",   "scale": 0.70, "fluffy_tail": False, "coat": coat_pobi,   "lid": "B49E92"},
    "pobo":   {"cap": "Pobo",   "scale": 0.70, "fluffy_tail": False, "coat": coat_pobo,   "lid": "94817C"},
    "pontu":  {"cap": "Pontu",  "scale": 0.70, "fluffy_tail": True,  "coat": coat_pontu,  "lid": "FFF6EF", "extra_lash": True},
}


def sculpt_silhouette(body_obj, n: int, char_id: str, tail_vg_map: dict | None = None) -> None:
    """Apply smooth 2D-friendly silhouette differences (cheeks, ears, waist, tail shape) before rigging."""
    quad = n == 4
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.verts.ensure_lookup_table()
    tail_set = set(tail_vg_map.keys()) if tail_vg_map else set()

    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        ax = abs(x)
        # Smooth guards: keep soles grounded (z > 0.18) and keep raycast front face untouched (|x| > 0.20)
        w_cheek = smooth(0.19, 0.27, ax) * smooth(-0.48, -0.26, y) * smooth(-0.04, -0.22, y) * smooth(0.98, 1.12, z) * smooth(1.44, 1.30, z)
        w_slim = smooth(0.20, 0.31, ax) * smooth(0.20, 0.36, z) * smooth(1.54, 1.36, z)
        w_ear = smooth(1.55, 1.85, z) * smooth(0.08, 0.20, ax)

        if char_id == "popo":
            # Thick fluffy cheeks + plush neck/chest fur + short compact pom-pom tail
            lobe = 0.85 + 0.15 * math.sin((z - 1.04) * 16.0)
            v.co.x += math.copysign(0.064 * w_cheek * lobe, x)
            w_ruff = smooth(0.56, 0.74, z) * smooth(1.00, 0.84, z) * smooth(0.16, 0.28, ax)
            v.co.x += math.copysign(0.028 * w_ruff, x)
            if v.index in tail_set:
                ay = 0.46 if quad else 0.25
                az = 0.72 if quad else 0.20
                v.co.x *= 1.24
                v.co.y = ay + (y - ay) * 0.72
                v.co.z = az + (z - az) * 0.76
        elif char_id == "cupi":
            # Big thick fluffy 2-lobe cheeks + plush ruff + grand plush tail
            lobe = 0.82 + 0.18 * math.sin((z - 1.02) * 17.0)
            v.co.x += math.copysign(0.078 * w_cheek * lobe, x)
            w_ruff = smooth(0.56, 0.74, z) * smooth(1.00, 0.84, z) * smooth(0.16, 0.28, ax)
            v.co.x += math.copysign(0.030 * w_ruff, x)
            if v.index in tail_set:
                ay = 0.46 if quad else 0.25
                az = 0.72 if quad else 0.20
                v.co.x *= 1.18
                v.co.y = ay + (y - ay) * 1.12
                v.co.z = az + (z - az) * 1.16
        elif char_id == "belang":
            # Slender athletic calico torso & face
            v.co.x *= 1.0 - 0.075 * w_slim
        elif char_id == "bobol":
            # Thick fluffy cheeks + plush torso ruff + bushy fluffy tabby tail with white tip
            lobe = 0.84 + 0.16 * math.sin((z - 1.03) * 16.5)
            v.co.x += math.copysign(0.068 * w_cheek * lobe, x)
            w_ruff = smooth(0.45, 0.65, z) * smooth(0.98, 0.82, z) * smooth(0.16, 0.28, ax)
            v.co.x += math.copysign(0.028 * w_ruff, x)
            if v.index in tail_set:
                ay = 0.46 if quad else 0.25
                az = 0.72 if quad else 0.20
                v.co.x *= 1.12
                v.co.y = ay + (y - ay) * 1.06
                v.co.z = az + (z - az) * 1.10
        elif char_id == "ireng":
            # Sleek narrow black cat silhouette + pointed tall ears + slim tail
            v.co.x *= 1.0 - 0.11 * w_slim
            v.co.z += 0.058 * w_ear
            v.co.x *= 1.0 - 0.09 * w_ear
            is_native_tail = (y > 0.50 and z > 0.72 and ax < 0.16) if quad else (y > 0.30 and z < 0.68 and ax < 0.16)
            if is_native_tail:
                v.co.x *= 0.88
        elif char_id == "pobi":
            # Lively twin Taytay: plump cheek puffs + gentle hip fluff
            v.co.x += math.copysign(0.042 * w_cheek, x)
            w_hip = smooth(0.28, 0.44, z) * smooth(0.86, 0.64, z) * smooth(0.18, 0.32, ax)
            v.co.x += math.copysign(0.032 * w_hip, x)
        elif char_id == "pobo":
            # Calm chubby twin Pobo: rounded belly/hips + slightly broader ears
            w_belly = smooth(0.18, 0.32, z) * smooth(0.95, 0.72, z) * smooth(0.12, 0.25, math.hypot(x, y))
            v.co.x *= 1.0 + 0.065 * w_belly
            v.co.y *= 1.0 + 0.055 * w_belly
            v.co.x *= 1.0 + 0.060 * w_ear
        elif char_id == "pontu":
            # Twin sister Pontu: gently tapered lower cheeks & refined pointed ears
            w_jaw = smooth(0.19, 0.30, ax) * smooth(0.92, 1.04, z) * smooth(1.26, 1.14, z)
            v.co.x *= 1.0 - 0.055 * w_jaw
            v.co.z += 0.032 * w_ear
            v.co.x *= 1.0 - 0.06 * w_ear

    bm.to_mesh(body_obj.data)
    bm.free()
    body_obj.data.update()


def build_cat(char_id: str, save_blend: bool = True, render_qa: bool = True, rest_dir: Path | None = None):
    spec = CAT_SPECS[char_id]
    cap = spec["cap"]
    scale = spec["scale"]
    pal = palette(char_id)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end, scene.render.fps = 1, 96, 24
    enable_cycles_gpu(scene, 8)

    tail_bm = extract_bambang_tail_bmesh() if spec["fluffy_tail"] else None
    pairs = []

    for n in (2, 4):
        obj = import_meshy_glb(f"ido_{n}", apply_khr_uv=True)
        level_stance(obj, n)
        obj.name = obj.data.name = f"{cap}_{n}_Body"

        tex_paths = {
            "color": MESHY_MODELS / f"Cat_{n}_Feet_Quad_Remesh_color (1).webp",
            "metallic": MESHY_MODELS / f"Cat_{n}_Feet_Quad_Remesh_metallic (1).png",
            "roughness": MESHY_MODELS / f"Cat_{n}_Feet_Quad_Remesh_roughness (1).png",
            "normal": MESHY_MODELS / f"Cat_{n}_Feet_Quad_Remesh_normal (1).png",
        }
        if tail_bm is not None:
            tail_vg_map = replace_poncat_tail(obj, n, tail_bm)
        else:
            clean_whiskers(obj, n)
            tail_vg_map = None
        sculpt_silhouette(obj, n, char_id, tail_vg_map)

        mat, tnodes = attach_pbr_maps(obj, f"{cap}_{n}", tex_paths)
        keep = set(mat.node_tree.nodes)
        d = ShaderDSL(mat)
        r, g, b = d.sep_rgb(tnodes["color"].outputs[0])
        rg, _, _ = d.sep_rgb(tnodes["roughness"].outputs[0])
        ox, oy, oz = d.pos_xyz()
        uv_node = d.node("TexCoord")
        uv_u, uv_v, _ = d.sep_xyz(uv_node.outputs["UV"])
        in_body_uv = (
            d.calc(
                "SUBTRACT",
                1.0,
                d.calc(
                    "MULTIPLY",
                    d.smooth(uv_u, 0.914, 0.920),
                    d.calc("MULTIPLY", d.smooth(uv_v, 0.335, 0.343), d.smooth(uv_v, 0.495, 0.487)),
                ),
            )
            if tail_bm is not None
            else 1.0
        )

        base_sock = spec["coat"](d, n, r, g, b, rg, ox, oy, oz, uv_u, uv_v, in_body_uv, pal)
        bake_img = bake_color_socket_to_atlas(obj, mat, base_sock, f"{cap}_{n}_Halo", keep, scene)
        finalize_halo_pbr_shader(mat, bake_img.outputs[0], f"{cap} {n} | Halo")
        if tnodes["color"] in mat.node_tree.nodes.values():
            mat.node_tree.nodes.remove(tnodes["color"])

        if char_id == "popo":
            tail_pts = (
                [(0, 0.46, 0.72), (0, 0.56, 0.82), (0, 0.58, 0.96), (0, 0.52, 1.08)]
                if n == 4
                else [(0, 0.25, 0.20), (0, 0.36, 0.20), (0, 0.44, 0.30), (0, 0.46, 0.42)]
            )
        elif tail_bm is not None:
            tail_pts = (
                [(0, 0.48, 0.72), (0, 0.62, 0.88), (0, 0.64, 1.10), (0, 0.55, 1.30)]
                if n == 4
                else [(0, 0.25, 0.22), (0, 0.42, 0.20), (0, 0.56, 0.36), (0, 0.62, 0.56)]
            )
        else:
            tail_pts = (
                [(0, 0.48, 0.75), (0, 0.63, 0.88), (0, 0.66, 1.08), (0, 0.57, 1.24)]
                if n == 4
                else [(0, 0.25, 0.23), (0, 0.40, 0.20), (0, 0.52, 0.34), (0, 0.56, 0.50)]
            )

        rig, col = build_26_bone_rig(
            char_id,
            cap,
            obj,
            n,
            scale,
            tail_pts=tail_pts,
            face_cfg={
                "lid_hex": spec["lid"],
                "brow_hex": pal["brow"],
                "smile_hex": pal["smile"],
                "lid_line_hex": spec.get("lid_line", "1E191A"),
                "extra_lash": bool(spec.get("extra_lash")),
            },
            tail_vg_map=tail_vg_map,
        )
        pairs.append((rig, col, n))

    if tail_bm is not None:
        tail_bm.free()

    if save_blend:
        out_dir = BLENDER_ROOT / "characters" / char_id / "meshy"
        out_dir.mkdir(parents=True, exist_ok=True)
        scene.frame_set(1)
        for rig, _, n in pairs:
            rig.location.x = (-0.555 if n == 2 else 0.555) * (scale / 0.70)
            rig.rotation_euler.z = radians(24 if n == 2 else -34)
        bpy.ops.outliner.orphans_purge(do_recursive=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(out_dir / f"{cap}_Meshy.blend"), compress=True, relative_remap=False)
        print(f"[{char_id}] Saved {cap}_Meshy.blend")

    if rest_dir:
        c_rest = rest_dir / char_id
        c_rest.mkdir(parents=True, exist_ok=True)
        for rig, col, n in pairs:
            rig.location.x = 0.0
            rig.rotation_euler.z = 0.0
            bpy.ops.object.select_all(action="DESELECT")
            for ob in col.objects:
                ob.select_set(True)
            bpy.context.view_layer.objects.active = rig
            bpy.ops.export_scene.gltf(
                filepath=str(c_rest / f"rest{n}.glb"),
                use_selection=True,
                export_format="GLB",
                export_animation_mode="ACTIVE_ACTIONS",
                export_frame_range=True,
                export_anim_slide_to_zero=True,
                export_force_sampling=True,
                export_image_format="AUTO",
                export_extras=True,
            )
            print(f"[{char_id}] Exported {c_rest / f'rest{n}.glb'}")

    if render_qa:
        # Render standard 2+4 comparison card
        for rig, _, n in pairs:
            rig.location.x = (-0.555 if n == 2 else 0.555) * (scale / 0.70)
        render_meshy_qa(char_id, pairs, scale=scale)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    chars = list(CAT_SPECS.keys())
    if "--chars" in argv:
        raw = argv[argv.index("--chars") + 1]
        chars = list(CAT_SPECS.keys()) if raw == "all" else [c.strip().lower() for c in raw.split(",")]
    do_qa = "--qa" in argv
    rest_base = Path(argv[argv.index("--rest") + 1]) if "--rest" in argv else None

    for cid in chars:
        if cid in CAT_SPECS:
            build_cat(cid, save_blend=True, render_qa=do_qa, rest_dir=rest_base)


if __name__ == "__main__":
    main()
