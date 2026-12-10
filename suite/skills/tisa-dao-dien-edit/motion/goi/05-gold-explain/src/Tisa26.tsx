// Bộ mẫu EX (Gold Explain) cho 26 kiểu graphic chung của TISA, cùng ngôn ngữ GE:
// nền navy #07111F, vàng #FFD640, chữ Anton + nét viết tay Dancing Script, icon nét tự vẽ ra,
// dấu chú thích kiểu bảng giảng (vòng khoanh, gạch chân, ngoặc nhọn, mũi tên cong), đỏ = vấn đề, xanh = xong.
// Khung ảo 1920×1080 / 1080×H rồi phóng theo khổ thật. compact=true: bản phủ nhỏ khi đang chiếu cảnh quay màn hình.
import React from 'react';
import {AbsoluteFill, Img, useCurrentFrame, useVideoConfig, interpolate, Easing, spring} from 'remotion';
import {C, Icon} from './primitives';

export type It = {label: string; detail?: string; value?: number | string; atMs?: number; icon?: string};
export type TP = {
  templateId: string; title?: string; subtitle?: string; lead?: string; items?: It[];
  left?: {title?: string; items?: string[]}; right?: {title?: string; items?: string[]};
  value?: number; from?: number; unit?: string; dir?: string; image?: string; icon?: string; iconLine?: string;
  app?: string; tail?: string; compact?: boolean; transparent?: boolean; durationMs: number; compareAtMs?: number;
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const NAVY = '#101927', VIEN = '#293241';

// ---------- tiện ích ----------
const EZ = Easing.bezier(.16, 1, .3, 1);
const pr = (ms: number, a: number, d = 420) => interpolate(ms, [a, a + d], [0, 1], {...clamp, easing: EZ});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const dong = (t: string, cpl: number) => {
  let n = 0;
  for (const para of String(t).split('\n')) {
    let cur = 0; n++;
    for (const w of para.split(/\s+/).filter(Boolean)) {
      if (cur === 0) cur = w.length; else if (cur + 1 + w.length <= cpl) cur += 1 + w.length; else {n++; cur = w.length;}
    }
  }
  return n;
};
type F = 'A' | 'B' | 'D';
const heSo = (t: string, f: F) => {
  const s = String(t).replace(/\s/g, ''); const hoa = s.length ? s.split('').filter((c) => c !== c.toLowerCase()).length / s.length : 0;
  return f === 'A' ? .5 : f === 'D' ? .48 : hoa > .6 ? .72 : .62;
};
const fz = (t: string, w: number, h: number, max: number, f: F = 'A', lh = 1.2, min = 14) => {
  t = String(t || ''); const k = heSo(t, f); const dai = Math.max(1, ...t.split(/\s+/).map((x) => x.length));
  for (let s = max; s > min; s -= 1) {const cpl = Math.floor(w / (s * k)); if (cpl < dai) continue; if (dong(t, cpl) * s * lh <= h) return s;}
  return min;
};
const HO: Record<F, string> = {A: 'Anton', B: 'Be Vietnam Pro', D: 'Dancing Script'};
const Txt: React.FC<{t?: string; w: number; h: number; max: number; f?: F; color?: string; weight?: number; align?: any; lh?: number; style?: React.CSSProperties}> =
  ({t = '', w, h, max, f = 'A', color = C.white, weight, align = 'left', lh = 1.2, style}) =>
    <div style={{width: w, fontFamily: HO[f], fontWeight: weight ?? (f === 'B' ? 800 : f === 'D' ? 700 : 400), fontSize: fz(t, w, h, max, f, lh), lineHeight: lh,
      color, textAlign: align, whiteSpace: 'pre-line', ...style}}>{t}</div>;
// nét vẽ tay: vòng khoanh lệch hai vòng, gạch chân lượn, ngoặc nhọn
const Khoanh: React.FC<{w: number; h: number; draw: number; color?: string; sw?: number}> = ({w, h, draw, color = C.gold, sw = 5}) =>
  <svg width={w} height={h} viewBox="0 0 200 100" preserveAspectRatio="none" style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
    <path d="M150 12 C 200 18, 205 82, 110 92 C 30 98, -8 70, 8 40 C 22 10, 120 2, 170 22" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round"
      vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw}/></svg>;
const GachLuon: React.FC<{w: number; draw: number; color?: string; sw?: number}> = ({w, draw, color = C.gold, sw = 7}) =>
  <svg width={w} height={30} viewBox="0 0 200 30" preserveAspectRatio="none" style={{display: 'block', overflow: 'visible'}}>
    <path d="M2 20 C 50 8, 90 26, 130 14 S 185 10, 198 16" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" vectorEffect="non-scaling-stroke"
      pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw}/></svg>;
const soDep = (v: number, le: number) => v.toLocaleString('vi-VN', {minimumFractionDigits: le, maximumFractionDigits: le});

type Ctx = {g: TP; ms: number; f: number; fps: number; bw: number; bh: number; pt: boolean; cp: boolean; dur: number};
const buoc = (c: Ctx, n: number) => Math.max(260, Math.min(800, (c.dur - 1300) / Math.max(1, n)));
const luc = (c: Ctx, it: It | undefined, i: number, n: number) => it?.atMs ?? 350 + i * buoc(c, n);
const dangSang = (c: Ctx, n: number) => {let a = -1; (c.g.items || []).forEach((x, i) => {if (c.ms >= luc(c, x, i, n)) a = i;}); return a;};

// ================= LỚP PHỦ =================
// EX01 trích dẫn: tấm navy lật lên trục X, hai dấu ngoặc viết tay vàng ở hai góc, dòng 2 gạch chân lượn
const TrichDan = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 920 : 1180; const a = pr(ms, 0, 700); const [d1, ...r] = (g.title || '').split('\n'); const d2 = r.join(' ');
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .2 : .1), width: w, perspective: 1600}}>
    <div style={{background: '#07111Fe6', border: `2px solid ${VIEN}`, borderRadius: 24, padding: '56px 70px 44px', textAlign: 'center', position: 'relative',
      transform: `rotateX(${(1 - a) * 80}deg)`, transformOrigin: 'bottom', opacity: Math.min(1, a * 2), boxShadow: '0 30px 60px #0008'}}>
      <div style={{position: 'absolute', left: 22, top: -40, fontFamily: 'Dancing Script', fontWeight: 700, fontSize: 170, color: C.gold, lineHeight: 1}}>“</div>
      <div style={{position: 'absolute', right: 28, bottom: -120, fontFamily: 'Dancing Script', fontWeight: 700, fontSize: 170, color: C.gold, lineHeight: 1}}>”</div>
      <Txt t={d1} w={w - 140} h={c.pt ? 200 : 140} max={c.pt ? 70 : 66} f="B" color={C.white} align="center"/>
      {d2 && <div style={{display: 'inline-block', marginTop: 10}}><Txt t={d2} w={w - 140} h={c.pt ? 200 : 140} max={c.pt ? 100 : 104} color={C.gold} align="center"/>
        <GachLuon w={Math.min(w - 160, d2.length * 46)} draw={pr(ms, 500, 600)}/></div>}
    </div>
  </div>;
};

