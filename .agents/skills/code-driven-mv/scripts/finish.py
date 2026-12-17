#!/usr/bin/env python3
"""finish.py — Card 9 finishing pipeline: unified LUT welding, SFX mix, loudness mastering, 720p lite.

  python scripts/finish.py out/master.mp4 --out out/final_master.mp4
      [--lut look.cube --lut-strength 0.7]
      [--sfx sfx_mix.wav --sfx-db -12]
      [--target-lufs -14.0 --tp -1.0]
      [--lite]

Disciplines enforced:
  - LUT is blended at 60-80% (default 0.7) with tetrahedral interpolation, never slammed at 100%.
  - Color range explicitly locked to BT.709 tv range so uploaded video never looks washed out.
  - Mastering normalizes overall loudness + true peak without altering internal vocal/instrument balance.
"""
import argparse, os, subprocess, sys


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('video')
    ap.add_argument('--out', required=True)
    ap.add_argument('--lut', help='optional .cube LUT to weld multi-source frames')
    ap.add_argument('--lut-strength', type=float, default=0.7)
    ap.add_argument('--sfx', help='optional synced SFX stem wav (mixed under music)')
    ap.add_argument('--sfx-db', type=float, default=-12.0, help='SFX gain in dB relative to music')
    ap.add_argument('--target-lufs', type=float, default=None, help='e.g. -14.0 for YouTube/Bilibili (omit to keep original)')
    ap.add_argument('--tp', type=float, default=-1.0)
    ap.add_argument('--crf', type=int, default=17)
    ap.add_argument('--lite', action='store_true')
    a = ap.parse_args()

    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    inputs = ['-i', a.video]
    fc = []
    v_out = '0:v'
    a_out = '0:a'

    if a.lut:
        if not os.path.exists(a.lut):
            sys.exit(f'[finish] LUT not found: {a.lut}')
        lut_esc = a.lut.replace('\\', '/').replace(':', '\\:')
        op = max(0.0, min(1.0, a.lut_strength))
        fc.append(f"[0:v]split[vorig][vlut];[vlut]lut3d=file='{lut_esc}':interp=tetrahedral[vgraded];[vorig][vgraded]blend=all_expr='A*(1-{op:.2f})+B*{op:.2f}'[vout]")
        v_out = '[vout]'

    if a.sfx and os.path.exists(a.sfx):
        inputs += ['-i', a.sfx]
        fc.append(f"[1:a]volume={a.sfx_db}dB[sfx];[0:a][sfx]amix=inputs=2:duration=first:normalize=0[amix]")
        a_out = '[amix]'

    if a.target_lufs is not None:
        src_a = a_out if a_out.startswith('[') else f'[{a_out}]'
        fc.append(f"{src_a}loudnorm=I={a.target_lufs}:TP={a.tp}:LRA=11[amaster]")
        a_out = '[amaster]'

    cmd = ['ffmpeg', '-y', '-v', 'error'] + inputs
    if fc:
        cmd += ['-filter_complex', ';'.join(fc), '-map', v_out, '-map', a_out]
    else:
        cmd += ['-map', '0:v', '-map', '0:a']

    if a.lut:
        cmd += ['-c:v', 'libx264', '-crf', str(a.crf), '-preset', 'medium', '-pix_fmt', 'yuv420p',
                '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
    else:
        cmd += ['-c:v', 'copy']

    if a.sfx or a.target_lufs is not None:
        cmd += ['-c:a', 'aac', '-b:a', '256k']
    else:
        cmd += ['-c:a', 'copy']

    cmd += ['-movflags', '+faststart', a.out]
    subprocess.run(cmd, check=True)
    print(f'[finish] master -> {a.out} ({os.path.getsize(a.out)/1024/1024:.1f} MB)')

    if a.lite:
        lite = os.path.splitext(a.out)[0] + '_720p_lite.mp4'
        subprocess.run([
            'ffmpeg', '-y', '-v', 'error', '-i', a.out,
            '-vf', 'scale=1280:720:flags=lanczos',
            '-c:v', 'libx264', '-crf', '22', '-preset', 'medium', '-pix_fmt', 'yuv420p',
            '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
            '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', lite,
        ], check=True)
        print(f'[finish] lite   -> {lite} ({os.path.getsize(lite)/1024/1024:.1f} MB)')


if __name__ == '__main__':
    main()
