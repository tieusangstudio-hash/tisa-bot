#!/usr/bin/env python3
"""Source-preserving timeline renderer, local or cloud. Plans use seconds."""
import argparse,json,math,shutil,tempfile
from pathlib import Path
from PIL import Image
from engine import ROOT,TEMPLATES,ffmpeg,run,probe,frame,encode_frames

def asset(path,base):
    p=Path(path).expanduser();return p.resolve() if p.is_absolute() else (base/p).resolve()

def validate(plan,base):
    source=asset(plan['source'],base)
    if not source.is_file():raise ValueError('Source does not exist: '+str(source))
    info=probe(source);length=float(info['format']['duration']);ids={r[0] for r in TEMPLATES}
    if not plan.get('clips'):raise ValueError('Plan needs clips')
    for i,c in enumerate(plan['clips']):
        start,end=float(c['start']),float(c['end']);dur=end-start
        if not (0<=start<end<=length+.04):raise ValueError(f'Clip {i}: invalid source interval')
        for event in c.get('graphics',[]):
            if event.get('template') not in ids:raise ValueError('Unknown graphic template')
            if not (0<=float(event['start'])<float(event['end'])<=dur+.01):raise ValueError(f'Clip {i}: graphics outside clip')
        for key in ['broll','pip']:
            if key in c:
                f=asset(c[key]['path'],base)
                if not f.is_file():raise ValueError('Missing '+key+': '+str(f))
                if key=='pip' and c[key].get('alpha',True):
                    pixels=[s.get('pix_fmt','') for s in probe(f).get('streams',[]) if s.get('codec_type')=='video']
                    if not any(x.startswith(('rgba','bgra','argb','abgr','yuva','gbrap')) for x in pixels):
                        raise ValueError('PiP alpha requested but file is not an alpha video. Supply cutout MOV or explicitly set alpha=false for a rectangular inset.')
        for s in c.get('sfx',[]):
            if not (0<=s['time']<dur):raise ValueError('SFX time outside clip')
            if not (ROOT/'assets/sfx/selected'/(s['id']+'.wav')).is_file():raise ValueError('Unknown SFX '+s['id'])
    return source,info

def graphics(c,w,h,fps):
    dur=c['end']-c['start'];events=c.get('graphics',[])
    for i in range(round(dur*fps)):
        t=i/fps;im=Image.new('RGBA',(w,h))
        for event in events:
            if event['start']<=t<event['end']:
                props=dict(event.get('props',{}));layer=frame(event['template'],t-event['start'],event['end']-event['start'],w,h,props,None)
                im.alpha_composite(layer)
        yield im

