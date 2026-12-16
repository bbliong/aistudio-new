"""Ubah naskah-pendek.json (DeepSeek) -> spec.json per video untuk direct_video.py."""
import json
import sys
from pathlib import Path

WIDE = {"target": [0.0, 0.35, 1.45], "az": -8, "dist": 14, "elev": 0.45, "ortho": 9.6}
MED = lambda x, z=1.05: {"target": [x, 0.2, z], "az": -10, "dist": 12, "elev": 0.35, "ortho": 5.9}
CU = lambda x, z=1.10: {"target": [x, 0.1, z], "az": -8, "dist": 11, "elev": 0.25, "ortho": 3.7}

DANCE_ACTIONS = ["AN_Popo_spin_star", "AN_Popo_leap", "AN_Popo_06_sway", "AN_Popo_12_kicks",
                 "AN_Popo_high_arm_sway", "AN_Popo_spin_brake", "AN_Popo_ball_bounce_duo"]
EMOTION = {  # emosi -> (mood, actions)
    "senang": ("laugh", ["AN_Popo_leap", "AN_Popo_laugh_together"]),
    "sedih": ("sad", ["AN_Popo_hold_doubt_gaze", "AN_Popo_44_rub"]),
    "kaget": ("surprised", ["AN_Popo_leap", "AN_Popo_25_glance"]),
    "marah": ("angry", ["AN_Popo_explain_to_hip", "AN_Popo_47_point"]),
    "malu": ("shy", ["AN_Popo_cheek_talk", "AN_Popo_46_soften"]),
    "takut": ("worried", ["AN_Popo_hold_doubt_gaze", "AN_Popo_feline"]),
    "bangga": ("proud", ["AN_Popo_49_present", "AN_Popo_spin_star"]),
    "mengantuk": ("sleepy", ["AN_Popo_stretch", "AN_Popo_06_sway"]),
}
MOVE = {
    "lompat": ["AN_Popo_leap", "AN_Popo_leap"], "putar": ["AN_Popo_spin_star"],
    "jongkok": ["AN_Popo_feline", "AN_Popo_crawl_to_stand"], "tepuk": ["AN_Popo_palms_respond", "AN_Popo_06_sway"],
    "lari": ["AN_Popo_start_sprint", "AN_Popo_run_chase"], "regang": ["AN_Popo_stretch"],
    "seimbang": ["AN_Popo_ball_stand", "AN_Popo_06_sway"], "merangkak": ["AN_Popo_walk_to_crawl", "AN_Popo_crawl_to_stand"],
    "lambai": ["AN_Popo_49_present", "AN_Popo_06_sway"], "bungkuk": ["AN_Popo_pickup", "AN_Popo_46_soften"],
    "tendang": ["AN_Popo_12_kicks"], "goyang": ["AN_Popo_06_sway", "AN_Popo_high_arm_sway"],
}
SLOTS = {  # posisi panggung per jumlah aktor
    1: [[0.0, 0.1]], 2: [[-0.85, 0.2], [0.85, 0.05]],
    3: [[-1.5, 0.3], [0.0, 0.0], [1.5, 0.3]],
    4: [[-2.1, 0.35], [-0.7, 0.05], [0.7, 0.05], [2.1, 0.35]],
    5: [[-2.6, 0.4], [-1.3, 0.1], [0.0, 0.0], [1.3, 0.1], [2.6, 0.4]],
    6: [[-3.0, 0.45], [-1.8, 0.15], [-0.6, 0.0], [0.6, 0.0], [1.8, 0.15], [3.0, 0.45]],
    7: [[-3.3, 0.5], [-2.2, 0.2], [-1.1, 0.0], [0.0, -0.1], [1.1, 0.0], [2.2, 0.2], [3.3, 0.5]],
}
BLEND = {"dance": "Dance_Keluarga", "emosi": "Belajar_Emosi", "latihan": "Latihan_Gerak",
         "petualangan": "Harta_Karun_Taman", "tidur": "Cerita_Malam"}


def actor(pos, actions, mood="happy", rotZ=0, **kw):
    d = {"pos": pos, "actions": actions, "mood": mood, "rotZ": rotZ, "gaze": [0.0, 0.0]}
    d.update(kw)
    return d