// EX02 bóng thoại: viền bóng thoại vẽ tay bằng nét vàng (vẽ dần), ruột navy, chữ trắng hiện sau nét
const BongThoai = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 860 : 920, h = c.pt ? 360 : 300; const phai = g.tail !== 'trai'; const ve = pr(ms, 0, 650);
  const path = 'M40 20 Q 20 20 20 50 L20 200 Q 20 240 60 240 L 300 240 L 340 300 L 360 240 L 860 240 Q 900 240 900 200 L 900 50 Q 900 20 860 20 Z';
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .3 : .16), width: w, height: h + 70, transform: `translateY(${Math.sin(ms / 450) * 6}px) scaleX(${phai ? -1 : 1})`}}>
    <svg width={w} height={h + 70} viewBox="0 0 920 320" preserveAspectRatio="none" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <path d={path} fill="#07111Fe8" fillOpacity={pr(ms, 200, 400)} stroke={C.gold} strokeWidth={5} vectorEffect="non-scaling-stroke" strokeLinejoin="round"
        pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve}/></svg>
    <div style={{position: 'absolute', left: 60, right: 60, top: 0, height: h * .78, display: 'grid', placeItems: 'center', transform: `scaleX(${phai ? -1 : 1})`,
      opacity: pr(ms, 450, 350), filter: `blur(${(1 - pr(ms, 450, 350)) * 6}px)`}}>
      <Txt t={g.title} w={w - 120} h={h * .66} max={c.pt ? 80 : 78} f="B" color={C.white} align="center"/></div>
  </div>;
};

// EX03 thẻ icon: vòng navy viền vàng, icon nét tự vẽ ra; bên phải dòng viết tay + từ khóa Anton vàng
const TheIcon = (c: Ctx) => {
  const {g, ms, f, fps} = c; const w = c.pt ? 960 : 1200; const o = c.pt ? 230 : 240; const s = spring({frame: f - 2, fps, config: {damping: 12, stiffness: 110}});
  const [d1, ...r] = (g.title || '').split('\n');
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .22 : .12), width: w, display: 'flex', alignItems: 'center', gap: 44}}>
    <div style={{width: o, height: o, borderRadius: o, flexShrink: 0, background: '#07111Fee', border: `4px solid ${C.gold}`, display: 'grid', placeItems: 'center',
      transform: `scale(${s}) rotateZ(${(1 - s) * -120}deg)`, boxShadow: '0 0 50px #FFD64030'}}>
      {g.icon ? <Img src={g.icon} style={{width: o * .6, height: o * .6, objectFit: 'contain'}}/> : <Icon name={g.iconLine || 'check'} size={o * .6} color={C.gold} draw={pr(ms, 250, 700)}/>}
    </div>
    <div>
      <div style={{opacity: pr(ms, 300, 400)}}><Txt t={d1} w={w - o - 44} h={c.pt ? 130 : 90} max={c.pt ? 62 : 60} f="D" color={C.white}/></div>
      <div style={{clipPath: `inset(0 ${(1 - pr(ms, 450, 550)) * 100}% 0 0)`}}><Txt t={r.join(' ')} w={w - o - 44} h={c.pt ? 210 : 170} max={c.pt ? 112 : 116} color={C.gold}/></div>
    </div>
  </div>;
};

// EX04 cảnh báo: băng đỏ nghiêng lật xuống trục X, icon cảnh báo nét trắng tự vẽ, rung tắt dần
const CanhBao = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 940 : 1150; const a = pr(ms, 0, 450); const rung = Math.sin(ms / 30) * 3 * Math.max(0, 1 - (ms - 300) / 600) * (ms > 300 ? 1 : 0);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .24 : .14), width: w, perspective: 1400}}>
    <div style={{background: C.red, borderRadius: 18, display: 'flex', alignItems: 'center', gap: 34, padding: '28px 44px', boxShadow: '0 14px 0 #9E241D, 0 30px 50px #0008',
      transform: `rotateX(${(1 - a) * -90}deg) rotate(${-3 + rung}deg)`, transformOrigin: 'top', opacity: Math.min(1, a * 2)}}>
      <svg width={120} height={110} viewBox="0 0 64 60" style={{flexShrink: 0}}><path d="M32 4 L60 54 L4 54 Z M32 22 V38 M32 45 V47" fill="none" stroke="#fff" strokeWidth={5}
        strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pr(ms, 250, 600)}/></svg>
      <Txt t={g.title} w={w - 250} h={c.pt ? 250 : 170} max={c.pt ? 92 : 96} color="#fff"/>
    </div>
  </div>;
};

// EX05 gõ chữ: dòng chữ hiện dần trên dải navy mờ, con trỏ mảnh vàng, gạch chân vàng dài theo chữ
const GoChu = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 960 : 1400; const t = g.title || '';
  const toc = Math.max(18, t.length / Math.max(.8, (c.dur - 1100) / 1000)); const n = Math.min(t.length, Math.floor(Math.max(0, ms - 250) / 1000 * toc));
  const s = fz(t, w - 100, c.pt ? 330 : 200, c.pt ? 72 : 76, 'B', 1.35);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .22 : .12), width: w, padding: '26px 50px 20px', boxSizing: 'border-box',
    background: 'linear-gradient(90deg,#07111F00,#07111Fdd 12%,#07111Fdd 88%,#07111F00)', opacity: pr(ms, 0, 300)}}>
    <div style={{fontFamily: 'Be Vietnam Pro', fontWeight: 800, fontSize: s, lineHeight: 1.35, color: C.white, position: 'relative', textAlign: 'center'}}>
      <span style={{visibility: 'hidden'}}>{t}</span>
      <span style={{position: 'absolute', left: 0, right: 0, top: 0}}>{t.slice(0, n)}<span style={{display: 'inline-block', width: 5, height: s * 1.1, background: C.gold, verticalAlign: 'text-bottom',
        marginLeft: 4, opacity: n < t.length || Math.floor(ms / 380) % 2 ? 1 : 0}}/><span style={{visibility: 'hidden'}}>{t.slice(n)}</span></span>
    </div>
    <div style={{height: 7, borderRadius: 4, background: C.gold, width: `${(n / Math.max(1, t.length)) * 100}%`, margin: '10px auto 0'}}/>
  </div>;
};

