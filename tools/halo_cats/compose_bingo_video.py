"""Compose crisp Pillow Indonesian subtitles, QA contact sheets, and H.264 MP4 for Masalah Bagus Popo.

Pure Python 3 + Pillow + ffmpeg (no bpy dependency), usable both locally and inside Google Colab VMs.
"""

from __future__ import annotations

import json
import math
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True

SPEAKER_COLORS = {
    "popo": (255, 248, 232),
    "bambang": (255, 214, 138),
    "belang": (255, 198, 178),
    "bobol": (255, 186, 114),
    "ido": (182, 224, 245),
}


def load_font(size: int):
    for cand in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    ):
        if os.path.exists(cand):
            return ImageFont.truetype(cand, size)
    return ImageFont.load_default()


def subtitle_for_frame(meta: dict, frame: int):
    for sub in meta["subtitles"]:
        if sub["startFrame"] <= frame <= sub["endFrame"]:
            sp = sub["speaker"]
            return sub["speakerLabel"], sub["text"], SPEAKER_COLORS.get(sp, (255, 245, 220))
    return None


def overlay_subtitle(meta: dict, img_path: Path, frame: int):
    cue = subtitle_for_frame(meta, frame)
    if cue is None:
        return
    speaker, text, sp_color = cue
    im = Image.open(img_path).convert("RGBA")
    w, h = im.size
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
    draw.rounded_rectangle(
        [x0, y0, x1, y1],
        radius=8,
        fill=(28, 22, 18, 205),
        outline=(255, 240, 215, 95),
        width=1,
    )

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

    Image.alpha_composite(im, ov).convert("RGB").save(img_path, format="PNG", compress_level=4)


def compose_sheet(tiles: list[tuple[Path, str]], out_path: Path, cols: int, header: str):
    imgs = [Image.open(p).convert("RGB") for p, _ in tiles]
    tw, th = imgs[0].size
    rows = math.ceil(len(imgs) / cols)
    pad, header_h, cap_h = 8, 34, 22
    sheet = Image.new(
        "RGB",
        (cols * tw + (cols + 1) * pad, header_h + rows * (th + cap_h + pad) + pad),
        (34, 30, 28),
    )
    draw = ImageDraw.Draw(sheet)
    hfont, cfont = load_font(15), load_font(11)
    draw.text((pad, 8), header, font=hfont, fill=(255, 245, 226))
    for i, (im, (_, label)) in enumerate(zip(imgs, tiles)):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = header_h + r * (th + cap_h + pad)
        sheet.paste(im, (x, y))
        draw.rectangle([x, y + th, x + tw, y + th + cap_h], fill=(50, 44, 40))
        draw.text((x + 6, y + th + 4), label, font=cfont, fill=(250, 240, 225))
    sheet.save(out_path, format="PNG", optimize=True)


def compose_qa(shot_json: Path, raw_dir: Path, out_dir: Path):
    meta = json.loads(shot_json.read_text(encoding="utf-8"))
    out_dir.mkdir(parents=True, exist_ok=True)

    ringkas_tiles = []
    for s in meta["shots"]:
        p = raw_dir / f"shot_{s['id']}.png"
        overlay_subtitle(meta, p, int(s["qaFrame"]))
        short_title = s["title"][:28] + ("…" if len(s["title"]) > 28 else "")
        ringkas_tiles.append((p, f"{s['id']} ({s['framing']}) · {short_title} [F{s['qaFrame']}]"))

    compose_sheet(
        ringkas_tiles,
        out_dir / "Ringkas.png",
        cols=4,
        header=f"{meta['title']} ({meta['fps']} fps · {meta['totalFrames']}f = {meta['durationSec']}s) — Contact Sheet 16 Shot (Ringkas.png)",
    )

    pose_tiles = []
    for pq in meta["poseQaFrames"]:
        p = raw_dir / f"pose_{pq['id']}.png"
        overlay_subtitle(meta, p, int(pq["frame"]))
        pose_tiles.append((p, f"{pq['label']} [F{pq['frame']}]"))

    compose_sheet(
        pose_tiles,
        out_dir / "Pose.png",
        cols=4,
        header=f"{meta['title']} — Detail Ekspresi, Viseme, & Kontak (Pose.png)",
    )
    print(f"[compose] Wrote {out_dir / 'Ringkas.png'} & {out_dir / 'Pose.png'}", flush=True)


def encode_mp4(shot_json: Path, frames_dir: Path, out_mp4: Path):
    meta = json.loads(shot_json.read_text(encoding="utf-8"))
    total = int(meta["totalFrames"])
    fps = int(meta["fps"])
    for f in range(1, total + 1):
        p = frames_dir / f"frame_{f:04d}.png"
        if not p.is_file():
            raise FileNotFoundError(f"Missing rendered frame {p}")
        overlay_subtitle(meta, p, f)
    cmd = [
        "ffmpeg", "-y",
        "-framerate", str(fps),
        "-i", str(frames_dir / "frame_%04d.png"),
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-preset", "medium",
        "-crf", "20",
        "-movflags", "+faststart",
        str(out_mp4),
    ]
    subprocess.run(cmd, check=True)
    print(f"[compose] Encoded {out_mp4} ({out_mp4.stat().st_size / (1024 * 1024):.2f} MB)", flush=True)


def main():
    if len(sys.argv) < 2:
        print("Usage: compose_bingo_video.py compose-qa <shot.json> <raw_dir> <out_dir> | encode-mp4 <shot.json> <frames_dir> <out.mp4>")
        sys.exit(2)
    mode = sys.argv[1]
    if mode == "compose-qa":
        compose_qa(Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4]))
    elif mode == "encode-mp4":
        encode_mp4(Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4]))
    else:
        raise ValueError(f"Unknown mode: {mode}")


if __name__ == "__main__":
    main()
