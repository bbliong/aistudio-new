"""Assemble native-pixel stage crops from the 412 x 915 CDP captures."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).parent
FONT = Path('/usr/share/fonts/truetype/lato')
def face(size,weight='Bold'):
    return ImageFont.truetype(str(FONT / f'Lato-{weight}.ttf'),size)

def sheet(filename,title,subtitle,tiles,whole=False):
    width=412
    height=915 if whole else 310
    gap=18
    pad=34
    row=height+58
    n=3
    page=Image.new('RGB',(n*width+2*gap+pad*2,136+row*((len(tiles)+n-1)//n)+8),'#111b2d')
    draw=ImageDraw.Draw(page)
    draw.text((pad,23),title,font=face(39,'Heavy'),fill='#ffffff')
    draw.text((pad,78),subtitle,font=face(22,'Regular'),fill='#c2d1e3')
    draw.text((page.width-pad,32),'STUDIO.BBLIONG.IO    /    412 × 915',anchor='ra',fill='#7cdbef',font=face(18))
    for i,(item,label) in enumerate(tiles):
        image=Image.open(ROOT/f'live-412-{item}.png').convert('RGB')
        assert image.size==(412,915)
        x=pad+(i%n)*(gap+width)
        y=128+i//n*row
        page.paste(image if whole else image.crop((0,90,412,400)),(x,y))
        draw.text((x+1,y+height+10),label,fill='#f5f7fd',font=face(20))
    page.save(ROOT/(filename+'.png'))
    page.thumbnail((900,1500))
    page.save('/tmp/'+filename+'.jpg',quality=94)

sheet('live-comparison','Naoki bersama Cupi dan Popo','Tangkapan layar utuh  ·  Present pada F014  ·  Kamera close-up',
      [(item+'-closeup',item) for item in ['Cupi','Naoki','Popo']],True)
actions=[('8-present','08   Mempersembahkan'),('9-lompat','09   Lompat dan mendarat'),('16-menguap','16   Menggeliat dan menguap'),
 ('19-lari','19   Lari samping'),('34-tangan-tinggi','34   Mengayun tangan tinggi'),('35-merangkak','35   Dari jalan ke merangkak'),
 ('38-meja','38   Jongkok dan mengintip'),('48-buku','48   Melepas bacaan'),('51-ayun','51   Mengayun dengan dua tangan'),
 ('56-tertawa-bersama','56   Tertawa bersahutan'),('69-memohon','69   Memohon'),('dance','Dance   ·   192 frame'),
 ('bicara-a','Vokal A   ·   rahang terbuka'),('bicara-o','Vokal O   ·   bibir membulat'),('bicara-m','Konsonan M   ·   bibir menutup')]
sheet('live-motion','Naoki   /   Gerak dan bicara','Cuplikan panggung live  ·  11 gerakan katalog, Dance dan tiga viseme  ·  Properti dan partner diperagakan secara solo',
      [('Cupi-full','Cupi   ·   pembanding'),('Naoki-full','Naoki   ·   seluruh badan'),('Naoki-profil','Naoki   ·   profil')]+[('Naoki-'+k,v) for k,v in actions])
sheet('live-expressions','Naoki   /   Lima ekspresi ekstrem','Cuplikan panggung live  ·  Sebelum pada F009, puncak pada F026 dan pulih pada F047',
      [(f'Naoki-{k}-{u}',v+'   ·   '+phase) for k,v in [('laugh','Tertawa'),('cry','Menangis'),('angry','Marah'),('fear','Takut'),('shy','Malu')] for u,phase in [(.15,'Sebelum'),(.48,'Puncak'),(.87,'Pulih')]])
