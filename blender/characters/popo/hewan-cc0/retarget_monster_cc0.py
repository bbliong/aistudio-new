"""Retarget mesh2motion quadruped/monster clips (CC0) onto Popo (ARM_Popo).

Sources (blender/library/motion-library/mesh2motion/, CC0 1.0):
- fox:    8 clips  -> AN_Popo_<verb>            (struktur ~identik kucing)
- kaiju:  5 clips  -> AN_Popo_kaiju_<verb>      (monster raksasa 4 kaki)
- dragon: 5 clips  -> AN_Popo_dragon_<verb>     (monster 4 kaki bersayap)

Menyusul mesin `retarget_animal_cc0.py`: acuan Popo = akhir AN_Popo_stretch
(berdiri empat telapak); acuan sumber = bind pose tiap skeleton; yaw & sisi
kiri-kanan dideteksi otomatis; skala K dari panjang rantai kaki terukur;
telapak lewat IK_Hand/IK_Foot; ekor berantai; rahang -> Head["Jaw Open"].

Usage (dari root repositori; file .blend tidak diubah kecuali output pack):
  blender -b blender/characters/popo/hewan-cc0/Popo_Hewan_CC0.blend \
      -P blender/characters/popo/hewan-cc0/retarget_monster_cc0.py -- [species ...]
Output: menambah Action (fake_user) lalu menyimpan ulang pack + manifest.
"""
import bpy, os, sys, json, math, time
from mathutils import Vector, Matrix, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT_BLEND = os.path.join(HERE, 'Popo_Hewan_CC0.blend')
MANIFEST = os.path.join(HERE, 'manifest.json')
SRC = os.path.join(ROOT, 'library/motion-library/mesh2motion')

FPS = 24
JAW_GAIN = 32.0
NOSE_MIN = 0.20
HIPS_DROP_GAIN = 1.5
POPO_HIND_LEN = 0.531   # Thigh+Shin (armature unit, terukur)
POPO_FRONT_LEN = 0.589  # UpperArm+Forearm
HIPS_MAX_STEP = 0.75
DRIFT_THRESHOLD = 0.03

FACE_NEUTRAL = {
    'Kelopak Senyum': 0.0, 'Blink.L': 0.0, 'Blink.R': 0.0,
    'Kelopak Atas.L': 0.0, 'Kelopak Atas.R': 0.0,
    'Kelopak Bawah.L': 0.0, 'Kelopak Bawah.R': 0.0,
    'Squint Bawah.L': 0.0, 'Squint Bawah.R': 0.0,
}

