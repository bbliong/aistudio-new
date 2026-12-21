import fs from "node:fs";
import { read, skeleton } from "./glb.mjs";

const json = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const manifest = (id) => json("project/showcase/animations/" + id + "_manifest.json");
const title = (id) => id.replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase());

// Each yield owns one sampled skeleton. Do not merge by display name:
// animal walk and human walk have different source motion and timing.
export function* library() {
  const halo = manifest("halo_clips");
  const k200 = manifest("katalog200").characters;
  const mix = "blender/characters/ido/mixamo/";
  const m2m = manifest("mesh2motion");
  const catalog = "blender/library/motion-library/mesh2motion/";
  const named = (file, group, rows, options = {}) => {
    const source = read(file);
    const rig = skeleton(source);
    const entries = source.doc.animations.filter((a) => !options.only || a.name === options.only);
    if (!entries.length) throw Error("No actions: " + file);
    return entries.map((animation) => {
      const entry = rows.find((c) => c.action === animation.name);
      if (!entry) throw Error(file + " missing " + animation.name);
      const name = (options.prefix || "") + animation.name;
      return {
        rig,
        animation,
        name,
        species: options.species,
        face: options.faces?.[animation.name],
        info: {
          group,
          title: entry.title || entry.label || title(entry.clip),
          source: animation.name,
          category: entry.categoryLabel || entry.category || entry.pack || entry.pose || "",
          prop: entry.requiresProp || undefined,
          partner: entry.requiresPartner || undefined,
        },
      };
    });
  };
  const pack = (meta, group, options) => named(meta.glb.slice(1), group, meta.clips, options);
  yield* named(mix + "ido_mixamo.glb", "Mixamo · Ido", json(mix + "gallery.json").clips);
  yield* pack(manifest("mixamo").naoki, "Mixamo · Naoki");
  yield* named(halo.glb.slice(1), "Halo", [...halo.catalog, ...halo.extreme]);
  for (const [id, only] of [
    ["ido", "AN_Ido_Expressive_Baked"],
    ["naoki", "AN_Naoki_Expressive_192f"],
  ]) {
    const file = id === "ido"
      ? "project/poc_bingo/animations/ido_2d_anims.glb"
      : "shared/archive/characters/naoki/naoki_final.glb";
    yield* named(
      file,
      "Dance 192f",
      [{ action: only, title: title(id) + " · Dance 192f" }],
      { only },
    );
  }
  yield* pack(manifest("actorcore").naoki, "ActorCore");
  for (const [person, record] of Object.entries(k200)) {
    const faces = json("project/showcase/animations/katalog200_" + person + "_face.json").clips;
    for (const letter of record.categories) {
      const file = "project/showcase/animations/katalog200_" + person + "_" + letter.toLowerCase() + ".glb";
      yield* named(file, "K200 · " + letter + " · " + title(person), record.clips, { faces });
    }
  }
  yield* pack(m2m.popo, "Mesh2Motion · Fox", { prefix: "Fox_" });
  yield* pack(m2m.naoki, "Mesh2Motion · Human");
  for (const { file } of json(catalog + "catalog.json")) {
    if (!file.includes("/animations/") || file.endsWith("/rest-pose.glb")) continue;
    const [species, , filename] = file.split("/");
    const key = filename.slice(0, -4);
    const existing = { human: m2m.naoki, fox: m2m.popo }[species];
    if (existing?.clips.some((c) => c.clip === key)) continue;
    const asset = read(catalog + file);
    const rig = skeleton(asset);
    for (const animation of asset.doc.animations) {
      yield {
        rig,
        animation,
        name: "M2M_" + species + "_" + key,
        species,
        info: { group: "Mesh2Motion · " + title(species), title: title(key), source: file },
      };
    }
  }
}
