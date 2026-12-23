"""Check a pilot source and its export in independent Blender scenes, without saving either."""
import hashlib
import json
from pathlib import Path
import struct
import sys

import bpy

ROOT = Path(__file__).resolve().parents[3]


def verified(path, digest):
    file = (ROOT / path).resolve()
    if not file.is_relative_to(ROOT) or hashlib.sha256(file.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Invalid asset {path}")
    return file


def inspect_scene():
    objects = bpy.context.scene.objects
    meshes = [o for o in objects if o.type == 'MESH']
    keys = {k.name for o in meshes if o.data.shape_keys for k in list(o.data.shape_keys.key_blocks)[1:]}
    return {
        "bones": sorted(len(o.data.bones) for o in objects if o.type == 'ARMATURE'),
        "meshes": len(meshes),
        "morphs": sorted(keys),
        "actions": sorted(a.name for a in bpy.data.actions),
        "externalImages": sorted(im.name for im in bpy.data.images
                                 if im.source == 'FILE' and im.users and not im.packed_file),
    }


def verify(profile):
    src, asset = profile["source"], profile["asset"]
    blend = verified(src["blend"], src["sha256"])
    glb = verified(asset["glb"], asset["sha256"])
    with glb.open("rb") as stream:
        stream.seek(12)
        length, kind = struct.unpack("<I4s", stream.read(8))
        if kind != b"JSON":
            raise ValueError("Missing glTF JSON")
        doc = json.loads(stream.read(length))
    bpy.ops.wm.open_mainfile(filepath=str(blend), load_ui=False, use_scripts=False)
    original = inspect_scene()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    imported = inspect_scene()
    clips = sorted(c["name"] for c in doc.get("animations", []))
    checks = {
        "bones": original["bones"] == imported["bones"] == sorted(s["jointCount"] for s in profile["skins"]),
        "morphs": original["morphs"] == imported["morphs"],
        "images": not original["externalImages"] and not imported["externalImages"],
        "clips": all(any(a.startswith(name) for a in imported["actions"]) for name in clips),
    }
    if profile["characterId"] == "naoki":
        checks["jahil"] = len(set(clips)) == 14 and len(imported["morphs"]) >= 43
    return {"sourceSha256": src["sha256"], "assetSha256": asset["sha256"],
            "blender": bpy.app.version_string, "source": original, "import": imported,
            "clips": clips, "checks": checks}


if __name__ == "__main__":
    path = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    root = ROOT / "production"
    rel = path.relative_to(root / "candidates")
    if len(rel.parts) != 3 or rel.name != "profile.json":
        raise ValueError("Expected production/candidates/<id>/<revision>/profile.json")
    result = verify(json.loads(path.read_text(encoding="utf8")))
    out = root / "reviews" / rel.parent / "roundtrip.json"
    out.parent.mkdir(exist_ok=True, parents=True)
    out.write_text(json.dumps(result, indent=2) + "\n", encoding="utf8")
    print(result["checks"])
    if not all(result["checks"].values()):
        raise ValueError(f"Review {out}")
