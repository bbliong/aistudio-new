"""Retarget CC0 quadruped cat clips onto Popo (ARM_Popo).

Source: Vuena "free-low-poly-animals-cc0" (CC0 1.0, 19-bone toy cat, 12 clips).
Repository copy lives at blender/library/motion-library/animals_cc0/GLB/animal_cat.glb.

The four natural-cat Actions (AN_Popo_wake, AN_Popo_stretch, AN_Popo_wash,
AN_Popo_pounce) stand on all four paws, so the retargeted clips use the same
reference: the end of AN_Popo_stretch (upright four-foot stance). Body motion
is transferred as world-space deltas from each clip's first frame onto the
reference stance; paws are placed through the rig's own IK controllers
(IK_Hand for forepaws, IK_Foot for hind paws), exactly like cat_actions.py.

Usage (from the repository root):
  blender -b blender/packs/gerak-kucing/Popo_Kucing.blend \
      -P blender/characters/popo/hewan-cc0/retarget_animal_cc0.py -- [clip ...]

Writes Popo_Hewan_CC0.blend and a manifest json beside this script.
The input .blend is never modified.
"""
import bpy, os, sys, json, math, time
from mathutils import Vector, Matrix, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT_BLEND = os.path.join(HERE, 'Popo_Hewan_CC0.blend')
SRC_GLB = os.path.join(ROOT, 'library/motion-library/animals_cc0/GLB/animal_cat.glb')

# (source clip name, output action name)
CLIP_PLAN = [
    ('walk', 'AN_Popo_walk'),
    ('run', 'AN_Popo_run'),
    ('idle', 'AN_Popo_idle'),
    ('idle_alt', 'AN_Popo_idle_alt'),
    ('sit', 'AN_Popo_sit'),
    ('eat', 'AN_Popo_eat'),
    ('sleep', 'AN_Popo_sleep'),
    ('jump', 'AN_Popo_jump'),
    ('attack', 'AN_Popo_attack'),
    ('call', 'AN_Popo_call'),
]
if argv and not argv[0].startswith('-'):
    wanted = set(argv)
    CLIP_PLAN = [c for c in CLIP_PLAN if c[0] in wanted]

FPS = 24
JAW_GAIN = 32.0          # source jaw degrees that read as fully open
NOSE_MIN = 0.20          # armature-space floor guard for the muzzle
HIPS_DROP_GAIN = 1.5     # deepen hips drops (sitting / lying reads better)
# Measured leg-length ratios (source chain vs Popo chain, armature units):
K_HIND = 3.62
K_FRONT = 4.03
HIPS_MAX_STEP = 0.75     # safety clamp on hips translation per clip (armature units)

FACE_NEUTRAL = {
    'Kelopak Senyum': 0.0, 'Blink.L': 0.0, 'Blink.R': 0.0,
    'Kelopak Atas.L': 0.0, 'Kelopak Atas.R': 0.0,
    'Kelopak Bawah.L': 0.0, 'Kelopak Bawah.R': 0.0,
    'Squint Bawah.L': 0.0, 'Squint Bawah.R': 0.0,
}

RIG_NAME = 'ARM_Popo'
FK_ORDER = ['Hips', 'Spine', 'Chest', 'Head', 'Ear.L', 'Ear.R',
            'Tail.01', 'Tail.02', 'Tail.03', 'Tail.04']
# Source delta weights per target bone: [(src bone, weight), ...]
SRC_WEIGHTS = {
    'Hips':    [('Hips', 1.0)],
    'Spine':   [('Spine', 1.0), ('Neck', 0.30)],
    'Chest':   [('Neck', 0.45)],
    'Head':    [('Head', 1.0), ('Neck', 0.55)],
    'Ear.L':   [('Ear_L', 0.75)],
    'Ear.R':   [('Ear_R', 0.75)],
    'Tail.01': [('Tail_1', 0.60), ('Tail_2', 0.25)],
    'Tail.02': [('Tail_1', 0.30), ('Tail_2', 0.35)],
    'Tail.03': [('Tail_2', 0.30)],
    'Tail.04': [('Tail_2', 0.25)],
}

