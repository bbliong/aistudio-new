"""Offline beat and color worksheet. Does not open Blender or write files."""
import argparse
from decimal import Decimal, ROUND_HALF_UP


# Starting points, ordered by visual role rather than by room or prop.
ROLES = ('jauh', 'tumpuan', 'tengah', 'bidang hangat', 'lis', 'bayangan kontak', 'fokus')
PALETTES = {
    'hangat': 'FFF0BC FFD49D ABD6C9 E69878 FFF9E7 D59469 337E80',
    'sejuk': 'D5ECED BBDCB7 93C8C1 EBB187 FFF5DC 83AD96 BE6153',
    'redup': 'B5C6E0 A3ACCA 809CB8 DC9A84 FFEAC6 69769A FFD078',
}


def timeline(seconds, fps):
    elapsed, previous = Decimal(0), 0
    spans = []
    for duration in seconds:
        if not duration.is_finite() or duration <= 0 or fps <= 0:
            raise ValueError('Durasi dan fps harus positif')
        elapsed += duration
        end = int((elapsed * fps).to_integral_value(rounding=ROUND_HALF_UP))
        if end <= previous:
            raise ValueError('Beat terlalu pendek untuk fps yang dipilih')
        spans.append((previous + 1, end))
        previous = end
    return spans


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tone', choices=PALETTES)
    parser.add_argument('seconds', nargs='+', type=Decimal)
    parser.add_argument('--fps', type=int, default=24)
    parser.add_argument('--contact', type=int, nargs='+', default=[], help='Frame mulai dari 1')
    args = parser.parse_args()
    try:
        spans = timeline(args.seconds, args.fps)
    except ValueError as exc:
        parser.error(str(exc))
    last = spans[-1][1]
    if any(f < 1 or f > last for f in args.contact):
        parser.error(f'Kontak harus di frame 1 sampai {last}')
    print('Palet awal, sesuaikan dengan referensi dan siluet.')
    print(' | '.join(f'{role} {color}' for role, color in zip(ROLES, PALETTES[args.tone].split())))
    print('| Frame | Aksi dan tumpuan | Tatapan dan respons | Kamera dan fokus |')
    print('| --- | --- | --- | --- |')
    qa = set()
    for start, end in spans:
        print(f'| {start}-{end} | | | |')
        qa.update((start, end))
    for f in args.contact:
        qa.update(range(max(1, f-1), min(last, f+1)+1))
    print('Frame uji awal', sorted(qa))


if __name__ == '__main__':
    main()
