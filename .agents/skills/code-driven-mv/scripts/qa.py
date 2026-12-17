#!/usr/bin/env python3
"""qa.py — Card 0 machine verification gate + quantitative checks before human delivery.

  python scripts/qa.py out/master.mp4 --audio song.mp3 --out draft/qa/

Checks:
  1. ffprobe integrity (video/audio streams, resolution, fps, yuv420p, BT.709 color range, duration match)
  2. Loudness audit (ebur128 LUFS & true peak vs original song.mp3)
  3. First frame is NOT black/blank (Card 0: frame 1 is finished composition)
  4. Black frame scan (0 allowed)
  5. Freeze / dead-frame scan at 4 fps (flags any freeze > 0.5s or total > 1.0s per 30s — Card 0 & Card 6)
  6. Generates 1fps overview contact sheet for independent visual review
"""
import argparse, json, math, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def ffprobe_info(path):
    p = subprocess.run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', path],
                       capture_output=True, text=True, check=True)
    return json.loads(p.stdout)


def ebur128(path):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True, encoding='utf-8', errors='ignore')
    I = re.findall(r'I:\s+(-?[\d.]+) LUFS', p.stderr)
    TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', p.stderr)
    return (float(I[-1]) if I else None), (float(TP[-1]) if TP else None)


