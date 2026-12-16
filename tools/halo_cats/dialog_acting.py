"""Shared acting decisions and 24 fps WAV envelopes for Blender and the web."""
from array import array
import math
import re
import wave

CATS = {"popo","ido","bambang","belang","bobol","cupi","ireng","pobi","pobo","poncat","pontu"}


def emotion(text, previous=""):
    words = set(re.findall(r"\w+", text.lower()))
    if words & {"takut","cemas","hilang","aduh","jangan","sedih"}:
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


def acting(beat, frame, talk, side):
    t = frame-beat["start"]
    n = beat["end"]-beat["start"]
    mood = beat["emotion"]
    lag = 0 if talk else 5
    def pulse(start, rise, hold, fall):
        x = t-lag-start
        return ease(x/rise)*(1-ease((x-rise-hold)/fall))
    accent = pulse(0,5,4,10)+.64*pulse(n*.53,5,3,9)
    happy = mood in ("joy","warm") or (not talk and mood=="curious")
    question = mood in ("curious","surprise")
    look_down = beat["focus"]=="ball"
    look = pulse(0,3,n*.52,5) if look_down else 0
    nod = pulse(3,6,1,8)-.46*pulse(12,6,1,6)
    smile = pulse(n*.39,6,n*.18,7) if happy else 0
    blink = pulse(n*.31 if talk else 8,2,1,3) if not question and not happy else 0
    gain = 1 if talk else .72
    return dict(gazeX=side*(.053-.032*look+.01*accent),gazeY=-.069*look+.018*accent,
                tilt=side*(.19 if question else -.10)*accent,
                pitch=(.25*pulse(3,6,n*.40,7) if look_down else (-.13 if question else .13)*nod),
                brow=(.034 if question else .019)*accent*gain,
                squint=.34*smile,blink=blink,smile=smile,
                ear=pulse(2,3,1,7)*.24, worried=mood=="worried")
