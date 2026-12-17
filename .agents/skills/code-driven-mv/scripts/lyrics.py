#!/usr/bin/env python3
"""lyrics.py — get a lyric timeline you can cut picture to (line + per-character timing).

  # 1) Official timed lyrics (best: QQ/NetEase/Apple .lrc). Credits are stripped, ends estimated, chars timed.
  python scripts/lyrics.py lrc song.lrc --out lyrics.json --audio song.mp3 [--vocals stems/vocals.wav]

  # 2) No lrc: transcribe with faster-whisper (word timestamps). Give the official text as a prompt if you have it.
  python scripts/lyrics.py transcribe song.mp3 --out asr.json --lang zh [--model large-v3] [--prompt-file official.txt]

  # 3) Official text (one line per lyric) + ASR timing -> exact text with ASR timing (fixes ASR typos).
  python scripts/lyrics.py align official.txt asr.json --out lyrics.json [--audio song.mp3]

  # exports / fixes
  python scripts/lyrics.py srt lyrics.json --out lyrics.srt
  python scripts/lyrics.py ass lyrics.json --out lyrics.ass          # karaoke {\\k} tags
  python scripts/lyrics.py shift lyrics.json --by -0.12              # global offset (seconds)

lyrics.json = {"lines":[{"i":0,"start":6.67,"end":9.2,"text":"雨不停下 不停下","words":[{"text":"雨","start":..,"end":..},...]}]}
Timing is ALWAYS proof-listened by the human afterwards (the agent cannot hear).
"""
import argparse, difflib, json, os, re, subprocess, sys
import numpy as np

CREDIT = re.compile(r'^\s*[^\s：:]{0,24}\s*(词|曲|作词|作曲|编曲|制作|监制|混音|母带|录音|吉他|贝斯|鼓|弦乐|和声|配唱|编程|程式|出品|发行|统筹|企划|OP|SP|Lyrics|Lyricist|Composer|Arrange|Arrangement|Produc|Mix|Master|Record|Guitar|Bass|Drum|Piano|Vocal|Programming|Studio)[^：:]{0,48}[：:]|^\s*.*Studio\s*\(', re.I)
TAG = re.compile(r'\[(\d+):(\d+(?:[.:]\d+)?)\]')
WTAG = re.compile(r'<(\d+):(\d+(?:\.\d+)?)>([^<]*)')
PUNCT = re.compile(r'[\s，。！？、；：,.!?;:\'"“”‘’（）()\[\]{}《》<>…—\-~·]')
CJK = re.compile(r'[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]')


def ts(m, s):
    return int(m) * 60 + float(s.replace(':', '.'))


def tokens(text):
    """Split into timing units: each CJK char, each latin word. Keeps spaces out."""
    out = []
    for m in re.finditer(r'[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]|[A-Za-z0-9\']+|[^\s]', text):
        out.append(m.group(0))
    return out


def estimate_words(line):
    toks = tokens(line['text'])
    toks_t = [t for t in toks if not PUNCT.fullmatch(t)]
    if not toks_t:
        line['words'] = []
        return line
    w = np.array([1.0 if CJK.match(t) else 0.5 + len(t) / 4 for t in toks_t])
    w[-1] *= 1.7  # phrase endings are held
    d = line['end'] - line['start']
    cum = np.r_[0, np.cumsum(w)] / w.sum() * d + line['start']
    line['words'] = [{'text': t, 'start': round(float(cum[i]), 3), 'end': round(float(cum[i + 1]), 3)} for i, t in enumerate(toks_t)]
    return line


def vocal_curve(audio, vocals=None, sr=11025, hop=256):
    src = vocals or audio
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32)
    import librosa
    if not vocals:  # emphasise the vocal band of a full mix
        S = np.abs(librosa.stft(y, n_fft=1024, hop_length=hop))
        f = librosa.fft_frequencies(sr=sr, n_fft=1024)
        e = S[(f > 250) & (f < 3500)].sum(axis=0)
        h, p = librosa.decompose.hpss(S)
        e = h[(f > 250) & (f < 3500)].sum(axis=0)
    else:
        e = librosa.feature.rms(y=y, frame_length=1024, hop_length=hop)[0]
    e = np.log1p(e / (np.median(e) + 1e-9))
    e = (e - np.percentile(e, 5)) / (np.percentile(e, 98) - np.percentile(e, 5) + 1e-9)
    onset = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
    return np.clip(e, 0, 1), onset / (onset.max() + 1e-9), sr / hop


