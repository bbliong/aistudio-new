#!/usr/bin/env python3
"""Generate scene.rml Popo Rive proof v3 (ekspresi + gerak natural).

Desain BUKAN digambar ulang: potongan rig resmi Popo dari
shared/characters/popo/full-rig/10_semua_potongan_master/ dipakai apa
adanya sebagai ImageAsset Rive, dirakit + dianimasikan transform-nya.
Aset disalin 50% ke assets/ (tampilan 0.42x ukuran asli, cukup retina).

v3: wajah hidup dari 4 kepala ekspresi (01 modular melirik + telinga
08/09, 02 senyum, 03 tertawa, 04 kaget) yang berganti crossfade pendek,
kelopak kedip, blush + alis overlay; gerak natural: easing per segmen
(masuk/keluar/overshoot), antisipasi, follow-through ekor/kepala/lengan,
napas + goyangan, tatapan (kepala modular) mendahului gerakan kepala.
Kepala 05 sedih / 06 marah / 07 mengantuk tersedia tapi tidak dipakai
di 5 aksi ini; mata/mulut/alis tidak ada sebagai potongan terpisah.
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
SRC = os.path.join(REPO, "shared/characters/popo/full-rig/10_semua_potongan_master")
ASSETS = os.path.join(HERE, "assets")
os.makedirs(ASSETS, exist_ok=True)

PARTS = {  # kunci -> file potongan master
    "kepala_modular": "01_kepala_modular_senyum.png",
    "kepala_senyum": "02_kepala_senyum.png",
    "kepala_tertawa": "03_kepala_tertawa.png",
    "kepala_kaget": "04_kepala_kaget.png",
    "telinga_kiri": "08_telinga_kiri.png",
    "telinga_kanan": "09_telinga_kanan.png",
    "badan": "11_badan_depan_silinder.png",
    "tangan_kiri": "15_tangan_kiri_lurus.png",
    "tangan_kanan": "16_tangan_kanan_lurus.png",
    "kaki_kiri": "22_kaki_kiri_berdiri.png",
    "kaki_kanan": "23_kaki_kanan_berdiri.png",
    "ekor": "29_ekor_tegak.png",
}
for key, fn in PARTS.items():
    im = Image.open(os.path.join(SRC, fn)).convert("RGBA")
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    im.save(os.path.join(ASSETS, key + ".png"), optimize=True)

_next = [100]
def nid():
    _next[0] += 1
    return f"0:{_next[0]}"

WALL = "FFFFF1D6"; FLOOR = "FFF2C894"; RUG = "FFBFE3D0"; SKY = "FFBFE6F5"
GREEN = "FF7FB069"; BROWN = "FF8A5A44"; WHITE = "FFFFFFFF"; PINK = "FFFFB7C5"
CREAM = "FFFFF6E8"
S = 0.84  # skala tampil thd aset 50% (= 0.42 ukuran asli)

def fill(c): return f'<Fill name="Fill"><SolidColor colorValue="{c}" name="Color"/></Fill>'
def stroke(c=BROWN, t=5):
    return f'<Stroke thickness="{t}" cap="round" join="round" name="Stroke"><SolidColor colorValue="{c}" name="Color"/></Stroke>'
def ellipse(name, x, y, w, h, c, outline=True, rot=0, opacity=None):
    op = f' opacity="{opacity}"' if opacity is not None else ''
    return (f'<Shape x="{x}" y="{y}" rotation="{rot}"{op} name="{name}">'
            f'<Ellipse width="{w}" height="{h}" originX="0.5" originY="0.5" name="Path"/>'
            f'{fill(c)}{stroke() if outline else ""}</Shape>')
def rect(name, x, y, w, h, c, r=0, outline=False):
    return (f'<Shape x="{x}" y="{y}" name="{name}">'
            f'<Rectangle width="{w}" height="{h}" originX="0.5" originY="0.5" cornerRadiusTL="{r}" name="Path"/>'
            f'{fill(c)}{stroke() if outline else ""}</Shape>')
def line(name, x, y, x2, y2, c=BROWN, t=5):
    return (f'<Shape x="{x}" y="{y}" name="{name}"><PointsPath isClosed="false" isClockwise="true" name="Path">'
            f'<StraightVertex x="0" y="0" radius="0" name="V"/><StraightVertex x="{x2}" y="{y2}" radius="0" name="V"/>'
            f'</PointsPath>{stroke(c, t)}</Shape>')

ID = {}
for k in ["root", "body", "head", "headSenyum", "headTertawa", "headKaget",
          "headModular", "ears", "blush", "brow",
          "armL", "armR", "tail", "eyelid", "sparkle"]:
    ID[k] = nid()
ASSET_ID = {k: nid() for k in PARTS}

def img(key, name, x, y, opacity=None, id_=None, scale=S):
    op = f' opacity="{opacity}"' if opacity is not None else ''
    ida = f' id="{id_}"' if id_ else ''
    return (f'<Image x="{x}" y="{y}" scaleX="{scale}" scaleY="{scale}" originX="0.5" originY="0.5"'
            f'{op} assetId="{ASSET_ID[key]}" name="{name}"{ida}/>')

# Koordinat rakitan terverifikasi visual (kanvas 600x600, Root di 300,545).
scene = f'''<Rive version="1" kind="fragment">
  <Artboard defaultStateMachineId="0:7" styleId="0:5" viewModelId="0:40" viewModelInstanceId="0:41" width="600" height="600" name="Popo" id="0:2">
    <LayoutComponentStyle name="Artboard Style" id="0:5"/>
    <Fill name="Background"><SolidColor colorValue="{WALL}" name="Color"/></Fill>

    <Node x="300" y="545" name="Root" id="{ID['root']}">
      <Node x="12" y="-387" name="Kepala" id="{ID['head']}">
        <Node x="0" y="0" name="Alis" opacity="0.18" id="{ID['brow']}">
          {line("AlisKiri1", -54, -38, 24, -8, "FF6B4A35", 4)}
          {line("AlisKiri2", -30, -46, 24, 3, "FF6B4A35", 4)}
          {line("AlisKanan1", 18, -46, 22, -6, "FF6B4A35", 4)}
          {line("AlisKanan2", 40, -52, 20, 6, "FF6B4A35", 4)}
        </Node>
        <Node x="0" y="0" name="Blush" opacity="0.30" id="{ID['blush']}">
          {ellipse("BlushKiri", -76, 42, 44, 22, "FFFFA8B8", outline=False)}
          {ellipse("BlushKanan", 90, 40, 36, 20, "FFFFA8B8", outline=False)}
        </Node>
        <Node x="0" y="0" name="Kelopak" opacity="0" id="{ID['eyelid']}">
          {ellipse("KelopakKiri", -27, 2, 80, 104, CREAM, outline=False)}
          {ellipse("KelopakKanan", 40, -4, 64, 96, CREAM, outline=False)}
          {line("GarisKedipKiri", -57, 10, 60, 0, "FF3B2A1C", 5)}
          {line("GarisKedipKanan", 16, 4, 48, 0, "FF3B2A1C", 5)}
        </Node>
        {img("kepala_kaget", "KepalaKaget", 0, 2, opacity=0, id_=ID['headKaget'])}
        {img("kepala_tertawa", "KepalaTertawa", -3, 2, opacity=0, id_=ID['headTertawa'])}
        {img("kepala_modular", "KepalaModular", 4, 8, opacity=0, id_=ID['headModular'])}
        {img("kepala_senyum", "KepalaSenyum", 0, 0, id_=ID['headSenyum'])}
        <Node x="0" y="0" name="TelingaModular" opacity="0" id="{ID['ears']}">
          {img("telinga_kiri", "TelingaKiri", -80, -92, scale=0.78)}
          {img("telinga_kanan", "TelingaKanan", 82, -84, scale=0.78)}
        </Node>
      </Node>
      <Node x="94" y="-238" rotation="-0.10" name="LenganKanan" id="{ID['armR']}">
        {img("tangan_kanan", "TanganKanan", 0, 72)}
      </Node>
      <Node x="-84" y="-238" rotation="0.10" name="LenganKiri" id="{ID['armL']}">
        {img("tangan_kiri", "TanganKiri", 0, 72)}
      </Node>
      <Node x="5" y="-163" name="Badan" id="{ID['body']}">
        {img("badan", "BadanDepan", 0, 0)}
      </Node>
      {img("kaki_kiri", "KakiKiri", -48, -53, scale=0.80)}
      {img("kaki_kanan", "KakiKanan", 48, -53, scale=0.80)}
      <Node x="-85" y="-75" rotation="0.14" name="Ekor" id="{ID['tail']}">
        {img("ekor", "EkorTegak", -67, -38, scale=0.88)}
      </Node>
    </Node>

    <Node x="468" y="128" name="KilauBintang" opacity="0" id="{ID['sparkle']}">
      <Shape x="0" y="0" name="Bintang"><Star width="72" height="72" points="5" innerRadius="0.48" cornerRadius="6" originX="0.5" originY="0.5" name="Path"/>{fill("FFFFC94D")}{stroke(BROWN, 4)}</Shape>
      <Shape x="-58" y="42" name="BintangKecil"><Star width="40" height="40" points="5" innerRadius="0.48" cornerRadius="4" originX="0.5" originY="0.5" name="Path"/>{fill("FFFFC94D")}{stroke(BROWN, 3)}</Shape>
    </Node>

    {ellipse("Karpet", 300, 540, 430, 80, RUG, outline=False)}
    {rect("Lantai", 300, 540, 600, 130, FLOOR)}
    {line("JendelaVertikal", 92, 58, 0, 140)}
    {line("JendelaHorizontal", 30, 128, 124, 0)}
    {ellipse("Matahari", 62, 96, 42, 42, "FFFFC94D", outline=False)}
    {rect("Jendela", 92, 128, 128, 150, SKY, r=14, outline=True)}
    {ellipse("LukisanBola", 492, 112, 46, 46, PINK, outline=False)}
    {rect("Lukisan", 492, 112, 104, 82, WHITE, r=10, outline=True)}
    {ellipse("DaunTanaman1", 528, 330, 54, 86, GREEN, rot=0.5)}
    {ellipse("DaunTanaman2", 492, 318, 48, 96, GREEN, rot=-0.35)}
    {rect("PotTanaman", 510, 402, 72, 62, "FFD98A6A", r=10, outline=True)}
    {rect("Dinding", 300, 214, 600, 428, WALL)}
'''

BASE = {
    ("root", "x"): 300, ("root", "y"): 545,
    ("root", "scaleX"): 1, ("root", "scaleY"): 1,
    ("body", "scaleX"): 1, ("body", "scaleY"): 1, ("body", "rotation"): 0,
    ("head", "x"): 12, ("head", "y"): -387, ("head", "rotation"): 0,
    ("head", "scaleX"): 1, ("head", "scaleY"): 1,
    ("armL", "rotation"): 0.10, ("armR", "rotation"): -0.10,
    ("tail", "rotation"): 0.14,
    ("headSenyum", "opacity"): 1, ("headTertawa", "opacity"): 0,
    ("headKaget", "opacity"): 0, ("headModular", "opacity"): 0,
    ("ears", "opacity"): 0, ("eyelid", "opacity"): 0,
    ("blush", "opacity"): 0.30,
    ("brow", "opacity"): 0.18, ("brow", "y"): 0, ("brow", "rotation"): 0,
    ("sparkle", "opacity"): 0, ("sparkle", "rotation"): 0,
    ("sparkle", "scaleX"): 1, ("sparkle", "scaleY"): 1,
}
# Easing per segmen: titik (frame, nilai[, easing]) — easing berlaku dari
# titik itu ke titik berikutnya. 'back' = overshoot kecil untuk settle.
EASE = {
    "io": (0.42, 0, 0.58, 1),      # masuk-keluar halus
    "out": (0, 0, 0.58, 1),        # cepat lalu melambat (gerak utama)
    "in": (0.42, 0, 1, 1),         # lambat lalu cepat (jatuh/antisipasi)
    "back": (0.34, 1.45, 0.64, 1),  # overshoot, follow-through
    "snap": (0.2, 0.9, 0.3, 1.15),  # pop cepat (kaget/kedip)
}
def anim(name, dur, tracks):
    full = {k: [(0, v), (dur, v)] for k, v in BASE.items()}
    full.update(tracks)
    aid = nid()
    out = [f'<LinearAnimation loopValue="loop" duration="{dur}" fps="60" name="{name}" id="{aid}">']
    for (obj, prop), pts in full.items():
        out.append(f'<KeyedObject objectId="{ID[obj]}"><KeyedProperty property="{prop}">')
        for pt in pts:
            f, v = pt[0], pt[1]
            x1, y1, x2, y2 = EASE[pt[2] if len(pt) > 2 else "io"]
            out.append(f'<KeyFrameDouble value="{v}" frame="{f}" interpolationType="cubic">'
                       f'<CubicEaseInterpolator x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/></KeyFrameDouble>')
        out.append('</KeyedProperty></KeyedObject>')
    out.append('</LinearAnimation>')
    return aid, "\n".join(out)

def face(dur, spans):
    """Track opacity 4 kepala + telinga modular. spans: (kepala, f_mulai,
    f_selesai_masuk, f_mulai_keluar, f_selesai_keluar); di luar span wajah
    kembali senyum. Nilai ditahan sampai f_mulai, crossfade 6-8 frame."""
    heads = ["headSenyum", "headTertawa", "headKaget", "headModular"]
    pts = {h: [(0, 1 if h == "headSenyum" else 0)] for h in heads}
    ear = [(0, 0)]
    cur = "headSenyum"
    for head, fi0, fi1, fo0, fo1 in spans:
        for h in heads:
            pts[h] += [(fi0, 1 if h == cur else 0, "io"),
                       (fi1, 1 if h == head else 0, "io"),
                       (fo0, 1 if h == head else 0, "io"),
                       (fo1, 1 if h == "headSenyum" else 0, "io")]
        ear += [(fi0, 1 if cur == "headModular" else 0, "io"),
                (fi1, 1 if head == "headModular" else 0, "io"),
                (fo0, 1 if head == "headModular" else 0, "io"),
                (fo1, 0, "io")]
        cur = "headSenyum"
    out = {}
    for h in heads:
        ded = {}
        for pt in sorted(pts[h]) + [(dur, 1 if h == "headSenyum" else 0)]:
            ded[pt[0]] = pt
        out[(h, "opacity")] = [ded[f] for f in sorted(ded)]
    ded = {}
    for pt in sorted(ear) + [(dur, 0)]:
        ded[pt[0]] = pt
    out[("ears", "opacity")] = [ded[f] for f in sorted(ded)]
    return out

def blink(*starts):
    pts = [(0, 0)]
    for s in starts:  # tutup 3f, tahan 2f, buka 4f — kedip natural
        pts += [(s, 0, "snap"), (s + 3, 1, "io"), (s + 5, 1, "out"), (s + 9, 0, "io")]
    return pts

ANIMS = []
# --- Idle 4 detik: napas, melirik (tatapan mendahului kepala), kedip ganda
t = face(240, [("headModular", 74, 82, 128, 136)])
t.update({
    ("root", "y"): [(0, 545, "io"), (52, 541.5, "io"), (108, 545, "io"),
                    (164, 541.5, "io"), (240, 545)],
    ("root", "x"): [(0, 300, "io"), (86, 303, "io"), (150, 298, "io"), (240, 300)],
    ("body", "scaleY"): [(0, 1, "io"), (52, 1.022, "io"), (108, 1, "io"),
                         (164, 1.022, "io"), (240, 1)],
    ("body", "scaleX"): [(0, 1, "io"), (52, 0.991, "io"), (108, 1, "io"),
                         (164, 0.991, "io"), (240, 1)],
    ("body", "rotation"): [(0, 0, "io"), (86, 0.018, "io"), (150, -0.014, "io"), (240, 0)],
    ("head", "y"): [(0, -387, "io"), (56, -390.5, "io"), (112, -387, "io"),
                    (168, -390.5, "io"), (240, -387)],
    # kepala menyusul tatapan modular (~14f sesudah mata melirik)
    ("head", "x"): [(0, 12, "io"), (82, 12, "out"), (98, 19, "io"),
                    (136, 17, "io"), (154, 12, "io"), (240, 12)],
    ("head", "rotation"): [(0, 0, "io"), (40, 0.035, "io"), (82, 0.02, "out"),
                           (100, 0.085, "io"), (140, 0.05, "io"), (176, -0.03, "io"),
                           (240, 0)],
    ("brow", "y"): [(0, 0, "io"), (74, 0, "out"), (88, -5, "io"), (132, -4, "io"),
                    (148, 0, "io"), (240, 0)],
    ("blush", "opacity"): [(0, 0.30, "io"), (96, 0.42, "io"), (160, 0.30, "io"), (240, 0.30)],
    ("tail", "rotation"): [(0, 0.14, "io"), (38, 0.31, "io"), (84, 0.03, "io"),
                           (132, 0.28, "io"), (186, 0.05, "io"), (240, 0.14)],
    ("eyelid", "opacity"): blink(48, 196, 210) + [(240, 0)],
    ("armL", "rotation"): [(0, 0.10, "io"), (56, 0.175, "io"), (112, 0.10, "io"),
                           (168, 0.175, "io"), (240, 0.10)],
    ("armR", "rotation"): [(0, -0.10, "io"), (56, -0.175, "io"), (112, -0.10, "io"),
                           (168, -0.175, "io"), (240, -0.10)],
})
ANIMS.append(anim("Idle", 240, t))

# --- Melambai: antisipasi, angkat overshoot, lambai meluruh, wajah tertawa
t = face(150, [("headTertawa", 22, 30, 82, 90), ("headTertawa", 98, 106, 132, 140)])
t.update({
    ("root", "y"): [(0, 545, "in"), (12, 550, "out"), (30, 538, "io"), (52, 544, "io"),
                    (74, 539, "io"), (96, 544, "io"), (118, 540, "io"), (150, 545)],
    ("root", "scaleY"): [(0, 1, "in"), (12, 0.965, "out"), (30, 1.03, "io"),
                         (52, 0.99, "io"), (74, 1.02, "io"), (118, 1.01, "io"), (150, 1)],
    ("body", "scaleY"): [(0, 1, "io"), (40, 1.02, "io"), (90, 1.0, "io"), (150, 1)],
    ("armR", "rotation"): [(0, -0.10, "in"), (12, 0.28, "out"), (30, -2.72, "back"),
                           (44, -2.38, "io"), (58, -2.68, "io"), (72, -2.42, "io"),
                           (86, -2.62, "io"), (100, -2.46, "io"), (114, -2.56, "io"),
                           (128, -2.44, "in"), (150, -0.10)],
    ("armL", "rotation"): [(0, 0.10, "io"), (30, 0.42, "io"), (74, 0.30, "io"),
                           (118, 0.40, "io"), (150, 0.10)],
    ("head", "rotation"): [(0, 0, "in"), (12, 0.05, "out"), (36, -0.10, "io"),
                           (62, -0.04, "io"), (88, -0.09, "io"), (118, -0.05, "io"),
                           (150, 0)],
    ("head", "y"): [(0, -387, "in"), (12, -382, "out"), (34, -394, "io"),
                    (74, -390, "io"), (118, -392, "io"), (150, -387)],
    ("brow", "y"): [(0, 0, "out"), (30, -7, "io"), (90, -5, "io"), (140, 0, "io"), (150, 0)],
    ("blush", "opacity"): [(0, 0.30, "out"), (34, 0.62, "io"), (110, 0.55, "io"), (150, 0.30)],
    ("tail", "rotation"): [(0, 0.14, "io"), (26, 0.40, "io"), (52, 0.0, "io"),
                           (80, 0.38, "io"), (108, 0.02, "io"), (150, 0.14)],
    ("eyelid", "opacity"): blink(64) + [(150, 0)],
})
ANIMS.append(anim("Melambai", 150, t))

# --- Presentasi: melirik ke bintang dulu, lalu bicara (mulut buka-tutup)
t = face(180, [("headModular", 18, 26, 66, 74), ("headModular", 92, 99, 112, 119),
               ("headModular", 132, 139, 154, 161)])
t.update({
    ("root", "x"): [(0, 300, "in"), (14, 295, "out"), (34, 306, "io"),
                    (110, 304, "io"), (180, 300)],
    ("root", "y"): [(0, 545, "io"), (50, 541, "io"), (104, 545, "io"),
                    (150, 542, "io"), (180, 545)],
    ("body", "scaleY"): [(0, 1, "io"), (54, 1.02, "io"), (110, 1, "io"), (180, 1)],
    ("body", "rotation"): [(0, 0, "in"), (14, -0.03, "out"), (38, 0.035, "io"),
                           (120, 0.02, "io"), (180, 0)],
    ("armR", "rotation"): [(0, -0.10, "in"), (14, 0.22, "out"), (34, -1.62, "back"),
                           (52, -1.44, "io"), (84, -1.54, "io"), (116, -1.46, "io"),
                           (148, -1.52, "in"), (180, -0.10)],
    ("armL", "rotation"): [(0, 0.10, "io"), (34, 0.62, "back"), (80, 0.50, "io"),
                           (130, 0.58, "io"), (180, 0.10)],
    # kepala menyusul arah tatapan/bintang
    ("head", "x"): [(0, 12, "io"), (26, 13, "out"), (44, 21, "io"),
                    (120, 19, "io"), (180, 12)],
    ("head", "rotation"): [(0, 0, "io"), (26, 0.02, "out"), (46, 0.09, "io"),
                           (86, 0.03, "io"), (126, 0.08, "io"), (180, 0)],
    ("head", "y"): [(0, -387, "io"), (46, -392, "io"), (100, -389, "io"), (180, -387)],
    ("brow", "y"): [(0, 0, "out"), (30, -8, "io"), (80, -5, "io"), (124, -8, "io"),
                    (168, 0, "io"), (180, 0)],
    ("blush", "opacity"): [(0, 0.30, "io"), (50, 0.48, "io"), (140, 0.44, "io"), (180, 0.30)],
    ("sparkle", "opacity"): [(0, 0, "io"), (26, 0, "snap"), (34, 1, "io"),
                             (156, 1, "io"), (172, 0, "io"), (180, 0)],
    ("sparkle", "rotation"): [(0, 0, "io"), (180, 1.1)],
    ("sparkle", "scaleX"): [(0, 0.4, "back"), (40, 1.15, "io"), (78, 0.88, "io"),
                            (118, 1.08, "io"), (156, 0.9, "io"), (180, 0.4)],
    ("sparkle", "scaleY"): [(0, 0.4, "back"), (40, 1.15, "io"), (78, 0.88, "io"),
                            (118, 1.08, "io"), (156, 0.9, "io"), (180, 0.4)],
    ("tail", "rotation"): [(0, 0.14, "io"), (44, 0.32, "io"), (96, 0.04, "io"),
                           (148, 0.30, "io"), (180, 0.14)],
    ("eyelid", "opacity"): blink(84, 168) + [(180, 0)],
})
ANIMS.append(anim("Presentasi", 180, t))

# --- Senang: jongkok antisipasi, lompat x2, tertawa, squash-stretch
t = face(150, [("headTertawa", 12, 20, 126, 134)])
t.update({
    ("root", "y"): [(0, 545, "in"), (14, 553, "out"), (34, 516, "in"), (52, 545, "out"),
                    (66, 552, "out"), (84, 522, "in"), (100, 545, "io"), (150, 545)],
    ("root", "scaleY"): [(0, 1, "in"), (14, 0.93, "out"), (34, 1.06, "io"),
                         (52, 0.94, "out"), (66, 0.95, "out"), (84, 1.05, "io"),
                         (100, 0.96, "io"), (118, 1.01, "io"), (150, 1)],
    ("root", "scaleX"): [(0, 1, "in"), (14, 1.05, "out"), (34, 0.96, "io"),
                         (52, 1.05, "out"), (84, 0.97, "io"), (100, 1.04, "io"),
                         (150, 1)],
    ("armL", "rotation"): [(0, 0.10, "in"), (14, -0.25, "out"), (36, 2.62, "back"),
                           (54, 2.25, "io"), (70, 2.0, "out"), (86, 2.58, "back"),
                           (104, 2.30, "io"), (150, 0.10)],
    ("armR", "rotation"): [(0, -0.10, "in"), (14, 0.25, "out"), (38, -2.62, "back"),
                           (56, -2.25, "io"), (72, -2.0, "out"), (88, -2.58, "back"),
                           (106, -2.30, "io"), (150, -0.10)],
    ("head", "rotation"): [(0, 0, "io"), (20, -0.08, "io"), (44, 0.07, "io"),
                           (68, -0.06, "io"), (94, 0.06, "io"), (122, -0.02, "io"),
                           (150, 0)],
    ("head", "y"): [(0, -387, "in"), (14, -380, "out"), (38, -392, "io"),
                    (56, -384, "io"), (88, -391, "io"), (108, -386, "io"), (150, -387)],
    ("head", "scaleY"): [(0, 1, "io"), (34, 1.04, "io"), (52, 0.96, "io"),
                         (84, 1.04, "io"), (100, 0.97, "io"), (150, 1)],
    ("brow", "y"): [(0, 0, "out"), (24, -6, "io"), (120, -5, "io"), (150, 0)],
    ("brow", "opacity"): [(0, 0.18, "io"), (24, 0.10, "io"), (126, 0.10, "io"), (150, 0.18)],
    ("blush", "opacity"): [(0, 0.30, "out"), (30, 0.72, "io"), (116, 0.66, "io"), (150, 0.30)],
    ("sparkle", "opacity"): [(0, 0, "io"), (28, 0, "snap"), (36, 1, "io"),
                             (112, 1, "io"), (128, 0, "io"), (150, 0)],
    ("sparkle", "rotation"): [(0, 0, "io"), (150, -1.0)],
    ("sparkle", "scaleX"): [(0, 0.4, "back"), (42, 1.2, "io"), (80, 0.9, "io"),
                            (116, 1.1, "io"), (150, 0.4)],
    ("sparkle", "scaleY"): [(0, 0.4, "back"), (42, 1.2, "io"), (80, 0.9, "io"),
                            (116, 1.1, "io"), (150, 0.4)],
    ("tail", "rotation"): [(0, 0.14, "io"), (30, 0.46, "io"), (56, -0.08, "io"),
                           (84, 0.44, "io"), (112, -0.04, "io"), (150, 0.14)],
    ("eyelid", "opacity"): [(0, 0), (150, 0)],
})
ANIMS.append(anim("Senang", 150, t))

# --- Kaget: tenang, antisipasi kecil, pop, gemetar, kedip pulih
t = face(120, [("headKaget", 24, 28, 78, 86)])
t.update({
    ("root", "y"): [(0, 545, "io"), (18, 543, "in"), (26, 550, "snap"), (38, 518, "in"),
                    (54, 545, "out"), (66, 536, "io"), (80, 545, "io"), (120, 545)],
    ("root", "scaleY"): [(0, 1, "io"), (26, 0.94, "snap"), (38, 1.08, "io"),
                         (54, 0.94, "io"), (66, 1.03, "io"), (82, 0.99, "io"), (120, 1)],
    ("root", "scaleX"): [(0, 1, "io"), (26, 1.04, "snap"), (38, 0.95, "io"),
                         (54, 1.05, "io"), (82, 1.0, "io"), (120, 1)],
    ("armL", "rotation"): [(0, 0.10, "io"), (26, -0.15, "snap"), (40, 2.05, "back"),
                           (58, 1.88, "io"), (78, 1.70, "io"), (100, 0.55, "io"),
                           (120, 0.10)],
    ("armR", "rotation"): [(0, -0.10, "io"), (26, 0.15, "snap"), (42, -2.05, "back"),
                           (60, -1.88, "io"), (80, -1.70, "io"), (102, -0.55, "io"),
                           (120, -0.10)],
    ("head", "y"): [(0, -387, "io"), (26, -380, "snap"), (40, -396, "io"),
                    (58, -390, "io"), (120, -387)],
    ("head", "x"): [(0, 12, "io"), (40, 12, "io"), (48, 15, "io"), (54, 9.5, "io"),
                    (60, 14, "io"), (66, 10.5, "io"), (74, 12, "io"), (120, 12)],
    ("head", "rotation"): [(0, 0, "io"), (26, 0.04, "snap"), (42, -0.07, "io"),
                           (60, 0.03, "io"), (84, -0.02, "io"), (120, 0)],
    ("head", "scaleX"): [(0, 1, "io"), (38, 1.05, "io"), (56, 0.99, "io"), (120, 1)],
    ("head", "scaleY"): [(0, 1, "io"), (38, 1.06, "io"), (56, 0.98, "io"), (120, 1)],
    ("brow", "y"): [(0, 0, "io"), (26, 2, "snap"), (36, -9, "io"), (74, -8, "io"),
                    (92, 0, "io"), (120, 0)],
    ("brow", "opacity"): [(0, 0.18, "io"), (36, 0.60, "io"), (80, 0.55, "io"), (120, 0.18)],
    ("blush", "opacity"): [(0, 0.30, "io"), (30, 0.05, "io"), (84, 0.18, "io"), (120, 0.30)],
    ("tail", "rotation"): [(0, 0.14, "io"), (26, 0.05, "snap"), (40, 0.50, "io"),
                           (64, 0.44, "io"), (96, 0.20, "io"), (120, 0.14)],
    ("eyelid", "opacity"): blink(88, 102) + [(120, 0)],
})
ANIMS.append(anim("Kaget", 120, t))

states = [nid() for _ in ANIMS]
sm = ['<StateMachine name="PopoState" id="0:7"><StateMachineLayer name="Layer 1" id="0:8">',
      '<AnyState x="80" y="-140"/><ExitState x="760" y="-140"/>',
      f'<EntryState x="80" y="0"><StateTransition stateToId="{states[0]}"/></EntryState>']
for i, (aid, _) in enumerate(ANIMS):
    sm.append(f'<AnimationState x="{200+i*130}" y="0" animationId="{aid}" reset="true" id="{states[i]}">')
    for j in range(len(ANIMS)):
        if i == j:
            continue
        sm.append(f'<StateTransition stateToId="{states[j]}" duration="180" enableEarlyExit="true">'
                  '<TransitionViewModelCondition opValue="equal">'
                  '<TransitionPropertyViewModelComparator><BindablePropertyNumber propertyValue="0">'
                  '<DataBindContext sourcePathIds="0:40-0:45" propertyKey="636"/>'
                  '</BindablePropertyNumber></TransitionPropertyViewModelComparator>'
                  f'<TransitionValueNumberComparator value="{j}"/>'
                  '</TransitionViewModelCondition></StateTransition>')
    sm.append('</AnimationState>')
sm.append('</StateMachineLayer></StateMachine>')

assets = "\n".join(
    f'  <ImageAsset file="assets/{k}.png" name="{k}" id="{ASSET_ID[k]}"/>' for k in PARTS)
doc = scene + "\n".join(sm) + "\n" + "\n".join(a for _, a in ANIMS) + f'''
  </Artboard>
{assets}
  <ViewModel defaultInstanceId="0:41" name="PopoState" id="0:40">
    <ViewModelPropertyNumber name="aksi" id="0:45"/>
    <ViewModelInstance exports="true" name="Default" id="0:41">
      <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:45"/>
    </ViewModelInstance>
  </ViewModel>
</Rive>
'''
out = os.path.join(HERE, "scene.rml")
with open(out, "w") as f:
    f.write(doc)
print("wrote", out, len(doc), "assets:", sorted(os.listdir(ASSETS)))
