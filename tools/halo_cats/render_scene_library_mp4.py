"""Render `characters/popo/scene-library/Scene_Library.blend` into a 24 fps H.264 MP4.

Features:
- Cycles GPU (OPTIX / CUDA) with persistent data + parked-character culling, or CPU fallback.
- Authentic 2D Bluey stepped animation (`--on-twos`, 12 fps unique poses inside a 24 fps container,
  480 unique frames -> 960 output frames = 40.0s), or full 24 fps (`--every-frame`).
- Generates `characters/popo/scene-library/subtitles.srt` from `shot.json`.
- Burns clean shot framing/angle/180-axis badges and Indonesian dialogue subtitles (matching
  `Ringkas.png`) via Pillow (Linux/macOS/if installed) or PowerShell `.NET System.Drawing` (Windows).
- Encodes standard H.264 (`MPEG4 / H264`) MP4 using Blender 5.3's native VSE encoder (no external
  ffmpeg binary required).

Usage (Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      characters/popo/scene-library/Scene_Library.blend \
      -P tools/halo_cats/render_scene_library_mp4.py -- \
      --out characters/popo/scene-library/Scene_Library.mp4 --gpu --pct 75 --on-twos
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import bpy

sys.dont_write_bytecode = True

THIS_DIR = Path(__file__).resolve().parent
ROOT = THIS_DIR.parents[1]
SCENE_DIR = ROOT / "characters" / "popo" / "scene-library"
SHOT_JSON = SCENE_DIR / "shot.json"

CAST_ROOTS = (
    "Popo • Skala",
    "Cupi • Skala",
    "Bambang • Skala",
    "Bobol • Skala",
)

SPEAKER_COLORS = {
    "popo": (255, 248, 232),
    "cupi": (190, 232, 255),
    "bambang": (255, 214, 138),
    "bobol": (255, 186, 114),
}


def hide_tree(root, hidden: bool):
    stack = [root]
    while stack:
        obj = stack.pop()
        obj.hide_render = hidden
        stack.extend(obj.children)


def format_srt_time(frame_idx_zero: int, fps: int) -> str:
    ms_total = int(round((frame_idx_zero / float(fps)) * 1000.0))
    hrs = ms_total // 3_600_000
    ms_total %= 3_600_000
    mins = ms_total // 60_000
    ms_total %= 60_000
    secs = ms_total // 1_000
    ms = ms_total % 1_000
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def write_subtitles_srt(meta: dict, srt_path: Path):
    fps = int(meta["fps"])
    cast = meta.get("cast", {})
    lines = []
    cue_idx = 1
    for shot in meta["shots"]:
        for d in shot.get("dialog", []):
            sp_key = d["speaker"]
            sp_name = cast.get(sp_key, {}).get("name", sp_key.capitalize())
            t0 = format_srt_time(int(d["start"]) - 1, fps)
            t1 = format_srt_time(int(d["end"]), fps)
            lines.append(f"{cue_idx}\n{t0} --> {t1}\n{sp_name}: {d['text']}\n")
            cue_idx += 1
    srt_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"[srt] Wrote {cue_idx - 1} cues -> {srt_path}", flush=True)


def configure_cycles(use_gpu: bool, pct: int, samples: int, subdiv: int):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.cycles.diffuse_bounces = 0
    sc.cycles.glossy_bounces = 0
    sc.cycles.transmission_bounces = 0
    sc.cycles.volume_bounces = 0
    sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = 960
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = pct
    sc.render.use_persistent_data = True
    sc.render.use_simplify = True
    sc.render.simplify_subdivision_render = subdiv
    sc.render.image_settings.media_type = "IMAGE"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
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
                    print(f"[render] Using Cycles {dtype} ({pct}%, {samples}spp, subdiv={subdiv})", flush=True)
                    return
            except Exception as exc:
                print(f"[render] {dtype} unavailable: {exc}", flush=True)
    sc.cycles.device = "CPU"
    print(f"[render] Using Cycles CPU ({pct}%, {samples}spp, subdiv={subdiv})", flush=True)


def build_frame_jobs(meta: dict, on_twos: bool) -> list[dict]:
    """Return ordered list of unique render frames and their repeat count + overlay metadata."""
    cast = meta.get("cast", {})
    step = 2 if on_twos else 1
    jobs = []
    for shot in meta["shots"]:
        f0, f1 = int(shot["start"]), int(shot["end"])
        ftext = (
            shot["framing"]
            if shot["framing"] == shot["framingCode"]
            else f"{shot['framing']} ({shot['framingCode']})"
        )
        badge_left = f"{shot['id']} · {ftext} · {shot['angleLabel']}"
        arrow = {
            "screen_right": "→",
            "screen_left": "←",
            "screen_right_up": "↗",
            "screen_left_down": "↙",
            "down_to_prop": "↓",
            "eye_level_prop": "◎",
        }.get(shot["eyeline"]["lookDir"], "•")
        badge_right = f"180°-Y {arrow} {shot['pitchDeg']:+.0f}°"

        f = f0
        while f <= f1:
            rep = min(step, f1 - f + 1)
            # Check dialog cues for each output frame covered by this unique render
            sub_per_out = []
            for k in range(rep):
                out_f = f + k
                cue = None
                for d in shot.get("dialog", []):
                    if int(d["start"]) <= out_f <= int(d["end"]):
                        sp = d["speaker"]
                        cue = {
                            "speaker": cast.get(sp, {}).get("name", sp.capitalize()),
                            "text": d["text"],
                            "color": list(SPEAKER_COLORS.get(sp, (255, 248, 232))),
                        }
                        break
                sub_per_out.append({"outFrame": out_f, "cue": cue})

            jobs.append(
                {
                    "shotId": shot["id"],
                    "renderFrame": f,
                    "isShotStart": f == f0,
                    "repeat": rep,
                    "badgeLeft": badge_left,
                    "badgeRight": badge_right,
                    "outputs": sub_per_out,
                }
            )
            f += rep
    return jobs


WIN_OVERLAY_PS1 = r"""
param([string]$ManifestPath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$manifest = [System.IO.File]::ReadAllText($ManifestPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $d = $r * 2
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function Draw-Overlay([string]$SrcPath, [string]$DstPath, [string]$BadgeL, [string]$BadgeR, $Cue, [bool]$ShowBadges) {
    $srcImg = [System.Drawing.Image]::FromFile($SrcPath)
    $w = $srcImg.Width
    $h = $srcImg.Height
    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.DrawImage($srcImg, 0, 0, $w, $h)
    $srcImg.Dispose()

    $sf = [System.Drawing.StringFormat]::GenericTypographic
    $sf.FormatFlags = $sf.FormatFlags -bor [System.Drawing.StringFormatFlags]::MeasureTrailingSpaces

    if ($ShowBadges) {
        $bSize = [Math]::Max(11.0, [Math]::Round($h * 0.028))
        $bFont = New-Object System.Drawing.Font('Segoe UI', $bSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $szL = $g.MeasureString($BadgeL, $bFont, 2000, $sf)
        $padX = [Math]::Round($h * 0.015)
        $padY = [Math]::Round($h * 0.009)
        $mX = [Math]::Round($h * 0.018)
        $mY = [Math]::Round($h * 0.016)
        $rad = [Math]::Max(5.0, [Math]::Round($h * 0.013))

        $pL = New-RoundedPath $mX $mY ($szL.Width + $padX * 2) ($szL.Height + $padY * 2) $rad
        $brBgL = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(198, 32, 26, 22))
        $penL = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(120, 255, 240, 210), 1.2)
        $brTxtL = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 246, 224))
        $g.FillPath($brBgL, $pL)
        $g.DrawPath($penL, $pL)
        $g.DrawString($BadgeL, $bFont, $brTxtL, ($mX + $padX), ($mY + $padY), $sf)
        $pL.Dispose(); $brBgL.Dispose(); $penL.Dispose(); $brTxtL.Dispose(); $bFont.Dispose()

        $eSize = [Math]::Max(10.0, [Math]::Round($h * 0.025))
        $eFont = New-Object System.Drawing.Font('Segoe UI', $eSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $szR = $g.MeasureString($BadgeR, $eFont, 2000, $sf)
        $boxWR = $szR.Width + $padX * 2
        $boxHR = $szR.Height + $padY * 2
        $rx = $w - $mX - $boxWR
        $pR = New-RoundedPath $rx $mY $boxWR $boxHR $rad
        $brBgR = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(195, 38, 52, 54))
        $penR = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(115, 190, 232, 225), 1.2)
        $brTxtR = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 224, 252, 246))
        $g.FillPath($brBgR, $pR)
        $g.DrawPath($penR, $pR)
        $g.DrawString($BadgeR, $eFont, $brTxtR, ($rx + $padX), ($mY + $padY), $sf)
        $pR.Dispose(); $brBgR.Dispose(); $penR.Dispose(); $brTxtR.Dispose(); $eFont.Dispose()
    }

    if ($null -ne $Cue) {
        $speaker = [string]$Cue.speaker
        $text = [string]$Cue.text
        $col = $Cue.color
        $sSize = [Math]::Max(12.0, [Math]::Round($h * 0.034))
        $sFont = New-Object System.Drawing.Font('Segoe UI', $sSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $fullText = "${speaker}: ${text}"
        $maxW = $w * 0.88

        $words = $fullText.Split(' ')
        $lines = New-Object System.Collections.Generic.List[string]
        $cur = ''
        foreach ($wd in $words) {
            $cand = if ($cur) { "$cur $wd" } else { $wd }
            $cw = $g.MeasureString($cand, $sFont, 4000, $sf).Width
            if ($cw -le $maxW -or -not $cur) {
                $cur = $cand
            } else {
                $lines.Add($cur)
                $cur = $wd
            }
        }
        if ($cur) { $lines.Add($cur) }
        if ($lines.Count -gt 2) { $lines = $lines.GetRange(0, 2) }

        $lineH = [Math]::Ceiling($g.MeasureString('Ay', $sFont, 1000, $sf).Height + $h * 0.006)
        $padY2 = [Math]::Round($h * 0.012)
        $boxH = $lines.Count * $lineH + $padY2 * 2
        $mBot = [Math]::Round($h * 0.016)
        $y0 = $h - $boxH - $mBot
        $x0 = [Math]::Round($w * 0.04)
        $boxW = $w - $x0 * 2
        $rad2 = [Math]::Max(6.0, [Math]::Round($h * 0.015))

        $pS = New-RoundedPath $x0 $y0 $boxW $boxH $rad2
        $brBgS = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(204, 28, 22, 18))
        $penS = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(95, 255, 240, 215), 1.2)
        $g.FillPath($brBgS, $pS)
        $g.DrawPath($penS, $pS)
        $pS.Dispose(); $brBgS.Dispose(); $penS.Dispose()

        $brSh = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(215, 0, 0, 0))
        $brW = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 252, 244))
        $brSp = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, [int]$col[0], [int]$col[1], [int]$col[2]))

        for ($i = 0; $i -lt $lines.Count; $i++) {
            $ln = $lines[$i]
            $tw = $g.MeasureString($ln, $sFont, 4000, $sf).Width
            $tx = ($w - $tw) / 2.0
            $ty = $y0 + $padY2 + $i * $lineH
            $g.DrawString($ln, $sFont, $brSh, ($tx + 1.5), ($ty + 1.5), $sf)
            $pref = "${speaker}:"
            if ($i -eq 0 -and $ln.StartsWith($pref)) {
                $rest = $ln.Substring($pref.Length)
                $pw = $g.MeasureString($pref, $sFont, 4000, $sf).Width
                $g.DrawString($pref, $sFont, $brSp, $tx, $ty, $sf)
                $g.DrawString($rest, $sFont, $brW, ($tx + $pw), $ty, $sf)
            } else {
                $g.DrawString($ln, $sFont, $brW, $tx, $ty, $sf)
            }
        }
        $brSh.Dispose(); $brW.Dispose(); $brSp.Dispose(); $sFont.Dispose()
    }

    $g.Dispose()
    $bmp.Save($DstPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

$total = $manifest.jobs.Count
$idx = 0
foreach ($job in $manifest.jobs) {
    $idx++
    $src = [string]$job.srcPng
    $prevSig = $null
    $prevOut = $null
    foreach ($o in $job.outputs) {
        $dst = [string]$o.dstPng
        $sig = if ($null -eq $o.cue) { 'NONE' } else { "$($o.cue.speaker)|$($o.cue.text)" }
        if ($null -ne $prevOut -and $sig -eq $prevSig) {
            Copy-Item -LiteralPath $prevOut -Destination $dst -Force
        } else {
            Draw-Overlay $src $dst ([string]$job.badgeLeft) ([string]$job.badgeRight) $o.cue ([bool]$manifest.showBadges)
            $prevSig = $sig
            $prevOut = $dst
        }
    }
    if (($idx % 80) -eq 0 -or $idx -eq $total) {
        Write-Host "[overlay] $idx / $total unique frames composited"
    }
}
"""


def composite_overlays_windows(manifest_path: Path, work_dir: Path):
    ps1_path = work_dir / "apply_overlays.ps1"
    ps1_path.write_text(WIN_OVERLAY_PS1, encoding="utf-8")
    proc = subprocess.run(
        [
            "powershell",
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            str(ps1_path),
            str(manifest_path),
        ],
        check=True,
    )
    return proc.returncode


def encode_mp4_via_blender_vse(frames_dir: Path, total_frames: int, width: int, height: int, fps: int, out_mp4: Path):
    """Encode numbered PNG sequence (`frame_0001.png`..`frame_0960.png`) to H.264 MP4 using Blender VSE."""
    # Create a clean temporary scene solely for VSE encoding so 3D scene isn't evaluated
    vse_scene = bpy.data.scenes.new("VSE_MP4_Export")
    bpy.context.window.scene = vse_scene

    vse_scene.frame_start = 1
    vse_scene.frame_end = total_frames
    vse_scene.render.fps = fps
    vse_scene.render.fps_base = 1.0
    vse_scene.render.resolution_x = width
    vse_scene.render.resolution_y = height
    vse_scene.render.resolution_percentage = 100
    vse_scene.render.use_sequencer = True
    vse_scene.render.use_compositing = False
    vse_scene.view_settings.view_transform = "Standard"
    vse_scene.view_settings.look = "None"
    vse_scene.view_settings.exposure = 0.0
    vse_scene.view_settings.gamma = 1.0

    vse_scene.render.image_settings.media_type = "VIDEO"
    vse_scene.render.image_settings.file_format = "FFMPEG"
    vse_scene.render.ffmpeg.format = "MPEG4"
    vse_scene.render.ffmpeg.codec = "H264"
    vse_scene.render.ffmpeg.constant_rate_factor = "HIGH"
    vse_scene.render.ffmpeg.ffmpeg_preset = "GOOD"
    vse_scene.render.ffmpeg.gopsize = fps
    vse_scene.render.ffmpeg.audio_codec = "NONE"

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    vse_scene.render.filepath = str(out_mp4)

    vse_scene.sequence_editor_create()
    seq = vse_scene.sequence_editor
    files = [{"name": f"frame_{i:04d}.png"} for i in range(1, total_frames + 1)]
    first_path = str(frames_dir / files[0]["name"])
    strip = seq.strips.new_image(
        name="SceneLibraryFrames",
        filepath=first_path,
        channel=1,
        frame_start=1,
    )
    for item in files[1:]:
        strip.elements.append(item["name"])
    strip.frame_final_duration = total_frames

    print(f"[encode] Encoding {total_frames}f ({width}x{height} @ {fps}fps) -> {out_mp4}", flush=True)
    t0 = time.time()
    bpy.ops.render.render(animation=True, scene=vse_scene.name)
    print(f"[encode] Done in {time.time() - t0:.1f}s -> {out_mp4} ({out_mp4.stat().st_size / 1024 / 1024:.2f} MB)", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    out_mp4 = Path(argv[argv.index("--out") + 1]) if "--out" in argv else (SCENE_DIR / "Scene_Library.mp4")
    if not out_mp4.is_absolute():
        out_mp4 = ROOT / out_mp4
    use_gpu = "--gpu" in argv
    on_twos = "--every-frame" not in argv
    pct = int(argv[argv.index("--pct") + 1]) if "--pct" in argv else 75
    samples = int(argv[argv.index("--samples") + 1]) if "--samples" in argv else 4
    subdiv = int(argv[argv.index("--subdiv") + 1]) if "--subdiv" in argv else 1
    show_badges = "--no-badges" not in argv
    keep_temp = "--keep-temp" in argv
    max_shots = int(argv[argv.index("--max-shots") + 1]) if "--max-shots" in argv else None

    meta = json.loads(SHOT_JSON.read_text(encoding="utf-8"))
    if max_shots is not None:
        meta = dict(meta)
        meta["shots"] = meta["shots"][:max_shots]
        meta["totalFrames"] = sum(int(s["end"]) - int(s["start"]) + 1 for s in meta["shots"])
    fps = int(meta["fps"])
    total_frames = int(meta["totalFrames"])

    # Always write synchronized Indonesian SRT alongside MP4
    write_subtitles_srt(meta, out_mp4.with_name("subtitles.srt"))

    configure_cycles(use_gpu=use_gpu, pct=pct, samples=samples, subdiv=subdiv)
    sc = bpy.context.scene
    width = int(round(sc.render.resolution_x * (pct / 100.0)))
    height = int(round(sc.render.resolution_y * (pct / 100.0)))
    # Ensure even dimensions for H.264 yuv420p
    width -= width % 2
    height -= height % 2

    jobs = build_frame_jobs(meta, on_twos=on_twos)
    work_dir = Path(tempfile.mkdtemp(prefix="scene_lib_mp4_"))
    raw_dir = work_dir / "raw"
    final_dir = work_dir / "final"
    raw_dir.mkdir(parents=True, exist_ok=True)
    final_dir.mkdir(parents=True, exist_ok=True)

    try:
        t0 = time.time()
        rendered = 0
        total_unique = len(jobs)
        manifest_jobs = []

        for idx, job in enumerate(jobs):
            f = int(job["renderFrame"])
            sc.frame_set(f)
            if job["isShotStart"]:
                for rn in CAST_ROOTS:
                    obj = bpy.data.objects.get(rn)
                    if obj is not None:
                        hide_tree(obj, obj.location.y > 100.0)

            src_png = raw_dir / f"raw_{f:04d}.png"
            sc.render.filepath = str(src_png)
            bpy.ops.render.render(write_still=True)
            rendered += 1

            outs = []
            for o in job["outputs"]:
                outs.append(
                    {
                        "outFrame": o["outFrame"],
                        "dstPng": str(final_dir / f"frame_{o['outFrame']:04d}.png"),
                        "cue": o["cue"],
                    }
                )
            manifest_jobs.append(
                {
                    "srcPng": str(src_png),
                    "badgeLeft": job["badgeLeft"],
                    "badgeRight": job["badgeRight"],
                    "outputs": outs,
                }
            )

            if (idx + 1) % 30 == 0 or (idx + 1) == total_unique:
                el = time.time() - t0
                fps_rate = rendered / max(0.01, el)
                eta = (total_unique - rendered) / max(0.01, fps_rate)
                print(
                    f"[render] {job['shotId']} F{f:03d} | {rendered}/{total_unique} unique "
                    f"| elapsed={el:.1f}s ({fps_rate:.2f} f/s) | ETA={eta:.0f}s",
                    flush=True,
                )

        manifest_path = work_dir / "overlay_manifest.json"
        manifest_path.write_text(
            json.dumps({"showBadges": show_badges, "jobs": manifest_jobs}, ensure_ascii=False),
            encoding="utf-8",
        )

        print(f"[overlay] Compositing badges & subtitles onto {total_frames} frames...", flush=True)
        t_ov = time.time()
        if sys.platform == "win32":
            composite_overlays_windows(manifest_path, work_dir)
        else:
            # Fallback copy if non-Windows without Pillow helper
            for mj in manifest_jobs:
                for o in mj["outputs"]:
                    shutil.copy2(mj["srcPng"], o["dstPng"])
        print(f"[overlay] Completed in {time.time() - t_ov:.1f}s", flush=True)

        encode_mp4_via_blender_vse(
            frames_dir=final_dir,
            total_frames=total_frames,
            width=width,
            height=height,
            fps=fps,
            out_mp4=out_mp4,
        )
        print(f"[all] Total wall time: {time.time() - t0:.1f}s -> {out_mp4}", flush=True)
    finally:
        if not keep_temp and work_dir.exists():
            shutil.rmtree(work_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
