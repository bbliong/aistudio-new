"""Retarget Mixamo FBX clip(s) onto Naoki (ARM_Naoki).

Adapted from blender/characters/pobo/mixamo/retarget_mixamo.py (the Halo-cat
retarget). Differences for the human rig:

* Armature is ARM_Naoki and the spine chain has an extra Neck bone, so the
  mapping adds mixamorig:Neck -> Neck.
* K (Mixamo metre -> Naoki metre) is computed automatically from the rest-pose
  Hips height of both rigs when "auto" is passed instead of a number.
* The in-place drift threshold is rescaled by K so the same 30 clips flip to
  in-place at exactly the same beats as the Halo-cat packs.

Single-clip usage:
  blender -b Naoki.blend --python retarget_mixamo.py -- <clip.fbx> <out.blend> <ActionName> [K|auto]

Pack usage (30 clips -> 30 Actions in one new .blend):
  blender -b Naoki.blend --python retarget_mixamo.py -- --pack <out.blend> [K|auto] <clip1.fbx> ...

The input .blend is never modified; output is written to the given path.
"""
import bpy, sys, os, math, json, time
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index('--') + 1:]
if not argv:
    raise SystemExit("no arguments")
PACK = False
if argv[0] == '--pack':
    PACK = True
    OUT = argv[1]
    K_ARG = argv[2]
    CLIPS = argv[3:]
else:
    OUT = argv[1]
    ACTION_NAME = argv[2]
    K_ARG = argv[3] if len(argv) > 3 else 'auto'
    CLIPS = [argv[0]]

FPS_OUT = 24
SRC_PREFIX = 'mixamorig:'
DRIFT_THRESHOLD_POBO = 0.25   # armature-local units used by the Halo-cat packs (K = 0.66)
scene = bpy.context.scene
arm_obj = bpy.data.objects['ARM_Naoki']
arm = arm_obj.data

# ---------- target rest pose ----------
B_rest = {b.name: b.matrix_local.copy() for b in arm.bones}
B_parent = {b.name: (b.parent.name if b.parent else None) for b in arm.bones}
ALL_BONES = [b.name for b in arm.bones]
REST_LOC = {bn: (0.0, 0.0, 0.0) for bn in ALL_BONES}
REST_EUL = {bn: (0.0, 0.0, 0.0) for bn in ALL_BONES}
TARGET_HIPS_Z = (arm_obj.matrix_world @ B_rest['Hips']).to_translation().z

# ---------- bone mapping ----------
MAP = {
    'Hips': 'Hips', 'Spine': 'Spine1', 'Chest': 'Spine2',
}
MAP['Neck'] = 'Neck'   # Naoki has a Neck bone between Chest and Head
MAP['Head'] = 'Head'
for side, S in (('L', 'Left'), ('R', 'Right')):
    MAP.update({
        f'Shoulder.{side}': f'{S}Shoulder',
        f'UpperArm.{side}': f'{S}Arm',
        f'Forearm.{side}': f'{S}ForeArm',
        f'Hand.{side}': f'{S}Hand',
        f'FingerThumb1.{side}': f'{S}HandThumb1',
        f'FingerThumb2.{side}': f'{S}HandThumb2',
        f'FingerIndex1.{side}': f'{S}HandIndex1',
        f'FingerIndex2.{side}': f'{S}HandIndex2',
        f'FingerMiddle1.{side}': f'{S}HandMiddle1',
        f'FingerMiddle2.{side}': f'{S}HandMiddle2',
        f'FingerPinky1.{side}': f'{S}HandPinky1',
        f'FingerPinky2.{side}': f'{S}HandPinky2',
    })
FK_ORDER = list(MAP.keys())
FK_SRC = {t: SRC_PREFIX + s for t, s in MAP.items()}

# shortest-arc ("T-pose" reference) correction per target bone, computed from source rest
R_REF = {}


