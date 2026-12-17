#!/usr/bin/env python3
"""timeline.py — scaffold, lint (craft gate), and compile storyboard.json -> build/data.js + storyboard.md.

  python scripts/timeline.py init   --project . --title "歌名" --artist "歌手"
  python scripts/timeline.py lint   --project . [--strict]
  python scripts/timeline.py build  --project . [--force]

Single source of truth:
  analysis/analysis.json + analysis/frames.json + lyrics.json + storyboard.json
    --> build/data.js  (loaded by index.html + engine/mvkit.js)
    --> storyboard.md  (human-readable director's table for review)
"""
import argparse, glob, json, math, os, re, sys


def load_json(path, required=True):
    if not os.path.exists(path):
        if required:
            sys.exit(f'[timeline] missing required file: {path}')
        return None
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def fmt(t):
    return f"{int(t // 60):02d}:{t % 60:05.2f}"


def nearest(val, arr):
    if not arr:
        return val, 0.0
    best = min(arr, key=lambda x: abs(x - val))
    return best, abs(best - val)


def cmd_init(a):
    proj = os.path.abspath(a.project)
    ana = load_json(os.path.join(proj, 'analysis', 'analysis.json'))
    lyr = load_json(os.path.join(proj, 'lyrics.json'), required=False) or {'lines': []}
    lines = lyr.get('lines', [])
    dur = ana['duration']
    beats = ana.get('beats', [])
    downbeats = ana.get('downbeats', [])
    sections = ana.get('sections', [])
    hits = ana.get('hits', [])

    # Intro end & title card timing (Card 7: 5-8s duration, dissolve aligned to vocal entry or phrase)
    first_vocal = lines[0]['start'] if lines else (sections[0]['end'] if sections else 8.0)
    intro_end = max(6.0, first_vocal)
    tc_start = 0.4
    tc_dur = max(5.2, min(7.2, intro_end - tc_start))
    tc_dissolve_dur = 1.35
    tc_dissolve_at = round(max(tc_start + 4.0, tc_start + tc_dur - tc_dissolve_dur), 2)

    # Build initial color script skeleton from sections
    default_palettes = {
        'intro':      {'main': '#243447', 'sub': '#c99b66', 'shadow': '#131b26', 'accent': '#f0c48a', 'value': 'low-mid', 'light': 'cool oblique rim', 'delta': 'opening mood'},
        'verse':      {'main': '#2c3d4f', 'sub': '#d4b895', 'shadow': '#18212c', 'accent': '#e59a5c', 'value': 'mid-low', 'light': 'soft diffused window', 'delta': 'settle into narrative'},
        'pre-chorus': {'main': '#3b3752', 'sub': '#e09f67', 'shadow': '#1e1b2d', 'accent': '#f5b873', 'value': 'rising',  'light': 'tightening backlight', 'delta': 'warmer & tighter contrast'},
        'chorus':     {'main': '#b84a39', 'sub': '#f2d398', 'shadow': '#33151c', 'accent': '#ffdf9e', 'value': 'high',    'light': 'strong dramatic backlight', 'delta': 'full release + scarce color'},
        'bridge':     {'main': '#2b243b', 'sub': '#8fb3c9', 'shadow': '#14101f', 'accent': '#f2a65a', 'value': 'contrast','light': 'isolated spotlight', 'delta': 'pull back for emotional turn'},
        'interlude':  {'main': '#2f4550', 'sub': '#d9b08c', 'shadow': '#172229', 'accent': '#f0c48a', 'value': 'mid',     'light': 'breathing atmospheric', 'delta': 'instrumental space'},
        'outro':      {'main': '#202d3d', 'sub': '#d8c3a5', 'shadow': '#111822', 'accent': '#f2c58e', 'value': 'soft-high','light': 'dawn/afterglow', 'delta': 'echo of opening, transformed'},
    }
    color_script = []
    for s in sections:
        p = dict(default_palettes.get(s['label'], default_palettes['verse']))
        color_script.append({'section': s.get('name', s['label']), 'label': s['label'], 'start': s['start'], 'end': s['end'], **p})

    # Generate initial shot skeleton aligned to bars/lyrics
    shots = []
    # 1) Intro shots (split intro into 2-3 beats/phrases)
    intro_cuts = [0.0]
    bar_dur = ana.get('bar_dur', 2.0)
    if intro_end > bar_dur * 2.2:
        mid_b, _ = nearest(intro_end * 0.45, downbeats or beats)
        if 1.5 < mid_b < intro_end - 1.5:
            intro_cuts.append(round(mid_b, 3))
    intro_cuts.append(round(intro_end, 3))
    for k in range(len(intro_cuts) - 1):
        s0, s1 = intro_cuts[k], intro_cuts[k + 1]
        shots.append({
            'id': f'S{len(shots)+1:02d}', 'scene': f's{len(shots)+1:02d}_intro_{k+1}',
            'section': 'intro', 'start': s0, 'end': s1,
            'size': 'WS' if k == 0 else 'CU', 'camera': 'push' if k == 0 else 'follow',
            'trans': {'type': 'cut' if k == 0 else 'iris', 'dur': 0.35},
            'highlight': (k == 0), 'motif': True, 'translation': 'imagery',
            'visual': 'TODO: 前奏前景提要 + 节奏律动' + (' + 专属高光' if k == 0 else ''),
            'motion': 'TODO: 画面内部对应前奏节拍的动态',
            'innerBeats': ['TODO: 变化1', 'TODO: 变化2'] if (s1 - s0) > 4.0 else [],
            'palette': default_palettes['intro'],
        })

    # 2) Lyric-driven shots after intro
    cur_t = intro_end
    sizes = ['MS', 'CU', 'WS', 'MCU', 'FS', 'ECU']
    cams = ['push', 'pan', 'pull', 'follow', 'static']
    trans_pool = ['push', 'wipe', 'iris', 'ink', 'zoom', 'whip']
    for idx, line in enumerate(lines):
        if line['end'] <= cur_t + 0.2:
            continue
        # If there's a long instrumental gap before this line, add an instrumental shot
        if line['start'] - cur_t >= 2.2:
            gap_end = round(line['start'], 3)
            sec = next((s for s in sections if s['start'] <= cur_t < s['end']), sections[0])
            shots.append({
                'id': f'S{len(shots)+1:02d}', 'scene': f's{len(shots)+1:02d}_inst',
                'section': sec.get('name', sec['label']), 'start': round(cur_t, 3), 'end': gap_end,
                'size': 'WS', 'camera': 'pull', 'trans': {'type': 'wipe', 'dur': 0.4},
                'highlight': False, 'motif': True, 'translation': 'imagery',
                'visual': 'TODO: 间奏/呼吸镜头（母题推进）', 'motion': 'TODO: 内部动态',
                'innerBeats': ['TODO: 变化1', 'TODO: 变化2'] if (gap_end - cur_t) > 4.0 else [],
                'palette': default_palettes.get(sec['label'], default_palettes['verse']),
            })
            cur_t = gap_end
        nxt_start = lines[idx + 1]['start'] if idx + 1 < len(lines) else dur
        # Snap cut to nearby beat/downbeat between line end and next line start
        target_end = min(dur, nxt_start if (nxt_start - line['end']) < 2.2 else line['end'] + 0.35)
        if target_end - cur_t < 1.0 and idx + 1 < len(lines):
            continue  # merge very short line with next
        snapped, dist = nearest(target_end, downbeats)
        if dist > 0.35:
            snapped, dist = nearest(target_end, beats)
        end_t = round(snapped if dist <= 0.22 and snapped > cur_t + 1.0 else target_end, 3)
        end_t = min(dur, max(cur_t + 1.0, end_t))
        sec = next((s for s in sections if s['start'] <= (cur_t + end_t) / 2 < s['end']), sections[-1])
        is_chorus = sec['label'] == 'chorus'
        shots.append({
            'id': f'S{len(shots)+1:02d}', 'scene': f's{len(shots)+1:02d}_{sec["label"].replace("-","")}',
            'section': sec.get('name', sec['label']), 'start': round(cur_t, 3), 'end': end_t,
            'lyric': line['text'],
            'size': sizes[len(shots) % len(sizes)],
            'camera': cams[len(shots) % len(cams)],
            'trans': {'type': 'flash' if is_chorus and (len(shots) % 3 == 0) else trans_pool[len(shots) % len(trans_pool)], 'dur': 0.28 if is_chorus else 0.38},
            'highlight': False,
            'motif': (len(shots) % 4 == 0),
            'translation': 'imagery',
            'visual': f"TODO: 意象转译「{line['text']}」",
            'motion': 'TODO: 对应歌词的内部动态',
            'innerBeats': ['TODO: 变化1', 'TODO: 变化2'] if (end_t - cur_t) > 4.0 else [],
            'palette': default_palettes.get(sec['label'], default_palettes['verse']),
        })
        cur_t = end_t

    # Outro tail if remaining
    if dur - cur_t > 0.5:
        shots.append({
            'id': f'S{len(shots)+1:02d}', 'scene': f's{len(shots)+1:02d}_outro',
            'section': 'outro', 'start': round(cur_t, 3), 'end': round(dur, 3),
            'size': 'ELS', 'camera': 'pull', 'trans': {'type': 'ink', 'dur': 0.6},
            'highlight': True, 'motif': True, 'translation': 'imagery',
            'visual': 'TODO: 尾声母题回声（与开头呼应但已变化）',
            'motion': 'TODO: 尾声余韵动态',
            'innerBeats': ['TODO: 变化1', 'TODO: 变化2'] if (dur - cur_t) > 4.0 else [],
            'palette': default_palettes['outro'],
        })
    elif shots:
        shots[-1]['end'] = round(dur, 3)

    # Mark one chorus highlight by default so skeleton starts with 3 highlights (intro + chorus + outro)
    chorus_shots = [s for s in shots if 'chorus' in s['section'] and 'pre' not in s['section']]
    if chorus_shots:
        chorus_shots[len(chorus_shots) // 2]['highlight'] = True

    sb = {
        'meta': {
            'title': a.title, 'artist': a.artist, 'audio': ana['source'],
            'width': 1920, 'height': 1080, 'fps': ana.get('fps', 30), 'duration': dur,
        },
        'signature': {
            'emotionalTruth': 'TODO: 一句源自用户素材的具体情绪真话（非宣传语）',
            'themeQuestion': 'TODO: 把情绪真话改写成问句，用于逐镜自检',
            'forbidden': ['不拍哭脸特写凑煽情', '不用纯黑阴影或默认灰', '不拿粒子冒充主动态'],
            'motif': {
                'object': 'TODO: 一个可画出来的具体物象',
                'arc': {
                    'intro': 'TODO: 首次出现状态',
                    'mid': 'TODO: 中段变化（损坏/易主/位移）',
                    'climax': 'TODO: 副歌高潮形态',
                    'outro': 'TODO: 结尾回声（呼应开头但不同）',
                },
            },
            'styleVariant': {
                'base': 'TODO: 纸艺拼贴 / 像素游戏 / 蜡笔绘本 / 水墨版画 / 胶片动画',
                'era': 'TODO: 时代质感', 'material': 'TODO: 材质脾气',
                'line': 'TODO: 线条脾气', 'light': 'TODO: 光的性格',
                'outsideRef': 'TODO: 跨界取材来源（独立漫画/旧说明书/老天气预报等）',
            },
            'texture': 'TODO: 全片统一表面质感与代码实现方式',
            'scarceColor': 'TODO: 稀缺色（仅高潮释放）',
            'colorScript': color_script,
        },
        'titleCard': {
            'title': a.title, 'artist': a.artist, 'subtitle': '',
            'start': tc_start, 'dissolveAt': tc_dissolve_at, 'dissolveDur': tc_dissolve_dur,
            'layout': 'corner', 'color': '#fbf3e4', 'accent': '#e9b56f',
        },
        'lyricsStyle': {
            'mode': 'line', 'position': 'bottom', 'size': 52,
            'font': '"Noto Serif SC","Source Han Serif SC","Microsoft YaHei",serif',
            'color': '#fbf5ea', 'accent': '#ffcf7a', 'leadFrames': 4, 'enterStyle': 'rise', 'scrim': 0.34,
        },
        'post': {
            'grade': 'contrast(1.03) saturate(1.04)',
            'bloom': 0.28, 'bloomThreshold': 0.74, 'ca': 0.0014,
            'vignette': 0.30, 'vignetteColor': '#14101c', 'grain': 0.04,
        },
        'hitStop': 2.0,
        'punch': 0.015,
        'shots': shots,
    }
    out_path = os.path.join(proj, 'storyboard.json')
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(sb, f, ensure_ascii=False, indent=2)
    print(f'[timeline] initialized {out_path} ({len(shots)} shots, {len(sections)} sections)')


def run_lint(proj):
    sb = load_json(os.path.join(proj, 'storyboard.json'))
    ana = load_json(os.path.join(proj, 'analysis', 'analysis.json'))
    lyr = load_json(os.path.join(proj, 'lyrics.json'), required=False) or {'lines': []}
    errors, warns = [], []

    shots = sb.get('shots', [])
    dur = ana['duration']
    beats = ana.get('beats', [])
    downbeats = ana.get('downbeats', [])
    sig = sb.get('signature', {})

    if not shots:
        errors.append('storyboard.shots is empty')
        return errors, warns

    # 1. Contiguity & coverage
    if abs(shots[0]['start']) > 0.05:
        errors.append(f"First shot starts at {shots[0]['start']}s (must be 0.0)")
    if abs(shots[-1]['end'] - dur) > 0.25:
        errors.append(f"Last shot ends at {shots[-1]['end']}s vs audio duration {dur}s")
    for i in range(len(shots)):
        s = shots[i]
        d = s['end'] - s['start']
        if d <= 0:
            errors.append(f"{s['id']}: non-positive duration ({d:.2f}s)")
        elif d < 0.95 and not s.get('burst'):
            warns.append(f"{s['id']}: very short ({d:.2f}s < 1.0s); set burst:true if intentional staccato")
        if d > 4.0 and len(s.get('innerBeats', [])) < 2:
            warns.append(f"{s['id']}: duration {d:.2f}s > 4s needs >=2 innerBeats (Card 6)")
        if i > 0:
            gap = s['start'] - shots[i - 1]['end']
            if abs(gap) > 0.02:
                errors.append(f"{s['id']}: gap/overlap of {gap:+.3f}s after {shots[i-1]['id']}")
            # Beat alignment check
            _, bd = nearest(s['start'], beats)
            if bd > 0.14 and not s.get('offGridReason'):
                warns.append(f"{s['id']} ({s['start']:.2f}s): cut is {bd*1000:.0f}ms off nearest beat")
            # Consecutive identical framing check
            if s.get('size') == shots[i - 1].get('size') and s.get('camera') == shots[i - 1].get('camera'):
                warns.append(f"{s['id']}: repeats exact size+camera ({s.get('size')}/{s.get('camera')}) of {shots[i-1]['id']} (Card 2)")
            tr = s.get('trans') or {}
            if tr.get('type') == 'dissolve' and not tr.get('reason'):
                warns.append(f"{s['id']}: plain dissolve without reason (Card 2/5 forbids generic crossfades)")
        if not s.get('motion') or 'TODO' in str(s.get('motion')):
            warns.append(f"{s['id']}: missing concrete internal motion description (Card 6)")
        if 'TODO' in str(s.get('visual', '')):
            warns.append(f"{s['id']}: visual still has TODO placeholder")

    # 2. Card 2: Framing diversity & highlights
    sizes = set(s.get('size') for s in shots if s.get('size'))
    if len(sizes) < 4:
        errors.append(f"Card 2: only {len(sizes)} shot sizes used ({sorted(sizes)}); need >= 4")
    hl = [s for s in shots if s.get('highlight')]
    if len(hl) < 3:
        errors.append(f"Card 2: only {len(hl)} highlight shots marked; need >= 3")
    if not any(s.get('highlight') and s.get('section') == 'intro' for s in shots):
        errors.append("Card 7: intro must contain at least 1 dedicated highlight shot")

    # 3. Card 1: Rhythm variance & chorus energy
    durs = [s['end'] - s['start'] for s in shots]
    if len(durs) >= 6:
        ratio = max(durs) / max(0.2, min(durs))
        if ratio < 2.2:
            warns.append(f"Rhythm: shot duration max/min ratio is only {ratio:.1f}x (risk of uniform PPT cadence)")
    v_durs = [s['end'] - s['start'] for s in shots if 'verse' in str(s.get('section', '')).lower()]
    c_durs = [s['end'] - s['start'] for s in shots if 'chorus' in str(s.get('section', '')).lower() and 'pre' not in str(s.get('section', '')).lower()]
    if v_durs and c_durs and (sum(c_durs) / len(c_durs)) > (sum(v_durs) / len(v_durs)) * 1.15:
        warns.append(f"Card 1: chorus avg shot ({sum(c_durs)/len(c_durs):.2f}s) is slower than verse ({sum(v_durs)/len(v_durs):.2f}s)")

    # 4. Card 7: Title card timing
    tc = sb.get('titleCard') or {}
    if tc.get('title'):
        tc_total = (tc.get('dissolveAt', 0) + tc.get('dissolveDur', 0)) - tc.get('start', 0)
        if not (4.8 <= tc_total <= 8.5):
            errors.append(f"Card 7: titleCard duration {tc_total:.1f}s outside 5-8s window")
        if tc.get('dissolveDur', 0) < 0.7:
            errors.append(f"Card 7: titleCard dissolveDur {tc.get('dissolveDur')}s too abrupt (need >= 0.8s bloom-dissolve)")

    # 5. Card 10: Visual signature & imagery translation
    for field in ('emotionalTruth', 'themeQuestion', 'texture', 'scarceColor'):
        val = str(sig.get(field, ''))
        if not val or 'TODO' in val:
            warns.append(f"Card 10: signature.{field} not filled in yet")
    motif = sig.get('motif') or {}
    if not motif.get('object') or 'TODO' in str(motif.get('object')):
        warns.append("Card 10: signature.motif.object not defined")
    lyric_shots = [s for s in shots if s.get('lyric')]
    if lyric_shots:
        imagery_n = sum(1 for s in lyric_shots if s.get('translation', 'imagery') == 'imagery')
        if imagery_n / len(lyric_shots) < 0.5:
            errors.append(f"Card 10: imagery translation ratio {imagery_n}/{len(lyric_shots)} < 50% (too literal!)")
    for cs in sig.get('colorScript', []):
        if str(cs.get('shadow', '')).lower() in ('#000', '#000000', 'black'):
            errors.append(f"Card 10: section {cs.get('section')} uses pure black shadow (#000000 forbidden)")

    # 6. Card 11: Lyrics reading speed
    for l in lyr.get('lines', []):
        ld = l['end'] - l['start']
        nch = len(re.sub(r'\s+', '', l.get('text', '')))
        if ld > 0 and nch / ld > 18:
            warns.append(f"Card 11: lyric '{l['text'][:12]}' speed {nch/ld:.1f} ch/s > 17 ch/s")

    return errors, warns


def cmd_lint(a):
    errors, warns = run_lint(os.path.abspath(a.project))
    for e in errors:
        print('ERROR:', e)
    for w in warns:
        print('WARN :', w)
    print(f'[lint] {len(errors)} error(s), {len(warns)} warning(s)')
    if errors or (a.strict and warns):
        sys.exit(1)


def cmd_build(a):
    proj = os.path.abspath(a.project)
    errors, warns = run_lint(proj)
    if errors and not a.force:
        for e in errors:
            print('ERROR:', e)
        sys.exit(f'[build] blocked by {len(errors)} lint error(s). Fix them or pass --force for early draft.')

    sb = load_json(os.path.join(proj, 'storyboard.json'))
    ana = load_json(os.path.join(proj, 'analysis', 'analysis.json'))
    frames = load_json(os.path.join(proj, 'analysis', 'frames.json'))
    lyr = load_json(os.path.join(proj, 'lyrics.json'), required=False) or {'lines': []}

    # Discover scripts in deterministic order: lib/*.js then scenes/*.js
    scripts = []
    for folder in ('lib', 'scenes'):
        p = os.path.join(proj, folder)
        if os.path.isdir(p):
            for fp in sorted(glob.glob(os.path.join(p, '*.js'))):
                scripts.append(f"{folder}/{os.path.basename(fp)}")

    # Discover local fonts if fonts/ exists
    fonts = list(sb.get('fonts', []))
    if not fonts and os.path.isdir(os.path.join(proj, 'fonts')):
        for fp in sorted(glob.glob(os.path.join(proj, 'fonts', '*.*'))):
            ext = os.path.splitext(fp)[1].lower()
            if ext in ('.woff2', '.woff', '.ttf', '.otf'):
                fam = os.path.splitext(os.path.basename(fp))[0]
                fonts.append({'family': fam, 'url': f'fonts/{os.path.basename(fp)}'})

    data = {
        'meta': sb['meta'],
        'signature': sb.get('signature', {}),
        'titleCard': sb.get('titleCard', {}),
        'lyricsStyle': sb.get('lyricsStyle', {}),
        'post': sb.get('post', {}),
        'hitStop': sb.get('hitStop', 2.0),
        'punch': sb.get('punch', 0.015),
        'bpm': ana['bpm'],
        'beats': ana['beats'],
        'downbeats': ana['downbeats'],
        'sections': ana['sections'],
        'hits': ana['hits'],
        'frames': frames,
        'lyrics': lyr.get('lines', []),
        'shots': sb['shots'],
        'scripts': scripts,
        'fonts': fonts,
    }

    os.makedirs(os.path.join(proj, 'build'), exist_ok=True)
    data_js = os.path.join(proj, 'build', 'data.js')
    with open(data_js, 'w', encoding='utf-8') as f:
        f.write('window.MV_DATA = ')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')

    # Generate human-readable storyboard.md
    sig = sb.get('signature', {})
    md = [
        f"# 分镜脚本：《{sb['meta'].get('title', '')}》— {sb['meta'].get('artist', '')}\n",
        "## 视觉签名（卡⑩）",
        f"- **情绪真话**：{sig.get('emotionalTruth', '')}",
        f"- **主题问题**：{sig.get('themeQuestion', '')}",
        f"- **不做什么**：{' / '.join(sig.get('forbidden', []))}",
        f"- **视觉母题**：{(sig.get('motif') or {}).get('object', '')}",
        f"- **稀缺色**：{sig.get('scarceColor', '')}",
        f"- **质感语言**：{sig.get('texture', '')}\n",
        "## 逐镜分镜表\n",
        "| 镜号 | 段落 | 时间 | 时长 | 景别/运镜 | 转场 | 歌词 | 意象转译画面与内部动态 | 标记 |",
        "|---|---|---|---|---|---|---|---|---|",
    ]
    for s in sb['shots']:
        marks = []
        if s.get('highlight'): marks.append('★高光')
        if s.get('motif'): marks.append('◆母题')
        tr = s.get('trans') or {}
        md.append(
            f"| {s['id']} | {s.get('section','')} | {fmt(s['start'])}–{fmt(s['end'])} | {s['end']-s['start']:.2f}s "
            f"| {s.get('size','')}/{s.get('camera','')} | {tr.get('type','cut')}({tr.get('dur',0)}s) "
            f"| {s.get('lyric','—')} | {s.get('visual','')} / 动态：{s.get('motion','')} | {' '.join(marks)} |"
        )
    with open(os.path.join(proj, 'storyboard.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(md) + '\n')

    print(f"[build] -> {data_js} ({os.path.getsize(data_js)/1024:.1f} KB, {len(scripts)} scripts, {len(sb['shots'])} shots)")
    print(f"[build] -> storyboard.md  (lint: {len(errors)} err, {len(warns)} warn)")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    p = sp.add_parser('init'); p.add_argument('--project', default='.'); p.add_argument('--title', required=True); p.add_argument('--artist', default=''); p.set_defaults(f=cmd_init)
    p = sp.add_parser('lint'); p.add_argument('--project', default='.'); p.add_argument('--strict', action='store_true'); p.set_defaults(f=cmd_lint)
    p = sp.add_parser('build'); p.add_argument('--project', default='.'); p.add_argument('--force', action='store_true'); p.set_defaults(f=cmd_build)
    a = ap.parse_args()
    a.f(a)


if __name__ == '__main__':
    main()
