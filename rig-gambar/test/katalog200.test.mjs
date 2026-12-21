import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { motionSceneSvg } from "../engine/motion_svg.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..");
const ANIM = path.join(REPO_ROOT, "project/showcase", "animations");

function glbAnimations(file) {
  const buf = fs.readFileSync(file);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString("utf8"));
  const targets = new Set();
  for (const anim of gltf.animations || []) {
    for (const ch of anim.channels) {
      targets.add(gltf.nodes[ch.target.node]?.name);
    }
  }
  return { names: (gltf.animations || []).map((a) => a.name), targets };
}

test("katalog200 manifest: Popo A/C/D 150 + Naoki B/D 100, nama unik", () => {
  const mf = JSON.parse(fs.readFileSync(path.join(ANIM, "katalog200_manifest.json"), "utf8"));
  assert.equal(mf.totalClips, 250);
  const counts = {};
  const names = new Set();
  for (const [char, data] of Object.entries(mf.characters)) {
    for (const clip of data.clips) {
      counts[`${char}-${clip.category}`] = (counts[`${char}-${clip.category}`] || 0) + 1;
      assert.ok(!names.has(clip.action), `duplikat ${clip.action}`);
      names.add(clip.action);
      assert.ok(clip.title && clip.description, `judul/deskripsi kosong ${clip.action}`);
      assert.ok(clip.length >= 48 && clip.length <= 72, `durasi ${clip.action}`);
    }
  }
  assert.deepEqual(counts, {
    "popo-A": 50, "popo-C": 50, "popo-D": 50, "naoki-B": 50, "naoki-D": 50,
  });
});

