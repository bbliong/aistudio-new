#!/usr/bin/env python3
"""Generate scene.rml for Popo Rive proof. Deterministic; ids allocated here."""
import math, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "scene.rml")
_next = [100]
def nid():
    _next[0] += 1
    return f"0:{_next[0]}"

CREAM="FFFFF3DF"; CREAM2="FFFFE7C4"; PATCH="FFFFD98A"; PINK="FFFFB7C5"
BROWN="FF8A5A44"; DARK="FF3B2A1C"; WHITE="FFFFFFFF"; RED="FFB84A4A"
WALL="FFFFF1D6"; FLOOR="FFF2C894"; RUG="FFBFE3D0"; SKY="FFBFE6F5"; GREEN="FF7FB069"

def fill(c): return f'<Fill name="Fill"><SolidColor colorValue="{c}" name="Color"/></Fill>'
def stroke(c=BROWN,t=5): return f'<Stroke thickness="{t}" cap="round" join="round" name="Stroke"><SolidColor colorValue="{c}" name="Color"/></Stroke>'
def ellipse(name,x,y,w,h,c,outline=True,rot=0,opacity=None,id_=None):
    idattr=f' id="{id_}"' if id_ else ''
    op=f' opacity="{opacity}"' if opacity is not None else ''
    return (f'<Shape x="{x}" y="{y}" rotation="{rot}"{op} name="{name}"{idattr}>'
            f'<Ellipse width="{w}" height="{h}" originX="0.5" originY="0.5" name="Path"/>'
            f'{fill(c)}{stroke() if outline else ""}</Shape>')
def rect(name,x,y,w,h,c,r=0,outline=False):
    return (f'<Shape x="{x}" y="{y}" name="{name}">'
            f'<Rectangle width="{w}" height="{h}" originX="0.5" originY="0.5" cornerRadiusTL="{r}" name="Path"/>'
            f'{fill(c)}{stroke() if outline else ""}</Shape>')
def path(name,x,y,verts,c,closed=True,outline=True,stroke_only=False,t=5,opacity=None,id_=None):
    idattr=f' id="{id_}"' if id_ else ''
    op=f' opacity="{opacity}"' if opacity is not None else ''
    vs=""
    for v in verts:
        if v[0]=="s":
            vs+=f'<StraightVertex x="{v[1]}" y="{v[2]}" radius="{v[3] if len(v)>3 else 0}" name="V"/>'
        elif v[0]=="m":
            vs+=f'<CubicMirroredVertex x="{v[1]}" y="{v[2]}" rotation="{v[3]}" distance="{v[4]}" name="V"/>'
    paint = stroke(c,t) if stroke_only else fill(c)+(stroke() if outline else "")
    return (f'<Shape x="{x}" y="{y}"{op} name="{name}"{idattr}>'
            f'<PointsPath isClosed="{str(closed).lower()}" isClockwise="true" name="Path">{vs}</PointsPath>{paint}</Shape>')
def line(name,x,y,x2,y2,c=BROWN,t=5):
    return path(name,x,y,[("s",0,0),("s",x2,y2)],c,closed=False,stroke_only=True,t=t)

# Animated object ids
ID={}
for k in ["root","body","head","armL","armR","tail","eyeL","eyeR","pupilL","pupilR",
          "browL","browR","mouthSmile","mouthOpen","mouthO","blush","sparkle","earL","earR","eyeHappy"]:
    ID[k]=nid()

def arm(side):
    # local: shoulder at origin, arm extends +y, paw at bottom
    s = -1 if side=="L" else 1
    fingers="".join(line(f"Jari{side}{i}",dx,128,dx*0.4,14,BROWN,4) for i,dx in enumerate([-14,0,14]))
    return (fingers
        + ellipse(f"Telapak{side}",0,118,62,56,CREAM)
        + ellipse(f"Lengan{side}",0,55,54,128,CREAM))

def eye(side,x):
    return (f'<Node x="{x}" y="-8" name="Mata{side}" id="{ID["eye"+side]}">'
        + ellipse(f"Kilau{side}",7,-12,13,18,WHITE,outline=False)
        + ellipse(f"Pupil{side}",0,2,34,46,DARK,outline=False,id_=ID["pupil"+side])
        + ellipse(f"PutihMata{side}",0,0,62,78,WHITE)
        + '</Node>')

