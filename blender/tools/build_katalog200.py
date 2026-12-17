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
    }
    return table[kind]

def P(**kw):
    d = dict(root_loc=(0,0,0), root_rot=(0,0,0), hips=(0,0,0), spine=(0,0,0),
             chest=(0,0,0), head=(0,0,0), gaze=(0,0,0), brow=(0,0),
             ear=(0,0), tail=(0,0,0,0), armL="down", armR="down",
             fingL="open", fingR="open", footL=(0,0,0), footR=(0,0,0),
             face={}, eyes={})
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

FACES = {
    "smile": {"Smile": .8}, "grin": {"Grin": .85}, "laugh": {"Laugh": .9, "Jaw Open": .5},
    "o": {"Mouth O": .85}, "a": {"Mouth A": .8, "Jaw Open": .6}, "frown": {"Frown": .85},
    "quiver": {"Quiver": .85}, "snarl": {"Snarl": .85}, "smirk": {"Smirk.L": .8},
    "u": {"Mouth U": .8}, "e": {"Mouth E": .8},
}
EYES = {
    "blink": {"Blink.L": 1, "Blink.R": 1}, "squint": {"Squint Bawah.L": .8, "Squint Bawah.R": .8},
    "lid": {"Kelopak Atas.L": .75, "Kelopak Atas.R": .75},
    "wink": {"Blink.L": 1}, "smile_eyes": {"Kelopak Senyum": .85},
}

def face_of(text):
    t = text.lower()
    for keys, f, e in [
        (("tertawa","tawa","geli"), "laugh", "squint"),
        (("menguap","menganga"), "a", "lid"),
        (("kaget","terkejut","takjub","kagum","terperangah"), "o", None),
        (("menangis","tangis","sedih","murung","kecewa"), "frown", "lid"),
        (("marah","kesal","sebal"), "snarl", "squint"),
        (("takut","cemas","gugup","gemetar"), "quiver", None),
        (("mengantuk","tidur","lelah","bosan"), "smile", "lid"),
        (("usil","licik","jahil","curiga"), "smirk", "squint"),
        (("meniup","menciprat","bersin"), "u", "blink"),
        (("gembira","senang","semangat","bangga","puas","sayang","lega"), "grin", "smile_eyes"),
    ]:
        if any(k in t for k in keys):
            return FACES[f], EYES.get(e, {})
    return FACES["smile"], {}

# ---------- classifier gerakan ----------
def classify(item, cat):
    """Kembalikan (pose_main, pose_alt, durasi_frame, siklus)."""
    t = (item["name"] + " " + item["desc"]).lower()
    face, eyes = face_of(t)
    def m(base="stand", **kw):
        d = merge(BODY[base], face=face, eyes=eyes); d.update(kw); return d
    def alt(d, **kw):
        a = dict(d); a.update(kw); return a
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
    for keys, fn in R:
        if any(k in name_t for k in keys):
            main, altp, dur = fn(); return main, altp, dur
    for keys, fn in R:
        if any(k in t for k in keys):
            main, altp, dur = fn(); return main, altp, dur
    # fallback: variasi deterministik dari nomor
    kinds = ["front","side","hold","inward","drum","reach_down"]
    k1 = kinds[item["no"] % len(kinds)]; k2 = kinds[(item["no"]+2) % len(kinds)]
    return (m(armL=k1, armR=k2, head=(6, 14 if item["no"]%2 else -14, 8)),
            m(armL=k2, armR=k1, head=(6, -14 if item["no"]%2 else 14, -8),
              root_loc=(0,0.05,0)), 60)

EXPR = [  # (face, eyes, brow, head, armL, armR)
 ("smile",None,0,(4,0,6),"down","down"), ("grin","smile_eyes",1,(-4,0,0),"side","side"),
 ("laugh","squint",0,(8,0,10),"cross","cross"), ("laugh","squint",1,(-20,0,0),"side_up","side_up"),
 ("smile","lid",1,(18,14,10),"inward","inward"), ("grin",None,1,(-14,0,0),"hip","hip"),
 ("smile","smile_eyes",0,(6,0,-8),"side","side"), ("o",None,2,(0,0,0),"cheek","cheek"),
 ("e",None,2,(4,20,16),"down","chin"), ("smirk","squint",-1,(6,-18,-14),"cross","cross"),
 ("e","lid",-1,(10,24,10),"down","chin"), ("grin",None,2,(-8,0,0),"down","point_side"),
 ("o",None,2,(-6,0,0),"side","side"), ("o",None,2,(-12,0,0),"side_up","side_up"),
 ("quiver",None,1,(8,0,12),"cheek","cheek"), ("quiver","lid",1,(12,10,8),"inward","inward"),
 ("frown","lid",-1,(20,0,6),"down","down"), ("a","blink",-1,(14,0,0),"cheek","cheek"),
 ("quiver","lid",1,(16,0,10),"inward","inward"), ("frown","lid",-1,(18,0,-8),"down","down"),
 ("snarl","squint",-2,(8,0,0),"cross","cross"), ("snarl","squint",-2,(-6,0,0),"side","side"),
 ("smirk","squint",-1,(4,26,8),"cross","cross"), ("u","squint",-1,(10,0,0),"cross","cross"),
 ("e","squint",-1,(12,0,-10),"front","front"), ("e","squint",0,(16,14,0),"reach_down","reach_down"),
 ("smile","lid",0,(24,0,12),"down","down"), ("a","lid",0,(18,0,-10),"side","side"),
 ("smile","lid",0,(10,18,16),"down","cheek"), ("e","squint",-1,(2,0,0),"down","down"),
 ("grin","squint",-1,(-8,0,0),"down","side_up"), ("smile","lid",1,(12,12,10),"inward","inward"),
 ("smile","lid",1,(18,18,14),"cheek","cheek"), ("smile","smile_eyes",1,(6,0,16),"inward","inward"),
 ("smile","lid",1,(4,28,10),"down","down"), ("grin","lid",1,(6,0,12),"pray","pray"),
 ("smile","blink",0,(12,0,8),"pray","pray"), ("smirk","squint",-1,(6,30,8),"cross","cross"),
 ("o",None,2,(0,-20,0),"front","front"), ("smirk","squint",1,(4,-24,10),"hip","hip"),
 ("smirk","squint",1,(6,22,-12),"chin","down"), ("grin","squint",1,(8,26,14),"front","front"),
 ("grin",None,0,(8,0,0),"hip","hip"), ("smile","blink",0,(10,0,10),"hold","hold"),
 ("a",None,1,(8,-16,0),"front","front"), ("u","lid",0,(-10,0,12),"front","side"),
 ("snarl","blink",-1,(22,0,0),"hold","hold"), ("o","squint",1,(6,0,22),"side","side"),
 ("a","blink",-1,(26,0,0),"cheek","cheek"), ("smirk","wink",1,(4,18,12),"hip","point_side"),
]

