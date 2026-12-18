"""Gabungkan katalog 200 gerakan/ekspresi ke master Popo & Naoki.

Tahap: A (kucing->Popo), B (bayi->Naoki), C (kartun anak->Popo),
D (ekspresi->Popo+Naoki), ALL. Action lama tidak disentuh/dihapus.
Pose prosedural dari deskripsi katalog; properti sederhana dibuat di
collection Katalog200 dan dimunculkan oleh Action-nya sendiri.
"""
import bpy, math, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / "blender/docs/KATALOG-200-GERAKAN-EKSPRESI.md"
POPO = ROOT / "blender/characters/popo/Popo.blend"
NAOKI = ROOT / "blender/characters/naoki/Naoki.blend"

def parse_catalog():
    cats, cur = {}, None
    for line in CATALOG.read_text(encoding="utf-8").splitlines():
        m = re.match(r"## ([A-D])\.", line)
        if m:
            cur = m.group(1); cats[cur] = []; continue
        m = re.match(r"\| (\d+) \| ([^|]+) \| ([^|]+) \| [^|]+ \| ([^|]+) \| ([^|]+) \|", line)
        if m and cur:
            cats[cur].append(dict(no=int(m.group(1)), name=m.group(2).strip(),
                desc=m.group(3).strip(), prop=m.group(4).strip(), feas=m.group(5).strip()))
    assert {k: len(v) for k, v in cats.items()} == {k: 50 for k in "ABCD"}, cats.keys()
    return cats

def slug(name):
    return "".join(w.capitalize() for w in re.findall(r"[A-Za-z0-9]+", name))[:48]

# ---------- pose primitives ----------
# Sumbu terverifikasi numerik: rot X+ condong depan, Z+ condong ke kanan
# karakter, Y puntir. Loc Root/Hips: X samping, Y atas, Z depan.
# Lengan: Z keluar bertanda + kanan / - kiri; X- angkat ke depan.
def arm_pose(side, kind):
    s = 1 if side == "R" else -1
    table = {
        "down":       ((0,0,4*s),(-6,0,0),(0,0,0)),
        "side":       ((0,0,72*s),(-8,0,6*s),(0,0,0)),
        "side_up":    ((0,0,118*s),(-12,0,14*s),(0,0,0)),
        "front":      ((-72,0,10*s),(-16,0,0),(0,0,0)),
        "front_up":   ((-128,0,16*s),(-10,0,0),(0,0,0)),
        "reach_down": ((-42,0,6*s),(-10,0,0),(0,0,0)),
        "inward":     ((-62,0,-34*s),(-38,0,0),(0,0,0)),
        "hold":       ((-54,0,-14*s),(-46,0,0),(0,0,0)),
        "cheek":      ((-52,0,22*s),(-128,0,-18*s),(0,0,0)),
        "chin":       ((-38,0,10*s),(-138,0,0),(0,0,0)),
        "back":       ((42,0,10*s),(-12,0,0),(0,0,0)),
        "cross":      ((-48,0,-52*s),(-72,0,0),(0,0,0)),
        "hip":        ((2,0,8*s),(30*s,113,23*s),(-8*s,74,3*s)),
        "scratch":    ((-118,0,34*s),(-112,0,0),(0,0,0)),
        "pray":       ((-58,0,-26*s),(-112,0,0),(0,0,0)),
        "drum":       ((-44,0,12*s),(-58,0,0),(0,0,0)),
        "point_side": ((0,0,88*s),(-4,0,0),(0,0,0)),
        "point_front":((-84,0,4*s),(-4,0,0),(0,0,0)),
        "push":       ((-78,0,-6*s),(-6,0,0),(0,0,0)),
        "pull":       ((-58,0,-8*s),(-84,0,0),(0,0,0)),
        "wave":       ((0,0,122*s),(-26,0,26*s),(0,0,10*s)),
        "clap":       ((-58,0,-30*s),(-24,0,0),(0,0,0)),
        "belly":      ((-34,0,-18*s),(-52,0,0),(0,0,0)),
        "mouth":      ((-46,0,-8*s),(-128,0,-10*s),(0,0,0)),
        "fan":        ((-70,0,26*s),(-96,0,20*s),(0,0,0)),
        "dig":        ((-66,0,8*s),(-30,0,0),(0,0,0)),
        "stir":       ((-58,0,14*s),(-70,0,-18*s),(0,0,0)),
        "throw_up":   ((-150,0,18*s),(-18,0,0),(0,0,0)),
        "sweep":      ((-52,0,38*s),(-64,0,-24*s),(0,0,0)),
        "table":      ((-52,0,16*s),(-38,0,0),(0,0,0)),
        "book":       ((-48,0,-20*s),(-58,0,10*s),(0,0,0)),
        "steer":      ((-56,0,-16*s),(-44,0,8*s),(0,0,0)),
        "ground":     ((-88,0,10*s),(-8,0,0),(0,0,0)),
        "present":    ((0,0,84*s),(-10,0,-8*s),(0,0,0)),
        "chest":      ((-44,0,-24*s),(-96,0,0),(0,0,0)),
    }
    return table[kind]

def P(**kw):
    d = dict(root_loc=(0,0,0), root_rot=(0,0,0), hips=(0,0,0), spine=(0,0,0),
             chest=(0,0,0), head=(0,0,0), gaze=(0,0,0), brow=(0,0),
             ear=(0,0), tail=(0,0,0,0), armL="down", armR="down",
             fingL="open", fingR="open", footL=(0,0,0), footR=(0,0,0),
             face={}, eyes={},
             # kanal wajah semantik (diekspor ke sidecar preview):
             blink=(0,0), squint=(0,0), lid=(0,0), smile_eyes=0.0,
             brow_happy=0.0, brow_sad=0.0, brow_mad=0.0,
             gaze_xy=(0.0,0.0), tears=0.0, flush=0.0, mood="", prop_anchor="", seq="peak")
    d.update(kw); return d

BODY = {
    "stand": P(),
    "sit": P(root_loc=(0,-0.66,0.06), hips=(24,0,0), spine=(-6,0,0), footL=(0.10,0.72,0.10), footR=(-0.10,0.72,0.10)),
    "crouch": P(root_loc=(0,-0.42,0), spine=(24,0,0), chest=(14,0,0), head=(-14,0,0),
                footL=(0,0.10,0.02), footR=(0,0.10,0.02)),
    "kneel": P(root_loc=(0,-0.58,0), spine=(10,0,0), footL=(0,-0.34,-0.04), footR=(0,-0.34,-0.04)),
    "lie_side": P(root_loc=(0.55,0.38,0), root_rot=(0,0,76), head=(0,0,-24),
                  footL=(0,0.18,0.10), footR=(0,-0.05,0.16)),
    "lie_back": P(root_loc=(0,0.10,-0.10), root_rot=(-74,0,0), head=(22,0,0),
                  footL=(0,0.22,0.28), footR=(0,0.22,0.28)),
    "prone": P(root_loc=(0,0.02,0.10), root_rot=(70,0,0), head=(-48,0,0),
               armL="front", armR="front", footL=(0,-0.28,0.12), footR=(0,-0.28,0.12)),
    "quad": P(root_loc=(0,-0.04,0.06), root_rot=(56,0,0), head=(-42,0,0),
              armL="reach_down", armR="reach_down", footL=(0,-0.30,0.06), footR=(0,-0.30,0.06)),
    "jump": P(root_loc=(0,0.44,0), armL="side_up", armR="side_up",
              footL=(0,0.16,0.26), footR=(0,0.16,0.26)),
    "lean": P(spine=(18,0,0), chest=(14,0,0), head=(-10,0,0)),
    "arch": P(spine=(-16,0,0), chest=(-14,0,0), head=(-18,0,0), armL="side", armR="side"),
}

def merge(base, **kw):
    d = dict(base); d.update(kw); return d

# Kombinasi morph mulut kuat: satu morph lemah tidak terbaca di preview.
FACES = {
    "neutral": {"Smile": .30},
    "smile": {"Smile": .95, "Grin": .25},
    "grin": {"Grin": 1.0, "Smile": .45, "Jaw Open": .18},
    "laugh": {"Laugh": 1.0, "Jaw Open": .65, "Grin": .35},
    "o": {"Mouth O": 1.0, "Jaw Open": .35},
    "a": {"Mouth A": .95, "Jaw Open": .70},
    "frown": {"Frown": 1.0, "Quiver": .30},
    "quiver": {"Quiver": 1.0, "Frown": .45},
    "snarl": {"Snarl": 1.0, "Grin": .30, "Jaw Open": .20},
    "smirk": {"Smirk.L": 1.0, "Smile": .35},
    "smirk_r": {"Smirk.R": 1.0, "Smile": .35},
    "u": {"Mouth U": 1.0},
    "e": {"Mouth E": .95, "Grin": .30},
    "cry": {"Frown": 1.0, "Quiver": .9, "Mouth A": .40, "Jaw Open": .30},
    "yawn": {"Mouth O": .85, "Mouth A": .45, "Jaw Open": .80},
}
# Nama shape key mata mesh Popo: Squint.L/R, Lid.L/R, Blink.L/R.
# (Dulu dipakai "Squint Bawah/Kelopak Atas/Kelopak Senyum" yang tidak ada
# di mesh, jadi morph mata tidak pernah terpasang.)
EYES = {
    "blink": {"Blink.L": 1, "Blink.R": 1},
    "squint": {"Squint.L": .9, "Squint.R": .9},
    "lid": {"Lid.L": .85, "Lid.R": .85},
    "wink": {"Blink.L": 1},
    "smile_eyes": {"Lid.L": .9, "Lid.R": .9, "Squint.L": .55, "Squint.R": .55},
}
EYE_SEMANTIC = {  # eyes dict -> kanal semantik pose
    "blink": dict(blink=(1,1)),
    "squint": dict(squint=(.9,.9)),
    "lid": dict(lid=(.85,.85)),
    "wink": dict(blink=(1,0)),
    "smile_eyes": dict(smile_eyes=.9, squint=(.55,.55), lid=(.9,.9)),
}

def face_of(text):
    """(morph mulut, eyes dict, kanal semantik) dari kata kunci deskripsi."""
    t = text.lower()
    for keys, f, e, sem in [
        (("tertawa","tawa","geli"), "laugh", "smile_eyes",
         dict(smile_eyes=.95, brow_happy=.8, mood="laugh")),
        (("menguap","menganga"), "a", "lid", dict(brow_sad=.3)),
        (("kaget","terkejut","takjub","kagum","terperangah"), "o", None,
         dict(brow_happy=.9, mood="fear")),
        (("menangis","tangis"), "a", "lid",
         dict(brow_sad=1.0, tears=1.0, mood="cry")),
        (("sedih","murung","kecewa"), "frown", "lid",
         dict(brow_sad=.9, mood="cry")),
        (("marah","kesal","sebal"), "snarl", "squint",
         dict(brow_mad=1.0, mood="angry")),
        (("takut","cemas","gugup","gemetar"), "quiver", None,
         dict(brow_sad=.8, mood="fear")),
        (("mengantuk","tidur","lelah","bosan"), "smile", "lid", dict()),
        (("usil","licik","jahil","curiga"), "smirk", "squint",
         dict(brow_mad=.35, gaze_xy=(.7,0))),
        (("meniup","menciprat","bersin"), "u", "blink", dict()),
        (("malu",), "smile", "lid", dict(flush=.9, brow_sad=.4, mood="shy")),
        (("gembira","senang","semangat","bangga","puas","sayang","lega"),
         "grin", "smile_eyes", dict(smile_eyes=.8, brow_happy=.7, mood="laugh")),
    ]:
        if any(k in t for k in keys):
            merged = dict(EYE_SEMANTIC.get(e, {})); merged.update(sem)
            return FACES[f], EYES.get(e, {}), merged
    return FACES["smile"], {}, dict(brow_happy=.35)

