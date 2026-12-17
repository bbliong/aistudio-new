#!/usr/bin/env python3
"""render.py — parallel frame-accurate Playwright + FFmpeg renderer (single timeline, BT.709 disciplined).

  # 15s chorus or intro preview (Card 5 / Card 7)
  python scripts/render.py --project . --from 0 --to 15 --out draft/intro.mp4 --workers 4

  # Full master + mobile 720p lite + shutter motion blur
  python scripts/render.py --project . --out out/master.mp4 --workers 4 --samples 2 --lite

Frames are streamed directly from Chromium into FFmpeg via raw JPEG/PNG pipes — zero disk bloat.
"""
import argparse, concurrent.futures, http.server, json, math, os, shutil, socketserver, subprocess, sys, tempfile, threading, time


def start_server(root):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=root, **kwargs)
        def log_message(self, *args):
            pass
    httpd = socketserver.TCPServer(('127.0.0.1', 0), Quiet)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def render_chunk(args):
    idx, port, f0, f1, t_start, fps, width, height, samples, fmt, crf, seg_path = args
    from playwright.sync_api import sync_playwright
    url = f'http://127.0.0.1:{port}/index.html?export=1'
    codec = 'mjpeg' if fmt == 'jpeg' else 'png'
    ff = subprocess.Popen([
        'ffmpeg', '-y', '-v', 'error',
        '-f', 'image2pipe', '-vcodec', codec, '-r', str(fps), '-i', '-',
        '-c:v', 'libx264', '-crf', str(crf), '-preset', 'medium',
        '-pix_fmt', 'yuv420p',
        '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        seg_path,
    ], stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    errs = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--use-gl=angle', '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': width, 'height': height})
        page.goto(url, wait_until='load')
        page.wait_for_function('window.MV_READY === true', timeout=30000)
        canvas = page.locator('#stage')
        for f in range(f0, f1):
            t = t_start + f / fps
            page.evaluate(f'MV.renderFrame({t:.5f}, {{samples: {samples}}})')
            if fmt == 'jpeg':
                buf = canvas.screenshot(type='jpeg', quality=96)
            else:
                buf = canvas.screenshot(type='png')
            ff.stdin.write(buf)
        errs = page.evaluate('MV.errors || []')
        browser.close()
    ff.stdin.close()
    stderr = ff.stderr.read().decode('utf-8', errors='ignore')
    rc = ff.wait()
    if rc != 0:
        raise RuntimeError(f'worker {idx} ffmpeg failed ({rc}): {stderr[-1000:]}')
    return seg_path, len(errs), errs[:3]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--project', default='.')
    ap.add_argument('--from', dest='t0', type=float, default=0.0)
    ap.add_argument('--to', dest='t1', type=float, default=None)
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--workers', type=int, default=4)
    ap.add_argument('--samples', type=int, default=1, help='shutter motion-blur sub-samples (1=off, 2-4=smooth)')
    ap.add_argument('--png', action='store_true', help='use lossless PNG pipe (default: JPEG Q96, 4x faster)')
    ap.add_argument('--crf', type=int, default=17)
    ap.add_argument('--out', default='out/master.mp4')
    ap.add_argument('--lite', action='store_true', help='also write 720p faststart mobile version')
    a = ap.parse_args()

    proj = os.path.abspath(a.project)
    sb = json.load(open(os.path.join(proj, 'storyboard.json'), encoding='utf-8'))
    meta = sb.get('meta', {})
    width = meta.get('width', 1920)
    height = meta.get('height', 1080)
    dur = meta.get('duration', 30.0)
    t0 = max(0.0, a.t0)
    t1 = min(dur, a.t1) if a.t1 is not None else dur
    total_frames = max(1, int(round((t1 - t0) * a.fps)))
    workers = max(1, min(a.workers, total_frames))
    fmt = 'png' if a.png else 'jpeg'
    out_path = os.path.join(proj, a.out) if not os.path.isabs(a.out) else a.out
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    audio_path = os.path.join(proj, meta.get('audio', 'song.mp3'))

    print(f'[render] {t0:.2f}s -> {t1:.2f}s ({total_frames} frames @ {a.fps}fps, {width}x{height}, samples={a.samples}, workers={workers}, pipe={fmt})')
    t_wall = time.time()
    httpd, port = start_server(proj)
    tmp_dir = tempfile.mkdtemp(prefix='mv_render_')
    try:
        chunk = math.ceil(total_frames / workers)
        jobs = []
        for k in range(workers):
            f0 = k * chunk
            f1 = min(total_frames, (k + 1) * chunk)
            if f0 < f1:
                jobs.append((k, port, f0, f1, t0, a.fps, width, height, a.samples, fmt, a.crf, os.path.join(tmp_dir, f'seg_{k:02d}.mp4')))

        segs = []
        total_errs = 0
        with concurrent.futures.ProcessPoolExecutor(max_workers=len(jobs)) as ex:
            for seg_path, nerr, sample_errs in ex.map(render_chunk, jobs):
                segs.append(seg_path)
                total_errs += nerr
                if sample_errs:
                    print('[render] scene errors:', sample_errs)

        lst = os.path.join(tmp_dir, 'concat.txt')
        with open(lst, 'w', encoding='utf-8') as f:
            for s in segs:
                f.write(f"file '{s.replace(os.sep, '/')}'\n")

        # Concat + mux exact audio slice (copy audio if full song, else AAC 256k lossless-grade slice)
        cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst]
        if os.path.exists(audio_path):
            cmd += ['-ss', f'{t0:.4f}', '-t', f'{(t1 - t0):.4f}', '-i', audio_path,
                    '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest']
        else:
            cmd += ['-c:v', 'copy']
        cmd += ['-movflags', '+faststart', out_path]
        subprocess.run(cmd, check=True)
        elapsed = time.time() - t_wall
        print(f'[render] DONE -> {out_path} ({os.path.getsize(out_path)/1024/1024:.1f} MB in {elapsed:.1f}s, {total_frames/max(elapsed,0.1):.1f} fps, {total_errs} scene errs)')

        if a.lite:
            lite_path = os.path.splitext(out_path)[0] + '_720p_lite.mp4'
            subprocess.run([
                'ffmpeg', '-y', '-v', 'error', '-i', out_path,
                '-vf', 'scale=1280:720:flags=lanczos',
                '-c:v', 'libx264', '-crf', '22', '-preset', 'medium', '-pix_fmt', 'yuv420p',
                '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', lite_path,
            ], check=True)
            print(f'[render] LITE -> {lite_path} ({os.path.getsize(lite_path)/1024/1024:.1f} MB)')
    finally:
        httpd.shutdown()
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == '__main__':
    main()
