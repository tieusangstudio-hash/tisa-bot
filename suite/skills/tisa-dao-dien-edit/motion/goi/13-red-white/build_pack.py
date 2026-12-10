"""Build distribution assets, all 18 previews, alpha overlays, and audio mappings."""
import json,math,random,wave,struct,subprocess
from pathlib import Path
from engine import ROOT,TEMPLATES,THEME,background,frame,render,run,ffmpeg,Canvas
from PIL import Image,ImageDraw

def resources():
    a=ROOT/'assets';selected=a/'sfx/selected';selected.mkdir(exist_ok=True)
    mapping={'click-soft':'kenney-interface/click_001.ogg','click-bright':'kenney-interface/click_003.ogg','tick':'kenney-interface/tick_001.ogg','confirm':'kenney-interface/confirmation_001.ogg','pop':'kenney-interface/pluck_001.ogg','slide':'kenney-interface/scroll_001.ogg','open':'kenney-interface/open_001.ogg','switch':'kenney-interface/switch_001.ogg','impact-soft':'kenney-impact/impactSoft_medium_000.ogg','impact-light':'kenney-impact/impactGeneric_light_000.ogg','bell':'kenney-impact/impactBell_heavy_000.ogg','drop':'kenney-interface/drop_001.ogg'}
    sources=[]
    for key,src in mapping.items():
        dst=selected/(key+'.wav');run([ffmpeg(),'-v','error','-y','-i',a/'sfx'/src,'-ac','1','-ar','48000','-c:a','pcm_s16le','-af','volume=0.6',dst]);sources.append({'id':key,'file':str(dst.relative_to(ROOT)),'derived_from':'assets/sfx/'+src,'license':'CC0-1.0'})
    for key,duration,kind in [('whoosh-short',.35,'whoosh'),('whoosh-long',.7,'whoosh'),('whoosh-reverse',.45,'reverse'),('riser',.9,'riser'),('bass-hit',.30,'bass'),('soft-pop',.16,'pop')]:
        random.seed(42);sr=48000;noise=0;vals=[]
        for i in range(round(sr*duration)):
            t=i/sr;q=t/duration;noise=.78*noise+.22*random.uniform(-1,1)
            env=math.sin(math.pi*q)**2
            if kind in ['whoosh','reverse','riser']:
                env=env*(q if kind=='riser' else 1);v=noise*env*.55
            elif kind=='bass':v=math.sin(2*math.pi*(100*t-80*t*t))*math.exp(-t*18)*.36
            else:v=math.sin(2*math.pi*(750*t-1800*t*t))*math.exp(-t*32)*.22
            vals.append(v)
        if kind=='reverse':vals=vals[::-1]
        dst=selected/(key+'.wav')
        with wave.open(str(dst),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(b''.join(struct.pack('<h',round(max(-.95,min(.95,v))*32767)) for v in vals))
        sources.append({'id':key,'file':str(dst.relative_to(ROOT)),'origin':'original procedural synthesis; no third-party samples','license':'CC0-1.0'})
    (ROOT/'sfx-map.json').write_text(json.dumps(sources,ensure_ascii=False,indent=2))
    for variant in ['paper','grid','dark']:
        im=background(1080,1920,variant);im.save(a/'backgrounds'/f'{variant}-1080x1920.png')
        landscape=background(1920,1080,variant);landscape.save(a/'backgrounds'/f'{variant}-1920x1080.png')
    for kind in ['phone','headphones','save','play','check']:
        c=Canvas(1080,1080,1,3);c.icon(kind,y=.5,size=600);c.im.save(a/'icons'/f'{kind}-red.png')
    (ROOT/'licenses/generated-assets.txt').write_text('TISA red-white graphics, icons, procedural backgrounds and six procedural SFX were created for this kit. Original generated assets are provided under CC0-1.0 for reuse and redistribution. Third-party fonts remain OFL-1.1 and Kenney sounds remain CC0-1.0; preserve their attached notices. The Facebook reference footage is not included in this kit.\n')
    catalog=[{'id':r[0],'name':r[1],'type':r[2],'transparent_overlay':r[3],'defaults':r[4],'duration':3,'fps':30,'preview':'renders/'+r[0]+'.mp4','editable_source':'engine.py','sfx':'whoosh-short' if r[0] in ['M06','M17'] else ('impact-soft' if r[0] in ['M03','M11'] else 'tick')} for r in TEMPLATES]
    (ROOT/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2))

def previews(width=720):
    out=ROOT/'renders';out.mkdir(exist_ok=True);thumbs=ROOT/'thumbnails';thumbs.mkdir(exist_ok=True)
    for row in TEMPLATES:
        mid,name,kind,alpha,props=row
        print('Render',mid,name,flush=True)
        render(mid,out/(mid+'.mp4'),duration=3,width=width)
        frame(mid,1.1,3,width,round(width*16/9),transparent=False).convert('RGB').save(thumbs/(mid+'.jpg'))
        if alpha or mid=='M15':render(mid,out/(mid+'-alpha.mov'),duration=3,width=width,alpha=True)
    # PNG stream montage: no reliance on installed desktop fonts.
    cellw=240;cellh=round(cellw*16/9)+55;sheet=Image.new('RGB',(cellw*6,cellh*3),'#F4F0EA');d=ImageDraw.Draw(sheet)
    from engine import font
    for i,row in enumerate(TEMPLATES):
        im=Image.open(thumbs/(row[0]+'.jpg')).resize((cellw,cellh-55));x=(i%6)*cellw;y=(i//6)*cellh;sheet.paste(im,(x,y));d.text((x+10,y+cellh-43),row[0]+' • '+row[1],font=font(14,'regular'),fill=THEME['ink'])
    sheet.save(ROOT/'catalog-preview.jpg')
    files=sorted(out.glob('M[0-9][0-9].mp4'));listfile=out/'concat.txt';listfile.write_text(''.join("file '"+f.name+"'\n" for f in files))
    raw=out/'showreel-silent.mp4';run([ffmpeg(),'-v','error','-y','-f','concat','-safe','0','-i',listfile,'-c','copy',raw])
    # Build original sound bed from selected event cues; no music/voice copied.
    sr=48000;mix=[0.0]*(54*sr)
    for i,row in enumerate(TEMPLATES):
        key='whoosh-short' if row[0] in ['M06','M17'] else ('impact-soft' if row[0] in ['M03','M11'] else 'tick')
        f=wave.open(str(ROOT/'assets/sfx/selected'/(key+'.wav')));v=struct.unpack('<'+'h'*f.getnframes(),f.readframes(f.getnframes()));f.close();start=round((i*3+.12)*sr)
        for k,n in enumerate(v):
            if start+k<len(mix):mix[start+k]+=n*.55
    snd=out/'showreel-sfx.wav'
    with wave.open(str(snd),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes(b''.join(struct.pack('<h',round(max(-31000,min(31000,n)))) for n in mix))
    run([ffmpeg(),'-v','error','-y','-i',raw,'-i',snd,'-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',out/'TISA-18-MOTION-SHOWREEL.mp4'])
    print('All 18 previews and alpha overlays complete.',flush=True)

if __name__=='__main__':resources();previews()
