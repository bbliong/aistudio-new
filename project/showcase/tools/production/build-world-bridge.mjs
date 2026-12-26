import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entryFile = path.join(__dirname, "world-bridge-entry.ts");
const outFile = path.join(__dirname, "world-generator-core.js");

const result = await esbuild.build({
  entryPoints: [entryFile],
  outfile: outFile,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  external: ["three"],
  minifySyntax: true,
  sourcemap: false,
  logLevel: "info",
  banner: {
    js: "/* Auto-generated from project/world-generator via build-world-bridge.mjs — do not edit manually */",
  },
});

if (result.errors.length > 0) {
  process.exit(1);
}

const stat = fs.statSync(outFile);
const mod = await import(`./world-generator-core.js?t=${Date.now()}`);
const roomCount = mod.FULL3D_SUPPORTED_ROOM_IDS?.length ?? 0;
const landmarkCount = mod.TOWN3D_LANDMARKS?.length ?? 0;
console.log(
  `Built ${path.basename(outFile)} (${(stat.size / 1024).toFixed(1)} KB) · ${roomCount} rooms · ${landmarkCount} town landmarks`,
);