# Override pose eksplisit per item yang auditnya tidak sesuai deskripsi.
# lambda m,a: m(base, **pose) membuat pose, a(pose, **ubah) variasi alt.
# Return (main, alt, durasi, seq) seq: loop=siklus berulang, once=berakhir
# di pose alt, peak=main-alt-main.
OVERRIDES = {
 # ---- A kucing ----
 ("A",1): lambda m,a: (m("sit",armL="front",armR="front",head=(0,0,0),gaze_xy=(0,0),tail=(18,14,10,6)),
   a(m("sit",armL="front",armR="front",tail=(18,14,10,6)),head=(4,0,6),tail=(-6,-4,-2,0)),72,"loop"),
 ("A",2): lambda m,a: (m("sit",spine=(0,0,14),armL="reach_down",armR="front",head=(6,0,12),tail=(26,22,18,14)),
   a(m("sit",spine=(0,0,14),armL="reach_down",armR="front",head=(6,0,12)),tail=(-26,-22,-18,-14)),72,"loop"),
 ("A",4): lambda m,a: (m("lie_back",armL="front_up",armR="side",footL=(0,.34,.42),footR=(0,.10,.18),head=(18,0,10)),
   a(m("lie_back",armL="side",armR="front_up",head=(18,0,-10)),footL=(0,.10,.18),footR=(0,.34,.42)),60,"loop"),
 ("A",5): lambda m,a: (m("quad",root_loc=(0,-.16,-.06),spine=(26,0,0),chest=(18,0,0),head=(-20,0,0),
     armL="ground",armR="ground",footL=(0,-.34,.02),footR=(0,-.34,.02),tail=(24,20,16,12)),
   a(m("quad",root_loc=(0,-.10,-.02),spine=(18,0,0),armL="ground",armR="ground",head=(-14,0,0)),tail=(18,14,10,6)),72,"peak"),
 ("A",8): lambda m,a: (m("sit",armR="mouth",head=(16,14,8),face=FACES["u"]),
   a(m("sit",armR="cheek",head=(8,-10,-10)),armL="cheek",armR="down"),72,"loop"),
 ("A",12): lambda m,a: (m("quad",root_loc=(0,-.20,.02),spine=(14,0,0),head=(-26,0,0),gaze_xy=(0,-.2),
     armL="front",armR="reach_down",footL=(0,-.40,.08),footR=(0,-.16,.14),tail=(8,6,4,2)),
   a(m("quad",root_loc=(0,-.18,.08),spine=(14,0,0),head=(-26,0,0),armL="reach_down",armR="front"),
     footL=(0,-.16,.14),footR=(0,-.40,.08)),72,"loop"),
 ("A",13): lambda m,a: (m("quad",root_loc=(0,.10,.10),spine=(-10,0,0),head=(-34,0,0),
     armL="front",armR="front",footL=(0,-.48,.16),footR=(0,-.48,.16),tail=(28,24,20,16)),
   a(m("quad",root_loc=(0,-.08,.16),spine=(16,0,0),head=(-40,0,0),armL="reach_down",armR="reach_down"),
     footL=(0,-.10,.28),footR=(0,-.10,.28),tail=(16,12,8,4)),48,"loop"),
 ("A",14): lambda m,a: (m("jump",root_loc=(0,.52,.08),armL="front_up",armR="front_up",head=(-18,0,0),face=FACES["grin"]),
   a(m("crouch",armL="back",armR="back",head=(-10,0,0)),root_loc=(0,-.30,0)),60,"once"),
 ("A",15): lambda m,a: (m("crouch",spine=(20,0,0),head=(24,0,0),gaze_xy=(0,-.8),armL="front",armR="front",
     face=FACES["o"],brow_happy=.8,mood="fear"),
   a(m("sit",root_loc=(0,-.72,.14),armL="side",armR="side",head=(8,0,8)),face=FACES["grin"]),72,"once"),
 ("A",16): lambda m,a: (m("jump",root_loc=(0,.58,0),armL="side",armR="side",footL=(0,-.18,.02),footR=(0,-.18,.02),
     face=FACES["o"],brow_happy=1,mood="fear",ear=(0,-34),tail=(42,38,34,30),head=(-12,0,0)),
   a(m("crouch",armL="side",armR="side",face=FACES["o"],ear=(0,-28),tail=(36,32,28,24)),root_loc=(0,-.34,0)),54,"once"),
 ("A",17): lambda m,a: (m("quad",root_loc=(0,.06,.08),head=(-30,0,0),gaze_xy=(0,-.5),armL="front",armR="reach_down",
     footL=(0,-.44,.14),footR=(0,-.14,.20),tail=(22,18,14,10),prop_anchor="ground"),
   a(m("quad",root_loc=(0,-.04,.16),head=(-34,0,0),armL="reach_down",armR="front",prop_anchor="ground"),
     footL=(0,-.14,.20),footR=(0,-.44,.14),tail=(-18,-14,-10,-6)),54,"loop"),
 ("A",18): lambda m,a: (m("sit",armR="front",fingR="open",head=(14,-16,0),gaze_xy=(.5,-.6),prop_anchor="ground"),
   a(m("sit",armR="reach_down",head=(18,-16,0),gaze_xy=(.5,-.7),prop_anchor="ground")),48,"loop"),
 ("A",19): lambda m,a: (m("quad",head=(-6,0,0),spine=(18,0,0),gaze_xy=(0,-.7),armL="front",armR="reach_down",
     footL=(0,-.38,.10),footR=(0,-.16,.16),prop_anchor="ground"),
   a(m("quad",root_loc=(0,-.02,.12),head=(-10,0,0),armL="reach_down",armR="front",prop_anchor="ground"),
     footL=(0,-.16,.16),footR=(0,-.38,.10)),72,"loop"),
 ("A",20): lambda m,a: (m("jump",root_loc=(0,.46,.06),armR="front_up",fingR="grip",armL="side_up",head=(-20,-14,0),
     gaze_xy=(.5,.6),prop_anchor="front"),
   a(m("crouch",armL="back",armR="back",head=(-16,0,0)),root_loc=(0,-.32,0)),60,"peak"),
 ("A",21): lambda m,a: (m("crouch",root_loc=(0,-.30,-.10),spine=(22,18,0),head=(-6,26,8),armL="front",armR="front",
     gaze_xy=(.6,.1),prop_anchor="around"),
   a(m("crouch",root_loc=(0,-.42,-.16),head=(10,10,0),armL="reach_down",armR="reach_down",prop_anchor="around")),72,"peak"),
 ("A",22): lambda m,a: (m("sit",root_loc=(0,-.52,0),armL="side",armR="side",head=(0,24,10),prop_anchor="around"),
   a(m("sit",root_loc=(0,-.60,0),armL="front",armR="front",head=(6,-18,-8),prop_anchor="around"),
     spine=(6,-16,0)),72,"once"),
 ("A",23): lambda m,a: (m("sit",root_loc=(0,-.58,0),armL="front",armR="front",head=(-8,16,8),prop_anchor="around"),
   a(m("sit",root_loc=(0,-.50,0),armL="side",armR="front",head=(-4,-14,-6),prop_anchor="around")),72,"loop"),
 ("A",24): lambda m,a: (m("lie_side",root_loc=(.30,.10,0),head=(0,0,-16),eyes=EYES["blink"],blink=(1,1),
     tail=(34,30,26,22),prop_anchor="around"),
   a(m("lie_side",root_loc=(.30,.14,0),eyes=EYES["blink"],blink=(1,1),prop_anchor="around"),
     tail=(-20,-16,-12,-8)),72,"loop"),
 ("A",25): lambda m,a: (m("crouch",root_loc=(.34,-.26,-.06),spine=(8,30,0),head=(0,34,10),armR="front",
     gaze_xy=(.7,.1),prop_anchor="side"),
   a(m("crouch",root_loc=(.20,-.30,-.10),head=(4,18,4),armR="reach_down",prop_anchor="side")),72,"peak"),
 ("A",26): lambda m,a: (m(root_loc=(0,.16,0),spine=(-12,0,0),armL="front_up",armR="front",fingL="grip",fingR="grip",
     head=(-18,0,0),footL=(0,-.22,.10),footR=(0,-.36,.04),prop_anchor="front"),
   a(m(root_loc=(0,.30,.02),spine=(-12,0,0),armL="front",armR="front_up",fingL="grip",fingR="grip",
     head=(-18,0,0),prop_anchor="front"),footL=(0,-.36,.04),footR=(0,-.22,.10)),72,"loop"),
 ("A",27): lambda m,a: (m(armL="front_up",armR="front",fingL="grip",fingR="grip",spine=(-8,0,0),head=(-10,0,0),
     prop_anchor="front"),
   a(m(armL="front",armR="front_up",fingL="grip",fingR="grip",spine=(-8,0,0),head=(-6,0,0),
     prop_anchor="front")),54,"loop"),
 ("A",28): lambda m,a: (m("lie_side",root_loc=(-.30,.16,0),armL="front_up",armR="front_up",head=(0,0,-18)),
   a(m("sit",root_loc=(.18,-.66,.04),armL="side",armR="side",head=(4,0,10))),72,"once"),
 ("A",29): lambda m,a: (m("lie_back",armL="inward",armR="inward",footL=(0,.26,.30),footR=(0,.26,.30),
     head=(16,0,18),face=FACES["grin"],smile_eyes=.7),
   a(m("lie_side",root_loc=(.34,.20,0),head=(0,0,-20),face=FACES["smile"]),armL="cheek"),72,"once"),
 ("A",30): lambda m,a: (m("quad",head=(10,0,24),spine=(8,0,14),eyes=EYES["lid"],lid=(.7,.7),
     armL="front",armR="reach_down",prop_anchor="partner"),
   a(m("quad",head=(12,0,-16),spine=(8,0,-10),eyes=EYES["blink"],blink=(1,1),prop_anchor="partner"),
     armL="reach_down",armR="front"),72,"loop"),
 ("A",31): lambda m,a: (m("sit",armL="down",armR="down",head=(10,0,10),eyes=EYES["blink"],blink=(1,1),
     spine=(6,0,0),tail=(10,8,6,4)),
   a(m("sit",armL="down",armR="down",head=(12,0,10),eyes=EYES["blink"],blink=(1,1)),
     root_loc=(0,-.63,.06),chest=(-6,0,0)),72,"loop"),
 ("A",33): lambda m,a: (m("sit",armL="front",armR="front",ear=(30,14),head=(0,16,0),gaze_xy=(.6,.2)),
   a(m("sit",armL="front",armR="front",ear=(-30,-14),head=(0,-16,0),gaze_xy=(-.6,.2))),60,"loop"),
 ("A",35): lambda m,a: (m("quad",root_rot=(56,38,0),spine=(-22,0,0),chest=(-18,0,0),head=(-30,24,0),
     ear=(0,-34),tail=(46,42,38,34),face=FACES["o"],brow_happy=.9,mood="fear"),
   a(m("quad",root_rot=(56,30,0),spine=(-16,0,0),head=(-34,18,0),ear=(0,-28),tail=(38,34,30,26),
     face=FACES["o"])),60,"peak"),
 ("A",36): lambda m,a: (m("quad",head=(-2,0,0),spine=(16,0,0),gaze_xy=(0,-.6),armL="front",armR="reach_down",
     prop_anchor="ground"),
   a(m("quad",root_loc=(0,-.02,-.10),head=(-16,0,0),armL="reach_down",armR="front",prop_anchor="ground")),60,"loop"),
 ("A",37): lambda m,a: (m("sit",armR="front",head=(16,-14,0),gaze_xy=(.5,-.7),prop_anchor="ground"),
   a(m("sit",armR="reach_down",head=(20,-14,0),face=FACES["o"],brow_happy=.8,prop_anchor="ground")),54,"loop"),
 ("A",38): lambda m,a: (m("quad",head=(34,0,0),spine=(20,0,0),face=FACES["u"],gaze_xy=(0,-.8),prop_anchor="ground"),
   a(m("quad",head=(24,8,0),spine=(16,0,0),face=FACES["smile"],prop_anchor="ground")),60,"loop"),
 ("A",39): lambda m,a: (m("quad",head=(36,0,0),spine=(20,0,0),face=FACES["a"],gaze_xy=(0,-.8),prop_anchor="ground"),
   a(m("quad",head=(18,-8,0),spine=(12,0,0),face=FACES["grin"],prop_anchor="ground")),60,"loop"),
 ("A",40): lambda m,a: (m("quad",head=(14,0,0),face=FACES["grin"],armL="front",armR="reach_down",
     footL=(0,-.40,.12),footR=(0,-.15,.18),tail=(30,26,22,18),prop_anchor="mouth"),
   a(m("quad",root_loc=(0,0,.10),head=(12,0,0),armL="reach_down",armR="front",prop_anchor="mouth"),
     footL=(0,-.15,.18),footR=(0,-.40,.12),tail=(24,20,16,12)),60,"loop"),
 ("A",41): lambda m,a: (m("sit",root_loc=(0,-.20,.02),armL="front",armR="front",head=(6,18,10),
     tail=(16,12,8,4),prop_anchor="partner"),
   a(m("sit",root_loc=(0,-.24,.02),armL="down",armR="down",head=(8,-12,-8),eyes=EYES["lid"],lid=(.7,.7),
     prop_anchor="partner"),spine=(4,-14,0)),72,"once"),
 ("A",42): lambda m,a: (m("lie_side",root_loc=(.36,.06,0),spine=(24,0,18),chest=(20,0,14),head=(24,0,-30),
     armL="inward",armR="inward",footL=(0,.10,.16),footR=(0,-.02,.20),tail=(30,26,22,18),
     eyes=EYES["blink"],blink=(1,1)),
   a(m("lie_side",root_loc=(.36,.09,0),spine=(24,0,18),head=(26,0,-30),eyes=EYES["blink"],blink=(1,1)),
     chest=(16,0,12)),72,"loop"),
 ("A",43): lambda m,a: (m("lie_back",armL="side",armR="side",footL=(.14,.24,.26),footR=(-.14,.24,.26),
     eyes=EYES["blink"],blink=(1,1),head=(14,0,8)),
   a(m("lie_back",armL="down",armR="down",eyes=EYES["blink"],blink=(1,1),head=(16,0,-6)),
     root_loc=(0,.13,-.10)),72,"loop"),
 ("A",44): lambda m,a: (m("sit",root_loc=(0,-.34,0),armL="front",armR="front",head=(16,0,0),eyes=EYES["lid"],lid=(.8,.8)),
   a(m("quad",root_loc=(0,-.14,-.04),spine=(24,0,0),armL="ground",armR="ground",head=(-18,0,0),
     face=FACES["grin"]),tail=(24,20,16,12)),72,"once"),
 ("A",45): lambda m,a: (m(root_loc=(0,.12,0),armL="front_up",armR="front_up",fingL="open",fingR="open",
     head=(-20,0,0),gaze_xy=(0,.7),footL=(0,.06,.02),footR=(0,.06,.02)),
   a(m(root_loc=(0,.06,0),armL="side_up",armR="side_up",head=(-14,0,0),gaze_xy=(0,.5))),60,"peak"),
 ("A",47): lambda m,a: (m("sit",armR="front",head=(8,-18,8),gaze_xy=(.6,.1),prop_anchor="partner"),
   a(m("sit",armR="reach_down",head=(10,-18,8),gaze_xy=(.6,0),prop_anchor="partner")),48,"loop"),
 ("A",48): lambda m,a: (m("sit",armL="front_up",armR="front",fingL="grip",fingR="open",head=(-16,10,0),
     gaze_xy=(-.3,.6),prop_anchor="front"),
   a(m("sit",armL="front",armR="front_up",fingL="open",fingR="grip",head=(-16,-10,0),
     gaze_xy=(.3,.6),prop_anchor="front")),54,"loop"),
 ("A",49): lambda m,a: (m("jump",root_loc=(0,.48,.06),armL="front_up",armR="front_up",fingL="grip",fingR="grip",
     head=(-22,0,0),gaze_xy=(0,.7),prop_anchor="front"),
   a(m("crouch",armL="back",armR="back",head=(-18,0,0),gaze_xy=(0,.6)),root_loc=(0,-.32,0)),60,"peak"),
 ("A",50): lambda m,a: (m("quad",root_rot=(56,120,0),head=(-30,38,16),armL="front",armR="reach_down",
     footL=(0,-.36,.12),footR=(0,-.14,.18),tail=(34,30,26,22)),
   a(m("sit",root_loc=(0,-.66,.04),head=(10,0,24),armL="side",armR="side",face=FACES["o"],
     squint=(.5,.5),lid=(.6,.6)),spine=(0,0,14)),72,"once"),
 # ---- B bayi ----
 ("B",2): lambda m,a: (m("quad",root_loc=(0,.06,.08),head=(-34,0,0),face=FACES["laugh"],smile_eyes=.9,mood="laugh",
     armL="front",armR="reach_down",footL=(0,-.44,.12),footR=(0,-.16,.18)),
   a(m("quad",root_loc=(0,-.04,.16),head=(-38,0,0),face=FACES["laugh"],smile_eyes=.9,mood="laugh",
     armL="reach_down",armR="front"),footL=(0,-.16,.18),footR=(0,-.44,.12)),48,"loop"),
 ("B",4): lambda m,a: (m("sit",hips=(0,0,14),spine=(0,0,12),armL="side_up",armR="side",head=(0,0,12),
     face=FACES["grin"],smile_eyes=.7),
   a(m("sit",hips=(0,0,-14),spine=(0,0,-12),armL="side",armR="side_up",head=(0,0,-12),
     face=FACES["grin"],smile_eyes=.7)),54,"loop"),
 ("B",5): lambda m,a: (m(root_loc=(0,-.10,.06),spine=(10,0,0),armL="front",armR="front",fingL="grip",fingR="grip",
     footL=(0,.08,.04),footR=(0,-.06,0),prop_anchor="front"),
   a(m(root_loc=(0,-.06,.06),spine=(8,0,6),armL="front",armR="front",fingL="grip",fingR="grip",
     prop_anchor="front"),footL=(0,-.06,0),footR=(0,.08,.04)),72,"loop"),
 ("B",6): lambda m,a: (m(armL="side",armR="side",spine=(6,0,8),head=(8,14,6),footL=(0,.30,.14),footR=(0,-.18,0),
     gaze_xy=(.4,-.2),face=FACES["o"],brow_happy=.6),
   a(m(armL="side_up",armR="side",spine=(6,0,-8),head=(6,-10,-6),footL=(0,-.14,0),footR=(0,.26,.12),
     root_loc=(0,0,.10),face=FACES["grin"])),72,"once"),
 ("B",7): lambda m,a: (m(spine=(0,0,20),armL="side_up",armR="side",head=(0,0,22),face=FACES["o"],brow_happy=.9,mood="fear"),
   a(m("sit",root_loc=(0,-.70,.06),armL="side",armR="side",head=(10,0,10),face=FACES["o"])),60,"once"),
 ("B",8): lambda m,a: (m("sit",armL="clap",armR="clap",face=FACES["grin"],smile_eyes=.8,head=(4,0,6)),
   a(m("sit",armL="side",armR="side",face=FACES["grin"],smile_eyes=.8,head=(4,0,-6))),48,"loop"),
 ("B",11): lambda m,a: (m("sit",armR="point_front",fingR="point",armL="table",head=(8,-22,0),gaze_xy=(.6,-.3),
     prop_anchor="front"),
   a(m("sit",armR="point_front",fingR="point",armL="table",head=(4,20,8),gaze_xy=(-.5,.1),
     prop_anchor="front")),60,"peak"),
 ("B",12): lambda m,a: (m(spine=(26,0,0),chest=(16,0,0),armR="front",fingR="open",armL="back",head=(-8,-14,0),
     root_loc=(0,-.04,.10),gaze_xy=(.5,-.2),prop_anchor="front"),
   a(m(spine=(20,0,0),armR="front_up",fingR="grip",armL="side",head=(-12,-10,0),root_loc=(0,0,.06),
     prop_anchor="front")),60,"peak"),
 ("B",16): lambda m,a: (m("sit",armR="mouth",head=(14,0,10),face=FACES["a"],lid=(.85,.85),eyes=EYES["lid"]),
   a(m("sit",armR="down",head=(18,0,-8),eyes=EYES["blink"],blink=(1,1),face=FACES["smile"])),60,"peak"),
 ("B",18): lambda m,a: (m("lie_back",armL="cross",armR="cross",footL=(0,.36,.40),footR=(0,.16,.22),
     face=FACES["laugh"],smile_eyes=1,mood="laugh",head=(12,0,14),prop_anchor="partner"),
   a(m("lie_back",armL="inward",armR="inward",footL=(0,.16,.22),footR=(0,.36,.40),
     face=FACES["laugh"],smile_eyes=1,mood="laugh",head=(12,0,-14),prop_anchor="partner")),54,"loop"),
 ("B",19): lambda m,a: (m("prone",armL="front",armR="front",head=(-44,0,0)),
   a(m("lie_back",armL="side",armR="side",head=(16,0,10),face=FACES["grin"])),72,"once"),
 ("B",20): lambda m,a: (m("prone",root_loc=(0,.10,.08),spine=(-14,0,0),chest=(-12,0,0),head=(-52,0,0),
     armL="ground",armR="ground",footL=(0,-.34,.04),footR=(0,-.34,.04)),
   a(m("prone",root_loc=(0,.06,.08),head=(-46,0,10),armL="ground",armR="ground"),spine=(-8,0,0)),72,"peak"),
 ("B",21): lambda m,a: (m(armL="front",armR="front",fingL="grip",fingR="grip",hips=(0,0,14),spine=(6,0,10),
     head=(0,0,10),prop_anchor="front"),
   a(m(armL="front",armR="front",fingL="grip",fingR="grip",hips=(0,0,-14),spine=(6,0,-10),
     head=(0,0,-10),prop_anchor="front")),54,"loop"),
 ("B",22): lambda m,a: (m(armL="wave",armR="side_up",fingL="open",fingR="open",head=(0,0,-10),face=FACES["grin"]),
   a(m(armL="side_up",armR="wave",fingL="open",fingR="open",head=(0,0,10),face=FACES["grin"])),54,"loop"),
 ("B",25): lambda m,a: (m(armL="hold",armR="hold",fingL="grip",fingR="grip",head=(-10,0,0),prop_anchor="front"),
   a(m(armL="front",armR="front",fingL="open",fingR="open",spine=(14,0,0),head=(6,0,0),
     face=FACES["grin"],prop_anchor="ground")),60,"once"),
 ("B",26): lambda m,a: (m("kneel",armR="front",fingR="grip",armL="table",head=(22,-12,0),gaze_xy=(.4,-.7),
     prop_anchor="ground"),
   a(m("kneel",armR="reach_down",fingR="open",armL="table",head=(26,-8,0),gaze_xy=(.3,-.8),
     face=FACES["grin"],prop_anchor="ground")),72,"peak"),
 ("B",27): lambda m,a: (m("kneel",armR="sweep",fingR="open",armL="table",head=(16,-18,0),prop_anchor="ground"),
   a(m("kneel",armR="side",armL="side_up",head=(-8,0,10),face=FACES["laugh"],smile_eyes=.9,mood="laugh",
     prop_anchor="ground")),60,"once"),
 ("B",28): lambda m,a: (m("sit",armL="book",armR="book",head=(20,0,0),gaze_xy=(0,-.7),prop_anchor="front"),
   a(m("sit",armL="side",armR="book",head=(16,-16,0),gaze_xy=(.5,-.6),prop_anchor="front")),72,"peak"),
 ("B",29): lambda m,a: (m("sit",armR="point_front",fingR="point",armL="book",head=(18,-18,0),gaze_xy=(.5,-.7),
     prop_anchor="front"),
   a(m("sit",armR="point_front",fingR="point",armL="book",head=(4,22,8),gaze_xy=(-.6,.1),
     face=FACES["e"],prop_anchor="front")),60,"peak"),
 ("B",31): lambda m,a: (m("sit",footR=(.16,.42,.42),armL="front",armR="front",fingL="grip",fingR="grip",
     head=(22,-14,0),gaze_xy=(.4,-.7),prop_anchor="feet"),
   a(m("sit",footR=(.16,.30,.30),armL="side_up",armR="side",fingR="grip",head=(6,-10,8),
     face=FACES["grin"],prop_anchor="handR")),60,"once"),
 ("B",32): lambda m,a: (m("sit",root_loc=(0,-.52,0),armL="table",armR="front",head=(16,-12,0),gaze_xy=(.4,-.7),
     face=FACES["grin"],smile_eyes=.6,prop_anchor="around"),
   a(m("sit",root_loc=(0,-.52,0),armL="front",armR="table",head=(12,12,0),face=FACES["laugh"],
     smile_eyes=.85,mood="laugh",prop_anchor="around")),54,"loop"),
 ("B",33): lambda m,a: (m("sit",root_loc=(0,-.52,0),armL="hold",armR="hold",fingL="grip",fingR="grip",
     head=(14,0,0),face=FACES["u"],prop_anchor="around"),
   a(m("sit",root_loc=(0,-.52,0),armL="scratch",armR="scratch",head=(8,0,12),face=FACES["grin"],
     prop_anchor="head_top")),60,"once"),
 ("B",34): lambda m,a: (m("sit",armR="mouth",fingR="grip",head=(-8,0,0),face=FACES["a"],prop_anchor="mouth"),
   a(m("sit",armR="chin",fingR="grip",head=(-4,14,8),face=FACES["e"],prop_anchor="mouth")),54,"loop"),
 ("B",35): lambda m,a: (m("sit",armR="scratch",fingR="grip",head=(10,0,12),prop_anchor="head_top"),
   a(m("sit",armR="cheek",fingR="grip",head=(6,0,-10),face=FACES["grin"],prop_anchor="head_top")),60,"loop"),
 ("B",36): lambda m,a: (m("sit",footR=(.14,.30,.34),spine=(24,0,0),armL="front",armR="front",head=(26,-12,0),
     gaze_xy=(.4,-.8),prop_anchor="feet"),
   a(m("sit",footR=(.14,.18,.16),armL="table",armR="table",head=(14,-8,0),face=FACES["grin"],
     prop_anchor="feet")),60,"once"),
 ("B",37): lambda m,a: (m("sit",root_loc=(0,-.30,0),armL="table",armR="table",footL=(0,.22,.30),footR=(0,-.08,.10),
     prop_anchor="front"),
   a(m("sit",root_loc=(0,-.30,0),armL="table",armR="front",footL=(0,-.08,.10),footR=(0,.22,.30),
     face=FACES["grin"],prop_anchor="front")),54,"loop"),
 ("B",38): lambda m,a: (m("sit",head=(28,0,10),lid=(.95,.95),eyes=EYES["lid"],armL="table",armR="table"),
   a(m("sit",head=(-10,0,-6),lid=(.55,.55),eyes=EYES["lid"],armL="table",armR="table",
     face=FACES["o"])),60,"loop"),
 ("B",39): lambda m,a: (m("lie_back",armL="side_up",armR="side_up",head=(18,0,0),face=FACES["o"],
     brow_happy=1,mood="fear",footL=(0,.28,.34),footR=(0,.28,.34)),
   a(m("sit",root_loc=(0,-.58,0),armL="side",armR="side",head=(2,16,8),face=FACES["o"])),60,"once"),
 ("B",40): lambda m,a: (m(armL="front_up",armR="front_up",fingL="open",fingR="open",head=(-14,0,0),
     face=FACES["a"],brow_sad=1,tears=1,mood="cry",lid=(.6,.6),prop_anchor="partner"),
   a(m(armL="front_up",armR="front_up",head=(-10,0,8),face=FACES["quiver"],brow_sad=1,tears=.8,
     mood="cry",prop_anchor="partner"),root_loc=(0,.05,0)),60,"loop"),
 ("B",41): lambda m,a: (m(root_loc=(0,.14,.02),armR="front_up",fingR="open",armL="side",head=(-22,-12,0),
     gaze_xy=(.4,.8),footL=(0,.08,.02),footR=(0,.08,.02),prop_anchor="front"),
   a(m(root_loc=(0,.08,0),armR="front_up",fingR="grip",armL="side_up",head=(-18,-8,0),
     face=FACES["grin"],prop_anchor="front")),60,"peak"),
 ("B",42): lambda m,a: (m(armL="side",armR="side",root_rot=(0,170,0),head=(0,0,14),face=FACES["grin"]),
   a(m("sit",root_loc=(0,-.70,.06),armL="side",armR="side",head=(10,0,22),face=FACES["o"],
     squint=(.5,.5),lid=(.6,.6)),spine=(0,0,14)),72,"once"),
 ("B",43): lambda m,a: (m(root_loc=(0,.16,0),armL="front_up",armR="front_up",fingL="grip",fingR="grip",
     footL=(0,.14,.16),footR=(0,.14,.16),face=FACES["laugh"],smile_eyes=.85,mood="laugh",
     prop_anchor="partner"),
   a(m(root_loc=(0,-.08,0),armL="front_up",armR="front_up",fingL="grip",fingR="grip",
     footL=(0,-.06,0),footR=(0,-.06,0),face=FACES["grin"],prop_anchor="partner")),54,"loop"),
 ("B",44): lambda m,a: (m(armL="cheek",armR="cheek",head=(20,18,12),eyes=EYES["blink"],blink=(1,1),
     flush=.9,mood="shy",prop_anchor="partner"),
   a(m(armL="inward",armR="inward",head=(22,-14,-10),lid=(.8,.8),eyes=EYES["lid"],flush=.9,
     mood="shy",prop_anchor="partner")),72,"peak"),
 ("B",45): lambda m,a: (m(armL="front",armR="front",fingL="grip",fingR="grip",head=(8,0,10),prop_anchor="partner"),
   a(m(armL="side",armR="front",fingR="open",head=(4,0,-8),face=FACES["grin"],prop_anchor="partner")),60,"peak"),
 ("B",46): lambda m,a: (m(armL="front",armR="front",fingL="open",fingR="open",head=(6,0,0),gaze_xy=(0,-.3),
     prop_anchor="front"),
   a(m(armL="inward",armR="inward",fingL="grip",fingR="grip",head=(10,0,12),face=FACES["grin"],
     smile_eyes=.8,prop_anchor="front")),60,"once"),
 ("B",47): lambda m,a: (m("sit",armR="belly",head=(14,0,8),face=FACES["grin"],smile_eyes=.6),
   a(m("sit",armR="front",head=(10,0,-6),face=FACES["smile"],smile_eyes=.5)),54,"loop"),
 ("B",48): lambda m,a: (m("sit",head=(4,34,8),face=FACES["frown"],brow_sad=.5,brow_mad=.4,armL="cross",armR="cross"),
   a(m("sit",head=(4,-34,-8),face=FACES["frown"],brow_sad=.5,brow_mad=.4,armL="cross",armR="cross")),48,"loop"),
 ("B",49): lambda m,a: (m("sit",head=(26,0,0),face=FACES["grin"],smile_eyes=.55,armL="table",armR="table"),
   a(m("sit",head=(-10,0,0),face=FACES["grin"],smile_eyes=.55,armL="table",armR="table")),48,"loop"),
 ("B",50): lambda m,a: (m("quad",root_loc=(0,.10,.08),head=(-36,0,0),armL="front",armR="reach_down",
     footL=(0,-.42,.12),footR=(0,-.16,.18),prop_anchor="around"),
   a(m("sit",root_loc=(0,-.38,.10),armL="side",armR="side",head=(4,0,10),face=FACES["grin"],
     prop_anchor="around")),72,"once"),
 # ---- C kartun anak ----
 ("C",1): lambda m,a: (m(armR="present",fingR="open",armL="hip",head=(0,-22,0),gaze_xy=(.6,.1),face=FACES["grin"]),
   a(m(armR="front",fingR="open",armL="side",head=(4,12,6),face=FACES["smile"])),60,"peak"),
 ("C",8): lambda m,a: (m(armR="stir",fingR="grip",armL="hold",head=(20,-10,0),gaze_xy=(.3,-.7),prop_anchor="front"),
   a(m(armR="mouth",fingR="grip",armL="hold",head=(8,10,8),face=FACES["grin"],smile_eyes=.6,
     prop_anchor="front")),72,"loop"),
 ("C",9): lambda m,a: (m("sit",root_loc=(0,-.30,0),armL="steer",armR="steer",fingL="grip",fingR="grip",
     spine=(0,12,0),head=(0,-16,0),prop_anchor="front"),
   a(m("sit",root_loc=(0,-.30,0),armL="steer",armR="side",fingL="grip",fingR="open",
     spine=(0,-12,0),head=(0,18,0),prop_anchor="front")),60,"loop"),
 ("C",10): lambda m,a: (m("sit",root_loc=(0,-.52,0),armL="steer",armR="steer",fingL="grip",fingR="grip",
     head=(-8,0,0),gaze_xy=(0,.3),prop_anchor="around"),
   a(m("sit",root_loc=(0,-.48,0),armL="steer",armR="side_up",fingL="grip",head=(-12,16,8),
     face=FACES["grin"],prop_anchor="around")),60,"loop"),
 ("C",11): lambda m,a: (m("kneel",armL="front_up",armR="front_up",fingL="grip",fingR="grip",head=(-16,0,0),
     prop_anchor="front"),
   a(m("kneel",armL="front",armR="front",fingL="open",fingR="open",head=(14,0,0),prop_anchor="front")),72,"loop"),
 ("C",12): lambda m,a: (m("sit",armR="front",fingR="grip",armL="hold",head=(16,-16,0),gaze_xy=(.5,-.6),
     prop_anchor="front"),
   a(m("sit",armR="side",fingR="grip",armL="table",head=(8,14,8),face=FACES["smile"],prop_anchor="front")),60,"peak"),
 ("C",13): lambda m,a: (m("sit",armL="reach_down",armR="reach_down",head=(20,0,0),gaze_xy=(0,-.8),prop_anchor="ground"),
   a(m("sit",armR="front_up",fingR="grip",armL="table",head=(-6,-12,0),face=FACES["grin"],prop_anchor="ground")),72,"once"),
 ("C",14): lambda m,a: (m("quad",root_loc=(0,-.06,.08),head=(-34,0,0),armR="front",fingR="grip",armL="reach_down",
     prop_anchor="around"),
   a(m("sit",root_loc=(0,-.58,0),armR="front",fingR="grip",armL="side",head=(6,18,10),prop_anchor="around")),72,"once"),
 ("C",15): lambda m,a: (m(armL="front",armR="back",footL=(0,.28,.12),footR=(0,-.22,0),head=(16,-14,0),
     gaze_xy=(.4,-.6),prop_anchor="ground"),
   a(m("kneel",armL="dig",armR="dig",head=(24,0,0),gaze_xy=(0,-.8),prop_anchor="ground")),72,"once"),
 ("C",16): lambda m,a: (m(armL="book",armR="book",fingL="grip",fingR="grip",head=(18,0,0),gaze_xy=(0,-.7),
     prop_anchor="front"),
   a(m(armL="book",armR="point_front",fingL="grip",fingR="point",head=(14,-18,0),gaze_xy=(.5,-.6),
     prop_anchor="front")),72,"peak"),
 ("C",17): lambda m,a: (m(root_loc=(0,.18,0),root_rot=(0,120,0),armL="side_up",armR="side",head=(0,0,14),
     face=FACES["laugh"],smile_eyes=.85,mood="laugh"),
   a(m(root_loc=(0,.05,0),root_rot=(0,240,0),armL="side",armR="side_up",head=(0,0,-14),
     face=FACES["grin"],smile_eyes=.7)),54,"loop"),
 ("C",18): lambda m,a: (m(armR="mouth",fingR="grip",armL="side_up",hips=(0,0,10),head=(-8,0,10),
     face=FACES["a"],prop_anchor="mouth"),
   a(m(armR="mouth",fingR="grip",armL="side",hips=(0,0,-10),head=(-6,0,-10),face=FACES["grin"],
     prop_anchor="mouth")),54,"loop"),
 ("C",20): lambda m,a: (m("jump",root_loc=(0,.34,0),armL="side",armR="side",fingL="grip",fingR="grip",
     footL=(0,.18,.24),footR=(0,.18,.24),prop_anchor="feet"),
   a(m("crouch",armL="back",armR="back",fingL="grip",fingR="grip",head=(10,0,0),prop_anchor="feet"),
     root_loc=(0,-.30,0)),48,"loop"),
 ("C",21): lambda m,a: (m("crouch",root_loc=(0,-.36,-.08),armL="mouth",armR="mouth",head=(14,20,10),
     face=FACES["grin"],squint=(.7,.7),lid=(.5,.5),prop_anchor="side"),
   a(m("crouch",root_loc=(0,-.40,-.10),armL="cheek",armR="cheek",head=(16,-14,-8),
     face=FACES["smile"],squint=(.6,.6),prop_anchor="side")),72,"loop"),
 ("C",22): lambda m,a: (m("jump",root_loc=(0,.40,.08),armR="point_front",fingR="point",armL="side_up",
     head=(0,-16,0),face=FACES["laugh"],smile_eyes=.85,mood="laugh",prop_anchor="partner"),
   a(m("crouch",armR="point_front",fingR="point",armL="side",head=(6,-12,0),face=FACES["grin"],
     prop_anchor="partner"),root_loc=(0,-.28,.04)),60,"peak"),
 ("C",23): lambda m,a: (m(root_loc=(-.30,.06,.06),root_rot=(0,50,0),armL="drum",armR="back",spine=(14,0,0),
     footL=(0,.36,.24),footR=(0,-.30,.02),prop_anchor="front"),
   a(m(root_loc=(.30,.06,-.04),root_rot=(0,-130,0),armL="back",armR="drum",spine=(14,0,0),
     footL=(0,-.30,.02),footR=(0,.36,.24),prop_anchor="front")),54,"loop"),
 ("C",24): lambda m,a: (m(root_loc=(0,.42,.18),spine=(16,0,0),armL="front",armR="back",
     footL=(0,.34,.30),footR=(0,-.34,.06),face=FACES["grin"],prop_anchor="ground"),
   a(m("crouch",root_loc=(0,-.36,.26),armL="side",armR="side",head=(14,0,0),face=FACES["o"],
     prop_anchor="ground")),60,"once"),
 ("C",26): lambda m,a: (m(armL="front",armR="front",fingL="grip",fingR="grip",spine=(10,0,0),
     footL=(0,-.05,.04),footR=(0,-.38,-.06),root_loc=(0,.02,.06),prop_anchor="feet"),
   a(m(armL="front",armR="front",fingL="grip",fingR="grip",spine=(12,0,6),
     footL=(0,-.05,.04),footR=(0,.22,.18),root_loc=(0,.06,.12),prop_anchor="feet")),54,"loop"),
 ("C",28): lambda m,a: (m("prone",root_loc=(0,-.06,.08),armL="front_up",armR="back",head=(-40,0,0),
     face=FACES["u"],eyes=EYES["blink"],blink=(1,1)),
   a(m("prone",root_loc=(0,-.10,.14),armL="back",armR="front_up",head=(-44,0,10),
     face=FACES["u"],eyes=EYES["blink"],blink=(1,1)),footL=(0,-.36,.16),footR=(0,-.20,.10)),60,"loop"),
 ("C",30): lambda m,a: (m("kneel",armR="dig",fingR="grip",armL="table",head=(24,-10,0),gaze_xy=(.3,-.8),
     prop_anchor="ground"),
   a(m("kneel",armL="reach_down",armR="reach_down",fingL="open",fingR="open",head=(26,0,0),
     gaze_xy=(0,-.8),face=FACES["smile"],prop_anchor="ground")),72,"once"),
 ("C",31): lambda m,a: (m(armR="front",fingR="grip",armL="hold",head=(18,-16,0),gaze_xy=(.5,-.7),
     prop_anchor="front"),
   a(m(armR="reach_down",fingR="grip",armL="side",head=(22,-10,0),gaze_xy=(.4,-.8),prop_anchor="front")),60,"peak"),
 ("C",32): lambda m,a: (m("kneel",armL="front_up",armR="front_up",fingL="grip",fingR="grip",head=(-18,0,0),
     face=FACES["e"],squint=(.5,.5),prop_anchor="front"),
   a(m(root_loc=(0,.12,0),armL="front_up",armR="front_up",fingL="open",fingR="open",head=(-20,0,0),
     face=FACES["grin"],prop_anchor="front"),footL=(0,.08,.02),footR=(0,.08,.02)),72,"once"),
 ("C",33): lambda m,a: (m("kneel",armR="push",fingR="open",armL="table",head=(20,-16,0),gaze_xy=(.5,-.6),
     prop_anchor="ground"),
   a(m("kneel",root_loc=(.22,-.58,.10),armR="front",armL="side_up",head=(8,-24,0),
     face=FACES["grin"],prop_anchor="ground")),60,"loop"),
 ("C",34): lambda m,a: (m("sit",root_loc=(0,-.30,0),armR="front_up",fingR="grip",armL="steer",fingL="grip",
     head=(-10,-14,0),face=FACES["a"],prop_anchor="front"),
   a(m("sit",root_loc=(0,-.26,0),armR="pull",fingR="grip",armL="steer",fingL="grip",
     head=(4,-10,8),face=FACES["grin"],prop_anchor="front")),60,"loop"),
 ("C",35): lambda m,a: (m("sit",root_loc=(0,-.52,0),armL="steer",armR="steer",fingL="grip",fingR="grip",
     head=(-14,0,0),face=FACES["o"],brow_happy=.8,prop_anchor="around"),
   a(m("sit",root_loc=(0,-.38,.04),armL="side_up",armR="side_up",head=(-18,0,10),
     face=FACES["laugh"],smile_eyes=.85,mood="laugh",prop_anchor="around"),spine=(0,0,8)),72,"once"),
 ("C",36): lambda m,a: (m(root_loc=(0,.52,.10),root_rot=(42,0,0),armR="front_up",armL="back",
     footL=(0,-.34,.24),footR=(0,-.46,.34),head=(-28,0,0),face=FACES["grin"]),
   a(m(root_loc=(0,.60,.16),root_rot=(36,0,8),armR="front_up",armL="side",head=(-24,0,8),
     face=FACES["grin"]),footL=(0,-.40,.28),footR=(0,-.50,.38)),72,"peak"),
 ("C",39): lambda m,a: (m(armL="chest",armR="chest",head=(26,0,8),face=FACES["frown"],brow_sad=.9,mood="cry",
     gaze_xy=(0,-.7),prop_anchor="partner"),
   a(m(armL="down",armR="down",head=(2,0,4),face=FACES["smile"],brow_sad=.35,gaze_xy=(0,.1),
     prop_anchor="partner")),72,"once"),
 ("C",43): lambda m,a: (m(armR="front_up",fingR="grip",armL="hold",head=(-6,-18,0),gaze_xy=(.5,.3),
     prop_anchor="front"),
   a(m(armR="sweep",fingR="grip",armL="hold",head=(6,-22,0),face=FACES["grin"],prop_anchor="front")),60,"loop"),
 ("C",44): lambda m,a: (m("kneel",armL="dig",armR="dig",head=(24,0,0),gaze_xy=(0,-.8),prop_anchor="ground"),
   a(m("kneel",armL="hold",armR="hold",fingL="grip",fingR="grip",head=(10,0,10),
     face=FACES["grin"],prop_anchor="ground")),60,"loop"),
 ("C",45): lambda m,a: (m(armR="scratch",fingR="grip",armL="drum",footL=(0,.34,.26),footR=(0,-.28,.02),
     root_loc=(0,.10,.06),spine=(10,0,-8),head=(-6,0,-10),prop_anchor="head_top"),
   a(m(armR="scratch",fingR="grip",armL="back",footL=(0,-.28,.02),footR=(0,.34,.26),
     root_loc=(0,.02,.12),spine=(10,0,6),head=(-4,0,8),prop_anchor="head_top")),54,"loop"),
 ("C",46): lambda m,a: (m("lean",head=(14,0,0),face=FACES["u"],eyes=EYES["blink"],blink=(1,1),
     armL="table",armR="table",prop_anchor="front"),
   a(m(armL="side_up",armR="side_up",head=(-12,0,10),face=FACES["laugh"],smile_eyes=.9,mood="laugh",
     prop_anchor="front")),72,"once"),
 ("C",47): lambda m,a: (m("kneel",armL="reach_down",armR="reach_down",fingL="grip",fingR="grip",
     head=(22,0,0),gaze_xy=(0,-.8),prop_anchor="ground"),
   a(m("kneel",armL="side_up",armR="side_up",head=(-14,0,10),face=FACES["o"],brow_happy=1,
     prop_anchor="ground")),72,"once"),
 ("C",49): lambda m,a: (m("sit",root_loc=(0,-.34,0),armL="side_up",armR="side_up",head=(-14,0,0),
     eyes=EYES["lid"],lid=(.7,.7),prop_anchor="around"),
   a(m("jump",root_loc=(0,.10,.16),armL="side_up",armR="side_up",head=(-8,0,10),
     face=FACES["laugh"],smile_eyes=.85,mood="laugh",prop_anchor="around")),72,"once"),
 ("C",50): lambda m,a: (m(armL="drum",armR="table",fingL="grip",fingR="grip",footL=(0,.42,.30),footR=(0,-.24,0),
     head=(-4,0,8),prop_anchor="front"),
   a(m(armL="table",armR="drum",fingL="grip",fingR="grip",footL=(0,-.24,0),footR=(0,.42,.30),
     head=(-4,0,-8),prop_anchor="front")),48,"loop"),
}

