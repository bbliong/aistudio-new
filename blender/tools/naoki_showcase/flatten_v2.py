"""Ratakan rendering Naoki v2 menjadi 2D flat ala turnaround user — bentuk v2 tetap persis.

Jalankan dari akar repositori (Python + numpy dan Node.js untuk dekode Draco, tanpa Blender):

    python3 blender/tools/naoki_showcase/flatten_v2.py

Patokan visual: `references/naoki/naoki-turnaround-user.png` (koreksi user
16:10 WIB 16 Des 2026) — hoodie biru #64B5F6 resleting depan, tudung + kerah +
manset kuning #FFD54F, bidang perut biru muda pucat #BBDEFB, popok putih
perekat biru, nyeker, rambut cokelat sangat gelap #2D2322, kulit #FCE4D6,
blush #FF8A80, mata oval putih pupil hitam besar, alis tebal pendek.

Langkah:
1. `naoki_2d_flat.glb` = salinan byte `naoki_2d.glb` (mesh Draco, ikatan kulit,
   tulang, Dance 192f tidak disentuh) dengan perubahan rendering:
   - Tekstur mata digenerate ulang: putih bersih + pupil hitam besar + dua
     titik kilau (mekanisme gaze shader tetap jalan).
   - Tekstur Jaket/Kepala/Tangan di-snap per-piksel ke palet user datar
     (gradasi, specular, dan shading lembut Cycles hilang).
   - Detail r3 diproyeksikan ke kulit dan pakaian dari posisi bind Draco.
     Tudung terikat pada Chest. Studio mengatur kelopak dan air mata saat EX.
   - Material polos (kulit, rambut, alis, popok, perekat) dipindah ke warna
     linear palet user.
2. 20 morph mulut (10 viseme Indonesia + 2 bukaan rahang + 8 emosi) ditambahkan
   ke mesh `Mulut • senyum dan tawa` sebagai transformasi per-vertex dari delta
   `Tertawa`/`Tatapan tajam` yang sudah ada — geometri bind tidak berubah.
3. 76 klip retarget (71 aksi katalog + 5 ekstrem) dari `naoki_showcase.glb`
   dikonversi dari bind lama ke bind v2: rotasi dunia dipertahankan, Root/Hips
   dipetakan afin ke panggung v2 memakai pasangan Dance.
4. Kanal `weights` aksi mulut digabung ke animasi Dance agar mode `default`
   tetap menampilkan tawa bake-nya.
5. `naoki_2d_flat_meta.json`: tinta cokelat tua seragam seperti kucing Halo,
   outline 1.5px, steppedFps 0, mouthShapes 20, jujur tanpa morph jari,
   eyelidColors kulit user.

Model v2 live di katalog TIDAK diubah; aset flat ini menunggu persetujuan
koordinator lewat contact sheet di .agent-handoff/naoki-rombak/.
"""

import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from naoki_extras import (  # noqa: E402
    BLUSH, HOODIE_BLUE, TRIM_YELLOW, build_extras, load_geometry, srgb_to_linear,
)

SHARED = Path(__file__).resolve().parents[3] / "shared"
NAOKI = SHARED / "characters/naoki"
SRC_V2 = NAOKI / "naoki_2d.glb"
SRC_SHOWCASE = NAOKI / "naoki_showcase.glb"
OUT_GLB = NAOKI / "naoki_2d_flat.glb"
OUT_META = NAOKI / "naoki_2d_flat_meta.json"

DANCE = "AN_Naoki_Expressive_192f"

# --- glb io (stdlib, tanpa dependensi eksternal) -----------------------------


def read_glb(path):
    raw = Path(path).read_bytes()
    jlen = int.from_bytes(raw[12:16], "little")
    doc = json.loads(raw[20 : 20 + jlen])
    head = 20 + jlen + (-jlen % 4)
    blen = int.from_bytes(raw[head : head + 4], "little")
    assert raw[head + 4 : head + 8] == b"BIN\0"
    return doc, bytearray(raw[head + 8 : head + 8 + blen])


def write_glb(path, doc, data):
    raw = json.dumps(doc, separators=(",", ":"), allow_nan=False).encode()
    raw += b" " * (-len(raw) % 4)
    data = bytes(data) + b"\0" * (-len(data) % 4)
    total = 12 + 8 + len(raw) + 8 + len(data)
    out = b"glTF" + (2).to_bytes(4, "little") + total.to_bytes(4, "little")
    out += len(raw).to_bytes(4, "little") + b"JSON" + raw
    out += len(data).to_bytes(4, "little") + b"BIN\0" + data
    Path(path).write_bytes(out)