scene = f'''<Rive version="1" kind="fragment">
  <Artboard defaultStateMachineId="0:7" styleId="0:5" viewModelId="0:40" viewModelInstanceId="0:41" width="600" height="600" name="Popo" id="0:2">
    <LayoutComponentStyle name="Artboard Style" id="0:5"/>
    <Fill name="Background"><SolidColor colorValue="{WALL}" name="Color"/></Fill>

    <Node x="300" y="478" name="Root" id="{ID['root']}">
      <Node x="0" y="-292" name="Kepala" id="{ID['head']}">
        {path("MulutO",0,52,[("m",0,-16,0,14),("m",15,0,1.5708,14),("m",0,16,3.1416,14),("m",-15,0,-1.5708,14)],RED,opacity=0,id_=ID['mouthO'])}
        <Node x="0" y="50" name="MulutTerbuka" opacity="0" id="{ID['mouthOpen']}">
          {ellipse("Lidah",0,12,34,20,PINK,outline=False)}
          {ellipse("RonggaMulut",0,0,58,48,RED)}
        </Node>
        {path("MulutSenyum",0,42,[("m",-30,-4,0.7,16),("m",0,14,0,20),("m",30,-4,-0.7,16)],BROWN,closed=False,stroke_only=True,t=6,id_=ID['mouthSmile'])}
        {ellipse("Hidung",0,28,30,20,"FFC97B63")}
        <Node x="0" y="0" name="RonaPipi" id="{ID['blush']}">
          {ellipse("PipiKiri",-78,34,44,24,PINK,outline=False,opacity=0.75)}
          {ellipse("PipiKanan",78,34,44,24,PINK,outline=False,opacity=0.75)}
        </Node>
        <Node x="0" y="0" name="MataSenang" opacity="0" id="{ID['eyeHappy']}">
          {path("MataSenangKiri",-48,-4,[("m",-26,8,0.6,14),("m",0,-12,0,18),("m",26,8,-0.6,14)],DARK,closed=False,stroke_only=True,t=7)}
          {path("MataSenangKanan",48,-4,[("m",-26,8,0.6,14),("m",0,-12,0,18),("m",26,8,-0.6,14)],DARK,closed=False,stroke_only=True,t=7)}
        </Node>
        {eye("L",-48)}
        {eye("R",48)}
        <Node x="-48" y="-58" name="AlisKiri" id="{ID['browL']}">{path("AlisKiriGaris",0,0,[("m",-24,4,0.35,12),("m",0,-5,0,16),("m",24,4,-0.35,12)],BROWN,closed=False,stroke_only=True,t=6)}</Node>
        <Node x="48" y="-58" name="AlisKanan" id="{ID['browR']}">{path("AlisKananGaris",0,0,[("m",-24,4,0.35,12),("m",0,-5,0,16),("m",24,4,-0.35,12)],BROWN,closed=False,stroke_only=True,t=6)}</Node>
        {ellipse("Jambul",0,-92,74,42,CREAM,rot=0.15)}
        {ellipse("PipiBuluKiri",-102,34,46,64,CREAM,rot=0.35)}
        {ellipse("PipiBuluKanan",102,34,46,64,CREAM,rot=-0.35)}
        {ellipse("Wajah",0,0,232,202,CREAM)}
        <Node x="-82" y="-78" rotation="-0.28" name="KupingKiri" id="{ID['earL']}">
          {path("KupingDalamKiri",0,-28,[("s",-26,34,14),("s",0,-58,16),("s",28,34,14)],PINK)}
          {path("KupingLuarKiri",0,-30,[("s",-44,52,18),("s",-4,-86,18),("s",46,52,18)],CREAM)}
        </Node>
        <Node x="82" y="-78" rotation="0.28" name="KupingKanan" id="{ID['earR']}">
          {path("KupingDalamKanan",0,-28,[("s",-28,34,14),("s",0,-58,16),("s",26,34,14)],PINK)}
          {path("KupingLuarKanan",0,-30,[("s",-46,52,18),("s",4,-86,18),("s",44,52,18)],CREAM)}
        </Node>
      </Node>

      <Node x="88" y="-168" rotation="-0.45" name="LenganKanan" id="{ID['armR']}">{arm("R")}</Node>
      <Node x="-88" y="-168" rotation="0.45" name="LenganKiri" id="{ID['armL']}">{arm("L")}</Node>

      <Node x="0" y="-112" name="Badan" id="{ID['body']}">
        {ellipse("BercakDada",0,-18,96,128,PATCH,outline=False)}
        {ellipse("BadanUtama",0,0,196,238,CREAM)}
      </Node>
      {line("JariKakiKiri1",-58,-16,0,12,BROWN,4)}
      {line("JariKakiKiri2",-34,-16,0,12,BROWN,4)}
      {line("JariKakiKanan1",34,-16,0,12,BROWN,4)}
      {line("JariKakiKanan2",58,-16,0,12,BROWN,4)}
      {ellipse("KakiKiri",-52,-8,86,42,CREAM)}
      {ellipse("KakiKanan",52,-8,86,42,CREAM)}
      <Node x="-92" y="-52" rotation="0.7" name="Ekor" id="{ID['tail']}">
        {ellipse("UjungEkor",0,58,74,86,CREAM2)}
        {ellipse("EkorUtama",0,20,66,150,CREAM)}
      </Node>
    </Node>

    <Node x="492" y="150" name="KilauBintang" opacity="0" id="{ID['sparkle']}">
      <Shape x="0" y="0" name="Bintang"><Star width="72" height="72" points="5" innerRadius="0.48" cornerRadius="6" originX="0.5" originY="0.5" name="Path"/>{fill("FFFFC94D")}{stroke(BROWN,4)}</Shape>
      <Shape x="-58" y="42" name="BintangKecil"><Star width="40" height="40" points="5" innerRadius="0.48" cornerRadius="4" originX="0.5" originY="0.5" name="Path"/>{fill("FFFFC94D")}{stroke(BROWN,3)}</Shape>
    </Node>

    {ellipse("Karpet",300,512,420,86,RUG,outline=False)}
    {rect("Lantai",300,522,600,156,FLOOR)}
    {line("JendelaVertikal",92,58,0,140,BROWN,5)}
    {line("JendelaHorizontal",30,128,124,0,BROWN,5)}
    {ellipse("Matahari",62,96,42,42,"FFFFC94D",outline=False)}
    {rect("Jendela",92,128,128,150,SKY,r=14,outline=True)}
    {ellipse("LukisanBola",492,112,46,46,PINK,outline=False)}
    {rect("Lukisan",492,112,104,82,WHITE,r=10,outline=True)}
    {ellipse("DaunTanaman1",528,330,54,86,GREEN,rot=0.5)}
    {ellipse("DaunTanaman2",492,318,48,96,GREEN,rot=-0.35)}
    {rect("PotTanaman",510,402,72,62,"FFD98A6A",r=10,outline=True)}
    {rect("Dinding",300,214,600,428,WALL)}
'''

