// Bundle Three.js, the model and demo voice for offline playback via file://.
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const folder = resolve(REPO_ROOT, "blender/characters/popo/bicara");
const target = resolve(REPO_ROOT, "out/mulut");
const resolveAsset = (urlPath) => resolve(REPO_ROOT, urlPath.replace(/^\/+/, ""));
const dataUrl = async (filePath, type) => "data:"+type+";base64,"+(await readFile(filePath)).toString("base64");
const meta = JSON.parse(await readFile(resolve(folder, "popo_bicara.json"),"utf8"));
meta.glb = await dataUrl(resolveAsset(meta.glb),"model/gltf-binary");
meta.outlineTexture = await dataUrl(resolveAsset(meta.outlineTexture),"image/png");
const sample = await dataUrl(resolve(folder, "contoh.wav"),"audio/wav");
const {outputFiles} = await build({
  entryPoints:[resolve(folder, "player.js")],
  bundle:true,
  write:false,
  format:"iife",
  minify:true,
  alias:{"/engine": resolve(REPO_ROOT, "rig-gambar/engine")},
  define:{"import.meta.url":"document.baseURI"},
});
const page = await readFile(resolve(folder, "index.html"),"utf8");
const inline = "globalThis.popoData="+JSON.stringify(meta)+";globalThis.popoSample="+JSON.stringify(sample)+";"+outputFiles[0].text;
const html = page.replace('<script type="module" src="./player.js"></script>',
  () => "<script>"+inline.replaceAll(/<\/script/gi,"<\\/script")+"</script>");
await mkdir(target,{recursive:true});
await writeFile(resolve(target, "Popo_Bicara.html"),html);
console.log(resolve(target,"Popo_Bicara.html"));
