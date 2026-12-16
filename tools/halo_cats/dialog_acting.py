"""Shared acting decisions, extreme-emotion 3-phase profiles, and 24 fps WAV envelopes."""
from array import array
import math
import re
import wave

CATS = {"popo","ido","bambang","belang","bobol","cupi","ireng","pobi","pobo","poncat","pontu"}

EXTREME_EMOTIONS = ("laugh", "cry", "angry", "fear", "shy")
EXTREME_LABELS = {
    "laugh": "Tertawa Lepas",
    "cry": "Menangis",
    "angry": "Marah",
    "fear": "Takut",
    "shy": "Malu",
}


def emotion(text, previous=""):
    words = set(re.findall(r"\w+", text.lower()))
    if words & {"haha","hahaha","wkwk","ketawa","tertawa","lucu","ngakak"}:
        return "laugh"
    if words & {"huhu","hiks","nangis","menangis","terisak"}:
        return "cry"
    if words & {"marah","kesal","sebal","geram","hentikan","awas"}:
        return "angry"
    if words & {"takut","seram","hantu","ngeri","gemetar"}:
        return "fear"
    if words & {"malu","ups","hehe","sungkan","grogi"}:
        return "shy"
    if words & {"cemas","hilang","aduh","jangan","sedih"}:
        return "worried"
    if words & {"eh","hah","loh","kaget"}:
        return "surprise"
    if words & {"hore","ayo","asyik","berhasil","coba"}:
        return "joy"
    if "?" in text:
        return "curious"
    if "?" in previous or words & {"iya","tenang","makasih"}:
        return "warm"
    return "alert" if "!" in text else "warm"


