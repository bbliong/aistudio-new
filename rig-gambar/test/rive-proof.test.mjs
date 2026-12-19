import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

test("rive proof: halaman terpisah + route, showcase utama utuh", () => {
  const page = fs.readFileSync(path.join(root, "rive-proof.html"), "utf8");
  assert.ok(page.includes("popo-proof.riv"));
  assert.ok(page.includes("vendor/rive/rive.js"), "runtime lazy-load");
  assert.ok(page.includes("requestIdleCallback"), "UI dulu, runtime menyusul");
  assert.ok(page.includes('vm.number("aksi")'), "input view model aksi");
  const serve = fs.readFileSync(path.join(root, "tools", "serve.mjs"), "utf8");
  assert.ok(serve.includes('"/rive-proof"'));
  assert.ok(serve.includes('".riv"'));
  const main = fs.readFileSync(path.join(root, "showcase-karakter.html"), "utf8");
  assert.ok(!main.includes("rive-proof"), "showcase utama tidak dicampur proof Rive");
});

test("rive proof: sumber RML 5 aksi + state machine PopoState", () => {
  const rml = fs.readFileSync(path.join(root, "rive", "popo-proof", "scene.rml"), "utf8");
  for (const name of ["Idle", "Melambai", "Presentasi", "Senang", "Kaget"]) {
    assert.ok(rml.includes(`name="${name}"`), `animasi ${name}`);
  }
  assert.ok(rml.includes('name="PopoState"'));
  assert.ok(rml.includes('name="aksi"'));
  assert.ok(fs.existsSync(path.join(root, "vendor", "rive", "rive.wasm")));
});
