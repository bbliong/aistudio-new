import sys
from pathlib import Path
import bpy


def get_opt(argv, flag: str, default: str):
    if flag in argv:
        idx = argv.index(flag)
        if idx + 1 < len(argv):
            return argv[idx + 1]
    return default


def encode_mp4(frames_dir: Path, out_mp4: Path, count: int, fps: int, width: int, height: int):
    frame_files = sorted(frames_dir.glob("f*.png"))
    if len(frame_files) < count:
        raise RuntimeError(f"Expected {count} frames in {frames_dir}, found {len(frame_files)}")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.fps = fps
    scene.frame_start = 1
    scene.frame_end = count
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"

    img = scene.render.image_settings
    if hasattr(img, "media_type"):
        img.media_type = "VIDEO"
    img.file_format = "FFMPEG"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.constant_rate_factor = "HIGH"
    scene.render.ffmpeg.ffmpeg_preset = "GOOD"
    scene.render.filepath = str(out_mp4)

    seq_ed = scene.sequence_editor_create()
    strips = getattr(seq_ed, "strips", None)
    if strips is None:
        strips = getattr(seq_ed, "sequences")
    strip = strips.new_image(
        name="PuppetFrames",
        filepath=str(frame_files[0]),
        channel=1,
        frame_start=1,
    )
    for f in frame_files[1:count]:
        strip.elements.append(f.name)
    strip.frame_final_duration = count

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.render.render(animation=True)
    print(f"[encode] Wrote {out_mp4}")


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    frames_dir = Path(get_opt(argv, "--frames-dir", "out/frames")).resolve()
    out_mp4 = Path(get_opt(argv, "--out-mp4", "out/render.mp4")).resolve()
    count = int(get_opt(argv, "--count", "300"))
    fps = int(get_opt(argv, "--fps", "30"))
    width = int(get_opt(argv, "--width", "1920"))
    height = int(get_opt(argv, "--height", "1080"))
    encode_mp4(frames_dir, out_mp4, count, fps, width, height)


if __name__ == "__main__":
    main()