# ---------- classifier gerakan ----------
def classify(item, cat):
    """Kembalikan (pose_main, pose_alt, durasi_frame, siklus)."""
    t = (item["name"] + " " + item["desc"]).lower()
    face, eyes, sem = face_of(t)
    def m(base="stand", **kw):
        d = merge(BODY[base], face=face, eyes=eyes); d.update(sem); d.update(kw)
        # eyes= eksplisit di kw harus ikut kanal semantiknya
        if "eyes" in kw:
            for k2, v2 in EYE_SEMANTIC.items():
                if EYES.get(k2) == kw["eyes"]:
                    for kk, vv in v2.items():
                        if kk not in kw: d[kk] = vv
        return d
    def alt(d, **kw):
        a = dict(d); a.update(kw); return a
    if (cat, item["no"]) in OVERRIDES:
        return OVERRIDES[(cat, item["no"])](m, alt)
    R = [
      (("telentang","mengayuh kaki"), lambda: (m("lie_back", armL="front_up", armR="front_up"),
          m("lie_back", armL="side", armR="side", footL=(0,0.3,0.42), footR=(0,0.12,0.2)), 72)),
      (("berbaring miring","tidur melingkar","mendengar dongeng"), lambda: (m("lie_side", eyes=EYES["lid"], armL="cheek"),
          m("lie_side", eyes=EYES["blink"], root_loc=(0.55,0.42,0)), 72)),
      (("telentang kaki terbuka","tidur telentang"), lambda: (m("lie_back", eyes=EYES["blink"], armL="side", armR="side"),
          m("lie_back", eyes=EYES["blink"], root_loc=(0,0.14,-0.1)), 72)),
      (("tengkurap","merangkak"), lambda: (m("quad", armL="front", armR="reach_down", footL=(0,-0.42,0.1), footR=(0,-0.18,0.16)),
          m("quad", armL="reach_down", armR="front", footL=(0,-0.18,0.16), footR=(0,-0.42,0.1),
            root_loc=(0,0.02,0.14)), 72)),
      (("berenang","menyelam"), lambda: (m("prone", armL="front_up", armR="back"),
          m("prone", armL="back", armR="front_up"), 72)),
      (("berlari kecil kucing","berjalan santai empat kaki","mengendap"), lambda: (m("quad", armL="front", armR="reach_down",
            footL=(0,-0.42,0.14), footR=(0,-0.16,0.20), tail=(20,16,12,8)),
          m("quad", armL="reach_down", armR="front", footL=(0,-0.16,0.20), footR=(0,-0.42,0.14),
            root_loc=(0,0.06,0.16), tail=(-20,-16,-12,-8)), 60)),
      (("berlari","kejar","balapan","marching","berbaris","hujan"), lambda: (m(armL="drum", armR="back", spine=(14,0,0),
            footL=(0,0.34,0.22), footR=(0,-0.30,0.02), tail=(18,14,10,6)),
          m(armL="back", armR="drum", spine=(14,0,0), footL=(0,-0.30,0.02), footR=(0,0.34,0.22),
            root_loc=(0,0.07,0.05), tail=(-18,-14,-10,-6)), 60)),
      (("berjalan","mengendap","jinjit","langkah pertama","mengikuti petunjuk","petunjuk"), lambda: (m(armL="front", armR="back",
            footL=(0,0.26,0.10), footR=(0,-0.22,0), spine=(8,0,0), tail=(10,8,6,4)),
          m(armL="back", armR="front", footL=(0,-0.22,0), footR=(0,0.26,0.10), spine=(8,0,0),
            tail=(-10,-8,-6,-4)), 72)),
      (("melompat","lompat","melonjak","meluncur","terbang"), lambda: (m("jump", face=FACES["grin"]),
          m("crouch", armL="back", armR="back"), 60)),
      (("berputar","mengejar ekor","berputar lalu"), lambda: (m(armL="side", armR="side", root_rot=(0,180,0), tail=(24,20,16,12)),
          m(armL="side_up", armR="side_up", root_rot=(0,360,0), head=(0,0,14)), 72)),
      (("berguling","bergulingkan"), lambda: (m("lie_side", armL="front_up", armR="front_up", root_rot=(0,0,110)),
          m("sit", armL="side", armR="side", head=(0,0,12)), 72)),
      (("meregang","menggeliat","bangun pagi","bangun lalu"), lambda: (m("lean", armL="front", armR="front", head=(18,0,0), eyes=EYES["lid"]),
          m("lean", armL="reach_down", armR="reach_down"), 72)),
      (("punggung melengkung",), lambda: (m("quad", spine=(-24,0,0), chest=(-20,0,0), tail=(30,26,20,14), ear=(0,-30)),
          m("quad", spine=(-16,0,0), tail=(20,16,12,8)), 60)),
      (("menguap",), lambda: (m(head=(-16,0,0), armR="cheek", face=FACES["a"], eyes=EYES["lid"]),
          m(head=(10,0,0), eyes=EYES["blink"]), 60)),
      (("menjilat","mengusap wajah","menggosok gigi","menyisir","mengucek mata"), lambda: (m("sit", armR="cheek", head=(8,18,8)),
          m("sit", armL="cheek", head=(8,-18,-8)), 72)),
      (("menggaruk belakang telinga","menggaruk"), lambda: (m("sit", footR=(0.18,0.28,0.55), head=(6,0,-18), ear=(0,-24)),
          m("sit", footR=(0.18,0.2,0.45), head=(10,0,-12)), 60)),
      (("menggoyang kepala","menggeleng"), lambda: (m(head=(0,34,10), ear=(0,20)),
          m(head=(0,-34,-10), ear=(0,-20)), 48)),
      (("mengangguk","mengantuk kepala"), lambda: (m(head=(24,0,0), eyes=EYES["lid"]),
          m(head=(-8,0,0)), 60)),
      (("kedip lambat",), lambda: (m("sit", eyes=EYES["lid"], tail=(8,6,4,2)),
          m("sit", eyes=EYES["blink"]), 72)),
      (("telinga berputar",), lambda: (m("sit", ear=(28,0), head=(0,20,0), gaze=(0.12,0,0)),
          m("sit", ear=(-28,0), head=(0,-20,0), gaze=(-0.12,0,0)), 60)),
      (("ekor mengembang",), lambda: (m(spine=(0,0,14), tail=(42,38,34,30), ear=(0,-34), face=FACES["o"]),
          m(spine=(0,0,-10), tail=(34,30,26,22)), 60)),
      (("ekor bergoyang","ekor mengikuti"), lambda: (m("sit", tail=(26,22,18,14)),
          m("sit", tail=(-26,-22,-18,-14)), 60)),
      (("mengendus","mencium bau","minum dari mangkuk","makan dari mangkuk"), lambda: (m("lean", head=(26,0,0), armL="reach_down", armR="reach_down"),
          m("lean", head=(14,12,0)), 60)),
      (("menepuk bola","menepuk permukaan","menciprat","menepuk perut","menepuk meja","menepuk partner","menepuk tangan","tepuk tangan"), lambda: (m(armR="front", fingR="open", spine=(10,0,0)),
          m(armR="reach_down", armL="front"), 48)),
      (("menggulingkan bola","mendorong mobil","mendorong"), lambda: (m("lean", armL="push", armR="push", footL=(0,-0.2,0), footR=(0,0.18,0.06)),
          m("lean", armL="push", armR="push", root_loc=(0,0,0.10)), 60)),
      (("menangkap","meraih","mengambil bintang","berdiri meraih","jinjit meraih","memanjat"), lambda: (m(armR="front_up", fingR="grip", head=(-18,0,0), root_loc=(0,0.10,0)),
          m(armL="front_up", fingL="grip", head=(-14,0,0)), 60)),
      (("mengintai","mengintip","bersembunyi","petak umpet bersembunyi","di balik"), lambda: (m("crouch", spine=(0,26,0), head=(0,30,10), armR="front"),
          m("crouch", spine=(0,-10,0), head=(0,-16,-6)), 72)),
      (("masuk kotak","duduk di kardus","roket kardus","pesawat kardus","tenda selimut","di bawah selimut"), lambda: (m("sit", armL="side", armR="side", head=(0,20,10)),
          m("sit", armL="front", armR="front", root_loc=(0,-0.26,0), head=(0,-20,-10)), 72)),
      (("memanjat tiang","menggaruk tiang","tiang garukan"), lambda: (m(armL="front_up", armR="front", fingL="grip", fingR="grip", spine=(-10,0,0)),
          m(armL="front", armR="front_up", fingL="grip", fingR="grip"), 60)),
      (("menggesekkan kepala","memeluk","berpelukan","memeluk boneka","menerima mainan"), lambda: (m(armL="inward", armR="inward", head=(10,0,16), spine=(12,0,8)),
          m(armL="cross", armR="cross", head=(14,0,-10)), 72)),
      (("mendengkur","mata terpejam","bersyukur"), lambda: (m("sit", eyes=EYES["blink"], head=(8,0,10), armL="pray", armR="pray"),
          m("sit", eyes=EYES["blink"], root_loc=(0,-0.30,0)), 72)),
      (("membawa mainan di mulut",), lambda: (m(armL="drum", armR="back", head=(16,0,0), footL=(0,0.24,0.08), footR=(0,-0.2,0)),
          m(armL="back", armR="drum", head=(12,0,0), footL=(0,-0.2,0), footR=(0,0.24,0.08)), 72)),
      (("duduk di pangkuan","duduk di kursi","supir bus","kereta dari kursi"), lambda: (m("sit", armL="hold", armR="hold", root_loc=(0,-0.18,0)),
          m("sit", armL="front", armR="front", root_loc=(0,-0.14,0), head=(0,16,0)), 60)),
      (("meminta camilan","meminta maaf","meminta gendong"), lambda: (m("sit", armR="front_up", head=(14,0,10), face=FACES["quiver"]),
          m("sit", armL="front_up", armR="front_up", head=(8,0,-8)), 60)),
      (("bermain tali","menangkap tali","lompat tali"), lambda: (m(armL="side_up", armR="front_up", fingR="grip"),
          m("jump", armL="side", armR="side"), 60)),
      (("cilukba","menyembunyikan wajah","menutup mulut"), lambda: (m(armL="cheek", armR="cheek", eyes=EYES["blink"]),
          m(armL="side_up", armR="side_up", face=FACES["laugh"], eyes=EYES["squint"]), 60)),
      (("melambai","dadah","menyapa"), lambda: (m(armR="wave", fingR="open", head=(0,0,-10)),
          m(armR="side_up", head=(0,0,8), armR_wave_alt=True) if False else
          merge(m(armR="wave", head=(0,0,8)), armR="side_up"), 60)),
      (("menunjuk","presentasi","menawarkan","memperkenalkan"), lambda: (m(armR="point_side", fingR="point", head=(0,-24,0), armL="hip"),
          m(armR="point_front", fingR="point", head=(0,10,0)), 60)),
      (("menjelaskan","bercerita","membaca cerita","membaca peta","membuka buku","menunjuk gambar"), lambda: (m(armL="front", armR="side", head=(6,-18,8)),
          m(armL="side", armR="front", head=(6,18,-8)), 72)),
      (("dokter","memeriksa"), lambda: (m("lean", armR="front", fingR="grip", head=(18,-14,0)),
          m(armR="chin", head=(10,14,10), face=FACES["e"]), 72)),
      (("kasir","memindai","menyiram","menuang","pesta teh"), lambda: (m(armR="front", fingR="grip", head=(14,-12,0), armL="hold"),
          m(armR="side", fingR="grip", head=(6,16,0)), 60)),
      (("guru","papan"), lambda: (m(armR="point_side", fingR="point", head=(0,-28,0), armL="hip", spine=(0,-14,0)),
          m(armL="front", armR="front", head=(8,12,0)), 72)),
      (("koki","mengaduk","aduk panci","bermain lumpur","menggali","berkebun"), lambda: (m("kneel", armR="drum", fingR="grip", head=(20,0,0), armL="hold"),
          m("kneel", armR="front", fingR="grip", head=(14,14,0)), 60)),
      (("benteng","menumpuk","membangun menara","menara balok","balok"), lambda: (m("kneel", armL="front_up", armR="front_up", fingL="grip", fingR="grip", head=(-16,0,0)),
          m("kneel", armL="hold", armR="hold", head=(12,0,0)), 72)),
      (("piknik","keranjang","membuka hadiah","membuka"), lambda: (m("sit", armL="reach_down", armR="reach_down", head=(18,0,0)),
          m("sit", armL="side_up", armR="side_up", face=FACES["o"]), 72)),
      (("harta karun","mencari"), lambda: (m("kneel", armL="dig" if False else "reach_down", armR="reach_down", head=(24,0,0)),
          m(armL="side_up", armR="side_up", face=FACES["grin"]), 72)),
      (("menari","bernyanyi","goyang pinggul","duduk goyang"), lambda: (m(armL="side_up", armR="side", hips=(0,0,12), head=(0,0,12)),
          m(armL="side", armR="side_up", hips=(0,0,-12), head=(0,0,-12), root_loc=(0,0.08,0)), 60)),
      (("menendang",), lambda: (m(armL="side", armR="side", footR=(0,0.52,0.42), spine=(-10,0,-10)),
          m(armL="front", armR="back", footR=(0,-0.3,0.1), spine=(12,0,0)), 60)),
      (("bersepeda","skuter","mengayuh"), lambda: (m("sit", armL="hold", armR="hold", root_loc=(0,-0.16,0),
            footL=(0,0.34,0.24), footR=(0,-0.1,0.02)),
          m("sit", armL="hold", armR="hold", root_loc=(0,-0.12,0),
            footL=(0,-0.1,0.02), footR=(0,0.34,0.24)), 60)),
      (("memancing",), lambda: (m("sit", armR="front_up", fingR="grip", armL="hold", head=(-10,-16,0)),
          m("sit", armR="pull", fingR="grip", spine=(-12,0,0), face=FACES["o"]), 72)),
      (("superhero",), lambda: (m(root_loc=(0,0.30,0), root_rot=(38,0,0), armR="front_up", armL="back",
            footL=(0,-0.3,0.2), footR=(0,-0.42,0.3), head=(-24,0,0)),
          m(root_loc=(0,0.38,0), root_rot=(30,0,8), armR="front_up", armL="side"), 72)),
      (("menolong","mengulurkan tangan"), lambda: (m("kneel", armR="front", fingR="open", head=(14,-12,0)),
          m(armR="pull", armL="hold", spine=(-8,0,0)), 72)),
      (("berbagi","memberi mainan","menyerahkan","menyodorkan"), lambda: (m(armL="front", armR="front", fingL="grip", fingR="grip", head=(8,0,10)),
          m(armL="side", armR="front", head=(4,0,-8)), 60)),
      (("menggambar","melukis","kuas","pensil"), lambda: (m(armR="front", fingR="grip", head=(16,-18,0), armL="hold"),
          m(armR="side_up", fingR="grip", face=FACES["grin"], head=(0,14,0)), 72)),
      (("payung",), lambda: (m(armR="scratch", fingR="grip", armL="drum", footL=(0,0.26,0.14), footR=(0,-0.2,0)),
          m(armR="scratch", fingR="grip", armL="back", footL=(0,-0.2,0), footR=(0,0.26,0.14), root_loc=(0,0.08,0)), 60)),
      (("meniup lilin","meniup","busa"), lambda: (m("lean", head=(12,0,0), face=FACES["u"], eyes=EYES["blink"], armL="hold", armR="hold"),
          m(armL="side_up", armR="side_up", face=FACES["laugh"]), 72)),
      (("botol","minum"), lambda: (m(armL="hold", armR="hold", fingL="grip", fingR="grip", head=(-14,0,0), face=FACES["u"]),
          m(armL="chin", armR="hold", fingR="grip", head=(-8,0,8)), 60)),
      (("sendok","makan dengan"), lambda: (m("sit", armR="chin", fingR="grip", face=FACES["a"], head=(10,0,0)),
          m("sit", armR="front", fingR="grip", face=FACES["grin"]), 60)),
      (("melempar",), lambda: (m(armR="front_up", fingR="grip", spine=(-10,0,-8)),
          m(armR="front", fingR="open", spine=(14,0,8), root_loc=(0,0,0.08)), 60)),
      (("memakai topi","melepas kaus kaki","memakai sepatu"), lambda: (m("sit", armL="scratch", armR="scratch", head=(14,0,12)),
          m("sit", armL="side", armR="side", head=(0,0,-14), face=FACES["grin"]), 60)),
      (("jatuh duduk","kehilangan seimbang","oleng"), lambda: (m(spine=(0,0,18), armL="side_up", armR="side", head=(0,0,20), face=FACES["o"]),
          m("sit", armL="side", armR="side", face=FACES["o"], root_loc=(0,-0.38,0)), 60)),
      (("berdiri berpegangan","berpegangan","dibantu"), lambda: (m(armL="front", armR="front", fingL="grip", fingR="grip",
            footL=(0,0.14,0.04), footR=(0,-0.12,0), spine=(8,0,0)),
          m(armL="front", armR="side_up", footL=(0,-0.12,0), footR=(0,0.2,0.12)), 72)),
      (("tertawa digelitik","tertawa"), lambda: (m(spine=(0,0,14), armL="cross", armR="cross", face=FACES["laugh"], eyes=EYES["squint"]),
          m(spine=(0,0,-14), head=(-14,0,-12), face=FACES["laugh"]), 60)),
      (("kirim cium",), lambda: (m(armR="chin", face=FACES["u"], head=(8,0,10)),
          m(armR="front", fingR="open", face=FACES["grin"]), 60)),
      (("duduk tegak","duduk santai","duduk meminta","duduk fokus"), lambda: (m("sit", spine=(-6,0,0), tail=(14,10,8,6)),
          m("sit", spine=(4,14,6), tail=(-14,-10,-8,-6), head=(0,18,0)), 72)),
      (("berdiri dua kaki","berdiri meraih"), lambda: (m(armL="front_up", armR="front_up", root_loc=(0,0.08,0), head=(-16,0,0)),
          m(armL="side_up", armR="side_up"), 60)),
    ]
    name_t = item["name"].lower()
    cyclic = any(k in t for k in ("berulang","bergantian","berayun","mengayuh",
        "bergoyang","berputar","menggaruk","menepuk","berjalan","berlari",
        "merangkak","mengangguk","menggeleng","berkedip","kedip"))
    for keys, fn in R:
        if any(k in name_t for k in keys):
            main, altp, dur = fn(); return main, altp, dur, "loop" if cyclic else "peak"
    for keys, fn in R:
        if any(k in t for k in keys):
            main, altp, dur = fn(); return main, altp, dur, "loop" if cyclic else "peak"
    # fallback: variasi deterministik dari nomor
    kinds = ["front","side","hold","inward","drum","reach_down"]
    k1 = kinds[item["no"] % len(kinds)]; k2 = kinds[(item["no"]+2) % len(kinds)]
    return (m(armL=k1, armR=k2, head=(6, 14 if item["no"]%2 else -14, 8)),
            m(armL=k2, armR=k1, head=(6, -14 if item["no"]%2 else 14, -8),
              root_loc=(0,0.05,0)), 60, "peak")

