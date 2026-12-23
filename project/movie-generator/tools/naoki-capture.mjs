// Capture movie Naoki per frame, pola sama dengan ido-parkour.mjs tapi tanpa
// Playwright: tool ini menyajikan repo lewat HTTP lokal, membuka Chrome
// headless, dan halaman (?capture) mem-POST tiap frame JPEG kembali ke sini.
// Dari root repo:
//   node project/movie-generator/tools/naoki-capture.mjs          # qaFrames saja
//   node project/movie-generator/tools/naoki-capture.mjs full     # semua frame
// Frame keluar ke $TEMP/naoki-imajinasi/<n>.jpg, lalu rangkai dengan ffmpeg:
//   ffmpeg -framerate 24 -start_number 1 -i $TEMP/naoki-imajinasi/%d.jpg \
//     -c:v libx264 -pix_fmt yuv420p -r 24 naoki-movie-proof-30s.mp4
import {createServer} from 'node:http';
import {createReadStream, existsSync, mkdirSync, statSync, writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {extname, resolve, sep} from 'node:path';

const rangeArg = process.argv.find((a) => /^\d+-\d+$/.test(a));
const full = process.argv.includes('full') || !!rangeArg;
const episode = process.argv.includes('episode');
const outDir = resolve(process.env.TEMP || '/tmp', episode ? 'naoki-episode-90' : 'naoki-imajinasi');
mkdirSync(outDir, {recursive: true});
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.css': 'text/css'};
let received = 0;
let finish;
const done = new Promise((r) => { finish = r; });

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname.startsWith('/frame/')) {
    const n = url.pathname.split('/')[2];
    if (!/^\d+$/.test(n)) {res.writeHead(400);res.end();return}
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      writeFileSync(resolve(outDir, `${n}.jpg`), Buffer.concat(chunks));
      received++;
      if (received % 48 === 0) console.log('frame', received);
      res.end('ok');
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/done') { res.end('ok'); finish(); return; }
  const path = resolve('.' + decodeURIComponent(url.pathname));
  if (!path.startsWith(resolve('.') + sep) || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404); res.end('Missing asset'); return;
  }
  res.writeHead(200, {'Content-Type': mime[extname(path)] || 'application/octet-stream'});
  createReadStream(path).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const chrome = process.env.CHROME || 'google-chrome';
const page = `http://127.0.0.1:${port}/project/movie-generator/naoki-imajinasi.html?capture${rangeArg ? '=' + rangeArg : full ? '=full' : ''}`;
console.log('capture', page, '->', outDir);
const proc = spawn(chrome, [
  '--headless=new', '--use-angle=d3d11', '--enable-unsafe-swiftshader',
  '--window-size=1280,800', `--user-data-dir=${outDir}/chrome-profile-${port}`, page,
].concat(episode ? ['--enable-logging=stderr'] : []).map(arg => episode && arg===page ? page+'&episode' : arg), {windowsHide:true,stdio: ['ignore', 'pipe', 'pipe']});
proc.stderr.on('data', (d) => { const s = String(d); if (/error|failed/i.test(s)) process.stderr.write(s.slice(0, 300)); });
const timeout = setTimeout(() => { console.error('TIMEOUT, frame diterima:', received); proc.kill('SIGKILL'); server.close(); process.exit(2); },
  full ? 30 * 60 * 1000 : 5 * 60 * 1000);
await done;
clearTimeout(timeout);
proc.kill('SIGKILL');
server.close();
console.log('selesai, frame diterima:', received, 'di', outDir);