SRC_PAWS = {  # target IK -> (source tip bone, kind)
    'IK_Hand.L': ('FrontLowerLeg_L', 'front'),
    'IK_Hand.R': ('FrontLowerLeg_R', 'front'),
    'IK_Foot.L': ('BackLowerLeg_L', 'hind'),
    'IK_Foot.R': ('BackLowerLeg_R', 'hind'),
}

# Per-clip overrides: weight multipliers per target bone and a muzzle floor.
# The source sleep pose tucks the head deep under the body — too far for
# Popo's chunky head, so the curl is damped into a head-up loaf.
CLIP_TUNING = {
    'sleep': {'weights': {'Spine': 0.55, 'Chest': 0.5, 'Head': 0.65}, 'nose_min': 0.30,
              'face': {'Blink.L': 1.0, 'Blink.R': 1.0}},
}

scene = bpy.context.scene
assert abs(scene.render.fps / scene.render.fps_base - FPS) < 0.01, 'source .blend must run at 24 fps'
rig = bpy.data.objects[RIG_NAME]
arm = rig.data
B_rest = {b.name: b.matrix_local.copy() for b in arm.bones}
B_parent = {b.name: (b.parent.name if b.parent else None) for b in arm.bones}


PROP_SNAPSHOT = {}


def clear_pose():
    for pb in rig.pose.bones:
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)
        pb.scale = (1, 1, 1)
        for key in list(pb.keys()):
            if isinstance(pb[key], float):
                if key not in PROP_SNAPSHOT.get(pb.name, {}):
                    PROP_SNAPSHOT.setdefault(pb.name, {})[key] = pb[key]
                pb[key] = PROP_SNAPSHOT[pb.name][key]


def ensure_action(act):
    ad = rig.animation_data
    ad.action = act
    if ad.action_slot is None:
        ad.action_slot = act.slots.new(id_type='OBJECT', name=rig.name)


def polish(act):
    for curve in act.layers[0].strips[0].channelbags[0].fcurves:
        for key in curve.keyframe_points:
            key.interpolation = 'BEZIER'
            key.handle_left_type = key.handle_right_type = 'AUTO_CLAMPED'
        curve.update()


def q_weighted(delta_m, w):
    """Partial application of a world-space rotation delta."""
    q = Quaternion((1.0, 0.0, 0.0, 0.0)).slerp(delta_m.to_quaternion(), w)
    return q.to_matrix()


# ---------------------------------------------------------------------------
# Reference four-foot stance (end of AN_Popo_stretch), rebuilt deterministically
# from the choreography values in cat_actions.py stretch(t=68).
# ---------------------------------------------------------------------------
was_nla = rig.animation_data.use_nla if rig.animation_data else False
clear_pose()
H = rig.pose.bones
H['Hips'].location = (0, 0.643 - 0.745, 0.06)
H['Hips'].rotation_euler = (math.radians(81), 0, 0)
H['Head'].rotation_euler = (math.radians(2 - 81), math.radians(-23), 0)
W_REF_ROT = {}
for side, sign in (('.L', 1), ('.R', -1)):
    ik = H['IK_Hand' + side]
    # wrist in armature coordinates, aim (-sign*.08, -.86, -.54): cat_actions paws(t=68)
    wrist = Vector((sign * 0.361, -0.869, 0.213))
    rest = B_rest['IK_Hand' + side]
    aim = Vector((-sign * 0.08, -0.86, -0.54)).normalized()
    delta = rest.to_3x3().col[1].rotation_difference(aim)
    ori = rest.to_3x3()
    rot = ori.transposed() @ delta.to_matrix() @ ori
    ik.rotation_euler = rot.to_euler('XYZ')
    ik.location = rest.inverted() @ wrist
    H['IK_Foot' + side].location = (0, 0.06, 0)
    H['Pole_Knee' + side].location = (0.04 * sign, 0, 0)