def expr_pose(item):
    f, e, brow, head, al, ar = EXPR[item["no"]-1]
    main = P(face=FACES[f], eyes=EYES.get(e, {}), brow=(brow*0.03, brow*8),
             head=head, armL=al, armR=ar,
             fingR="point" if ar == "point_side" else "open",
             ear=(0, -18 if brow < 0 else 10), tail=(10,8,6,4))
    altp = dict(main); altp["head"] = (head[0]+6, head[1]*-0.6, head[2]*-0.6)
    altp["root_loc"] = (0, 0.04, 0)
    return main, altp, 54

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
    if char == "popo":
        mouth = bpy.data.objects.get("SM_Rongga mulut")
        if mouth and mouth.data.shape_keys:
            for kb in mouth.data.shape_keys.key_blocks[1:]:
                kb.value = pose["face"].get(kb.name, 0.0)
        for side in "LR":
            for nm in (f"SM_Mata.{side}", f"Lash 1.{side}", f"Lash 2.{side}"):
                o = bpy.data.objects.get(nm)
                if o and o.data.shape_keys:
                    for kb in o.data.shape_keys.key_blocks[1:]:
                        kb.value = pose["eyes"].get(kb.name, 0.0)
    else:
        laugh = bpy.data.objects.get("Mulut • senyum dan tawa")
        if laugh and laugh.data.shape_keys:
            for kb in laugh.data.shape_keys.key_blocks[1:]:
                kb.value = 0.9 if pose["face"].get("Laugh") else 0.0
        for side in "LR":
            for nm, key in ((f"Mata.{side}", f"Kedip.{side}"), (f"Kelopak.{side}", f"Pejam.{side}")):
                o = bpy.data.objects.get(nm)
                if o and o.data.shape_keys:
                    for kb in o.data.shape_keys.key_blocks[1:]:
                        kb.value = 1.0 if pose["eyes"].get(f"Blink.{side}") else 0.0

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
                ("Mulut • senyum dan tawa","Mata.L","Mata.R","Kelopak.L","Kelopak.R")]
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
        main, altp, dur = expr_pose(item)
    else:
        main, altp, dur = classify(item, cat)
    neutral = P(face=FACES["smile"])
    anticip = dict(main); anticip["root_loc"] = (main["root_loc"][0], main["root_loc"][1]-0.07, main["root_loc"][2])
    anticip["armL"] = anticip["armR"] = "down"
    seq = [(1, neutral), (max(7, dur//5), anticip), (dur//2, main),
           (int(dur*0.72), altp), (dur-8, main), (dur, neutral)]
    assign_action(arm, action)
    # shape key datablocks ikut action yang sama
    sk_objs = []
    names = (("SM_Rongga mulut","SM_Mata.L","SM_Mata.R","Lash 1.L","Lash 1.R","Lash 2.L","Lash 2.R")
             if char == "popo" else
             ("Mulut • senyum dan tawa","Mata.L","Mata.R","Kelopak.L","Kelopak.R"))
    for n in names:
        o = bpy.data.objects.get(n)
        if o and o.data.shape_keys:
            assign_action(o.data.shape_keys, action); sk_objs.append(o)
    # properti
    prop_obj = None
    kind, color = prop_kind(item["prop"]) if item["prop"] != "-" else (None, None)
    if kind:
        prop_obj = ensure_prop(f"K200Prop_{cat}{item['no']:02d}_{kind}", kind, color, prop_idx)
        assign_action(prop_obj, action)
        action["katalog200_prop_objek"] = prop_obj.name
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
            else:
                prop_obj.hide_render = False
                prop_obj.location = (0.42, -0.62, 0.52) if char == "popo" else (0.36, -0.52, 0.44)
            prop_obj.keyframe_insert("location", frame=frame)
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