// EX06 icon nổi: icon 3D nảy lên, vòng khoanh vẽ tay vàng hai vòng quanh, chữ viết tay "!" nghiêng
const EmojiNoi = (c: Ctx) => {
  const {g, ms, f, fps} = c; const o = c.pt ? 400 : 360; const s = spring({frame: f - 2, fps, config: {damping: 7, stiffness: 120}});
  return <div style={{position: 'absolute', left: (c.bw - o * 1.3) / 2, top: (c.bh - o) / 2 - 40, width: o * 1.3, height: o}}>
    <Khoanh w={o * 1.3} h={o} draw={pr(ms, 150, 800)} sw={7}/>
    <div style={{position: 'absolute', left: o * .3, top: o * .12, width: o * .76, height: o * .76, transform: `translateY(${(1 - s) * 200 + Math.sin(ms / 260) * 8}px) scale(${lerp(.4, 1, s)}) rotate(${(1 - s) * 25}deg)`}}>
      {g.icon ? <Img src={g.icon} style={{width: '100%', height: '100%', objectFit: 'contain', filter: 'drop-shadow(0 18px 20px #0008)'}}/> :
        <div style={{fontFamily: 'Anton', fontSize: o * .5, color: C.gold, textAlign: 'center'}}>!</div>}</div>
    {g.title && <div style={{position: 'absolute', right: -o * .2, top: -o * .1, transform: 'rotate(-10deg)', opacity: pr(ms, 600, 400)}}>
      <Txt t={g.title} w={o * .9} h={120} max={80} f="D" color={C.gold}/></div>}
  </div>;
};

// EX07 nút CTA: nút navy viền vàng xoay vào trục Y, chữ Anton vàng + icon mũi tên tự vẽ, mũi tên cong viết tay chỉ vào nút
const NutCta = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 900 : 1000; const a = pr(ms, 0, 650); const nhip = 1 + .025 * Math.sin(ms / 180) * (ms > 900 ? 1 : 0);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .22 : .1), width: w, textAlign: 'center', perspective: 1400}}>
    {g.subtitle && <div style={{opacity: pr(ms, 400, 400), marginBottom: 6}}><Txt t={g.subtitle} w={w} h={c.pt ? 120 : 90} max={c.pt ? 64 : 60} f="D" color={C.white} align="center"/></div>}
    <div style={{display: 'inline-flex', alignItems: 'center', gap: 26, background: '#07111Ff2', border: `4px solid ${C.gold}`, borderRadius: 999, padding: '22px 50px 22px 60px',
      transform: `rotateY(${(1 - a) * 90}deg) scale(${nhip})`, boxShadow: '0 0 40px #FFD64040', opacity: Math.min(1, a * 2)}}>
      <Txt t={g.title} w={w - 280} h={c.pt ? 200 : 130} max={c.pt ? 90 : 88} color={C.gold} align="center"/>
      <div style={{width: 90, height: 90, borderRadius: 90, background: C.gold, display: 'grid', placeItems: 'center', flexShrink: 0}}>
        <svg width={56} height={56} viewBox="0 0 64 64"><path d="M10 32H52M36 16L52 32L36 48" fill="none" stroke={C.dark} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
          pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pr(ms, 500, 400)}/></svg></div>
    </div>
    <svg width={190} height={170} viewBox="0 0 190 170" style={{position: 'absolute', left: -150, bottom: -10, overflow: 'visible'}}>
      <path d="M10 20 C 60 150, 120 140, 170 110 M150 96 L172 110 L150 130" fill="none" stroke={C.gold} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round"
        pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pr(ms, 700, 600)}/></svg>
  </div>;
};

// EX08 mũi tên: mũi tên cong vẽ tay vàng (vẽ dần) chỉ theo hướng, nhãn Anton vàng + gạch lượn
const MuiTen = (c: Ctx) => {
  const {g, ms} = c; const huong = g.dir || 'xuong'; const ngangH = huong === 'trai' || huong === 'phai';
  const goc = {xuong: 0, len: 180, trai: 90, phai: -90}[huong] ?? 0; const w = c.pt ? 860 : 900; const ve = pr(ms, 300, 700);
  const mt = <svg width={200} height={260} viewBox="0 0 200 260" style={{transform: `rotate(${goc}deg) translateY(${Math.sin(ms / 200) * 8}px)`, flexShrink: 0, margin: ngangH ? '0 10px' : '-10px 0'}}>
    <path d="M60 10 C 160 60, 10 140, 100 235 M62 200 L100 240 L140 196" fill="none" stroke={C.gold} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round"
      pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve}/></svg>;
  const nhan = <div style={{opacity: pr(ms, 0, 400)}}><Txt t={g.title} w={ngangH ? w - 240 : w} h={c.pt ? 230 : 160} max={c.pt ? 100 : 104} color={C.gold} align="center"/>
    <div style={{display: 'flex', justifyContent: 'center'}}><GachLuon w={(ngangH ? w - 240 : w) * .6} draw={pr(ms, 200, 500)}/></div></div>;
  const truoc = huong === 'xuong' || huong === 'phai';
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .42 : .28), width: w, display: 'flex', flexDirection: ngangH ? 'row' : 'column', alignItems: 'center', justifyContent: 'center'}}>
    {truoc ? nhan : mt}{truoc ? mt : nhan}</div>;
};

// EX09 thông báo: thẻ navy kính trượt vào từ phải (xoay trục Y), vòng chuông vàng tự vẽ, viền vàng mảnh trái
const ThongBao = (c: Ctx) => {
  const {g, ms, f, fps} = c; const w = c.pt ? 960 : 980; const s = spring({frame: f - 2, fps, config: {damping: 14, stiffness: 110}});
  return <div style={{position: 'absolute', left: c.pt ? (c.bw - w) / 2 : c.bw - w - 90, top: c.bh * (c.pt ? .14 : .1), width: w, perspective: 1300}}>
    <div style={{background: '#101927f2', border: `2px solid ${VIEN}`, borderLeft: `8px solid ${C.gold}`, borderRadius: 22, padding: '28px 34px', display: 'flex', gap: 28,
      transform: `translateX(${(1 - s) * 500}px) rotateY(${(1 - s) * -55}deg)`, opacity: Math.min(1, s * 2), boxShadow: '0 25px 50px #0009'}}>
      <div style={{width: 110, height: 110, borderRadius: 110, border: `3px solid ${C.gold}`, display: 'grid', placeItems: 'center', flexShrink: 0,
        transform: `rotate(${Math.sin(ms / 70) * 14 * Math.max(0, 1 - ms / 900)}deg)`}}>
        <svg width={64} height={64} viewBox="0 0 64 64"><path d="M16 44V28a16 16 0 0 1 32 0v16l5 6H11z M26 54a6 6 0 0 0 12 0" fill="none" stroke={C.gold} strokeWidth={4}
          strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pr(ms, 200, 600)}/></svg></div>
      <div style={{flex: 1}}>
        <div style={{fontFamily: 'Dancing Script', fontWeight: 700, fontSize: 40, color: C.gold}}>{g.app}</div>
        <Txt t={g.title} w={w - 230} h={c.pt ? 120 : 70} max={c.pt ? 52 : 50} f="B" color={C.white}/>
        <Txt t={g.subtitle} w={w - 230} h={c.pt ? 170 : 120} max={c.pt ? 44 : 40} f="B" weight={400} lh={1.35} color={C.muted} style={{marginTop: 6}}/>
      </div>
    </div>
  </div>;
};

