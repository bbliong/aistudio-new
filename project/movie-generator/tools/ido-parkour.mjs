// From repository root: node project/movie-generator/tools/ido-parkour.mjs [full]
import {createRequire} from 'node:module'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {assetPath} from '../../showcase/tools/asset-paths.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage()
p.on('pageerror',e=>console.log(e.message))
p.on('console',m=>console.log(m.text().slice(0,240)))
await p.route('**/*',async route=>{
 const path=resolve(assetPath(new URL(route.request().url()).pathname.slice(1)))
 if(!path.startsWith(resolve('.')+sep))return route.abort()
 if(!existsSync(path))return route.fulfill({status:404,body:'Missing asset'})
 return route.fulfill({path})
})
const theme=['castle','forest'].find(name=>process.argv.includes(name))
const poncat=process.argv.includes('poncat')
const id=theme||process.argv.includes('rooftops')?'ido-rooftops':'ido-parkour'
await p.goto('http://render.local/project/movie-generator/'+id+'.html?capture'+(theme?'&'+theme:'')+(poncat?'&poncat':''))
await p.waitForFunction(()=>window.drawFrame,undefined,{timeout:45000})
const shot=JSON.parse(readFileSync('project/movie-generator/scenes/three/'+id+'.json'))
if(theme==='castle')Object.assign(shot,await p.evaluate(()=>window.parkourCapture))
const dir=process.env.TEMP+'/'+(theme?(poncat?'poncat-':'ido-')+theme:id)+'/'
mkdirSync(dir,{recursive:true})
for(const n of process.argv.includes('full')?Array.from({length:shot.frameCount},(_,i)=>i+1):shot.qaFrames){
 const data=await p.evaluate(n=>{window.drawFrame(n);return document.querySelector('canvas').toDataURL('image/jpeg',.97).split(',')[1]},n)
 writeFileSync(dir+n+'.jpg',Buffer.from(data,'base64'))
 if(n%24===0)console.log(n)
}
}finally{await browser.close()}
