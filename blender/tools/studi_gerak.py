"""Cari pose lokal dan susun lembar studi 25 fps ke timeline tujuan."""
import argparse
from collections import Counter
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parent
STUDY = REPO_ROOT / "references/bluey-reference/gerak-65"
POPO = ROOT / "characters/popo/studi-gerak"


def preview(folder=POPO):
    movie = folder / "Popo_Studi.mp4"
    manifest = folder / "studi.json"
    if not movie.is_file() or not manifest.is_file():
        return None
    return dict(json.loads(manifest.read_text(encoding="utf-8")), url=movie.resolve().as_uri())


def timeline(clip, source_fps, fps, start):
    first = clip["pose"][0][0]
    return [(frame, start + round((frame - first) * fps / source_fps), note)
            for frame, note in clip["pose"]]


def exercises(clips, study):
    sources = {c["id"]: c for c in clips}
    rows = study["latihan"]
    if {r["id"] for r in rows} != set(sources):
        raise ValueError("Cakupan latihan berbeda dari katalog")
    overlaps = {i: [] for i in sources}
    for a, i, j, b, k, m in study["irisan"]:
        if not (a != b and 0 <= i <= j < sources[a]["n"]
                and 0 <= k <= m < sources[b]["n"] and j-i == m-k):
            raise ValueError(f"Irisan salah untuk {a} dan {b}")
        overlaps[a].append(f"{i}-{j} mirip klip {b:02} frame {k}-{m}")
        overlaps[b].append(f"{k}-{m} mirip klip {a:02} frame {i}-{j}")
    result = []
    for row in rows:
        source = sources[row["id"]]
        clip = dict(source, **row)
        marks = clip["pose"]
        frames = [f for f, _ in marks]
        if not (len(frames) >= 3 and frames == sorted(set(frames))
                and 0 <= frames[0] and frames[-1] < source["n"]
                and all(note.strip() for _, note in marks)
                and all(row[key].strip() for key in ("judul", "jenis", "arahan", "batas"))):
            raise ValueError(f"Latihan salah untuk {row['id']}")
        clip["irisan"] = " · ".join(overlaps[row["id"]])
        result.append(clip)
    return result


def export_csv(path, rows, source_fps, fps, start):
    with path.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.writer(f)
        writer.writerow(["klip", "jenis", "latihan", "frame_sumber", "detik",
                         "frame_blender", "frame_bersama", "pose", "arahan", "batas",
                         "irisan_klip", "file"])
        for row in rows:
            keys = timeline(row, source_fps, fps, start)
            counts = Counter(target for _, target, _ in keys)
            for frame, target, note in keys:
                writer.writerow([row["id"], row["jenis"], row["judul"], frame,
                                 frame/source_fps, target, "ya" if counts[target] > 1 else "",
                                 note, row["arahan"], row["batas"], row["irisan"], row["file"]])


def validate(data, folder):
    with (folder / "katalog-master.csv").open(encoding="utf-8-sig") as f:
        catalog = {row["file"]: row for row in csv.DictReader(f)}
    clips = data["clips"]
    if len(catalog) != len(clips) or set(catalog) != {c["file"] for c in clips}:
        raise ValueError("Daftar klip tidak cocok dengan katalog")
    for c in clips:
        path = folder / c["file"]
        for item in (path, path.with_suffix(".txt")):
            if not item.is_file() or not item.stat().st_size:
                raise FileNotFoundError(item)
        seconds = float(catalog[c["file"]]["durasi_detik"])
        if abs(c["n"] - seconds * data["fps"]) > 1:
            raise ValueError(f"Durasi berbeda dari katalog untuk {path}")
        frames = [f for f, _ in c["pose"]]
        if not (len(frames) >= 3 and frames == sorted(set(frames))
                and 0 <= frames[0] and frames[-1] < c["n"]):
            raise ValueError(f"Urutan pose salah untuk {path}")
    print(f"{len(clips)} klip, {sum(len(c['pose']) for c in clips)} pose, "
          f"{sum(c['n'] for c in clips)} frame. Katalog dan berkas sesuai.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cari", nargs="*", help="ID, kategori, nama atau kata kunci")
    parser.add_argument("--fps", type=int, default=24)
    parser.add_argument("--awal", type=int, default=1)
    parser.add_argument("--folder", type=Path, default=Path("E:/ANimated/dataset-bluey-65clip"))
    parser.add_argument("--cek", action="store_true")
    parser.add_argument("--html", action="store_true")
    parser.add_argument("--latihan", action="store_true", help="Cari latihan fisik dan batas pengamatan")
    args = parser.parse_args()
    if args.fps < 1:
        parser.error("FPS harus positif")
    data = json.loads((STUDY / "klip.json").read_text(encoding="utf-8"))
    rows = exercises(data["clips"], json.loads((STUDY / "latihan.json").read_text(encoding="utf-8")))
    if args.cek:
        validate(data, args.folder)
        print(f"{len(rows)} latihan, {sum(len(r['pose']) for r in rows)} penanda.")
    if args.html:
        page = (STUDY / "penampil.html.in").read_text(encoding="utf-8")
        out = ROOT / "out/gerak65"
        out.mkdir(parents=True, exist_ok=True)
        for name, training in [("index.html", False), ("gerak-fisik.html", True)]:
            payload = dict(data, folder=args.folder.resolve().as_uri() + "/",
                           target=args.fps, start=args.awal, latihan=training,
                           clips=rows if training else data["clips"],
                           popo=None if training else preview())
            (out / name).write_text(page.replace("__DATA__", json.dumps(payload, ensure_ascii=False)
                                                .replace("<", "\\u003c")), encoding="utf-8")
            print(out / name)
        sheet = out / f"latihan-{args.fps}fps.csv"
        export_csv(sheet, rows, data["fps"], args.fps, args.awal)
        print(sheet)
    if not args.cari and (args.html or args.cek):
        return
    terms = [word.casefold() for word in args.cari]
    found = 0
    for clip in rows if args.latihan else data["clips"]:
        haystack = json.dumps(clip, ensure_ascii=False).casefold()
        if not all(int(q) == clip["id"] if q.isdecimal() else q in haystack for q in terms):
            continue
        found += 1
        print(f"{clip['id']:02}  {clip['jenis']} / {clip['judul']} / {clip['pelaku']}")
        if not terms:
            continue
        print("   ", args.folder / clip["file"])
        for frame, target, note in timeline(clip, data["fps"], args.fps, args.awal):
            print(f"    {frame/data['fps']:5.2f}s  sumber {frame:3}  ->  F{target:3}  {note}")
        print("   ", clip["arahan"])
        if args.latihan:
            print("   ", clip["batas"])
            if clip["irisan"]:
                print("    Irisan klip", clip["irisan"])
    if not found:
        parser.error("Tidak ada hasil. Gunakan satu kata atau ID 1 sampai 65.")


if __name__ == "__main__":
    main()
