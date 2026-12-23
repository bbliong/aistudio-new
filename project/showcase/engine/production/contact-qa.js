/**
 * Pure, DOM-free contact quality evaluators covering Plan §9 criteria:
 *  - Sitting contact (pelvis rests cleanly on seat surface, feet do not sink through floor)
 *  - Character-to-character interaction (hug/comfort touch: hands reach target without core clipping)
 */

const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const distXZ = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/**
 * Evaluates a seated actor's hip-to-seat clearance and foot-to-floor contact.
 *
 * @param {object} params
 * @param {number} params.pelvisY - World Y of Hips joint in meters.
 * @param {number[]} params.feetY - World Y values of Foot.L / Foot.R joints in meters.
 * @param {number} params.seatY - World Y of seat top surface in meters.
 * @param {number} [params.floorY=0] - World Y of floor surface in meters.
 * @param {number} params.stageHeight - Actor stage height H in meters.
 * @param {number} [params.minPelvisAboveSeatPctH=6] - Minimum anatomical Hips center height above seat (% H).
 * @param {number} [params.maxPelvisAboveSeatPctH=26] - Maximum Hips height above seat before floating (% H).
 * @param {number} [params.maxFloorPenetrationPctH=2.5] - Maximum allowed foot below floor (% H).
 */
export function evaluateSittingContact({
  pelvisY,
  feetY,
  seatY,
  floorY = 0,
  stageHeight,
  minPelvisAboveSeatPctH = 6,
  maxPelvisAboveSeatPctH = 26,
  maxFloorPenetrationPctH = 2.5,
}) {
  if (!Number.isFinite(pelvisY) || !Number.isFinite(seatY) || !Number.isFinite(stageHeight) || stageHeight <= 0) {
    throw new Error("evaluateSittingContact requires finite pelvisY, seatY, and positive stageHeight");
  }
  const feet = (feetY ?? []).filter(Number.isFinite);
  if (!feet.length) throw new Error("evaluateSittingContact requires at least one finite foot Y value");

  const hipClearanceMeters = pelvisY - seatY;
  const hipClearancePctH = (hipClearanceMeters / stageHeight) * 100;
  const minFootY = Math.min(...feet);
  const floorPenetrationMeters = Math.max(0, floorY - minFootY);
  const floorPenetrationPctH = (floorPenetrationMeters / stageHeight) * 100;

  const hipNotSinking = hipClearancePctH >= minPelvisAboveSeatPctH;
  const hipNotFloating = hipClearancePctH <= maxPelvisAboveSeatPctH;
  const feetAboveFloor = floorPenetrationPctH <= maxFloorPenetrationPctH;
  const pass = hipNotSinking && hipNotFloating && feetAboveFloor;

  return {
    hipClearanceMeters: Number(hipClearanceMeters.toFixed(4)),
    hipClearancePctH: Number(hipClearancePctH.toFixed(2)),
    minFootY: Number(minFootY.toFixed(4)),
    floorPenetrationMeters: Number(floorPenetrationMeters.toFixed(4)),
    floorPenetrationPctH: Number(floorPenetrationPctH.toFixed(2)),
    checks: { hipNotSinking, hipNotFloating, feetAboveFloor },
    pass,
  };
}

/**
 * Evaluates a character-to-character touch or hug interaction:
 *  - Each active hand reaches its target point on the partner within maxHandGapPctH
 *  - Core torso & head centers remain separated by at least minTorsoSeparationMeters / minHeadSeparationMeters
 *
 * @param {object} params
 * @param {Array<{label: string, hand: number[], target: number[]}>} params.contacts
 * @param {number[]} params.torsoA - World [x,y,z] of actor A chest/torso center.
 * @param {number[]} params.torsoB - World [x,y,z] of actor B chest/torso center.
 * @param {number[]} params.headA - World [x,y,z] of actor A head center.
 * @param {number[]} params.headB - World [x,y,z] of actor B head center.
 * @param {number} params.stageHeight - Reference actor height H in meters.
 * @param {number} [params.maxHandGapPctH=4.5] - Max hand-to-target distance (% H).
 * @param {number} [params.minTorsoSeparationMeters=0.22] - Minimum horizontal chest separation.
 * @param {number} [params.minHeadSeparationMeters=0.24] - Minimum 3D head separation.
 */
export function evaluateCharacterInteraction({
  contacts,
  torsoA,
  torsoB,
  headA,
  headB,
  stageHeight,
  maxHandGapPctH = 4.5,
  minTorsoSeparationMeters = 0.22,
  minHeadSeparationMeters = 0.24,
}) {
  if (!Array.isArray(contacts) || !contacts.length) {
    throw new Error("evaluateCharacterInteraction requires at least one hand contact");
  }
  const handResults = contacts.map((c) => {
    const gapMeters = dist3(c.hand, c.target);
    const gapPctH = (gapMeters / stageHeight) * 100;
    return {
      label: c.label,
      gapMeters: Number(gapMeters.toFixed(4)),
      gapPctH: Number(gapPctH.toFixed(2)),
      pass: gapPctH <= maxHandGapPctH,
    };
  });
  const worstHandGapPctH = Math.max(...handResults.map((r) => r.gapPctH));
  const torsoSeparationMeters = distXZ(torsoA, torsoB);
  const headSeparationMeters = dist3(headA, headB);

  const handsContactPass = handResults.every((r) => r.pass);
  const torsoNoClipPass = torsoSeparationMeters >= minTorsoSeparationMeters;
  const headNoClipPass = headSeparationMeters >= minHeadSeparationMeters;
  const pass = handsContactPass && torsoNoClipPass && headNoClipPass;

  return {
    handResults,
    worstHandGapPctH: Number(worstHandGapPctH.toFixed(2)),
    torsoSeparationMeters: Number(torsoSeparationMeters.toFixed(4)),
    headSeparationMeters: Number(headSeparationMeters.toFixed(4)),
    checks: { handsContactPass, torsoNoClipPass, headNoClipPass },
    pass,
  };
}
