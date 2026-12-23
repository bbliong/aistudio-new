"""After node project/movie-generator/tools/naoki-capture.mjs episode full, run with numpy, Pillow and imageio-ffmpeg."""
import tempfile, subprocess, wave
from pathlib import Path
import numpy as np
from PIL import Image
from imageio_ffmpeg import get_ffmpeg_exe

root=Path(__file__).resolve().parents[1]
frames=Path(tempfile.gettempdir())/'naoki-episode-90'
rate=44100
mix=np.zeros(90*rate)
rng=np.random.default_rng(14)
def note(start,midi,dur,gain,slide=0,noise=0):
    i=round(start*rate)
    part=mix[i:i+round(dur*rate)]
    t=np.arange(len(part))/rate
    phase=2*np.pi*440*2**((midi-69)/12)*(t+slide*t*t/dur)
    env=np.minimum(1,t*250)*np.exp(-5*t/dur)
    part+=gain*env*(np.sin(phase)+.31*np.sin(phase*2.01)+noise*rng.normal(size=len(t)))
for bar,base in enumerate([60,65,67,60,67,65,60,65,67,60,69,65,67,60,60]*3):
    soft=31<=bar<36
    for beat,d in enumerate([0,4,7,12,9,7,4,7]):
        t=2*bar+beat/4
        if 63<=t<72 and beat%4:continue
        if t>=89.5:break
        if beat%2==0:note(t,base-12+(7 if beat==4 else 0),.56,.15)
        note(t,base+d+(5 if 15<=bar<30 else 0)+(12 if bar in (4,8,12,13) else 0),.51,.12 if not soft else .07)
        if not soft:note(t,33 if beat%4==0 else 87,.16 if beat%4==0 else .06,.09 if beat%4==0 else .018,-.3,1)
for t in [2,9,12,15,17,24,25,26,27]:
    for i,d in enumerate([0,4,7,12,16]):note(3*t+i*.054,76+d,.55,.15)
for t in [1.65,11.1,12.65,18.15,28.2,28.43,28.65]:note(3*t,52,.45,.29,-.4,.31)
for t in [17,18,20,28]:note(3*t,70,.51,.075,-.46,1.6)
for t in [89.58,89.67]:note(t,61,.088,.22,-.4,2)
note(89.72,88,.28,.17)
audio=frames/'score.wav'
with wave.open(str(audio),'wb') as f:
    f.setparams((1,2,rate,0,'NONE','NONE'))
    f.writeframes((np.tanh(mix*1.6)*30000).astype('<i2').tobytes())
sheet=Image.new('RGB',(1600,1080))
for i in range(30):
    with Image.open(frames/f'{90*i+46}.jpg') as shot:
        sheet.paste(shot.resize((320,180)),(320*(i%5),180*(i//5)))
sheet.save(root/'naoki-episode-90.jpg',quality=94)
assert all((frames/f'{i}.jpg').exists() for i in range(1,2701))
subprocess.run([get_ffmpeg_exe(),'-y','-loglevel','error','-framerate','30','-start_number','1','-i',str(frames/'%d.jpg'),'-i',str(audio),'-t','90','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',str(root/'naoki-episode-90.mp4')],check=True)