# --- animations ---
BASE = {
 ("root","y"):478,("root","scaleX"):1,("root","scaleY"):1,
 ("body","scaleX"):1,("body","scaleY"):1,
 ("head","x"):0,("head","y"):-292,("head","rotation"):0,
 ("armL","rotation"):0.45,("armR","rotation"):-0.45,("tail","rotation"):0.7,
 ("eyeL","scaleY"):1,("eyeR","scaleY"):1,("eyeL","opacity"):1,("eyeR","opacity"):1,
 ("pupilL","scaleX"):1,("pupilL","scaleY"):1,("pupilR","scaleX"):1,("pupilR","scaleY"):1,
 ("browL","y"):-58,("browR","y"):-58,
 ("mouthSmile","opacity"):1,("mouthOpen","opacity"):0,("mouthOpen","scaleY"):1,("mouthO","opacity"):0,
 ("blush","scaleX"):1,("blush","scaleY"):1,
 ("sparkle","opacity"):0,("sparkle","rotation"):0,("sparkle","scaleX"):1,("sparkle","scaleY"):1,
 ("earL","rotation"):-0.28,("earR","rotation"):0.28,("eyeHappy","opacity"):0,
}
def anim(name,dur,tracks):
    full={}
    for k,v in BASE.items():
        full[k]=[(0,v),(dur,v)]
    for k,pts in tracks.items():
        full[k]=pts
    out=[f'<LinearAnimation loopValue="loop" duration="{dur}" fps="60" name="{name}" id="{nid()}">']
    aid=out[0].split('id="')[1].split('"')[0]
    for (obj,prop),pts in full.items():
        out.append(f'<KeyedObject objectId="{ID[obj]}"><KeyedProperty property="{prop}">')
        for f,v in pts:
            out.append(f'<KeyFrameDouble value="{v}" frame="{f}" interpolationType="cubic">'
                       '<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/></KeyFrameDouble>')
        out.append('</KeyedProperty></KeyedObject>')
    out.append('</LinearAnimation>')
    return aid,"\n".join(out)

