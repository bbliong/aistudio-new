/**
 * Backwards-compatibility facade for imports referencing `engine/hallway_cast.js`.
 * New code should import directly from:
 * - `./multi_rig.js` (`createMultiRigEvaluators`, `inspectMultiRigFrame`)
 * - `./compositing.js` (`drawOcclusionMasks`)
 * - `./accessories/index.js` (`getAccessory`, `registerAccessory`, `listAccessories`)
 */
import { getAccessory } from "./accessories/index.js";
export { drawLaundryBasketCharacter } from "./accessories/laundry_basket.js";
export { drawOcclusionMasks as drawDoorwayOcclusionMasks } from "./compositing.js";
export { createMultiRigEvaluators, inspectMultiRigFrame } from "./multi_rig.js";

export function drawRigAccessory(ctx, accessory, R, wx, wz, PPU) {
  const def = getAccessory(accessory);
  if (!def) return;
  def.render(ctx, { R, projectors: { wx, wz, PPU } });
}
