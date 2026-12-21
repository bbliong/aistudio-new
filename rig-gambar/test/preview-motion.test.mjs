import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

// GLB dilayani max-age=86400 di URL tetap; tanpa ?v=<hash> build baru
// tertahan cache browser user. Manifest wajib membawa hash isi GLB yang
// cocok, dan halaman wajib memuatnya sebagai URL berversi.
test("manifest preview-motion membawa glbHash yang cocok dengan isi GLB", () => {
  for (const name of ["mesh2motion_manifest.json", "actorcore_manifest.json", "mixamo_manifest.json"]) {
    const manifest = JSON.parse(fs.readFileSync(
      path.join(REPO_ROOT, "project/showcase/animations", name), "utf8"));
    for (const [char, entry] of Object.entries(manifest)) {
      const glbPath = path.join(REPO_ROOT, entry.glb.replace(/^\/+/, ""));
      const hash = crypto.createHash("sha256")
        .update(fs.readFileSync(glbPath)).digest("hex").slice(0, 12);
      assert.equal(entry.glbHash, hash, );
    }
  }
});

test("halaman preview-motion memuat manifest no-cache dan GLB berversi", () => {
  const html = fs.readFileSync(
    path.join(REPO_ROOT, "rig-gambar/preview-motion.html"), "utf8");
  assert.match(html, /mesh2motion_manifest\.json", \{ cache: "no-cache" \}/);
  assert.match(html, /actorcore_manifest\.json", \{ cache: "no-cache" \}/);
  assert.match(html, /versionedGlb\(manifest\[charId\]\)/);
  assert.match(html, /versionedGlb\(acManifest\.naoki\)/);
  assert.doesNotMatch(html, /loadAnimationLibrary\(manifest\[charId\]\.glb\)/);
});