def compute_refs(src_rest):
    R_REF.clear()
    logs = []
    for tgt, sname in FK_SRC.items():
        Rt = B_rest[tgt].to_3x3()
        dt = (Rt @ Vector((0, 1, 0))).normalized()
        ds = (src_rest[sname][1] @ Vector((0, 1, 0))).normalized()
        q = dt.rotation_difference(ds)
        R_REF[tgt] = (q.to_matrix() @ Rt)
        ang = math.degrees((R_REF[tgt] @ Rt.inverted()).to_quaternion().angle)
        if ang > 1.0:
            logs.append((tgt, sname, round(ang, 1)))
    return logs


LEG_DATA = {}
for side, S in (('L', 'Left'), ('R', 'Right')):
    th, sh = f'Thigh.{side}', f'Shin.{side}'
    LEG_DATA[side] = dict(
        ik=f'IK_Foot.{side}', pole=f'Pole_Knee.{side}', thigh=th, src_foot=SRC_PREFIX + f'{S}Foot',
        rest_head=B_rest[f'IK_Foot.{side}'].to_translation().copy(),
        rest_rot=B_rest[f'IK_Foot.{side}'].to_3x3().copy(),
        leg_len=arm.bones[th].length + arm.bones[sh].length,
        pole_rest=B_rest[f'Pole_Knee.{side}'].copy(),
    )


def action_name_for(stem):
    special = {'Chicken_Dance': 'AN_Mixamo_ChickenDance', 'Walk': 'AN_Mixamo_Walk'}
    if stem in special:
        return special[stem]
    parts = [p for p in stem.replace('-', '_').split('_') if p]
    camel = ''.join(p[:1].upper() + p[1:] for p in parts)
    return 'AN_Mixamo_' + camel


def reset_pose_values():
    for pb in arm_obj.pose.bones:
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)
        pb.scale = (1, 1, 1)


def ensure_action(act):
    """Assign new layered action to ARM_Naoki and make sure it has a slot for it."""
    ad = arm_obj.animation_data
    ad.action = act
    if ad.action_slot is None:
        slot = act.slots.new(id_type='OBJECT', name=arm_obj.name)
        ad.action_slot = slot


def write_action(name, n_frames, values):
    """values[(bone, 'location'|'rotation_euler', idx)] = list[float] (len n_frames)."""
    act = bpy.data.actions.new(name)
    act.use_fake_user = True   # keep inactive actions when the .blend is saved
    ensure_action(act)
    frames = [float(i + 1) for i in range(n_frames)]
    for bn in ALL_BONES:
        for path in ('location', 'rotation_euler'):
            for idx in range(3):
                vals = values.get((bn, path, idx))
                if vals is None:
                    vals = REST_LOC[bn][idx] if path == 'location' else REST_EUL[bn][idx]
                    vals = [vals] * n_frames
                fc = act.fcurve_ensure_for_datablock(
                    arm_obj, f'pose.bones["{bn}"].{path}', index=idx, group_name=bn)
                kp = fc.keyframe_points
                kp.add(n_frames)
                co = [0.0] * (2 * n_frames)
                co[0::2] = frames
                co[1::2] = vals
                kp.foreach_set('co', co)
                try:
                    kp.foreach_set('interpolation', [1] * n_frames)  # LINEAR
                except Exception:
                    for k in kp:
                        k.interpolation = 'LINEAR'
                fc.update()
    return act


# ---------- source import scene ----------
src_scene = bpy.data.scenes.new('_MixamoImport')
src_scene.render.fps = 30
src_scene.render.fps_base = 1.0
main_fps = scene.render.fps / scene.render.fps_base
assert abs(main_fps - FPS_OUT) < 0.01, f"expected source scene at {FPS_OUT} fps, got {main_fps}"

manifest = []
t_all = time.time()
K = None          # resolved from the first imported clip when 'auto'

