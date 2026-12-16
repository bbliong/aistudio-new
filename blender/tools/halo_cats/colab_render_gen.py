"""Buat script Colab mandiri: embed blend+shot.json+render_video.py+audio (base64),
unduh Blender 5.3 di runtime Colab, render GPU/CPU, cetak MP4 base64 ke stdout
di antara penanda. Jalankan: colab run --gpu T4 colab_<id>.py > hasil.log
Lalu: python3 colab_render_gen.py --extract hasil.log out.mp4
"""
import base64
import gzip
import sys
from pathlib import Path

TEMPLATE = '''
import base64, gzip, os, subprocess, sys
FILES = {files!r}
for name, b64 in FILES.items():
    data = gzip.decompress(base64.b64decode(b64))
    open(name, "wb").write(data)
    print("tulis", name, len(data), flush=True)
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "pillow"], check=False)
if not os.path.exists("blender/blender"):
    urls = [
        "https://mirrors.ocf.berkeley.edu/blender/release/Blender5.3/blender-5.3.0-linux-x64.tar.xz",
        "https://download.blender.org/release/Blender5.3/blender-5.3.0-linux-x64.tar.xz",
        "https://mirror.clarkson.edu/blender/release/Blender5.3/blender-5.3.0-linux-x64.tar.xz",
        "https://ftp.nluug.nl/pub/graphics/blender/release/Blender5.3/blender-5.3.0-linux-x64.tar.xz",
    ]
    ok = False
    for url in urls:
        print("unduh blender", url, flush=True)
        r = subprocess.run(["curl", "-fL", "--retry", "2", "-o", "blender.tar.xz", url])
        if r.returncode == 0 and os.path.getsize("blender.tar.xz") > 100_000_000:
            ok = True
            break
    assert ok, "unduh Blender gagal semua mirror"
    subprocess.run(["mkdir", "-p", "blender"], check=True)
    subprocess.run(["tar", "-xf", "blender.tar.xz", "-C", "blender", "--strip-components=1"], check=True)
print(subprocess.run(["blender/blender", "--version"], capture_output=True, text=True).stdout[:80], flush=True)
import shutil
print(subprocess.run(["nvidia-smi", "-L"], capture_output=True, text=True).stdout if shutil.which("nvidia-smi") else "CPU session", flush=True)
cmd = ["blender/blender", "-b", {blend!r}, "--factory-startup", "--disable-autoexec",
       "--python-exit-code", "1", "-P", "render_video.py", "--",
       "--meta", "shot.json", "--out", "out.mp4", "--audio", "musik.mp3", "--gpu"]
proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
for line in proc.stdout:
    if "[render]" in line or "Error" in line or "Traceback" in line:
        print(line.rstrip(), flush=True)
proc.wait()
print("render exit", proc.returncode, flush=True)
assert proc.returncode == 0 and os.path.exists("out.mp4")
data = open("out.mp4", "rb").read()
print("MP4_SIZE", len(data), flush=True)
print("===MP4_B64_START===", flush=True)
print(base64.b64encode(gzip.compress(data, 6)).decode(), flush=True)
print("===MP4_B64_END===", flush=True)
'''


def pack(path: Path) -> str:
    return base64.b64encode(gzip.compress(path.read_bytes(), 6)).decode()


def main():
    if sys.argv[1] == "--extract":
        log = Path(sys.argv[2]).read_text(errors="ignore")
        start = log.index("===MP4_B64_START===") + len("===MP4_B64_START===")
        end = log.index("===MP4_B64_END===")
        b64 = "".join(log[start:end].split())
        data = gzip.decompress(base64.b64decode(b64))
        Path(sys.argv[3]).write_bytes(data)
        print("extracted", sys.argv[3], len(data))
        return
    scene_dir, render_py, audio, out_script = map(Path, sys.argv[1:5])
    blend = next(scene_dir.glob("*.blend"))
    files = {blend.name: pack(blend), "shot.json": pack(scene_dir / "shot.json"),
             "render_video.py": pack(render_py), "musik.mp3": pack(audio)}
    script = TEMPLATE.format(files=files, blend=blend.name)
    out_script.write_text(script)
    print("script", out_script, out_script.stat().st_size // 1024, "KB blend", blend.name)


if __name__ == "__main__":
    main()
