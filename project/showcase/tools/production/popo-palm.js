import { Quaternion } from "three";

// Local Y runs along the limb. Distribute the roll instead of twisting
// the hand alone. Apply once to freshly sampled rotations.
export function presentPalm(rotations,side,amount) {
  if (amount === 0) return;
  const signed = side === "L" ? amount : -amount;
  for (const [part,angle] of [["Forearm",.62],["Hand",.48]]) {
    const half = signed*angle*.5;
    rotations[part+"."+side].multiply(new Quaternion(0,Math.sin(half),0,Math.cos(half)));
  }
}
