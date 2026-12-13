#!/usr/bin/env python3
"""Build transparent motion-set scenes from Bluey motion patterns, performed by our rigs.
Patterns (timing/body order) are reference; no Bluey character assets are used.
"""
import json, os, copy

ROOT = os.path.expanduser("~/project/aistudio-new-naoki-test")
OUT = os.path.join(ROOT, "motion-sets")
W, H, FPS, BASE = 800, 720, 30, 650
CHARS = {
    "popo": ("Popo", "characters/popo/character-full.json", 2.0, 0.82),
    "poncat": ("Poncat", "characters/poncat/character-full.json", 1.9, 0.95),
    "belang": ("Belang", "characters/belang/character-full.json", 1.9, 0.90),
    "bobol": ("Bobol", "characters/bobol/character-full.json", 2.0, 0.85),
}

def kf(t, x=400, y=BASE, view="right", s=1.0):
    x=max(235,min(565,x))
    return {"t": round(t, 3), "x": x, "y": y, "scale": s, "view": view}

def actor(char, dur, path, choreo=None, expr=None, brows=None, triggers=None, gaze=None, pose=None):
    label, path_char, scale, stride = CHARS[char]
    for k in path:
        k["scale"] = round(scale * k.pop("s", 1.0), 3)
    a = {
        "id": char, "label": label, "character": path_char, "depth": "front",
        "accessory": None, "start": 0, "end": dur,
        "path": {"mode": "keyframes", "interpolation": "smooth", "keyframes": path},
        "choreography": {"preset": "custom", "strideWorld": stride, **(choreo or {})},
        "expressions": expr or [[1, "torso_smile"]],
        "acting": {"enabled": True, "bodyEnergy": 1.05, "eyeLeadSec": 0.10,
                   "gaze": gaze or [{"t": 0, "target": "dir", "dx": 0.5, "dy": -0.05}],
                   "brows": brows or [{"t": 0, "mood": "neutral"}],
                   "triggers": triggers or []},
    }
    if pose:
        a["poseTrack"] = pose
    return a

def trig(t, typ, amp=1.0, **kw):
    return {"t": t, "type": typ, "amp": amp, **kw}

# id, category, title, char, dur, actor-kwargs, engine-note, silhouette-ref-category or None
M = []
def add(mid, cat, title, char, dur, note, ref=None, **kw):
    M.append(dict(id=mid, cat=cat, title=title, char=char, dur=dur, note=note, ref=ref, kw=kw))

# 01 idle
add("idle-napas","01-idle","Idle napas + weight shift","popo",2.4,"weight_shift + gaze","01-idle-hidup",
    path=[kf(0,400),kf(1.2,406),kf(2.4,400)], triggers=[trig(.3,"weight_shift",.7,dir=1,attack=.2,hold=.6,release=.4),trig(1.5,"weight_shift",.7,dir=-1,attack=.2,hold=.6,release=.4)],
    expr=[[1,"torso_smile"],[38,"torso_blink"],[44,"torso_smile"]], brows=[{"t":0,"mood":"relaxed"}])
add("kedip-gaze","01-idle","Kedip + gaze shift (mata dulu)","belang",2.0,"gaze eyeLead 0.10 + torso_blink","01-idle-hidup",
    path=[kf(0,400,view="front"),kf(2,400,view="front")],
    gaze=[{"t":0,"target":"dir","dx":-0.6,"dy":0},{"t":0.7,"target":"dir","dx":0.7,"dy":-0.1,"dur":0.12},{"t":1.4,"target":"dir","dx":0,"dy":0.15,"dur":0.12}],
    expr=[[1,"torso_smile"],[20,"torso_blink"],[26,"torso_smile"],[48,"torso_blink"],[54,"torso_smile"]],
    triggers=[trig(.75,"alert_look",.7)])
add("ekor-wag","01-idle","Ekor wag excited + hop","poncat",1.8,"hop_settle + grin (tail rig follow-through)","01-idle-hidup",
    path=[kf(0,400),kf(.45,404,BASE-6),kf(.9,400),kf(1.35,404,BASE-6),kf(1.8,400)],
    expr=[[1,"torso_grin_ee"]], brows=[{"t":0,"mood":"excited"}],
    triggers=[trig(.2,"hop_settle",.9),trig(1.0,"hop_settle",.9)])
