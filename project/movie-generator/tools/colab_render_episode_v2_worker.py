"""
Google Colab GPU worker for Stage 8 full episode (naoki-imajinasi-v2, 87.7s / 2,631 frames, 12 cast).
Extracts /content/episode-v2-bundle.tar.gz, ensures Node 22 + Chrome + ffmpeg, discovers NVIDIA
EGL/Vulkan ICDs (including /usr/lib64-nvidia on Colab!), renders full 1280x720 HD MP4 on Tesla T4
GPU (or parallel sharded workers if the container lacks NVIDIA GL/EGL), and archives
production/reviews/episode-v2/ into /content/episode-v2-out.tar.gz.
"""
import concurrent.futures
import glob
import json
import os
import shutil
import subprocess
import tarfile
from pathlib import Path

WORK = Path("/content/episode-v2-work")
BUNDLE = Path("/content/episode-v2-bundle.tar.gz")
OUT_TAR = Path("/content/episode-v2-out.tar.gz")


def run(cmd, cwd=None, env=None):
    print("+", cmd, flush=True)
    p = subprocess.Popen(cmd, shell=True, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for line in p.stdout:
        print(line, end="", flush=True)
    rc = p.wait()
    if rc != 0:
        raise subprocess.CalledProcessError(rc, cmd)


def ensure_node22():
    node = shutil.which("node")
    if node:
        ver = subprocess.check_output([node, "-v"], text=True).strip()
        major = int(ver.lstrip("v").split(".")[0])
        if major >= 22:
            print("Existing node:", ver, flush=True)
            return node
    run("curl -fsSL https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz -o /tmp/node22.tar.xz")
    run("mkdir -p /opt/node22 && tar -xf /tmp/node22.tar.xz -C /opt/node22 --strip-components=1")
    return "/opt/node22/bin/node"


def ensure_chrome():
    for candidate in ("/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"):
        if Path(candidate).exists():
            print("Existing browser:", candidate, flush=True)
            return candidate
    run("curl -fsSL https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -o /tmp/chrome.deb")
    run("apt-get update -qq && apt-get install -y -qq /tmp/chrome.deb libegl1 libgles2 libvulkan1 ffmpeg")
    return "/usr/bin/google-chrome-stable"


def find_first_lib(patterns):
    for pat in patterns:
        matches = sorted(glob.glob(pat))
        if matches:
            return matches[0]
    return None


def configure_nvidia_icd(env):
    """Locate or synthesize NVIDIA EGL & Vulkan ICD JSONs (including Colab's /usr/lib64-nvidia)."""
    nvidia_dirs = ["/usr/lib64-nvidia", "/usr/lib/x86_64-linux-gnu", "/usr/local/nvidia/lib64", "/usr/lib64"]
    ld_existing = env.get("LD_LIBRARY_PATH", "")
    extra_ld = [d for d in nvidia_dirs if Path(d).is_dir()]
    if extra_ld:
        env["LD_LIBRARY_PATH"] = ":".join(extra_ld + ([ld_existing] if ld_existing else []))

    egl_lib = find_first_lib([
        "/usr/lib64-nvidia/libEGL_nvidia.so.0",
        "/usr/lib64-nvidia/libEGL_nvidia.so*",
        "/usr/lib/x86_64-linux-gnu/libEGL_nvidia.so.0",
        "/usr/lib/x86_64-linux-gnu/libEGL_nvidia.so*",
        "/usr/local/nvidia/lib64/libEGL_nvidia.so*",
        "/usr/lib64/libEGL_nvidia.so*",
    ])
    print("NVIDIA_EGL_LIB:", egl_lib, flush=True)
    egl_json = next(
        (p for p in ("/usr/share/glvnd/egl_vendor.d/10_nvidia.json", "/etc/glvnd/egl_vendor.d/10_nvidia.json") if Path(p).exists()),
        None,
    )
    if not egl_json and egl_lib:
        egl_json = "/tmp/10_nvidia_egl.json"
        Path(egl_json).write_text(f'{{"file_format_version":"1.0.0","ICD":{{"library_path":"{egl_lib}"}}}}\n')
    if egl_json:
        env["__EGL_VENDOR_LIBRARY_FILENAMES"] = egl_json
        env["__GLX_VENDOR_LIBRARY_NAME"] = "nvidia"
        print("USING_EGL_ICD:", egl_json, flush=True)

    vk_lib = find_first_lib([
        "/usr/lib64-nvidia/libGLX_nvidia.so.0",
        "/usr/lib64-nvidia/libGLX_nvidia.so*",
        "/usr/lib/x86_64-linux-gnu/libGLX_nvidia.so.0",
        "/usr/lib/x86_64-linux-gnu/libGLX_nvidia.so*",
        "/usr/local/nvidia/lib64/libGLX_nvidia.so*",
    ])
    print("NVIDIA_VK_LIB:", vk_lib, flush=True)
    vk_json = next(
        (p for p in ("/usr/share/vulkan/icd.d/nvidia_icd.json", "/etc/vulkan/icd.d/nvidia_icd.json") if Path(p).exists()),
        None,
    )
    if not vk_json and vk_lib:
        vk_json = "/tmp/nvidia_icd.json"
        Path(vk_json).write_text(f'{{"file_format_version":"1.0.0","ICD":{{"library_path":"{vk_lib}","api_version":"1.3.0"}}}}\n')
    if vk_json:
        env["VK_ICD_FILENAMES"] = vk_json
        env["VK_DRIVER_FILES"] = vk_json
        print("USING_VK_ICD:", vk_json, flush=True)


def run_parallel_shards(node_bin, env, width=1280, height=720, extra_flags=""):
    """Fallback parallel shard renderer + lossless ffmpeg concat with synchronized WAV audio."""
    scene = json.loads((WORK / "project/movie-generator/scenes/three/naoki-imajinasi-v2.json").read_text())
    total_frames = int(scene["frameCount"])
    n_shards = max(2, min(4, os.cpu_count() or 2))
    print(f"Running parallel fallback: {n_shards} shards for {total_frames} frames @ {width}x{height}", flush=True)

    # First run QA sheets + contract audit once
    run(f"{node_bin} project/movie-generator/tools/render-episode-v2.mjs --qa-only --width {width} --height {height} {extra_flags}", cwd=WORK, env=env)

    out_dir = WORK / "production/reviews/episode-v2"
    shard_dir = out_dir / "_shards"
    shard_dir.mkdir(parents=True, exist_ok=True)
    chunk = (total_frames + n_shards - 1) // n_shards
    jobs = []
    for i in range(n_shards):
        s = i * chunk + 1
        e = min(total_frames, (i + 1) * chunk)
        if s > total_frames:
            break
        shard_path = shard_dir / f"shard_{i:02d}.mp4"
        jobs.append((i, s, e, shard_path))

    def _run_shard(job):
        idx, s, e, sp = job
        cmd = (
            f"{node_bin} project/movie-generator/tools/render-episode-v2.mjs "
            f"--mp4 --skip-qa --start {s} --end {e} --shard-out {sp} "
            f"--width {width} --height {height} {extra_flags}"
        )
        run(cmd, cwd=WORK, env=env)
        return sp

    with concurrent.futures.ThreadPoolExecutor(max_workers=len(jobs)) as ex:
        futs = [ex.submit(_run_shard, j) for j in jobs]
        shard_paths = [f.result() for f in futs]

    concat_list = shard_dir / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p}'" for p in shard_paths) + "\n")
    audio_path = WORK / scene["audio"]
    final_mp4 = out_dir / "naoki-imajinasi-v2.mp4"
    run(
        f"ffmpeg -y -f concat -safe 0 -i {concat_list} -i {audio_path} "
        f"-c:v copy -c:a aac -b:a 160k -shortest -movflags +faststart {final_mp4}",
        cwd=WORK,
        env=env,
    )
    shutil.rmtree(shard_dir, ignore_errors=True)
    print(f"MERGED_MP4: {final_mp4} ({final_mp4.stat().st_size / 1048576:.2f} MiB)", flush=True)


