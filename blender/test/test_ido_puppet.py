"""Check the shipped proof without requiring Blender or the private upload."""
import json
from pathlib import Path
import struct
import unittest

SHARED = Path(__file__).resolve().parents[2] / "shared"


def read_glb(path):
    raw = path.read_bytes()
    size = struct.unpack_from("<I", raw, 12)[0]
    return json.loads(raw[20:20 + size]), raw[28 + size:]


class IdoPuppetTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.doc, cls.data = read_glb(SHARED / "characters/ido/ido_puppet_showcase.glb")

    def test_rebuild_with_original_upload(self):
        source = SHARED.parent / ".agent-handoff/incoming-ido/ido.glb"
        if not source.exists():
            self.skipTest("Original Calico upload is local only")
        from tools.halo_cats import ido_puppet
        raw = source.read_bytes()
        with self.assertRaises(ValueError):
            ido_puppet.shell(raw[:100])
        rebuilt, data = ido_puppet.unpack(ido_puppet.build(raw))
        # PNG compression may differ across Pillow releases.
        for doc, binary in [(rebuilt, data), (self.doc, self.data)]:
            image = doc["images"][-1]
            view = doc["bufferViews"][image["bufferView"]]
            self.assertEqual(binary[view["byteOffset"]:][:4], b"\x89PNG")
        self.assertEqual(rebuilt["nodes"], self.doc["nodes"])
        self.assertEqual(rebuilt["meshes"], self.doc["meshes"])
        self.assertEqual(rebuilt["accessors"], self.doc["accessors"])

    def test_library_targets(self):
        library, _ = read_glb(SHARED / "animations/halo_clips_all.glb")
        self.assertEqual(len(library["animations"]), 76)
        self.assertFalse(self.doc.get("animations"))
        names = {node["name"] for node in self.doc["nodes"]}
        for clip in library["animations"]:
            for channel in clip["channels"]:
                target = library["nodes"][channel["target"]["node"]]
                self.assertIn(target["name"], names, clip["name"])

    def test_calico_skin(self):
        torso = next(n for n in self.doc["nodes"] if n["name"] == "SM_Torso")
        bones = self.doc["skins"][torso["skin"]]["joints"]
        self.assertEqual(len(bones), 54)
        mesh = self.doc["meshes"][torso["mesh"]]
        self.assertEqual(mesh["name"], "Ido Calico")
        attrs = mesh["primitives"][0]["attributes"]

        def values(key, fmt):
            accessor = self.doc["accessors"][attrs[key]]
            view = self.doc["bufferViews"][accessor["bufferView"]]
            start = view["byteOffset"]
            return list(struct.iter_unpack(fmt, self.data[start:start + view["byteLength"]]))

        weights = values("WEIGHTS_0", "<4f")
        joints = values("JOINTS_0", "<4H")
        self.assertEqual(len(weights), self.doc["accessors"][attrs["POSITION"]]["count"])
        self.assertEqual(len(weights), len(joints))
        used = set()
        for indices, blend in zip(joints, weights):
            self.assertAlmostEqual(sum(blend), 1.0, places=6)
            self.assertGreaterEqual(min(blend), 0)
            for joint, weight in zip(indices, blend):
                if weight:
                    used.add(self.doc["nodes"][bones[joint]]["name"])
        self.assertEqual(used, {"Hips", "Spine", "Chest", "Head", "Ear.L", "Ear.R", "EarTip.L", "EarTip.R"})
