#!/usr/bin/env python3
"""stills.py — fast Playwright contact sheets, transition audits, highlight covers, and color-script strips.

  # Custom timestamps
  python scripts/stills.py --project . --times 0.5,2.7,5.8,9.2 --out draft/check.png

  # Segment audit at fixed step (Card 5: 0.5s per segment; Card 7: intro audit)
  python scripts/stills.py --project . --from 0 --to 15 --step 0.5 --out draft/intro_sheet.png

  # Transition audit: samples (t-0.1, t, t+0.1) around every transition (Card 5-Bottom)
  python scripts/stills.py --project . --transitions --out draft/trans_audit.png

  # Export full-res 1920x1080 cover PNGs for every highlight:true shot (Card 2)
  python scripts/stills.py --project . --highlights --out covers/

  # Export 1-frame-per-section horizontal color strip (Card 10 color-script check)
  python scripts/stills.py --project . --colorstrip --out draft/colorstrip.png
"""
import argparse, functools, http.server, io, json, math, os, socketserver, sys, threading
from PIL import Image, ImageDraw, ImageFont


def start_server(root):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=root, **kwargs)
        def log_message(self, *args):
            pass
    httpd = socketserver.TCPServer(('127.0.0.1', 0), Quiet)
    port = httpd.server_address[1]
    th = threading.Thread(target=httpd.serve_forever, daemon=True)
    th.start()
    return httpd, port