add("mengantuk","01-idle","Mengantuk kedip lambat (approx menguap)","bobol",2.2,"torso_halfblink + chest_tuck; torso_yawn belum ada","01-idle-hidup",
    path=[kf(0,400,view="front"),kf(1.1,400,BASE+8,view="front"),kf(2.2,400,view="front")],
    expr=[[1,"torso_halfblink"],[30,"torso_blink"],[48,"torso_halfblink"]],
    brows=[{"t":0,"mood":"relaxed"}], triggers=[trig(.5,"chest_tuck",.8),trig(1.5,"weight_shift",.6,dir=1,attack=.25,hold=.5,release=.4)])

# 02 locomotion
add("jalan-santai","02-jalan-lari","Jalan santai","popo",2.2,"runs sinkron path",
    path=[kf(0,180),kf(1.1,400),kf(2.2,620)], choreo={"runs":[[0,.15,2.05,2.2]]})
add("jalan-excited","02-jalan-lari","Jalan anak excited","bobol",1.8,"runs cepat + hop",
    path=[kf(0,200),kf(.9,400,BASE-8),kf(1.8,600)], choreo={"runs":[[0,.12,1.68,1.8]]},
    expr=[[1,"torso_grin_ee"]], brows=[{"t":0,"mood":"excited"}], triggers=[trig(.8,"hop_settle",.8)])
add("lari","02-jalan-lari","Lari","poncat",1.6,"runs cepat lean path",
    path=[kf(0,120),kf(.8,400,BASE-14),kf(1.6,680)], choreo={"runs":[[0,.1,1.5,1.6]]},
    expr=[[1,"torso_grin_ee"]], brows=[{"t":0,"mood":"focused"}])
add("start-lari","02-jalan-lari","Start lari (anticipation crouch)","belang",1.8,"keyframe mundur kecil lalu runs",
    path=[kf(0,300),kf(.3,282,BASE+10),kf(.55,330,BASE-8),kf(1.8,660)], choreo={"runs":[[.3,.45,1.68,1.8]]},
    brows=[{"t":0,"mood":"focused"}])
add("berhenti-skid","02-jalan-lari","Berhenti skid overshoot","poncat",1.8,"path overshoot + hop_settle",
    path=[kf(0,150),kf(1.0,520),kf(1.25,565,BASE+6),kf(1.55,545),kf(1.8,545)],
    choreo={"runs":[[0,.12,1.05,1.2]]}, expr=[[1,"torso_grin_ee"],[34,"torso_surprised"],[48,"torso_smile"]],
    triggers=[trig(1.25,"hop_settle",1.0)])
add("turnaround","02-jalan-lari","Turnaround di beat tumpuan","popo",2.0,"view flip 0.2s di pivot, volume tetap",
    path=[kf(0,220),kf(.8,400),kf(1.0,412,view="front"),kf(1.2,400,view="left"),kf(2.0,210,view="left")],
    choreo={"runs":[[0,.12,.75,.9],[1.15,1.3,1.9,2.0]]}, triggers=[trig(.95,"alert_look",.8)])
add("mengendap","02-jalan-lari","Mengendap tip-toe","bobol",2.4,"path lambat + chest_tuck",
    path=[kf(0,220,BASE+16),kf(.8,330,BASE+10),kf(1.6,450,BASE+16),kf(2.4,570,BASE+10)],
    choreo={"runs":[[0,.2,2.25,2.4]]}, brows=[{"t":0,"mood":"cheeky"}],
    triggers=[trig(.4,"chest_tuck",.8),trig(1.6,"lean_in",.7)])
add("jalan-sedih","02-jalan-lari","Jalan sedih","belang",2.4,"runs lambat + brows sad (tanpa tangis)",
    path=[kf(0,220,BASE+10),kf(1.2,400,BASE+14),kf(2.4,580,BASE+10)],
    choreo={"runs":[[0,.2,2.25,2.4]]}, expr=[[1,"torso_worried"]], brows=[{"t":0,"mood":"sad"}],
    triggers=[trig(.5,"chest_tuck",.9)])
