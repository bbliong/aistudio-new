"""Zero-disk-footprint Blender Cycles -> Pillow subtitle -> ffmpeg MP4 streaming renderer.

Renders `Bingo_Recreate.blend` at Cycles 42% (404x302) 4 samples (GPU OPTIX when available,
or fast culled CPU fallback), streams each frame directly through Pillow subtitle overlay
into `ffmpeg` stdin (zero raw PNG frames accumulated on disk), and writes a clean H.264 MP4.

Supports `--on-twos` (authentic 2D 12 fps stepped animation inside a 24 fps container, matching
Bluey / `engine/three_2d_stage.js`, with static end-card S16 rendered once and held 120f)
and `--shot-start` / `--shot-end` for parallel multi-worker rendering.

Usage (via Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 --threads 2 \
      characters/popo/video-bingo/Bingo_Recreate.blend \
      -P tools/halo_cats/render_bingo_mp4.py -- \
      --out /tmp/part_a.mp4 --shot-start 0 --shot-end 8 --on-twos
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
ROOT = THIS_DIR.parents[1]
SHOT_JSON = ROOT / "characters" / "popo" / "video-bingo" / "shot.json"

ZONES = {
    "A": "Zona_A_RuangKeluarga",
    "B": "Zona_B_Pintu",
    "C1": "Zona_C1_Tangki",
    "C2": "Zona_C2_Kulkas",
    "D": "Zona_D_Tangga",
    "E": "Zona_E_KartuPenutup",
}
CAST_ROOTS = (
    "Popo • Skala",
    "Bambang • Skala",
    "Belang • Skala",
    "Bobol • Skala",
    "Ido • Skala",
)


def hide_tree(root, hidden: bool):
    stack = [root]
    while stack:
        o = stack.pop()
        o.hide_render = hidden
        stack.extend(o.children)


def configure_cycles(use_gpu: bool, subdiv: int):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.cycles.diffuse_bounces = 0
    sc.cycles.glossy_bounces = 0
    sc.cycles.transmission_bounces = 0
    sc.cycles.volume_bounces = 0
    sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = 962
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 42
    sc.render.use_persistent_data = True
    sc.render.use_simplify = True
    sc.render.simplify_subdivision_render = subdiv
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.compression = 15

    if use_gpu:
        pref = bpy.context.preferences.addons["cycles"].preferences
        for dtype in ("OPTIX", "CUDA"):
            try:
                pref.compute_device_type = dtype
                pref.refresh_devices()
                devs = [(d.name, d.type) for d in pref.devices]
                if any(t == dtype for _, t in devs):
                    for d in pref.devices:
                        d.use = (d.type == dtype)
                    sc.cycles.device = "GPU"
                    print(f"[stream] Using Cycles {dtype}", flush=True)
                    return
            except Exception:
                pass
    sc.cycles.device = "CPU"
    print(f"[stream] Using Cycles CPU (subdiv={subdiv})", flush=True)


# Small pure-python helper launched as a persistent subprocess (uses system python3 with Pillow)
PIPE_WORKER_CODE = r"""
import io, json, os, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

shot_json = Path(sys.argv[1])
out_mp4 = sys.argv[2]
fps = int(sys.argv[3])
meta = json.loads(shot_json.read_text(encoding="utf-8"))

SPEAKER_COLORS = {
    "popo": (255, 248, 232),
    "bambang": (255, 214, 138),
    "belang": (255, 198, 178),
    "bobol": (255, 186, 114),
    "ido": (182, 224, 245),
}

def load_font(size):
    for cand in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ):
        if os.path.exists(cand):
            return ImageFont.truetype(cand, size)
    return ImageFont.load_default()

def sub_for(frame):
    for sub in meta["subtitles"]:
        if sub["startFrame"] <= frame <= sub["endFrame"]:
            sp = sub["speaker"]
            return sub["speakerLabel"], sub["text"], SPEAKER_COLORS.get(sp, (255, 245, 220))
    return None

def draw_sub(im_rgba, cue):
    if cue is None:
        return im_rgba.convert("RGB")
    speaker, text, sp_color = cue
    w, h = im_rgba.size
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    font = load_font(max(11, int(round(h * 0.043))))
    full_text = f"{speaker}: {text}" if speaker else text
    max_w = int(w * 0.90)
    words = full_text.split()
    lines, cur = [], ""
    for wd in words:
        cand = f"{cur} {wd}".strip()
        if draw.textbbox((0, 0), cand, font=font)[2] <= max_w or not cur:
            cur = cand
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    lines = lines[:2]
    line_h = draw.textbbox((0, 0), "Ay", font=font)[3] + 3
    box_h = len(lines) * line_h + 10
    y0, y1 = h - box_h - 6, h - 5
    x0, x1 = int(w * 0.03), w - int(w * 0.03)
    draw.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=(28, 22, 18, 205), outline=(255, 240, 215, 95), width=1)
    for idx, line in enumerate(lines):
        tw = draw.textbbox((0, 0), line, font=font)[2]
        tx = (w - tw) // 2
        ty = y0 + 5 + idx * line_h
        if idx == 0 and speaker and line.startswith(f"{speaker}:"):
            pref = f"{speaker}:"
            rest = line[len(pref):]
            pw = draw.textbbox((0, 0), pref, font=font)[2]
            draw.text((tx + 1, ty + 1), line, font=font, fill=(0, 0, 0, 210))
            draw.text((tx, ty), pref, font=font, fill=(*sp_color, 255))
            draw.text((tx + pw, ty), rest, font=font, fill=(255, 252, 244, 255))
        else:
            draw.text((tx + 1, ty + 1), line, font=font, fill=(0, 0, 0, 210))
            draw.text((tx, ty), line, font=font, fill=(255, 252, 244, 255))
    return Image.alpha_composite(im_rgba, ov).convert("RGB")