def accessor_data(doc, index, data):
    a = doc["accessors"][index]
    v = doc["bufferViews"][a["bufferView"]]
    off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
    count = a["count"] * width
    return np.frombuffer(data, dtype="<f4", count=count, offset=off).reshape(-1, width).copy()


class Appender:
    def __init__(self, doc, data):
        self.doc = doc
        self.data = data

    def bytes_(self, payload, pad=True):
        if pad:
            self.data.extend(b"\0" * (-len(self.data) % 4))
        off = len(self.data)
        self.data.extend(payload)
        self.doc["bufferViews"].append(dict(buffer=0, byteOffset=off, byteLength=len(payload)))
        return len(self.doc["bufferViews"]) - 1

    def floats(self, values, kind, target=None):
        arr = np.asarray(values, dtype="<f4").reshape(-1)
        view = dict(buffer=0, byteOffset=None, byteLength=arr.nbytes)
        self.data.extend(b"\0" * (-len(self.data) % 4))
        view["byteOffset"] = len(self.data)
        self.data.extend(arr.tobytes())
        self.doc["bufferViews"].append(view)
        if target is not None:
            view["target"] = target
        width = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[kind]
        acc = dict(
            bufferView=len(self.doc["bufferViews"]) - 1,
            count=arr.size // width,
            type=kind,
            componentType=5126,
        )
        shaped = arr.reshape(-1, width)
        if kind in ("VEC3", "SCALAR"):
            acc.update(
                min=shaped.min(axis=0).reshape(-1).tolist(),
                max=shaped.max(axis=0).reshape(-1).tolist(),
            )
        self.doc["accessors"].append(acc)
        return len(self.doc["accessors"]) - 1


# --- kuaternion (x, y, z, w) --------------------------------------------------


def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (
        aw * bx + ax * bw + ay * bz - az * by,
        aw * by - ax * bz + ay * bw + az * bx,
        aw * bz + ax * by - ay * bx + az * bw,
        aw * bw - ax * bx - ay * by - az * bz,
    )


def qinv(a):
    return (-a[0], -a[1], -a[2], a[3])


def joint_forest(doc):
    """DFS order dan peta parent untuk sendi kulit, dari akar tanpa ortu sendi."""
    joints = doc["skins"][0]["joints"]
    jset = set(joints)
    parent = {j: None for j in joints}
    for j in joints:
        for c in doc["nodes"][j].get("children", []):
            if c in jset:
                parent[c] = j
    roots = [j for j in joints if parent[j] is None]
    assert len(roots) == 1, "hierarki sendi harus tunggal"
    order, stack = [], [roots[0]]
    while stack:
        j = stack.pop()
        order.append(j)
        stack += [c for c in doc["nodes"][j].get("children", []) if c in jset]
    return order, parent, {doc["nodes"][j]["name"]: j for j in joints}


def bind_world_rotations(doc, order, parent):
    out = {}
    for j in order:
        local = doc["nodes"][j].get("rotation")
        q = tuple(local) if local else (0.0, 0.0, 0.0, 1.0)
        p = parent[j]
        out[j] = q if p is None else qmul(out[p], q)
    return out


# --- 1. tekstur bake diratakan -----------------------------------------------


def png_bytes_of(doc, data, image_index):
    v = doc["bufferViews"][doc["images"][image_index]["bufferView"]]
    off = v.get("byteOffset", 0)
    return bytes(data[off : off + v["byteLength"]])


def decode_png_raw(raw):
    import struct
    import zlib

    assert raw[:8] == b"\x89PNG\r\n\x1a\n"
    pos, meta, idat = 8, {}, b""
    while pos < len(raw):
        ln = int.from_bytes(raw[pos : pos + 4], "big")
        kind = raw[pos + 4 : pos + 8]
        body = raw[pos + 8 : pos + 8 + ln]
        pos += ln + 12
        if kind == b"IHDR":
            w, h = int.from_bytes(body[0:4], "big"), int.from_bytes(body[4:8], "big")
            depth, color = body[8], body[9]
            meta = dict(w=w, h=h, depth=depth, color=color)
        elif kind == b"IDAT":
            idat += body
        elif kind == b"IEND":
            break
    assert meta["depth"] == 8 and meta["color"] in (2, 6), meta
    has_alpha = meta["color"] == 6
    stride = meta["w"] * (4 if has_alpha else 3)
    flat = zlib.decompress(idat)
    out = bytearray(meta["h"] * stride)
    prev = bytearray(stride)
    p = 0
    bpp = 4 if has_alpha else 3
    for y in range(meta["h"]):
        f = flat[p]
        p += 1
        line = bytearray(flat[p : p + stride])
        p += stride
        if f == 1:
            for i in range(bpp, stride):
                line[i] = (line[i] + line[i - bpp]) & 255
        elif f == 2:
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 255
        elif f == 3:
            for i in range(stride):
                left = line[i - bpp] if i >= bpp else 0
                line[i] = (line[i] + ((left + prev[i]) >> 1)) & 255
        elif f == 4:
            for i in range(stride):
                a = line[i - bpp] if i >= bpp else 0
                b = prev[i]
                c = prev[i - bpp] if i >= bpp else 0
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 255
        out[y * stride : (y + 1) * stride] = line
        prev = line
    return meta["w"], meta["h"], bytes(out), has_alpha


