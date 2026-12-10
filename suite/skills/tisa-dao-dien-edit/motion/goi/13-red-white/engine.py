#!/usr/bin/env python3
"""Portable red-white motion renderer. Pillow + FFmpeg, no browser or API key."""
from __future__ import annotations
import argparse, functools, json, math, os, re, shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent
THEME = {'red':'#C81024','ink':'#242124','paper':'#F8F5F0','white':'#FFFFFF','muted':'#726B68','dark':'#1A2428','grid':'#DAD3CC'}
TEMPLATES = [
 ('M01','Phụ đề ba tầng','caption',True,{'label':'ngay trên chính chiếc','title':'điện thoại','subtitle':'của mình'}),
 ('M02','Từ khóa nền đỏ','red-caption',True,{'label':'thực hiện với','title':'ChatGPT','subtitle':'đơn giản hơn mỗi ngày'}),
 ('M03','Lợi ích chữ nổi','hero',False,{'label':'một quy trình — nhiều đầu ra','title':'HÀNG CHỤC','subtitle':'video trong cùng một dự án'}),
 ('M04','Bước làm + điện thoại','phone-step',False,{'label':'bước 01','title':'Mở công cụ','subtitle':'bắt đầu từ video của bạn'}),
 ('M05','Công cụ âm thanh','audio-step',False,{'label':'âm thanh','title':'Giọng nói rõ','subtitle':'giữ lời nói làm trung tâm'}),
 ('M06','Danh mục trượt ngang','carousel',False,{'label':'chọn phong cách','items':['review','talking head','hướng dẫn']}),
 ('M07','Lưu video / CTA','save',True,{'label':'để thực hành từng bước','title':'Lưu video này','subtitle':'và làm lại khi cần'}),
 ('M08','Tên người / lower third','lower-third',True,{'label':'TISA • HƯỚNG DẪN','title':'Người chia sẻ','subtitle':'kiến thức thành hành động'}),
 ('M09','Trích dẫn hai dòng','quote',False,{'label':'ý chính hôm nay','title':'Dựng theo ý nghĩa','subtitle':'mỗi hiệu ứng có một mục đích'}),
 ('M10','Checklist lần lượt','checklist',False,{'label':'trước khi xuất bản','title':'Kiểm tra 3 điểm','items':['Chữ rõ, đúng tiếng Việt','Giữ khuôn mặt thông thoáng','Âm thanh không che lời']}),
 ('M11','Bộ đếm lợi ích','counter',False,{'label':'bộ mẫu dùng lại','number':18,'title':'MẪU GRAPHIC','subtitle':'chọn theo nội dung đang nói'}),
 ('M12','So sánh hai cột','comparison',False,{'label':'thay đổi cách làm','title':'TRƯỚC / SAU','items':['Làm lại từng lần','Dùng mẫu có sẵn'],'subtitle':'rõ quy trình, dễ chỉnh sửa'}),
 ('M13','Khung demo điện thoại','phone-demo',False,{'label':'minh họa thao tác','title':'CHỌN → GỬI','subtitle':'thay màn hình mẫu bằng video thật'}),
 ('M14','Lưới portfolio','portfolio',False,{'label':'những gì bạn đã làm','title':'BỘ SƯU TẬP','subtitle':'chèn hình hoặc quay màn hình của bạn'}),
 ('M15','Mở chương / chapter','chapter',False,{'label':'CHƯƠNG 01','title':'Bắt đầu từ đây','subtitle':'một ý chính cho mỗi đoạn'}),
 ('M16','Gạch nhấn mở ngang','underline',True,{'label':'điều cần nhớ','title':'Đúng thời điểm','subtitle':'chữ lên cùng từ khóa'}),
 ('M17','Chuyển cảnh giấy trắng','wipe',True,{'title':'','subtitle':''}),
 ('M18','Theo dõi / kết video','follow',True,{'label':'cùng thực hành','title':'Theo dõi để học','subtitle':'từng phong cách • từng ngành nghề'})]

def ffmpeg():
    f=os.environ.get('TISA_FFMPEG') or shutil.which('ffmpeg')
    if f: return f
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError: raise RuntimeError('Missing FFmpeg. Set TISA_FFMPEG or install imageio-ffmpeg.')