// EX10 thẻ ảnh: ảnh trong viền navy, hai mẩu băng dính vàng ở góc, chú thích viết tay; rơi xuống, lật nhẹ trục X
const TheAnh = (c: Ctx) => {
  const {g, ms, f, fps} = c; const w = c.pt ? 900 : 980, h = c.pt ? 640 : 540; const s = spring({frame: f - 2, fps, config: {damping: 13, stiffness: 90}});
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: (c.bh - h - 140) / 2, width: w, perspective: 1500}}>
    <div style={{transform: `translateY(${(1 - s) * -300}px) rotateX(${(1 - s) * -40}deg) rotate(${lerp(6, 2, s)}deg)`, opacity: Math.min(1, s * 2)}}>
      <div style={{background: NAVY, border: `3px solid ${VIEN}`, padding: 18, borderRadius: 8, boxShadow: '0 30px 60px #000a', position: 'relative'}}>
        <div style={{height: h, overflow: 'hidden', display: 'grid', placeItems: 'center', background: '#07111F'}}>
          {g.image ? <Img src={g.image} style={{width: '100%', height: '100%', objectFit: 'cover'}}/> : <Icon name="globe" size={200} color={VIEN} draw={1}/>}</div>
        {[-1, 1].map((k) => <div key={k} style={{position: 'absolute', top: -22, [k < 0 ? 'left' : 'right']: -30, width: 170, height: 48, background: '#FFD640cc', transform: `rotate(${k * -32}deg)`}}/>)}
      </div>
      {g.title && <div style={{marginTop: 14, opacity: pr(ms, 500, 400)}}><Txt t={g.title} w={w} h={c.pt ? 140 : 100} max={c.pt ? 72 : 68} f="D" color={C.gold} align="center"/></div>}
    </div>
  </div>;
};

// EX11 chữ sau người: Anton cực lớn, dòng 1 trắng giãn chữ rồi thu lại, dòng 2 vàng lật trục X
const ChuSauNguoi = (c: Ctx) => {
  const {g, ms} = c; const [d1, ...r] = (g.title || '').split('\n'); const d2 = r.join(' '); const w = c.bw * (c.cp ? .7 : .94); const k = c.cp ? .45 : 1;
  const a = pr(ms, 0, 900), b = pr(ms, 250, 700);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.cp ? c.bh * .08 : c.bh * (c.pt ? .14 : .05), width: w, textAlign: 'center', perspective: 1400}}>
    <div style={{letterSpacing: `${(1 - a) * .3}em`, opacity: a, filter: `blur(${(1 - a) * 10}px)`}}>
      <Txt t={d1} w={w} h={(c.pt ? 700 : 520) * k} max={(c.pt ? 330 : 400) * k} color={C.white} align="center" lh={1.05}/></div>
    {d2 && <div style={{transform: `rotateX(${(1 - b) * 90}deg)`, transformOrigin: 'top', opacity: b}}>
      <Txt t={d2} w={w} h={(c.pt ? 420 : 330) * k} max={(c.pt ? 260 : 300) * k} color={C.gold} align="center" lh={1.05}/></div>}
  </div>;
};

// EX12 tên – chức danh: tên Anton trắng, gạch lượn vàng vẽ dưới tên, chức danh viết tay vàng; góc dưới trái
const TenChucDanh = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 900 : 860; const a = pr(ms, 0, 600);
  return <div style={{position: 'absolute', left: c.pt ? (c.bw - w) / 2 : c.bw * .07, bottom: c.bh * (c.pt ? .22 : .1), width: w, padding: '20px 36px 18px', boxSizing: 'border-box',
    background: 'linear-gradient(90deg,#07111Fdd,#07111F00)', borderRadius: 14}}>
    <div style={{clipPath: `inset(-20% ${(1 - a) * 100}% -20% 0)`}}><Txt t={g.title} w={w - 72} h={c.pt ? 200 : 130} max={c.pt ? 110 : 104} color={C.white}/></div>
    <GachLuon w={(w - 72) * .55} draw={pr(ms, 300, 500)}/>
    <div style={{opacity: pr(ms, 500, 400), transform: `translateY(${(1 - pr(ms, 500, 500)) * 14}px)`}}>
      <Txt t={g.subtitle} w={w - 72} h={c.pt ? 140 : 80} max={c.pt ? 66 : 60} f="D" color={C.gold}/></div>
  </div>;
};

// ================= CẢNH BẢNG (toàn màn / bản phủ nhỏ) =================
const TieuDe = (c: Ctx, w: number, h: number) => (c.g.title || c.g.lead) ? <div style={{textAlign: 'center', opacity: pr(c.ms, 0, 400)}}>
  {c.g.lead && <Txt t={c.g.lead} w={w} h={h * .4} max={c.cp ? 48 : 58} f="D" color={C.white} align="center"/>}
  <Txt t={c.g.title} w={w} h={h * (c.g.lead ? .6 : .9)} max={c.cp ? 60 : c.pt ? 92 : 84} color={C.gold} align="center"/></div> : null;