bpy.context.view_layer.update()

REF = {}
REF['hips_head'] = H['Hips'].head.copy()
for tgt in FK_ORDER:
    W_REF_ROT[tgt] = H[tgt].matrix.to_3x3().copy()
REF['paw'] = {}
for ik_name, (src_tip, kind) in SRC_PAWS.items():
    side = ik_name[-2:]
    pb = H[ik_name]
    limb = ('Hand' if kind == 'front' else 'Foot') + side
    REF['paw'][ik_name] = dict(
        ik_head=pb.head.copy(),
        tip=H[limb].tail.copy(),
    )
REF['pole'] = {
    'Pole_Knee.L': H['Pole_Knee.L'].head.copy(),
    'Pole_Elbow.L': H['Pole_Elbow.L'].head.copy(),
}
REF['anchor'] = {
    'Thigh.L': H['Thigh.L'].head.copy(),
    'Shoulder.L': H['Shoulder.L'].head.copy(),
}
REF['hand_basis'] = {s: H['IK_Hand' + s].location.copy() for s in ('.L', '.R')}
REF['hand_rot_basis'] = {s: H['IK_Hand' + s].rotation_euler.copy() for s in ('.L', '.R')}
REF['nose_local'] = B_rest['Head'].inverted() @ H['Head'].tail.copy()
clear_pose()

# Reference pole midpoints (same formula the retarget uses per frame).
def pole_ref_mid(kind):
    anchor = REF['anchor']['Thigh.L'] if kind == 'hind' else REF['anchor']['Shoulder.L']
    ik = REF['paw']['IK_Foot.L' if kind == 'hind' else 'IK_Hand.L']['ik_head']
    return (anchor + ik) * 0.5

REF['pole_mid'] = {
    'hind': pole_ref_mid('hind'),
    'front': pole_ref_mid('front'),
}
REF['pole_offset'] = {
    'hind': REF['pole']['Pole_Knee.L'] - REF['pole_mid']['hind'],
    'front': REF['pole']['Pole_Elbow.L'] - REF['pole_mid']['front'],
}

# ---------------------------------------------------------------------------
# Source import
# ---------------------------------------------------------------------------
src_scene = bpy.data.scenes.new('_AnimalCC0')
src_scene.render.fps = FPS
src_scene.render.fps_base = 1.0

before_objs = set(bpy.data.objects)
before_acts = set(bpy.data.actions)
before_imgs = set(bpy.data.images)
before_mats = set(bpy.data.materials)
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
new_objs = [o for o in bpy.data.objects if o not in before_objs]
src_arm = next(o for o in new_objs if o.type == 'ARMATURE')
for o in new_objs:
    for c in list(o.users_collection):
        c.objects.unlink(o)
    try:
        src_scene.collection.objects.link(o)
    except Exception:
        pass
scene.render.fps = FPS
scene.render.fps_base = 1.0
vl = src_scene.view_layers[0]
src_ad = src_arm.animation_data
src_ad.use_nla = False

# ---------------------------------------------------------------------------
# Source neutral standing pose (from 'idle' frame 0): the absolute anchor every
# clip is mapped against, so postures that start already sitting/lying are
# transferred too.
# ---------------------------------------------------------------------------
SRC_REF_NAME = 'idle' if 'idle' in bpy.data.actions else CLIP_PLAN[0][0]
src_ad.action = bpy.data.actions[SRC_REF_NAME]
if src_ad.action_slot is None:
    src_ad.action_slot = bpy.data.actions[SRC_REF_NAME].slots.new(id_type='OBJECT', name=src_arm.name)
