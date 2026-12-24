// Blender's pose drivers are not part of glTF. Evaluate after clip, IK and dialog,
// always relative to bind rotations, even when scrubbing backwards.
const unit = v => Math.min(1, Math.max(0, v));
export function bindSpriteRig(profile, joints, meshes) {
  if (!profile.spriteRig) return null;
  const head = joints.get("Head")[0];
  const links = profile.spriteRig.joints.map(link => {
    const joint = joints.get(link.bone)[0];
    return { ...link, joint, rest: joint.quaternion.clone() };
  });
  const readers = new Map();
  for (const [role, bindings] of Object.entries(profile.controls)) {
    const channels = bindings.filter(b => b.kind === "morph").flatMap(b =>
      meshes(b.node).filter(o => o.morphTargetDictionary?.[b.target] != null)
        .map(o => [o.morphTargetInfluences,o.morphTargetDictionary[b.target]]));
    if (channels.length) readers.set(role,channels);
  }
  function read(role) {
    let value = 0;
    for (const [weights,i] of readers.get(role) ?? []) value = Math.max(value,weights[i]);
    return unit(value);
  }
  return (values, squash) => {
    for (const {joint,rest,start,end,target,swing} of links) {
      let angle = joint.quaternion.angleTo(rest);
      if (swing) {
        // Y is the length axis. Pure twist should leave the armpit alone.
        const q = rest.clone().invert().multiply(joint.quaternion);
        angle = 2*Math.asin(Math.min(1,Math.hypot(q.x,q.z)));
      }
      values[target] ??= unit((angle-start)/(end-start));
    }
    const laugh = read("mouth.laugh");
    const joy = Math.max(laugh,read("face.Grin")*.9,read("mouth.smile")*.68);
    const wide = Math.max(read("face.EyeWide.L"),read("face.EyeWide.R"));
    values.SpriteCheek ??= joy;
    values.SpriteCorners ??= joy*(1-read("mouth.MBP"));
    for (const side of ["L","R"]) {
      const lid = Math.max(read("face.blink."+side),read("face.Squint."+side),
        read("face.Lid."+side),read("face.LowerLidRaise."+side),wide);
      const closed = Math.max(unit((laugh-.46)/.38),.36*joy);
      values["SpriteHappy."+side] ??= closed*(1-lid);
    }
    const compression = squash ?? (.65*laugh+.25*joy-.48*wide);
    if (!Number.isFinite(compression)) throw Error("Invalid SpriteSquash");
    const y = 1-.115*Math.max(-1,Math.min(1,compression));
    head.scale.x /= Math.sqrt(y);
    head.scale.y *= y;
    head.scale.z /= Math.sqrt(y);
  };
}