def refine(lines, audio, vocals=None, max_shift=0.25):
    """Snap starts to vocal onsets nearby; estimate ends where the voice actually stops."""
    e, onset, rate = vocal_curve(audio, vocals)
    for k, l in enumerate(lines):
        f0 = int(l['start'] * rate)
        lo, hi = max(0, f0 - int(max_shift * rate)), min(len(onset) - 1, f0 + int(max_shift * rate))
        if hi > lo:
            seg = onset[lo:hi] * (1 - 0.35 * np.abs(np.arange(lo, hi) - f0) / (max_shift * rate))
            j = lo + int(np.argmax(seg))
            if onset[j] > 0.15:
                l['start'] = round(j / rate, 3)
        nxt = lines[k + 1]['start'] if k + 1 < len(lines) else l['start'] + 12
        n_units = max(1, len([t for t in tokens(l['text']) if not PUNCT.fullmatch(t)]))
        f = int((l['start'] + min(n_units * 0.16, (nxt - l['start']) * 0.6)) * rate)
        fend = int((nxt - 0.06) * rate)
        quiet = 0
        end_f = fend
        thr = 0.22
        while f < fend and f < len(e):
            quiet = quiet + 1 if e[f] < thr else 0
            if quiet > 0.28 * rate:
                end_f = f - quiet + int(0.12 * rate)
                break
            f += 1
        l['end'] = round(max(l['start'] + 0.8, min(end_f / rate, nxt - 0.06)), 3)
    return lines


def finish(lines, out, audio=None, vocals=None, do_refine=True):
    lines = [l for l in lines if l['text'].strip()]
    lines.sort(key=lambda l: l['start'])
    if audio and do_refine:
        try:
            lines = refine(lines, audio, vocals)
        except Exception as ex:
            print('[lyrics] refine skipped:', ex)
    for i, l in enumerate(lines):
        l['i'] = i
        if not l.get('words') or l.get('_estimated', True):
            estimate_words(l)
        l.pop('_estimated', None)
    json.dump({'lines': lines}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'[lyrics] {len(lines)} lines -> {out}')
    write_srt(lines, os.path.splitext(out)[0] + '.srt')
    return lines


def cmd_lrc(a):
    raw = open(a.lrc, encoding='utf-8-sig', errors='ignore').read().splitlines()
    items = []
    for row in raw:
        tags = TAG.findall(row)
        if not tags:
            continue
        text = TAG.sub('', row).strip()
        words = None
        if WTAG.search(text):  # enhanced LRC
            words = [{'text': w.strip(), 'start': ts(m, s)} for m, s, w in WTAG.findall(text) if w.strip()]
            text = ''.join(w for _, _, w in WTAG.findall(text)).strip()
        for m, s in tags:
            items.append({'start': ts(m, s) + a.offset, 'text': text, 'words': words})
    items.sort(key=lambda x: x['start'])
    lines = []
    for k, it in enumerate(items):
        t = it['text']
        if not t or CREDIT.search(t):
            continue
        if k < 3 and re.search(r'\s[-–]\s', t) and it['start'] < 2:  # "歌名 - 歌手" header
            continue
        lines.append(it)
    for k, l in enumerate(lines):
        nxt = lines[k + 1]['start'] if k + 1 < len(lines) else l['start'] + 8
        n = max(1, len(tokens(l['text'])))
        l['end'] = round(min(nxt - 0.06, l['start'] + n * 0.42 + 1.4), 3)
        l['start'] = round(l['start'], 3)
        if l['words']:
            ws = l['words']
            for j, w in enumerate(ws):
                w['end'] = ws[j + 1]['start'] if j + 1 < len(ws) else l['end']
            l['_estimated'] = False
    finish(lines, a.out, a.audio, a.vocals, not a.no_refine)


def cmd_transcribe(a):
    from faster_whisper import WhisperModel
    prompt = open(a.prompt_file, encoding='utf-8').read()[:800] if a.prompt_file else None
    model = WhisperModel(a.model, device=a.device, compute_type=a.compute)
    src = a.vocals or a.audio
    segs, info = model.transcribe(src, language=a.lang, word_timestamps=True, vad_filter=False, beam_size=5,
                                  initial_prompt=prompt, condition_on_previous_text=False)
    lines = []
    for s in segs:
        words = [{'text': w.word.strip(), 'start': round(w.start, 3), 'end': round(w.end, 3)} for w in (s.words or []) if w.word.strip()]
        lines.append({'start': round(s.start, 3), 'end': round(s.end, 3), 'text': s.text.strip(), 'words': words, '_estimated': False})
        print(f"[{s.start:7.2f} - {s.end:7.2f}] {s.text.strip()}")
    json.dump({'lines': lines, 'language': info.language}, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'[lyrics] ASR {len(lines)} segments -> {a.out}  (next: align with the official text)')