def run(args):
    r=subprocess.run([str(x) for x in args],capture_output=True,text=True)
    if r.returncode: raise RuntimeError(r.stderr[-6000:])
    return r

def probe(path):
    exe=shutil.which('ffprobe')
    if exe:
        return json.loads(run([exe,'-v','error','-show_format','-show_streams','-of','json',path]).stdout)
    r=subprocess.run([ffmpeg(),'-hide_banner','-i',str(path)],capture_output=True,text=True)
    m=re.search(r'Duration: (\d+):(\d+):([\d.]+)',r.stderr)
    if not m: raise RuntimeError('Cannot read media duration: '+r.stderr[-1500:])
    duration=int(m[1])*3600+int(m[2])*60+float(m[3])
    return {'format':{'duration':duration},'streams':[{'codec_type':'audio'}] if re.search(r'Audio:',r.stderr) else []}

def ease(x): return 1-(1-max(0,min(1,x)))**3
def progress(t,delay=0,length=.24): return ease((t-delay)/length)
def rgba(color,a=255):
    s=color.lstrip('#');return tuple(int(s[i:i+2],16) for i in (0,2,4))+(round(a),)

@functools.lru_cache(maxsize=128)
def font(size,kind='bold'):
    names={'bold':'BeVietnamPro-ExtraBold.ttf','black':'BeVietnamPro-Black.ttf','regular':'BeVietnamPro-Regular.ttf','italic':'Lora-Italic.ttf'}
    return ImageFont.truetype(str(ROOT/'assets/fonts'/names[kind]),max(8,round(size)))

@functools.lru_cache(maxsize=16)
def background(w,h,variant='paper'):
    im=Image.new('RGB',(160,round(160*h/w)));pix=im.load()
    for y in range(im.height):
        for x in range(im.width):
            q=(math.sin(x/19+y/31)+math.cos(x/43-y/17))*2.2
            edge=((x/im.width-.5)**2+(y/im.height-.5)**2)*6
            if variant=='dark': v=round(28+q-edge);pix[x,y]=(v,v+7,v+10)
            else: v=round(248+q-edge);pix[x,y]=(min(255,v),min(255,v-3),min(255,v-8))
    out=im.resize((w,h),Image.Resampling.BICUBIC).convert('RGBA');d=ImageDraw.Draw(out)
    if variant=='grid':
        for x in range(round(w*.08),w,round(w*.065)):
            for y in range(round(h*.33),round(h*.65),round(w*.065)):
                d.line((x-3,y,x+3,y),fill=(140,128,118,45),width=1);d.line((x,y-3,x,y+3),fill=(140,128,118,45),width=1)
    return out

