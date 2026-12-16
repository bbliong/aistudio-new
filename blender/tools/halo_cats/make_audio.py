"""Musik latar sintesis stdlib (tanpa aset luar): arpeggio lembut per jenis video + SFX.

Usage: python3 make_audio.py --kind dance --dur 48 --out musik.wav [--sfx "73.5:duck,110:clap"]
"""
import argparse
import math
import struct
import wave

SR = 22050
# akor (Hz) per jenis: progresi ceria / tenang
PROG = {
    "episode": [(261.6, 329.6, 392.0), (349.2, 440.0, 523.3), (392.0, 493.9, 587.3), (261.6, 329.6, 392.0)],
    "dance":   [(261.6, 329.6, 392.0), (293.7, 370.0, 440.0), (329.6, 415.3, 493.9), (392.0, 493.9, 587.3)],
    "emosi":   [(261.6, 329.6, 392.0), (220.0, 261.6, 329.6), (349.2, 440.0, 523.3), (392.0, 493.9, 587.3)],
    "latihan": [(261.6, 329.6, 392.0), (392.0, 493.9, 587.3), (349.2, 440.0, 523.3), (392.0, 493.9, 587.3)],
    "petualangan": [(293.7, 370.0, 440.0), (261.6, 329.6, 392.0), (349.2, 440.0, 523.3), (392.0, 493.9, 587.3)],
    "tidur":   [(220.0, 261.6, 329.6), (174.6, 220.0, 261.6), (196.0, 246.9, 293.7), (220.0, 261.6, 329.6)],
}
TEMPO = {"dance": 0.30, "latihan": 0.36, "tidur": 0.85}  # detik per nada arpeggio


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--kind", default="episode")
    ap.add_argument("--dur", type=float, required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--sfx", default="")
    args = ap.parse_args()
    n = int(args.dur * SR)
    buf = [0.0] * n
    prog = PROG.get(args.kind, PROG["episode"])
    step = TEMPO.get(args.kind, 0.45)
    vol = 0.16 if args.kind == "tidur" else 0.22
    t = 0.0
    idx = 0
    while t < args.dur - 0.2:
        chord = prog[(idx // 6) % len(prog)]
        freq = chord[idx % 3] * (2.0 if idx % 6 >= 3 else 1.0)
        start = int(t * SR)
        length = int(step * 1.9 * SR)
        for i in range(length):
            if start + i >= n:
                break
            env = math.exp(-3.2 * i / length)
            tt = i / SR
            buf[start + i] += vol * env * (math.sin(2 * math.pi * freq * tt)
                                           + 0.35 * math.sin(4 * math.pi * freq * tt))
        # bass lembut tiap awal akor
        if idx % 6 == 0:
            bf = chord[0] / 2.0
            blen = int(step * 6 * SR)
            for i in range(blen):
                if start + i >= n:
                    break
                env = math.exp(-1.6 * i / blen)
                buf[start + i] += 0.14 * env * math.sin(2 * math.pi * bf * i / SR)
        # ketukan dance/latihan
        if args.kind in ("dance", "latihan") and idx % 2 == 0:
            for i in range(int(0.09 * SR)):
                if start + i >= n:
                    break
                env = math.exp(-28 * i / SR)
                buf[start + i] += 0.30 * env * math.sin(2 * math.pi * 95 * i / SR)
        t += step
        idx += 1
    for item in filter(None, args.sfx.split(",")):
        sec, kind = item.split(":")
        start = int(float(sec) * SR)
        if kind == "duck":  # Kiiik!
            for i in range(int(0.28 * SR)):
                if start + i >= n:
                    break
                tt = i / SR
                f = 1400 - 700 * tt / 0.28
                env = math.sin(math.pi * tt / 0.28)
                buf[start + i] += 0.35 * env * math.sin(2 * math.pi * f * tt)
        elif kind == "clap":
            for k in range(2):
                s0 = start + int(k * 0.22 * SR)
                for i in range(int(0.07 * SR)):
                    if s0 + i >= n:
                        break
                    env = math.exp(-45 * i / SR)
                    buf[s0 + i] += 0.30 * env * math.sin(2 * math.pi * 1800 * i / SR)
        elif kind == "pop":
            for i in range(int(0.12 * SR)):
                if start + i >= n:
                    break
                tt = i / SR
                buf[start + i] += 0.3 * math.exp(-30 * tt) * math.sin(2 * math.pi * (600 + 900 * tt) * tt)
    # fade out 1.5 dtk
    fade = int(1.5 * SR)
    for i in range(fade):
        if n - 1 - i >= 0:
            buf[n - 1 - i] *= i / fade
    peak = max(0.001, max(abs(v) for v in buf))
    scale = min(1.0, 0.89 / peak)
    with wave.open(args.out, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v * scale)) * 32767)) for v in buf))
    print(f"[audio] {args.out} {args.dur}s kind={args.kind}")


if __name__ == "__main__":
    main()
