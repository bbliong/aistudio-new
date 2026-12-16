// Move only the illustrated lower lip on composite heads. Build small patches in
// native sprite pixels so the muzzle outline and eye artwork keep their registration.
const patches = new WeakMap();

export function drawCompositeJaw(ctx, image, plan, region, opening) {
  const step = Math.round(Math.min(1, Math.max(0, opening)) * 16);
  if (step === 16) return;
  let variants = patches.get(image);
  if (!variants) patches.set(image, variants = new Map());
  const key = region.join(",") + "/" + step;
  let patch = variants.get(key);
  const w = image.naturalWidth || image.width;
  const h = image.naturalHeight || image.height;
  const [left, right, hinge, lip, chin] = region;
  const x = Math.round(left * w), y = Math.round(hinge * h);
  if (!patch) {
    patch = document.createElement("canvas");
    patch.width = Math.round(right * w) - x;
    patch.height = Math.round(chin * h) - y;
    const paint = patch.getContext("2d");
    const lipY = Math.round(lip * h) - y;
    for (let i = 0; i < patch.width; i++) {
      // Ease the vertical displacement to zero at the two mouth corners.
      const lateral = Math.min(1, i / (0.19 * patch.width), (patch.width - 1 - i) / (0.19 * patch.width));
      const lift = Math.round(lipY * 0.80 * (1 - step / 16) * lateral * lateral * (3 - 2 * lateral));
      const seam = lipY - lift;
      paint.drawImage(image, x + i, y, 1, lipY, i, 0, 1, seam);
      paint.drawImage(image, x + i, y + lipY, 1, patch.height - lipY, i, seam, 1, patch.height - seam);
    }
    variants.set(key, patch);
  }
  const sx = plan.drawW / w, sy = plan.drawH / h;
  ctx.drawImage(patch, plan.drawX + x * sx, plan.drawY + y * sy, patch.width * sx, patch.height * sy);
}
