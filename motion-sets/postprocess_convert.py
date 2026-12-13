#!/usr/bin/env python3
import json, os, subprocess, math
from PIL import Image, ImageDraw
ROOT=os.path.expanduser("~/project/aistudio-new-naoki-test")
OUT=os.path.join(ROOT,"motion-sets"); FRAMES="/tmp/motion-convert/frames"
man=json.load(open(os.path.join(OUT,"manifest.json")))
old=json.load(open("/tmp/manifest-old.json"))
oldmap={m["id"]:m for m in old["motions"]}
for m in man["motions"]:
    if m["id"] in oldmap:
        for k in ("webm","webmBytes","strip"):
            if k in oldmap[m["id"]]: m[k]=oldmap[m["id"]][k]

def checker(w,h,s=16):
    im=Image.new("RGB",(w,h),(255,255,255)); d=ImageDraw.Draw(im)
    for y in range(0,h,s):
        for x in range(0,w,s):
            if (x//s+y//s)%2: d.rectangle([x,y,x+s-1,y+s-1],fill=(205,205,205))
    return im

new=[m for m in man["motions"] if m["cat"]=="08-convert-prioritas"]
off=0.0
for m in new:
    start=int(math.ceil(off*30+1-1e-6)); off+=m["dur"]+1/30
    files=[os.path.join(FRAMES,f"f{i:04d}.png") for i in range(start,start+m["frames"])]
    assert all(os.path.exists(f) for f in files), m["id"]
    webm=os.path.join(OUT,"clips",m["id"]+".webm")
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-framerate","30",
      "-start_number",str(start),"-i",os.path.join(FRAMES,"f%04d.png"),
      "-frames:v",str(m["frames"]),"-c:v","libvpx-vp9","-pix_fmt","yuva420p",
      "-b:v","0","-crf","32","-deadline","good","-cpu-used","4",webm],check=True)
    m["webm"]=f"clips/{m['id']}.webm"; m["webmBytes"]=os.path.getsize(webm)
    idx=[round(i*(len(files)-1)/5) for i in range(6)]
    cellw,cellh=320,288
    strip=checker(cellw*6,cellh+34); d=ImageDraw.Draw(strip)
    d.text((8,8),f"{m['id']} · {m['title']} · {m['char']} · {m['dur']}s · {m['frames']}f @30fps",fill="black")
    for j,i in enumerate(idx):
        im=Image.open(files[i]).convert("RGBA"); im.thumbnail((cellw,cellh))
        strip.paste(im,(j*cellw+(cellw-im.width)//2,34+cellh-im.height),im)
        d.text((j*cellw+8,38),f"{i/30:.2f}s",fill="black")
    strip.save(os.path.join(OUT,"strips",m["id"]+".jpg"),quality=90)
    m["strip"]=f"strips/{m['id']}.jpg"; print(m["id"],m["webmBytes"])

strips=[Image.open(os.path.join(OUT,m["strip"])) for m in new]
w=max(s.width for s in strips); h=sum(s.height for s in strips)+46
sheet=Image.new("RGB",(w,h),"white"); d=ImageDraw.Draw(sheet)
d.text((10,8),"Motion set 08-convert-prioritas — 12 kandidat dari 286 frame referensi Bluey, diperankan karakter kita (checkerboard=transparan)",fill="black")
y=46
for s in strips: sheet.paste(s,(0,y)); y+=s.height
sheet.save(os.path.join(OUT,"contact-sheets","08-convert-prioritas.jpg"),quality=88)
print("sheet",sheet.size)
json.dump(man,open(os.path.join(OUT,"manifest.json"),"w"),indent=2,ensure_ascii=False)

# catalog: update total + append/replace section 08 before limitations
cat_path=os.path.join(OUT,"KATALOG.md"); txt=open(cat_path).read()
import re
txt=re.sub(r"Total: \*\*\d+ gerakan\*\*, [\d.]+ detik render gabungan\.",
           f"Total: **{len(man['motions'])} gerakan**, {man['totalDuration']} detik render gabungan.",txt)
sec=["## 08-convert-prioritas (12 gerakan)","","Contact sheet: `contact-sheets/08-convert-prioritas.jpg` · acuan: 286 frame referensi Bluey (katalog referensi terpisah) · scene gabungan: `scenes/_convert.json`","",
"| Gerakan | Karakter | Durasi | Frame | Clip alpha | Strip | Padanan engine |","|---|---|---:|---:|---|---|---|"]
for m in new:
    sec.append(f"| {m['title']} (`{m['id']}`) | {m['char']} | {m['dur']}s | {m['frames']} | `{m['webm']}` | `{m['strip']}` | {m['note']} |")
sec.append("")
sec="\n".join(sec)
if "## 08-convert-prioritas" in txt:
    txt=re.sub(r"## 08-convert-prioritas.*?(?=## Belum bisa)",sec+"\n",txt,flags=re.S)
else:
    txt=txt.replace("## Belum bisa",sec+"\n## Belum bisa")
txt=txt.replace("- Shrug, tangan di pinggang, geleng, berpikir, ear-twitch: trigger belum ada.",
"- Shrug, geleng, berpikir, ear-twitch: trigger belum ada. Tangan di pinggang SUDAH ada (`hands_on_hips`, batch convert).")
txt=txt.replace("- Squash-stretch per aktor, spin/limbo/quadruped, slow-mo per aktor: belum ada; bounce/berputar memakai jumps/path/view.",
"- Squash-stretch per aktor, spin/limbo, slow-mo per aktor: belum ada. Quadruped: pose merangkak full_pose + crossfade ke modular (transisi-berkaki-empat), belum rig berkaki empat berartikulasi penuh.")
open(cat_path,"w").write(txt)
print("catalog updated",len(man["motions"]))