def stage(video):
    kind = video["kind"]
    shots = []
    cast = set()
    for i, s in enumerate(video["shots"]):
        actors_list = [a for a in s["actors"] if a in
                       ("popo", "cupi", "bambang", "belang", "bobol", "ido", "naoki")]
        cast.update(actors_list)
        for d in s.get("dialog", []):
            if d["speaker"] in ("popo", "cupi", "bambang", "belang", "bobol", "ido", "naoki"):
                cast.add(d["speaker"])
        slots = SLOTS[len(actors_list)]
        actors = {}
        badge = None
        for j, cid in enumerate(actors_list):
            pos = list(slots[j])
            rot = 10 if pos[0] < -0.3 else (-10 if pos[0] > 0.3 else 0)
            if kind == "dance":
                acts = [DANCE_ACTIONS[(i + j) % len(DANCE_ACTIONS)],
                        DANCE_ACTIONS[(i + j + 3) % len(DANCE_ACTIONS)]]
                actors[cid] = actor(pos, acts, "laugh" if j % 2 else "excited", rot, bob=0.07)
                badge = f"♪ Gerakan {i+1}"
            elif kind == "emosi":
                emo = (s.get("emotion") or "senang").lower()
                mood, acts = EMOTION.get(emo, EMOTION["senang"])
                actors[cid] = actor(pos, acts, mood, rot)
                badge = f"Emosi: {emo.capitalize()}"
            elif kind == "latihan":
                move = (s.get("move") or "Lompat")
                key = next((k for k in MOVE if k in move.lower()), "lompat")
                if cid == "belang":
                    actors[cid] = actor([-2.3, 0.35], ["AN_Popo_43_explain", "AN_Popo_47_point"], "warm", 16)
                else:
                    actors[cid] = actor([pos[0] + 0.7, pos[1]], MOVE[key], "excited", rot,
                                        bob=0.05 if key in ("lompat", "lari") else 0.0)
                badge = f"Gerakan: {move}"
            elif kind == "petualangan":
                walk = i not in (0, len(video["shots"]) - 1)
                acts = ["AN_Popo_walk_to_crawl", "AN_Popo_25_glance"] if walk else \
                       ["AN_Popo_47_point", "AN_Popo_leap"]
                kw = {}
                if walk:
                    kw["pos2"] = [pos[0] + 1.1, pos[1]]
                    pos = [pos[0] - 1.1, pos[1]]
                    rot = 20
                actors[cid] = actor(pos, acts, "excited" if i == len(video["shots"]) - 1 else "curious", rot, **kw)
            elif kind == "tidur":
                if cid == "belang":
                    actors[cid] = actor([-1.9, 0.3], ["AN_Popo_seated_answer", "AN_Popo_46_soften"], "warm", 14)
                elif cid == "naoki":
                    actors[cid] = actor([0.6, 0.9, 0.35], ["AN_Popo_06_sway"], "sleepy", -8, bob=0.02)
                else:
                    actors[cid] = actor([pos[0] + 0.9, 0.75, 0.30],
                                        ["AN_Popo_seated_answer", "AN_Popo_stretch"], "sleepy", rot)
            else:
                actors[cid] = actor(pos, ["AN_Popo_06_sway"], "happy", rot)
        framing = s.get("framing", "Wide")
        focus_x = slots[len(slots) // 2][0]
        if kind == "latihan":
            focus_x = 0.4
        if kind == "tidur":
            focus_x = -0.4
        camera = WIDE if framing == "Wide" else (CU(focus_x) if "Close" in framing else MED(focus_x))
        shot = {"title": s["title"], "dur": s["dur"], "framing": framing,
                "env": s["env"], "camera": camera, "actors": actors,
                "dialog": [{"speaker": d["speaker"], "text": d["text"]}
                           for d in s.get("dialog", []) if d["speaker"] in cast or True]}
        if badge:
            shot["badge"] = badge
        if kind == "petualangan" and i == len(video["shots"]) - 1:
            shot["props"] = [{"type": "box", "pos": [0.0, -0.7, 0]}]
            shot["cardText"] = "HARTA KARUN\nDITEMUKAN!"
        if kind == "tidur" and i == len(video["shots"]) - 1:
            shot["cardText"] = "SELAMAT TIDUR"
        if kind == "dance" and i == 0:
            shot["cardText"] = video["title"].upper()
        shots.append(shot)
    # pembicara dialog yang tak tampil: tetap masuk cast (parkir) agar subtitle sah
    return {"id": video["id"], "title": video["title"], "kind": kind,
            "blendName": BLEND.get(kind, video["id"].title()),
            "cast": sorted(cast, key=lambda c: ["popo", "cupi", "bambang", "belang", "bobol", "ido", "naoki"].index(c)),
            "shots": shots}


def main():
    src = Path(sys.argv[1]); out_root = Path(sys.argv[2])
    data = json.loads(src.read_text(encoding="utf-8"))
    for video in data["videos"]:
        spec = stage(video)
        out = out_root / video["id"]
        out.mkdir(parents=True, exist_ok=True)
        (out / "spec.json").write_text(json.dumps(spec, indent=1, ensure_ascii=False), encoding="utf-8")
        print(video["id"], spec["title"], sum(s["dur"] for s in spec["shots"]), "dtk",
              len(spec["shots"]), "shot cast", spec["cast"])


if __name__ == "__main__":
    main()