// EX20 checklist: hàng navy, ô số vàng -> dấu tích xanh khi xong, hàng đang nói viền vàng sáng; hàng mở ra theo chiều cao
const Checklist = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 30 : c.pt ? 80 : 120; const act = dangSang(c, n);
  const cols = c.cp ? (n <= 3 ? n : Math.ceil(n / 2)) : !c.pt && n > 4 ? 2 : 1; const rows = Math.ceil(n / cols);
  const th = c.g.title ? (c.cp ? 80 : c.pt ? 220 : 150) : 0; const gap = c.cp ? 14 : 24;
  const rh = Math.min(c.cp ? 130 : c.pt ? 220 : 160, (c.bh - pad * 2 - th - gap * (rows - 1)) / rows); const cw = (c.bw - pad * 2 - (cols - 1) * 26) / cols; const o = rh * .58;
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{height: th}}>{TieuDe(c, c.bw - pad * 2, th * .9)}</div>
    <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols},${cw}px)`, columnGap: 26, rowGap: gap}}>
      {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 450); const xong = i < act || (i === act && c.ms > at + 700); const on = i === act;
        return <div key={i} style={{height: rh, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: rh * .2, padding: `0 ${rh * .2}px`, borderRadius: 18,
          background: on ? '#FFD64018' : NAVY, border: `2px solid ${on ? C.gold : VIEN}`, opacity: a * (i < act ? .62 : 1), transform: `scaleY(${lerp(.3, 1, a)})`}}>
          <div style={{width: o, height: o, borderRadius: o, flexShrink: 0, display: 'grid', placeItems: 'center', background: xong ? C.green : on ? C.gold : '#384255',
            fontFamily: 'Be Vietnam Pro', fontWeight: 800, fontSize: o * .55, color: C.dark}}>{xong ? <Icon name="check" size={o * .7} color={C.dark} draw={1}/> : i + 1}</div>
          <Txt t={x.label} w={cw - o - rh * .6} h={rh * .84} max={c.cp ? 58 : c.pt ? 70 : 62} f="B" color={on ? C.gold : C.white}/>
        </div>;})}
    </div>
  </div>;
};

// EX21 thẻ việc: ô vuông lật trục X, icon nét tự vẽ (không có icon -> số Anton viền), ô đang nói sáng vàng
const TheViec = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 26 : c.pt ? 80 : 110; const act = dangSang(c, n);
  const cols = c.cp ? Math.min(n, 6) : c.pt ? (n <= 4 ? 2 : 2) : n <= 4 ? n : 3; const rows = Math.ceil(n / cols);
  const th = c.g.title ? (c.cp ? 70 : c.pt ? 220 : 150) : 0; const gap = c.cp ? 14 : 36;
  const cw = (c.bw - pad * 2 - gap * (cols - 1)) / cols; const ch = Math.min(c.pt ? 460 : 420, (c.bh - pad * 2 - th - gap * (rows - 1)) / rows); const ic = Math.min(cw, ch) * .38;
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{height: th}}>{TieuDe(c, c.bw - pad * 2, th * .9)}</div>
    <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols},${cw}px)`, gap, justifyContent: 'center', perspective: 1500}}>
      {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 550); const on = i === act; const mau = on ? C.gold : i < act ? C.white : C.muted;
        return <div key={i} style={{height: ch, boxSizing: 'border-box', borderRadius: 24, background: '#0B1421', border: `3px solid ${on ? C.gold : VIEN}`, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: ch * .06, padding: 16, transform: `rotateX(${(1 - a) * 90}deg)`, transformOrigin: 'bottom', opacity: Math.min(1, a * 2),
          boxShadow: on ? '0 0 40px #FFD64030' : 'none'}}>
          {x.icon ? <Icon name={x.icon} size={ic} color={mau} draw={pr(c.ms, at + 150, 500)}/> :
            <div style={{fontFamily: 'Anton', fontSize: ic * .9, lineHeight: 1, color: 'transparent', WebkitTextStroke: `3px ${mau}`}}>{String(i + 1).padStart(2, '0')}</div>}
          <Txt t={x.label} w={cw - 40} h={ch * .4} max={c.cp ? 54 : c.pt ? 66 : 56} f="B" color={on ? C.gold : C.white} align="center"/>
        </div>;})}
    </div>
  </div>;
};

// EX22 thẻ nhóm: thẻ đầu mục bên trái, ngoặc nhọn vàng vẽ tay ôm các việc con bên phải
const TheNhom = (c: Ctx) => {
  const {g} = c; const it = g.items || []; const n = it.length || 1; const pad = c.cp ? 30 : c.pt ? 80 : 120; const doc = c.pt && !c.cp;
  const hw = doc ? c.bw - pad * 2 : (c.bw - pad * 2) * .36; const bw = 90; const lw = doc ? c.bw - pad * 2 - bw - 20 : c.bw - pad * 2 - hw - bw - 50;
  const lh = doc ? c.bh * .5 : c.bh - pad * 2; const rh = Math.min(c.cp ? 110 : doc ? 210 : 160, lh / n); const H = rh * n; const a0 = pr(c.ms, 0, 600);
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: doc ? 40 : 25}}>
    <div style={{width: hw, background: NAVY, border: `2px solid ${VIEN}`, borderRadius: 24, padding: c.cp ? 24 : 40, boxSizing: 'border-box', textAlign: 'center',
      transform: `perspective(1200px) rotateY(${(1 - a0) * -60}deg)`, opacity: a0}}>
      {g.lead && <Txt t={g.lead} w={hw - 80} h={c.cp ? 60 : 90} max={c.cp ? 52 : 64} f="D" color={C.white} align="center"/>}
      <Txt t={g.title} w={hw - (c.cp ? 48 : 80)} h={doc ? 200 : c.cp ? 220 : 320} max={c.cp ? 70 : 110} color={C.gold} align="center"/>
    </div>
    <div style={{display: 'flex', alignItems: 'center'}}>
      <svg width={bw} height={H} viewBox={`0 0 90 ${H}`} style={{flexShrink: 0}}><path d={`M70 6 C 30 6, 50 ${H / 2 - 20}, 14 ${H / 2} C 50 ${H / 2 + 20}, 30 ${H - 6}, 70 ${H - 6}`}
        fill="none" stroke={C.gold} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pr(c.ms, 200, 700)}/></svg>
      <div style={{width: lw, marginLeft: 20}}>{it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 500);
        return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: 20, opacity: a, transform: `translateX(${(1 - a) * 60}px)`}}>
          <Icon name="arrow" size={Math.min(60, rh * .45)} color={C.gold} draw={pr(c.ms, at, 500)}/>
          <Txt t={x.label} w={lw - 90} h={rh * .86} max={c.cp ? 56 : doc ? 70 : 60} f="B" color={C.white}/></div>;})}</div>
    </div>
  </div>;
};

// EX23 sơ đồ nhánh: tâm tròn có icon tự vẽ, nhánh cong vàng vẽ tay ra từng ý, ý là chữ có chấm vàng (không khung)
const SoDo = (c: Ctx) => {
  const {g} = c; const it = g.items || []; const n = it.length || 1; const cx = c.bw / 2, cy = c.bh / 2 + (c.cp ? 0 : 20);
  const rx = c.bw * (c.cp ? .3 : c.pt ? .27 : .28), ry = c.bh * (c.cp ? .32 : c.pt ? .27 : .3); const hub = Math.min(c.bw, c.bh) * (c.cp ? .34 : .28);
  const tw = c.cp ? 340 : c.pt ? 380 : 440; const goc = (i: number) => (n === 2 ? [Math.PI, 0][i] : -Math.PI / 2 + (i * 2 * Math.PI) / n + (n === 4 ? Math.PI / 4 : 0));
  return <div style={{position: 'absolute', inset: 0}}>
    <svg width={c.bw} height={c.bh} style={{position: 'absolute', inset: 0}}>{it.map((x, i) => {const at = luc(c, x, i, n); const ex = cx + Math.cos(goc(i)) * rx, ey = cy + Math.sin(goc(i)) * ry;
      const mx = (cx + ex) / 2 + Math.sin(goc(i)) * 60, my = (cy + ey) / 2 - Math.cos(goc(i)) * 60;
      return <path key={i} d={`M${cx} ${cy} Q ${mx} ${my} ${ex} ${ey}`} fill="none" stroke={C.gold} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={1}
        strokeDashoffset={1 - pr(c.ms, at - 200, 500)}/>;})}</svg>
    <div style={{position: 'absolute', left: cx - hub / 2, top: cy - hub / 2, width: hub, height: hub, borderRadius: hub, background: C.dark, border: `4px solid ${C.gold}`,
      display: 'grid', placeItems: 'center', transform: `scale(${pr(c.ms, 0, 500)})`}}>
      {g.icon ? <Img src={g.icon} style={{width: hub * .55, height: hub * .55, objectFit: 'contain'}}/> : g.title ?
        <Txt t={g.title} w={hub * .74} h={hub * .6} max={c.cp ? 60 : 80} color={C.gold} align="center"/> : <Icon name="search" size={hub * .5} color={C.gold} draw={pr(c.ms, 100, 600)}/>}
    </div>
    {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 450); const ex = cx + Math.cos(goc(i)) * rx, ey = cy + Math.sin(goc(i)) * ry; const trai = Math.cos(goc(i)) < -.2, giua = Math.abs(Math.cos(goc(i))) <= .2;
      const left = giua ? ex - tw / 2 : trai ? ex - tw - 26 : ex + 26; const top = giua ? (Math.sin(goc(i)) < 0 ? ey - (c.cp ? 110 : 150) : ey + 24) : ey - (c.cp ? 55 : 75);
      return <React.Fragment key={i}>
        <div style={{position: 'absolute', left: ex - 14, top: ey - 14, width: 28, height: 28, borderRadius: 28, background: C.gold, transform: `scale(${a})`}}/>
        <div style={{position: 'absolute', left: Math.max(6, Math.min(c.bw - tw - 6, left)), top: Math.max(6, Math.min(c.bh - (c.cp ? 110 : 150) - 6, top)), width: tw, height: c.cp ? 110 : 150,
          display: 'flex', alignItems: 'center', justifyContent: giua ? 'center' : trai ? 'flex-end' : 'flex-start', opacity: a, filter: `blur(${(1 - a) * 8}px)`}}>
          <Txt t={x.label} w={tw} h={c.cp ? 104 : 144} max={c.cp ? 56 : 60} f="B" color={C.white} align={giua ? 'center' : trai ? 'right' : 'left'}/></div>
      </React.Fragment>;})}
  </div>;
};