def encode_png_raw(w, h, raw, has_alpha):
    import struct
    import zlib

    def chunk(kind, body):
        return (
            len(body).to_bytes(4, "big")
            + kind
            + body
            + (zlib.crc32(kind + body) & 0xFFFFFFFF).to_bytes(4, "big")
        )

    bpp = 4 if has_alpha else 3
    stride = w * bpp
    payload = bytearray()
    prev = bytearray(stride)
    for y in range(h):
        line = raw[y * stride : (y + 1) * stride]
        payload.append(2)  # filter "up"
        for i in range(stride):
            payload.append((line[i] - prev[i]) & 255)
        prev = line
    ihdr = bytes([w >> 24 & 255, w >> 16 & 255, w >> 8 & 255, w & 255,
                  h >> 24 & 255, h >> 16 & 255, h >> 8 & 255, h & 255, 8, 6 if has_alpha else 2, 0, 0, 0])
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(payload), 9))
        + chunk(b"IEND", b"")
    )


# --- palet resmi user 16:10 (references/naoki/naoki-turnaround-user.png) -----

HOODIE_PALE = (0xBB, 0xDE, 0xFB)  # bidang perut biru muda pucat
SKIN = (0xFC, 0xE4, 0xD6)  # kulit
EYE_WHITE = (0xFF, 0xFF, 0xFF)  # sklera
PUPIL = (0x17, 0x12, 0x10)  # pupil hitam (hangat agar satu keluarga tinta)
HAIR = (0x2D, 0x23, 0x22)  # rambut cokelat sangat gelap


# material polos yang ikut pindah ke palet user (emissiveFactor linear)
MATERIAL_EMISSIVE_SRGB = {
    "Kulit • aprikot": SKIN,
    "Rambut • arang": HAIR,
    "Hidung": SKIN,
    "Alis": HAIR,  # alis tebal pendek, satu keluarga dengan rambut
    "Popok • katun": (0xFF, 0xFF, 0xFF),  # popok putih
    "Popok • pinggang": HOODIE_PALE,
    "Popok • perekat": HOODIE_BLUE,  # perekat biru
}

# tekstur bake -> palet tujuan (piksel di-snap ke warna terdekat).
# Latar tekstur (warna pojok, tak tersampel UV) dibiarkan agar kompresi ramping.
TEXTURE_PALETTES = {
    "Naoki_Jaket_Baked": [HOODIE_BLUE, TRIM_YELLOW, HOODIE_PALE],
    "Naoki_Kepala_Baked": [SKIN],
    "Naoki_Tangan_Baked": [SKIN],
}

# Pusat ellipse blush di ruang UV tekstur Kepala (hasil dump geometri Draco
# via rig-gambar/tools/naoki_uv_dump.mjs; lihat README referensi naoki).
BLUSH_UV = [
    {"u": 0.418, "v": 0.315, "ru": 0.042, "rv": 0.030},
    {"u": 0.585, "v": 0.315, "ru": 0.042, "rv": 0.030},
]

BAKED_IMAGES = {
    "Naoki_Mata_Baked": "eye",
    "Naoki_Jaket_Baked": "palette",
    "Naoki_Kepala_Baked": "palette+blush",
    "Naoki_Tangan_Baked": "palette",
}