# Ekspresi D01-D50 eksplisit per deskripsi katalog.
# (mulut, blinkL/R, squint, lid, smile_eyes, brow_happy, brow_sad, brow_mad,
#  gaze_xy, tears, flush, mood, head, armL, armR, ear_z)
EXPR = [
 ("smile",(0,0),.15,.25,.45,.55,0,0,(0,0),0,0,"",(4,0,6),"down","down",8),          # D01 senyum ringan
 ("grin",(0,0),.35,.45,.85,.9,0,0,(0,.2),0,.25,"laugh",(-4,0,0),"side","side",12), # D02 gembira lebar
 ("laugh",(0,0),.7,.8,1,.85,0,0,(0,0),0,.3,"laugh",(8,0,10),"cross","cross",10),   # D03 tertawa geli
 ("laugh",(1,1),.4,.6,1,.9,0,0,(0,.4),0,.35,"laugh",(-20,0,0),"side_up","side_up",14), # D04 terbahak
 ("smile",(0,0),.2,.55,.5,.2,.45,0,(-.45,.55),0,.85,"shy",(18,14,10),"inward","inward",-6), # D05 malu-malu
 ("grin",(0,0),.15,.1,.3,.65,0,0,(0,.25),0,0,"laugh",(-12,0,0),"hip","hip",10),    # D06 bangga
 ("smile",(1,1),.3,.7,.7,.6,0,0,(0,-.2),0,0,"",(6,0,-8),"side","side",6),          # D07 lega
 ("o",(0,0),0,0,0,1,0,0,(0,.35),0,.2,"fear",(0,0,0),"cheek","cheek",16),           # D08 kagum
 ("e",(0,0),.25,.1,0,.85,0,0,(.65,.15),0,0,"",(4,20,16),"down","chin",14),         # D09 penasaran
 ("smirk",(0,0),.65,.3,0,.1,.55,.45,(-.6,.3),0,0,"",(6,-18,-14),"cross","cross",-8), # D10 bingung
 ("e",(0,0),.55,.45,0,.15,.4,.3,(-.55,.75),0,0,"",(10,24,10),"down","chin",-4),    # D11 berpikir
 ("grin",(0,0),0,0,.55,1,0,0,(0,.5),0,.2,"laugh",(-10,0,0),"down","point_side",16), # D12 dapat ide
 ("o",(0,0),0,0,0,.9,0,0,(.3,.3),0,0,"fear",(-4,0,0),"side","side",16),            # D13 kaget ringan
 ("a",(0,0),0,0,0,1,0,0,(0,.4),0,0,"fear",(-14,0,0),"side_up","side_up",18),       # D14 kaget besar
 ("quiver",(0,0),.35,.3,0,.2,.9,0,(.5,.2),0,0,"fear",(8,0,12),"cheek","cheek",-20), # D15 takut
 ("quiver",(0,0),.3,.4,0,0,1,0,(-.4,-.3),0,0,"fear",(12,10,8),"inward","inward",-16), # D16 cemas
 ("frown",(0,0),.25,.75,0,0,.95,0,(0,-.7),.25,0,"cry",(20,0,6),"down","down",-14), # D17 sedih
 ("cry",(1,1),.4,.8,0,0,1,0,(0,-.3),1,0,"cry",(14,0,0),"cheek","cheek",-18),         # D18 menangis deras
 ("quiver",(0,0),.45,.65,0,0,1,0,(.35,-.45),.8,0,"cry",(16,0,10),"inward","inward",-14), # D19 menahan tangis
 ("frown",(0,0),.2,.7,0,0,.9,0,(0,-.8),.15,0,"cry",(18,0,-8),"down","down",-12),   # D20 kecewa
 ("smirk",(0,0),.7,.35,0,0,.25,.75,(-.65,0),0,0,"angry",(8,0,0),"cross","cross",-22), # D21 marah ringan
 ("snarl",(0,0),.85,.5,0,0,0,1,(0,.1),0,.65,"angry",(-6,0,0),"side","side",-28),   # D22 marah besar
 ("smirk",(0,0),.8,.45,0,0,.2,.6,(-.8,-.1),0,0,"angry",(4,26,8),"cross","cross",-18), # D23 kesal
 ("u",(0,0),.65,.5,0,0,.55,.4,(-.7,-.2),0,.35,"",(10,0,0),"cross","cross",-12),    # D24 cemberut merajuk
 ("snarl",(1,1),.8,.6,0,0,.3,.5,(0,-.4),0,0,"angry",(12,0,-10),"front","front",-16), # D25 jijik
 ("e",(0,0),.75,.5,0,.1,.45,.35,(.45,-.3),0,0,"",(16,14,0),"reach_down","reach_down",-10), # D26 bau aneh
 ("yawn",(0,0),.35,.95,0,0,.35,0,(0,-.6),0,0,"",(24,0,12),"down","down",-8),          # D27 mengantuk
 ("u",(0,0),.4,.85,0,0,.6,0,(0,-.5),0,.3,"",(18,0,-10),"side","side",-10),         # D28 lelah
 ("e",(0,0),.3,.9,0,0,.4,0,(-.5,-.4),0,0,"",(10,18,16),"down","cheek",-6),         # D29 bosan
 ("e",(0,0),.6,.25,0,0,.15,.55,(0,.1),0,0,"",(2,0,0),"down","down",4),             # D30 fokus serius
 ("grin",(0,0),.65,.3,.25,.35,0,.65,(0,.2),0,0,"angry",(-8,0,0),"down","side_up",6), # D31 bertekad
 ("e",(0,0),.35,.4,.3,.25,.65,0,(-.55,-.35),0,.55,"shy",(12,12,10),"inward","inward",-10), # D32 gugup
 ("smile",(0,0),.25,.65,.5,.2,.5,0,(-.5,-.65),0,1,"shy",(18,18,14),"cheek","cheek",-8), # D33 malu memerah
 ("smile",(0,0),.2,.5,.8,.7,0,0,(.3,0),0,.45,"shy",(6,0,16),"inward","inward",8),  # D34 sayang
 ("smile",(0,0),.2,.6,.35,.15,.7,0,(-.75,.35),.3,.15,"cry",(4,28,10),"down","down",-6), # D35 rindu
 ("grin",(1,1),.4,.7,.9,.8,.25,0,(0,.2),.85,.4,"cry",(6,0,12),"pray","pray",8),    # D36 terharu
 ("smile",(1,1),.3,.8,.85,.7,0,0,(0,-.2),0,.2,"",(12,0,8),"pray","pray",8),        # D37 bersyukur
 ("smirk",(0,0),.75,.4,0,0,.35,.55,(-.85,-.1),0,.2,"angry",(6,30,8),"cross","cross",-14), # D38 cemburu
 ("o",(0,0),.1,.1,.4,.75,.2,0,(.8,.2),0,.25,"",(0,-20,0),"front","front",12),      # D39 iri
 ("smirk",(0,0),.85,.45,0,.55,0,.5,(.75,.05),0,0,"",(4,-24,10),"hip","hip",-12),   # D40 curiga
 ("smirk",(0,0),.8,.4,0,.7,0,.35,(-.7,.1),0,0,"",(6,22,-12),"chin","down",-8),     # D41 licik
 ("grin",(0,0),.55,.3,.6,.85,0,.2,(.8,.05),0,.2,"laugh",(8,26,14),"front","front",10), # D42 usil
 ("grin",(0,0),.25,.35,.65,.8,0,0,(0,.15),0,0,"laugh",(8,0,0),"hip","hip",10),     # D43 puas
 ("smile",(1,1),.35,.75,.9,.75,0,0,(0,-.25),0,.5,"",(10,0,10),"hold","hold",8),    # D44 kenyang
 ("a",(0,0),.15,.2,.2,.45,.3,0,(.65,-.35),0,.15,"",(8,-16,0),"front","front",8),   # D45 lapar
 ("u",(0,0),.45,.7,0,0,.55,0,(0,-.3),0,.6,"",(-10,0,12),"front","side",-8),        # D46 haus kepanasan
 ("snarl",(1,1),.7,.65,0,0,.8,.3,(0,-.6),.35,.2,"cry",(22,0,0),"hold","hold",-16), # D47 sakit perut
 ("o",(0,0),.5,.6,0,.2,.5,0,(-.7,.45),0,.3,"",(6,0,22),"side","side",-6),          # D48 pusing
 ("a",(1,1),.6,.8,0,0,.4,.2,(0,-.4),.3,.45,"",(26,0,0),"cheek","cheek",-10),       # D49 bersin
 ("smirk_r",(1,0),.3,.25,.45,.8,0,0,(.65,.1),0,.5,"shy",(4,18,12),"hip","point_side",10), # D50 kedip genit
]