// EX24 dòng thời gian: thẻ mốc nối bằng mũi tên cong vẽ tay; ngang: hàng so le lên xuống, dọc: zíc zắc trái phải; mốc cuối xanh
const DongTG = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 24 : c.pt ? 70 : 90; const doc = c.pt && !c.cp; const act = dangSang(c, n);
  const th = c.g.title ? (c.cp ? 70 : 150) : 0; const W = c.bw - pad * 2, H = c.bh - pad * 2 - th;
  const cw = doc ? W * .62 : Math.min(c.cp ? 380 : 420, (W - 60 * (n - 1)) / n); const ch = doc ? Math.min(260, (H - 40 * (n - 1)) / n) : Math.min(c.cp ? 300 : 330, H * (c.cp ? .82 : .6));
  const vt = (i: number) => doc ? {x: i % 2 ? W - cw : 0, y: i * (H - ch) / Math.max(1, n - 1)} : {x: i * (W - cw) / Math.max(1, n - 1), y: c.cp ? (H - ch) / 2 : (i % 2 ? H - ch : 0) * .55 + H * .2};
  return <div style={{position: 'absolute', left: pad, top: pad, width: W, height: c.bh - pad * 2}}>
    <div style={{height: th}}>{TieuDe(c, W, th * .9)}</div>
    <div style={{position: 'relative', height: H}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{it.slice(1).map((x, j) => {const i = j + 1; const p = vt(i - 1), q = vt(i);
        const [x1, y1, x2, y2] = doc ? [p.x + cw / 2, p.y + ch, q.x + cw / 2, q.y] : [p.x + cw, p.y + ch / 2, q.x, q.y + ch / 2];
        const d = doc ? `M${x1} ${y1} C ${x1} ${y1 + 60}, ${x2} ${y2 - 60}, ${x2} ${y2}` : `M${x1} ${y1} C ${x1 + 40} ${y1 - 50}, ${x2 - 40} ${y2 - 50}, ${x2} ${y2}`;
        return <path key={i} d={d} fill="none" stroke={C.gold} strokeWidth={5} strokeLinecap="round" markerEnd="url(#dau)" pathLength={1} strokeDasharray={1}
          strokeDashoffset={1 - pr(c.ms, luc(c, x, i, n) - 300, 400)}/>;})}
        <defs><marker id="dau" viewBox="0 0 10 10" refX={7} refY={5} markerWidth={5} markerHeight={5} orient="auto"><path d="M0 0L10 5L0 10z" fill={C.gold}/></marker></defs></svg>
      {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 500); const on = i === act; const cuoi = i === n - 1 && on; const p = vt(i);
        return <div key={i} style={{position: 'absolute', left: p.x, top: p.y, width: cw, height: ch, boxSizing: 'border-box', borderRadius: 18, padding: 18,
          background: cuoi ? '#123E28' : NAVY, border: `3px solid ${cuoi ? C.green : on ? C.gold : VIEN}`, display: 'flex', flexDirection: doc ? 'row' : 'column', alignItems: 'center',
          justifyContent: 'center', gap: doc ? 26 : 8, transform: `perspective(1000px) rotateY(${(1 - a) * 80}deg) scale(${on ? 1.04 : 1})`, opacity: Math.min(1, a * 1.5) * (i > act ? .55 : 1)}}>
          <div style={{fontFamily: 'Dancing Script', fontWeight: 700, fontSize: fz(String(x.value), doc ? 180 : cw * .8, 90, c.cp ? 56 : 72, 'D'), color: on ? C.gold : C.muted, whiteSpace: 'nowrap'}}>{x.value}</div>
          <Txt t={x.label} w={doc ? cw - 230 : cw - 36} h={doc ? ch * .8 : ch * .55} max={c.cp ? 58 : doc ? 64 : 60} f="B" color={C.white} align={doc ? 'left' : 'center'}/>
        </div>;})}
    </div>
  </div>;
};

// EX25 bước: thẻ navy lật như lịch bàn (trục X từ trên), dải vàng "BƯỚC", số Anton lớn, tiêu đề + dòng viết tay
const Buoc = (c: Ctx) => {
  const {g, ms} = c; const a = pr(ms, 0, 700); const doc = c.pt && !c.cp; const cw = c.cp ? 360 : doc ? 560 : 520;
  const the = <div style={{width: cw, flexShrink: 0, perspective: 1200}}><div style={{borderRadius: 24, overflow: 'hidden', border: `3px solid ${C.gold}`, transform: `rotateX(${(1 - a) * -100}deg)`,
    transformOrigin: 'top', boxShadow: '0 30px 60px #0009'}}>
    <div style={{background: C.gold, color: C.dark, fontFamily: 'Be Vietnam Pro', fontWeight: 800, fontSize: cw * .1, letterSpacing: 10, textAlign: 'center', padding: '10px 0'}}>BƯỚC</div>
    <div style={{background: NAVY, height: cw * .72, display: 'grid', placeItems: 'center'}}><Txt t={g.lead} w={cw * .9} h={cw * .66} max={cw * .6} color={C.white} align="center" lh={1}/></div>
  </div></div>;
  const chu = <div style={{opacity: pr(ms, 400, 450), transform: `translateX(${(1 - pr(ms, 400, 500)) * 40}px)`}}>
    <Txt t={g.title} w={c.cp ? c.bw - cw - 140 : doc ? c.bw * .84 : c.bw * .5} h={c.cp ? 260 : doc ? 300 : 360} max={c.cp ? 96 : 120} color={C.gold} align={doc ? 'center' : 'left'}/>
    {g.subtitle && <Txt t={g.subtitle} w={c.cp ? c.bw - cw - 140 : doc ? c.bw * .84 : c.bw * .5} h={c.cp ? 90 : 140} max={c.cp ? 58 : 66} f="D" color={C.white} align={doc ? 'center' : 'left'}/>}</div>;
  return <div style={{position: 'absolute', inset: c.cp ? 30 : 0, display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: c.cp ? 50 : 80}}>{the}{chu}</div>;
};