def cmd_align(a):
    off = [l.strip() for l in open(a.text, encoding='utf-8-sig').read().splitlines()]
    off = [TAG.sub('', l).strip() for l in off]
    off = [l for l in off if l and not CREDIT.search(l)]
    asr = json.load(open(a.asr, encoding='utf-8'))['lines']
    # ASR char stream with times
    a_chars, a_t = [], []
    for l in asr:
        ws = l.get('words') or [{'text': l['text'], 'start': l['start'], 'end': l['end']}]
        for w in ws:
            cs = [c for c in w['text'] if not PUNCT.fullmatch(c)]
            for j, c in enumerate(cs):
                d = (w['end'] - w['start']) / max(1, len(cs))
                a_chars.append(c.lower()); a_t.append((w['start'] + d * j, w['start'] + d * (j + 1)))
    o_chars, o_line = [], []
    for li, l in enumerate(off):
        for c in l:
            if not PUNCT.fullmatch(c):
                o_chars.append(c.lower()); o_line.append(li)
    sm = difflib.SequenceMatcher(a=o_chars, b=a_chars, autojunk=False)
    times = [None] * len(o_chars)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = a_t[blk.b + k]
    known = [i for i, t in enumerate(times) if t]
    if not known:
        sys.exit('no overlap between official text and ASR — check language / file')
    ks = np.array(known); st = np.array([times[i][0] for i in known]); en = np.array([times[i][1] for i in known])
    for i in range(len(times)):
        if times[i] is None:
            times[i] = (float(np.interp(i, ks, st)), float(np.interp(i, ks, en)))
    matched = len(known) / max(1, len(o_chars))
    lines = []
    for li, text in enumerate(off):
        idx = [i for i, x in enumerate(o_line) if x == li]
        if not idx:
            continue
        words = [{'text': o_chars[i] if not o_chars[i].isascii() else o_chars[i], 'start': round(times[i][0], 3), 'end': round(times[i][1], 3)} for i in idx]
        # restore original case/char from the official line
        oc = [c for c in text if not PUNCT.fullmatch(c)]
        for w, c in zip(words, oc):
            w['text'] = c
        lines.append({'start': words[0]['start'], 'end': words[-1]['end'], 'text': text, 'words': words, '_estimated': False})
    print(f'[lyrics] aligned {len(lines)} lines, {matched:.0%} of characters matched ASR directly')
    if matched < 0.6:
        print('[lyrics] WARNING: low match — timings in unmatched stretches are interpolated; proof-listen carefully')
    finish(lines, a.out, a.audio, a.vocals, False)


def srt_t(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)) % 1000:03d}"


def write_srt(lines, path):
    with open(path, 'w', encoding='utf-8') as f:
        for i, l in enumerate(lines):
            f.write(f"{i + 1}\n{srt_t(l['start'])} --> {srt_t(l['end'])}\n{l['text']}\n\n")
    print(f'[lyrics] -> {path}')


def cmd_srt(a):
    write_srt(json.load(open(a.json, encoding='utf-8'))['lines'], a.out)


def cmd_ass(a):
    L = json.load(open(a.json, encoding='utf-8'))['lines']
    def at(t):
        return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"
    head = """[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: K,Noto Serif SC,58,&H00EAF5FB,&H66EAF5FB,&H00141018,&H80000000,0,0,0,0,100,100,2,0,1,2,1,2,60,60,70,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"""
    rows = []
    for l in L:
        ws = l.get('words') or [{'text': l['text'], 'start': l['start'], 'end': l['end']}]
        body = ''.join(f"{{\\kf{max(1, int(round((w['end'] - w['start']) * 100)))}}}{w['text']}" for w in ws)
        rows.append(f"Dialogue: 0,{at(l['start'] - 0.15)},{at(l['end'] + 0.2)},K,,0,0,0,,{body}")
    open(a.out, 'w', encoding='utf-8').write(head + '\n'.join(rows) + '\n')
    print(f'[lyrics] -> {a.out}')


def cmd_shift(a):
    d = json.load(open(a.json, encoding='utf-8'))
    for l in d['lines']:
        l['start'] = round(l['start'] + a.by, 3); l['end'] = round(l['end'] + a.by, 3)
        for w in l.get('words', []):
            w['start'] = round(w['start'] + a.by, 3); w['end'] = round(w['end'] + a.by, 3)
    json.dump(d, open(a.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    write_srt(d['lines'], os.path.splitext(a.json)[0] + '.srt')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    p = sp.add_parser('lrc'); p.add_argument('lrc'); p.add_argument('--out', default='lyrics.json'); p.add_argument('--audio'); p.add_argument('--vocals'); p.add_argument('--offset', type=float, default=0); p.add_argument('--no-refine', action='store_true'); p.set_defaults(f=cmd_lrc)
    p = sp.add_parser('transcribe'); p.add_argument('audio'); p.add_argument('--vocals'); p.add_argument('--out', default='asr.json'); p.add_argument('--lang', default='zh'); p.add_argument('--model', default='large-v3'); p.add_argument('--device', default='auto'); p.add_argument('--compute', default='default'); p.add_argument('--prompt-file'); p.set_defaults(f=cmd_transcribe)
    p = sp.add_parser('align'); p.add_argument('text'); p.add_argument('asr'); p.add_argument('--out', default='lyrics.json'); p.add_argument('--audio'); p.add_argument('--vocals'); p.set_defaults(f=cmd_align)
    p = sp.add_parser('srt'); p.add_argument('json'); p.add_argument('--out', default='lyrics.srt'); p.set_defaults(f=cmd_srt)
    p = sp.add_parser('ass'); p.add_argument('json'); p.add_argument('--out', default='lyrics.ass'); p.set_defaults(f=cmd_ass)
    p = sp.add_parser('shift'); p.add_argument('json'); p.add_argument('--by', type=float, required=True); p.set_defaults(f=cmd_shift)
    a = ap.parse_args()
    a.f(a)


if __name__ == '__main__':
    main()