vl = src_scene.view_layers[0]
src_scene.frame_set(0)
pb_ref = src_arm.evaluated_get(vl.depsgraph).pose.bones
SRC_REF = {
    'hips_head': pb_ref['Hips'].head.copy(),
    'root_head': pb_ref['Root'].head.copy(),
    'rot': {name: pb_ref[name].matrix.to_3x3().copy()
            for name in set(sum(([a for a, _ in w] for w in SRC_WEIGHTS.values()), []))},
    'jaw': math.degrees(pb_ref['Jaw'].rotation_euler.x),
    'tips': {ik: pb_ref[tbone].tail.copy() for ik, (tbone, _) in SRC_PAWS.items()},
}
print('[cc0] standing ref hips', tuple(round(v, 3) for v in SRC_REF['hips_head']), flush=True)

manifest = []
t_all = time.time()

for src_name, out_name in CLIP_PLAN:
    t0c = time.time()
    act = bpy.data.actions.get(src_name)
    if act is None:
        print(f'[skip] missing source action {src_name}')
        continue
    src_ad.action = act
    if src_ad.action_slot is None:
        src_ad.action_slot = act.slots.new(id_type='OBJECT', name=src_arm.name)
    sf0, sf1 = act.frame_range
    fps_scene = scene.render.fps / scene.render.fps_base
    dur_sec = (sf1 - sf0) / fps_scene
    n_frames = max(2, int(round(dur_sec * FPS)) + 1)

    # ---- prepare output action ----
    clear_pose()
    out_act = bpy.data.actions.new(out_name)
    out_act.use_fake_user = True
    ensure_action(out_act)
    rig.animation_data.use_nla = False

    hips_seen = []
    reach = []

    for i in range(n_frames):
        src_f = sf0 + (i / (n_frames - 1)) * (sf1 - sf0)
        src_scene.frame_set(int(math.floor(src_f)), subframe=src_f - math.floor(src_f))
        pb = src_arm.evaluated_get(vl.depsgraph).pose.bones
        fout = i + 1

        # world deltas relative to the source standing pose
        delta = {}
        for name in SRC_REF['rot']:
            delta[name] = pb[name].matrix.to_3x3() @ SRC_REF['rot'][name].transposed()

        # linear drift removal (root travel) if any
        root_now = pb['Root'].head.copy()
        drift = (root_now - SRC_REF['root_head'])
        drift.z = 0.0

        # ---- hips: position + orientation ----
        hips_pos = pb['Hips'].head.copy() - SRC_REF['hips_head']
        hips_off = Vector((hips_pos.x * K_HIND, hips_pos.y * K_HIND, hips_pos.z * K_HIND))
        if hips_off.z < 0.0:
            hips_off.z *= HIPS_DROP_GAIN
        hips_off.x = max(-HIPS_MAX_STEP, min(HIPS_MAX_STEP, hips_off.x))
        hips_off.y = max(-HIPS_MAX_STEP, min(HIPS_MAX_STEP, hips_off.y))
        tgt_hips_head = REF['hips_head'] + hips_off - drift
        R_hips = q_weighted(delta['Hips'], 1.0)
        R_des = R_hips @ W_REF_ROT['Hips']
        Pre = B_rest['Root'].copy() @ B_rest['Root'].inverted() @ B_rest['Hips']
        P_des = Matrix.Translation(tgt_hips_head) @ R_des.to_4x4()
        basis = Pre.inverted() @ P_des
        Pt = {'Root': B_rest['Root'].copy()}
        H['Hips'].location = basis.to_translation()
        H['Hips'].rotation_euler = basis.to_3x3().to_euler('XYZ')
        H['Hips'].keyframe_insert('location', frame=fout, group='Hips')
        H['Hips'].keyframe_insert('rotation_euler', frame=fout, group='Hips')
        hips_seen.append(tuple(tgt_hips_head))
        Pt['Hips'] = P_des

        # ---- upper body + ears + tail (rotation-only FK) ----
        tune = CLIP_TUNING.get(src_name, {})
        w_mult = tune.get('weights', {})
        nose_floor = tune.get('nose_min', NOSE_MIN)
        for tgt in FK_ORDER[1:]:
            pre = Pt[B_parent[tgt]] @ B_rest[B_parent[tgt]].inverted() @ B_rest[tgt]
            R = Matrix.Identity(3)
            for src_bone, w in SRC_WEIGHTS[tgt]:
                R = q_weighted(delta[src_bone], w * w_mult.get(tgt, 1.0)) @ R
            R_des = R @ W_REF_ROT[tgt]
            if tgt == 'Head':
                # floor guard: lift the muzzle above the ground if the mapped
                # pose buries it (tucked sleeping poses)
                pred = Matrix.Translation(pre.to_translation()) @ R_des.to_4x4()
                nose = pred @ REF['nose_local']
                if nose.z < nose_floor:
                    joint = pre.to_translation()
                    v = nose - joint
                    axis = (Pt['Hips'].to_3x3() @ Vector((1.0, 0.0, 0.0))).normalized()
                    r = max(0.12, math.hypot(v.x, v.y))
                    theta = min(math.radians(70), (nose_floor - nose.z) / r)
                    best = None
                    for sgn in (1.0, -1.0):
                        cand = Matrix.Rotation(sgn * theta, 3, axis) @ R_des
                        cand_nose = (Matrix.Translation(joint) @ cand.to_4x4()) @ REF['nose_local']
                        if best is None or cand_nose.z > best[1]:
                            best = (cand, cand_nose.z)
                    R_des = best[0]
            basis_rot = pre.to_3x3().inverted() @ R_des
            H[tgt].rotation_euler = basis_rot.to_euler('XYZ')
            H[tgt].keyframe_insert('rotation_euler', frame=fout, group=tgt)
            Pt[tgt] = Matrix.Translation(pre.to_translation()) @ R_des.to_4x4()

        # ---- face ----
        if fout == 1:
            face_vals = dict(FACE_NEUTRAL)
            face_vals.update(tune.get('face', {}))
            for prop, val in face_vals.items():
                H['Head'][prop] = val
                H['Head'].keyframe_insert(f'["{prop}"]', frame=1, group='Head')
            for side in ('.L', '.R'):
                H['Brow' + side].location = (0, 0, 0)
                H['Brow' + side].rotation_euler = (0, 0, 0)
                H['Brow' + side].keyframe_insert('location', frame=1, group='Brow' + side)
                H['Brow' + side].keyframe_insert('rotation_euler', frame=1, group='Brow' + side)
        jaw_now = math.degrees(pb['Jaw'].rotation_euler.x)
        jaw_open = max(0.0, min(1.0, (jaw_now - SRC_REF['jaw']) / JAW_GAIN))
        H['Head']['Jaw Open'] = jaw_open
        H['Head'].keyframe_insert('["Jaw Open"]', frame=fout, group='Head')

        # ---- paws (IK targets) + poles ----
        for ik_name, (tbone, kind) in SRC_PAWS.items():
            K = K_HIND if kind == 'hind' else K_FRONT
            ref = REF['paw'][ik_name]
            tip_now = pb[tbone].tail.copy()
            off = tip_now - SRC_REF['tips'][ik_name]
            tgt_tip = ref['tip'] + Vector((off.x * K, off.y * K, off.z * K))
            if tgt_tip.z < ref['tip'].z:
                tgt_tip.z = ref['tip'].z
            tgt_ik = tgt_tip - (ref['tip'] - ref['ik_head'])
            if kind == 'front':
                side = ik_name[-2:]
                rest = B_rest[ik_name]
                # placement through the rig's own IK controller; palm keeps the
                # reference rotation so the paw stays flat on the floor
                H[ik_name].location = rest.inverted() @ tgt_ik
                H[ik_name].rotation_euler = REF['hand_rot_basis'][side]
                H[ik_name].keyframe_insert('rotation_euler', frame=fout, group=ik_name)
                H[ik_name]['IK'] = 1.0
                H[ik_name].keyframe_insert('["IK"]', frame=fout, group=ik_name)
                H['Hand' + side]['Genggam'] = 0.49
                H['Hand' + side]['Buka'] = 0.16
                H['Hand' + side].keyframe_insert('["Genggam"]', frame=fout, group='Hand' + side)
                H['Hand' + side].keyframe_insert('["Buka"]', frame=fout, group='Hand' + side)
                anchor_name, anchor_parent = 'Shoulder' + side, 'Chest'
            else:
                rest = B_rest[ik_name]
                H[ik_name].location = rest.inverted() @ tgt_ik
                anchor_name, anchor_parent = 'Thigh' + ik_name[-2:], 'Hips'
            H[ik_name].keyframe_insert('location', frame=fout, group=ik_name)
            anchor = Pt[anchor_parent] @ B_rest[anchor_parent].inverted() @ B_rest[anchor_name]
            anchor = anchor.to_translation()
            mid = (anchor + tgt_ik) * 0.5
            pole_name = ('Pole_Knee' if kind == 'hind' else 'Pole_Elbow') + ik_name[-2:]
            pole_des = mid + REF['pole_offset'][kind]
            pre_p = B_rest['Root'] @ B_rest['Root'].inverted() @ B_rest[pole_name]
            basis_p = pre_p.inverted() @ Matrix.Translation(pole_des) @ pre_p.to_3x3().to_4x4()
            H[pole_name].location = basis_p.to_translation()
            H[pole_name].keyframe_insert('location', frame=fout, group=pole_name)
            reach.append((tgt_ik - anchor).length /
                         (0.531 if kind == 'hind' else 0.589))

    # constant forepaw rotation basis is keyed every frame from REF
    polish(out_act)

    clear_pose()
    info = dict(
        source=src_name, action=out_name,
        frames=n_frames, fps=FPS, duration=round((n_frames - 1) / FPS, 3),
        src_frames=(float(sf0), float(sf1)),
        hips_z=(round(min(p[2] for p in hips_seen), 3), round(max(p[2] for p in hips_seen), 3)),
        hips_y=(round(min(p[1] for p in hips_seen), 3), round(max(p[1] for p in hips_seen), 3)),
        reach=(round(min(reach), 2), round(max(reach), 2)) if reach else None,
        build_s=round(time.time() - t0c, 1),
    )
    manifest.append(info)
    print(f"[cc0] {src_name} -> {out_name}: {n_frames}f, hips z{info['hips_z']} y{info['hips_y']}, "
          f"reach {info['reach']} [{info['build_s']}s]", flush=True)