add("jalan-bangga","02-jalan-lari","Jalan bangga","poncat",2.0,"runs + brows smug + grin",
    path=[kf(0,220,BASE-6),kf(1.0,410,BASE-12),kf(2.0,600,BASE-6)],
    choreo={"runs":[[0,.15,1.88,2.0]]}, expr=[[1,"torso_grin_ee"]], brows=[{"t":0,"mood":"smug"}])
add("mundur-waspada","02-jalan-lari","Jalan mundur waspada","popo",2.0,"path mundur + reaches defensif",
    path=[kf(0,560),kf(1.0,440,BASE+6),kf(2.0,300)], choreo={"runs":[[0,.15,1.88,2.0]],"reaches":[[.2,.4,1.7,1.9]]},
    expr=[[1,"torso_worried"]], brows=[{"t":0,"mood":"worried"}])

# 03 jump
add("lompat-senang","03-lompat","Lompat senang","bobol",1.6,"jumps 4-tuple + landings + hop_settle",
    path=[kf(0,400),kf(.35,400,BASE+14),kf(1.25,400),kf(1.6,400)],
    choreo={"jumps":[[.35,.55,.95,1.2]],"landings":[[1.2,1.3,1.42,1.55]]},
    expr=[[1,"torso_grin_ee"],[18,"torso_laugh"],[42,"torso_grin_ee"]], brows=[{"t":0,"mood":"excited"}],
    triggers=[trig(1.28,"hop_settle",.9)])
add("lompat-kaget","03-lompat","Lompat kaget","poncat",1.4,"jumps pendek + surprised",
    path=[kf(0,400),kf(.25,400),kf(1.0,400),kf(1.4,400)],
    choreo={"jumps":[[.25,.38,.62,.85]],"landings":[[.85,.93,1.05,1.2]]},
    expr=[[1,"torso_smile"],[8,"torso_surprised"],[32,"torso_worried"]], brows=[{"t":0,"mood":"neutral"},{"t":.25,"mood":"surprised","dur":.12}],
    triggers=[trig(.25,"alert_look",1.0)])
add("jatuh-duduk","03-lompat","Jatuh terduduk + freeze","popo",1.8,"jumps turun + sits + hold",
    path=[kf(0,400,BASE-120),kf(.45,400,BASE),kf(1.8,400,BASE)],
    choreo={"jumps":[[0,.08,.3,.45]],"landings":[[.45,.55,.7,.85]],"sits":[[.5,.65,1.65,1.8]]},
    expr=[[1,"torso_surprised"],[20,"torso_worried"],[45,"torso_smile"]], brows=[{"t":0,"mood":"surprised"}])
add("tumble-flop","03-lompat","Tumble flop","bobol",1.8,"tumble_flop trigger + path",
    path=[kf(0,300),kf(.6,430,BASE-40),kf(1.1,540,BASE),kf(1.8,560,BASE)],
    choreo={"jumps":[[.25,.42,.78,1.05]],"landings":[[1.05,1.16,1.3,1.45]]},
    expr=[[1,"torso_grin_ee"],[36,"torso_laugh"]], triggers=[trig(.3,"tumble_flop",1.0),trig(1.2,"hop_settle",.8)])
add("panjat-naik","03-lompat","Panjat naik (sofa_climb tanpa sofa)","belang",2.0,"sofa_climb + lounges",
    path=[kf(0,340),kf(.7,420,BASE-90),kf(1.4,480,BASE-150),kf(2.0,500,BASE-150)],
    choreo={"lounges":[[1.2,1.5,1.85,2.0,-30,-40]],"reaches":[[.2,.4,1.2,1.45]]},
    triggers=[trig(.25,"sofa_climb",1.0)], brows=[{"t":0,"mood":"focused"}])