def main():
    run("nvidia-smi || true")
    run("echo NPROC=$(nproc); ls -la /usr/lib64-nvidia/ 2>/dev/null | head -n 40 || true")
    node_bin = ensure_node22()
    chrome_bin = ensure_chrome()

    if WORK.exists():
        shutil.rmtree(WORK)
    WORK.mkdir(parents=True, exist_ok=True)
    print(f"Extracting {BUNDLE} -> {WORK}", flush=True)
    with tarfile.open(BUNDLE, "r:gz") as tf:
        tf.extractall(WORK)

    env = os.environ.copy()
    env["PATH"] = f"{Path(node_bin).parent}:{env.get('PATH', '')}"
    env["CHROME"] = chrome_bin
    configure_nvidia_icd(env)

    # 1. Try REAL NVIDIA Tesla T4 hardware GPU first (EGL, then Vulkan) at full 1280x720 HD
    gpu_ok = False
    for flags in (
        "--mp4 --gpu --require-gpu --width 1280 --height 720",
        "--mp4 --vulkan --require-gpu --width 1280 --height 720",
    ):
        try:
            run(f"{node_bin} project/movie-generator/tools/render-episode-v2.mjs {flags}", cwd=WORK, env=env)
            gpu_ok = True
            break
        except subprocess.CalledProcessError as exc:
            print(f"GPU mode '{flags}' unavailable ({exc}); trying next...", flush=True)

    # 2. If container lacks NVIDIA GL/EGL, render in parallel shards at 1280x720 (much faster than single process!)
    if not gpu_ok:
        run_parallel_shards(node_bin, env, width=1280, height=720)

    out_dir = WORK / "production/reviews/episode-v2"
    if OUT_TAR.exists():
        OUT_TAR.unlink()
    with tarfile.open(OUT_TAR, "w:gz") as tf:
        tf.add(out_dir, arcname="episode-v2")
    print(f"Archived {OUT_TAR} ({OUT_TAR.stat().st_size} bytes)", flush=True)


if __name__ == "__main__":
    main()