# ---------------------------------------------------------------------------
# Cleanup imported source data
# ---------------------------------------------------------------------------
src_ad.action = None
for o in list(bpy.data.objects):
    if o in set(new_objs):
        bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions):
    if a not in before_acts and a.name in {s for s, _ in CLIP_PLAN}:
        bpy.data.actions.remove(a)
for im in list(bpy.data.images):
    if im not in before_imgs:
        bpy.data.images.remove(im)
for m in list(bpy.data.materials):
    if m not in before_mats:
        bpy.data.materials.remove(m)
for c in list(bpy.data.collections):
    if c.name == 'glTF_not_exported' and not c.objects and c.users == 0:
        bpy.data.collections.remove(c)
try:
    bpy.data.scenes.remove(src_scene)
except Exception:
    pass

rig.animation_data.use_nla = True
rig.animation_data.action = None
scene.frame_start = 1
scene.frame_set(1)
bpy.context.view_layer.update()

bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, compress=True)

man_path = os.path.join(HERE, 'manifest.json')
with open(man_path, 'w', encoding='utf8') as f:
    json.dump(dict(
        version=1, fps=FPS,
        source='Vuena free-low-poly-animals-cc0 (CC0 1.0)',
        source_file='blender/library/motion-library/animals_cc0/GLB/animal_cat.glb',
        reference='end of AN_Popo_stretch (four-foot stance)',
        K=dict(hind=K_HIND, front=K_FRONT),
        clips=manifest,
    ), f, indent=1)
print(f'[cc0] saved {OUT_BLEND} ({len(manifest)} actions), manifest {man_path}, '
      f'total {time.time() - t_all:.1f}s', flush=True)
