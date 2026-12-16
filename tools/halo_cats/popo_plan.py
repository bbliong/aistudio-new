"""Indonesian script to a single-actor shot list at 24 fps."""
import re

ACTIONS = {"diam", "garuk", "ambil", "taruh", "lompat", "mohon", "bicara", "jelas"}


def plan(script):
    held = False
    result = []
    for line in script["lines"]:
        text = line.get("text", "").strip()
        words = set(re.findall(r"\w+", text.lower()))
        mood = ("cemas" if words & {"takut", "cemas", "sedih", "aduh"} else
                "penasaran" if "?" in text else
                "senang" if words & {"wah", "hore", "senang", "asyik", "cantiknya"} else "tenang")
        action = line.get("action")
        if not action:
            if not text:
                action = "garuk" if line.get("pause", 1) >= 2.5 else "diam"
            elif words & {"jangan", "tidak", "nggak"}:
                action = "bicara"
            elif words & {"ambil", "angkat", "mengambil"}:
                action = "ambil"
            elif words & {"taruh", "letakkan", "turunkan"}:
                action = "taruh"
            elif words & {"hore", "lompat"}:
                action = "lompat"
            elif words & {"tolong", "mohon"}:
                action = "mohon"
            elif words & {"begini", "jadi", "karena"}:
                action = "jelas"
            else:
                action = "bicara"
        if action not in ACTIONS or (action == "taruh" and not held) or (held and action not in {"taruh", "diam", "bicara"}):
            raise ValueError(f"Gerakan tidak sesuai dengan status tangan: {action}, memegang={held}")
        duration = max(24, round(24 * (len(text)/13 + .42 if text else line.get("pause", 1))))
        result.append(dict(text=text, mood=mood, action=action, held=held, duration=duration))
        held = (held or action == "ambil") and action != "taruh"
    if not result:
        raise ValueError("Naskah kosong")
    return result