for fbx_path in CLIPS:
    t_clip = time.time()
    stem = os.path.splitext(os.path.basename(fbx_path))[0]
    act_name = ACTION_NAME if not PACK else action_name_for(stem)

    # ---- import FBX (into active scene), then move armature to isolated src_scene ----
    before_objs = set(bpy.data.objects)
    before_acts = set(bpy.data.actions)
    before_cols = set(bpy.data.collections)
    bpy.ops.import_scene.fbx(filepath=fbx_path)
    new_objs = [o for o in bpy.data.objects if o not in before_objs]
    src_arms = [o for o in new_objs if o.type == 'ARMATURE']
    if not src_arms:
        raise RuntimeError(f"no armature imported from {fbx_path}")
    src_arm = src_arms[0]
    new_cols = [c for c in bpy.data.collections if c not in before_cols]
    # detach imported objects from main scene, attach to source scene
    for o in new_objs:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        try:
            src_scene.collection.objects.link(o)
        except Exception:
            pass
    for c in new_cols:
        if c.users == 0 and len(c.objects) == 0:
            try:
                bpy.data.collections.remove(c)
            except Exception:
                pass
    fps_in = src_scene.render.fps / src_scene.render.fps_base
    # importer may have changed active scene fps; restore
    scene.render.fps = FPS_OUT
    scene.render.fps_base = 1.0

    if not src_arm.animation_data or not src_arm.animation_data.action:
        raise RuntimeError(f"no action on source armature {src_arm.name}")
    src_act = src_arm.animation_data.action
    sf0, sf1 = src_act.frame_range
    dur = (sf1 - sf0) / fps_in
    n_frames = int(round(dur * FPS_OUT)) + 1

    # ---- source rest data ----
    sw_rest = src_arm.matrix_world.copy()
    src_rest = {}
    for bn in FK_SRC.values():
        M = sw_rest @ src_arm.data.bones[bn].matrix_local
        src_rest[bn] = (M.to_translation(), M.to_quaternion().to_matrix())
    for side in ('L', 'R'):
        ld = LEG_DATA[side]
        M = sw_rest @ src_arm.data.bones[ld['src_foot']].matrix_local
        ld['src_rest_head'] = M.to_translation()
        ld['src_rest_rot'] = M.to_quaternion().to_matrix()
        ld['src_hip_rest'] = (sw_rest @ src_arm.data.bones[SRC_PREFIX + 'Hips'].matrix_local).to_translation()
    logs = compute_refs(src_rest)

    # ---- resolve K once (auto: rest Hips height ratio) ----
    if K is None:
        if K_ARG == 'auto':
            K = TARGET_HIPS_Z / ld['src_hip_rest'].z
            print(f"[retarget] auto K = {K:.4f} (hips rest z {TARGET_HIPS_Z:.3f} / {ld['src_hip_rest'].z:.3f})", flush=True)
        else:
            K = float(K_ARG)
    DRIFT_THRESHOLD = DRIFT_THRESHOLD_POBO * K / 0.66

    # ---- root-motion drift -> in-place (subtract linear horizontal travel from Hips + foot targets) ----
    vl_src = src_scene.view_layers[0]
    src_scene.frame_set(int(round(sf0)))
    se0 = src_arm.evaluated_get(vl_src.depsgraph)
    p0 = (se0.matrix_world @ se0.pose.bones[SRC_PREFIX + 'Hips'].head).copy()
    src_scene.frame_set(int(round(sf1)))
    se1 = src_arm.evaluated_get(vl_src.depsgraph)
    p1 = (se1.matrix_world @ se1.pose.bones[SRC_PREFIX + 'Hips'].head).copy()
    drift_vec = Vector(((p1.x - p0.x) * K, (p1.y - p0.y) * K, 0.0))
    drift_mag = drift_vec.length
    if drift_mag <= DRIFT_THRESHOLD:
        drift_vec = Vector((0.0, 0.0, 0.0))
    elif n_frames <= 1:
        drift_vec = Vector((0.0, 0.0, 0.0))

    # ---- sample + solve + collect values ----
    values = {}
    for bn in ALL_BONES:
        for idx in range(3):
            values[(bn, 'location', idx)] = [0.0] * n_frames
            values[(bn, 'rotation_euler', idx)] = [0.0] * n_frames
    prev_eul = {bn: Euler((0.0, 0.0, 0.0), 'XYZ') for bn in ALL_BONES}
    reach_ratios = []
    hips_keys = []
    vl_src = src_scene.view_layers[0]

    def put_euler(bn, mat3, frame_i):
        q = mat3.normalized().to_quaternion()
        eul = q.to_matrix().to_euler('XYZ', prev_eul[bn])
        prev_eul[bn] = eul.copy()
        values[(bn, 'rotation_euler', 0)][frame_i] = eul.x
        values[(bn, 'rotation_euler', 1)][frame_i] = eul.y
        values[(bn, 'rotation_euler', 2)][frame_i] = eul.z

    def put_loc(bn, vec, frame_i):
        values[(bn, 'location', 0)][frame_i] = vec.x
        values[(bn, 'location', 1)][frame_i] = vec.y
        values[(bn, 'location', 2)][frame_i] = vec.z

    for i in range(n_frames):
        src_frame = sf0 + (i / FPS_OUT) * fps_in
        fi = int(math.floor(src_frame))
        sub = src_frame - fi
        drift_off = drift_vec * (i / (n_frames - 1)) if n_frames > 1 else Vector((0.0, 0.0, 0.0))
        src_scene.frame_set(fi, subframe=sub)
        dg = vl_src.depsgraph
        se = src_arm.evaluated_get(dg)
        sw = se.matrix_world.copy()

        D = {}
        P_pos = {}
        for tgt, sname in FK_SRC.items():
            Mworld = sw @ se.pose.bones[sname].matrix
            Rp = Mworld.to_quaternion().to_matrix()
            D[tgt] = Rp @ src_rest[sname][1].transposed()
            P_pos[tgt] = (sw @ se.pose.bones[sname].head).copy()
        for side in ('L', 'R'):
            ld = LEG_DATA[side]
            Mworld = sw @ se.pose.bones[ld['src_foot']].matrix
            ld['D'] = Mworld.to_quaternion().to_matrix() @ ld['src_rest_rot'].transposed()
            ld['pos'] = (sw @ se.pose.bones[ld['src_foot']].head).copy()

        Pt = {'Root': B_rest['Root'].copy()}
        R_hips_delta = D['Hips']

        # FK chain (parents processed before children)
        for tgt in FK_ORDER:
            par = B_parent[tgt]
            Pre = Pt[par] @ B_rest[par].inverted() @ B_rest[tgt]
            R_des = D[tgt] @ R_REF[tgt]
            if tgt == 'Hips':
                delta_pos = P_pos['Hips'] - src_rest[SRC_PREFIX + 'Hips'][0]
                pos_des = B_rest['Hips'].to_translation() + delta_pos * K - drift_off
                P_des = Matrix.Translation(pos_des) @ R_des.to_4x4()
                basis = Pre.inverted() @ P_des
                put_loc(tgt, basis.to_translation(), i)
                put_euler(tgt, basis.to_3x3(), i)
                Pt[tgt] = P_des
                hips_keys.append(tuple(pos_des))
            else:
                R_basis = Pre.to_3x3().inverted() @ R_des
                put_euler(tgt, R_basis, i)
                Pt[tgt] = Matrix.Translation(Pre.to_translation()) @ R_des.to_4x4()

        # Legs IK targets: IK_Foot + Pole_Knee
        for side in ('L', 'R'):
            ld = LEG_DATA[side]
            tgt_ankle = ld['rest_head'] + (ld['pos'] - ld['src_rest_head']) * K - drift_off
            if tgt_ankle.z < ld['rest_head'].z:
                tgt_ankle.z = ld['rest_head'].z
            hip_pos = (Pt['Hips'] @ B_rest['Hips'].inverted() @ B_rest[ld['thigh']]).to_translation()
            v = tgt_ankle - hip_pos
            dist = v.length
            reach = ld['leg_len'] * 0.985
            reach_ratios.append(dist / ld['leg_len'])
            if dist > reach:
                tgt_ankle = hip_pos + v * (reach / dist)
            R_foot_des = ld['D'] @ ld['rest_rot']
            ik = ld['ik']
            Pre = Pt['Root'] @ B_rest['Root'].inverted() @ B_rest[ik]
            P_des = Matrix.Translation(tgt_ankle) @ R_foot_des.to_4x4()
            basis = Pre.inverted() @ P_des
            put_loc(ik, basis.to_translation(), i)
            put_euler(ik, basis.to_3x3(), i)
            Pt[ik] = P_des

            mid = (hip_pos + tgt_ankle) * 0.5
            fwd = R_hips_delta @ Vector((0, -1, 0))
            fwd.z = 0.0
            if fwd.length < 1e-4:
                fwd = Vector((0, -1, 0))
            fwd.normalize()
            pole_des = mid + fwd * 0.675
            pole_bone_rest = ld['pole_rest']
            Pre_p = Pt['Root'] @ B_rest['Root'].inverted() @ pole_bone_rest
            P_des_p = Matrix.Translation(pole_des) @ pole_bone_rest.to_3x3().to_4x4()
            basis_p = Pre_p.inverted() @ P_des_p
            pole = ld['pole']
            put_loc(pole, basis_p.to_translation(), i)
            put_euler(pole, basis_p.to_3x3(), i)
            Pt[pole] = P_des_p

        # keep foot copy-rotation FK bones at rest (driven by constraint from IK_Foot)
        # (already zero by default)

    # ---- write action ----
    act = write_action(act_name, n_frames, values)

    # ---- cleanup imported source ----
    for o in list(bpy.data.objects):
        if o in new_objs:
            try:
                bpy.data.objects.remove(o, do_unlink=True)
            except Exception:
                pass
    for a in list(bpy.data.actions):
        if a not in before_acts and a != act:
            try:
                bpy.data.actions.remove(a)
            except Exception:
                pass

    hx = [p[0] for p in hips_keys]
    hy = [p[1] for p in hips_keys]
    hz = [p[2] for p in hips_keys]
    info = dict(
        clip=stem, file=os.path.basename(fbx_path), action=act_name,
        src_frames=(float(sf0), float(sf1)), src_fps=fps_in,
        frames=n_frames, fps=FPS_OUT, duration=round((n_frames - 1) / FPS_OUT, 3),
        reach_min=round(min(reach_ratios), 3) if reach_ratios else None,
        reach_max=round(max(reach_ratios), 3) if reach_ratios else None,
        hips_x=(round(min(hx), 2), round(max(hx), 2)),
        hips_y=(round(min(hy), 2), round(max(hy), 2)),
        hips_z=(round(min(hz), 2), round(max(hz), 2)),
        drift_flat=round(drift_mag, 2),
        in_place=bool(drift_vec.length > 0),
        refs_corrections=len(logs),
    )
    manifest.append(info)
    print(f"[retarget] {stem}: {n_frames} fr @24 ({info['duration']}s), reach {info['reach_min']}-{info['reach_max']}, hips x{info['hips_x']} y{info['hips_y']} z{info['hips_z']}, drift {info['drift_flat']} {'->in-place' if info['in_place'] else ''} [{time.time()-t_clip:.1f}s]", flush=True)