def expr_pose(item):
    (f, blink, squint, lid, smile_eyes, bh, bs, bm, gaze, tears, flush,
     mood, head, al, ar, ear_z) = EXPR[item["no"]-1]
    eyes = {}
    for side, b in (("L", blink[0]), ("R", blink[1])):
        if b: eyes[f"Blink.{side}"] = b
        if squint: eyes[f"Squint.{side}"] = squint
        if lid: eyes[f"Lid.{side}"] = lid
    brow_lift = .05*bh - .035*bs - .05*bm
    brow_tilt = 10*bh - 14*bs - 18*bm
    main = P(face=FACES[f], eyes=eyes, blink=blink,
             squint=(squint, squint), lid=(lid, lid), smile_eyes=smile_eyes,
             brow_happy=bh, brow_sad=bs, brow_mad=bm, gaze_xy=gaze,
             tears=tears, flush=flush, mood=mood,
             brow=(brow_lift, brow_tilt), gaze=(gaze[0]*.12, gaze[1]*.08, 0),
             head=head, armL=al, armR=ar,
             fingR="point" if ar == "point_side" else "open",
             ear=(0, ear_z), tail=(10,8,6,4))
    altp = dict(main); altp["head"] = (head[0]+6, head[1]*-0.6, head[2]*-0.6)
    altp["root_loc"] = (0, 0.04, 0)
    return main, altp, 54, "peak"

