"""Resolve a script against the motion manifests, without loading Blender."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CUES = {"dorong bola":44, "ambil bintang":10, "tangkap bola":11, "baca buku":48,
        "peluk":53, "gendong":13, "merangkak":35, "mengintip":38, "lari":22,
        "tidur":14, "bangun":15, "lompat":9, "tertawa bersama":56}


def catalog():
    path = ROOT / "characters/ido/gerak-popo/gerak.json"
    entries = json.loads(path.read_text(encoding="utf8"))["actions"]
    starts = {}
    for item in entries:
        pack = item["pack"]
        if pack not in starts:
            file = "studi.json" if pack=="studi-gerak" else "gerak.json"
            data = json.loads((ROOT/"characters/popo"/pack/file).read_text(encoding="utf8"))
            if isinstance(data, dict):
                data = data["studies"]
            starts[pack] = {a["action"]:a for a in data}
        local = starts[pack][item["action"]]
        item["sourceStart"] = local["start"]
        item["sourceBlend"] = item["sourceBlend"].replace(chr(92), "/")
        if local["end"]-local["start"]+1 != item["length"] or not (ROOT/item["sourceBlend"]).is_file():
            raise ValueError(item["action"])
    return {a["index"]:a for a in entries}


def choose(text):
    words = set(re.findall(r"\w+", text.lower()))
    if words & {"jangan","takut","ragu","cemas"}:
        return 65
    if words & {"tolong","mohon","boleh"}:
        return 69
    if words & {"lihat","sana","tunjuk"}:
        return 1
    if words & {"ayo","mari","coba"}:
        return 8
    if "?" in text:
        return 4
    if words & {"hore","asyik","hebat"}:
        return 5
    return 66


if __package__:
    from .dialog_acting import CATS, emotion, envelope
else:
    from dialog_acting import CATS, emotion, envelope


def schedule(script, base=ROOT):
    partner = script.get("partner","ido")
    if partner not in CATS-{"popo"}:
        raise ValueError("Partner tidak dikenal")
    previous = ""
    items = catalog()
    by_name = {a["action"]:i for i,a in items.items()}
    result = []
    start = 1
    for row in script["lines"]:
        text = row.get("text","").strip()
        speaker = row.get("speaker")
        cue = row.get("cue")
        if cue is not None and (text or "action" in row):
            raise ValueError("Pisahkan cue dan dialog")
        key = CUES.get(cue,cue) if cue is not None else row.get("action",choose(text))
        item = items[by_name.get(key,key)]
        if text and (speaker not in ("popo",partner) or not item["soloClean"]):
            raise ValueError("Dialog perlu pembicara dan aksi solo. Pisahkan adegan properti.")
        if not text and cue is None and "action" not in row:
            raise ValueError("Baris kosong")
        n = max(36,round(24*(len(text)/13+.45))) if text else item["length"]
        levels = envelope(base/row["audio"]) if row.get("audio") else []
        if levels:
            n = len(levels)+8
        mood = row.get("emotion",emotion(text,previous))
        shot = "wide" if not result or not text or "ayo" in text.lower() else "medium" if mood in ("surprise","curious","joy") else "wide"
        result.append(dict(emotion=mood, shot=row.get("shot",shot), audio=row.get("audio"),
                           levels=levels, focus="ball" if cue=="dorong bola" or re.search(r"bola|lihat|coba",text.lower()) else "partner",
                           start=start,end=start+n-1,text=text,speaker=speaker if text else None,
                           motion=item))
        previous = text
        start += n
    if not result:
        raise ValueError("Naskah kosong")
    return result