def get_font(sz=18):
    for p in ('msyh.ttc', 'C:/Windows/Fonts/msyh.ttc', 'NotoSansCJK-Regular.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        try:
            return ImageFont.truetype(p, sz)
        except Exception:
            pass
    return ImageFont.load_default()


def make_sheet(frames, labels, cols=4, tile_w=480):
    if not frames:
        sys.exit('[stills] no frames captured')
    w0, h0 = frames[0].size
    tile_h = int(round(tile_w * h0 / w0))
    rows = math.ceil(len(frames) / cols)
    pad = 8
    lbl_h = 26
    W = cols * (tile_w + pad) + pad
    H = rows * (tile_h + lbl_h + pad) + pad
    sheet = Image.new('RGB', (W, H), (16, 16, 20))
    draw = ImageDraw.Draw(sheet)
    font = get_font(16)
    for i, (im, lbl) in enumerate(zip(frames, labels)):
        r, c = divmod(i, cols)
        x = pad + c * (tile_w + pad)
        y = pad + r * (tile_h + lbl_h + pad)
        sheet.paste(im.resize((tile_w, tile_h), Image.Resampling.LANCZOS), (x, y))
        draw.rectangle([x, y + tile_h, x + tile_w, y + tile_h + lbl_h], fill=(26, 26, 32))
        draw.text((x + 6, y + tile_h + 4), lbl, fill=(235, 232, 224), font=font)
    return sheet


def capture_times(proj, times, samples=1, hud=False):
    from playwright.sync_api import sync_playwright
    httpd, port = start_server(proj)
    url = f'http://127.0.0.1:{port}/index.html?export=1' + ('&hud=1' if hud else '')
    imgs = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=['--use-gl=angle', '--enable-unsafe-swiftshader'])
            page = browser.new_page(viewport={'width': 1920, 'height': 1080})
            page.goto(url, wait_until='load')
            page.wait_for_function('window.MV_READY === true', timeout=30000)
            canvas = page.locator('#stage')
            for t in times:
                page.evaluate(f'MV.renderFrame({t:.4f}, {{samples: {samples}}})')
                png = canvas.screenshot(type='png')
                imgs.append(Image.open(io.BytesIO(png)).convert('RGB'))
            errs = page.evaluate('MV.errors || []')
            if errs:
                print('[stills] scene errors:', errs[:5])
            browser.close()
    finally:
        httpd.shutdown()
    return imgs


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--project', default='.')
    ap.add_argument('--times', help='comma-separated seconds')
    ap.add_argument('--from', dest='t0', type=float)
    ap.add_argument('--to', dest='t1', type=float)
    ap.add_argument('--step', type=float, default=0.5)
    ap.add_argument('--transitions', action='store_true')
    ap.add_argument('--highlights', action='store_true')
    ap.add_argument('--colorstrip', action='store_true')
    ap.add_argument('--cols', type=int, default=4)
    ap.add_argument('--tile-w', type=int, default=480)
    ap.add_argument('--samples', type=int, default=1)
    ap.add_argument('--hud', action='store_true')
    ap.add_argument('--out', default='draft/stills.png')
    a = ap.parse_args()

    proj = os.path.abspath(a.project)
    sb_path = os.path.join(proj, 'storyboard.json')
    sb = json.load(open(sb_path, encoding='utf-8')) if os.path.exists(sb_path) else {}

    if a.highlights:
        hls = [s for s in sb.get('shots', []) if s.get('highlight')]
        if not hls:
            sys.exit('[stills] no highlight shots marked in storyboard.json')
        times = [(s['start'] + s['end']) * 0.5 for s in hls]
        imgs = capture_times(proj, times, samples=a.samples, hud=False)
        out_dir = os.path.join(proj, a.out) if not os.path.isabs(a.out) else a.out
        os.makedirs(out_dir, exist_ok=True)
        for s, im in zip(hls, imgs):
            fp = os.path.join(out_dir, f"cover_{s['id']}_{s.get('section','')}.png")
            im.save(fp)
            print('[stills] cover ->', fp)
        return

    if a.colorstrip:
        secs = (sb.get('signature') or {}).get('colorScript', [])
        if not secs:
            ana = json.load(open(os.path.join(proj, 'analysis', 'analysis.json'), encoding='utf-8'))
            secs = ana.get('sections', [])
        times = [(s['start'] + s['end']) * 0.5 for s in secs]
        labels = [f"{s.get('section', s.get('name', s.get('label', '')))} @ {t:.1f}s" for s, t in zip(secs, times)]
        imgs = capture_times(proj, times, samples=1, hud=False)
        sheet = make_sheet(imgs, labels, cols=len(imgs), tile_w=280)
        out = os.path.join(proj, a.out) if not os.path.isabs(a.out) else a.out
        os.makedirs(os.path.dirname(out), exist_ok=True)
        sheet.save(out)
        print(f'[stills] colorstrip ({len(imgs)} sections) -> {out}')
        return

    times, labels = [], []
    if a.transitions:
        shots = sb.get('shots', [])
        for i in range(1, len(shots)):
            tr = shots[i].get('trans') or {}
            if tr.get('type', 'cut') == 'cut':
                continue
            t = shots[i]['start']
            for dt in (-0.12, 0.0, 0.12):
                ts = max(0.0, t + dt)
                times.append(ts)
                labels.append(f"{shots[i]['id']} {tr.get('type')} {dt:+.2f}s ({ts:.2f}s)")
        a.cols = 3
    elif a.times:
        times = [float(x.strip()) for x in a.times.split(',') if x.strip()]
        labels = [f"t = {t:.2f}s" for t in times]
    elif a.t0 is not None and a.t1 is not None:
        t = a.t0
        while t <= a.t1 + 1e-6:
            times.append(round(t, 3))
            labels.append(f"t = {t:.2f}s")
            t += a.step
    else:
        sys.exit('[stills] specify --times, --from/--to, --transitions, --highlights, or --colorstrip')

    imgs = capture_times(proj, times, samples=a.samples, hud=a.hud)
    sheet = make_sheet(imgs, labels, cols=a.cols, tile_w=a.tile_w)
    out = os.path.join(proj, a.out) if not os.path.isabs(a.out) else a.out
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out)
    print(f'[stills] {len(imgs)} frames -> {out}')


if __name__ == '__main__':
    main()