// EX26 đếm số: đường tăng trưởng vàng vẽ dần có vùng mờ, số Anton đếm ở cuối đường, nhãn viết tay gạch lượn
const DemSo = (c: Ctx) => {
  const {g, ms} = c; const v = g.value ?? 0, from = g.from ?? 0; const le = (String(g.value).split('.')[1] || '').length; const t = pr(ms, 200, 1600);
  const so = soDep(le ? lerp(from, v, t) : Math.round(lerp(from, v, t)), le); const doc = c.pt && !c.cp;
  const gw = c.cp ? c.bw * .5 : doc ? c.bw * .86 : c.bw * .5, gh = c.cp ? c.bh * .7 : doc ? c.bh * .3 : c.bh * .5;
  const pts = [[0, .9], [.18, .78], [.32, .82], [.5, .55], [.64, .6], [.8, .3], [1, .08]];
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x * gw} ${y * gh}`).join(' ');
  const ss = fz(so + (g.unit || ''), c.cp ? c.bw * .4 : doc ? c.bw * .86 : c.bw * .38, c.cp ? 220 : 300, c.cp ? 170 : 260);
  const bieu = <svg width={gw} height={gh} style={{overflow: 'visible', flexShrink: 0}}>
    {[.25, .5, .75].map((k) => <line key={k} x1={0} x2={gw} y1={gh * k} y2={gh * k} stroke={VIEN} strokeWidth={2}/>)}
    <path d={`${d} L${gw} ${gh} L0 ${gh} Z`} fill="#FFD64022" style={{clipPath: `inset(0 ${(1 - t) * 100}% 0 0)`}}/>
    <path d={d} fill="none" stroke={C.gold} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t}/>
    <circle cx={gw} cy={gh * .08} r={16} fill={C.gold} opacity={t > .97 ? 1 : 0}/></svg>;
  const chu = <div style={{textAlign: doc ? 'center' : 'left'}}>
    <div style={{fontFamily: 'Anton', fontSize: ss, color: C.gold, lineHeight: 1.05, whiteSpace: 'nowrap'}}>{so}<span style={{fontSize: ss * .5, color: C.white, marginLeft: 10}}>{g.unit}</span></div>
    <div style={{opacity: pr(ms, 700, 400)}}><Txt t={g.title} w={c.cp ? c.bw * .4 : doc ? c.bw * .84 : c.bw * .36} h={c.cp ? 140 : 220} max={c.cp ? 54 : 70} f="D" color={C.white} align={doc ? 'center' : 'left'}/></div></div>;
  return <div style={{position: 'absolute', inset: c.cp ? 30 : 0, display: 'flex', flexDirection: doc ? 'column-reverse' : 'row', alignItems: 'center', justifyContent: 'center', gap: c.cp ? 50 : 80}}>{bieu}{chu}</div>;
};

// EX27 số lớn: số Anton trắng khổng lồ, vòng khoanh vàng vẽ tay quanh số, mũi tên viết tay chỉ sang dòng giải thích
const SoLon = (c: Ctx) => {
  const {g, ms, f, fps} = c; const s = spring({frame: f - 2, fps, config: {damping: 10, stiffness: 120}}); const doc = c.pt && !c.cp;
  const so = g.title || ''; const ss = fz(so, c.cp ? 480 : doc ? c.bw * .8 : c.bw * .42, c.cp ? 360 : c.bh * .45, c.cp ? 300 : 460); const bw = Math.min(so.length * ss * .55 + ss * .5, c.cp ? 560 : c.bw * .6);
  const khoi = <div style={{position: 'relative', width: bw, height: ss * 1.3, display: 'grid', placeItems: 'center', flexShrink: 0}}>
    <Khoanh w={bw} h={ss * 1.3} draw={pr(ms, 350, 700)} sw={9}/>
    <div style={{fontFamily: 'Anton', fontSize: ss, color: C.white, lineHeight: 1, transform: `scale(${lerp(.3, 1, s)})`, whiteSpace: 'nowrap'}}>{so}</div></div>;
  const chu = g.subtitle ? <div style={{display: 'flex', alignItems: 'center', gap: 20, flexDirection: doc ? 'column' : 'row'}}>
    <svg width={130} height={90} viewBox="0 0 130 90" style={{transform: doc ? 'rotate(90deg)' : undefined, flexShrink: 0}}><path d="M6 70 C 40 10, 80 10, 118 40 M100 22 L120 42 L94 50" fill="none" stroke={C.gold}
      strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - pr(ms, 800, 400)}/></svg>
    <div style={{opacity: pr(ms, 1000, 400)}}><Txt t={g.subtitle} w={c.cp ? c.bw - bw - 260 : doc ? c.bw * .84 : c.bw * .3} h={c.cp ? 300 : doc ? 300 : 420} max={c.cp ? 70 : 96} color={C.gold} align={doc ? 'center' : 'left'}/></div></div> : null;
  return <div style={{position: 'absolute', inset: c.cp ? 30 : 0, display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: 30}}>{khoi}{chu}</div>;
};

// EX28 so sánh: khối đỏ "vấn đề" chiếm trọn rồi co sang trái, khối xanh "giải pháp" mở ra; mỗi ý có dấu ✗ / ✓ tự vẽ
const SoSanh = (c: Ctx) => {
  const {g, ms} = c; const L = g.left || {}, R = g.right || {}; const doc = c.pt && !c.cp; const pad = c.cp ? 26 : c.pt ? 70 : 100; const at = g.compareAtMs ?? 1300;
  const th = g.title ? (c.cp ? 60 : 140) : 0; const W = c.bw - pad * 2, H = c.bh - pad * 2 - th; const k = pr(ms, at, 600); const gap = c.cp ? 20 : 36;
  const kt = (phai: boolean) => doc ? {w: W, h: phai ? (H - gap) / 2 * k : lerp(H, (H - gap) / 2, k)} : {w: phai ? (W - gap) / 2 * k : lerp(W, (W - gap) / 2, k), h: H};
  const khoi = (S: {title?: string; items?: string[]}, phai: boolean) => {const {w, h} = kt(phai); const ds = S.items || []; const iw = doc ? W : (W - gap) / 2; const ihh = doc ? (H - gap) / 2 : H;
    const ih = Math.min(c.cp ? 70 : 110, (ihh * .6) / Math.max(1, ds.length));
    return <div style={{width: w, height: h, overflow: 'hidden', borderRadius: 22, background: phai ? '#123E28' : '#3A1418', border: `3px solid ${phai ? C.green : C.red}`, flexShrink: 0, opacity: phai ? k : 1}}>
      <div style={{width: iw, height: ihh, boxSizing: 'border-box', padding: c.cp ? 20 : 36, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: c.cp ? 6 : 12}}>
        <Txt t={S.title} w={iw - (c.cp ? 40 : 72)} h={ihh * .25} max={c.cp ? 58 : 84} color={phai ? C.green : C.red}/>
        {ds.map((x, i) => <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, height: ih}}>
          <Icon name={phai ? 'check' : 'close'} size={ih * .6} color={phai ? C.green : C.red} draw={pr(ms, (phai ? at + 300 : 200) + i * 180, 400)}/>
          <Txt t={x} w={iw - ih * .6 - (c.cp ? 60 : 100)} h={ih * .92} max={c.cp ? 48 : 52} f="B" color={C.white}/></div>)}
      </div></div>;};
  return <div style={{position: 'absolute', inset: pad}}>
    <div style={{height: th}}>{TieuDe(c, W, th * .9)}</div>
    <div style={{display: 'flex', flexDirection: doc ? 'column' : 'row', gap: gap * k, height: H, opacity: pr(ms, 0, 400)}}>{khoi(L, false)}{khoi(R, true)}</div>
  </div>;
};

// EX29 biểu đồ thanh ngang: nhãn trái, thanh trượt dài ra có quán tính, thanh cuối vàng sáng, số Anton cuối thanh
const BieuDo = (c: Ctx) => {
  const {g, ms, f, fps} = c; const it = g.items || []; const n = it.length || 1; const pad = c.cp ? 28 : c.pt ? 80 : 120;
  const th = g.title ? (c.cp ? 80 : c.pt ? 200 : 150) : 0; const W = c.bw - pad * 2, H = c.bh - pad * 2 - th; const doc = c.pt && !c.cp;
  const max = Math.max(1e-9, ...it.map((x) => Math.abs(Number(x.value) || 0))); const rh = Math.min(c.cp ? 110 : doc ? 230 : 200, H / n);
  const lw = doc ? W : W * .28; const vw = doc ? 0 : 0; const bmax = doc ? W - 260 : W - lw - 270;
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{height: th}}>{TieuDe(c, W, th * .9)}</div>
    {it.map((x, i) => {const at = luc(c, x, i, n); const s = spring({frame: f - (at * fps) / 1000, fps, config: {damping: 14, stiffness: 80}}); const v = Number(x.value) || 0;
      const le = (String(x.value).split('.')[1] || '').length; const cuoi = i === n - 1; const len = Math.max(8, (Math.abs(v) / max) * bmax * s);
      return <div key={i} style={{height: rh, display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: doc ? 'flex-start' : 'center', justifyContent: 'center', gap: doc ? 8 : 24, opacity: Math.min(1, s * 3) + vw}}>
        <Txt t={x.label} w={doc ? W : lw} h={doc ? rh * .36 : rh * .8} max={c.cp ? 52 : doc ? 56 : 54} f="B" color={C.white} align={doc ? 'left' : 'right'}/>
        <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
          <div style={{width: len, height: rh * (doc ? .4 : .56), borderRadius: 12, background: cuoi ? C.gold : '#384255', boxShadow: cuoi ? '0 0 30px #FFD64050' : 'none'}}/>
          <div style={{fontFamily: 'Anton', fontSize: Math.min(rh * .55, fz(soDep(v, le) + (g.unit || ''), 240, rh * .7, 90)), color: cuoi ? C.gold : C.white, whiteSpace: 'nowrap'}}>
            {soDep(v * Math.min(1, s), le)}<span style={{fontSize: '.6em', marginLeft: 4}}>{g.unit}</span></div></div>
      </div>;})}
  </div>;
};

const MAU: Record<string, (c: Ctx) => React.ReactNode> = {
  EX01: TrichDan, EX02: BongThoai, EX03: TheIcon, EX04: CanhBao, EX05: GoChu, EX06: EmojiNoi, EX07: NutCta, EX08: MuiTen, EX09: ThongBao, EX10: TheAnh,
  EX11: ChuSauNguoi, EX12: TenChucDanh,
  EX20: Checklist, EX21: TheViec, EX22: TheNhom, EX23: SoDo, EX24: DongTG, EX25: Buoc, EX26: DemSo, EX27: SoLon, EX28: SoSanh, EX29: BieuDo,
};
const BANG = ['EX20', 'EX21', 'EX22', 'EX23', 'EX24', 'EX25', 'EX26', 'EX27', 'EX28', 'EX29'];

export const Tisa26: React.FC<TP> = (g) => {
  const f = useCurrentFrame(); const {fps, width: W, height: H} = useVideoConfig(); const ms = (f / fps) * 1000; const dur = g.durationMs;
  const pt = H > W; const VW = pt ? 1080 : 1920; const VH = (H * VW) / W; const sc = W / VW; const ra = pr(ms, dur - 260, 240);
  const ve = MAU[g.templateId]; const bang = BANG.includes(g.templateId);
  let noi: React.ReactNode;
  if (g.compact && bang) { // bản phủ nhỏ: khung ảo 1600×560 sát đáy, nền navy viền xám-xanh, gờ vàng trên
    const BW = 1600, BH = 560; const k = (VW * (pt ? .94 : .66)) / BW; const a = pr(ms, 0, 500);
    noi = <div style={{position: 'absolute', width: BW, height: BH, left: (VW - BW * k) / 2, top: VH - BH * k - VH * .06, transform: `scale(${k}) perspective(1600px) rotateY(${(1 - a) * -18}deg)`,
      transformOrigin: 'top left', background: '#07111Ff0', border: `3px solid ${VIEN}`, borderTop: `8px solid ${C.gold}`, borderRadius: 24, boxShadow: '0 20px 50px #0009', overflow: 'hidden', opacity: a}}>
      {ve({g, ms, f, fps, bw: BW, bh: BH, pt, cp: true, dur})}</div>;
  } else noi = ve ? ve({g, ms, f, fps, bw: VW, bh: VH, pt, cp: !!g.compact, dur}) : null;
  return <AbsoluteFill style={{background: g.transparent ? 'transparent' : C.dark}}>
    {!g.transparent && <AbsoluteFill style={{backgroundImage: 'linear-gradient(#ffffff05 1px,transparent 1px),linear-gradient(90deg,#ffffff05 1px,transparent 1px)', backgroundSize: '64px 64px'}}/>}
    <div style={{position: 'absolute', width: VW, height: VH, transform: `scale(${sc})`, transformOrigin: 'top left', fontFamily: 'Be Vietnam Pro', color: C.white,
      opacity: 1 - ra, translate: `0 ${-ra * 14}px`}}>{noi}</div>
  </AbsoluteFill>;
};
export const laMoi = (id: string) => /^EX\d\d$/.test(id);
