"""Render streaming stepped 12fps@24fps: Blender Cycles -> Pillow subtitle -> ffmpeg.

Usage:
  blender -b scene.blend --factory-startup --disable-autoexec --python-exit-code 1 \
      -P render_video.py -- --meta shot.json --out video.mp4 [--audio musik.wav] [--gpu]
  ... --qa /tmp/qa_dir   (contact sheet saja)
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy

sys.dont_write_bytecode = True

try:
    import PIL  # noqa: F401
except ImportError:  # Python Blender polos: pasang Pillow sekali
    import ensurepip
    ensurepip.bootstrap()
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "pillow"])


def load_font(size):
    from PIL import ImageFont
    for cand in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                 "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
                 "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf"):
        if os.path.exists(cand):
            return ImageFont.truetype(cand, size)
    return ImageFont.load_default()


def wrap(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if draw.textlength(trial, font=font) <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def overlay(meta, img_path, frame):
    from PIL import Image, ImageDraw
    shot = next((s for s in meta["shots"] if s["start"] <= frame <= s["end"]), None)
    cue = next((s for s in meta["subtitles"] if s["startFrame"] <= frame <= s["endFrame"]), None)
    if not shot or (not cue and not shot.get("badge") and not shot.get("cardText")):
        return
    im = Image.open(img_path).convert("RGBA")
    w, h = im.size
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(ov)
    if shot.get("cardText"):
        lines = shot["cardText"].split("\n")
        size = int(h * 0.105)
        font = load_font(size)
        while size > 10 and max(draw.textlength(l, font=font) for l in lines) > w * 0.86:
            size -= 2
            font = load_font(size)
        total_h = len(lines) * int(h * 0.13)
        y = (h - total_h) // 2
        for line in lines:
            tw = draw.textlength(line, font=font)
            draw.rounded_rectangle([(w - tw) / 2 - 14, y - 6, (w + tw) / 2 + 14, y + h * 0.115],
                                   radius=12, fill=(70, 45, 30, 165))
            draw.text(((w - tw) / 2, y), line, font=font, fill=(255, 246, 220, 255))
            y += int(h * 0.13)
    if shot.get("badge"):
        font = load_font(max(12, int(h * 0.055)))
        text = shot["badge"]
        tw = draw.textlength(text, font=font)
        draw.rounded_rectangle([10, 10, 10 + tw + 20, 10 + h * 0.085], radius=10,
                               fill=(70, 45, 30, 175))
        draw.text((20, 13), text, font=font, fill=(255, 232, 170, 255))
    if cue:
        font = load_font(max(11, int(round(h * 0.047))))
        full = f"{cue['speakerLabel']}: {cue['text']}" if cue["speakerLabel"] else cue["text"]
        lines = wrap(draw, full, font, int(w * 0.90))
        line_h = int(h * 0.062)
        box_h = line_h * len(lines) + 12
        y0 = h - box_h - 8
        draw.rounded_rectangle([w * 0.04, y0, w * 0.96, h - 8], radius=10, fill=(40, 26, 18, 185))
        color = tuple(cue.get("color", [255, 245, 220])) + (255,)
        y = y0 + 6
        for line in lines:
            tw = draw.textlength(line, font=font)
            draw.text(((w - tw) / 2, y), line, font=font, fill=color)
            y += line_h
    Image.alpha_composite(im, ov).convert("RGB").save(img_path)


def configure(use_gpu):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 8
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0; sc.cycles.diffuse_bounces = 0
    sc.cycles.glossy_bounces = 0; sc.cycles.transmission_bounces = 0
    sc.cycles.volume_bounces = 0; sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = 962; sc.render.resolution_y = 720
    sc.render.resolution_percentage = 42
    sc.render.use_persistent_data = True
    sc.render.use_simplify = True; sc.render.simplify_subdivision_render = 0
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.compression = 15
    if use_gpu:
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            for backend in ("OPTIX", "CUDA"):
                try:
                    prefs.compute_device_type = backend
                    prefs.get_devices()
                    gpus = [d for d in prefs.devices if d.type in ("OPTIX", "CUDA")]
                    if gpus:
                        for d in prefs.devices:
                            d.use = d in gpus
                        sc.cycles.device = "GPU"
                        print(f"[render] GPU {backend}: {[d.name for d in gpus]}", flush=True)
                        return
                except Exception as e:
                    print(f"[render] GPU {backend} gagal: {e}", flush=True)
        except Exception as e:
            print(f"[render] GPU prefs gagal: {e}", flush=True)
    sc.cycles.device = "CPU"
    print("[render] CPU", flush=True)


def render_frame(frame, tmp_png):
    sc = bpy.context.scene
    sc.frame_set(frame)
    sc.render.filepath = str(tmp_png)
    bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    meta = json.loads(Path(argv[argv.index("--meta") + 1]).read_text(encoding="utf-8"))
    configure("--gpu" in argv)
    tmpdir = Path(tempfile.mkdtemp(prefix="vidrender_"))
    tmp_png = tmpdir / "frame.png"
    if "--qa" in argv:
        from PIL import Image, ImageDraw
        qa_dir = Path(argv[argv.index("--qa") + 1]); qa_dir.mkdir(parents=True, exist_ok=True)
        tiles = []
        for shot in meta["shots"]:
            render_frame(shot["qaFrame"], tmp_png)
            overlay(meta, tmp_png, shot["qaFrame"])
            tile = qa_dir / f"{shot['id']}.png"
            Image.open(tmp_png).save(tile)
            tiles.append((tile, f"{shot['id']} {shot['title']}"))
            print(f"[qa] {shot['id']} f{shot['qaFrame']}", flush=True)
        cols = 4
        rows = (len(tiles) + cols - 1) // cols
        tw, th = 404, 302
        sheet = Image.new("RGB", (cols * tw, rows * (th + 22)), (30, 24, 20))
        draw = ImageDraw.Draw(sheet)
        font = load_font(15)
        for i, (tile, label) in enumerate(tiles):
            x, y = (i % cols) * tw, (i // cols) * (th + 22)
            sheet.paste(Image.open(tile), (x, y + 22))
            draw.text((x + 8, y + 3), label[:52], font=font, fill=(255, 240, 210))
        out = qa_dir / "Ringkas.jpg"
        sheet.save(out, quality=88)
        print(f"[qa] sheet {out}", flush=True)
        return
    out_mp4 = Path(argv[argv.index("--out") + 1])
    audio = argv[argv.index("--audio") + 1] if "--audio" in argv else None
    total = meta["totalFrames"]
    cmd = ["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "404x302",
           "-r", "24", "-i", "-"]
    if audio and os.path.exists(audio):
        cmd += ["-i", audio]
    cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p"]
    if audio and os.path.exists(audio):
        cmd += ["-c:a", "aac", "-b:a", "96k", "-shortest"]
    cmd += ["-movflags", "+faststart", str(out_mp4)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL)
    from PIL import Image
    sc = bpy.context.scene
    seq_dir = tmpdir / "seq"; seq_dir.mkdir(exist_ok=True)
    sc.render.filepath = str(seq_dir / "f_")
    sc.frame_start = 1; sc.frame_end = total; sc.frame_step = 2
    bpy.ops.render.render(animation=True)
    print(f"[render] sequence selesai {total} frame", flush=True)
    last_bytes = None
    for frame in range(1, total + 1):
        if frame % 2 == 1 or last_bytes is None:
            png = seq_dir / f"f_{frame:04d}.png"
            overlay(meta, png, frame)
            last_bytes = Image.open(png).convert("RGB").tobytes()
            png.unlink(missing_ok=True)
        proc.stdin.write(last_bytes)
        if frame % 480 == 0:
            print(f"[render] mux {frame}/{total}", flush=True)
    proc.stdin.close()
    proc.wait()
    assert proc.returncode == 0, f"ffmpeg exit {proc.returncode}"
    print(f"[render] selesai {out_mp4} {out_mp4.stat().st_size/1048576:.2f} MB", flush=True)


if __name__ == "__main__":
    main()