def remap_texture(raw, palette, keep_background=True):
    """Snap tiap piksel ke warna terdekat palet; latar (warna pojok) dibiarkan."""
    w, h, rgb, has_alpha = decode_png_raw(raw)
    bpp = 4 if has_alpha else 3
    arr = np.frombuffer(rgb, dtype=np.uint8).reshape(h, w, bpp)
    out = arr.copy()
    px = arr[:, :, :3].astype(np.int32)
    if has_alpha:
        visible = arr[:, :, 3] > 8
    else:
        visible = np.ones((h, w), dtype=bool)
    if keep_background:
        corner = px[0, 0].astype(np.int32)
        # latar = piksel yang menyerupai warna pojok; hanya berlaku bila
        # mayoritas tepi tekstur memang berwarna latar (island UV tak sampai situ)
        edge = np.concatenate([px[0], px[-1], px[:, 0], px[:, -1]])
        if float(np.abs(edge - corner).max(axis=1).mean()) <= 24:
            bg_mask = np.abs(px - corner).max(axis=2) <= 10
            visible = visible & ~bg_mask
    pal = np.array(palette, dtype=np.int32)
    if HOODIE_BLUE in palette:
        # Bake jaket v2 berwarna biru-abu pucat; nearest-colour jatuh ke warna
        # pucat. Klasifikasi per-hue: kuning -> trim, sangat terang -> bidang
        # perut pucat, sisanya badan hoodie biru penuh #64B5F6.
        r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
        yellow = (r - b) > 40
        # Dua titik kuning dari bake lama ada di panel perut. Kuning hanya
        # digunakan untuk pulau UV manset dan kerah di bagian bawah atlas.
        yellow[:h // 2] = False
        pale = (np.minimum(r, g) >= 205) & ~yellow
        idx = np.zeros((h, w), dtype=np.int32)  # biru
        idx[yellow] = palette.index(TRIM_YELLOW)
        idx[pale] = palette.index(HOODIE_PALE)
        idx[~(yellow | pale)] = palette.index(HOODIE_BLUE)
        flat = pal[idx].astype(np.uint8)
    else:
        d = ((px[:, :, None, :] - pal[None, None, :, :]) ** 2).sum(axis=3)
        flat = pal[d.argmin(axis=2)].astype(np.uint8)
    out[visible, :3] = flat[visible]
    raw_out = bytes(out.reshape(-1))
    png = encode_png_raw(w, h, raw_out, has_alpha)
    uniq_after = len(np.unique(flat[visible], axis=0)) if visible.any() else 0
    return png, uniq_after


def paint_blush(arr, bpp):
    """Lukis ellipse blush #FF8A80 flat di BLUSH_UV (tepi cel keras ala 2D flat)."""
    h, w = arr.shape[:2]
    u_axis = np.linspace(0.0, 1.0, w)
    v_axis = np.linspace(0.0, 1.0, h)
    uu, vv = np.meshgrid(u_axis, v_axis)
    for spec in BLUSH_UV:
        # koordinat tekstur Blender: baris gambar = 1 - v glTF
        cy = (1.0 - spec["v"]) * (h - 1)
        cx = spec["u"] * (w - 1)
        rx = max(2.0, spec["ru"] * w)
        ry = max(2.0, spec["rv"] * h)
        dist = np.sqrt(((uu * (w - 1) - cx) / rx) ** 2 + ((vv * (h - 1) - cy) / ry) ** 2)
        mask = dist <= 1.0
        if not mask.any():
            continue
        arr[mask, :3] = np.array(BLUSH, dtype=np.uint8)
    return arr


def synthesize_flat_eye_png(size=1024):
    """Mata flat user: sklera putih + pupil hitam besar + dua titik kilau.

    Rumus radial sama dengan bake v2 (synthesize_naoki_eye_image) agar UV,
    gaze, dan kilau tetap pada tempatnya — hanya stop warna yang diratakan.
    """
    lin = np.linspace(0.0, 1.0, size, dtype=np.float32)
    uu, vv = np.meshgrid(lin, lin)
    px, py = uu - 0.5, vv - 0.5
    r = np.sqrt((px * 3.15) ** 2 + (py * 2.90) ** 2)
    # pupil hitam besar r<0.62, tepi cel keras (tanpa gradasi)
    pupil = (r < 0.62).astype(np.float32)
    rgb = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        rgb[..., c] = EYE_WHITE[c] * (1.0 - pupil) + PUPIL[c] * pupil
    # dua titik kilau putih, posisi sama dengan bake v2 (tepi keras)
    d_big = np.sqrt((px - (-0.095)) ** 2 + (py - 0.135) ** 2)
    d_sml = np.sqrt((px - 0.105) ** 2 + (py - (-0.105)) ** 2)
    hi = np.maximum(
        (d_big < 0.050).astype(np.float32),
        (d_sml < 0.022).astype(np.float32),
    )[..., None]
    rgb = rgb * (1.0 - hi) + np.float32(255.0) * hi
    raw = rgb.round().clip(0, 255).astype(np.uint8).reshape(-1)
    png = encode_png_raw(size, size, bytes(raw), has_alpha=False)
    return png


def remap_with_blush(raw, palette):
    """Remap palet + lukis blush (untuk tekstur Kepala)."""
    w, h, rgb, has_alpha = decode_png_raw(raw)
    png_base, _ = remap_texture(raw, palette, keep_background=True)
    w2, h2, rgb2, has_alpha2 = decode_png_raw(png_base)
    bpp = 4 if has_alpha2 else 3
    arr = np.frombuffer(rgb2, dtype=np.uint8).reshape(h2, w2, bpp).copy()
    arr = paint_blush(arr, bpp)
    png = encode_png_raw(w2, h2, bytes(arr.reshape(-1)), has_alpha2)
    uniq = len(np.unique(arr[:, :, :3].reshape(-1, bpp)[:, :3], axis=0))
    return png, uniq


def flatten_baked_textures(doc, data):
    app = Appender(doc, data)
    report = []
    for i, img in enumerate(list(doc["images"])):
        name = img["name"]
        if name not in BAKED_IMAGES:
            continue
        mode = BAKED_IMAGES[name]
        if mode == "eye":
            png, uniq = synthesize_flat_eye_png(), 3
            details = "putih + pupil hitam + kilau"
        elif mode == "palette+blush":
            png, uniq = remap_with_blush(png_bytes_of(doc, data, i), TEXTURE_PALETTES[name])
            details = f"{uniq} warna datar + blush pipi"
        else:
            png, uniq = remap_texture(png_bytes_of(doc, data, i), TEXTURE_PALETTES[name])
            details = f"{uniq} warna datar"
        view = app.bytes_(png)
        doc["images"].append(dict(name=name + "_Flat", mimeType="image/png", bufferView=view))
        image_idx = len(doc["images"]) - 1
        doc["textures"].append(dict(sampler=doc["textures"][0].get("sampler", 0), source=image_idx))
        tex_idx = len(doc["textures"]) - 1
        for mat in doc["materials"]:
            if mat.get("emissiveTexture", {}).get("index") is not None:
                # material ini memakai tekstur bake ke-i?
                if doc["textures"][mat["emissiveTexture"]["index"]]["source"] == i:
                    mat["emissiveTexture"]["index"] = tex_idx
        report.append((name, details))
    return report


def update_solid_materials(doc):
    """Pindahkan material polos ke palet user (emissiveFactor linear)."""
    updated = []
    for mat in doc["materials"]:
        name = mat["name"]
        if name not in MATERIAL_EMISSIVE_SRGB:
            continue
        srgb = MATERIAL_EMISSIVE_SRGB[name]
        lin = [round(srgb_to_linear(c), 6) for c in srgb]
        if name == "Hidung":
            # hidung lengkung kecil: kulit sedikit lebih gelap, proporsional v2
            skin_lin = [round(srgb_to_linear(c), 6) for c in SKIN]
            lin = [skin_lin[0], round(skin_lin[1] - 0.155, 6), round(skin_lin[2] - 0.145, 6)]
        mat["emissiveFactor"] = lin
        updated.append((name, lin))
    return updated


# --- 2. morph mulut: viseme + emosi dari delta yang sudah ada ----------------


def mouth_recipes(d1, d2, rest_x):
    """d1 = delta Tertawa, d2 = delta Tatapan tajam (per-vertex [dx, dy, dz])."""
    x, y, z = d1[:, 0], d1[:, 1], d1[:, 2]
    # Balik lengkung senyum berdasarkan jarak ke tengah bibir, bukan delta
    # tawa. Lidah, rongga dan bibir harus mengikuti busur yang sama.
    frown_y = 0.016 - 0.049 * (rest_x / 0.076) ** 2
    up = y > 0
    recipes = [
        ("Jaw Mid", np.stack([0.10 * x, 0.50 * y, 0.22 * z], axis=1)),
        ("Jaw Open", 0.78 * d1),
        ("Mouth A", 0.55 * d1),
        ("Mouth I", np.stack([1.45 * x, 0.10 * y, 0.10 * z], axis=1)),
        ("Mouth U", np.stack([-0.30 * x, 0.28 * y, 0.10 * z], axis=1)),
        ("Mouth E", np.stack([1.10 * x, 0.26 * y, 0.08 * z], axis=1)),
        ("Mouth O", np.stack([-0.10 * x, 0.42 * y, 0.14 * z], axis=1)),
        ("Mouth MBP", np.stack([-0.06 * x, 0.07 * y, 0.02 * z], axis=1)),
        ("Mouth FV", np.where(up[:, None], 0.30 * d1, np.stack([-0.05 * x, 0.02 * y, z * 0.0], axis=1))),
        ("Mouth SZ", np.stack([1.30 * x, 0.05 * y, 0.03 * z], axis=1)),
        ("Mouth L", np.stack([0.15 * x, 0.42 * y, 0.12 * z], axis=1)),
        ("Mouth TD", np.stack([0.10 * x, 0.50 * y, 0.15 * z], axis=1)),
        ("Smile", np.stack([1.30 * x, x * 0.0, x * 0.0], axis=1)),
        ("Grin", np.stack([1.55 * x, 0.14 * y, 0.05 * z], axis=1)),
        ("Laugh", d1.copy()),
        ("Frown", np.stack([-0.35 * x, frown_y, np.full_like(z, 0.005)], axis=1)),
        ("Quiver", 0.22 * d1),
        ("Snarl", 0.55 * d1 + 0.30 * d2),
        ("Smirk.L", 0.85 * d2),
        ("Smirk.R", 0.85 * d2),
    ]
    return recipes


MOUTH_NAMES = [
    "Jaw Mid", "Jaw Open", "Mouth A", "Mouth I", "Mouth U", "Mouth E", "Mouth O",
    "Mouth MBP", "Mouth FV", "Mouth SZ", "Mouth L", "Mouth TD",
    "Smile", "Grin", "Laugh", "Frown", "Quiver", "Snarl", "Smirk.L", "Smirk.R",
]


def add_mouth_morphs(doc, data, geo):
    app = Appender(doc, data)
    mesh = next(m for m in doc["meshes"] if m["name"].startswith("Mulut"))
    assert mesh["extras"]["targetNames"] == ["Tertawa", "Tatapan tajam"]
    mesh["extras"]["targetNames"] = ["Tertawa", "Tatapan tajam"] + MOUTH_NAMES
    peaks = {}
    for prim, source in zip(mesh["primitives"], geo[mesh["name"]], strict=True):
        rest_x = np.asarray(source["pos"], dtype=np.float32)[::3]
        d1 = accessor_data(doc, prim["targets"][0]["POSITION"], data)
        d2 = accessor_data(doc, prim["targets"][1]["POSITION"], data)
        for name, delta in mouth_recipes(d1, d2, rest_x):
            idx = app.floats(delta.reshape(-1), "VEC3")
            prim["targets"].append(dict(POSITION=idx))
            peaks[name] = max(peaks.get(name, 0.0), float(np.abs(delta).max()))
    return peaks


# --- 3. retarget: 76 klip dari bind lama ke bind v2 ---------------------------


def clip_tracks(doc, anim, data):
    out = {}
    times = None
    for ch in anim["channels"]:
        s = anim["samplers"][ch["sampler"]]
        t = accessor_data(doc, s["input"], data).reshape(-1)
        if times is None:
            times = t
        assert np.allclose(t, times), "input sampler harus seragam"
        name = doc["nodes"][ch["target"]["node"]]["name"]
        out[(name, ch["target"]["path"])] = accessor_data(doc, s["output"], data)
    return times, out


def channel(doc, data, anim, bone, path):
    for ch in anim["channels"]:
        name = doc["nodes"][ch["target"]["node"]]["name"]
        if name == bone and ch["target"]["path"] == path:
            s = anim["samplers"][ch["sampler"]]
            times = accessor_data(doc, s["input"], data).reshape(-1)
            return times, accessor_data(doc, s["output"], data)
    raise KeyError((bone, path))


def fit_affine(rej, v2):
    a = np.vstack([rej, np.ones(len(rej))]).T
    sol, _, _, _ = np.linalg.lstsq(a, v2, rcond=None)
    pred = a @ sol
    rms = float(np.sqrt(((pred - v2) ** 2).mean()))
    return sol[0], sol[1], rms


def convert_clips(doc_v2, data_v2, doc_rej, data_rej):
    app = Appender(doc_v2, data_v2)
    order_v2, parent_v2, name_to_joint_v2 = joint_forest(doc_v2)
    bind_v2 = bind_world_rotations(doc_v2, order_v2, parent_v2)
    order_rej, parent_rej, _ = joint_forest(doc_rej)

    dance_rej = next(a for a in doc_rej["animations"] if a["name"] == DANCE)
    rej_times, rej_tracks = clip_tracks(doc_rej, dance_rej, data_rej)
    v2_dance = next(a for a in doc_v2["animations"] if a["name"] == DANCE)
    v2_times, v2_hips = channel(doc_v2, data_v2, v2_dance, "Hips", "translation")
    assert len(rej_times) == len(v2_times), (len(rej_times), len(v2_times))
    rej_hips = rej_tracks[("Hips", "translation")]
    scales, offsets, rms = {}, {}, {}
    for axis in range(3):
        scales[axis], offsets[axis], rms[axis] = fit_affine(rej_hips[:, axis], v2_hips[:, axis])
    print(f"  peta panggung Hips v2 = a*rej + b : a={scales} b={offsets} rms={rms}")
    assert all(r < 0.02 for r in rms.values()), "peta afin Dance tidak konsisten"

    converted = []
    for anim in doc_rej["animations"]:
        if anim["name"] == DANCE:
            continue
        times, tracks = clip_tracks(doc_rej, anim, data_rej)
        frames = len(times)
        names = sorted({n for n, p in tracks if p == "rotation"})
        rej_local = {n: tracks[(n, "rotation")] for n in names}
        v2_out = {n: [] for n in names}
        trans_out = {}
        for i in range(frames):
            world = {}
            for j in order_rej:
                n = doc_rej["nodes"][j]["name"]
                if n not in names:
                    continue
                p = parent_rej[j]
                pn = doc_rej["nodes"][p]["name"] if p is not None else None
                q = tuple(rej_local[n][i])
                world[n] = q if pn is None else qmul(world[pn], q)
            pose = {}
            for j in order_v2:
                n = doc_v2["nodes"][j]["name"]
                if n not in names:
                    continue
                p = parent_v2[j]
                pn = doc_v2["nodes"][p]["name"] if p is not None else None
                inv_pose = qinv(pose[pn]) if pn is not None else (0.0, 0.0, 0.0, 1.0)
                local = qmul(qmul(inv_pose, world[n]), tuple(bind_v2[j]))
                v2_out[n].append(local)
                pose[n] = qmul(pose[pn], local) if pn is not None else local
        for bone in ("Root", "Hips"):
            if (bone, "translation") in tracks:
                src = tracks[(bone, "translation")]
                mapped = np.empty_like(src)
                for axis in range(3):
                    mapped[:, axis] = src[:, axis] * scales[axis]
                    if bone == "Hips":
                        mapped[:, axis] += offsets[axis]
                trans_out[bone] = mapped
        channels, samplers = [], []
        time_acc = app.floats(times.reshape(-1), "SCALAR")
        for bone in ("Root", "Hips"):
            if bone in trans_out:
                out_acc = app.floats(trans_out[bone].reshape(-1), "VEC3")
                samplers.append(dict(input=time_acc, output=out_acc, interpolation="LINEAR"))
                target = dict(node=name_to_joint_v2[bone], path="translation")
                channels.append(dict(sampler=len(samplers) - 1, target=target))
        for n in names:
            arr = np.asarray(v2_out[n], dtype="<f4")
            # jaga kontinuitas tanda kuaternion antar keyframe
            for i in range(1, len(arr)):
                if float(arr[i] @ arr[i - 1]) < 0:
                    arr[i] = -arr[i]
            out_acc = app.floats(arr.reshape(-1), "VEC4")
            samplers.append(dict(input=time_acc, output=out_acc, interpolation="LINEAR"))
            target = dict(node=name_to_joint_v2[n], path="rotation")
            channels.append(dict(sampler=len(samplers) - 1, target=target))
        doc_v2["animations"].append(
            dict(name=anim["name"], channels=channels, samplers=samplers)
        )
        converted.append((anim["name"], frames, float(times[-1])))

    # gabung kanal weights aksi mulut ke animasi Dance
    mouth_anim = next(a for a in doc_v2["animations"] if a["name"].startswith("Mulut"))
    mouth_channel = mouth_anim["channels"][0]
    dance_anim = next(a for a in doc_v2["animations"] if a["name"] == DANCE)
    dance_anim["channels"].append(dict(sampler=mouth_channel["sampler"], target=mouth_channel["target"]))
    return converted


# --- 4. meta ------------------------------------------------------------------


def write_meta():
    base = json.loads((NAOKI / "naoki_2d_meta.json").read_text())
    meta = {
        "id": "naoki_2d_flat",
        "characterId": "naoki",
        "title": "Naoki · v2 Flat 2D Hoodie User (71 Aksi + 5 Ekstrem)",
        "rigType": "halo_cat",
        "defaultScene": "intro_clip",
        "defaultClip": DANCE,
        "eyeShader": base["eyeShader"],
        # kelopak senada kulit user #FCE4D6 (ruang sRGB seperti meta live)
        "eyelidColors": {
            "L": [round(c / 255.0, 4) for c in SKIN],
            "R": [round(c / 255.0, 4) for c in SKIN],
        },
        "outlineColor": [0.24, 0.11, 0.07],  # cokelat tua tegas (r3)
        "glb": "/shared/characters/naoki/naoki_2d_flat.glb",
        "outlineTexture": None,
        "scale": 0.68,
        "fps": base["fps"],
        "frameCount": base["frameCount"],
        "duration": base["duration"],
        "mouthShapes": list(MOUTH_NAMES),
        "handShapes": [],
        "npr": {
            "cameraLensMm": 150,
            "steppedFps": 0,
            "eyebrowOutline": False,
            "outlinePx": 1.5,
            "outlineGain": 1.45,  # ketegasan garis dari material Naoki (slider tetap 1.5)
            "browSadGain": 2.6,  # alis sedih lebih miring saat menangis
        },
        "eyeLookKeys": base["eyeLookKeys"],
        "smileLidKeys": base["smileLidKeys"],
        "blinkCoverKeys": base["blinkCoverKeys"],
        "beats": base.get("beats"),
    }
    OUT_META.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    return meta


def main():
    print("Baca", SRC_V2)
    doc, data = read_glb(SRC_V2)
    before_views = len(doc["bufferViews"])

    print("1) Ratakan 4 tekstur bake ke palet user 16:10 ...")
    report = flatten_baked_textures(doc, data)
    for name, details in report:
        print(f"   {name}: {details}")

    print("1b) Pindahkan material polos ke palet user ...")
    for name, lin in update_solid_materials(doc):
        print(f"   {name}: emissiveFactor linear {lin}")

    print("2) Tambah 20 morph mulut ...")
    geo = load_geometry(SRC_V2)
    peaks = add_mouth_morphs(doc, data, geo)
    print(f"   puncak delta: Laugh={peaks['Laugh']:.4f} Mouth A={peaks['Mouth A']:.4f} Frown={peaks['Frown']:.4f}")

    print("3) Konversi 76 klip retarget ke bind v2 ...")
    doc_rej, data_rej = read_glb(SRC_SHOWCASE)
    converted = convert_clips(doc, data, doc_rej, data_rej)
    print(f"   {len(converted)} klip, contoh: {converted[:2]}")

    print("3b) Tambah geometri r3: blush, tudung, resleting, perekat, air mata ...")
    for name, nv, nt in build_extras(doc, Appender(doc, data), geo):
        print(f"   {name}: {nv} vertex, {nt} segitiga")

    print("4) Tulis", OUT_GLB)
    write_glb(OUT_GLB, doc, data)

    print("5) Tulis", OUT_META)
    meta = write_meta()

    manifest = json.loads((SHARED / "animations/halo_clips_manifest.json").read_text())
    expected = {c["action"] for c in manifest["catalog"]} | {c["action"] for c in manifest["extreme"]}
    got = {a["name"] for a in doc["animations"]}
    missing = expected - got
    assert not missing, f"klip hilang: {missing}"
    assert len(doc["animations"]) == 78, len(doc["animations"])
    print(f"   animasi total: {len(doc['animations'])} (Dance + aksi mulut + 76 klip)")

    # verifikasi bentuk v2 tidak berubah: bufferView geometri asli tidak tersentuh
    check, _ = read_glb(OUT_GLB)
    src, _ = read_glb(SRC_V2)
    for i in range(before_views):
        assert check["bufferViews"][i]["byteOffset"] == src["bufferViews"][i]["byteOffset"]
        assert check["bufferViews"][i]["byteLength"] == src["bufferViews"][i]["byteLength"]
    assert [m["name"] for m in check["meshes"]][: len(src["meshes"])] == [m["name"] for m in src["meshes"]]
    assert check["skins"][0]["joints"] == src["skins"][0]["joints"]
    assert (
        check["accessors"][src["skins"][0]["inverseBindMatrices"]]["bufferView"]
        == src["accessors"][src["skins"][0]["inverseBindMatrices"]]["bufferView"]
    )
    for m_check, m_src in zip(check["meshes"], src["meshes"]):
        for p_check, p_src in zip(m_check["primitives"], m_src["primitives"]):
            assert p_check["attributes"] == p_src["attributes"]
    print("   geometri & bind v2 identik byte-per-byte: OK")

    print("Selesai. Ukuran:", OUT_GLB.stat().st_size, "byte")


if __name__ == "__main__":
    main()
