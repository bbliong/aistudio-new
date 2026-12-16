import json

WIDE = {"target": [0.2, 0.35, 1.45], "az": -8, "dist": 14, "elev": 0.45, "ortho": 9.6}
MED = lambda x, z=1.05: {"target": [x, 0.2, z], "az": -10, "dist": 12, "elev": 0.35, "ortho": 5.9}
CU = lambda x, z=0.92: {"target": [x, 0.1, z], "az": -8, "dist": 11, "elev": 0.25, "ortho": 3.0}
CU_BIG = lambda x, z=1.95: {"target": [x, 0.6, z], "az": -8, "dist": 11, "elev": 0.3, "ortho": 4.4}

def A(pos, actions, mood="happy", rotZ=0, gaze=None, **kw):
    d = {"pos": pos, "actions": actions, "mood": mood, "rotZ": rotZ,
         "gaze": gaze or [0.0, 0.0]}
    d.update(kw)
    return d

def D(speaker, text):
    return {"speaker": speaker, "text": text}

SHOTS = [
    # S01 wide pembuka
    {"title": "Hujan dan Benteng Awan", "dur": 8, "framing": "Wide", "env": "room", "camera": WIDE,
     "actors": {
         "belang": A([-2.9, 0.3], ["AN_Popo_49_present", "AN_Popo_43_explain"], "happy", 18, [0.05, 0]),
         "cupi": A([-1.1, 0.15], ["AN_Popo_06_sway"], "cheeky", -8, [-0.04, 0]),
         "popo": A([-0.15, 0.0], ["AN_Popo_leap", "AN_Popo_06_sway"], "excited", -6, [-0.05, 0.01], bob=0.06),
         "bobol": A([0.85, 0.2], ["AN_Popo_25_glance"], "happy", -12, [-0.04, 0]),
         "ido": A([1.7, 0.3], ["AN_Popo_06_sway"], "curious", -14, [-0.045, 0]),
         "bambang": A([-0.4, 2.5, 0.05], ["AN_Popo_chair"], "sleepy", 6, [0.02, -0.02]),
     },
     "dialog": [D("belang", "Hujan belum berhenti. Berarti..."),
                D("popo", "Benteng Awan!"),
                D("belang", "Benteng Awan! Ayo, semua kurir siap.")]},
    # S02 medium Belang aturan (SRS-1)
    {"title": "Aturan Benteng", "dur": 9, "framing": "Medium", "env": "room", "camera": MED(-2.2, 1.25),
     "actors": {
         "belang": A([-2.9, 0.3], ["AN_Popo_43_explain", "AN_Popo_47_point", "AN_Popo_49_present"], "warm", 20, [0.055, 0]),
         "bobol": A([-1.35, 0.25], ["AN_Popo_47_point", "AN_Popo_25_glance"], "curious", -16, [-0.05, 0.01]),
         "popo": A([-0.45, 0.05], ["AN_Popo_06_sway"], "excited", -10, [-0.05, 0.01], bob=0.05),
     },
     "dialog": [D("belang", "Dengarkan. Benteng cuma terbuka kalau semua kurir sampai."),
                D("belang", "Satu kurang, gerbangnya tidur."),
                D("bobol", "Kalau aku paling akhir?"),
                D("belang", "Ya kita tungguin.")]},
    # S03 CU Popo Bantal Raja
    {"title": "Kurir Kecil Bantal Besar", "dur": 7, "framing": "Close-up", "env": "room", "camera": CU(0.55),
     "actors": {
         "popo": A([0.1, 0.0], ["AN_Popo_leap", "AN_Popo_47_point", "AN_Popo_49_present"], "proud", 10, [0.05, 0.01]),
     },
     "props": [{"type": "pillow_big", "pos": [1.35, 0.55, 0]}],
     "dialog": [D("popo", "Aku bawa Bantal Raja. Yang paling besar."),
                D("popo", "Kurir kecil, bantal besar.")]},
    # S04 two-shot Cupi-Popo
    {"title": "Cupi Menggoda", "dur": 8, "framing": "Medium two-shot", "env": "room", "camera": MED(0.35, 1.1),
     "actors": {
         "cupi": A([-0.75, 0.2], ["AN_Popo_explain_to_hip", "AN_Popo_47_point", "AN_Popo_laugh_together"], "cheeky", 16, [0.05, -0.01]),
         "popo": A([0.75, 0.0], ["AN_Popo_47_point", "AN_Popo_06_sway"], "proud", -16, [-0.05, 0.01]),
     },
     "props": [{"type": "pillow_big", "pos": [1.75, 0.6, 0]}],
     "dialog": [D("cupi", "Bantal Raja itu lebih besar dari badan kamu, Popo."),
                D("popo", "Justru itu. Kurir kecil, bantal besar."),
                D("cupi", "Nanti yang jadi bantal kamu.")]},
    # S05 wide mulai permainan
    {"title": "Raksasa Ngantuk Siap", "dur": 9, "framing": "Wide", "env": "room", "camera": WIDE,
     "actors": {
         "belang": A([-3.1, 0.35], ["AN_Popo_47_point", "AN_Popo_49_present"], "cheeky", 18, [0.05, 0]),
         "popo": A([-2.0, 0.0], ["AN_Popo_06_sway", "AN_Popo_feline"], "excited", 14, [0.05, 0]),
         "bobol": A([-1.15, 0.25], ["AN_Popo_feline"], "excited", 14, [0.05, 0]),
         "ido": A([-0.35, 0.3], ["AN_Popo_cradle"], "curious", 14, [0.05, 0]),
         "cupi": A([0.6, 0.2], ["AN_Popo_06_sway"], "curious", 10, [0.04, 0]),
         "bambang": A([-0.4, 2.5, 0.05], ["AN_Popo_chair"], "sleepy", 4, [-0.03, -0.02]),
     },
     "props": [{"type": "bowl", "follow": "ido", "offset": [0.15, -0.5, 0.15]},
               {"type": "pillow_big", "pos": [-2.75, 0.75, 0]}],
     "dialog": [D("bambang", "Raksasa Ngantuk siap. Tapi aku tidurnya setengah, ya."),
                D("belang", "Mulai!"),
                D("popo", "Ssst.")]},
    # S06 Bobol-Ido jinjit
    {"title": "Jinjit Membawa Mangga", "dur": 9, "framing": "Medium tracking", "env": "room", "camera": MED(-0.6, 1.0),
     "actors": {
         "bobol": A([-1.9, 0.25], ["AN_Popo_walk_to_crawl", "AN_Popo_25_glance"], "curious", 22, [0.05, 0],
                    pos2=[-0.7, 0.25]),
         "ido": A([-1.0, 0.1], ["AN_Popo_cradle", "AN_Popo_walk_to_crawl"], "worried", 22, [0.04, -0.01],
                  pos2=[0.2, 0.1]),
     },
     "props": [{"type": "bowl", "follow": "ido", "offset": [0.2, -0.5, 0.15]}],
     "dialog": [D("ido", "Pelan-pelan. Mangga ini bukan maracas."),
                D("bobol", "Kamu yang ekornya jangan goyang."),
                D("ido", "Ekorku kalau jalan memang goyang.")]},
    # S07 CU Bambang bau mangga
    {"title": "Bau Mangga", "dur": 7, "framing": "Close-up", "env": "room", "camera": CU_BIG(-0.4, 1.95),
     "actors": {
         "bambang": A([-0.4, 2.5, 0.05], ["AN_Popo_wake", "AN_Popo_25_glance"], "sleepy", -10, [-0.05, 0]),
     },
     "dialog": [D("bambang", "Mmm... bau mangga.")]},
    # S08 Bobol-Ido membeku
    {"title": "Membeku", "dur": 7, "framing": "Medium two-shot", "env": "room", "camera": MED(-0.25, 1.0),
     "actors": {
         "bobol": A([-0.95, 0.25], ["AN_Popo_hold_doubt_gaze", "AN_Popo_25_glance"], "surprised", 18, [0.055, 0.01]),
         "ido": A([0.15, 0.1], ["AN_Popo_cradle", "AN_Popo_hold_doubt_gaze"], "worried", 18, [0.05, 0.01]),
     },
     "props": [{"type": "bowl", "follow": "ido", "offset": [0.15, -0.5, 0.15]}],
     "dialog": [D("bobol", "Dia mimpi mangga."),
                D("ido", "Bagus. Mimpiin terus."),
                D("bobol", "Jalan.")]},
    # S09 Popo membawa Bantal Raja
    {"title": "Popo dan Bantal Raja", "dur": 9, "framing": "Medium tracking", "env": "room", "camera": MED(-0.7, 1.0),
     "actors": {
         "popo": A([-1.9, 0.1], ["AN_Popo_ball_push", "AN_Popo_walk_to_crawl"], "proud", 20, [0.05, 0],
                   pos2=[-0.5, 0.1], bob=0.03),
     },
     "props": [{"type": "pillow_big", "follow": "popo", "offset": [0.55, -0.35, 0]}],
     "dialog": [D("popo", "Awas, kurir kecil lewat."),
                D("cupi", "Popo, Bantal Raja itu bukan pintu."),
                D("popo", "Aku bisa lihat kok. Sedikit.")]},
    # S10 CU tersandung bebek
    {"title": "Kiiik Bebek", "dur": 6, "framing": "Close-up", "env": "room", "camera": CU(-0.35, 0.85),
     "actors": {
         "popo": A([-0.85, 0.1], ["AN_Popo_ball_push", "AN_Popo_hold_doubt_gaze"], "surprised", 16, [0.04, -0.03],
                   pos2=[-0.55, 0.1]),
     },
     "props": [{"type": "pillow_big", "follow": "popo", "offset": [0.55, -0.35, 0]},
               {"type": "duck", "pos": [0.05, -0.55, 0]}],
     "dialog": [D("popo", "Ups."),
                D("popo", "Bukan Popo. Itu bebek.")]},
    # S11 CU Bambang bangun
    {"title": "Raksasa Bangun", "dur": 4, "framing": "Close-up", "env": "room", "camera": CU_BIG(-0.4, 1.95),
     "actors": {
         "bambang": A([-0.4, 2.5, 0.05], ["AN_Popo_wake", "AN_Popo_25_glance"], "surprised", -14, [-0.055, 0.01]),
     },
     "dialog": [D("bambang", "Hah? Bebek?")]},
    # S12 SRS Bambang vs Popo
    {"title": "Bantal yang Jalan", "dur": 8, "framing": "SRS medium", "env": "room", "camera": MED(0.1, 1.15),
     "actors": {
         "popo": A([-1.25, 0.1], ["AN_Popo_hold_doubt_gaze", "AN_Popo_cheek_talk"], "worried", 20, [0.055, 0.01]),
         "bambang": A([1.15, 0.75], ["AN_Popo_47_point", "AN_Popo_explain_to_hip"], "cheeky", -20, [-0.055, -0.01]),
     },
     "props": [{"type": "pillow_big", "follow": "popo", "offset": [0.5, -0.3, 0]}],
     "dialog": [D("bambang", "Kurir! Berhenti di situ!"),
                D("popo", "Bukan Popo. Ini bantal yang jalan."),
                D("bambang", "Bantal nggak punya kaki."),
                D("popo", "Yang ini punya.")]},
    # S13 SRS Cupi minta izin
    {"title": "Boleh Kakak Pegang Ujungnya", "dur": 9, "framing": "SRS medium", "env": "room", "camera": MED(-0.15, 1.1),
     "actors": {
         "cupi": A([-1.35, 0.25], ["AN_Popo_49_present", "AN_Popo_kneel_touch_shoulder", "AN_Popo_46_soften"], "warm", 18, [0.05, -0.01]),
         "popo": A([0.35, 0.05], ["AN_Popo_hold_doubt_gaze", "AN_Popo_46_soften"], "shy", -8, [-0.045, 0]),
     },
     "props": [{"type": "pillow_big", "follow": "popo", "offset": [0.55, -0.3, 0]}],
     "dialog": [D("cupi", "Raksasa, dia belum curang. Bantalnya aja yang kegedean."),
                D("cupi", "Boleh kakak pegang ujungnya?"),
                D("popo", "Boleh. Tapi aku bawa depan."),
                D("cupi", "Deal.")]},
    # S14 wide semua di gerbang
    {"title": "Semua Kurir Sampai", "dur": 10, "framing": "Wide", "env": "room", "camera": WIDE,
     "actors": {
         "popo": A([0.35, 0.0], ["AN_Popo_ball_push", "AN_Popo_leap"], "excited", 16, [0.05, 0], pos2=[1.15, 0.0]),
         "cupi": A([-0.55, 0.3], ["AN_Popo_walk_to_crawl", "AN_Popo_06_sway"], "happy", 16, [0.05, 0], pos2=[0.25, 0.3]),
         "bobol": A([2.15, 0.35], ["AN_Popo_47_point", "AN_Popo_06_sway"], "happy", -14, [-0.05, 0]),
         "ido": A([2.95, 0.2], ["AN_Popo_cradle", "AN_Popo_06_sway"], "excited", -14, [-0.05, 0]),
         "belang": A([3.85, 0.75], ["AN_Popo_47_point", "AN_Popo_49_present"], "warm", -18, [-0.05, 0]),
         "bambang": A([-1.7, 1.15], ["AN_Popo_49_present", "AN_Popo_leap"], "cheeky", 12, [0.05, 0]),
     },
     "props": [{"type": "pillow_big", "follow": "popo", "offset": [0.55, -0.3, 0]},
               {"type": "bowl", "follow": "ido", "offset": [0.1, -0.5, 0.15]}],
     "dialog": [D("belang", "Semua kurir sudah sampai?"),
                D("bobol", "Tinggal satu."),
                D("ido", "Dua. Mereka berdua."),
                D("belang", "Berdua tetap dihitung."),
                D("bambang", "Raksasa boleh ikut?"),
                D("belang", "Boleh. Jangan ngorok.")]},
    # S15 CU Naoki penjaga gerbang
    {"title": "Penjaga Gerbang Naoki", "dur": 7, "framing": "Close-up", "env": "fort", "camera": CU(0.5, 0.95),
     "actors": {
         "naoki": A([0.5, 0.15], ["AN_Popo_06_sway", "AN_Popo_leap", "AN_Popo_49_present"], "laugh", -12, [-0.05, 0.01], bob=0.05),
     },
     "props": [{"type": "flag", "pos": [1.25, -0.2, 0.35]}],
     "dialog": [D("belang", "Gerbang Benteng Awan... dibuka!"),
                D("naoki", "Awa!")]},
    # S16 medium dalam benteng
    {"title": "Di Dalam Benteng", "dur": 13, "framing": "Medium", "env": "fort",
     "camera": {"target": [0.0, 0.3, 1.15], "az": -6, "dist": 13, "elev": 0.55, "ortho": 7.6},
     "actors": {
         "popo": A([-1.85, 0.15], ["AN_Popo_seated_answer", "AN_Popo_laugh_together"], "happy", 14, [0.05, 0]),
         "cupi": A([-0.95, 0.35], ["AN_Popo_49_present", "AN_Popo_laugh_together"], "warm", 8, [0.04, -0.01]),
         "ido": A([0.15, 0.2], ["AN_Popo_cradle", "AN_Popo_laugh_together"], "happy", -6, [-0.04, 0]),
         "bobol": A([1.05, 0.35], ["AN_Popo_47_point", "AN_Popo_laugh_together"], "laugh", -12, [-0.05, 0]),
         "naoki": A([1.95, 0.15], ["AN_Popo_06_sway", "AN_Popo_leap"], "laugh", -14, [-0.05, 0.01], bob=0.05),
         "bambang": A([2.85, 0.85], ["AN_Popo_seated_answer", "AN_Popo_laugh_together"], "shy", -16, [-0.05, -0.01]),
         "belang": A([-2.8, 0.8], ["AN_Popo_46_soften", "AN_Popo_laugh_together"], "warm", 16, [0.05, 0]),
     },
     "props": [{"type": "pillow_big", "pos": [-1.95, 0.85, 0], "scale": 0.85},
               {"type": "bowl", "pos": [0.15, -0.45, 0]}],
     "dialog": [D("popo", "Ternyata berat juga, ya."),
                D("cupi", "Makanya kita bawa berdua."),
                D("popo", "Tapi aku yang bawa depan."),
                D("cupi", "Iya. Kurir kecil paling kuat."),
                D("bambang", "Besok aku jadi kurir. Kalian jadi raksasa."),
                D("bobol", "Aku mau jadi raksasa yang baik.")]},
    # S17 wide penutup + end card
    {"title": "Main Lagi", "dur": 8, "framing": "Wide", "env": "room", "camera": WIDE,
     "cardText": "BENTENG AWAN",
     "actors": {
         "naoki": A([3.6, 1.35, 0.25], ["AN_Popo_06_sway", "AN_Popo_leap"], "laugh", -10, [-0.04, 0], bob=0.04),
         "popo": A([2.75, 0.9], ["AN_Popo_leap", "AN_Popo_06_sway"], "laugh", -8, [0.03, 0], bob=0.04),
     },
     "dialog": [D("popo", "Besok Bantal Raja lagi, ya?"),
                D("cupi", "Besok kamu jadi raksasa."),
                D("popo", "...Aku mau jadi bantal."),
                D("belang", "Main lagi?"),
                D("popo", "Lagi!")]},
]

spec = {
    "id": "benteng_awan", "title": "Benteng Awan — Kurir Kecil, Bantal Besar",
    "kind": "episode", "blendName": "Benteng_Awan",
    "cast": ["popo", "cupi", "bambang", "belang", "bobol", "ido", "naoki"],
    "shots": SHOTS,
    "sfx": [{"sec": 74.5, "kind": "duck"}, {"sec": 114.5, "kind": "clap"}],
}
total = sum(s["dur"] for s in SHOTS)
print("total dur", total, "shots", len(SHOTS))
with open("/tmp/vidprod/benteng_spec.json", "w") as f:
    json.dump(spec, f, indent=1, ensure_ascii=False)
