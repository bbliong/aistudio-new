#!/usr/bin/env python3
"""analyze_audio.py — turn a song into the numbers every later step hangs on.

    python scripts/analyze_audio.py song.mp3 --out analysis/ [--fps 30] [--lyrics lyrics.json]
                                    [--separate] [--vocals v.wav --instrumental i.wav] [--meter 4]

Outputs (all in --out):
  analysis.json  bpm, beats, downbeats (bar grid), labelled sections + intensity, heavy hits (with hit-stop
                 flags), energy surges / drop-outs, integrated loudness — the timing truth for the storyboard
  frames.json    per-video-frame curves 0..1: rms, low, mid, high, onset, centroid, energy (slow), vocal
                 (vocal = vocal stem RMS when stems exist) — the engine reads these for audio-reactive motion
  energy.png     one picture of the whole song: energy, bass, sections, bars, hits, lyric lines (LOOK AT IT)
  analysis.md    human tables to paste into song.md (sections, intro beat map, hits, surges)

Section labels are a first draft from self-similarity + energy. Always proof-listen and fix in analysis.json.
If `allin1` is installed it is used for beats/downbeats/segments automatically (--engine librosa to skip).
"""
import argparse, json, math, os, re, shutil, subprocess, sys
import numpy as np

SR = 22050
HOP = 512


def log(*a):
    print('[analyze]', *a, flush=True)


