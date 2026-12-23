"""
Google Colab GPU worker for heavy C4/C6 Puppet Studio Three.js/Chrome renders.
Runs inside a Colab T4/L4 runtime provisioned via `colab new --gpu T4`.
Extracts /content/pilot-c4-bundle.tar.gz, ensures Node 22 + Chrome + ffmpeg,
executes render-crown-pilot.mjs --video --gpu, and archives outputs to /content/pilot-c4-out.tar.gz.
"""
import os
import shutil
import subprocess
import sys
import tarfile
from pathlib import Path

WORK = Path("/content/pilot-work")
BUNDLE = Path("/content/pilot-c4-bundle.tar.gz")
OUT_TAR = Path("/content/pilot-c4-out.tar.gz")


def run(cmd, cwd=None, env=None):
    print("+", cmd, flush=True)
    subprocess.run(cmd, shell=True, check=True, cwd=cwd, env=env)


def ensure_node22():
    node = shutil.which("node")
    if node:
        ver = subprocess.check_output([node, "-v"], text=True).strip()
        print("Existing node:", ver, flush=True)
        major = int(ver.lstrip("v").split(".")[0])
        if major >= 22:
            return node
    print("Installing Node.js v22.14.0 binary...", flush=True)
    run("curl -fsSL https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz -o /tmp/node22.tar.xz")
    run("mkdir -p /opt/node22 && tar -xf /tmp/node22.tar.xz -C /opt/node22 --strip-components=1")
    return "/opt/node22/bin/node"


def ensure_chrome():
    for candidate in ("/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"):
        if Path(candidate).exists():
            print("Existing browser:", candidate, flush=True)
            return candidate
    print("Installing Google Chrome Stable...", flush=True)
    run("curl -fsSL https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -o /tmp/chrome.deb")
    run("apt-get update -qq && apt-get install -y -qq /tmp/chrome.deb libegl1 libgles2 libvulkan1 mesa-vulkan-drivers")
    return "/usr/bin/google-chrome-stable"


def main():
    run("nvidia-smi || true")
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

    # Try hardware Vulkan GPU -> EGL GPU -> fast 960x540 SwiftShader fallback
    modes = [
        "--video --vulkan --skip-audio",
        "--video --gpu --skip-audio",
        "--video --size=960x540 --skip-audio",
    ]
    last_err = None
    for flags in modes:
        try:
            run(f"{node_bin} project/movie-generator/tools/render-crown-pilot.mjs {flags}", cwd=WORK, env=env)
            last_err = None
            break
        except subprocess.CalledProcessError as exc:
            print(f"Mode '{flags}' failed ({exc}); trying next backend...", flush=True)
            last_err = exc
    if last_err is not None:
        raise last_err

    out_dir = WORK / "production/reviews/pilot-c4"
    if OUT_TAR.exists():
        OUT_TAR.unlink()
    with tarfile.open(OUT_TAR, "w:gz") as tf:
        tf.add(out_dir, arcname="pilot-c4")
    print(f"Archived {OUT_TAR} ({OUT_TAR.stat().st_size} bytes)", flush=True)


if __name__ == "__main__":
    main()