# ---------- props ----------
PROP_KIND = [
 (("bola benang","bola kecil","bola lembut","bola"), "ball", (0.85,0.35,0.30)),
 (("kotak kardus","kardus","kotak hadiah","kotak","platform"), "box", (0.75,0.58,0.38)),
 (("bantal","selimut","karpet","tikar","kasur","tempat tidur","bangku","sofa"), "pillow", (0.55,0.70,0.85)),
 (("pintu","papan","kanvas","kertas","peta","buku"), "board", (0.92,0.88,0.75)),
 (("tiang","tongkat","tali","pancing","payung","sisir","sikat","sendok","kuas","pensil","stetoskop","mikrofon","setang"), "stick", (0.45,0.35,0.25)),
 (("mangkuk","bak","pot","penyiram","cangkir","panci","keranjang","botol"), "bowl", (0.40,0.65,0.60)),
 (("balok","kursi","meja","drum","mobil","sepeda","skuter","boneka","mainan","topi","sepatu","kaus kaki","camilan","kue","makanan","benda","genangan","lumpur","busa","air","jubah","pegangan","musik","partner"), "toy", (0.90,0.65,0.30)),
]
def prop_kind(text):
    t = text.lower()
    for keys, kind, col in PROP_KIND:
        if any(k in t for k in keys): return kind, col
    return None, None