add("bounce","03-lompat","Bounce berulang","popo",2.0,"jumps berulang (squash per aktor belum ada)",
    path=[kf(0,400),kf(2.0,400)],
    choreo={"jumps":[[.1,.25,.5,.7],[.75,.9,1.15,1.35],[1.4,1.55,1.8,1.98]],
            "landings":[[.7,.78,.88,.95],[1.35,1.43,1.53,1.6]]},
    expr=[[1,"torso_laugh"]], brows=[{"t":0,"mood":"excited"}])

# 04 sofa/sleep (pose rig Popo)
add("duduk-turun","04-sofa-tidur","Duduk turun tenggelam","belang",2.0,"sits + path y bertahap","04-duduk-rebah-sofa",
    path=[kf(0,400),kf(.6,400,BASE+18),kf(2.0,400,BASE+22)],
    choreo={"sits":[[.35,.6,2.0,2.2]]}, triggers=[trig(.65,"weight_shift",.6,dir=1,attack=.2,hold=.5,release=.4)])
add("rebah-tidur","04-sofa-tidur","Rebah tidur natural (pose rig)","popo",2.6,"pose_tidur + breath life","04-duduk-rebah-sofa",
    path=[kf(0,400,612),kf(2.6,400,612)],
    pose=[{"t":0,"pose":"pose_tidur","height":165,"lean":0,"blend":.15,"life":{"breath":1.6,"sway":.25}}],
    expr=[[1,"torso_blink"]], brows=[{"t":0,"mood":"relaxed"}])
add("geli-tidur","04-sofa-tidur","Geli saat tidur","popo",2.2,"pose_geli + shake life","04-duduk-rebah-sofa",
    path=[kf(0,400,612),kf(2.2,400,612)],
    pose=[{"t":0,"pose":"pose_tidur","height":165,"blend":.15,"life":{"breath":1.4}},
          {"t":.7,"pose":"pose_geli","height":168,"lean":-1.5,"blend":.18,"life":{"breath":1.1,"shake":1.0}},
          {"t":1.7,"pose":"pose_tidur","height":165,"blend":.18,"life":{"breath":1.5,"sway":.3}}],
    expr=[[1,"torso_blink"],[24,"torso_halfblink"],[52,"torso_blink"]])
add("terbangun","04-sofa-tidur","Terbangun bertahap ke modular","popo",2.8,"pose_bangun -> __modular__ -> sits","04-duduk-rebah-sofa",
    path=[kf(0,400,612),kf(1.6,400,630),kf(2.8,400,BASE+18)],
    pose=[{"t":0,"pose":"pose_tidur","height":165,"blend":.15,"life":{"breath":1.5}},
          {"t":.9,"pose":"pose_geli","height":168,"blend":.18,"life":{"shake":.9,"breath":1.0}},
          {"t":1.7,"pose":"pose_bangun","height":182,"blend":.2,"life":{"breath":.7,"sway":.4}},
          {"t":2.4,"pose":"__modular__","height":182,"blend":.2,"life":{}}],
    choreo={"sits":[[2.2,2.45,2.7,2.85]]},
    expr=[[1,"torso_blink"],[40,"torso_surprised"],[68,"torso_grin_ee"]],
    brows=[{"t":0,"mood":"relaxed"},{"t":1.7,"mood":"surprised","dur":.15}])
add("duduk-lemas","04-sofa-tidur","Duduk lemas sedih","belang",2.2,"sits + chest_tuck + worried","04-duduk-rebah-sofa",
    path=[kf(0,400),kf(.7,400,BASE+24),kf(2.2,400,BASE+28)],
    choreo={"sits":[[.3,.6,2.2,2.4]]}, expr=[[1,"torso_worried"]], brows=[{"t":0,"mood":"sad"}],
    triggers=[trig(.7,"chest_tuck",1.0)])
add("bangun-berdiri","04-sofa-tidur","Bangun dari duduk","bobol",2.0,"sits keluar + weight_shift + hop",
    path=[kf(0,400,BASE+24),kf(.8,415,BASE+6),kf(1.3,430,BASE-8),kf(2.0,430)],
    choreo={"sits":[[0,.05,.65,.95]]}, triggers=[trig(.75,"weight_shift",.8,dir=1,attack=.18,hold=.4,release=.35),trig(1.3,"hop_settle",.8)],
    expr=[[1,"torso_halfblink"],[36,"torso_grin_ee"]])