ff = subprocess.Popen(
    [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24", "-s", "404x302",
        "-r", str(fps), "-i", "-",
        "-c:v", "libx264", "-pix_fmt", "yuv420p",
        "-preset", "medium", "-crf", "20",
        "-movflags", "+faststart",
        out_mp4,
    ],
    stdin=subprocess.PIPE,
)

for raw_line in sys.stdin:
    line = raw_line.strip()
    if not line:
        continue
    png_path, f_start_s, repeat_s = line.split("\t")
    f_start = int(f_start_s)
    repeat = int(repeat_s)
    base = Image.open(png_path).convert("RGBA")
    cache_cue = None
    cache_bytes = None
    for k in range(repeat):
        cue = sub_for(f_start + k)
        if k == 0 or cue != cache_cue:
            cache_cue = cue
            cache_bytes = draw_sub(base, cue).tobytes()
        ff.stdin.write(cache_bytes)
    sys.stdout.write("OK\n")
    sys.stdout.flush()

ff.stdin.close()
rc = ff.wait()
if rc != 0:
    sys.exit(rc)
"""


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    out_mp4 = Path(argv[argv.index("--out") + 1])
    shot_start = int(argv[argv.index("--shot-start") + 1]) if "--shot-start" in argv else 0
    shot_end = int(argv[argv.index("--shot-end") + 1]) if "--shot-end" in argv else 16
    use_gpu = "--gpu" in argv
    on_twos = "--on-twos" in argv
    subdiv = int(argv[argv.index("--subdiv") + 1]) if "--subdiv" in argv else 0

    meta = json.loads(SHOT_JSON.read_text(encoding="utf-8"))
    shots = meta["shots"][shot_start:shot_end]
    fps = int(meta["fps"])

    configure_cycles(use_gpu=use_gpu, subdiv=subdiv)
    sc = bpy.context.scene

    # Start persistent system-Python Pillow+ffmpeg streaming worker
    worker = subprocess.Popen(
        ["python3", "-B", "-c", PIPE_WORKER_CODE, str(SHOT_JSON), str(out_mp4), str(fps)],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        text=True,
        bufsize=1,
    )

    tmp_fd, tmp_png_str = tempfile.mkstemp(prefix="bingo_stream_", suffix=".png")
    os.close(tmp_fd)
    tmp_png = Path(tmp_png_str)

    try:
        total_out_frames = sum(int(s["length"]) for s in shots)
        done_out = 0
        rendered_unique = 0
        t0 = time.time()

        for s in shots:
            f0, f1 = int(s["start"]), int(s["end"])
            zone = s["zone"]
            # Cull inactive room zones once per shot
            for zk, zn in ZONES.items():
                hide_tree(bpy.data.objects[zn], zk != zone)

            # End card S16 is 100% static: render once and hold for all 120 frames!
            if not s["characters"]:
                sc.frame_set(f0)
                for rn in CAST_ROOTS:
                    hide_tree(bpy.data.objects[rn], True)
                for o in bpy.data.objects:
                    if o.name.startswith("Prop_"):
                        hide_tree(o, True)
                sc.render.filepath = str(tmp_png)
                bpy.ops.render.render(write_still=True)
                rendered_unique += 1
                rep = f1 - f0 + 1
                worker.stdin.write(f"{tmp_png}\t{f0}\t{rep}\n")
                worker.stdin.flush()
                assert worker.stdout.readline().strip() == "OK"
                done_out += rep
                print(f"[stream] {s['id']} static card ({rep}f held) total={done_out}/{total_out_frames}", flush=True)
                continue

            step = 2 if on_twos else 1
            f = f0
            while f <= f1:
                rep = min(step, f1 - f + 1)
                sc.frame_set(f)
                if f == f0:
                    # Cull parked characters & parked props once at shot entry
                    for rn in CAST_ROOTS:
                        r = bpy.data.objects[rn]
                        hide_tree(r, r.location.y > 100.0)
                    for o in bpy.data.objects:
                        if o.name.startswith("Prop_"):
                            hide_tree(o, o.location.y > 100.0)
                sc.render.filepath = str(tmp_png)
                bpy.ops.render.render(write_still=True)
                rendered_unique += 1
                worker.stdin.write(f"{tmp_png}\t{f}\t{rep}\n")
                worker.stdin.flush()
                assert worker.stdout.readline().strip() == "OK"
                done_out += rep
                f += rep

            el = time.time() - t0
            rate = rendered_unique / max(0.01, el)
            print(
                f"[stream] Done {s['id']} ({f0}-{f1}) | out={done_out}/{total_out_frames} | "
                f"unique={rendered_unique} | elapsed={el:.1f}s ({rate:.2f} unique-fps)",
                flush=True,
            )

        worker.stdin.close()
        rc = worker.wait()
        assert rc == 0, f"ffmpeg worker failed with code {rc}"
        print(
            f"[stream] COMPLETE {out_mp4.name}: {done_out}f ({rendered_unique} unique) in {time.time() - t0:.1f}s",
            flush=True,
        )
    finally:
        if tmp_png.exists():
            tmp_png.unlink()


if __name__ == "__main__":
    main()
