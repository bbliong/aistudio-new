import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
export const isMain = url => process.argv[1] && resolve(process.argv[1]) === fileURLToPath(url);

export function localFile(path, root = ROOT) {
  if (typeof path !== "string" || !path || /[:\\\0]/.test(path) || path.split("/").some(p => !p || p === "." || p === ".."))
    throw new Error(`Unsafe repository path: `+path);
  const base = realpathSync(root);
  const file = realpathSync(resolve(base, path));
  const rel = relative(base, file);
  if (isAbsolute(rel) || rel.startsWith("..")) throw new Error("Outside repository: "+path);
  return file;
}

export const readJson = path => JSON.parse(readFileSync(localFile(path), "utf8"));
export const roster = readJson("docs/animation-production/roster.json");

export function selectedCharacters(args) {
  if (!args.length) return roster.characters.filter(c => c.wave === "pilot");
  if (args.length === 1 && args[0] === "--all") return roster.characters;
  return [...new Set(args)].map(id => {
    const entry = roster.characters.find(c => c.id === id);
    if (!entry) throw new Error("Not in active roster: "+id);
    return entry;
  });
}

export function report(id, name, data) {
  const folder = resolve(ROOT, "production/reviews", id, "baseline");
  const dest = resolve(folder, name+".json");
  mkdirSync(folder, {recursive:true});
  const tmp = dest+"."+process.pid+".tmp";
  writeFileSync(tmp, JSON.stringify(data,null,2)+"\n");
  renameSync(tmp,dest);
  return relative(ROOT,dest);
}