ANIMS=[]
ANIMS.append(anim("Idle",180,{
 ("root","y"):[(0,478),(60,474),(120,478),(180,478)],
 ("body","scaleY"):[(0,1),(60,1.025),(120,1),(180,1)],
 ("body","scaleX"):[(0,1),(60,0.99),(120,1),(180,1)],
 ("head","y"):[(0,-292),(60,-296),(120,-292),(180,-292)],
 ("tail","rotation"):[(0,0.7),(45,0.88),(90,0.62),(135,0.84),(180,0.7)],
 ("eyeL","scaleY"):[(0,1),(78,1),(84,0.08),(90,1),(180,1)],
 ("eyeR","scaleY"):[(0,1),(78,1),(84,0.08),(90,1),(180,1)],
 ("armL","rotation"):[(0,0.45),(60,0.52),(120,0.45),(180,0.45)],
 ("armR","rotation"):[(0,-0.45),(60,-0.52),(120,-0.45),(180,-0.45)],
 ("earL","rotation"):[(0,-0.28),(90,-0.34),(180,-0.28)],
 ("earR","rotation"):[(0,0.28),(90,0.34),(180,0.28)],
}))
ANIMS.append(anim("Melambai",120,{
 ("armR","rotation"):[(0,-0.45),(18,-2.55),(36,-2.05),(54,-2.55),(72,-2.05),(90,-2.55),(108,-2.2),(120,-0.45)],
 ("head","rotation"):[(0,0),(30,-0.07),(60,0.05),(90,-0.05),(120,0)],
 ("root","y"):[(0,478),(30,472),(60,478),(90,472),(120,478)],
 ("mouthSmile","opacity"):[(0,1),(12,0),(108,0),(120,1)],
 ("mouthOpen","opacity"):[(0,0),(12,1),(108,1),(120,0)],
 ("eyeL","scaleY"):[(0,1),(55,1),(60,0.1),(65,1),(120,1)],
 ("eyeR","scaleY"):[(0,1),(55,1),(60,0.1),(65,1),(120,1)],
 ("tail","rotation"):[(0,0.7),(30,0.95),(60,0.6),(90,0.95),(120,0.7)],
}))
ANIMS.append(anim("Presentasi",150,{
 ("armR","rotation"):[(0,-0.45),(24,-1.42),(60,-1.32),(96,-1.46),(126,-1.36),(150,-0.45)],
 ("armL","rotation"):[(0,0.45),(24,0.95),(75,0.85),(126,0.95),(150,0.45)],
 ("head","x"):[(0,0),(30,8),(75,4),(120,8),(150,0)],
 ("head","rotation"):[(0,0),(30,0.06),(90,-0.03),(150,0)],
 ("mouthSmile","opacity"):[(0,1),(16,0),(134,0),(150,1)],
 ("mouthOpen","opacity"):[(0,0),(16,1),(134,1),(150,0)],
 ("mouthOpen","scaleY"):[(0,1),(30,0.55),(45,1.05),(60,0.6),(75,1),(90,0.55),(105,1.05),(120,0.7),(150,1)],
 ("sparkle","opacity"):[(0,0),(30,1),(120,1),(150,0)],
 ("sparkle","rotation"):[(0,0),(150,0.9)],
 ("sparkle","scaleX"):[(0,0.6),(45,1.1),(90,0.85),(150,0.6)],
 ("sparkle","scaleY"):[(0,0.6),(45,1.1),(90,0.85),(150,0.6)],
 ("eyeL","scaleY"):[(0,1),(68,1),(73,0.1),(78,1),(150,1)],
 ("eyeR","scaleY"):[(0,1),(68,1),(73,0.1),(78,1),(150,1)],
}))
ANIMS.append(anim("Senang",120,{
 ("root","y"):[(0,478),(24,448),(44,478),(68,452),(88,478),(120,478)],
 ("root","scaleY"):[(0,1),(20,1.04),(44,0.96),(64,1.04),(88,0.97),(120,1)],
 ("armL","rotation"):[(0,0.45),(24,2.45),(44,2.1),(68,2.5),(92,2.15),(120,0.45)],
 ("armR","rotation"):[(0,-0.45),(24,-2.45),(44,-2.1),(68,-2.5),(92,-2.15),(120,-0.45)],
 ("eyeL","opacity"):[(0,1),(14,0),(106,0),(120,1)],
 ("eyeR","opacity"):[(0,1),(14,0),(106,0),(120,1)],
 ("eyeHappy","opacity"):[(0,0),(14,1),(106,1),(120,0)],
 ("mouthSmile","opacity"):[(0,1),(14,0),(106,0),(120,1)],
 ("mouthOpen","opacity"):[(0,0),(14,1),(106,1),(120,0)],
 ("blush","scaleX"):[(0,1),(30,1.25),(90,1.25),(120,1)],
 ("blush","scaleY"):[(0,1),(30,1.2),(90,1.2),(120,1)],
 ("sparkle","opacity"):[(0,0),(24,1),(96,1),(120,0)],
 ("sparkle","rotation"):[(0,0),(120,-0.8)],
 ("tail","rotation"):[(0,0.7),(30,1.0),(60,0.5),(90,1.0),(120,0.7)],
}))
ANIMS.append(anim("Kaget",100,{
 ("root","y"):[(0,478),(14,452),(30,478),(46,466),(62,478),(100,478)],
 ("root","scaleY"):[(0,1),(12,1.06),(30,0.95),(46,1.02),(62,1),(100,1)],
 ("armL","rotation"):[(0,0.45),(14,2.2),(40,2.0),(70,1.7),(100,0.45)],
 ("armR","rotation"):[(0,-0.45),(14,-2.2),(40,-2.0),(70,-1.7),(100,-0.45)],
 ("pupilL","scaleX"):[(0,1),(14,0.55),(70,0.6),(100,1)],
 ("pupilL","scaleY"):[(0,1),(14,0.55),(70,0.6),(100,1)],
 ("pupilR","scaleX"):[(0,1),(14,0.55),(70,0.6),(100,1)],
 ("pupilR","scaleY"):[(0,1),(14,0.55),(70,0.6),(100,1)],
 ("browL","y"):[(0,-58),(14,-72),(70,-70),(100,-58)],
 ("browR","y"):[(0,-58),(14,-72),(70,-70),(100,-58)],
 ("mouthSmile","opacity"):[(0,1),(10,0),(88,0),(100,1)],
 ("mouthO","opacity"):[(0,0),(10,1),(88,1),(100,0)],
 ("earL","rotation"):[(0,-0.28),(14,-0.55),(70,-0.45),(100,-0.28)],
 ("earR","rotation"):[(0,0.28),(14,0.55),(70,0.45),(100,0.28)],
 ("head","y"):[(0,-292),(14,-302),(40,-294),(100,-292)],
}))