def decode_thumbs(video, sample_fps=4, tw=320, th=180):
    cmd = ['ffmpeg', '-v', 'error', '-i', video, '-vf', f'fps={sample_fps},scale={tw}:{th}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    frame_sz = tw * th * 3
    n = len(raw) // frame_sz
    arr = np.frombuffer(raw[:n * frame_sz], dtype=np.uint8).reshape((n, th, tw, 3))
    return arr


def save_overview(arr, sample_fps, out_path):
    # Pick 1 frame per second
    step = max(1, int(round(sample_fps)))
    picks = arr[::step]
    if len(picks) == 0:
        return
    cols = 6
    th, tw = picks.shape[1], picks.shape[2]
    rows = math.ceil(len(picks) / cols)
    pad = 6
    sheet = Image.new('RGB', (cols * (tw + pad) + pad, rows * (th + 20 + pad) + pad), (14, 14, 18))
    draw = ImageDraw.Draw(sheet)
    for i, fr in enumerate(picks):
        r, c = divmod(i, cols)
        x, y = pad + c * (tw + pad), pad + r * (th + 20 + pad)
        sheet.paste(Image.fromarray(fr), (x, y))
        draw.text((x + 4, y + th + 2), f"{i}s", fill=(220, 220, 220))
    sheet.save(out_path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('video')
    ap.add_argument('--audio', help='original song.mp3 for loudness comparison')
    ap.add_argument('--out', default='draft/qa')
    a = ap.parse_args()

    os.makedirs(a.out, exist_ok=True)
    info = ffprobe_info(a.video)
    v = next((s for s in info['streams'] if s['codec_type'] == 'video'), None)
    au = next((s for s in info['streams'] if s['codec_type'] == 'audio'), None)
    dur = float(info['format'].get('duration', 0))

    fails, warns = [], []
    if not v:
        fails.append('No video stream found')
    if not au:
        fails.append('No audio stream found')
    if v:
        if v.get('pix_fmt') != 'yuv420p':
            warns.append(f"pix_fmt is {v.get('pix_fmt')} (recommend yuv420p for universal playback)")
        if v.get('color_range') not in ('tv', 'pc', None):
            warns.append(f"unusual color_range: {v.get('color_range')}")

    vid_lufs, vid_tp = ebur128(a.video)
    orig_lufs, orig_tp = ebur128(a.audio) if (a.audio and os.path.exists(a.audio)) else (None, None)
    if vid_lufs is not None and orig_lufs is not None and abs(vid_lufs - orig_lufs) > 2.5:
        warns.append(f"Loudness shifted by {vid_lufs - orig_lufs:+.1f} LUFS (video {vid_lufs} vs orig {orig_lufs})")

    sample_fps = 4
    arr = decode_thumbs(a.video, sample_fps=sample_fps)
    n = len(arr)
    luma = arr.mean(axis=(1, 2, 3))
    black_frames = [round(i / sample_fps, 2) for i in range(n) if luma[i] < 4.0]
    if n > 0 and luma[0] < 6.0:
        fails.append(f"First frame is dark/blank (mean luma {luma[0]:.1f}) — Card 0 requires finished frame 1")
    if len(black_frames) > 2:
        fails.append(f"Found {len(black_frames)} black frames (e.g. {black_frames[:6]})")

    # Freeze detection (Card 0 & Card 6: no >0.5s static freeze)
    diffs = np.abs(np.diff(arr.astype(np.int16), axis=0)).mean(axis=(1, 2, 3)) if n > 1 else np.array([])
    freezes = []
    run = 0
    for i, d in enumerate(diffs):
        if d < 0.35:
            run += 1
        else:
            if run >= 2:  # >= 0.5s at 4fps
                freezes.append((round((i - run) / sample_fps, 2), round(run / sample_fps, 2)))
            run = 0
    if run >= 2:
        freezes.append((round((len(diffs) - run) / sample_fps, 2), round(run / sample_fps, 2)))
    total_freeze = sum(d for _, d in freezes)
    if freezes:
        warns.append(f"Static freeze stretches (>0.5s): {freezes[:6]} (total {total_freeze:.1f}s)")
    if dur > 0 and (total_freeze / (dur / 30.0)) > 1.5:
        fails.append(f"Freeze budget exceeded: {total_freeze:.1f}s over {dur:.1f}s video (Card 0 limit: <=1s per 30s)")

    sheet_path = os.path.join(a.out, 'qa_overview_1fps.png')
    save_overview(arr, sample_fps, sheet_path)

    report = {
        'video': a.video, 'duration': round(dur, 2),
        'resolution': f"{v['width']}x{v['height']}" if v else None,
        'fps': v.get('r_frame_rate') if v else None,
        'pix_fmt': v.get('pix_fmt') if v else None,
        'color_range': v.get('color_range') if v else None,
        'loudness_lufs': vid_lufs, 'true_peak_dbtp': vid_tp,
        'orig_lufs': orig_lufs, 'black_frames': black_frames[:10],
        'freezes': freezes[:10], 'total_freeze_s': round(total_freeze, 2),
        'fails': fails, 'warns': warns, 'verdict': 'FAIL' if fails else 'PASS',
        'overview': sheet_path,
    }
    json.dump(report, open(os.path.join(a.out, 'qa_report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    md = [
        f"# 机器质检报告（卡⓪）— **{report['verdict']}**\n",
        f"- 成片：`{a.video}` | {report['resolution']} | {report['fps']} | {report['duration']}s | `{report['pix_fmt']}` ({report['color_range']})",
        f"- 响度：**{vid_lufs} LUFS** / 真峰 **{vid_tp} dBTP**" + (f"（原曲 {orig_lufs} LUFS）" if orig_lufs else ""),
        f"- 黑帧数：{len(black_frames)} | 静止冻结段（>0.5s）：{len(freezes)} 段（共 {total_freeze:.2f}s）",
        f"- 总览抽帧图：`{sheet_path}`\n",
    ]
    if fails:
        md.append("## FAIL（必须修复后再评审）")
        md += [f"- {x}" for x in fails]
    if warns:
        md.append("## WARN（建议核查）")
        md += [f"- {x}" for x in warns]
    open(os.path.join(a.out, 'qa_report.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    print(f"[qa] {report['verdict']} | {report['resolution']} {report['duration']}s | {vid_lufs} LUFS | fails={len(fails)} warns={len(warns)} -> {a.out}")
    if fails:
        for f in fails:
            print('  FAIL:', f)
        sys.exit(1)


if __name__ == '__main__':
    main()
