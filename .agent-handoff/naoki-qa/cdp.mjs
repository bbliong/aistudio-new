import { spawn } from "node:child_process";
import fs from "node:fs";

const baseUrl = process.argv[2] || "https://studio.bbliong.io";
const outPrefix = process.argv[3] || ".agent-handoff/naoki-qa/live-412";
const port = Number(process.argv[4] || 9345);

const chrome = spawn("/usr/bin/google-chrome", [
  "--headless=new", "--no-sandbox", "--disable-dev-shm-usage",
  `--user-data-dir=/dev/shm/nk/profile-${port}`, "--disable-background-networking",
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
  `--remote-debugging-port=${port}`,
  "--window-size=412,915", "about:blank",
], { stdio: "ignore" });

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitChrome() {
  for (let i = 0; i < 30; i++) {
    try {
      const arr = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = arr.find((t) => t.type === "page");
      if (page) return page;
    } catch {}
    await pause(300);
  }
  throw new Error("Chrome CDP timeout");
}

try {
  const page = await waitChrome();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener("open", res, { once: true }); ws.addEventListener("error", rej, { once: true }); });
  let seq = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener("message", ({ data }) => {
    const m = JSON.parse(data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
      events.push("CONSOLE_ERR " + (m.params.args || []).map(a => a.value ?? a.description ?? "").join(" "));
    }
    if (m.method === "Runtime.exceptionThrown") {
      events.push("EXCEPTION " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    }
    if (m.method === "Network.responseReceived" && m.params.response.status >= 400) {
      events.push("HTTP " + m.params.response.status + " " + m.params.response.url);
    }
  });
  const call = (method, params = {}) => new Promise((resolve) => {
    const id = ++seq; pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  await call("Runtime.enable");
  await call("Network.enable");
  await call("Page.enable");

  await call("Network.setCacheDisabled", { cacheDisabled: true });
  const evaluate = async (expression) => {
    const m = await call("Runtime.evaluate", {expression, returnByValue:true});
    if (m.error || m.result.exceptionDetails) throw Error(JSON.stringify(m));
    return m.result.result.value;
  };
  ws.addEventListener("message", ({data})=>{
    const m=JSON.parse(data);
    if(m.method==="Network.responseReceived" && /_showcase\.glb/.test(m.params.response.url)) console.log(m.params.response.status,m.params.response.url);
  });
  await call("Emulation.setTouchEmulationEnabled",{enabled:true});
  await call("Emulation.setDeviceMetricsOverride", {width:412,height:915,deviceScaleFactor:1,mobile:true});
  await call("Page.navigate", {url:baseUrl+"/"});
  async function select(name) {
    if(name!=="Popo"||await evaluate("!!document.querySelector('.char-chip.active') && !document.querySelector('.char-chip.active').textContent.includes('Popo')")) await evaluate(`[...document.querySelectorAll(".char-chip")].find(el=>el.textContent.includes("${name}")).click()`);
    for(let i=0;i<90;i++) {
      if(await evaluate(`document.querySelector('#hudCharName')?.textContent.startsWith("${name} —") && !document.querySelector('#loadingMask').classList.contains('show')`)) break;
      if(events.length || i===89)throw Error(name+JSON.stringify(events)+await evaluate("document.querySelector('#loadingMask')?.textContent"));
      await pause(300)
    }
    console.log(await evaluate("document.querySelector('#hudCharSub').textContent"))
  }
  async function snap(name,wait=240){
    await pause(wait);
    const info=await evaluate(`[location.href,innerWidth,document.querySelector('#hudCharName').textContent,document.querySelector('#timeLabel').textContent,document.querySelector('#hudPhase').textContent,document.querySelector('#chkOnTwos').checked,document.querySelector('#rngOutline').value]`);
    if(info[1]!==412||info[5]||info[6]!=="1.5")throw Error(JSON.stringify(info));
    const shot = await call("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(outPrefix+"-"+name+".png",Buffer.from(shot.result.data,"base64"));
    console.log(name,info.join(" | "),events)
  }
  const set=(id,n)=>evaluate(`{let e=document.getElementById('${id}');e.value=${n};e.dispatchEvent(new Event('input'))}`);
  const click=selector=>evaluate(`document.querySelector('${selector}').click()`);
  const camera=mode=>click('[data-cam="'+mode+'"]');
  const clip=async(i,u)=>{await click('#clipList .clip-item:nth-child('+i+')');await set('scrubber',u)};
  for (const name of ["Popo", "Cupi", "Naoki"]) {
    await select(name);
    await set('scrubber',12);
    await camera('full');await snap(name+'-full',460);
    await camera('closeup');await snap(name+'-closeup',460);
  }
  await set('rngYaw',95);await snap('Naoki-profil');
  await set('rngYaw',0);await camera('full');
  for(const [id,u,label] of [[8,12,"present"],[9,53,"lompat"],[19,48,"lari"],[35,86,"merangkak"],[16,50,"menguap"],[38,54,"meja"],[48,35,"buku"],[51,42,"ayun"],[56,58,"tertawa-bersama"],[69,54,"memohon"],[34,44,"tangan-tinggi"]]) {
    await evaluate(`document.querySelector('#clipList .clip-item:nth-child(${id})').click()`);
    const first=await evaluate('document.querySelector("#timeLabel").textContent');await pause(580);
    let second=first;
    for (let n=0;n<25 && second.slice(0,4)===first.slice(0,4);n++){
      await pause(160);
      second=await evaluate('document.querySelector("#timeLabel").textContent');
    }
    if(second===first) throw Error('No playback '+id);
    console.log("Playback",id,first,"=>",second);
    await set('scrubber',u);await snap('Naoki-'+id+'-'+label,380);
  }
  await camera('closeup');await click('[data-tab="extreme"]');
  for(const mood of ["laugh","cry","angry","fear","shy"]){
    await click('[data-ex="'+mood+'"]');
    for(const u of [0.15,0.48,0.87]) {
      await click('[data-phase="'+u+'"]');await snap('Naoki-'+mood+'-'+u,360)
    }
  }
  await click('#btnExtremeStop');
  await click('[data-tab="speech"]');
  for(const letter of ['a','o','m']) {
    await evaluate(`document.getElementById('speechInput').value='${letter.repeat(24)+'...!'}';document.getElementById('btnSpeak').click()`);
    await snap('Naoki-bicara-'+letter,610);
    await click('#btnStopSpeak');
  }
  await evaluate("document.getElementById('speechInput').value='Halo Cupi, ayo main bersama Naoki!';document.getElementById('btnSpeak').click()");
  await snap('Naoki-sapaan',720);
  await click('#btnStopSpeak');
  await click('[data-tab="motions"]');await camera('full');
  await click('#btnDance192');
  for(let i=0;i<100;i++){if(await evaluate('!document.querySelector("#loadingMask").classList.contains("show")'))break;await pause(200)}
  await set('scrubber',35);await snap('Naoki-dance');
  await clip(8,12);await snap('Naoki-kembali-present');
  console.log("Errors:",events);
  if(events.length) process.exitCode=1;
  ws.close();
} finally { chrome.kill("SIGTERM"); }
