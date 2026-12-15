import bpy
import sys
from pathlib import Path
from mathutils.bvhtree import BVHTree

out = Path(sys.argv[-1]).resolve()
out.mkdir(parents=True, exist_ok=True)
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from render import setup
from popo_paws import POSES

scene = setup("popo", path=Path(bpy.data.filepath))
rig = bpy.data.objects["ARM_Popo"]
bones = rig.pose.bones
head = bones["Head"]
assert rig.animation_data.nla_tracks[0].strips[0].action.name == "AN_Popo_Bluey_Expressive"
qa = (1, 6, 11, 15, 22, 27, 32, 42, 52, 62, 68, 72, 78, 87, 92, 95, 96, 101, 104, 108,
      117, 120, 123, 127, 131, 137, 144, 151, 158, 161, 166, 174, 177, 180, 184, 192)


def check_paws(frame):
    palms = []
    for side in (".L", ".R"):
        arm = bpy.data.objects["SM_Lengan" + side]
        hand = bones["Hand" + side]
        keys = arm.data.shape_keys.key_blocks
        assert list(keys.keys()) == list(POSES)
        total = sum(hand[name] for name in list(POSES)[1:])
        for name in list(POSES)[1:]:
            assert abs(keys[name].value - hand[name] / max(1, total)) < .0001
        if frame in (1, 193):
            assert total < .0001
        if frame == 68 and side == ".L":
            assert keys["Tunjuk"].value > .99
        if frame == 151 or (frame == 177 and side == ".R"):
            assert keys["Buka"].value > .99
        if 95 <= frame <= 102:
            assert keys["Kepal"].value > .99
            wrist = bones["IK_Hand" + side]
            assert wrist["IK"] > .999 and (wrist.head - hand.head).length < .0002
        if frame not in qa and not 93 <= frame <= 104:
            continue
        # Ignore the expanded outline shell when testing physical contact.
        obj = arm.evaluated_get(bpy.context.evaluated_depsgraph_get())
        points = [obj.matrix_world @ v.co for v in obj.data.vertices]
        faces = [p.vertices[:] for p in obj.data.polygons if p.material_index == 0]
        tree = BVHTree.FromPolygons(points, faces)
        assert all(set(faces[a]).intersection(faces[b]) for a, b in tree.overlap(tree)), (frame, side)
        palms.append((tree, points, faces))
    if palms:
        (left, points, faces), (right, _, _) = palms
        assert not left.overlap(right), frame
        if 95 <= frame <= 102:
            gap = min(right.find_nearest(points[i])[3] for i in {v for face in faces for v in face})
            assert gap < .003, (frame, gap)


pose = {}
max_error = 0
for frame in range(1, 194):
    scene.frame_set(frame)
    check_paws(frame)
    if frame == 1:
        pose = {b.name: b.matrix.copy() for b in bones}
    if frame == 193:
        for b in bones:
            delta = b.matrix - pose[b.name]
            assert max(abs(v) for row in delta for v in row) < .0001, b.name
    if frame in (6, 72):
        assert bones["Gaze"].location.x * (1 if frame == 6 else -1) > .095
    if frame == 127:
        assert abs(bones["Root"].rotation_euler.y - 3.141593) < .0001
    expected = {1:0, 15:1, 32:1, 62:0, 78:1, 96:.5, 101:1, 127:1,
                151:0, 161:1, 172:.5, 177:1, 193:0}.get(frame)
    smile = head["Kelopak Senyum"]
    if expected is not None:
        assert abs(smile - expected) < 1e-5, (frame, smile)
    contacts = 0
    for side in (".L", ".R"):
        mesh = bpy.data.objects["SM_Mata" + side].data
        edge = next(n for n in mesh.materials[0].node_tree.nodes if n.label == "Bukaan mata")
        assert abs(edge.inputs[1].default_value - .31 * (1 - smile)) < 1e-5
        target = bones["IK_Foot" + side]
        foot = bones["Foot" + side]
        error = (foot.head - target.head).length
        max_error = max(max_error, error)
        assert error < .0002, (frame, side, error)
        if abs(target.head.z - .21) < .0001:
            contacts += 1
            assert (foot.head - foot.bone.head_local).length < .0002, (side, frame)
    air = 120 < frame < 134 or 144 < frame < 158
    assert (contacts == 0) == air, (frame, contacts)
    if frame in (22, 32, 42, 52, 62, 72):
        assert contacts == 1
print("Poses, hands, support feet, eyes and loop OK. Max foot IK error", max_error, flush=True)
if "--check" in sys.argv:
    frames = ()
elif "--movie" in sys.argv:
    frames = range(1, 193)
else:
    frames = qa
scene.render.resolution_x = scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.compression = 15
scene.cycles.samples = 10
for frame in frames:
    scene.frame_set(frame)
    scene.render.filepath = str(out / f'popo_{frame:03d}.png')
    bpy.ops.render.render(write_still=True)
print(f'OK {out}')
