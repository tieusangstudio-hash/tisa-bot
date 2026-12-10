#!/usr/bin/env python3
"""Optional CPU human matte. Models are fetched by rembg only when invoked."""
import argparse,json,subprocess
from pathlib import Path
from PIL import Image
from engine import ffmpeg,probe,encode_frames

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--source',required=True);ap.add_argument('--out',required=True);ap.add_argument('--start',type=float,default=0);ap.add_argument('--duration',type=float,required=True);ap.add_argument('--width',type=int,default=540);ap.add_argument('--fps',type=int,default=30);args=ap.parse_args()
    if args.duration<=0 or args.start<0:ap.error('Invalid interval')
    from rembg import new_session,remove
    import numpy as np
    session=new_session('u2net_human_seg');info=probe(args.source)
    if args.start+args.duration>float(info['format']['duration'])+.04:ap.error('Interval outside video')
    # Normalize to a contained portrait canvas, preserve original RGB performance.
    w=args.width;h=round(w*16/9);h+=h%2
    filt=f'scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=white,fps={args.fps}'
    cmd=[ffmpeg(),'-v','error','-ss',str(args.start),'-t',str(args.duration),'-i',args.source,'-vf',filt,'-f','rawvideo','-pix_fmt','rgb24','-']
    proc=subprocess.Popen(cmd,stdout=subprocess.PIPE)
    def frames():
        for _ in range(round(args.duration*args.fps)):
            data=bytearray()
            while len(data)<w*h*3:
                chunk=proc.stdout.read(w*h*3-len(data))
                if not chunk:break
                data.extend(chunk)
            if len(data)!=w*h*3:raise RuntimeError('Short video decode')
            rgb=Image.frombytes('RGB',(w,h),bytes(data));mask=remove(rgb,session=session,only_mask=True)
            rgb=rgb.convert('RGBA');rgb.putalpha(mask.convert('L').resize((w,h)));yield rgb
    try:encode_frames(frames(),args.out,w,h,args.fps,True)
    finally:
        proc.stdout.close()
        if proc.poll() is None:proc.terminate()
        proc.wait()
    Path(args.out).with_suffix('.matte-qa.json').write_text(json.dumps({'status':'matte_generated_unreviewed','source':args.source,'start':args.start,'duration':args.duration,'model':'u2net_human_seg','edge_review_required':['hair','fingers','glasses','shoulders','temporal flicker']},indent=2))

if __name__=='__main__':main()