# 05 face
def face(mid,title,char,expr,brows,triggers=None,path=None,note="",**extra):
    add(mid,"05-reaksi-wajah",title,char,1.8,note or "ekspresi+brows+trigger","05-reaksi-wajah",
        path=path or [kf(0,400,view="front"),kf(.5,400,BASE-6,view="front"),kf(1.8,400,view="front")],
        expr=expr,brows=brows,triggers=triggers or [],**extra)
face("reaksi-kaget","Reaksi kaget + hold","poncat",[[1,"torso_smile"],[12,"torso_surprised"],[46,"torso_worried"]],
     [{"t":0,"mood":"neutral"},{"t":.4,"mood":"surprised","dur":.12}],[trig(.4,"alert_look",1.0)])
face("reaksi-takjub","Takjub lean-in","popo",[[1,"torso_smile"],[16,"torso_surprised"],[40,"torso_grin_ee"]],
     [{"t":0,"mood":"neutral"},{"t":.5,"mood":"curious","dur":.2}],[trig(.5,"lean_in",.9)])
face("reaksi-kesal","Kesal tatap menyamping","belang",[[1,"torso_smile"],[14,"torso_worried"]],
     [{"t":0,"mood":"neutral"},{"t":.45,"mood":"angry","dur":.16}],[trig(.5,"chest_tuck",.7)],
     gaze=[{"t":0,"target":"dir","dx":.6,"dy":0},{"t":.5,"target":"dir","dx":-.7,"dy":.05,"dur":.1}])
face("reaksi-malu","Malu menyusut","bobol",[[1,"torso_smile"],[18,"torso_halfblink"],[42,"torso_smile"]],
     [{"t":0,"mood":"neutral"},{"t":.55,"mood":"shy","dur":.2}],[trig(.6,"chest_tuck",.9)],
     gaze=[{"t":0,"target":"dir","dx":.4,"dy":0},{"t":.55,"target":"dir","dx":.2,"dy":.55,"dur":.12}])
face("reaksi-bangga","Bangga dagu naik","poncat",[[1,"torso_smile"],[16,"torso_grin_ee"]],
     [{"t":0,"mood":"neutral"},{"t":.5,"mood":"smug","dur":.18}],[trig(.55,"lean_in",.6),trig(1.1,"hop_settle",.6)])
face("reaksi-kecewa-lega","Kecewa lalu lega","belang",[[1,"torso_grin_ee"],[18,"torso_worried"],[42,"torso_halfblink"],[50,"torso_smile"]],
     [{"t":0,"mood":"happy"},{"t":.55,"mood":"sad","dur":.2},{"t":1.4,"mood":"warm","dur":.2}],
     [trig(.6,"chest_tuck",.8),trig(1.45,"weight_shift",.6,dir=1,attack=.2,hold=.4,release=.35)])
face("double-take","Double-take","popo",[[1,"torso_smile"],[30,"torso_surprised"]],
     [{"t":0,"mood":"neutral"},{"t":.95,"mood":"surprised","dur":.1}],
     [trig(.35,"alert_look",.7),trig(.95,"alert_look",1.1)],
     gaze=[{"t":0,"target":"dir","dx":.7,"dy":0},{"t":.4,"target":"dir","dx":-.6,"dy":0,"dur":.1},{"t":.95,"target":"dir","dx":.8,"dy":-.1,"dur":.08}])
face("tertawa","Tertawa hangat","bobol",[[1,"torso_smile"],[12,"torso_laugh"],[46,"torso_grin_ee"]],
     [{"t":0,"mood":"happy"},{"t":.4,"mood":"laugh","dur":.15}],[trig(.4,"warm_laugh",1.1)])
add("pusing","05-reaksi-wajah","Pusing sway","poncat",2.0,"path sway + worried; torso_dizzy tidak ada di pack ini","05-reaksi-wajah",
    path=[kf(0,400),kf(.5,372,BASE+6),kf(1.0,428,BASE+6),kf(1.5,380),kf(2.0,400)],
    expr=[[1,"torso_worried"]], brows=[{"t":0,"mood":"worried"}],
    triggers=[trig(.3,"weight_shift",.9,dir=-1,attack=.25,hold=.4,release=.4),trig(1.1,"weight_shift",.9,dir=1,attack=.25,hold=.4,release=.4)])

