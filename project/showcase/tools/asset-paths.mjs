import archivedCats from "../../../not_used/meshy-cats/manifest.json" with { type: "json" };
import { MESHY_CATS_ENABLED } from "../engine/showcase_catalog.js";

// Keep historical demos and rig checks usable locally. Do not copy these into dist.
const localCats = new Map(archivedCats.map(({ source, archived }) => [source, archived]));

// Public URLs are embedded in existing exports. Expose only these assets
// from the former project tree, keeping the rest of the archive private.
export const assetAliases = {
  "project/showcase/animations/halo_clips_all.glb": "blender/library/motion-library/showcase-sources/halo_clips_all.glb",
  "project/poc_bingo/characters": "archive/poc_bingo/characters",
  "project/poc_bingo/animations": "archive/poc_bingo/animations",
};

export function assetPath(rel) {
  // Local pilot viewer only. Never publish the candidate directory in dist.
  const current = /^project\/showcase\/pilot-profiles\/r002\/(naoki|ido|popo)\.(json|glb)$/.exec(rel);
  if (current) {
    const id = current[1];
    const model = id === "naoki" ? "naoki-senyum-ke-jahil-3d.glb" : id + "_showcase.glb";
    return "production/candidates/" + id + "/r002/" + (current[2] === "json" ? "profile.json" : model);
  }
  const pilot = /^project\/showcase\/pilot-profiles\/(naoki|ido|popo)\.json$/.exec(rel);
  if (pilot) return `production/candidates/${pilot[1]}/r001/profile.json`;
  if (rel === "project/showcase/pilot-profiles/naoki.glb")
    return "production/candidates/naoki/r001/naoki-senyum-ke-jahil-3d.glb";
  const pilotCat = /^project\/showcase\/pilot-profiles\/(ido|popo)\.glb$/.exec(rel);
  if (pilotCat) return `production/candidates/${pilotCat[1]}/r001/${pilotCat[1]}_showcase.glb`;
  if (!MESHY_CATS_ENABLED && localCats.has(rel)) return localCats.get(rel);
  if (Object.hasOwn(assetAliases, rel)) return assetAliases[rel];
  const legacy = /^project\/poc_bingo\/(characters|animations)\/([\w-]+\/)?[\w.-]+\.(glb|json|png|webp)$/i;
  if (legacy.test(rel)) return rel.replace(/^project\//, "archive/");
  return rel;
}
