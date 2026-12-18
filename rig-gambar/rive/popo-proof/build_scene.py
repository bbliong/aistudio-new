#!/usr/bin/env python3
"""Generate scene.rml Popo Rive proof v2.

Desain BUKAN digambar ulang: potongan rig resmi Popo dari
shared/characters/popo/full-rig/10_semua_potongan_master/ dipakai apa
adanya sebagai ImageAsset Rive, dirakit + dianimasikan transform-nya.
Aset disalin 50% ke assets/ (tampilan 0.42x ukuran asli, cukup retina).
"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
SRC = os.path.join(REPO, "shared/characters/popo/full-rig/10_semua_potongan_master")
ASSETS = os.path.join(HERE, "assets")
os.makedirs(ASSETS, exist_ok=True)

PARTS = {  # kunci -> file potongan master
    "kepala_senyum": "02_kepala_senyum.png",
    "kepala_tertawa": "03_kepala_tertawa.png",
    "kepala_kaget": "04_kepala_kaget.png",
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
        <Node x="0" y="0" name="Kelopak" opacity="0" id="{ID['eyelid']}">
          {ellipse("KelopakKiri", -27, -4, 74, 94, CREAM, outline=False)}
          {ellipse("KelopakKanan", 40, -10, 58, 86, CREAM, outline=False)}
          {line("GarisKedipKiri", -55, 8, 56, 0, "FF3B2A1C", 5)}
          {line("GarisKedipKanan", 18, 2, 44, 0, "FF3B2A1C", 5)}
        </Node>
        {img("kepala_kaget", "KepalaKaget", 0, 2, opacity=0, id_=ID['headKaget'])}
        {img("kepala_tertawa", "KepalaTertawa", -3, 2, opacity=0, id_=ID['headTertawa'])}
        {img("kepala_senyum", "KepalaSenyum", 0, 0, id_=ID['headSenyum'])}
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
    ("root", "y"): 545, ("root", "scaleX"): 1, ("root", "scaleY"): 1,
    ("body", "scaleX"): 1, ("body", "scaleY"): 1,
    ("head", "x"): 12, ("head", "y"): -387, ("head", "rotation"): 0,
    ("armL", "rotation"): 0.10, ("armR", "rotation"): -0.10,
    ("tail", "rotation"): 0.14,
    ("headSenyum", "opacity"): 1, ("headTertawa", "opacity"): 0,
    ("headKaget", "opacity"): 0, ("eyelid", "opacity"): 0,
    ("sparkle", "opacity"): 0, ("sparkle", "rotation"): 0,
    ("sparkle", "scaleX"): 1, ("sparkle", "scaleY"): 1,
}
def anim(name, dur, tracks):
    full = {k: [(0, v), (dur, v)] for k, v in BASE.items()}
    full.update(tracks)
    aid = nid()
    out = [f'<LinearAnimation loopValue="loop" duration="{dur}" fps="60" name="{name}" id="{aid}">']
    for (obj, prop), pts in full.items():
        out.append(f'<KeyedObject objectId="{ID[obj]}"><KeyedProperty property="{prop}">')
        for f, v in pts:
            out.append(f'<KeyFrameDouble value="{v}" frame="{f}" interpolationType="cubic">'
                       '<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>')
        out.append('</KeyedProperty></KeyedObject>')
    out.append('</LinearAnimation>')
    return aid, "\n".join(out)

ANIMS = []
ANIMS.append(anim("Idle", 180, {
    ("root", "y"): [(0, 545), (60, 541), (120, 545), (180, 545)],
    ("body", "scaleY"): [(0, 1), (60, 1.02), (120, 1), (180, 1)],
    ("body", "scaleX"): [(0, 1), (60, 0.992), (120, 1), (180, 1)],
    ("head", "y"): [(0, -387), (60, -391), (120, -387), (180, -387)],
    ("head", "rotation"): [(0, 0), (60, 0.03), (120, -0.02), (180, 0)],
    ("tail", "rotation"): [(0, 0.14), (45, 0.30), (90, 0.02), (135, 0.26), (180, 0.14)],
    ("eyelid", "opacity"): [(0, 0), (80, 0), (84, 1), (90, 1), (94, 0), (180, 0)],
    ("armL", "rotation"): [(0, 0.10), (60, 0.17), (120, 0.10), (180, 0.10)],
    ("armR", "rotation"): [(0, -0.10), (60, -0.17), (120, -0.10), (180, -0.10)],
}))
ANIMS.append(anim("Melambai", 120, {
    ("armR", "rotation"): [(0, -0.10), (18, -2.55), (36, -2.10), (54, -2.55),
                            (72, -2.10), (90, -2.55), (108, -2.30), (120, -0.10)],
    ("head", "rotation"): [(0, 0), (30, -0.07), (60, 0.05), (90, -0.05), (120, 0)],
    ("root", "y"): [(0, 545), (30, 539), (60, 545), (90, 539), (120, 545)],
    ("eyelid", "opacity"): [(0, 0), (56, 0), (60, 1), (65, 1), (69, 0), (120, 0)],
    ("tail", "rotation"): [(0, 0.14), (30, 0.36), (60, 0.02), (90, 0.36), (120, 0.14)],
}))
ANIMS.append(anim("Presentasi", 150, {
    ("armR", "rotation"): [(0, -0.10), (24, -1.45), (60, -1.35), (96, -1.50),
                            (126, -1.40), (150, -0.10)],
    ("armL", "rotation"): [(0, 0.10), (24, 0.55), (75, 0.45), (126, 0.55), (150, 0.10)],
    ("head", "x"): [(0, 12), (30, 20), (75, 16), (120, 20), (150, 12)],
    ("head", "rotation"): [(0, 0), (30, 0.06), (90, -0.03), (150, 0)],
    ("sparkle", "opacity"): [(0, 0), (30, 1), (120, 1), (150, 0)],
    ("sparkle", "rotation"): [(0, 0), (150, 0.9)],
    ("sparkle", "scaleX"): [(0, 0.6), (45, 1.1), (90, 0.85), (150, 0.6)],
    ("sparkle", "scaleY"): [(0, 0.6), (45, 1.1), (90, 0.85), (150, 0.6)],
    ("eyelid", "opacity"): [(0, 0), (70, 0), (74, 1), (79, 1), (83, 0), (150, 0)],
    ("tail", "rotation"): [(0, 0.14), (50, 0.30), (100, 0.04), (150, 0.14)],
}))
ANIMS.append(anim("Senang", 120, {
    ("root", "y"): [(0, 545), (24, 508), (44, 545), (68, 514), (88, 545), (120, 545)],
    ("root", "scaleY"): [(0, 1), (20, 1.04), (44, 0.96), (64, 1.04), (88, 0.97), (120, 1)],
    ("armL", "rotation"): [(0, 0.10), (24, 2.45), (44, 2.10), (68, 2.50), (92, 2.15), (120, 0.10)],
    ("armR", "rotation"): [(0, -0.10), (24, -2.45), (44, -2.10), (68, -2.50), (92, -2.15), (120, -0.10)],
    ("headSenyum", "opacity"): [(0, 1), (10, 0), (110, 0), (120, 1)],
    ("headTertawa", "opacity"): [(0, 0), (10, 1), (110, 1), (120, 0)],
    ("sparkle", "opacity"): [(0, 0), (24, 1), (96, 1), (120, 0)],
    ("sparkle", "rotation"): [(0, 0), (120, -0.8)],
    ("tail", "rotation"): [(0, 0.14), (30, 0.42), (60, -0.05), (90, 0.42), (120, 0.14)],
}))
ANIMS.append(anim("Kaget", 100, {
    ("root", "y"): [(0, 545), (14, 512), (30, 545), (46, 530), (62, 545), (100, 545)],
    ("root", "scaleY"): [(0, 1), (12, 1.06), (30, 0.95), (46, 1.02), (62, 1), (100, 1)],
    ("armL", "rotation"): [(0, 0.10), (14, 1.95), (40, 1.85), (70, 1.60), (100, 0.10)],
    ("armR", "rotation"): [(0, -0.10), (14, -1.95), (40, -1.85), (70, -1.60), (100, -0.10)],
    ("headSenyum", "opacity"): [(0, 1), (8, 0), (90, 0), (100, 1)],
    ("headKaget", "opacity"): [(0, 0), (8, 1), (90, 1), (100, 0)],
    ("head", "y"): [(0, -387), (14, -399), (40, -390), (100, -387)],
    ("tail", "rotation"): [(0, 0.14), (14, 0.45), (50, 0.38), (100, 0.14)],
}))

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