def decode(path, sr=SR):
    cmd = ['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def loudness(path):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True, encoding='utf-8', errors='ignore')
    txt = p.stderr
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', txt)
    TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', txt)
    LRA = re.findall(r'LRA:\s+(-?[\d.]+) LU', txt)
    return {'integrated_lufs': float(I[-1]) if I else None, 'true_peak_dbtp': float(TP[-1]) if TP else None,
            'lra': float(LRA[-1]) if LRA else None}


def norm01(x, lo_p=2, hi_p=98):
    x = np.asarray(x, dtype=np.float64)
    lo, hi = np.percentile(x, lo_p), np.percentile(x, hi_p)
    return np.clip((x - lo) / (hi - lo + 1e-9), 0, 1)


def smooth(x, n):
    if n <= 1:
        return x
    k = np.hanning(n * 2 + 1)
    k /= k.sum()
    return np.convolve(np.pad(x, n, mode='edge'), k, mode='valid')


def resample_to(x, src_rate, dst_rate, n_dst):
    t_src = np.arange(len(x)) / src_rate
    t_dst = np.arange(n_dst) / dst_rate
    return np.interp(t_dst, t_src, x)


def separate(path, outdir):
    try:
        from audio_separator.separator import Separator
    except ImportError:
        log('audio-separator not installed (pip install "audio-separator[cpu]"); continuing on the full mix')
        return None, None
    os.makedirs(outdir, exist_ok=True)
    sep = Separator(output_dir=outdir, output_format='WAV')
    sep.load_model()  # default: a RoFormer vocal model
    outs = [os.path.join(outdir, os.path.basename(o)) for o in sep.separate(path)]
    voc = next((o for o in outs if 'vocal' in o.lower()), None)
    ins = next((o for o in outs if 'instrument' in o.lower()), None)
    log('stems:', voc, ins)
    return voc, ins


def try_allin1(path):
    try:
        import allin1  # noqa
    except ImportError:
        return None
    try:
        log('using All-In-One for beats / downbeats / segments')
        r = allin1.analyze(path)
        segs = [{'label': s.label, 'start': float(s.start), 'end': float(s.end)} for s in r.segments]
        return {'bpm': float(r.bpm), 'beats': [float(b) for b in r.beats], 'downbeats': [float(b) for b in r.downbeats], 'segments': segs}
    except Exception as e:  # pragma: no cover
        log('allin1 failed:', e)
        return None


def pick_downbeats(beats, low_onset_at_beats, chroma_change_at_beats, meter):
    best, best_score = 0, -1
    for ph in range(meter):
        idx = np.arange(ph, len(beats), meter)
        if len(idx) == 0:
            continue
        sc = low_onset_at_beats[idx].mean() + 0.6 * chroma_change_at_beats[idx].mean()
        if sc > best_score:
            best, best_score = ph, sc
    return [beats[i] for i in range(best, len(beats), meter)]


def checkerboard_novelty(S, k):
    n = S.shape[0]
    g = np.outer(np.hanning(2 * k), np.hanning(2 * k))
    sign = np.ones((2 * k, 2 * k))
    sign[:k, k:] = -1
    sign[k:, :k] = -1
    K = g * sign
    pad = np.pad(S, k, mode='edge')
    nov = np.array([(pad[i:i + 2 * k, i:i + 2 * k] * K).sum() for i in range(n)])
    nov = np.maximum(nov, 0)
    return nov / (nov.max() + 1e-9)


def segment_bars(bar_feats, bar_energy, min_len=4):
    """Return boundary bar indices (including 0 and n)."""
    F = bar_feats / (np.linalg.norm(bar_feats, axis=1, keepdims=True) + 1e-9)
    S = F @ F.T
    n = len(F)
    nov = 0.6 * checkerboard_novelty(S, 4) + 0.4 * checkerboard_novelty(S, 8) if n > 16 else checkerboard_novelty(S, 2)
    # energy steps also mark sections (drops)
    e = np.asarray(bar_energy)
    de = np.abs(np.diff(e, prepend=e[0]))
    nov = nov + 0.5 * de / (de.max() + 1e-9)
    cands = [i for i in range(1, n - 1) if nov[i] >= nov[i - 1] and nov[i] >= nov[i + 1] and nov[i] > np.percentile(nov, 70)]
    cands.sort(key=lambda i: -nov[i])
    chosen = []
    for c in cands:
        if all(abs(c - x) >= min_len for x in chosen) and c >= min_len // 2 and n - c >= 2:
            chosen.append(c)
    # prefer boundaries on multiples of 4 bars when within 1 bar
    snapped = []
    for c in sorted(chosen):
        m4 = int(round(c / 4) * 4)
        snapped.append(m4 if abs(m4 - c) <= 1 and 0 < m4 < n else c)
    b = sorted(set([0] + snapped + [n]))
    return b, S


def cluster_segments(seg_feats, thr=0.055):
    n = len(seg_feats)
    F = seg_feats / (np.linalg.norm(seg_feats, axis=1, keepdims=True) + 1e-9)
    # Adaptive threshold from pairwise cosine distances so songs with tight timbre still split
    if n >= 4:
        D = 1.0 - (F @ F.T)
        tri = D[np.triu_indices(n, 1)]
        thr = float(np.clip(np.percentile(tri, 35), 0.02, 0.10))
    labels = [-1] * n
    reps = []
    for i in range(n):
        best, bd = -1, 9
        for li, r in enumerate(reps):
            d = 1 - float(F[i] @ r)
            if d < bd:
                best, bd = li, d
        if best >= 0 and bd < thr:
            labels[i] = best
        else:
            reps.append(F[i])
            labels[i] = len(reps) - 1
    return labels


def name_sections(segs, lyrics_lines, duration):
    """Heuristic functional names. segs: list of dict(start,end,cluster,energy). Mutates."""
    def has_vocal(s):
        if not lyrics_lines:
            return None
        return any(l['end'] > s['start'] + 0.5 and l['start'] < s['end'] - 0.5 for l in lyrics_lines)
    for s in segs:
        s['label'] = None
    # intro / outro
    if segs:
        v0 = has_vocal(segs[0])
        if v0 is False or (v0 is None and segs[0]['energy'] < 0.45) or segs[0]['end'] < 18:
            segs[0]['label'] = 'intro'
        vl = has_vocal(segs[-1])
        if len(segs) > 2 and (vl is False or segs[-1]['energy'] < 0.45):
            segs[-1]['label'] = 'outro'
    # chorus = repeated cluster with highest mean energy AND above median song energy
    from collections import defaultdict
    med_e = float(np.median([s['energy'] for s in segs]))
    by = defaultdict(list)
    for s in segs:
        if s['label'] is None:
            by[s['cluster']].append(s)
    rep = {c: v for c, v in by.items() if len(v) >= 2}
    pool = rep or by
    if pool:
        ch = max(pool, key=lambda c: np.mean([x['energy'] for x in pool[c]]))
        for s in by[ch]:
            if s['energy'] >= med_e * 0.9:
                s['label'] = 'chorus'
    # instrumental breaks (no lyrics) inside the song
    for s in segs:
        if s['label'] is None and has_vocal(s) is False:
            s['label'] = 'interlude'
    # pre-chorus: short unlabeled segment right before a chorus
    for i, s in enumerate(segs[:-1]):
        if s['label'] is None and segs[i + 1]['label'] == 'chorus' and (s['end'] - s['start']) <= 20:
            s['label'] = 'pre-chorus'
    # bridge: unique cluster late in the song
    counts = defaultdict(int)
    for s in segs:
        counts[s['cluster']] += 1
    for s in segs:
        if s['label'] is None and counts[s['cluster']] == 1 and s['start'] > duration * 0.55:
            s['label'] = 'bridge'
    for s in segs:
        if s['label'] is None:
            s['label'] = 'verse'
    # number repeats: verse1, chorus2 ...
    seen = defaultdict(int)
    for s in segs:
        seen[s['label']] += 1
        s['name'] = f"{s['label']}{seen[s['label']]}" if s['label'] not in ('intro', 'outro') else s['label']
    return segs


def plot_png(path, duration, frames, fps, sections, downbeats, hits, surges, lyrics_lines):
    from PIL import Image, ImageDraw, ImageFont
    Wd, Hd = 2400, 640
    img = Image.new('RGB', (Wd, Hd), (18, 18, 24))
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype('msyh.ttc', 18)
    except Exception:
        try:
            font = ImageFont.truetype('NotoSansCJK-Regular.ttc', 18)
        except Exception:
            font = ImageFont.load_default()
    L, R, T, B = 60, 20, 60, 120
    pw, ph = Wd - L - R, Hd - T - B
    X = lambda t: L + pw * t / max(duration, 1e-6)
    pal = {'intro': (70, 110, 160), 'verse': (60, 90, 70), 'pre-chorus': (140, 120, 50), 'chorus': (170, 70, 60),
           'bridge': (120, 70, 150), 'interlude': (70, 70, 90), 'outro': (70, 110, 160)}
    for s in sections:
        c = pal.get(s['label'], (80, 80, 80))
        d.rectangle([X(s['start']), T, X(s['end']), T + ph], fill=tuple(int(v * 0.45) for v in c))
        d.text((X(s['start']) + 4, T + 4), f"{s.get('name', s['label'])}", fill=(235, 235, 235), font=font)
    for db in downbeats:
        d.line([X(db), T + ph - 8, X(db), T + ph], fill=(110, 110, 120))
    def curve(arr, col, scale=1.0):
        pts = [(X(i / fps), T + ph - arr[i] * ph * scale) for i in range(0, len(arr), 2)]
        d.line(pts, fill=col, width=2)
    curve(frames['energy'], (255, 210, 120))
    curve(frames['low'], (90, 160, 255), 0.6)
    curve(frames['rms'], (200, 200, 200), 0.9)
    for h in hits:
        x = X(h['t'])
        d.line([x, T, x, T + ph], fill=(255, 70, 70) if h.get('stop') else (200, 90, 90), width=3 if h.get('stop') else 1)
    for s in surges:
        x = X(s['t'])
        d.polygon([(x - 7, T - 4), (x + 7, T - 4), (x, T + 8)] if s['type'] == 'surge' else [(x - 7, T + 8), (x + 7, T + 8), (x, T - 4)],
                  fill=(120, 255, 140) if s['type'] == 'surge' else (255, 140, 220))
    for i, l in enumerate(lyrics_lines or []):
        y = T + ph + 12 + (i % 3) * 22
        d.rectangle([X(l['start']), y, X(l['end']), y + 16], fill=(90, 90, 120))
        d.text((X(l['start']) + 2, y - 1), l.get('text', '')[:14], fill=(230, 230, 240), font=font)
    for s in range(0, int(duration) + 1, 10):
        d.line([X(s), T + ph, X(s), T + ph + 6], fill=(200, 200, 200))
        d.text((X(s) - 10, Hd - 30), f"{s // 60}:{s % 60:02d}", fill=(200, 200, 200), font=font)
    d.text((L, 16), 'energy(yellow) rms(grey) bass(blue)  hit(red, thick=hit-stop)  ▼surge ▲drop-out  bars=ticks', fill=(220, 220, 220), font=font)
    img.save(path)


def fmt(t):
    return f"{int(t // 60):02d}:{t % 60:05.2f}"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('audio')
    ap.add_argument('--out', default='analysis')
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--meter', type=int, default=4)
    ap.add_argument('--lyrics', help='lyrics.json (improves section naming)')
    ap.add_argument('--separate', action='store_true', help='split vocals/instrumental with audio-separator first')
    ap.add_argument('--vocals')
    ap.add_argument('--instrumental')
    ap.add_argument('--engine', choices=['auto', 'librosa'], default='auto')
    ap.add_argument('--hits', type=int, default=0, help='number of heavy hits (default ≈ duration/14)')
    a = ap.parse_args()
    import librosa

    os.makedirs(a.out, exist_ok=True)
    voc, ins = a.vocals, a.instrumental
    if a.separate and not (voc and ins):
        voc, ins = separate(a.audio, os.path.join(a.out, 'stems'))

    log('decoding', a.audio)
    y = decode(a.audio)
    y_beat = decode(ins) if ins else y
    duration = len(y) / SR
    lyr = None
    if a.lyrics and os.path.exists(a.lyrics):
        lyr = json.load(open(a.lyrics, encoding='utf-8')).get('lines', [])

    # ---------- beats / downbeats
    ext = try_allin1(a.audio) if a.engine == 'auto' else None
    log('onset / beat tracking')
    y_h, y_p = librosa.effects.hpss(y_beat)
    onset_env = librosa.onset.onset_strength(y=y_p, sr=SR, hop_length=HOP)
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=HOP))
    freqs = librosa.fft_frequencies(sr=SR, n_fft=2048)
    band = lambda lo, hi: S[(freqs >= lo) & (freqs < hi)].sum(axis=0)
    low_e, mid_e, high_e = band(20, 150), band(150, 2000), band(2000, 10000)
    low_onset = np.maximum(0, np.diff(np.log1p(low_e), prepend=np.log1p(low_e[0])))
    chroma = librosa.feature.chroma_stft(S=S ** 2, sr=SR, hop_length=HOP)
    if ext:
        bpm, beats, downbeats = ext['bpm'], ext['beats'], ext['downbeats']
    else:
        tempo, bt = librosa.beat.beat_track(onset_envelope=onset_env, sr=SR, hop_length=HOP, units='time', tightness=120)
        bpm = float(np.atleast_1d(tempo)[0])
        beats = [float(b) for b in bt]
        bf = librosa.time_to_frames(beats, sr=SR, hop_length=HOP)
        bf = np.clip(bf, 0, len(low_onset) - 1)
        lo_at = np.array([low_onset[max(0, f - 2):f + 3].max() for f in bf])
        ch_d = np.r_[0, np.linalg.norm(np.diff(chroma[:, bf], axis=1), axis=0)]
        downbeats = pick_downbeats(beats, lo_at / (lo_at.max() + 1e-9), ch_d / (ch_d.max() + 1e-9), a.meter)
    if len(beats) > 4:
        bpm = 60.0 / float(np.median(np.diff(beats)))
    bar_dur = float(np.median(np.diff(downbeats))) if len(downbeats) > 2 else 60 / bpm * a.meter

    # ---------- frame curves (video fps)
    log('frame curves')
    src_rate = SR / HOP
    rms = librosa.feature.rms(S=S, frame_length=2048)[0]
    rms_db = librosa.amplitude_to_db(rms + 1e-9)
    nF = int(math.ceil(duration * a.fps))
    def curve(x, log_=True):
        x = np.log1p(x / (np.median(x) + 1e-9)) if log_ else x
        return np.round(norm01(resample_to(x, src_rate, a.fps, nF)), 3)
    frames = {'fps': a.fps, 'n': nF}
    frames['rms'] = curve(rms)
    frames['low'] = curve(low_e)
    frames['mid'] = curve(mid_e)
    frames['high'] = curve(high_e)
    frames['onset'] = np.round(norm01(resample_to(onset_env, src_rate, a.fps, nF), 1, 99.5), 3)
    cen = librosa.feature.spectral_centroid(S=S, sr=SR)[0]
    frames['centroid'] = curve(smooth(cen, 8), log_=False)
    energy_db = smooth(rms_db, int(src_rate * 1.0))
    frames['energy'] = np.round(norm01(resample_to(energy_db, src_rate, a.fps, nF), 5, 99), 3)
    if voc:
        yv = decode(voc)
        vr = librosa.feature.rms(y=yv, frame_length=2048, hop_length=HOP)[0]
        frames['vocal'] = np.round(norm01(resample_to(smooth(vr, 2), src_rate, a.fps, len(frames['rms'])), 5, 99), 3)

    # ---------- sections (bar-level self-similarity)
    log('sections')
    mfcc = librosa.feature.mfcc(S=librosa.power_to_db(librosa.feature.melspectrogram(S=S ** 2, sr=SR)), n_mfcc=13)
    feats = np.vstack([chroma, mfcc / (np.abs(mfcc).max(axis=1, keepdims=True) + 1e-9)])
    db_frames = librosa.time_to_frames(downbeats, sr=SR, hop_length=HOP)
    edges = np.r_[0, db_frames, feats.shape[1]]
    edges = np.unique(np.clip(edges, 0, feats.shape[1]))
    bar_feats = np.array([feats[:, edges[i]:max(edges[i] + 1, edges[i + 1])].mean(axis=1) for i in range(len(edges) - 1)])
    bar_times = [librosa.frames_to_time(e, sr=SR, hop_length=HOP) for e in edges]
    bar_energy = np.array([rms_db[edges[i]:max(edges[i] + 1, edges[i + 1])].mean() for i in range(len(edges) - 1)])
    if ext and ext.get('segments'):
        segs = [{'start': s['start'], 'end': s['end'], 'label_ext': s['label']} for s in ext['segments'] if s['end'] - s['start'] > 0.5]
    else:
        bnd, _ = segment_bars(bar_feats, (bar_energy - bar_energy.min()) / (np.ptp(bar_energy) + 1e-9))
        segs = [{'start': float(bar_times[bnd[i]]), 'end': float(bar_times[bnd[i + 1]]) if bnd[i + 1] < len(bar_times) else duration} for i in range(len(bnd) - 1)]
    segs[0]['start'] = 0.0
    segs[-1]['end'] = duration
    en = frames['energy']
    for s in segs:
        i0, i1 = int(s['start'] * a.fps), max(int(s['start'] * a.fps) + 1, int(s['end'] * a.fps))
        s['energy'] = round(float(np.mean(en[i0:i1])), 3)
        f0 = librosa.time_to_frames(s['start'], sr=SR, hop_length=HOP)
        f1 = max(f0 + 1, librosa.time_to_frames(s['end'], sr=SR, hop_length=HOP))
        s['_feat'] = feats[:, f0:f1].mean(axis=1)
    labels = cluster_segments(np.array([s['_feat'] for s in segs]))
    for s, c in zip(segs, labels):
        s['cluster'] = chr(65 + c) if c < 26 else f'X{c}'
        del s['_feat']
    if ext:
        for s in segs:
            s['label'] = s.pop('label_ext')
        from collections import defaultdict
        seen = defaultdict(int)
        for s in segs:
            seen[s['label']] += 1
            s['name'] = f"{s['label']}{seen[s['label']]}" if s['label'] not in ('intro', 'outro') else s['label']
    else:
        name_sections(segs, lyr, duration)
    emin, emax = min(s['energy'] for s in segs), max(s['energy'] for s in segs)
    for s in segs:
        base = (s['energy'] - emin) / (emax - emin + 1e-9)
        bonus = {'chorus': 0.25, 'pre-chorus': 0.08, 'bridge': 0.05, 'intro': -0.05, 'outro': -0.1}.get(s['label'], 0)
        s['intensity'] = round(float(np.clip(0.15 + 0.7 * base + bonus, 0, 1)), 2)
        s['bars'] = int(round((s['end'] - s['start']) / bar_dur))
        s['start'], s['end'] = round(s['start'], 3), round(s['end'], 3)

    # ---------- hits / surges
    log('hits and surges')
    score = norm01(onset_env, 5, 99.7) * (0.45 + norm01(np.log1p(low_e)))
    score *= 0.6 + 0.4 * norm01(rms_db)
    nh = a.hits or max(6, int(duration / 14))
    order = np.argsort(-score)
    hits, min_gap = [], 2.0
    for f in order:
        t = float(librosa.frames_to_time(f, sr=SR, hop_length=HOP))
        if t < 0.3 or t > duration - 0.5:
            continue
        if all(abs(t - h['t']) >= min_gap for h in hits):
            if beats:
                nb = min(beats, key=lambda b: abs(b - t))
                if abs(nb - t) < 0.08:
                    t = nb
            hits.append({'t': round(t, 3), 'strength': round(float(score[f]), 3)})
        if len(hits) >= nh:
            break
    hits.sort(key=lambda h: -h['strength'])
    for i, h in enumerate(hits):
        h['stop'] = i < min(4, max(2, nh // 4)) and h['t'] > 2.0
    hits.sort(key=lambda h: h['t'])
    w = int(src_rate * 2)
    sm = smooth(rms_db, int(src_rate * 0.5))
    surges = []
    for f in range(w, len(sm) - w, int(src_rate * 0.25)):
        delta = sm[f:f + w].mean() - sm[f - w:f].mean()
        if abs(delta) >= 4.5:
            t = float(librosa.frames_to_time(f, sr=SR, hop_length=HOP))
            if downbeats:
                nd = min(downbeats, key=lambda b: abs(b - t))
                if abs(nd - t) < bar_dur * 0.5:
                    t = nd
            typ = 'surge' if delta > 0 else 'dropout'
            if surges and abs(surges[-1]['t'] - t) < 3 and surges[-1]['type'] == typ:
                if abs(delta) > abs(surges[-1]['delta_db']):
                    surges[-1] = {'t': round(t, 3), 'delta_db': round(float(delta), 1), 'type': typ}
                continue
            surges.append({'t': round(t, 3), 'delta_db': round(float(delta), 1), 'type': typ})

    loud = loudness(a.audio)
    first_vocal = lyr[0]['start'] if lyr else None
    out = {
        'source': os.path.basename(a.audio), 'duration': round(duration, 3), 'fps': a.fps,
        'bpm': round(bpm, 2), 'meter': a.meter, 'beat_dur': round(60 / bpm, 4), 'bar_dur': round(bar_dur, 4),
        'beats': [round(b, 3) for b in beats], 'downbeats': [round(b, 3) for b in downbeats],
        'sections': segs, 'hits': hits, 'surges': surges, 'loudness': loud,
        'first_vocal': first_vocal, 'engine': 'allin1' if ext else 'librosa',
        'stems': {'vocals': voc, 'instrumental': ins},
        'note': 'Section labels are a draft: proof-listen and edit labels/bounds here; storyboard reads this file.'
    }
    json.dump(out, open(os.path.join(a.out, 'analysis.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    fr = {k: (v.tolist() if isinstance(v, np.ndarray) else v) for k, v in frames.items()}
    json.dump(fr, open(os.path.join(a.out, 'frames.json'), 'w'), separators=(',', ':'))
    plot_png(os.path.join(a.out, 'energy.png'), duration, frames, a.fps, segs, downbeats, hits, surges, lyr)

    # ---------- markdown summary
    md = [f"# 音乐分析（自动草稿，需人工听校）\n",
          f"- 时长 {fmt(duration)}，BPM **{bpm:.1f}**，{a.meter}/4，每拍 {60 / bpm:.3f}s，每小节 **{bar_dur:.3f}s**，引擎 {out['engine']}",
          f"- 响度 {loud['integrated_lufs']} LUFS，真峰 {loud['true_peak_dbtp']} dBTP（成片音轨保持与原曲一致）",
          f"- 第一个小节线 {downbeats[0] if downbeats else 0:.2f}s；第一句人声 {first_vocal if first_vocal is not None else '（未提供歌词）'}",
          "\n## 段落（强度 0–1 用于分镜强度预算）\n", "| # | 段落 | 起 | 止 | 小节 | 能量 | 强度 | 聚类 |", "|---|---|---|---|---|---|---|---|"]
    for i, s in enumerate(segs):
        md.append(f"| {i + 1} | {s['name']} | {fmt(s['start'])} | {fmt(s['end'])} | {s['bars']} | {s['energy']} | {s['intensity']} | {s['cluster']} |")
    intro_end = segs[0]['end'] if segs[0]['label'] == 'intro' else (first_vocal or segs[0]['end'])
    md += ["\n## 前奏节拍地图（卡⑦：信息卡、前景提要、专属高光都排在这些点上）\n",
           f"- 前奏 0.00 – {intro_end:.2f}s（{intro_end:.1f}s，约 {intro_end / bar_dur:.1f} 小节）",
           "- 小节线：" + ', '.join(f"{b:.2f}" for b in downbeats if b < intro_end),
           "- 前奏内重拍：" + (', '.join(f"{h['t']:.2f}" for h in hits if h['t'] < intro_end) or '无（用小节线）')]
    md += ["\n## 重拍表（卡①：每个都要有画面反馈；★=顿帧）\n", "| 时间 | 强度 | 顿帧 |", "|---|---|---|"]
    md += [f"| {fmt(h['t'])} ({h['t']:.2f}s) | {h['strength']} | {'★' if h['stop'] else ''} |" for h in hits]
    md += ["\n## 能量突变（surge=乐器进/爆发，dropout=抽空/断拍——都是天然的转场点）\n"]
    md += [f"- {fmt(s['t'])} {s['type']} {s['delta_db']:+.1f} dB" for s in surges] or ['- 无明显突变']
    open(os.path.join(a.out, 'analysis.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    log(f"done: bpm {bpm:.1f}, {len(beats)} beats, {len(downbeats)} bars, {len(segs)} sections, {len(hits)} hits -> {a.out}")


if __name__ == '__main__':
    main()
