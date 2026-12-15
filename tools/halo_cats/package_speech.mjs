// Bundle Three.js, the model and demo voice for offline playback via file://.
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const folder = "characters/popo/bicara";
const target = "out/mulut";
const dataUrl = async (path, type) => "data:"+type+";base64,"+(await readFile(path)).toString("base64");
const meta = JSON.parse(await readFile(folder+"/popo_bicara.json","utf8"));
meta.glb = await dataUrl(meta.glb.slice(1),"model/gltf-binary");
meta.outlineTexture = await dataUrl(meta.outlineTexture.slice(1),"image/png");
const sample = await dataUrl(folder+"/contoh.wav","audio/wav");
const {outputFiles} = await build({entryPoints:[folder+"/player.js"],bundle:true,write:false,
  format:"iife",minify:true,define:{"import.meta.url":"document.baseURI"}});
const page = await readFile(folder+"/index.html","utf8");
const inline = "globalThis.popoData="+JSON.stringify(meta)+";globalThis.popoSample="+JSON.stringify(sample)+";"+outputFiles[0].text;
const html = page.replace('<script type="module" src="./player.js"></script>',
  () => "<script>"+inline.replaceAll(/<\/script/gi,"<\\/script")+"</script>");
await mkdir(target,{recursive:true});
await writeFile(target+"/Popo_Bicara.html",html);
console.log(resolve(target,"Popo_Bicara.html"));