CONFIGS = {
    'fox': {
        'dir': os.path.join(SRC, 'fox', 'animations'),
        'clips': {
            'play-bow': 'AN_Popo_play_bow', 'sneak': 'AN_Popo_sneak',
            'howl': 'AN_Popo_howl', 'bark': 'AN_Popo_bark', 'bite': 'AN_Popo_bite',
            'shake-off': 'AN_Popo_shake_off', 'scratch-ear': 'AN_Popo_scratch_ear',
            'flip': 'AN_Popo_flip',
        },
        'hips': 'hips',
        'spine': [('spine_1', 1.0), ('spine_2', 0.8), ('spine_3', 0.5)],
        'chest': [('chest', 0.8), ('spine_4', 0.5), ('spine_5', 0.4)],
        'head': [('head', 1.0)],
        'ears': {'Ear.L': ('ear_1_l', 0.75), 'Ear.R': ('ear_1_r', 0.75)},
        'jaw': 'mouth',
        'tail': ['tail_1', 'tail_2', 'tail_3', 'tail_4', 'tail_tip'],
        'front_tip': {'l': 'front_leg_tip_l', 'r': 'front_leg_tip_r'},
        'back_tip': {'l': 'back_leg_tip_l', 'r': 'back_leg_tip_r'},
        'front_anchor': 'front_leg_upper_l',
        'back_anchor': 'back_leg_upper_l',
    },
    'kaiju': {
        'dir': os.path.join(SRC, 'kaiju', 'animations'),
        'clips': {
            'walk': 'AN_Popo_kaiju_walk', 'roar': 'AN_Popo_kaiju_roar',
            'attack': 'AN_Popo_kaiju_attack', 'tail-attack': 'AN_Popo_kaiju_tail_attack',
            'idle': 'AN_Popo_kaiju_idle',
        },
        'hips': 'hips',
        'spine': [('spine_1', 1.0), ('spine_2', 0.8), ('spine_3', 0.6)],
        'chest': [('stomach', 0.7), ('spine_4', 0.6), ('spine_5', 0.5)],
        'head': [('head', 1.0)],
        'ears': {},
        'jaw': 'mouth',
        'tail': ['tail_1', 'tail_2', 'tail_3', 'tail_4', 'tail_5', 'tail_tip'],
        'front_tip': {'l': 'hand_l', 'r': 'hand_r'},
        'back_tip': {'l': 'back_leg_tip_l', 'r': 'back_leg_tip_r'},
        'front_anchor': 'front_leg_upper_l',
        'back_anchor': 'back_leg_upper_l',
    },
    'dragon': {
        'dir': os.path.join(SRC, 'dragon', 'animations'),
        'clips': {
            'walk': 'AN_Popo_dragon_walk', 'roar': 'AN_Popo_dragon_roar',
            'fire-breath': 'AN_Popo_dragon_fire_breath', 'attack': 'AN_Popo_dragon_attack',
            'idle': 'AN_Popo_dragon_idle',
        },
        'hips': 'hips',
        'spine': [('spine_0', 1.0), ('spine_1', 0.8), ('spine_2', 0.6)],
        'chest': [('stomach', 0.7), ('spine_3', 0.6), ('spine_4', 0.5)],
        'head': [('head', 1.0)],
        'ears': {'Ear.L': ('horn_base_l', 0.5), 'Ear.R': ('horn_base_r', 0.5)},
        'jaw': 'mouth_lower',
        'tail': ['tail_1', 'tail_2', 'tail_3', 'tail_4', 'tail_5', 'tail_6', 'tail_tip'],
        'front_tip': {'l': 'front_toes_tip_l', 'r': 'front_toes_tip_r'},
        'back_tip': {'l': 'back_toes_tip_l', 'r': 'back_toes_tip_r'},
        'front_anchor': 'front_leg_l',
        'back_anchor': 'back_leg_l',
    },
}
if argv:
    wanted = set(argv)
    CONFIGS = {k: v for k, v in CONFIGS.items() if k in wanted}

RIG_NAME = 'ARM_Popo'
FK_ORDER = ['Hips', 'Spine', 'Chest', 'Head', 'Ear.L', 'Ear.R',
            'Tail.01', 'Tail.02', 'Tail.03', 'Tail.04']
POPONESS = {'Ear.L': 'Ear.L', 'Ear.R': 'Ear.R'}

scene = bpy.context.scene
assert abs(scene.render.fps / scene.render.fps_base - FPS) < 0.01, 'pack harus 24 fps'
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
    q = Quaternion((1.0, 0.0, 0.0, 0.0)).slerp(delta_m.to_quaternion(), w)
    return q.to_matrix()


def avg_delta(pairs, delta):
    R = Matrix.Identity(3)
    for name, w in pairs:
        R = q_weighted(delta[name], w) @ R
    return R


# ---------------------------------------------------------------------------
# Acuan empat telapak Popo (akhir AN_Popo_stretch) — identik retarget kucing.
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

REF = {'hips_head': H['Hips'].head.copy()}
for tgt in FK_ORDER:
    W_REF_ROT[tgt] = H[tgt].matrix.to_3x3().copy()
REF['paw'] = {}
for ik_name, kind in (('IK_Hand.L', 'front'), ('IK_Hand.R', 'front'),
                      ('IK_Foot.L', 'hind'), ('IK_Foot.R', 'hind')):
    side = ik_name[-2:]
    limb = ('Hand' if kind == 'front' else 'Foot') + side
    REF['paw'][ik_name] = dict(ik_head=H[ik_name].head.copy(), tip=H[limb].tail.copy())
REF['pole'] = {
    'Pole_Knee.L': H['Pole_Knee.L'].head.copy(),
    'Pole_Elbow.L': H['Pole_Elbow.L'].head.copy(),
}
REF['anchor'] = {
    'Thigh.L': H['Thigh.L'].head.copy(),
    'Shoulder.L': H['Shoulder.L'].head.copy(),
}
REF['hand_rot_basis'] = {s: H['IK_Hand' + s].rotation_euler.copy() for s in ('.L', '.R')}
REF['nose_local'] = B_rest['Head'].inverted() @ H['Head'].tail.copy()
REF['pole_mid'] = {
    'hind': (REF['anchor']['Thigh.L'] + REF['paw']['IK_Foot.L']['ik_head']) * 0.5,
    'front': (REF['anchor']['Shoulder.L'] + REF['paw']['IK_Hand.L']['ik_head']) * 0.5,
}
REF['pole_offset'] = {
    'hind': REF['pole']['Pole_Knee.L'] - REF['pole_mid']['hind'],
    'front': REF['pole']['Pole_Elbow.L'] - REF['pole_mid']['front'],
}
clear_pose()