# ---------- finalize ----------
# select default active action
default_name = 'AN_Mixamo_ChickenDance' if 'AN_Mixamo_ChickenDance' in bpy.data.actions else manifest[0]['action']
def_act = bpy.data.actions[default_name]
ensure_action(def_act)
scene.render.fps = FPS_OUT
scene.render.fps_base = 1.0
scene.frame_start = 1
scene.frame_end = int(round(def_act.frame_range[1]))
scene.frame_set(1)
# make frame range match the default action immediately
def_frame_end = scene.frame_end

# remove helper source scene
try:
    bpy.data.scenes.remove(src_scene)
except Exception:
    pass

# make sure all NLA tracks keep their old state; leave as saved in Naoki.blend.
# reset pose to rest before save (active action will drive on evaluation)
reset_pose_values()
bpy.context.view_layer.update()

bpy.ops.wm.save_as_mainfile(filepath=OUT)
print(f"[retarget] saved {OUT} with {len(manifest)} new actions, default {default_name} ({scene.frame_start}-{scene.frame_end}), total time {time.time()-t_all:.1f}s")
if PACK:
    man_path = os.path.splitext(OUT)[0] + '_manifest.json'
    with open(man_path, 'w') as f:
        json.dump(dict(K=K, fps=FPS_OUT, clips=manifest), f, indent=1)
    print(f"[retarget] manifest {man_path}")