def envelope(path):
    with wave.open(str(path),"rb") as wav:
        if wav.getsampwidth()!=2 or wav.getnchannels() not in (1,2):
            raise ValueError("Gunakan WAV PCM 16 bit mono atau stereo")
        rate = wav.getframerate()*wav.getnchannels()
        raw = array("h",wav.readframes(wav.getnframes()))
    if not raw:
        raise ValueError("Audio kosong")
    levels = []
    for i in range(math.ceil(len(raw)*24/rate)):
        part = raw[i*rate//24:(i+1)*rate//24]
        levels.append(math.sqrt(sum(x*x for x in part)/max(1,len(part))))
    peak = max(120, sorted(levels)[int(.92*len(levels))])
    return [min(1,max(0,(v-peak*.055)/peak)**.6) for v in levels]


def ease(x):
    x = min(1,max(0,x))
    return x*x*(3-2*x)


def extreme_phase(frame, total=54):
    """Map 1-based local frame into 3 acting beats: sebelum (setup/anticipation), puncak (peak), pulih (recovery).

    Returns dict(phase, label, setup, peak, recover, envelope, u).
    """
    f = max(1, min(total, frame))
    u = (f - 1) / max(1, total - 1)
    # Boundaries scaled to total (default 54f @ 24fps = 2.25s):
    # Sebelum: 1..14 (anticipation ramps in 5..13), Puncak: 15..38 (full peak 18..36), Pulih: 39..54 (settles 39..54)
    p1 = round(total * (14 / 54))
    p2 = round(total * (38 / 54))
    if f <= p1:
        phase, label = "sebelum", "Sebelum"
    elif f <= p2:
        phase, label = "puncak", "Puncak"
    else:
        phase, label = "pulih", "Pulih"

    # Smooth anticipation bell peaking around frame 10..12 right before explosion into peak
    antic_in = ease((f - 4) / max(1, p1 * 0.45))
    antic_out = 1.0 - ease((f - (p1 - 2)) / max(1, total * 0.10))
    setup = max(0.0, antic_in * antic_out)

    # Peak intensity envelope: rapid snap-in from p1-1 -> p1+4, sustained hold to p2-2, smooth release into pulih
    peak_in = ease((f - (p1 - 1)) / max(1, total * 0.095))
    peak_out = 1.0 - ease((f - (p2 - 2)) / max(1, total * 0.16))
    peak = max(0.0, peak_in * peak_out)

    # Recovery settle wave peaking mid-pulih (frames p2+2 .. total-3) then relaxing cleanly to rest
    rec_in = ease((f - (p2 - 1)) / max(1, total * 0.09))
    rec_out = 1.0 - ease((f - (total - 6)) / max(1, total * 0.11))
    recover = max(0.0, rec_in * rec_out)

    return dict(
        phase=phase,
        label=label,
        setup=setup,
        peak=peak,
        recover=recover,
        envelope=peak,
        u=u,
    )


def extreme_acting(mood, frame, total=54, side=1):
    """Evaluate full facial + upper-body extreme acting controls for 3 phases (sebelum -> puncak -> pulih).

    Returns a dictionary of rig-ready parameters shared by both standalone extreme demos and direct_dialog.py.
    """
    if mood not in EXTREME_EMOTIONS:
        raise ValueError(f"Emosi ekstrem tidak dikenal: {mood}")
    ph = extreme_phase(frame, total)
    s, p, r = ph["setup"], ph["peak"], ph["recover"]
    t = frame - 1
    # Recovery settle blink around 62% of pulih phase
    rec_blink_center = round(total * 0.82)
    rec_blink = max(0.0, 1.0 - abs(frame - rec_blink_center) / 2.6) * r

    # Defaults at neutral rest
    out = dict(
        phase=ph["phase"],
        phaseLabel=ph["label"],
        setup=s,
        peak=p,
        recover=r,
        gazeX=0.0,
        gazeY=0.0,
        headPitch=0.0,      # + = down, - = up
        headYaw=0.0,
        headTilt=0.0,
        chestPitch=0.0,     # + = lean forward, - = lean back
        chestTilt=0.0,
        hipsZ=0.0,          # vertical bounce/dip
        hipsY=0.0,          # forward/back recoil
        browY_L=0.0,
        browY_R=0.0,
        browRot_L=0.0,      # radians Z: negative = inner-up sad/worried, positive = inner-down angry
        browRot_R=0.0,      # radians Z: positive = inner-up sad/worried, negative = inner-down angry
        lidTop_L=0.0,
        lidTop_R=0.0,
        lidBot_L=0.0,
        lidBot_R=0.0,
        squint_L=0.0,
        squint_R=0.0,
        smileLid=0.0,
        ear_L=0.0,          # positive = perked up, negative = drooped/flattened
        ear_R=0.0,
        earTip=0.0,
        tailWag=0.0,
        armRaise_L=0.0,     # pose helper scalar (0..1)
        armRaise_R=0.0,
        armMode="rest",     # laugh|cry|angry|fear|shy
        handProp="Santai",  # Santai|Kepal|Buka|Tunjuk|Genggam
        handAmount=0.0,
        mouth={"Smile": 0.08 * (1.0 - p)},
        tearAlpha=0.0,
        tearDrop=0.0,
        blushBoost=0.0,
        angerMark=0.0,
    )

    if mood == "laugh":
        chuckle = math.sin(t * 0.85)
        bounce = abs(math.sin(t * 0.85))
        # Sebelum: brief amused eye-crinkle + inhale dip; Puncak: thrown head back, joyful smile lids, big Laugh mouth; Pulih: warm smile sigh
        out.update(
            gazeX=side * (0.015 * s),
            gazeY=0.020 * s - 0.012 * p,
            headPitch=0.10 * s - (0.28 + 0.08 * chuckle) * p + 0.05 * r,
            headYaw=side * (0.04 * s + 0.07 * math.sin(t * 0.42) * p),
            headTilt=side * (-0.08 * s + (0.14 + 0.08 * chuckle) * p - 0.04 * r),
            chestPitch=0.06 * s - (0.16 + 0.05 * bounce) * p + 0.03 * r,
            hipsZ=-0.03 * s + 0.045 * bounce * p,
            browY_L=0.014 * s + (0.038 + 0.008 * bounce) * p + 0.010 * r,
            browY_R=0.014 * s + (0.038 + 0.008 * bounce) * p + 0.010 * r,
            browRot_L=-0.08 * p,
            browRot_R=0.08 * p,
            smileLid=0.96 * p,
            squint_L=0.35 * s + 0.72 * p + 0.36 * r,
            squint_R=0.35 * s + 0.72 * p + 0.36 * r,
            lidTop_L=rec_blink * 0.75,
            lidTop_R=rec_blink * 0.75,
            ear_L=0.08 * s + (0.24 + 0.08 * bounce) * p + 0.06 * r,
            ear_R=0.08 * s + (0.24 + 0.08 * bounce) * p + 0.06 * r,
            earTip=0.12 * chuckle * p,
            tailWag=0.45 * math.sin(t * 0.65) * (0.3 + 0.7 * p),
            armRaise_L=p,
            armRaise_R=p,
            armMode="laugh",
            handProp="Buka",
            handAmount=0.85 * p,
            mouth={
                "Laugh": 0.92 * p,
                "Grin": 0.25 * s + 0.14 * p,
                "Smile": 0.38 * s + 0.62 * r + 0.10 * (1.0 - p),
            },
            blushBoost=0.65 * p + 0.25 * r,
        )

    elif mood == "cry":
        sob = math.sin(t * 0.72)
        quiver = math.sin(t * 1.65)
        # Sebelum: lower lip tremble, eyes glistening/looking down; Puncak: bowed head, shut trembling lids, tears streaming, Quiver+Frown; Pulih: sniffle & soft lift
        out.update(
            gazeX=side * (-0.018 * s),
            gazeY=-0.052 * s - 0.045 * p - 0.025 * r,
            headPitch=0.14 * s + (0.26 + 0.045 * sob) * p + 0.12 * r,
            headYaw=side * (0.04 * quiver * p),
            headTilt=side * (0.10 * s + (0.16 + 0.04 * sob) * p + 0.08 * r),
            chestPitch=0.08 * s + (0.20 + 0.05 * abs(sob)) * p + 0.08 * r,
            hipsZ=-0.02 * s - (0.055 + 0.02 * abs(sob)) * p - 0.02 * r,
            browY_L=0.018 * s + 0.032 * p + 0.012 * r,
            browY_R=0.018 * s + 0.032 * p + 0.012 * r,
            browRot_L=-0.22 * s - 0.42 * p - 0.18 * r,
            browRot_R=0.22 * s + 0.42 * p + 0.18 * r,
            lidTop_L=min(1.0, 0.28 * s + (0.72 + 0.08 * abs(quiver)) * p + 0.25 * r + rec_blink * 0.7),
            lidTop_R=min(1.0, 0.28 * s + (0.72 + 0.08 * abs(quiver)) * p + 0.25 * r + rec_blink * 0.7),
            lidBot_L=0.22 * s + 0.42 * p + 0.14 * r,
            lidBot_R=0.22 * s + 0.42 * p + 0.14 * r,
            squint_L=0.25 * s + 0.65 * p + 0.20 * r,
            squint_R=0.25 * s + 0.65 * p + 0.20 * r,
            ear_L=-0.18 * s - (0.42 + 0.04 * abs(sob)) * p - 0.18 * r,
            ear_R=-0.18 * s - (0.42 + 0.04 * abs(sob)) * p - 0.18 * r,
            earTip=-0.12 * p,
            tailWag=-0.06 * p,
            armRaise_L=p,
            armRaise_R=p,
            armMode="cry",
            handProp="Kepal",
            handAmount=0.55 * p,
            mouth={
                "Quiver": 0.42 * s + (0.82 + 0.14 * abs(quiver)) * p + 0.22 * r,
                "Frown": 0.35 * s + 0.42 * p + 0.35 * r,
                "Jaw Mid": 0.42 * p,
            },
            tearAlpha=min(1.0, 0.25 * s + 1.0 * p + 0.35 * r),
            tearDrop=(t % 14) / 14.0,
            blushBoost=0.35 * p,
        )

    elif mood == "angry":
        tremor = math.sin(t * 1.45)
        # Sebelum: sharp glare inhale & slight rear back; Puncak: forward chin thrust, deep V brows, Snarl mouth, clenched fists; Pulih: huff & release
        out.update(
            gazeX=side * (0.028 * s + 0.012 * p),
            gazeY=0.022 * p,
            headPitch=-0.08 * s + (0.18 + 0.025 * tremor) * p + 0.05 * r,
            headYaw=side * (-0.06 * s + 0.03 * tremor * p),
            headTilt=side * (-0.08 * s + 0.06 * p),
            chestPitch=-0.06 * s + 0.17 * p + 0.04 * r,
            hipsZ=0.02 * s - 0.045 * p,
            hipsY=0.04 * s - 0.06 * p,
            browY_L=-0.004 * s - 0.008 * p - 0.004 * r,
            browY_R=-0.004 * s - 0.008 * p - 0.004 * r,
            browRot_L=0.22 * s + 0.56 * p + 0.16 * r,
            browRot_R=-0.22 * s - 0.56 * p - 0.16 * r,
            lidTop_L=min(1.0, 0.18 * s + 0.44 * p + 0.14 * r + rec_blink * 0.8),
            lidTop_R=min(1.0, 0.18 * s + 0.44 * p + 0.14 * r + rec_blink * 0.8),
            lidBot_L=0.14 * s + 0.32 * p + 0.08 * r,
            lidBot_R=0.14 * s + 0.32 * p + 0.08 * r,
            squint_L=0.15 * s + 0.42 * p + 0.10 * r,
            squint_R=0.15 * s + 0.42 * p + 0.10 * r,
            ear_L=-0.16 * s - 0.44 * p - 0.14 * r,
            ear_R=-0.16 * s - 0.44 * p - 0.14 * r,
            earTip=-0.16 * p,
            tailWag=0.35 * math.sin(t * 1.1) * p,
            armRaise_L=p,
            armRaise_R=p,
            armMode="angry",
            handProp="Kepal",
            handAmount=0.35 * s + 1.0 * p,
            mouth={
                "Snarl": 0.32 * s + 1.0 * p + 0.18 * r,
                "Jaw Mid": 0.22 * p,
                "Frown": 0.25 * s + 0.25 * r,
            },
            angerMark=p,
        )

    elif mood == "fear":
        shiver = math.sin(t * 2.2)
        # Sebelum: sudden wide-eyed darting glance; Puncak: recoil backward, wide staring eyes, high worried brows, Mouth O + Quiver gasp, defensive paws up; Pulih: nervous exhale & lower shoulders
        out.update(
            gazeX=side * (0.048 * s + 0.025 * math.sin(t * 0.55) * p),
            gazeY=0.025 * s + 0.028 * p - 0.015 * r,
            headPitch=-0.06 * s - (0.14 + 0.025 * shiver) * p + 0.08 * r,
            headYaw=side * (0.08 * s + 0.055 * shiver * p),
            headTilt=side * (-0.06 * s - (0.12 + 0.04 * shiver) * p),
            chestPitch=-0.12 * p + 0.06 * r,
            hipsZ=0.03 * s - 0.065 * p - 0.02 * r,
            hipsY=0.10 * p + 0.03 * r,
            browY_L=0.026 * s + (0.055 + 0.006 * abs(shiver)) * p + 0.018 * r,
            browY_R=0.026 * s + (0.055 + 0.006 * abs(shiver)) * p + 0.018 * r,
            browRot_L=-0.16 * s - 0.34 * p - 0.12 * r,
            browRot_R=0.16 * s + 0.34 * p + 0.12 * r,
            lidTop_L=rec_blink * 0.85,
            lidTop_R=rec_blink * 0.85,
            lidBot_L=0.0,
            lidBot_R=0.0,
            squint_L=0.0,
            squint_R=0.0,
            ear_L=-0.14 * s - (0.48 + 0.04 * abs(shiver)) * p - 0.16 * r,
            ear_R=-0.14 * s - (0.48 + 0.04 * abs(shiver)) * p - 0.16 * r,
            earTip=-0.15 * p,
            tailWag=0.06 * shiver * p,
            armRaise_L=p,
            armRaise_R=p,
            armMode="fear",
            handProp="Buka",
            handAmount=0.45 * s + 0.95 * p,
            mouth={
                "Mouth O": 0.25 * s + 0.56 * p,
                "Quiver": 0.20 * s + (0.46 + 0.14 * abs(shiver)) * p + 0.22 * r,
                "Frown": 0.20 * r,
            },
        )

    elif mood == "shy":
        fidget = math.sin(t * 0.45)
        # Sebelum: shy upward peek; Puncak: chin tuck, tilted head, averted sideways gaze, asymmetric raised brow, soft cheek squint, bashful Smirk+Smile, tucked paws; Pulih: gentle warm peek back
        out.update(
            gazeX=side * (0.025 * s - 0.058 * p + 0.018 * r),
            gazeY=0.010 * s - 0.032 * p - 0.010 * r,
            headPitch=0.06 * s + (0.20 + 0.025 * fidget) * p + 0.08 * r,
            headYaw=side * (-0.06 * s - 0.18 * p - 0.05 * r),
            headTilt=side * (0.08 * s + (0.24 + 0.04 * fidget) * p + 0.10 * r),
            chestPitch=0.04 * s + 0.10 * p + 0.03 * r,
            chestTilt=side * (0.08 * p),
            hipsZ=-0.02 * p,
            browY_L=0.012 * s + 0.032 * p + 0.010 * r,
            browY_R=0.006 * s + 0.012 * p + 0.005 * r,
            browRot_L=-0.12 * s - 0.26 * p - 0.08 * r,
            browRot_R=0.06 * s + 0.14 * p + 0.05 * r,
            lidTop_L=min(1.0, 0.10 * s + 0.22 * p + rec_blink * 0.85),
            lidTop_R=min(1.0, 0.10 * s + 0.22 * p + rec_blink * 0.85),
            lidBot_L=0.10 * s + 0.18 * p + 0.06 * r,
            lidBot_R=0.10 * s + 0.18 * p + 0.06 * r,
            squint_L=0.18 * s + 0.54 * p + 0.24 * r,
            squint_R=0.18 * s + 0.54 * p + 0.24 * r,
            ear_L=-0.08 * s - 0.22 * p - 0.08 * r,
            ear_R=-0.04 * s - 0.14 * p - 0.05 * r,
            earTip=0.06 * fidget * p,
            tailWag=0.22 * fidget * p,
            armRaise_L=p,
            armRaise_R=p,
            armMode="shy",
            handProp="Santai",
            handAmount=0.0,
            mouth={
                "Smirk.L": 0.22 * s + 0.56 * p + 0.18 * r,
                "Smile": 0.20 * s + 0.36 * p + 0.42 * r + 0.08 * (1.0 - p),
            },
            blushBoost=0.35 * s + 1.0 * p + 0.45 * r,
        )

    return out


def acting(beat, frame, talk, side):
    t = frame-beat["start"]
    n = beat["end"]-beat["start"]
    mood = beat["emotion"]
    lag = 0 if talk else 5
    def pulse(start, rise, hold, fall):
        x = t-lag-start
        return ease(x/rise)*(1-ease((x-rise-hold)/fall))
    accent = pulse(0,5,4,10)+.64*pulse(n*.53,5,3,9)
    happy = mood in ("joy","warm","laugh") or (not talk and mood=="curious")
    question = mood in ("curious","surprise")
    look_down = beat["focus"]=="ball"
    look = pulse(0,3,n*.52,5) if look_down else 0
    nod = pulse(3,6,1,8)-.46*pulse(12,6,1,6)
    smile = pulse(n*.39,6,n*.18,7) if happy else 0
    blink = pulse(n*.31 if talk else 8,2,1,3) if not question and not happy else 0
    gain = 1 if talk else .72

    res = dict(gazeX=side*(.053-.032*look+.01*accent),gazeY=-.069*look+.018*accent,
               tilt=side*(.19 if question else -.10)*accent,
               pitch=(.25*pulse(3,6,n*.40,7) if look_down else (-.13 if question else .13)*nod),
               brow=(.034 if question else .019)*accent*gain,
               squint=.34*smile,blink=blink,smile=smile,
               ear=pulse(2,3,1,7)*.24, worried=mood in ("worried","cry","fear"),
               extreme=None)
    if mood in EXTREME_EMOTIONS:
        ex = extreme_acting(mood, max(1, t - lag + 1), max(12, n + 1), side=side)
        w = 1.0 if talk else 0.55
        res["extreme"] = {k: (v * w if isinstance(v, (int, float)) else v) for k, v in ex.items()}
        res["extreme"]["mouth"] = {k: v * w for k, v in ex["mouth"].items()}
        res["gazeX"] = res["gazeX"] * (1.0 - 0.6 * w) + ex["gazeX"] * w
        res["gazeY"] = res["gazeY"] * (1.0 - 0.6 * w) + ex["gazeY"] * w
        res["pitch"] = ex["headPitch"] * w
        res["tilt"] = ex["headTilt"] * w
        res["smile"] = max(res["smile"], ex["smileLid"] * w)
        res["squint"] = max(ex["squint_L"], ex["squint_R"]) * w
        res["blink"] = max(ex["lidTop_L"], ex["lidTop_R"]) * w
        res["ear"] = ex["ear_L"] * w
    return res