# 06 gesture
add("menunjuk","06-gestur","Menunjuk","belang",1.8,"point_gesture + gaze","06-gestur-dialog",
    path=[kf(0,380),kf(1.8,380)], choreo={"reaches":[[.35,.55,1.35,1.6]]},
    triggers=[trig(.4,"point_gesture",1.1)], expr=[[1,"torso_talk"]], brows=[{"t":0,"mood":"excited"}])
add("menjelaskan","06-gestur","Menjelaskan dua tangan","popo",2.2,"open_explain + talk","06-gestur-dialog",
    path=[kf(0,400,view="front"),kf(2.2,400,view="front")],
    triggers=[trig(.3,"open_explain",1.0),trig(1.3,"open_explain",.9)],
    expr=[[1,"torso_talk"],[36,"torso_talk_mid"],[54,"torso_smile"]], brows=[{"t":0,"mood":"warm"}])
add("lean-in-rahasia","06-gestur","Lean-in rahasia","bobol",2.0,"lean_in + gaze menyamping","06-gestur-dialog",
    path=[kf(0,360),kf(.8,430,BASE+8),kf(2.0,430,BASE+8)],
    triggers=[trig(.35,"lean_in",1.1)], expr=[[1,"torso_grin_ee"]], brows=[{"t":0,"mood":"cheeky"}])
add("angguk","06-gestur","Angguk setuju","belang",1.6,"nod_ack x2","06-gestur-dialog",
    path=[kf(0,400,view="front"),kf(1.6,400,view="front")],
    triggers=[trig(.3,"nod_ack",1.0),trig(.95,"nod_ack",.9)], expr=[[1,"torso_smile"]], brows=[{"t":0,"mood":"warm"}])
add("melambai","06-gestur","Melambai menyambut","popo",1.8,"waves + turn_greet","06-gestur-dialog",
    path=[kf(0,400,view="front"),kf(1.8,400,view="front")],
    choreo={"waves":[[.3,.5,1.4,1.65]]}, triggers=[trig(.35,"turn_greet",1.0),trig(.9,"hop_settle",.6)],
    expr=[[1,"torso_grin_ee"]], brows=[{"t":0,"mood":"excited"}])
add("menawarkan","06-gestur","Menawarkan dua tangan","bobol",2.0,"offer_present + reaches","06-gestur-dialog",
    path=[kf(0,370),kf(.7,420,BASE+6),kf(2.0,420,BASE+6)],
    choreo={"reaches":[[.4,.65,1.6,1.85]]}, triggers=[trig(.45,"offer_present",1.1)],
    expr=[[1,"torso_smile"]], brows=[{"t":0,"mood":"warm"}])
add("mundur-menolak","06-gestur","Mundur menolak","poncat",1.8,"path mundur + reaches","06-gestur-dialog",
    path=[kf(0,520),kf(.9,400,BASE+8),kf(1.8,330)],
    choreo={"runs":[[.15,.3,1.55,1.7]],"reaches":[[.1,.3,1.2,1.45]]},
    expr=[[1,"torso_worried"]], brows=[{"t":0,"mood":"worried"}])

# 07 play
add("sembunyi-intip","07-bermain","Sembunyi lalu mengintip","poncat",2.4,"path turun-naik; occlusion mask di scene produksi","07-sembunyi-mengintip",
    path=[kf(0,400),kf(.7,400,BASE+330),kf(1.5,400,BASE+330),kf(2.1,400,BASE+120),kf(2.4,400,BASE+150)],
    expr=[[1,"torso_grin_ee"],[58,"torso_surprised"]], brows=[{"t":0,"mood":"cheeky"}],
    triggers=[trig(1.9,"alert_look",.9)])