class Canvas:
    def __init__(self,w,h,t,duration):
        self.w,self.h,self.t,self.duration=w,h,t,duration;self.s=w/1080
        self.im=Image.new('RGBA',(w,h));self.d=ImageDraw.Draw(self.im)
    def text(self,text,y,size=70,kind='bold',color=None,delay=0,x=None,maxwidth=.84,shadow=False):
        if not text:return (0,0,0,0)
        p=progress(self.t,delay);f=font(size*self.s,kind);color=color or THEME['ink']
        while f.getlength(text)>self.w*maxwidth and f.size>16*self.s:f=font(f.size-1,kind)
        xx=self.w/2 if x is None else x*self.w;yy=y*self.h+(1-p)*22*self.s
        fill=rgba(color,255*p)
        if shadow:self.d.text((xx+2*self.s,yy+3*self.s),text,font=f,fill=(0,0,0,round(155*p)),anchor='mm',stroke_width=max(1,round(self.s)))
        self.d.text((xx,yy),text,font=f,fill=fill,anchor='mm')
        b=self.d.textbbox((xx,yy),text,font=f,anchor='mm');return b
    def rect(self,box,color,alpha=255,radius=0):
        if radius:self.d.rounded_rectangle(box,radius=radius,fill=rgba(color,alpha))
        else:self.d.rectangle(box,fill=rgba(color,alpha))
    def bar(self,text,y=.5,size=92,delay=.12):
        f=font(size*self.s)
        while f.getlength(text)>self.w*.83 and f.size>16*self.s:f=font(f.size-1)
        tw=f.getlength(text);height=f.size*1.27;x=(self.w-tw-32*self.s)/2;yy=y*self.h-height/2
        p=progress(self.t,delay,.18)
        if p>0:self.rect((x,yy,x+(tw+32*self.s)*p,yy+height),THEME['red'],255*p)
        self.text(text,y,f.size/self.s,'bold',THEME['white'],delay-.05,shadow=True)
    def icon(self,kind,x=.5,y=.34,size=150,delay=0):
        p=progress(self.t,delay);r=size*self.s*(.9+.1*p);cx=x*self.w;cy=y*self.h+(1-p)*30*self.s;c=rgba(THEME['red'],255*p);line=max(2,round(8*self.s))
        if kind=='phone':
            self.d.rounded_rectangle((cx-r*.32,cy-r*.55,cx+r*.32,cy+r*.55),radius=14*self.s,outline=c,width=line)
            self.d.line((cx-r*.12,cy+r*.39,cx+r*.12,cy+r*.39),fill=c,width=line)
        elif kind=='headphones':
            self.d.arc((cx-r*.5,cy-r*.6,cx+r*.5,cy+r*.4),180,360,fill=c,width=line*2)
            for sign in [-1,1]:self.d.rounded_rectangle((cx+sign*r*.45-r*.12,cy-r*.08,cx+sign*r*.45+r*.12,cy+r*.37),radius=10*self.s,fill=c)
        elif kind=='save':
            self.d.polygon([(cx-r*.3,cy-r*.45),(cx+r*.3,cy-r*.45),(cx+r*.3,cy+r*.45),(cx,cy+r*.23),(cx-r*.3,cy+r*.45)],outline=c,width=line)
        elif kind=='play':self.d.polygon([(cx-r*.3,cy-r*.35),(cx+r*.4,cy),(cx-r*.3,cy+r*.35)],fill=c)
        elif kind=='check':self.d.line([(cx-r*.35,cy),(cx-r*.05,cy+r*.24),(cx+r*.4,cy-r*.25)],fill=c,width=line*2)

