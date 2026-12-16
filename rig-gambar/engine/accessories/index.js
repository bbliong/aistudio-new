/**
 * Pluggable Accessory Registry for Puppet Studio 2D.
 *
 * RULE FOR FUTURE AI AGENTS:
 * To add a new bone-tracked costume or prop accessory, create a standalone file
 * in `engine/accessories/<id>.js` exporting `{ id, mode: "overlay" | "replace", render(ctx, payload) }`
 * and register it below. Never hardcode accessory branches inside `engine/renderer.js`.
 */
import { cardboardBoxAccessory } from "./cardboard_box.js";
import { grannyGlassesAccessory } from "./granny_glasses.js";
import { laundryBasketAccessory } from "./laundry_basket.js";
import { polkaUmbrellaAccessory } from "./polka_umbrella.js";
import { writingPenAccessory } from "./writing_pen.js";
import { picnicSnackAccessory } from "./picnic_snack.js";
import { limeWedgeAccessory } from "./lime_wedge.js";
import { cushionTrainAccessory } from "./cushion_train.js";

const registry = new Map();

export function registerAccessory(accessoryDef) {
  if (!accessoryDef || !accessoryDef.id || typeof accessoryDef.render !== "function") {
    throw new Error("Accessory definition must include { id, mode, render(ctx, payload) }");
  }
  const mode = accessoryDef.mode === "replace" ? "replace" : "overlay";
  registry.set(accessoryDef.id, { ...accessoryDef, mode });
}

export function getAccessory(id) {
  if (!id) return null;
  return registry.get(id) || null;
}

export function getAccessoryMode(id) {
  return getAccessory(id)?.mode || null;
}

export function hasAccessory(id) {
  return Boolean(id && registry.has(id));
}

export function listAccessories() {
  return Array.from(registry.keys());
}

/**
 * Generic per-actor accessory time windows: `accessoryWindows: [[start, end], ...]`
 * in scene seconds. No windows (or an empty list) means always active, which
 * preserves the behaviour of every pre-existing scene. Pure/DOM-free.
 */
export function isAccessoryActiveAt(windows, t) {
  if (!Array.isArray(windows) || windows.length === 0) return true;
  return windows.some((w) => {
    const from = Array.isArray(w) ? w[0] : w?.from;
    const to = Array.isArray(w) ? w[1] : w?.to;
    return t >= (from ?? 0) && t <= (to ?? Infinity);
  });
}

// Built-in accessories
registerAccessory(grannyGlassesAccessory);
registerAccessory(laundryBasketAccessory);
registerAccessory(writingPenAccessory);
registerAccessory(cardboardBoxAccessory);
registerAccessory(polkaUmbrellaAccessory);
registerAccessory(picnicSnackAccessory);
registerAccessory(limeWedgeAccessory);
registerAccessory(cushionTrainAccessory);