def edit(planfile,out,preview=False):
    planfile=Path(planfile).resolve();base=planfile.parent;p=json.loads(planfile.read_text());source,info=validate(p,base)
    width=540 if preview else int(p.get('width',1080));height=round(width*16/9);height+=height%2;fps=int(p.get('fps',30))
    if width%2 or width<240 or fps<1:raise ValueError('Invalid width/fps')
    out=Path(out).resolve();out.parent.mkdir(parents=True,exist_ok=True)
    has_audio=any(s['codec_type']=='audio' for s in info['streams']);fit=f'scale={width}:{height}:force_original_aspect_ratio=decrease,pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:color=0x1A2428,setsar=1,fps={fps}'
    with tempfile.TemporaryDirectory(prefix='tisa-edit-',dir=out.parent) as td:
        td=Path(td);clips=[]
        for i,c in enumerate(p['clips']):
            duration=round((c['end']-c['start'])*fps)/fps
            print(f'Clip {i+1}/{len(p["clips"])} • {duration:.2f}s',flush=True)
            inputs=['-ss',str(c['start']),'-t',str(duration),'-i',str(source)];filt=[];audio='0:a';nextid=1
            # Alternate pictures retain source narration from input zero.
            if 'broll' in c:
                b=c['broll'];f=asset(b['path'],base)
                inputs+=['-loop','1','-t',str(duration),'-i',str(f)] if b.get('still',False) else ['-stream_loop','-1','-ss',str(b.get('offset',0)),'-t',str(duration),'-i',str(f)]
                baseid=nextid;nextid+=1
            else:baseid=0
            filt.append(f'[{baseid}:v]setpts=PTS-STARTPTS,{fit}[base]');video='base'
            if 'pip' in c:
                cfg=c['pip'];inputs+=['-stream_loop','-1','-ss',str(cfg.get('offset',c['start'])),'-t',str(duration),'-i',str(asset(cfg['path'],base))]
                pi=nextid;nextid+=1;pw=round(width*cfg.get('width',.43));px=round(width*cfg.get('x',.02));py=round(height*cfg.get('y',.56))
                filt.append(f'[{pi}:v]setpts=PTS-STARTPTS,scale={pw}:-2,format=rgba[pip]');filt.append(f'[{video}][pip]overlay={px}:{py}:eof_action=pass[vpi]');video='vpi'
            if c.get('graphics'):
                overlay=td/f'overlay-{i}.mov';encode_frames(graphics(c,width,height,fps),overlay,width,height,fps,True)
                inputs+=['-i',str(overlay)];gi=nextid;nextid+=1
                filt.append(f'[{video}][{gi}:v]overlay=0:0:eof_action=pass[vg]');video='vg'
            # Keep source speech, mix individual licensed cues at explicit local times.
            if has_audio:filt.append('[0:a]asetpts=PTS-STARTPTS,aresample=48000[voice]');audios=['voice']
            else:
                inputs+=['-f','lavfi','-t',str(duration),'-i','anullsrc=r=48000:cl=stereo'];silent=nextid;nextid+=1;filt.append(f'[{silent}:a]asetpts=PTS-STARTPTS[voice]');audios=['voice']
            for j,s in enumerate(c.get('sfx',[])):
                inputs+=['-i',str(ROOT/'assets/sfx/selected'/(s['id']+'.wav'))];si=nextid;nextid+=1;delay=round(s['time']*1000);volume=float(s.get('volume',.25))
                filt.append(f'[{si}:a]volume={volume},adelay={delay}:all=1[s{j}]');audios.append(f's{j}')
            filt.append(''.join(f'[{a}]' for a in audios)+f'amix=inputs={len(audios)}:duration=first:normalize=0,alimiter=limit=0.89:level=0:latency=1[ao]')
            dst=td/f'clip-{i:04d}.mp4'
            run([ffmpeg(),'-v','error','-y',*inputs,'-filter_complex_threads','1','-filter_complex',';'.join(filt),'-map',f'[{video}]','-map','[ao]','-t',str(duration),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-ac','2',dst]);clips.append(dst)
        concat=td/'concat.txt';concat.write_text(''.join("file '"+f.name+"'\n" for f in clips))
        run([ffmpeg(),'-v','error','-y','-f','concat','-safe','0','-i',concat,'-c','copy','-movflags','+faststart',out])
    result=probe(out);expected=sum(round((c['end']-c['start'])*fps)/fps for c in p['clips']);actual=float(result['format']['duration'])
    if abs(actual-expected)>.25:raise RuntimeError(f'Duration mismatch {actual} vs {expected}')
    # Decodes the complete output; successful metadata alone is insufficient.
    run([ffmpeg(),'-v','error','-i',out,'-f','null','-'])
    report={'status':'rendered_and_decode_checked','output':str(out),'duration':actual,'expected_duration':expected,'width':width,'height':height,'fps':fps,'visual_review':'required','aural_review':'required','source':str(source),'plan':str(planfile)}
    out.with_suffix('.qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(report,ensure_ascii=False,indent=2))

def transcribe(source,out,model='small'):
    from faster_whisper import WhisperModel
    segments,info=WhisperModel(model,device='cpu',compute_type='int8').transcribe(str(source),language='vi',vad_filter=True,word_timestamps=True)
    result={'language':info.language,'duration':info.duration,'segments':[],'words':[]}
    for s in segments:
        result['segments'].append({'start':s.start,'end':s.end,'text':s.text})
        result['words'] += [{'start':w.start,'end':w.end,'text':w.word.strip()} for w in (s.words or [])]
    Path(out).write_text(json.dumps(result,ensure_ascii=False,indent=2));print(out)

def auto_plan(source,transcript,out):
    source=Path(source).resolve();t=json.loads(Path(transcript).read_text());words=t['words'];groups=[];group=[]
    for w in words:
        if group and (w['end']-group[0]['start']>1.45 or len(' '.join(a['text'] for a in group+[w]))>32):groups.append(group);group=[]
        group.append(w)
    if group:groups.append(group)
    dur=float(probe(source)['format']['duration']);events=[]
    for g in groups:
        a=max(0,g[0]['start']-.03);b=min(dur,max(a+.3,g[-1]['end']+.08));events.append({'template':'M01','start':a,'end':b,'props':{'label':'','title':' '.join(w['text'] for w in g),'subtitle':''}})
    p={'schema_version':1,'source':str(source),'width':1080,'fps':30,'editorial_status':'DRAFT: correct ASR names and refine hierarchy/semantic graphics before final export','clips':[{'start':0,'end':dur,'graphics':events,'sfx':[]}]}
    Path(out).write_text(json.dumps(p,ensure_ascii=False,indent=2));print(out)

if __name__=='__main__':
    ap=argparse.ArgumentParser();sub=ap.add_subparsers(dest='cmd',required=True)
    v=sub.add_parser('validate');v.add_argument('--plan',required=True)
    r=sub.add_parser('render');r.add_argument('--plan',required=True);r.add_argument('--out',required=True);r.add_argument('--preview',action='store_true')
    t=sub.add_parser('transcribe');t.add_argument('--source',required=True);t.add_argument('--out',required=True);t.add_argument('--model',default='small')
    a=sub.add_parser('auto-plan');a.add_argument('--source',required=True);a.add_argument('--transcript',required=True);a.add_argument('--out',required=True)
    args=ap.parse_args()
    if args.cmd=='render':edit(args.plan,args.out,args.preview)
    elif args.cmd=='transcribe':transcribe(args.source,args.out,args.model)
    elif args.cmd=='auto-plan':auto_plan(args.source,args.transcript,args.out)
    else:
        f=Path(args.plan).resolve();validate(json.loads(f.read_text()),f.parent);print('PLAN VALID')
