"""Run from normal Python. Blender runs this file again for the render step."""
import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from tempfile import mkdtemp

HERE = Path(__file__).resolve()
ROOT = HERE.parents[4]
CAST = ('Popo', 'Ido', 'Pobi', 'Pobo', 'Bobol')
COLORS = dict(wall='FFF0BC', end='FCEBBD', panel='ABD6C9', groove='97C4B9',
              trim='FFF9E7', door='E69878', inset='CD785F', raised='F9AF88')
FLOOR = ('FFD49D', 'FFCE90', 'FFD09A')
STILLS = {'set': (15, 85, 181), 'pose': (44, 85, 126),
          'qa': (15, 43, 44, 45, 52, 53, 75, 82, 85, 115, 126, 135, 136, 181, 192)}
MOVIE_POSES = (15, 43, 51, 63, 75, 85, 109, 115, 125, 137, 161, 183)


def validate(data):
    if not isinstance(data, dict) or set(data) != {'id', 'lead', 'partner', 'palette'}:
        raise ValueError('Use exactly id, lead, partner, palette')
    if not isinstance(data['id'], str) or not re.fullmatch('[a-z][a-z0-9-]{0,47}', data['id']):
        raise ValueError('Use a lowercase slug such as lorong-senja')
    a, b = data['lead'], data['partner']
    if a not in CAST or b not in CAST or a == b:
        raise ValueError(f'Pick two different cats from {CAST}')
    pal = data['palette']
    if not isinstance(pal, dict) or set(pal) - set(COLORS) - {'floor'}:
        raise ValueError(f'Palette accepts {list(COLORS)} and floor')
    colors = {old: pal[key] for key, old in COLORS.items() if key in pal}
    if 'floor' in pal:
        if not isinstance(pal['floor'], list) or len(pal['floor']) != 3:
            raise ValueError('floor needs three hex colors')
        colors.update(zip(FLOOR, pal['floor']))
    if not all(isinstance(c, str) and re.fullmatch('[0-9A-Fa-f]{6}', c) for c in colors.values()):
        raise ValueError('Use six hex digits without #')
    return colors


def render(folder, mode):
    import bpy
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(ROOT / 'blender/tools/halo_cats'))
    from bola_lorong import build
    data = json.loads((folder/'recipe.json').read_text(encoding='utf8'))
    scene, _ = build(data['lead'], data['partner'], validate(data), mode == 'set')
    scene.name = data['id']
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(data['id']+'.blend')), compress=True)
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.compression = 8
    scene.render.resolution_percentage = 100 if mode == 'movie' else 50
    scene.cycles.samples = 4 if mode == 'movie' else 1
    frames = range(1, 193, 2) if mode == 'movie' else STILLS[mode]
    for i, frame in enumerate(frames):
        scene.frame_set(frame)
        scene.render.filepath = str(folder / f'f{i:03d}.png')
        bpy.ops.render.render(write_still=True)


def encode(ffmpeg, folder, mode, slug):
    base = [ffmpeg, '-v', 'error', '-nostdin', '-framerate', '12', '-i', 'f%03d.png']
    poses = STILLS.get(mode, MOVIE_POSES)
    filters = []
    if mode == 'movie':
        if not all((folder/f'f{i:03d}.png').is_file() for i in range(96)):
            raise ValueError('Incomplete render')
        subprocess.run(base + ['-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p',
                               '-r', '24', '-movflags', '+faststart', slug+'.mp4'],
                       cwd=folder, check=True)
        select = '+'.join(f'eq(n,{(f-1)//2})' for f in poses)
        filters.append(f"select='{select}'")
    filters += ['scale=448:252', f'tile=3x{len(poses)//3}:padding=3:margin=3:color=white']
    subprocess.run(base + ['-vf', ','.join(filters), '-frames:v', '1', 'Pose.png'],
                   cwd=folder, check=True)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('recipe', type=Path)
    cli.add_argument('mode', nargs='?', default='check', choices=['check', *STILLS, 'movie'])
    args = cli.parse_args()
    data = json.loads(args.recipe.read_text(encoding='utf-8-sig'))
    validate(data)
    blender = os.getenv('BLENDER_BIN') or shutil.which('blender')
    default = Path('C:/Program Files/Blender Foundation/Blender 5.3/blender.exe')
    if not blender and default.is_file():
        blender = str(default)
    ffmpeg = os.getenv('FFMPEG_BIN') or shutil.which('ffmpeg')
    if not ffmpeg and args.mode != 'check':
        try:
            import imageio_ffmpeg
            ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        except (ImportError, RuntimeError):
            pass
    print('Blender:', blender, 'FFmpeg (PATH/FFMPEG_BIN):', ffmpeg, flush=True)
    if args.mode != 'set':
        for name in [data['lead'], data['partner'], 'Bambang']:
            src = ROOT/'blender/characters'/name.lower()/(name+'.blend')
            if not src.is_file():
                raise FileNotFoundError(src)
    if args.mode == 'check':
        print('Valid recipe and master paths. No render.')
        print('Lead:', data['lead'], 'Partner:', data['partner'], 'Thrower: Bambang')
        print('Shots: 1-52 profile | 53-135 front | 136-192 three-quarter')
        print('QA:', STILLS['qa'])
        return
    if not blender:
        raise SystemExit('Set BLENDER_BIN to the Blender 5.3 executable')
    if not ffmpeg and args.mode == 'movie':
        raise SystemExit('Set FFMPEG_BIN or install imageio-ffmpeg')
    parent = ROOT/'out/halo-scene'
    parent.mkdir(parents=True, exist_ok=True)
    folder = Path(mkdtemp(prefix=f"{data['id']}-{args.mode}-", dir=parent))
    print(folder, flush=True)
    (folder/'recipe.json').write_text(json.dumps(data, indent=2), encoding='utf8')
    cmd = [blender, '-b', '--factory-startup', '--disable-autoexec', '--python-exit-code',
           '1', '-P', str(HERE), '--', str(folder), args.mode]
    subprocess.run(cmd, cwd=ROOT, check=True)
    if ffmpeg:
        encode(ffmpeg, folder, args.mode, data['id'])
    print('Frames:', STILLS.get(args.mode, MOVIE_POSES))
    print('Output:', folder)


if __name__ == '__main__':
    if 'bpy' in sys.modules and '--' in sys.argv:
        dest, mode = sys.argv[sys.argv.index('--')+1:]
        render(Path(dest), mode)
    else:
        main()