# ---------------------------------------------------------------------------
# Loop species & klip.
# ---------------------------------------------------------------------------
before_acts = set(bpy.data.actions)
# idempoten: hapus Action monster/rubah lama sebelum dibangun ulang
for cfg in CONFIGS.values():
    for out_name in cfg['clips'].values():
        if out_name in bpy.data.actions:
            bpy.data.actions.remove(bpy.data.actions[out_name])
manifest_existing = []
if os.path.exists(MANIFEST):
    with open(MANIFEST, encoding='utf8') as f:
        manifest_existing = [c for c in json.load(f).get('clips', []) if 'species' not in c]
manifest_new = []
t_all = time.time()
src_scene = bpy.data.scenes.new('_MonsterCC0')
src_scene.render.fps = FPS
src_scene.render.fps_base = 1.0
vl = src_scene.view_layers[0]

for species, cfg in CONFIGS.items():
    # panjang rantai kaki sumber dari skeleton bind pose (skeleton.glb, tanpa animasi)
    probe_path = os.path.join(SRC, species, 'skeleton.glb')
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=probe_path)
    probe = next(o for o in bpy.data.objects if o not in before and o.type == 'ARMATURE')
    src_scene.frame_set(0)
    bpy.context.view_layer.update()

    def world_tip(pb, name):
        b = pb[name]
        return probe.matrix_world @ b.tail

    pb = probe.pose.bones
    front_len = (world_tip(pb, cfg['front_tip']['l']) -
                 (probe.matrix_world @ pb[cfg['front_anchor']].head)).length
    back_len = (world_tip(pb, cfg['back_tip']['l']) -
                (probe.matrix_world @ pb[cfg['back_anchor']].head)).length
    K_FRONT = max(0.3, min(8.0, POPO_FRONT_LEN / max(front_len, 1e-4)))
    K_HIND = max(0.3, min(8.0, POPO_HIND_LEN / max(back_len, 1e-4)))
    log = lambda *a: print(f'[monster:{species}]', *a, flush=True)
    log(f'front chain {front_len:.3f} -> K {K_FRONT:.2f} | back {back_len:.3f} -> K {K_HIND:.2f}')
    bpy.data.objects.remove(probe, do_unlink=True)

    src_ad = None
    for clip, out_name in cfg['clips'].items():
        t0c = time.time()
        path = os.path.join(cfg['dir'], clip + '.glb')
        before_objs = set(bpy.data.objects)
        before_acts_clip = set(bpy.data.actions)
        bpy.ops.import_scene.gltf(filepath=path)
        new_objs = [o for o in bpy.data.objects if o not in before_objs]
        src_arm = next(o for o in new_objs if o.type == 'ARMATURE')
        for o in new_objs:
            for c in list(o.users_collection):
                c.objects.unlink(o)
            try:
                src_scene.collection.objects.link(o)
            except Exception:
                pass
        if src_arm.animation_data is None:
            src_arm.animation_data_create()
        src_ad = src_arm.animation_data
        src_ad.use_nla = False

        def pb_eval():
            return src_arm.evaluated_get(vl.depsgraph).pose.bones

        # --- acuan = bind pose (tanpa action) ---
        src_scene.frame_set(0)
        bpy.context.view_layer.update()
        pb0 = pb_eval()
        S_REF = {
            'hips_head': (src_arm.matrix_world @ pb0[cfg['hips']].head).copy(),
            'root_head': (src_arm.matrix_world @ pb0['root'].head).copy(),
            'rot': {},
            'jaw': math.degrees(pb0[cfg['jaw']].rotation_euler.x),
            'tips': {},
        }
        used = {cfg['hips']} | {n for n, _ in (cfg['spine'] + cfg['chest'] + cfg['head'])}
        used |= {n for n, _ in cfg['ears'].values()} | {cfg['jaw']} | set(cfg['tail'])
        for name in used:
            S_REF['rot'][name] = pb0[name].matrix.to_3x3().copy()
        S_REF['tips'] = {
            'front.l': (src_arm.matrix_world @ pb0[cfg['front_tip']['l']].tail).copy(),
            'front.r': (src_arm.matrix_world @ pb0[cfg['front_tip']['r']].tail).copy(),
            'hind.l': (src_arm.matrix_world @ pb0[cfg['back_tip']['l']].tail).copy(),
            'hind.r': (src_arm.matrix_world @ pb0[cfg['back_tip']['r']].tail).copy(),
        }
        # yaw: arahkan sumber ke depan -Y; deteksi tukar kiri/kanan
        fwd = S_REF['tips']['front.l'] + S_REF['tips']['front.r'] - \
            S_REF['tips']['hind.l'] - S_REF['tips']['hind.r']
        yaw = math.atan2(fwd.x, -fwd.y)
        R0 = Matrix.Rotation(yaw, 3, 'Z')
        swap = ((R0 @ (S_REF['tips']['front.l'] - S_REF['tips']['front.r'])).x) < 0
        if swap:
            cfg = dict(cfg)
            cfg['front_tip'] = {'l': cfg['front_tip']['r'], 'r': cfg['front_tip']['l']}
            cfg['back_tip'] = {'l': cfg['back_tip']['r'], 'r': cfg['back_tip']['l']}
            cfg['ears'] = {v: (k, w) for k, (v, w) in cfg['ears'].items()}
            log('sisi sumber ditukar (hadap +Y)')

        # --- action sumber ---
        src_act = src_ad.action
        if not src_act:
            names = [a.name for a in bpy.data.actions if a not in before_acts_clip]
            src_act = bpy.data.actions[names[0]] if names else None
        if src_act is None:
            log(f'skip {clip}: tidak ada action')
            for o in new_objs:
                bpy.data.objects.remove(o, do_unlink=True)
            continue
        src_ad.action = src_act
        if src_ad.action_slot is None:
            src_ad.action_slot = src_act.slots.new(id_type='OBJECT', name=src_arm.name)
        sf0, sf1 = src_act.frame_range
        fps_scene = scene.render.fps / scene.render.fps_base
        dur_sec = (sf1 - sf0) / fps_scene
        n_frames = max(2, int(round(dur_sec * FPS)) + 1)

        # linear drift (root motion) -> in-place
        src_scene.frame_set(int(math.floor(sf0)), subframe=sf0 - math.floor(sf0))
        p_start = (src_arm.matrix_world @ pb_eval()['root'].head).copy()
        src_scene.frame_set(int(math.floor(sf1)), subframe=sf1 - math.floor(sf1))
        p_end = (src_arm.matrix_world @ pb_eval()['root'].head).copy()
        drift_vec = p_end - p_start
        drift_vec.z = 0.0
        if drift_vec.length <= DRIFT_THRESHOLD:
            drift_vec = Vector((0, 0, 0))

        # --- tulis Action Popo ---
        clear_pose()
        out_act = bpy.data.actions.new(out_name)
        out_act.use_fake_user = True
        ensure_action(out_act)
        rig.animation_data.use_nla = False
        hips_seen, reach = [], []
        prev_eul = {tgt: None for tgt in FK_ORDER}

        def put_euler(tgt, mat3, fout):
            eul = mat3.to_euler('XYZ', prev_eul[tgt])
            prev_eul[tgt] = eul.copy()
            H[tgt].rotation_euler = eul
            H[tgt].keyframe_insert('rotation_euler', frame=fout, group=tgt)

        for i in range(n_frames):
            src_f = sf0 + (i / (n_frames - 1)) * (sf1 - sf0)
            src_scene.frame_set(int(math.floor(src_f)), subframe=src_f - math.floor(src_f))
            pb = pb_eval()
            fout = i + 1
            frac = i / (n_frames - 1)
            drift = drift_vec * frac

            delta = {name: pb[name].matrix.to_3x3() @ S_REF['rot'][name].transposed()
                     for name in S_REF['rot']}

            # --- hips ---
            hips_now = (src_arm.matrix_world @ pb[cfg['hips']].head).copy()
            off = R0 @ ((hips_now - S_REF['hips_head']) * K_HIND)
            off.x = max(-HIPS_MAX_STEP, min(HIPS_MAX_STEP, off.x - drift.x))
            off.y = max(-HIPS_MAX_STEP, min(HIPS_MAX_STEP, off.y - drift.y))
            if off.z < 0:
                off.z *= HIPS_DROP_GAIN
            tgt_hips = REF['hips_head'] + off
            R_des = (R0 @ avg_delta([(cfg['hips'], 1.0)], delta) @ R0.transposed()) @ W_REF_ROT['Hips']
            Pre = B_rest['Root'] @ B_rest['Root'].inverted() @ B_rest['Hips']
            P_des = Matrix.Translation(tgt_hips) @ R_des.to_4x4()
            basis = Pre.inverted() @ P_des
            H['Hips'].location = basis.to_translation()
            H['Hips'].rotation_euler = basis.to_3x3().to_euler('XYZ')
            H['Hips'].keyframe_insert('location', frame=fout, group='Hips')
            H['Hips'].keyframe_insert('rotation_euler', frame=fout, group='Hips')
            hips_seen.append(tuple(tgt_hips))
            Pt = {'Root': B_rest['Root'].copy(), 'Hips': P_des}

            # --- tubuh atas, telinga, ekor ---
            tail_src = cfg['tail']
            n_tail = len(tail_src)
            for tgt in FK_ORDER[1:]:
                pre = Pt[B_parent[tgt]] @ B_rest[B_parent[tgt]].inverted() @ B_rest[tgt]
                if tgt in ('Spine', 'Chest', 'Head'):
                    R = avg_delta(cfg[tgt.lower()], delta)
                elif tgt in cfg['ears']:
                    sbone, w = cfg['ears'][tgt]
                    R = q_weighted(delta[sbone], w)
                elif tgt.startswith('Tail.'):
                    j = int(tgt.split('.')[1]) - 1
                    sbone = tail_src[min(int(j * n_tail / 4), n_tail - 1)]
                    R = q_weighted(delta[sbone], 0.9)
                else:
                    R = Matrix.Identity(3)
                R_des = R0 @ R @ R0.transposed() @ W_REF_ROT[tgt]
                if tgt == 'Head':
                    pred = Matrix.Translation(pre.to_translation()) @ R_des.to_4x4()
                    nose = pred @ REF['nose_local']
                    if nose.z < NOSE_MIN:
                        joint = pre.to_translation()
                        v = nose - joint
                        axis = (Pt['Hips'].to_3x3() @ Vector((1.0, 0.0, 0.0))).normalized()
                        r = max(0.12, math.hypot(v.x, v.y))
                        theta = min(math.radians(70), (NOSE_MIN - nose.z) / r)
                        best = None
                        for sgn in (1.0, -1.0):
                            cand = Matrix.Rotation(sgn * theta, 3, axis) @ R_des
                            cn = (Matrix.Translation(joint) @ cand.to_4x4()) @ REF['nose_local']
                            if best is None or cn.z > best[1]:
                                best = (cand, cn.z)
                        R_des = best[0]
                put_euler(tgt, pre.to_3x3().inverted() @ R_des, fout)
                Pt[tgt] = Matrix.Translation(pre.to_translation()) @ R_des.to_4x4()

            # --- wajah ---
            if fout == 1:
                for prop, val in FACE_NEUTRAL.items():
                    H['Head'][prop] = val
                    H['Head'].keyframe_insert(f'["{prop}"]', frame=1, group='Head')
                for side in ('.L', '.R'):
                    H['Brow' + side].location = (0, 0, 0)
                    H['Brow' + side].rotation_euler = (0, 0, 0)
                    H['Brow' + side].keyframe_insert('location', frame=1, group='Brow' + side)
                    H['Brow' + side].keyframe_insert('rotation_euler', frame=1, group='Brow' + side)
            jaw_now = math.degrees(pb[cfg['jaw']].rotation_euler.x)
            H['Head']['Jaw Open'] = max(0.0, min(1.0, (jaw_now - S_REF['jaw']) / JAW_GAIN))
            H['Head'].keyframe_insert('["Jaw Open"]', frame=fout, group='Head')

            # --- telapak + pole ---
            for kind in ('front', 'hind'):
                K = K_FRONT if kind == 'front' else K_HIND
                tip_cfg = cfg['front_tip'] if kind == 'front' else cfg['back_tip']
                for side in ('l', 'r'):
                    tgt_ik = ('IK_Hand' if kind == 'front' else 'IK_Foot') + ('.L' if side == 'l' else '.R')
                    tip_now = (src_arm.matrix_world @ pb[tip_cfg[side]].tail).copy()
                    off = R0 @ ((tip_now - S_REF['tips'][f'{kind}.{side}']) * K)
                    ref = REF['paw'][tgt_ik]
                    tgt_tip = ref['tip'] + off - drift
                    if tgt_tip.z < ref['tip'].z:
                        tgt_tip.z = ref['tip'].z
                    tgt = tgt_tip - (ref['tip'] - ref['ik_head'])
                    rest_ik = B_rest[tgt_ik]
                    if kind == 'front':
                        side_popo = '.L' if side == 'l' else '.R'
                        hand = 'Hand' + side_popo
                    else:
                        side_popo = '.L' if side == 'l' else '.R'
                    anchor_name = ('Shoulder' if kind == 'front' else 'Thigh') + side_popo
                    anchor_parent = 'Chest' if kind == 'front' else 'Hips'
                    anchor = Pt[anchor_parent] @ B_rest[anchor_parent].inverted() @ B_rest[anchor_name]
                    anchor = anchor.to_translation()
                    # jangkauan IK dijepit agar kaki tidak terulur mustahil
                    v = tgt - anchor
                    max_len = (POPO_FRONT_LEN if kind == 'front' else POPO_HIND_LEN) * 0.985
                    if v.length > max_len:
                        tgt = anchor + v.normalized() * max_len
                    H[tgt_ik].location = rest_ik.inverted() @ tgt
                    H[tgt_ik].keyframe_insert('location', frame=fout, group=tgt_ik)
                    if kind == 'front':
                        H[tgt_ik].rotation_euler = REF['hand_rot_basis'][side_popo]
                        H[tgt_ik].keyframe_insert('rotation_euler', frame=fout, group=tgt_ik)
                        H[tgt_ik]['IK'] = 1.0
                        H[tgt_ik].keyframe_insert('["IK"]', frame=fout, group=tgt_ik)
                        H[hand]['Genggam'] = 0.49
                        H[hand]['Buka'] = 0.16
                        H[hand].keyframe_insert('["Genggam"]', frame=fout, group=hand)
                        H[hand].keyframe_insert('["Buka"]', frame=fout, group=hand)
                    mid = (anchor + tgt) * 0.5
                    pole_name = ('Pole_Knee' if kind == 'hind' else 'Pole_Elbow') + side_popo
                    pole_des = mid + REF['pole_offset'][kind]
                    pre_p = B_rest[pole_name]
                    basis_p = pre_p.inverted() @ Matrix.Translation(pole_des) @ pre_p.to_3x3().to_4x4()
                    H[pole_name].location = basis_p.to_translation()
                    H[pole_name].keyframe_insert('location', frame=fout, group=pole_name)
                    reach.append((tgt - anchor).length /
                                 (POPO_HIND_LEN if kind == 'hind' else POPO_FRONT_LEN))

        polish(out_act)
        clear_pose()
        info = dict(
            species=species, source=clip, action=out_name,
            frames=n_frames, fps=FPS, duration=round((n_frames - 1) / FPS, 3),
            src_frames=(float(sf0), float(sf1)),
            K=dict(hind=round(K_HIND, 2), front=round(K_FRONT, 2)),
            hips_z=(round(min(p[2] for p in hips_seen), 3), round(max(p[2] for p in hips_seen), 3)),
            hips_y=(round(min(p[1] for p in hips_seen), 3), round(max(p[1] for p in hips_seen), 3)),
            reach=(round(min(reach), 2), round(max(reach), 2)) if reach else None,
            swapped=swap,
            build_s=round(time.time() - t0c, 1),
        )
        manifest_new.append(info)
        log(f'{clip} -> {out_name}: {n_frames}f, hips z{info["hips_z"]} y{info["hips_y"]}, '
            f'reach {info["reach"]} [{"swapped" if swap else "as-is"}] [{info["build_s"]}s]')

        # bersihkan import (jangan sentuh Action output!)
        src_ad.action = None
        for o in new_objs:
            bpy.data.objects.remove(o, do_unlink=True)
        for a in list(bpy.data.actions):
            if a not in before_acts_clip and a is not out_act:
                bpy.data.actions.remove(a)

# ---------------------------------------------------------------------------
# Simpan pack + manifest
# ---------------------------------------------------------------------------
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

with open(MANIFEST, encoding='utf8') as f:
    manifest = json.load(f)
manifest['clips'] = manifest_existing + manifest_new
manifest['monster'] = dict(
    version=1, fps=FPS,
    source='mesh2motion (CC0 1.0)', source_dir='blender/library/motion-library/mesh2motion/',
    K_policy='auto dari panjang rantai kaki (dijepit 2..6)',
)
with open(MANIFEST, 'w', encoding='utf8') as f:
    json.dump(manifest, f, indent=1)
print(f'[monster] saved {OUT_BLEND} (+{len(manifest_new)} actions), total {time.time() - t_all:.1f}s', flush=True)
