#!/usr/bin/env python3
"""init_project.py — scaffold a clean Code-Driven MV workspace in one command.

  python scripts/init_project.py my-mv --audio song.mp3 [--lrc song.lrc] [--title "歌名"] [--artist "歌手"]
"""
import argparse, os, shutil

SKILL_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('project', help='target project folder')
    ap.add_argument('--audio', help='path to song.mp3 / wav')
    ap.add_argument('--lrc', help='optional path to official .lrc lyrics')
    a = ap.parse_args()

    proj = os.path.abspath(a.project)
    for d in ('engine', 'lib', 'scenes', 'assets', 'fonts', 'styles', 'draft', 'out', 'covers', 'build', 'analysis'):
        os.makedirs(os.path.join(proj, d), exist_ok=True)

    shutil.copy2(os.path.join(SKILL_ROOT, 'engine', 'mvkit.js'), os.path.join(proj, 'engine', 'mvkit.js'))
    idx_dst = os.path.join(proj, 'index.html')
    if not os.path.exists(idx_dst):
        shutil.copy2(os.path.join(SKILL_ROOT, 'templates', 'project', 'index.html'), idx_dst)

    if a.audio and os.path.exists(a.audio):
        ext = os.path.splitext(a.audio)[1] or '.mp3'
        dst = os.path.join(proj, 'song' + ext)
        if os.path.abspath(a.audio) != os.path.abspath(dst):
            shutil.copy2(a.audio, dst)
    if a.lrc and os.path.exists(a.lrc):
        dst = os.path.join(proj, 'song.lrc')
        if os.path.abspath(a.lrc) != os.path.abspath(dst):
            shutil.copy2(a.lrc, dst)

    print(f'[init] project ready at {proj}')


if __name__ == '__main__':
    main()