test("katalog200 GLB: klip cocok manifest, Naoki tanpa target tulang jari", () => {
  const mf = JSON.parse(fs.readFileSync(path.join(ANIM, "katalog200_manifest.json"), "utf8"));
  for (const [char, data] of Object.entries(mf.characters)) {
    // Satu GLB per kategori (lazy-load): gabungannya harus persis manifest.
    assert.deepEqual(Object.keys(data.glbByCategory).sort(), [...data.categories].sort());
    const allNames = new Set();
    for (const [cat, url] of Object.entries(data.glbByCategory)) {
      const glb = glbAnimations(path.join(REPO_ROOT, url.replace(/^\//, "")));
      assert.equal(glb.names.length, 50, `${char} ${cat}`);
      for (const n of glb.names) allNames.add(n);
      if (char === "naoki") {
        assert.ok(![...glb.targets].some((t) => t?.startsWith("Finger")),
          "GLB Naoki live tidak punya tulang jari");
      }
    }
    assert.deepEqual(allNames, new Set(data.clips.map((c) => c.action)), char);
  }
});

test("katalog200 sidecar wajah/tangan Popo+Naoki, ekspresi D bermata/alis", () => {
  const mf = JSON.parse(fs.readFileSync(path.join(ANIM, "katalog200_manifest.json"), "utf8"));
  for (const [char, total] of [["popo", 150], ["naoki", 100]]) {
    const face = JSON.parse(fs.readFileSync(path.join(ANIM, `katalog200_${char}_face.json`), "utf8"));
    const hands = JSON.parse(fs.readFileSync(path.join(ANIM, `katalog200_${char}_hands.json`), "utf8"));
    assert.equal(Object.keys(face.clips).length, total, `${char} face clips`);
    assert.equal(Object.keys(hands.clips).length, total, `${char} hand clips`);
    const clips = mf.characters[char].clips;
    const byCode = Object.fromEntries(clips.map((c) => [c.code, c]));
    const semMax = (code, key) => Math.max(0, ...(face.clips[byCode[code].action]?.sem?.[key] || [0]));
    const mouthMax = (code, key) => Math.max(0, ...(face.clips[byCode[code].action]?.mouth?.[key] || [0]));
    // Ekspresi harus main di wajah, bukan hanya gerakan badan:
    assert.ok(mouthMax("D02", "Grin") > 0.7 && semMax("D02", "SmileEyes") > 0.5, `${char} D02 grin+mata senyum`);
    assert.ok(mouthMax("D04", "Laugh") > 0.7 && semMax("D04", "BlinkL") > 0.7, `${char} D04 tertawa mata pejam`);
    assert.ok(semMax("D08", "BrowHappy") > 0.7 && mouthMax("D08", "Mouth O") > 0.7, `${char} D08 kagum alis naik`);
    assert.ok(semMax("D18", "Tears") > 0.7 && semMax("D18", "MoodCry") > 0.7, `${char} D18 menangis air mata`);
    assert.ok(semMax("D22", "BrowMad") > 0.7 && mouthMax("D22", "Snarl") > 0.7, `${char} D22 marah alis+snarl`);
    assert.ok(semMax("D27", "LidL") > 0.7, `${char} D27 mengantuk kelopak turun`);
    assert.ok(semMax("D50", "BlinkL") > 0.7 && semMax("D50", "BlinkR") < 0.3, `${char} D50 kedip sebelah`);
    // Semua D punya kanal semantik wajah:
    for (const clip of clips.filter((c) => c.category === "D")) {
      assert.ok(Object.keys(face.clips[clip.action]?.sem || {}).length >= 3,
        `${char} ${clip.code} kanal semantik wajah`);
      assert.ok(Object.keys(face.clips[clip.action]?.mouth || {}).length >= 1,
        `${char} ${clip.code} morph mulut`);
    }
  }
  // Properti manifest: kind+anchor untuk preview
  const withProp = Object.values(mf.characters).flatMap((d) => d.clips)
    .filter((c) => c.requiresProp);
  assert.ok(withProp.length > 80, `klip berproperti ${withProp.length}`);
  for (const clip of withProp) {
    assert.ok(clip.propKind && clip.propAnchor, `${clip.action} prop kind/anchor`);
  }
  const svgs = new Set();
  for (const data of Object.values(mf.characters)) {
    for (const clip of data.clips) {
      const svg = motionSceneSvg(clip);
      assert.ok(svg.includes("<svg"), clip.action);
      svgs.add(svg);
    }
  }
  assert.ok(svgs.size >= 100, `kombinasi SVG unik ${svgs.size}`);
});

test("halaman preview terpisah + route /katalog200, showcase utama utuh", () => {
  const page = fs.readFileSync(path.join(__dirname, "..", "katalog200.html"), "utf8");
  assert.ok(page.includes("katalog200_manifest.json"));
  assert.ok(page.includes("Pilih Gerakan"));
  assert.ok(page.includes("setOutlineWidth(1.5)"));
  assert.ok(page.includes("steppedFps: 0"));
  assert.ok(page.includes("glbByCategory"), "lazy-load per kategori");
  assert.ok(page.includes("setCatalogFace"), "wajah diterapkan sebelum setTime");
  assert.ok(page.includes("katalog200_${charId}_face.json"), "sidecar wajah kedua karakter");
  assert.ok(!page.includes('activeChar !== "popo"'), "ekspresi Naoki tidak dilewati");
  assert.ok(!page.includes("katalog200_popo.glb"), "tidak memuat GLB gabungan besar");
  assert.ok(page.includes("1000 / 24"), "render loop dibatasi 24fps");
  const serve = fs.readFileSync(path.join(__dirname, "..", "tools", "serve.mjs"), "utf8");
  assert.ok(serve.includes('"/katalog200"'));
  const main = fs.readFileSync(path.join(__dirname, "..", "showcase-karakter.html"), "utf8");
  assert.ok(!main.includes("katalog200"), "showcase utama tidak dicampur K200");
});

test("katalog200 ringan: UI dulu, Three.js dynamic import, kartu batch", () => {
  const page = fs.readFileSync(path.join(__dirname, "..", "katalog200.html"), "utf8");
  assert.ok(!page.includes('import { createThree2DStage }'), "stage tidak diimpor statis");
  assert.ok(page.includes('import("./engine/three_2d_stage.js'), "stage dynamic import");
  assert.ok(page.includes("requestIdleCallback"), "preview dimuat saat idle");
  assert.ok(page.includes("appendBatch") && page.includes("IntersectionObserver"),
    "kartu dirender per batch");
  assert.ok(page.includes("content-visibility:auto"), "kartu di luar layar dilewati render");
  const serve = fs.readFileSync(path.join(__dirname, "..", "tools", "serve.mjs"), "utf8");
  assert.ok(serve.includes("gzipCache"), "gzip di-cache, tidak gzipSync per request");
  assert.ok(serve.includes("if-none-match"), "ETag 304");
});

test("ukuran preview katalog200 sama dengan showcase utama", () => {
  const page = fs.readFileSync(path.join(__dirname, "..", "katalog200.html"), "utf8");
  const main = fs.readFileSync(path.join(__dirname, "..", "showcase-karakter.html"), "utf8");
  for (const rule of ["aspect-ratio:16/10; max-height:62vh",
                      "aspect-ratio:4/3.4; max-height:72vh",
                      "aspect-ratio:4/3.1; max-height:52vh",
                      "max-width:1180px"]) {
    assert.ok(main.includes(rule), `showcase utama: ${rule}`);
    assert.ok(page.includes(rule), `katalog200 sama: ${rule}`);
  }
});