# state machine: aksi 0..4, each state -> others on aksi==target
states=[nid() for _ in ANIMS]
sm=['<StateMachine name="PopoState" id="0:7"><StateMachineLayer name="Layer 1" id="0:8">',
    '<AnyState x="80" y="-140"/><ExitState x="760" y="-140"/>',
    f'<EntryState x="80" y="0"><StateTransition stateToId="{states[0]}"/></EntryState>']
for i,(aid,_) in enumerate(ANIMS):
    sm.append(f'<AnimationState x="{200+i*130}" y="0" animationId="{aid}" reset="true" id="{states[i]}">')
    for j in range(len(ANIMS)):
        if i==j: continue
        sm.append(f'<StateTransition stateToId="{states[j]}" duration="180" enableEarlyExit="true">'
                  '<TransitionViewModelCondition opValue="equal">'
                  '<TransitionPropertyViewModelComparator><BindablePropertyNumber propertyValue="0">'
                  '<DataBindContext sourcePathIds="0:40-0:45" propertyKey="636"/>'
                  '</BindablePropertyNumber></TransitionPropertyViewModelComparator>'
                  f'<TransitionValueNumberComparator value="{j}"/>'
                  '</TransitionViewModelCondition></StateTransition>')
    sm.append('</AnimationState>')
sm.append('</StateMachineLayer></StateMachine>')

doc = scene + "\n".join(sm) + "\n" + "\n".join(a for _,a in ANIMS) + '''
  </Artboard>
  <ViewModel defaultInstanceId="0:41" name="PopoState" id="0:40">
    <ViewModelPropertyNumber name="aksi" id="0:45"/>
    <ViewModelInstance exports="true" name="Default" id="0:41">
      <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="0:45"/>
    </ViewModelInstance>
  </ViewModel>
</Rive>
'''
with open(OUT,"w") as f: f.write(doc)
print("wrote",OUT,len(doc))