add("mengejar","07-bermain","Mengejar lean depan","popo",1.8,"runs + reaches + gaze",
    path=[kf(0,140),kf(.9,420,BASE-10),kf(1.8,680)], choreo={"runs":[[0,.1,1.68,1.8]],"reaches":[[1.1,1.3,1.7,1.85]]},
    expr=[[1,"torso_grin_ee"]], brows=[{"t":0,"mood":"excited"}])
add("meraih","07-bermain","Meraih dua tangan","bobol",1.8,"reaches + lean_in",
    path=[kf(0,340),kf(.8,440,BASE+10),kf(1.8,470,BASE+10)],
    choreo={"reaches":[[.35,.6,1.55,1.8]]}, triggers=[trig(.5,"lean_in",1.0)],
    expr=[[1,"torso_grin_ee"]], brows=[{"t":0,"mood":"excited"}])
add("menarik","07-bermain","Menarik lean mundur bergetar","belang",2.2,"reaches + path mundur shake",
    path=[kf(0,470),kf(.6,430,BASE+14),kf(.85,438,BASE+10),kf(1.1,425,BASE+14),kf(1.5,400,BASE+10),kf(2.2,360,BASE+16)],
    choreo={"reaches":[[.1,.3,1.95,2.15]]}, expr=[[1,"torso_worried"]], brows=[{"t":0,"mood":"focused"}],
    triggers=[trig(.5,"lean_in",.7)])
add("ditarik","07-bermain","Ditarik terseret","poncat",2.0,"path terseret + runs kecil",
    path=[kf(0,300,BASE+10),kf(.7,430,BASE+4),kf(1.4,540,BASE+12),kf(2.0,620,BASE+6)],
    choreo={"runs":[[.1,.25,1.85,2.0]],"reaches":[[0,.15,1.8,1.95]]},
    expr=[[1,"torso_surprised"],[40,"torso_worried"]], brows=[{"t":0,"mood":"surprised"}])
add("berputar-pusing","07-bermain","Berputar lalu pusing","bobol",2.2,"view berganti cepat + sway; spin fx belum ada",
    path=[kf(0,400),kf(.35,430,view="front"),kf(.7,400,view="left"),kf(1.05,370,view="front"),kf(1.4,400),kf(1.8,372,BASE+8),kf(2.2,400)],
    choreo={"jumps":[[.15,.3,.55,.75],[.85,1.0,1.25,1.45]]},
    expr=[[1,"torso_laugh"],[46,"torso_worried"]], brows=[{"t":0,"mood":"excited"},{"t":1.5,"mood":"worried","dur":.18}])
add("freeze-mata-hidup","07-bermain","Freeze badan, mata hidup","belang",2.0,"hold path + gaze/blink saja",
    path=[kf(0,400,BASE-30),kf(2.0,400,BASE-30)],
    choreo={"jumps":[[0,.05,1.9,2.0]]},
    gaze=[{"t":0,"target":"dir","dx":-.7,"dy":0},{"t":.8,"target":"dir","dx":.7,"dy":0,"dur":.1},{"t":1.5,"target":"dir","dx":0,"dy":.3,"dur":.1}],
    expr=[[1,"torso_surprised"],[36,"torso_blink"],[42,"torso_surprised"]], brows=[{"t":0,"mood":"surprised"}])
add("geli-shake","07-bermain","Geli shake tertawa","popo",1.8,"warm_laugh + path shake kecil",
    path=[kf(0,400),kf(.3,388,BASE+6),kf(.6,412,BASE+2),kf(.9,390,BASE+6),kf(1.2,410,BASE+2),kf(1.8,400)],
    expr=[[1,"torso_laugh"]], brows=[{"t":0,"mood":"laugh"}],
    triggers=[trig(.25,"warm_laugh",1.2),trig(1.0,"hop_settle",.7)])