def frame(template,t,duration=3,w=1080,h=1920,props=None,transparent=None):
    row=next((a for a in TEMPLATES if a[0]==template),None)
    if row is None:raise ValueError('Unknown template '+template)
    _,_,kind,overlay,defaults=row;p={**defaults,**(props or {})}
    c=Canvas(w,h,t,duration); title=str(p.get('title',''));sub=str(p.get('subtitle',''));label=str(p.get('label',''))
    if kind=='wipe':
        # Sweeps through; no residue before or after transition.
        if .08<t<duration-.08:
            q=max(0,min(1,(t-.08)/(duration-.16)));left=(1-ease(q))*w*2-w
            c.rect((left,0,left+w,h),THEME['paper']);c.rect((left,0,left+7*c.s,h),THEME['red'])
    elif kind in ['caption','red-caption','underline','save','follow']:
        c.text(label,.655,35,'regular',THEME['white'],shadow=True)
        if kind in ['red-caption','save','follow']:c.bar(title,.704,72,.12)
        else:
            box=c.text(title,.704,72,color=THEME['white'],delay=.10,shadow=True)
            if kind=='underline':
                pp=progress(t,.20,.24);c.rect((box[0],box[3]+8*c.s,box[0]+(box[2]-box[0])*pp,box[3]+16*c.s),THEME['red'],255*pp)
        c.text(sub,.748,47,'italic',THEME['white'],.26,shadow=True)
        if kind=='save':c.icon('save',.5,.56,85)
        if kind=='follow':c.icon('play',.5,.56,85)
    elif kind=='lower-third':
        pp=progress(t);x=w*.08-(1-pp)*w*.15;y=h*.72
        c.rect((x,y,x+w*.84,y+h*.13),THEME['ink'],245*pp,18*c.s);c.rect((x,y,x+8*c.s,y+h*.13),THEME['red'],255*pp)
        c.text(label,.74,25,'regular',THEME['white'],.05);c.text(title,.782,54,color=THEME['white'],delay=.12);c.text(sub,.82,27,'regular',THEME['white'],.23)
    elif kind=='hero':
        c.text(label,.422,33,'regular',delay=.05)
        for i in range(7,0,-1):
            c.text(title,.5+i*.0007,136,'black',THEME['ink'],.10,x=.5+i*.001,maxwidth=.88)
        c.text(title,.5,136,'black',THEME['red'],.10,maxwidth=.88)
        c.text(sub,.572,34,'regular',delay=.27)
    elif kind in ['phone-step','audio-step']:
        c.icon('phone' if kind=='phone-step' else 'headphones',y=.37,size=170)
        c.text(label,.455,33,'regular',delay=.10);c.bar(title,.505,84,.20);c.text(sub,.57,35,'regular',delay=.32)
    elif kind=='carousel':
        items=p.get('items',['review','talking head','hướng dẫn']);span=duration/len(items)
        c.text(label,.45,34,'regular')
        for i,item in enumerate(items):
            local=t-i*span
            if -.26<=local<span:
                layer=Canvas(w,h,max(0,local),duration);layer.bar(str(item),.5,94,0)
                enter=progress(local,0,.25);out=progress(local,max(.25,span-.25),.25)
                shift=round((1-enter)*w-out*w)
                c.im.alpha_composite(layer.im,(shift,0))
    elif kind=='quote':
        c.text('“',.36,190,'italic',THEME['red']);c.text(label,.425,32,'regular',delay=.1);c.text(title,.5,90,delay=.15);c.text(sub,.57,44,'italic',delay=.28)
    elif kind=='checklist':
        c.text(label,.32,34,'regular');c.text(title,.38,75,delay=.08)
        for i,item in enumerate(p.get('items',[])[:4]):
            yy=.49+i*.072;c.icon('check',.16,yy,42,.2+i*.13);c.text(str(item),yy,42,'regular',delay=.2+i*.13,x=.54,maxwidth=.66)
    elif kind=='counter':
        c.text(label,.35,35,'regular');number=int(p.get('number',18));value=round(number*progress(t,.15,1))
        c.text(str(value),.46,230,'black',THEME['red'],.10);c.text(title,.565,60,delay=.2);c.text(sub,.625,34,'regular',delay=.32)
    elif kind=='comparison':
        c.text(label,.32,32,'regular');c.text(title,.38,75,delay=.08)
        for i,item in enumerate(p.get('items',[])[:2]):
            pp=progress(t,.2+i*.15);x=w*(.08+i*.45);yy=h*.46+(1-pp)*20*c.s
            c.rect((x,yy,x+w*.39,yy+h*.15),THEME['red'] if i else THEME['ink'],255*pp,18*c.s)
            c.text('SAU' if i else 'TRƯỚC',.49,28,'regular',THEME['white'],.2+i*.15,x=.275+i*.45,maxwidth=.32)
            c.text(str(item),.55,46,color=THEME['white'],delay=.3+i*.15,x=.275+i*.45,maxwidth=.32)
        c.text(sub,.66,34,'regular',delay=.5)
    elif kind=='phone-demo':
        c.text(label,.18,33,'regular');c.text(title,.225,68,delay=.1)
        pp=progress(t,.15);x=w*.22;yy=h*.3+(1-pp)*30*c.s
        c.rect((x-10*c.s,yy-10*c.s,w*.78+10*c.s,h*.78+10*c.s),THEME['ink'],255*pp,38*c.s)
        c.rect((x,yy,w*.78,h*.78),THEME['white'],255*pp,30*c.s)
        for i,word in enumerate(['01 • CHỌN VIDEO','02 • VIẾT YÊU CẦU','03 • KIỂM TRA BẢN DỰNG']):
            c.text(word,.42+i*.09,30,color=THEME['ink'],delay=.35+i*.15,maxwidth=.48)
        c.icon('play',y=.71,size=72,delay=.8);c.text(sub,.84,30,'regular',delay=.4)
    elif kind=='portfolio':
        c.text(label,.23,33,'regular');c.text(title,.29,80,delay=.08)
        words=p.get('items',['HƯỚNG DẪN','REVIEW','CASE STUDY','KIẾN THỨC','THỰC HÀNH','KẾT QUẢ'])
        for i,word in enumerate(words[:6]):
            pp=progress(t,.2+i*.09);x=w*(.09+(i%2)*.43);yy=h*(.37+(i//2)*.13)+(1-pp)*24*c.s
            c.rect((x,yy,x+w*.39,yy+h*.11),THEME['ink'],255*pp,14*c.s)
            c.text(f'0{i+1}',.393+(i//2)*.13,28,'regular',THEME['white'],.2+i*.09,x=.285+(i%2)*.43,maxwidth=.3)
            c.text(str(word),.438+(i//2)*.13,36,color=THEME['white'],delay=.3+i*.09,x=.285+(i%2)*.43,maxwidth=.33)
        c.text(sub,.81,31,'regular',delay=.9)
    elif kind=='chapter':
        c.bar(label,.415,46,.0);c.text(title,.515,100,delay=.17);c.text(sub,.59,37,'italic',delay=.3)
    # Shared smooth entrance / quicker exit, with subtle scale instead of a static fade.
    enter=progress(t,0,.22);exitp=progress(t,max(.25,duration-.20),.20)
    alpha=enter*(1-exitp)
    if kind!='wipe':
        scale=.97+.03*enter+(.002*math.sin(t*2.2) if t>2 else 0)
        content=c.im.resize((round(w*scale),round(h*scale)),Image.Resampling.BICUBIC)
        c.im=Image.new('RGBA',(w,h));c.im.alpha_composite(content,((w-content.width)//2,round((h-content.height)/2+(1-enter)*12*c.s)))
        if alpha<1:c.im.putalpha(c.im.getchannel('A').point(lambda x:round(x*alpha)))
    use_alpha=overlay if transparent is None else transparent
    if not use_alpha:
        bg=background(w,h,'dark' if overlay else ('grid' if kind=='hero' else 'paper')).copy();bg.alpha_composite(c.im);return bg
    return c.im

def encode_frames(images,out,w,h,fps,alpha=False):
    out=Path(out);out.parent.mkdir(parents=True,exist_ok=True)
    cmd=[ffmpeg(),'-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',f'{w}x{h}','-r',str(fps),'-i','-','-an']
    cmd+=['-c:v','png','-pix_fmt','rgba'] if alpha else ['-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart']
    cmd.append(str(out))
    with tempfile.TemporaryFile() as log:
        proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=log)
        try:
            for im in images:proc.stdin.write(im.convert('RGBA').tobytes())
            proc.stdin.close();code=proc.wait()
        except BaseException:
            proc.kill();proc.wait();log.seek(0);raise RuntimeError(log.read().decode(errors='replace')[-5000:])
        if code:log.seek(0);raise RuntimeError(log.read().decode(errors='replace')[-5000:])

def render(template,out,props=None,duration=3,width=1080,fps=30,alpha=False):
    h=round(width*16/9);h+=h%2
    encode_frames((frame(template,i/fps,duration,width,h,props,alpha) for i in range(round(duration*fps))),out,width,h,fps,alpha)

def doctor():
    checks={'python':True,'pillow':True,'ffmpeg':ffmpeg(),'fonts':all((ROOT/'assets/fonts'/n).exists() for n in ['BeVietnamPro-Regular.ttf','BeVietnamPro-ExtraBold.ttf','BeVietnamPro-Black.ttf','Lora-Italic.ttf']),'templates':len(TEMPLATES)}
    filters=run([ffmpeg(),'-hide_banner','-filters']).stdout
    checks['overlay_filter']='overlay' in filters
    checks['ffprobe']=shutil.which('ffprobe') or 'fallback ffmpeg metadata'
    print(json.dumps(checks,ensure_ascii=False,indent=2));return checks

def main():
    ap=argparse.ArgumentParser();sub=ap.add_subparsers(dest='cmd',required=True)
    sub.add_parser('doctor');sub.add_parser('catalog')
    r=sub.add_parser('render');r.add_argument('--template',required=True);r.add_argument('--out',required=True);r.add_argument('--props');r.add_argument('--duration',type=float,default=3);r.add_argument('--width',type=int,default=1080);r.add_argument('--fps',type=int,default=30);r.add_argument('--alpha',action='store_true')
    a=ap.parse_args()
    if a.cmd=='doctor':doctor()
    elif a.cmd=='catalog':print(json.dumps([{'id':x[0],'name':x[1],'kind':x[2],'overlay':x[3],'defaults':x[4]} for x in TEMPLATES],ensure_ascii=False,indent=2))
    else:
        if a.duration<=.25 or a.width<240 or a.width%2 or a.fps<1:ap.error('duration > .25, even width >=240, fps >=1 required')
        render(a.template,a.out,json.loads(Path(a.props).read_text()) if a.props else None,a.duration,a.width,a.fps,a.alpha)
        print(Path(a.out).resolve())

if __name__=='__main__':main()