def ensure_prop(name, kind, color, idx):
    coll_name = "Katalog200 • Properti"
    coll = bpy.data.collections.get(coll_name) or bpy.data.collections.new(coll_name)
    if coll.name not in [c.name for c in bpy.context.scene.collection.children]:
        bpy.context.scene.collection.children.link(coll)
    obj = bpy.data.objects.get(name)
    if obj: return obj
    if kind == "ball":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.20)
    elif kind == "bowl":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.24)
    elif kind == "stick":
        bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=0.85)
    elif kind == "board":
        bpy.ops.mesh.primitive_cube_add(size=1)
    elif kind == "pillow":
        bpy.ops.mesh.primitive_cube_add(size=1)
    else:
        bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.active_object; obj.name = name
    obj.scale = {"ball":(1,1,1),"bowl":(1,1,0.55),"stick":(1,1,1),
                 "board":(0.62,0.05,0.78),"pillow":(0.72,0.55,0.20),
                 "box":(0.68,0.62,0.58),"toy":(0.42,0.42,0.42)}[kind]
    if kind == "stick": obj.rotation_euler = (math.radians(70),0,math.radians(20))
    obj.location = (3.2 + (idx % 8)*0.45, 2.6 + (idx//8)*0.45, 0.35)
    obj.hide_render = True
    mat = bpy.data.materials.new(name+" • mat"); mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf: bsdf.inputs["Base Color"].default_value = (*color, 1)
    obj.data.materials.append(mat)
    for c in list(obj.users_collection): c.objects.unlink(obj)
    coll.objects.link(obj)
    return obj

# ---------- action building ----------
def reset_pose(arm):
    if arm.animation_data:
        arm.animation_data.action = None; arm.animation_data.use_nla = False
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
        for k in list(pb.keys()):
            if isinstance(pb[k], (float, int)): pb[k] = 0.0

def apply_pose(arm, pose, char):
    reset_pose(arm)
    def rot(bone, eul):
        if bone in arm.pose.bones:
            arm.pose.bones[bone].rotation_euler = [math.radians(x) for x in eul]
    def loc(bone, v):
        if bone in arm.pose.bones: arm.pose.bones[bone].location = v
    loc("Root", pose["root_loc"]); rot("Root", pose["root_rot"])
    rot("Hips", pose["hips"]); rot("Spine", pose["spine"]); rot("Chest", pose["chest"])
    rot("Neck", tuple(x*0.4 for x in pose["head"])); rot("Head", pose["head"])
    loc("Gaze", pose["gaze"])
    for side in "LR":
        rot(f"UpperArm.{side}", arm_pose(side, pose[f"arm{side}"])[0])
        rot(f"Forearm.{side}", arm_pose(side, pose[f"arm{side}"])[1])
        rot(f"Hand.{side}", arm_pose(side, pose[f"arm{side}"])[2])
        loc(f"IK_Foot.{side}", pose[f"foot{side}"])
        # jari
        fing = pose[f"fing{side}"]
        curl = {"open":(4,6),"grip":(52,48),"fist":(72,62),"point":(4,6)}.get(fing,(4,6))
        for finger in ("Index","Middle","Pinky","Thumb"):
            c = curl
            if fing == "point" and finger == "Index": c = (0,0)
            if fing == "point" and finger == "Thumb": c = (58,50)
            rot(f"Finger{finger}1.{side}", (-c[0],0,0))
            rot(f"Finger{finger}2.{side}", (-c[1],0,0))
        # brow / ear
        if f"Brow.{side}" in arm.pose.bones:
            pb = arm.pose.bones[f"Brow.{side}"]
            pb.location = (0, -pose["brow"][0], 0)
            pb.rotation_euler = (0,0,math.radians(pose["brow"][1]*(1 if side=="L" else -1)))
        rot(f"Ear.{side}", (pose["ear"][0],0,pose["ear"][1]*(1 if side=="L" else -1)))
        rot(f"EarTip.{side}", (pose["ear"][0]*0.6,0,pose["ear"][1]*0.6*(1 if side=="L" else -1)))
    for i, v in enumerate(pose["tail"], 1):
        rot(f"Tail.0{i}", (0,0,v))
    # wajah
    head = arm.pose.bones.get("Head")
    if head and "Mulut Manual" in head.keys():
        head["Mulut Manual"] = 1.0
        for k in ("Smile","Grin","Laugh","Frown","Quiver","Snarl","Smirk.L","Smirk.R",
                  "Mouth A","Mouth I","Mouth U","Mouth E","Mouth O","Mouth MBP",
                  "Mouth FV","Mouth SZ","Mouth L","Mouth TD"):
            if k in head.keys(): head[k] = pose["face"].get(k, 0.0)
    if head:
        for k, v in pose["eyes"].items():
            if k in head.keys(): head[k] = v
        # Kanal semantik wajah -> properti Head, di-keyframe bersama Action
        # dan diekspor ke sidecar preview (mata/alis/tatapan/mood).
        sem = {
            "K200_BlinkL": pose["blink"][0], "K200_BlinkR": pose["blink"][1],
            "K200_SquintL": pose["squint"][0], "K200_SquintR": pose["squint"][1],
            "K200_LidL": pose["lid"][0], "K200_LidR": pose["lid"][1],
            "K200_SmileEyes": pose["smile_eyes"],
            "K200_BrowHappy": pose["brow_happy"], "K200_BrowSad": pose["brow_sad"],
            "K200_BrowMad": pose["brow_mad"],
            "K200_GazeX": pose["gaze_xy"][0], "K200_GazeY": pose["gaze_xy"][1],
            "K200_Tears": pose["tears"], "K200_Flush": pose["flush"],
            "K200_MoodLaugh": 1.0 if pose["mood"] == "laugh" else 0.0,
            "K200_MoodCry": 1.0 if pose["mood"] == "cry" else 0.0,
            "K200_MoodAngry": 1.0 if pose["mood"] == "angry" else 0.0,
            "K200_MoodFear": 1.0 if pose["mood"] == "fear" else 0.0,
            "K200_MoodShy": 1.0 if pose["mood"] == "shy" else 0.0,
        }
        for k, v in sem.items():
            if k not in head.keys(): head[k] = 0.0
            head[k] = float(v)
        # Morph mulut juga ke properti Head: master Naoki tidak punya
        # shape key mulut lengkap, preview membaca dari sini.
        for k in ("Jaw Mid","Jaw Open","Mouth A","Mouth I","Mouth U","Mouth E",
                  "Mouth O","Mouth MBP","Mouth FV","Mouth SZ","Mouth L","Mouth TD",
                  "Smile","Grin","Laugh","Frown","Quiver","Snarl","Smirk.L","Smirk.R"):
            kk = "K200_Mouth_" + k
            if kk not in head.keys(): head[kk] = 0.0
            head[kk] = float(pose["face"].get(k, 0.0))
    if char == "popo" and head:
        # Driver SM_Mata: Blink.L 0..1 = squint(<=.52)->lid(.52-.86)->blink(1);
        # Kelopak Senyum = mata senyum. Tanpa ini Lid/Squint tidak terlihat.
        for i, side in enumerate("LR"):
            v = pose["blink"][i]
            if pose["lid"][i]: v = max(v, .52 + .34*pose["lid"][i])
            if pose["squint"][i]: v = max(v, .52*pose["squint"][i])
            if f"Blink.{side}" in head.keys(): head[f"Blink.{side}"] = float(min(1.0, v))
            if f"Kelopak Atas.{side}" in head.keys():
                head[f"Kelopak Atas.{side}"] = float(max(pose["lid"][i], pose["smile_eyes"]*.8))
            if f"Squint Bawah.{side}" in head.keys():
                head[f"Squint Bawah.{side}"] = float(max(pose["squint"][i], pose["smile_eyes"]*.6))
            if f"Kelopak Bawah.{side}" in head.keys():
                head[f"Kelopak Bawah.{side}"] = float(pose["squint"][i]*.6)
        if "Kelopak Senyum" in head.keys():
            head["Kelopak Senyum"] = float(pose["smile_eyes"])
    if char == "popo":
        mouth = bpy.data.objects.get("SM_Rongga mulut")
        if mouth and mouth.data.shape_keys:
            for kb in mouth.data.shape_keys.key_blocks[1:]:
                kb.value = pose["face"].get(kb.name, 0.0)
        for i, side in enumerate("LR"):
            vals = {f"Blink.{side}": pose["blink"][i],
                    f"Squint.{side}": max(pose["squint"][i], pose["smile_eyes"]*.55),
                    f"Lid.{side}": max(pose["lid"][i], pose["smile_eyes"]*.9)}
            for nm in (f"SM_Mata.{side}", f"Lash 1.{side}", f"Lash 2.{side}"):
                o = bpy.data.objects.get(nm)
                if o and o.data.shape_keys:
                    for kb in o.data.shape_keys.key_blocks[1:]:
                        kb.value = vals.get(kb.name, 0.0)
    else:
        laugh = bpy.data.objects.get("Mulut • senyum dan tawa")
        if laugh and laugh.data.shape_keys:
            for kb in laugh.data.shape_keys.key_blocks[1:]:
                kb.value = {"Tertawa": pose["face"].get("Laugh", 0.0),
                            "Tatapan tajam": max(pose["brow_mad"], pose["squint"][0]*.6)}.get(kb.name, 0.0)
        for i, side in enumerate("LR"):
            closed = max(pose["blink"][i], pose["lid"][i], pose["smile_eyes"]*.9)
            sharp = max(pose["brow_mad"], pose["squint"][i]*.7)
            for nm, vals in ((f"Mata.{side}", {f"Kedip.{side}": closed, "Tatapan tajam": sharp}),
                             (f"Kelopak.{side}", {f"Pejam.{side}": closed}),
                             (f"Alis.{side}", {"Tatapan tajam": sharp})):
                o = bpy.data.objects.get(nm)
                if o and o.data.shape_keys:
                    for kb in o.data.shape_keys.key_blocks[1:]:
                        kb.value = vals.get(kb.name, 0.0)

def keyframe_all(arm, frame, char):
    for pb in arm.pose.bones:
        pb.keyframe_insert("location", frame=frame)
        pb.keyframe_insert("rotation_euler", frame=frame)
        for k in pb.keys():
            try: pb.keyframe_insert(f'["{k}"]', frame=frame)
            except Exception: pass
    objs = []
    if char == "popo":
        objs = [bpy.data.objects.get(n) for n in
                ("SM_Rongga mulut","SM_Mata.L","SM_Mata.R","Lash 1.L","Lash 1.R","Lash 2.L","Lash 2.R")]
    else:
        objs = [bpy.data.objects.get(n) for n in
                ("Mulut • senyum dan tawa","Mata.L","Mata.R","Kelopak.L","Kelopak.R","Alis.L","Alis.R")]
    for o in objs:
        if o and o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks[1:]:
                kb.keyframe_insert("value", frame=frame)

def assign_action(datablock, action):
    if not datablock.animation_data: datablock.animation_data_create()
    datablock.animation_data.action = action
    prefix = {"OBJECT": "OB", "KEY": "KE"}.get(datablock.id_type, "")
    want = prefix + datablock.name
    slot = None
    for cand in action.slots:
        if cand.identifier == want:
            slot = cand; break
    if slot is None:
        try: slot = action.slots.new(id_type=datablock.id_type, name=datablock.name)
        except Exception: slot = None
    if slot is not None:
        try: datablock.animation_data.action_slot = slot
        except Exception: pass

def build_action(arm, char, cat, item, prop_idx):
    name = f"K200_{cat}{item['no']:02d}_{slug(item['name'])}" + ("_Naoki" if char=="naoki" and cat=="D" else "")
    old = bpy.data.actions.get(name)
    if old: bpy.data.actions.remove(old)
    action = bpy.data.actions.new(name); action.use_fake_user = True
    action["katalog200_kategori"] = cat
    action["katalog200_nama"] = item["name"]
    action["katalog200_deskripsi"] = item["desc"]
    action["katalog200_properti"] = item["prop"]
    action["katalog200_kelayakan"] = item["feas"]
    if cat == "D":
        main, altp, dur, seq_kind = expr_pose(item)
    else:
        main, altp, dur, seq_kind = classify(item, cat)
    neutral = P(face=FACES["neutral"])
    anticip = dict(main); anticip["root_loc"] = (main["root_loc"][0], main["root_loc"][1]-0.07, main["root_loc"][2])
    anticip["armL"] = anticip["armR"] = "down"
    if seq_kind == "loop":
        # siklus berulang: main-alt bergantian beberapa kali
        seq = [(1, neutral), (max(6, dur//6), main), (int(dur*.32), altp),
               (int(dur*.50), main), (int(dur*.68), altp),
               (int(dur*.84), main), (dur, neutral)]
    elif seq_kind == "once":
        # cerita selesai di pose alt (jatuh duduk, berguling, membuka, dst)
        seq = [(1, neutral), (max(7, dur//5), anticip), (int(dur*.45), main),
               (int(dur*.72), altp), (dur-6, altp), (dur, neutral)]
    else:
        seq = [(1, neutral), (max(7, dur//5), anticip), (dur//2, main),
               (int(dur*0.72), altp), (dur-8, main), (dur, neutral)]
    assign_action(arm, action)
    # shape key datablocks ikut action yang sama
    sk_objs = []
    names = (("SM_Rongga mulut","SM_Mata.L","SM_Mata.R","Lash 1.L","Lash 1.R","Lash 2.L","Lash 2.R")
             if char == "popo" else
             ("Mulut • senyum dan tawa","Mata.L","Mata.R","Kelopak.L","Kelopak.R","Alis.L","Alis.R"))
    for n in names:
        o = bpy.data.objects.get(n)
        if o and o.data.shape_keys:
            assign_action(o.data.shape_keys, action); sk_objs.append(o)
    # properti
    prop_obj = None
    kind, color = prop_kind(item["prop"]) if item["prop"] != "-" else (None, None)
    anchor = main.get("prop_anchor") or {
        "ball": "ground", "box": "around", "pillow": "around",
        "board": "front", "stick": "handR", "bowl": "front",
        "toy": "front"}.get(kind, "front")
    if kind:
        prop_obj = ensure_prop(f"K200Prop_{cat}{item['no']:02d}_{kind}", kind, color, prop_idx)
        assign_action(prop_obj, action)
        action["katalog200_prop_objek"] = prop_obj.name
        action["katalog200_prop_kind"] = kind
        action["katalog200_prop_anchor"] = anchor
        action["katalog200_prop_warna"] = ",".join(str(c) for c in color)
    prop_base_scale = tuple(prop_obj.scale) if prop_obj else (1,1,1)
    for frame, pose in seq:
        bpy.context.scene.frame_set(frame)
        apply_pose(arm, pose, char)
        assign_action(arm, action)
        for o in sk_objs: assign_action(o.data.shape_keys, action)
        keyframe_all(arm, frame, char)
        if prop_obj:
            assign_action(prop_obj, action)
            if frame in (1, dur):
                prop_obj.hide_render = True
                prop_obj.location = (3.2, 2.6, 0.35)
                prop_obj.scale = prop_base_scale
            else:
                # Properti mengikuti anchor pose: tangan/mulut/depan/tanah/
                # mengelilingi badan/partner, bukan kubus tetap di samping.
                bpy.context.view_layer.update()
                def bone_world(n):
                    return arm.matrix_world @ arm.pose.bones[n].head
                head_w = bone_world("Head"); hips_w = bone_world("Hips")
                from mathutils import Vector
                off = {"handR": bone_world("Hand.R") + Vector((0,-.06,-.02)),
                       "handL": bone_world("Hand.L") + Vector((0,-.06,-.02)),
                       "mouth": head_w + Vector((0,-.30,-.12)),
                       "head_top": head_w + Vector((0,-.02,.30)),
                       "front": hips_w + Vector((0,-.62,-.28)),
                       "ground": Vector((hips_w.x, hips_w.y-.62, .16)),
                       "around": hips_w + Vector((0,-.04,-.18)),
                       "feet": hips_w + Vector((0,-.48,-.72)),
                       "partner": hips_w + Vector((.62,-.48,-.22)),
                       "side": hips_w + Vector((.58,-.38,-.30))}.get(
                           pose.get("prop_anchor") or anchor,
                           hips_w + Vector((0,-.62,-.28)))
                prop_obj.hide_render = False
                prop_obj.location = off
                mul = 1.8 if (pose.get("prop_anchor") or anchor) == "around" else 1.0
                prop_obj.scale = tuple(v*mul for v in prop_base_scale)
            prop_obj.keyframe_insert("location", frame=frame)
            prop_obj.keyframe_insert("scale", frame=frame)
            prop_obj.keyframe_insert("hide_render", frame=frame)
    reset_pose(arm)
    if arm.animation_data: arm.animation_data.action = None
    for o in sk_objs:
        if o.data.shape_keys.animation_data: o.data.shape_keys.animation_data.action = None
    if prop_obj:
        prop_obj.hide_render = True; prop_obj.location = (3.2, 2.6, 0.35)
        if prop_obj.animation_data: prop_obj.animation_data.action = None
    bpy.context.scene.frame_set(1)
    return name

def ensure_face_drivers(arm):
    """Properti wajah di Head -> driver morph mulut, agar Action ekspresi
    cukup dipasang di armature. Default 0, Action lama tidak terpengaruh."""
    head = arm.pose.bones.get("Head")
    mouth = bpy.data.objects.get("SM_Rongga mulut")
    if not head or not mouth or not mouth.data.shape_keys: return
    names = ("Smile","Grin","Laugh","Frown","Quiver","Snarl","Smirk.L","Smirk.R",
             "Mouth A","Mouth I","Mouth U","Mouth E","Mouth O","Mouth MBP",
             "Mouth FV","Mouth SZ","Mouth L","Mouth TD")
    for n in names:
        if n not in head.keys():
            head[n] = 0.0
            head.id_properties_ui(n).update(min=0.0, max=1.0, description=f"Katalog200 morph {n}")
    sk = mouth.data.shape_keys
    if not sk.animation_data: sk.animation_data_create()
    for n in names:
        kb = sk.key_blocks.get(n)
        if not kb: continue
        for fc in list(sk.animation_data.drivers):
            if fc.data_path == f'key_blocks["{n}"].value':
                sk.animation_data.drivers.remove(fc)
        fc = sk.animation_data.drivers.new(f'key_blocks["{n}"].value')
        fc.driver.type = 'SCRIPTED'; fc.driver.expression = "v*m"
        for var_name, prop in (("v", n), ("m", "Mulut Manual")):
            var = fc.driver.variables.new(); var.name = var_name; var.type = 'SINGLE_PROP'
            var.targets[0].id = arm
            var.targets[0].data_path = f'pose.bones["Head"]["{prop}"]'

def run_stage(stage):
    cats = parse_catalog()
    jobs = []
    if stage in ("A","C","D","ALL"): jobs.append(("popo", POPO, "ARM_Popo",
        [c for c in "ACD" if stage in (c, "ALL")]))
    if stage in ("B","D","ALL"): jobs.append(("naoki", NAOKI, "ARM_Naoki",
        [c for c in "BD" if stage in (c, "ALL")]))
    for char, path, armname, catlist in jobs:
        bpy.ops.wm.open_mainfile(filepath=str(path))
        arm = bpy.data.objects[armname]
        if char == "popo": ensure_face_drivers(arm)
        before = sorted(a.name for a in bpy.data.actions if not a.name.startswith("K200_"))
        made = []
        for cat in catlist:
            for item in cats[cat]:
                made.append(build_action(arm, char, cat, item, item["no"]))
                print(f"K200 {char} {cat}{item['no']:02d} {item['name']}", flush=True)
        after_old = sorted(a.name for a in bpy.data.actions if not a.name.startswith("K200_"))
        assert before == after_old, (before, after_old)
        k200 = [a.name for a in bpy.data.actions if a.name.startswith("K200_")]
        print(f"K200_SUMMARY {char} made={len(made)} total_k200={len(k200)} old={len(before)}")
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, relative_remap=False)

if __name__ == "__main__":
    stage = sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "ALL"
    run_stage(stage)
