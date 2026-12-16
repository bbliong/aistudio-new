#!/usr/bin/env python3
import json, os, subprocess, math
from PIL import Image, ImageDraw
ROOT=os.path.expanduser("~/project/aistudio-new-naoki-test")
OUT=os.path.join(ROOT,"motion-sets")
FRAMES="/tmp/motion-all/frames"
man=json.load(open(os.path.join(OUT,"manifest.json")))
os.makedirs(os.path.join(OUT,"clips"),exist_ok=True)
os.makedirs(os.path.join(OUT,"strips"),exist_ok=True)
os.makedirs(os.path.join(OUT,"contact-sheets"),exist_ok=True)

def checker(w,h,s=16):
    im=Image.new("RGB",(w,h),(255,255,255)); d=ImageDraw.Draw(im)
    for y in range(0,h,s):
        for x in range(0,w,s):
            if (x//s+y//s)%2: d.rectangle([x,y,x+s-1,y+s-1],fill=(205,205,205))
    return im

cats={}
for m in man["motions"]:
    start=int(math.ceil(m["start"]*man["fps"]+1-1e-6))
    files=[os.path.join(FRAMES,f"f{i:04d}.png") for i in range(start,start+m["frames"])]
    assert all(os.path.exists(f) for f in files), m["id"]
    # WebM alpha VP9
    webm=os.path.join(OUT,"clips",m["id"]+".webm")
    cmd=["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate",str(man["fps"]),
         "-start_number",str(start),"-i",os.path.join(FRAMES,"f%04d.png"),
         "-frames:v",str(m["frames"]),"-c:v","libvpx-vp9","-pix_fmt","yuva420p",
         "-b:v","0","-crf","32","-deadline","good","-cpu-used","4",webm]
    subprocess.run(cmd,check=True)
    m["webm"]=f"clips/{m['id']}.webm"; m["webmBytes"]=os.path.getsize(webm)
    # strip 6 frames on checkerboard
    idx=[round(i*(len(files)-1)/5) for i in range(6)]
    cellw,cellh=320,288
    strip=checker(cellw*6,cellh+34); d=ImageDraw.Draw(strip)
    d.text((8,8),f"{m['id']} · {m['title']} · {m['char']} · {m['dur']}s · {m['frames']}f @30fps",fill="black")
    for j,i in enumerate(idx):
        im=Image.open(files[i]).convert("RGBA"); im.thumbnail((cellw,cellh))
        strip.paste(im,(j*cellw+(cellw-im.width)//2,34+cellh-im.height),im)
        d.text((j*cellw+8,38),f"{i/man['fps']:.2f}s",fill="black")
    strip.save(os.path.join(OUT,"strips",m["id"]+".jpg"),quality=90)
    m["strip"]=f"strips/{m['id']}.jpg"
    cats.setdefault(m["cat"],[]).append(m)
    print(m["id"],m["webmBytes"])

# category contact sheets: our strips stacked; silhouette reference on top when available
for cat,ms in cats.items():
    refmap={"01-idle":"01-idle-hidup","04-sofa-tidur":"04-duduk-rebah-sofa","06-gestur":"06-gestur-dialog"}
    ref=os.path.join(OUT,"reference-masking",refmap.get(cat,cat)+".jpg")
    strips=[Image.open(os.path.join(OUT,m["strip"])) for m in ms]
    w=max(s.width for s in strips); h=sum(s.height for s in strips)+46
    ref_im=None
    if os.path.exists(ref):
        ref_im=Image.open(ref); ref_im.thumbnail((w,900)); h+=ref_im.height+34
    sheet=Image.new("RGB",(w,h),"white"); d=ImageDraw.Draw(sheet); y=8
    d.text((10,y),f"Motion set {cat} — karakter kita transparan (checkerboard) vs referensi masking siluet studi",fill="black"); y+=30
    if ref_im:
        d.text((10,y),"Referensi masking siluet Bluey (studi gerak saja, bukan aset produksi):",fill="black"); y+=22
        sheet.paste(ref_im,(0,y)); y+=ref_im.height+12
    for s in strips:
        sheet.paste(s,(0,y)); y+=s.height
    sheet.save(os.path.join(OUT,"contact-sheets",cat+".jpg"),quality=88)
    print("sheet",cat,sheet.size)

json.dump(man,open(os.path.join(OUT,"manifest.json"),"w"),indent=2,ensure_ascii=False)
# catalog
lines=["# Katalog Motion Set Transparan — karakter kita memerankan pola gerak Bluey","",
"Gerakan Bluey hanya acuan pola (timing, urutan tubuh, spacing) dan referensi masking siluet untuk studi internal. "
"Semua clip/strip di bawah diperankan rig modular karakter kita (Popo, Poncat, Belang, Bobol), tanpa background, "
"canvas 800x720, baseline kaki y=650, 30 fps. Format: WebM alpha (VP9 yuva420p) + strip PNG frame di checkerboard + scene JSON reproduksibel.",
"",f"Total: **{len(man['motions'])} gerakan**, {man['totalDuration']} detik render gabungan.",""]
for cat,ms in cats.items():
    lines += [f"## {cat} ({len(ms)} gerakan)","",
              f"Contact sheet: `contact-sheets/{cat}.jpg`" + (f" · referensi masking: `reference-masking/{ {'01-idle':'01-idle-hidup','04-sofa-tidur':'04-duduk-rebah-sofa','06-gestur':'06-gestur-dialog'}.get(cat,cat) }.jpg`" if os.path.exists(os.path.join(OUT,'reference-masking',{'01-idle':'01-idle-hidup','04-sofa-tidur':'04-duduk-rebah-sofa','06-gestur':'06-gestur-dialog'}.get(cat,cat)+'.jpg')) else " · referensi masking: belum ada frame sumber untuk kategori ini"),
              "","| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |","|---|---|---:|---:|---|---|---|"]
    for m in ms:
        lines.append(f"| {m['title']} (`{m['id']}`) | {m['char']} | {m['dur']}s | {m['frames']} | `{m['webm']}` | `{m['strip']}` | {m['note']} |")
    lines.append("")
lines += ["## Belum bisa / fitur engine kurang","",
"- Menguap, geli wajah, please-face: ekspresi `torso_yawn/ticklish/plead` belum ada; versi mengantuk/geli memakai halfblink/pose/shake.",
"- Shrug, tangan di pinggang, geleng, berpikir, ear-twitch: trigger belum ada.",
"- Squash-stretch per aktor, spin/limbo/quadruped, slow-mo per aktor: belum ada; bounce/berputar memakai jumps/path/view.",
"- Segmen ekor menyambung + occlusion sandaran untuk ekor dari persembunyian: belum ada.",
"- Rig modular penuh Naoki: belum ada; set ini memakai karakter binatang full-rig.",
"- Referensi masking siluet hanya untuk kategori dengan frame sumber tersedia (idle, sofa, wajah, gestur, sembunyi, kamera); jalan/lari, lompat, bermain belum ada strip frame episode.",
""]
open(os.path.join(OUT,"KATALOG.md"),"w").write("\n".join(lines))
print("catalog done")