def scene(mid, title, dur, actors, cuts=None):
    return {
        "id": mid, "title": title, "mode": "multi_rig",
        "character": actors[0]["character"], "background": "motion-sets/transparent.png",
        "width": W, "height": H, "fps": FPS, "frameCount": int(round(dur * FPS)),
        "qaFrames": [1, max(2, int(dur * FPS // 2)), int(round(dur * FPS))],
        "rendering": {"meshSkinning": True, "supersample": 1, "contrast": 1.0, "saturation": 1.0,
                      "brightness": 1.0, "sepia": 0.0, "edgeSoftnessPx": 0.0},
        "compositing": {"celMultiplyShadow": False, "bodyShadowAlpha": 0, "footShadowAlpha": 0,
                        "topLightAlpha": 0, "floorBounceAlpha": 0, "midHazeAlpha": 0,
                        "midBlurPx": 0, "sceneGlowAlpha": 0},
        "cuts": cuts or [{"id": "main", "label": title, "start": 0, "end": dur,
                          "background": "motion-sets/transparent.png",
                          "camera": {"keyframes": [{"t": 0, "zoom": 1, "focusX": W/2, "focusY": H/2},
                                                   {"t": dur, "zoom": 1, "focusX": W/2, "focusY": H/2}]},
                          "occlusionMasks": []}],
        "actors": actors, "props": [], "transcript": [],
    }

def shift_actor(a, off):
    a = copy.deepcopy(a)
    a["start"] = round(a["start"] + off, 3); a["end"] = round(a["end"] + off, 3)
    for k in a["path"]["keyframes"]:
        k["t"] = round(k["t"] + off, 3)
    for key, val in a["choreography"].items():
        if isinstance(val, list):
            a["choreography"][key] = [[round(x + off, 3) if isinstance(x, (int, float)) and i < 4 else x
                                       for i, x in enumerate(row)] if isinstance(row, list) else row for row in val]
    a["expressions"] = [[int(f + off * FPS), e] for f, e in a["expressions"]]
    for g in a["acting"]["gaze"]:
        g["t"] = round(g["t"] + off, 3)
    for b in a["acting"]["brows"]:
        b["t"] = round(b["t"] + off, 3)
    for tr in a["acting"]["triggers"]:
        tr["t"] = round(tr["t"] + off, 3)
    for p in a.get("poseTrack", []):
        p["t"] = round(p["t"] + off, 3)
    return a

def main():
    os.makedirs(os.path.join(OUT, "scenes"), exist_ok=True)
    # 1x1 transparent background, stretched by renderer to canvas
    import base64
    png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=")
    with open(os.path.join(OUT, "transparent.png"), "wb") as f:
        f.write(png)
    manifest, combined_actors, cuts, off = [], [], [], 0.0
    for m in M:
        a = actor(m["char"], m["dur"], **copy.deepcopy(m["kw"]))
        sc = scene(f"motion_{m['id']}", f"Motion {m['title']}", m["dur"], [a])
        with open(os.path.join(OUT, "scenes", f"{m['id']}.json"), "w") as f:
            json.dump(sc, f, indent=2, ensure_ascii=False)
        combined_actors.append(shift_actor(a, off))
        cuts.append({"id": m["id"], "label": m["title"], "start": round(off, 3),
                     "end": round(off + m["dur"], 3), "background": "motion-sets/transparent.png",
                     "camera": {"keyframes": [{"t": round(off, 3), "zoom": 1, "focusX": W/2, "focusY": H/2},
                                              {"t": round(off + m["dur"], 3), "zoom": 1, "focusX": W/2, "focusY": H/2}]},
                     "occlusionMasks": []})
        manifest.append({**{k: m[k] for k in ("id", "cat", "title", "char", "dur", "note", "ref")},
                         "start": round(off, 3), "frames": int(round(m["dur"] * FPS))})
        off += m["dur"] + 1/FPS
    combined = scene("motion_sets_all", "Motion Sets — semua gerakan transparan", off, combined_actors, cuts)
    with open(os.path.join(OUT, "scenes", "_all.json"), "w") as f:
        json.dump(combined, f, indent=2, ensure_ascii=False)
    with open(os.path.join(OUT, "manifest.json"), "w") as f:
        json.dump({"fps": FPS, "width": W, "height": H, "baselineY": BASE,
                   "totalDuration": round(off, 3), "motions": manifest}, f, indent=2, ensure_ascii=False)
    print(f"{len(M)} motions, total {off:.1f}s, {int(round(off*FPS))} frames")

if __name__ == "__main__":
    main()
