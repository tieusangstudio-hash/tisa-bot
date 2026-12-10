// Bộ mẫu GX (Gold System) cho 26 kiểu graphic chung của TISA: cùng ngôn ngữ thiết kế GS
// (nền than, vàng #F4DA68, thẻ kem, chữ Anton + Be Vietnam Pro, nét vàng mảnh, nhãn ma "SYSTEM").
// Khung ảo 1920×1080 (ngang) / 1080×H (dọc) rồi phóng theo khổ thật. compact=true: bản phủ nhỏ khi đang chiếu cảnh quay màn hình.
import React from 'react';
import {AbsoluteFill, Img, useCurrentFrame, useVideoConfig, interpolate, Easing, spring} from 'remotion';
import {C, clamp, asset} from './primitives';

export type It = {label: string; detail?: string; value?: number | string; atMs?: number; icon?: string};
export type TP = {
  templateId: string; title?: string; subtitle?: string; lead?: string; items?: It[];
  left?: {title?: string; items?: string[]}; right?: {title?: string; items?: string[]};
  value?: number; from?: number; unit?: string; dir?: string; image?: string; icon?: string; iconLine?: string;
  app?: string; tail?: string; tilt?: number; compact?: boolean; transparent?: boolean; durationMs: number; compareAtMs?: number;
};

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
// hệ số bề rộng ký tự: Anton hẹp, Be Vietnam Pro đậm rộng hơn (chữ hoa rộng nhất)
const heSo = (t: string, font: 'A' | 'B') => {
  const s = String(t).replace(/\s/g, ''); const hoa = s.length ? s.split('').filter((c) => c !== c.toLowerCase()).length / s.length : 0;
  return font === 'A' ? .5 : hoa > .6 ? .72 : .62;
};
// cỡ chữ lớn nhất để câu nằm gọn trong khung w×h (xuống dòng theo từ)
export const fz = (t: string, w: number, h: number, max: number, font: 'A' | 'B' = 'A', lh = 1.2, min = 14) => {
  t = String(t || ''); const k = heSo(t, font);
  const dai = Math.max(1, ...t.split(/\s+/).map((x) => x.length));
  for (let s = max; s > min; s -= 1) {
    const cpl = Math.floor(w / (s * k));
    if (cpl < dai) continue;
    if (dong(t, cpl) * s * lh <= h) return s;
  }
  return min;
};
const Txt: React.FC<{t?: string; w: number; h: number; max: number; f?: 'A' | 'B'; color?: string; weight?: number; align?: any; lh?: number; italic?: boolean; style?: React.CSSProperties}> =
  ({t = '', w, h, max, f = 'A', color = C.white, weight, align = 'left', lh = 1.2, italic, style}) => {
    const s = fz(t, w, h, max, f, lh);
    return <div style={{width: w, fontFamily: f === 'A' ? 'Anton' : 'Be Vietnam Pro', fontWeight: weight ?? (f === 'A' ? 400 : 800), fontSize: s, lineHeight: lh,
      color, textAlign: align, whiteSpace: 'pre-line', fontStyle: italic ? 'italic' : 'normal', ...style}}>{t}</div>;
  };
const Ghost: React.FC<{t: string; size: number; style?: React.CSSProperties}> = ({t, size, style}) =>
  <div style={{fontFamily: 'Anton', fontSize: size, color: '#ffffff09', letterSpacing: 4, position: 'absolute', whiteSpace: 'nowrap', ...style}}>{t}</div>;
const LineIcon: React.FC<{name?: string; size: number; color?: string}> = ({name, size, color = C.dark}) =>
  name ? <Img src={asset('icons/' + name + '.svg')} style={{width: size, height: size, filter: color === C.dark ? 'brightness(0)' : 'none'}}/> : null;
const Check: React.FC<{size: number; draw: number; color?: string}> = ({size, draw, color = C.dark}) =>
  <svg width={size} height={size} viewBox="0 0 64 64"><path d="M14 33l12 12 26-27" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw}/></svg>;
const soDep = (v: number, le: number) => v.toLocaleString('vi-VN', {minimumFractionDigits: le, maximumFractionDigits: le});

type Ctx = {g: TP; ms: number; f: number; fps: number; bw: number; bh: number; pt: boolean; cp: boolean; dur: number};
const buoc = (c: Ctx, n: number) => Math.max(260, Math.min(750, (c.dur - 1300) / Math.max(1, n)));
const luc = (c: Ctx, it: It | undefined, i: number, n: number) => it?.atMs ?? 300 + i * buoc(c, n);

// ================= LỚP PHỦ =================
// GX13 tiêu đề: căn trái, thanh vàng dọc, số ma "01" phía sau, 2 dòng trượt ra từ sau mặt nạ
const TieuDe = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 900 : 1100; const [d1, d2] = [(g.title || '').split('\n')[0] || '', (g.title || '').split('\n').slice(1).join(' ')];
  const a = pr(ms, 80, 500), b = pr(ms, 300, 520), bar = pr(ms, 0, 380);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .2 : .12), width: w, paddingLeft: 44}}>
    <div style={{position: 'absolute', left: 0, top: 6, bottom: 6, width: 9, background: C.gold, transform: `scaleY(${bar})`, transformOrigin: 'top'}}/>
    <div style={{overflow: 'hidden', perspective: 900}}><div style={{transform: `translateY(${(1 - a) * 110}%) rotateX(${(1 - a) * -60}deg)`, transformOrigin: 'bottom'}}>
      <Txt t={d1} w={w - 44} h={c.pt ? 150 : 140} max={c.pt ? 110 : 120} color={C.white}/></div></div>
    {d2 && <div style={{overflow: 'hidden', perspective: 900}}><div style={{transform: `translateY(${(1 - b) * 110}%) rotateX(${(1 - b) * -60}deg)`, transformOrigin: 'bottom'}}>
      <Txt t={d2} w={w - 44} h={c.pt ? 170 : 160} max={c.pt ? 130 : 140} color={C.gold}/></div></div>}
    <div style={{height: 2, background: '#F4DA6866', marginTop: 14, width: `${pr(ms, 500, 600) * 100}%`}}/>
  </div>;
};

// GX12 dấu mốc: con dấu khung vàng đôi, đóng mạnh từ lớn xuống, có dư ảnh
const DauMoc = (c: Ctx) => {
  const {g, ms, f, fps} = c; const s = spring({frame: f - 3, fps, config: {damping: 11, stiffness: 170, mass: .7}});
  const w = c.pt ? 860 : 980; const sc = lerp(2.3, 1, s); const xoay = g.tilt ?? -6;
  const echo = pr(ms, 200, 500);
  const the = (op: number, k: number) => <div style={{position: 'absolute', inset: 0, border: `7px solid ${C.gold}`, outline: `2px solid ${C.gold}`, outlineOffset: 10,
    opacity: op, transform: `scale(${k})`}}/>;
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .5 : .42), width: w, transform: `rotate(${xoay}deg) scale(${sc})`, opacity: Math.min(1, s * 1.6)}}>
    {the(1, 1)}{the((1 - echo) * .6, 1 + echo * .18)}
    <div style={{padding: '34px 46px', background: '#101216d0'}}><Txt t={g.title} w={w - 92} h={c.pt ? 300 : 230} max={130} color={C.gold} align="center" lh={1.15}/></div>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y], i) => <div key={i} style={{position: 'absolute', width: 22, height: 22, background: C.gold,
      left: x < 0 ? -30 : undefined, right: x > 0 ? -30 : undefined, top: y < 0 ? -30 : undefined, bottom: y > 0 ? -30 : undefined}}/>)}
  </div>;
};

// GX01 trích dẫn: thẻ kem lật trục dọc, ngoặc kép vàng lớn, chữ Anton tối
const TrichDan = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 900 : 1080; const a = pr(ms, 60, 650);
  const [d1, ...rest] = (g.title || '').split('\n');
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .2 : .1), width: w, perspective: 1600}}>
    <div style={{background: C.cream, borderRadius: 26, padding: '58px 56px 42px', boxShadow: '0 30px 60px #0007', transformOrigin: 'left center',
      transform: `rotateY(${(1 - a) * -75}deg) rotate(${-2.5 * a}deg)`, opacity: Math.min(1, a * 2)}}>
      <div style={{position: 'absolute', top: -70, left: 34, fontFamily: 'Anton', fontSize: 210, lineHeight: 1, color: C.gold, textShadow: '0 6px 0 #101216'}}>“</div>
      <Txt t={d1} w={w - 112} h={c.pt ? 230 : 200} max={c.pt ? 92 : 100} color={C.dark}/>
      {rest.length > 0 && <div style={{display: 'inline-block', background: C.dark, padding: '6px 20px', marginTop: 16, transform: `scaleX(${pr(ms, 450, 450)})`, transformOrigin: 'left'}}>
        <Txt t={rest.join(' ')} w={w - 150} h={c.pt ? 140 : 110} max={c.pt ? 64 : 62} color={C.gold}/></div>}
      <div style={{height: 2, background: '#23232330', marginTop: 26}}/>
    </div>
  </div>;
};

// GX02 bóng thoại: thẻ than viền vàng, ba chấm "đang gõ" rồi câu hỏi, nảy theo trục X
const BongThoai = (c: Ctx) => {
  const {g, ms, f, fps} = c; const s = spring({frame: f - 2, fps, config: {damping: 12, stiffness: 140}});
  const phai = g.tail !== 'trai'; const w = c.pt ? 840 : 900; const hienChu = ms > 520;
  return <div style={{position: 'absolute', left: (c.bw - w) / 2 + (phai ? 60 : -60), top: c.bh * (c.pt ? .3 : .2), width: w, perspective: 1200,
    transform: `translateY(${Math.sin(ms / 420) * 5}px)`}}>
    <div style={{transform: `rotateX(${(1 - s) * 55}deg) scale(${lerp(.6, 1, s)})`, transformOrigin: phai ? '85% 100%' : '15% 100%', opacity: Math.min(1, s * 1.5)}}>
      <div style={{background: C.card, border: `3px solid ${C.gold}`, borderRadius: 34, padding: '40px 50px', position: 'relative', boxShadow: '0 25px 50px #0008'}}>
        {hienChu ? <Txt t={g.title} w={w - 106} h={c.pt ? 300 : 230} max={c.pt ? 84 : 86} color={C.white} align="center" style={{opacity: pr(ms, 520, 300)}}/>
          : <div style={{display: 'flex', gap: 22, justifyContent: 'center', height: 90, alignItems: 'center'}}>{[0, 1, 2].map((i) =>
            <div key={i} style={{width: 26, height: 26, borderRadius: 13, background: C.gold, opacity: .3 + .7 * Math.abs(Math.sin(ms / 160 - i * .7))}}/>)}</div>}
        <svg width={90} height={70} viewBox="0 0 90 70" style={{position: 'absolute', bottom: -64, [phai ? 'right' : 'left']: 90, transform: phai ? undefined : 'scaleX(-1)'}}>
          <path d="M8 0 L70 0 L86 66 Z" fill={C.card}/><path d="M6 2 L86 66 L70 2" fill="none" stroke={C.gold} strokeWidth={3}/></svg>
      </div>
    </div>
  </div>;
};

// GX03 thẻ icon: ô vàng vuông lật 180° (mặt sau tối), icon nét, hai dòng chữ bên phải
const TheIcon = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 960 : 1180; const o = c.pt ? 210 : 230; const a = pr(ms, 0, 700);
  const [d1, ...d2] = (g.title || '').split('\n');
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .22 : .12), width: w, display: 'flex', alignItems: 'center', gap: 40}}>
    <div style={{width: o, height: o, flexShrink: 0, perspective: 900}}>
      <div style={{width: o, height: o, borderRadius: 30, background: a > .5 ? C.gold : C.card, border: `3px solid ${C.gold}`, display: 'grid', placeItems: 'center',
        transform: `rotateY(${(1 - a) * 180}deg)`, boxShadow: '0 20px 40px #0007'}}>
        {a > .5 && (g.icon ? <Img src={g.icon} style={{width: o * .62, height: o * .62, objectFit: 'contain'}}/> : <LineIcon name={g.iconLine || 'check'} size={o * .58}/>)}
      </div>
    </div>
    <div style={{opacity: pr(ms, 250, 400), transform: `translateX(${(1 - pr(ms, 250, 500)) * -40}px)`}}>
      <Txt t={d1} w={w - o - 40} h={c.pt ? 110 : 90} max={c.pt ? 54 : 52} f="B" color={C.white}/>
      <Txt t={d2.join(' ')} w={w - o - 40} h={c.pt ? 200 : 170} max={c.pt ? 110 : 112} color={C.gold}/>
    </div>
  </div>;
};

// GX04 cảnh báo: tấm than viền đỏ, tam giác "!" đỏ, dải sọc chéo, rung tắt dần
const CanhBao = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 960 : 1200; const a = pr(ms, 0, 380); const rung = Math.sin(ms / 28) * 18 * Math.max(0, 1 - ms / 650);
  const soc = `repeating-linear-gradient(-45deg,${C.red} 0 22px,#101216 22px 44px)`;
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .24 : .13), width: w, transform: `translateX(${rung}px) scale(${lerp(.8, 1, a)})`, opacity: a}}>
    <div style={{height: 16, background: soc, backgroundSize: `${pr(ms, 100, 600) * 100}% 100%`, backgroundRepeat: 'no-repeat'}}/>
    <div style={{background: '#101216ee', border: `3px solid ${C.red}`, borderTop: 'none', borderBottom: 'none', display: 'flex', alignItems: 'center', gap: 34, padding: '30px 40px'}}>
      <svg width={130} height={116} viewBox="0 0 130 116" style={{flexShrink: 0, transform: `scale(${1 + .06 * Math.sin(ms / 110)})`}}>
        <path d="M65 6 L124 110 L6 110 Z" fill={C.red} stroke={C.red} strokeWidth={8} strokeLinejoin="round"/>
        <rect x={58} y={38} width={14} height={42} rx={4} fill="#fff"/><rect x={58} y={88} width={14} height={13} rx={4} fill="#fff"/></svg>
      <Txt t={g.title} w={w - 250} h={c.pt ? 250 : 170} max={c.pt ? 92 : 96} color={C.white}/>
    </div>
    <div style={{height: 16, background: soc, backgroundSize: `${pr(ms, 100, 600) * 100}% 100%`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right'}}/>
  </div>;
};

// GX05 gõ chữ: thẻ lệnh tối, nhãn "INPUT ›", chữ hiện từng ký tự, con trỏ khối vàng
const GoChu = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 960 : 1280; const t = g.title || ''; const a = pr(ms, 0, 450);
  const toc = Math.max(18, t.length / Math.max(.8, (c.dur - 1100) / 1000)); const n = Math.min(t.length, Math.floor(Math.max(0, ms - 350) / 1000 * toc));
  const s = fz(t, w - 120, c.pt ? 330 : 230, c.pt ? 66 : 70, 'B', 1.3);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .22 : .12), width: w, perspective: 1400}}>
    <div style={{background: '#101216f0', borderLeft: `8px solid ${C.gold}`, borderRadius: '6px 22px 22px 6px', padding: '28px 40px 36px', boxShadow: '0 22px 45px #0008',
      transform: `translateX(${(1 - a) * -140}px) skewX(${(1 - a) * -10}deg)`, opacity: a}}>
      <div style={{fontFamily: 'Be Vietnam Pro', fontWeight: 700, fontSize: 26, color: C.muted, letterSpacing: 4, marginBottom: 14}}>INPUT ›</div>
      <div style={{fontFamily: 'Be Vietnam Pro', fontWeight: 700, fontSize: s, lineHeight: 1.3, color: C.white, position: 'relative'}}>
        <span style={{visibility: 'hidden'}}>{t}</span>
        <span style={{position: 'absolute', left: 0, top: 0}}>{t.slice(0, n)}<span style={{display: 'inline-block', width: s * .5, height: s * 1.05, background: C.gold, verticalAlign: 'text-bottom',
          marginLeft: 6, opacity: n < t.length || Math.floor(ms / 400) % 2 ? 1 : 0}}/></span>
      </div>
    </div>
  </div>;
};

// GX06 icon nổi: icon 3D trong vòng vàng vẽ dần, xoay một vòng khi vào, tia lấp lánh quanh
const EmojiNoi = (c: Ctx) => {
  const {g, ms, f, fps} = c; const o = c.pt ? 380 : 340; const s = spring({frame: f - 2, fps, config: {damping: 9, stiffness: 110}});
  const vong = pr(ms, 100, 700);
  return <div style={{position: 'absolute', left: (c.bw - o) / 2, top: (c.bh - o) / 2 - (c.pt ? 0 : 40), width: o, height: o, perspective: 1000}}>
    <svg width={o} height={o} viewBox="0 0 100 100" style={{position: 'absolute', inset: 0, transform: `rotate(${-90 + ms / 40}deg)`}}>
      <circle cx={50} cy={50} r={46} fill="#101216b8" stroke={C.gold} strokeWidth={2.2} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - vong}/>
      <circle cx={50} cy={50} r={40} fill="none" stroke="#F4DA6840" strokeWidth={1} strokeDasharray="2 3"/></svg>
    <div style={{position: 'absolute', inset: o * .17, transform: `scale(${s}) rotateY(${(1 - s) * 360}deg) translateY(${Math.sin(ms / 300) * 8}px)`}}>
      {g.icon ? <Img src={g.icon} style={{width: '100%', height: '100%', objectFit: 'contain'}}/> :
        <div style={{width: '100%', height: '100%', display: 'grid', placeItems: 'center', fontFamily: 'Anton', fontSize: o * .45, color: C.gold}}>{g.title || '✦'}</div>}
    </div>
    {[0, 1, 2, 3].map((i) => {const al = Math.max(0, 1 - Math.abs(ms / 1000 - (.45 + i * .16)) / .22); const ag = i * 1.7 + .5;
      return <div key={i} style={{position: 'absolute', left: o / 2 + Math.cos(ag) * o * .56 - 20, top: o / 2 + Math.sin(ag) * o * .56 - 26, color: C.gold, fontSize: 48, opacity: al}}>✦</div>;})}
  </div>;
};

// GX07 nút CTA: nút chữ nhật vàng lật lên, vệt sáng quét, con trỏ bấm, dòng phụ kem
const NutCta = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 900 : 980; const a = pr(ms, 0, 600); const bam = ms > 1150 && ms < 1350 ? .95 : 1;
  const tro = pr(ms, 600, 550);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .22 : .12), width: w, textAlign: 'center', perspective: 1200}}>
    <div style={{position: 'relative', display: 'inline-block', transform: `rotateX(${(1 - a) * 85}deg) scale(${bam})`, transformOrigin: 'bottom', opacity: Math.min(1, a * 2)}}>
      <div style={{background: C.gold, borderRadius: 14, padding: '26px 60px', boxShadow: '0 16px 0 #8E7A2C, 0 30px 50px #0008', overflow: 'hidden', position: 'relative'}}>
        <Txt t={g.title} w={w - 140} h={c.pt ? 230 : 170} max={c.pt ? 96 : 92} color={C.dark} align="center"/>
        <div style={{position: 'absolute', top: 0, bottom: 0, width: 120, left: `${-20 + ((ms / 1600) % 1) * 140}%`, background: 'linear-gradient(90deg,transparent,#ffffffaa,transparent)', transform: 'skewX(-20deg)'}}/>
      </div>
      <svg width={84} height={96} viewBox="0 0 24 28" style={{position: 'absolute', right: -40 + (1 - tro) * 140, bottom: -60 - (1 - tro) * 90, opacity: tro}}>
        <path d="M3 2 L3 22 L8 17 L12 26 L15 24.5 L11 16 L18 16 Z" fill="#fff" stroke={C.dark} strokeWidth={1.4} strokeLinejoin="round"/></svg>
    </div>
    {g.subtitle && <div style={{marginTop: 40, opacity: pr(ms, 500, 400)}}><Txt t={g.subtitle} w={w} h={c.pt ? 110 : 70} max={c.pt ? 46 : 42} f="B" weight={700} italic color={C.cream} align="center"/></div>}
  </div>;
};

// GX08 mũi tên: ba chevron đỏ–vàng chạy lần lượt theo hướng chỉ, nhãn Anton vàng
const MuiTen = (c: Ctx) => {
  const {g, ms} = c; const huong = g.dir || 'xuong'; const ngangHuong = huong === 'trai' || huong === 'phai';
  const goc = {xuong: 0, len: 180, trai: 90, phai: -90}[huong] ?? 0; const a = pr(ms, 0, 450);
  const mt = <div style={{transform: `rotate(${goc}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center', margin: ngangHuong ? '0 20px' : '10px 0'}}>
    {[0, 1, 2].map((i) => <svg key={i} width={150} height={66} viewBox="0 0 150 66" style={{marginTop: -16, opacity: .25 + .75 * Math.max(0, Math.sin(ms / 170 - i * .9))}}>
      <path d="M12 10L75 56L138 10" fill="none" stroke={i === 2 ? C.red : C.gold} strokeWidth={16} strokeLinecap="square"/></svg>)}</div>;
  const w = c.pt ? 860 : 900;
  const nhan = <Txt t={g.title} w={ngangHuong ? w - 260 : w} h={c.pt ? 230 : 170} max={c.pt ? 100 : 104} color={C.gold} align="center"/>;
  const truoc = huong === 'xuong' || huong === 'phai';
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .45 : .32), width: w, display: 'flex', flexDirection: ngangHuong ? 'row' : 'column', alignItems: 'center',
    justifyContent: 'center', opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}>
    {truoc ? nhan : mt}{truoc ? mt : nhan}</div>;
};

// GX09 thông báo: thẻ kem trượt xuống từ trên, lật nhẹ trục X, ô ứng dụng than chữ vàng
const ThongBao = (c: Ctx) => {
  const {g, ms, f, fps} = c; const w = c.pt ? 960 : 1000; const s = spring({frame: f - 2, fps, config: {damping: 13, stiffness: 120}});
  const app = (g.app || 'App').trim(); const viet = app.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .14 : .08), width: w, perspective: 1200}}>
    <div style={{background: C.cream, borderRadius: 30, padding: '30px 34px', display: 'flex', gap: 30, alignItems: 'flex-start', boxShadow: '0 26px 50px #0008',
      transform: `translateY(${(1 - s) * -260}px) rotateX(${(1 - s) * -50}deg)`, transformOrigin: 'top', opacity: Math.min(1, s * 2)}}>
      <div style={{width: 120, height: 120, borderRadius: 26, background: C.dark, flexShrink: 0, display: 'grid', placeItems: 'center', fontFamily: 'Anton', fontSize: 58, color: C.gold}}>{viet}</div>
      <div style={{flex: 1}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: 'Be Vietnam Pro', fontWeight: 700, fontSize: 28, color: '#77705A', letterSpacing: 2}}>
          <span>{app.toUpperCase()}</span><span style={{display: 'flex', alignItems: 'center', gap: 12}}>vừa xong<span style={{width: 16, height: 16, borderRadius: 8, background: C.gold, display: 'inline-block'}}/></span></div>
        <Txt t={g.title} w={w - 220} h={c.pt ? 120 : 70} max={c.pt ? 50 : 48} f="B" color={C.dark} style={{marginTop: 8}}/>
        <Txt t={g.subtitle} w={w - 220} h={c.pt ? 170 : 120} max={c.pt ? 44 : 40} f="B" weight={400} lh={1.35} color={'#3A3B3E'} style={{marginTop: 6}}/>
      </div>
    </div>
  </div>;
};

// GX10 thẻ ảnh: khung kem nghiêng, ảnh phủ, chú thích Anton, góc vàng ngoài khung
const TheAnh = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 900 : 1000; const h = c.pt ? 640 : 560; const a = pr(ms, 0, 750);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: (c.bh - h - 120) / 2, width: w, perspective: 1600}}>
    <div style={{transform: `rotateY(${(1 - a) * 35}deg) rotateX(${(1 - a) * 12}deg) rotate(${lerp(-9, -2.5, a)}deg) scale(${lerp(.8, 1, a)})`, opacity: Math.min(1, a * 2)}}>
      <div style={{background: C.cream, padding: 22, paddingBottom: 18, borderRadius: 10, boxShadow: '0 30px 60px #0009', position: 'relative'}}>
        <div style={{height: h, background: '#1B1D20', overflow: 'hidden', borderRadius: 4, display: 'grid', placeItems: 'center'}}>
          {g.image ? <Img src={g.image} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.08 - .06 * pr(ms, 0, 3000)})`}}/> :
            <div style={{fontFamily: 'Anton', fontSize: 64, color: '#F4DA6855', letterSpacing: 6, border: '2px dashed #F4DA6855', padding: '30px 50px'}}>ẢNH</div>}
        </div>
        {g.title && <div style={{paddingTop: 16}}><Txt t={g.title} w={w - 44} h={c.pt ? 120 : 80} max={64} color={C.dark} align="center"/></div>}
        {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y], i) => <div key={i} style={{position: 'absolute', width: 60, height: 60,
          [x ? 'right' : 'left']: -24, [y ? 'bottom' : 'top']: -24, [`border${y ? 'Bottom' : 'Top'}`]: `7px solid ${C.gold}`, [`border${x ? 'Right' : 'Left'}`]: `7px solid ${C.gold}`,
          opacity: pr(ms, 450, 300)}}/>)}
      </div>
    </div>
  </div>;
};

// GX11 chữ sau người: chữ Anton cực lớn, mỗi dòng dâng lên sau mặt nạ, không nền
const ChuSauNguoi = (c: Ctx) => {
  const {g, ms} = c; const [d1, ...r] = (g.title || '').split('\n'); const d2 = r.join(' ');
  const w = c.bw * (c.cp ? .7 : .94); const k = c.cp ? .45 : 1;
  const dong1 = (t: string, h: number, color: string, at: number) => {const a = pr(ms, at, 700);
    return <div style={{overflow: 'hidden'}}><div style={{transform: `translateY(${(1 - a) * 100}%) scaleY(${lerp(1.4, 1, a)})`, transformOrigin: 'bottom'}}>
      <Txt t={t} w={w} h={h * k} max={(c.pt ? 330 : 400) * k} color={color} align="center" lh={1.05}/></div></div>;};
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.cp ? c.bh * .08 : c.bh * (c.pt ? .14 : .06), width: w}}>
    {dong1(d1, c.pt ? 700 : 520, C.white, 0)}{d2 && dong1(d2, c.pt ? 420 : 330, C.gold, 220)}</div>;
};

// GX14 tên – chức danh: tấm than lật từ cạnh trái, ô vàng góc, tên Anton trắng, dải kem chức danh trượt ra
const TenChucDanh = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 900 : 900; const a = pr(ms, 0, 650); const b = pr(ms, 350, 500);
  return <div style={{position: 'absolute', left: c.pt ? (c.bw - w) / 2 : c.bw * .08, bottom: c.bh * (c.pt ? .22 : .1), width: w, perspective: 1400}}>
    <div style={{transform: `rotateY(${(1 - a) * 85}deg)`, transformOrigin: 'left', opacity: Math.min(1, a * 2), display: 'flex'}}>
      <div style={{width: 26, background: C.gold, flexShrink: 0}}/>
      <div style={{background: '#101216f2', padding: '26px 40px 22px', flex: 1, borderTop: '1px solid #F4DA6855'}}>
        <div style={{fontFamily: 'Be Vietnam Pro', fontWeight: 700, fontSize: 24, color: C.muted, letterSpacing: 6, marginBottom: 6}}>PROFILE</div>
        <Txt t={g.title} w={w - 106} h={c.pt ? 200 : 130} max={c.pt ? 104 : 100} color={C.white}/>
      </div>
    </div>
    {g.subtitle && <div style={{display: 'inline-block', background: C.cream, padding: '10px 26px', marginLeft: 26, clipPath: `inset(0 ${(1 - b) * 100}% 0 0)`}}>
      <Txt t={g.subtitle} w={w - 110} h={c.pt ? 120 : 60} max={c.pt ? 46 : 44} f="B" weight={700} italic color={C.dark}/></div>}
  </div>;
};

// ================= CẢNH BẢNG (toàn màn / bản phủ nhỏ) =================
const TieuDeBang = (c: Ctx, w: number, h: number, align: any = 'center') => c.g.title ?
  <div style={{opacity: pr(c.ms, 0, 400), transform: `translateY(${(1 - pr(c.ms, 0, 500)) * 26}px)`}}>
    <Txt t={c.g.title} w={w} h={h} max={c.cp ? 58 : c.pt ? 96 : 92} color={C.gold} align={align}/></div> : null;

// GX20 checklist: hàng than viền vàng lật xuống trục X, ô tick vàng vẽ dấu
const Checklist = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 34 : c.pt ? 80 : 110;
  const cols = c.cp ? (n <= 3 ? n : Math.ceil(n / 2)) : !c.pt && n > 4 ? 2 : 1; const rows = Math.ceil(n / cols);
  const th = c.g.title ? (c.cp ? 74 : c.pt ? 230 : 150) : 0; const gap = c.cp ? 14 : c.pt ? 30 : 24;
  const rh = Math.min(c.cp ? 120 : c.pt ? 230 : 175, (c.bh - pad * 2 - th - gap * (rows - 1)) / rows);
  const cw = (c.bw - pad * 2 - (cols - 1) * 30) / cols; const o = rh * .56;
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    {!c.cp && <Ghost t="CHECKLIST" size={c.pt ? 150 : 170} style={{top: -pad * .4, left: 0}}/>}
    <div style={{height: th}}>{TieuDeBang(c, c.bw - pad * 2, th * .85, c.cp ? 'left' : 'center')}</div>
    <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols},${cw}px)`, columnGap: 30, rowGap: gap, perspective: 1400}}>
      {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 520); const tick = pr(c.ms, at + 260, 380);
        return <div key={i} style={{height: rh, background: C.card, border: `2px solid ${tick > .5 ? C.gold : '#F4DA6838'}`, borderRadius: 18, display: 'flex', alignItems: 'center',
          gap: rh * .2, padding: `0 ${rh * .22}px`, transform: `rotateX(${(1 - a) * -88}deg)`, transformOrigin: 'top', opacity: Math.min(1, a * 1.8), boxSizing: 'border-box'}}>
          <div style={{width: o, height: o, borderRadius: o, flexShrink: 0, background: tick > 0 ? C.gold : 'transparent', border: `3px solid ${C.gold}`, display: 'grid', placeItems: 'center',
            transform: `scale(${lerp(.6, 1, tick)})`}}><Check size={o * .8} draw={tick}/></div>
          <Txt t={x.label} w={cw - o - rh * .64} h={rh * .84} max={c.cp ? 54 : c.pt ? 72 : 66} f="B" color={C.white}/>
        </div>;})}
    </div>
  </div>;
};

// GX21 thẻ việc: lưới thẻ kem lật trục dọc như lật bài, nhãn số than, xoay lệch nhẹ
const TheViec = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 30 : c.pt ? 80 : 110;
  const cols = c.cp ? Math.min(n, n === 4 ? 4 : 3) : c.pt ? (n <= 3 ? 1 : 2) : n <= 4 ? n : 3; const rows = Math.ceil(n / cols);
  const th = c.g.title ? (c.cp ? 70 : c.pt ? 220 : 150) : 0; const gap = c.cp ? 18 : 34;
  const cw = (c.bw - pad * 2 - gap * (cols - 1)) / cols; const ch = Math.min(c.pt ? 430 : 360, (c.bh - pad * 2 - th - gap * (rows - 1)) / rows);
  const lech = [-3, 2, -1.5, 2.5, -2, 1.5];
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    {!c.cp && <Ghost t="TASKS" size={c.pt ? 170 : 190} style={{top: -pad * .4, right: 0}}/>}
    <div style={{height: th}}>{TieuDeBang(c, c.bw - pad * 2, th * .85)}</div>
    <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols},${cw}px)`, gap, justifyContent: 'center'}}>
      {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 650);
        return <div key={i} style={{perspective: 1200, height: ch}}><div style={{height: '100%', boxSizing: 'border-box', background: a > .5 ? C.cream : '#2A2B2E', borderRadius: 22, padding: ch * .12,
          transform: `rotateY(${(1 - a) * 180}deg) rotate(${lech[i % 6] * a}deg)`, boxShadow: '0 18px 35px #0006', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', opacity: Math.min(1, a * 3)}}>
          {a > .5 && <><div style={{fontFamily: 'Be Vietnam Pro', fontWeight: 700, fontSize: Math.min(30, ch * .12), background: C.dark, color: C.gold, alignSelf: 'flex-start', padding: '3px 14px', borderRadius: 6}}>
            {String(i + 1).padStart(2, '0')}</div>
            <Txt t={x.label} w={cw - ch * .24} h={ch * .55} max={c.cp ? 52 : c.pt ? 72 : 58} f="B" color={C.dark}/>
            <div style={{height: 3, background: C.gold, width: `${pr(c.ms, at + 300, 500) * 60}%`}}/></>}
        </div></div>;})}
    </div>
  </div>;
};

// GX22 thẻ nhóm: khối đầu mục (nhãn vàng + tiêu đề Anton) và cây nhánh vàng nối các việc con
const TheNhom = (c: Ctx) => {
  const {g} = c; const it = g.items || []; const n = it.length || 1; const pad = c.cp ? 30 : c.pt ? 80 : 120;
  const doc = c.pt && !c.cp; const hw = doc ? c.bw - pad * 2 : (c.bw - pad * 2) * (c.cp ? .34 : .38);
  const tw = doc ? c.bw - pad * 2 - 60 : c.bw - pad * 2 - hw - 60; const hh = doc ? 360 : c.bh - pad * 2;
  const th = doc ? c.bh - pad * 2 - hh - 40 : c.bh - pad * 2; const rh = Math.min(c.cp ? 100 : doc ? 200 : 150, th / n);
  const a0 = pr(c.ms, 0, 600);
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: doc ? 'column' : 'row', gap: doc ? 60 : 60, alignItems: doc ? 'stretch' : 'center', justifyContent: 'center'}}>
    <div style={{width: hw, transform: `perspective(1200px) rotateY(${(1 - a0) * 50}deg)`, transformOrigin: 'left', opacity: a0}}>
      {g.lead && <div style={{display: 'inline-block', background: C.gold, color: C.dark, fontFamily: 'Be Vietnam Pro', fontWeight: 800, fontSize: c.cp ? 26 : 34, letterSpacing: 4, padding: '6px 20px', marginBottom: 18}}>{g.lead}</div>}
      <Txt t={g.title} w={hw} h={doc ? 230 : c.cp ? 200 : 420} max={c.cp ? 74 : 130} color={C.white}/>
      <div style={{height: 4, background: C.gold, width: '40%', marginTop: 18}}/>
    </div>
    <div style={{position: 'relative', width: tw, height: rh * n, alignSelf: 'center'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 4, background: C.gold, height: `${pr(c.ms, 200, 900) * (rh * (n - .5))}px`}}/>
      {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 500);
        return <div key={i} style={{position: 'absolute', top: rh * i, left: 0, height: rh, display: 'flex', alignItems: 'center', width: tw}}>
          <div style={{width: 60 * a, height: 4, background: C.gold, flexShrink: 0}}/>
          <div style={{width: 18, height: 18, background: C.gold, transform: `rotate(45deg) scale(${a})`, margin: '0 22px 0 -4px', flexShrink: 0}}/>
          <div style={{opacity: a, transform: `translateX(${(1 - a) * 80}px) skewX(${(1 - a) * -14}deg)`, filter: `blur(${(1 - a) * 6}px)`}}>
            <Txt t={x.label} w={tw - 120} h={rh * .86} max={c.cp ? 52 : c.pt ? 74 : 58} f="B" color={C.cream}/></div>
        </div>;})}
    </div>
  </div>;
};

// GX23 sơ đồ nhánh: tâm tròn viền vàng, đường nét đứt vàng vẽ ra các thẻ than xếp quanh elip
const SoDo = (c: Ctx) => {
  const {g} = c; const it = g.items || []; const n = it.length || 1; const cx = c.bw / 2, cy = c.bh / 2 + (c.cp ? 0 : 30);
  const rx = c.bw * (c.cp ? .36 : c.pt ? .3 : .33), ry = c.bh * (c.cp ? .3 : c.pt ? .28 : .3);
  const hub = Math.min(c.bw, c.bh) * (c.cp ? .36 : c.pt ? .3 : .3); const cw = c.cp ? 330 : c.pt ? 420 : 420, ch = c.cp ? 110 : c.pt ? 170 : 150;
  const goc = (i: number) => (n === 2 ? [Math.PI, 0][i] : -Math.PI / 2 + (i * 2 * Math.PI) / n + (n === 4 ? Math.PI / 4 : 0));
  const a0 = pr(c.ms, 0, 600);
  return <div style={{position: 'absolute', inset: 0}}>
    {!c.cp && <Ghost t="SYSTEM MAP" size={c.pt ? 140 : 170} style={{top: c.bh * .04, left: c.bw * .06}}/>}
    <svg width={c.bw} height={c.bh} style={{position: 'absolute', inset: 0}}>{it.map((x, i) => {const at = luc(c, x, i, n);
      return <line key={i} x1={cx} y1={cy} x2={cx + Math.cos(goc(i)) * rx} y2={cy + Math.sin(goc(i)) * ry} stroke={C.gold} strokeWidth={3} strokeDasharray="10 9"
        pathLength={1} style={{strokeDasharray: 1, strokeDashoffset: 1 - pr(c.ms, at - 150, 450)}}/>;})}</svg>
    <div style={{position: 'absolute', left: cx - hub / 2, top: cy - hub / 2, width: hub, height: hub, borderRadius: hub, background: C.dark, border: `5px solid ${C.gold}`,
      display: 'grid', placeItems: 'center', boxShadow: '0 0 60px #F4DA6830', transform: `scale(${a0})`}}>
      {g.icon ? <Img src={g.icon} style={{width: hub * .55, height: hub * .55, objectFit: 'contain'}}/> :
        <Txt t={g.title || '●'} w={hub * .74} h={hub * .6} max={c.cp ? 60 : 90} color={C.gold} align="center"/>}
    </div>
    {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 550); const px = cx + Math.cos(goc(i)) * rx, py = cy + Math.sin(goc(i)) * ry;
      return <div key={i} style={{position: 'absolute', left: Math.max(6, Math.min(c.bw - cw - 6, px - cw / 2)), top: Math.max(6, Math.min(c.bh - ch - 6, py - ch / 2)), width: cw, height: ch,
        background: C.card, borderTop: `6px solid ${C.gold}`, borderRadius: 14, display: 'grid', placeItems: 'center', boxShadow: '0 16px 30px #0007', boxSizing: 'border-box',
        transform: `perspective(900px) rotateY(${(1 - a) * 70}deg) scale(${lerp(.7, 1, a)})`, opacity: a}}>
        <Txt t={x.label} w={cw - 40} h={ch - 30} max={c.cp ? 48 : 52} f="B" color={C.white} align="center"/></div>;})}
  </div>;
};

// GX24 dòng thời gian: dải tấm chevron, lật kiểu domino khi vào, sáng vàng lần lượt theo lời
const DongTG = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 28 : c.pt ? 70 : 90; const doc = c.pt && !c.cp;
  const th = c.g.title ? (c.cp ? 70 : 150) : 0; const W = c.bw - pad * 2; const H = c.bh - pad * 2 - th;
  const tw = doc ? W : (W + 40 * (n - 1)) / n; const tH = doc ? Math.min(250, (H + 30 * (n - 1)) / n) : Math.min(c.cp ? 320 : 430, H);
  let cur = -1; it.forEach((x, i) => {if (c.ms >= luc(c, x, i, n)) cur = i;});
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{height: th}}>{TieuDeBang(c, W, th * .85)}</div>
    <div style={{display: 'flex', flexDirection: doc ? 'column' : 'row', perspective: 1600}}>
      {it.map((x, i) => {const vao = pr(c.ms, i * 90, 500); const sang = i === cur, qua = i < cur;
        const clip = doc ? 'polygon(0 0,100% 0,100% 78%,50% 100%,0 78%)' : 'polygon(0 0,86% 0,100% 50%,86% 100%,0 100%,14% 50%)';
        const nen = sang ? C.gold : qua ? '#3A3628' : C.card; const chu = sang ? C.dark : qua ? C.gold : C.muted;
        return <div key={i} style={{width: tw, height: tH, marginLeft: !doc && i ? -40 : 0, marginTop: doc && i ? -30 : 0, clipPath: clip, background: nen,
          transform: `rotate${doc ? 'X' : 'Y'}(${(1 - vao) * 90}deg) scale(${sang ? 1 : .97})`, transformOrigin: doc ? 'top' : 'left', display: 'flex', flexDirection: doc ? 'row' : 'column',
          alignItems: 'center', justifyContent: 'center', gap: doc ? 30 : 10, padding: doc ? '0 80px 40px' : `0 ${tw * .17}px`, boxSizing: 'border-box', zIndex: n - i}}>
          <div style={{fontFamily: 'Anton', fontSize: fz(String(x.value || i + 1), doc ? 230 : tw * .6, 120, doc ? 90 : c.cp ? 64 : 96), color: chu, lineHeight: 1, whiteSpace: 'nowrap'}}>{String(x.value || i + 1)}</div>
          <Txt t={x.label} w={doc ? W - 300 : tw * .64} h={doc ? tH * .6 : tH * .45} max={c.cp ? 44 : doc ? 54 : 46} f="B" color={sang ? C.dark : qua ? C.cream : C.muted} align={doc ? 'left' : 'center'}/>
        </div>;})}
    </div>
  </div>;
};

// GX25 bước: ô vàng vuông lật bản lề chứa số Anton tối, nhãn BƯỚC, tiêu đề trắng, dòng phụ kem (toàn màn hoặc phủ nhỏ)
const BuocNho = (c: Ctx) => {
  const {g, ms} = c; const a = pr(ms, 0, 550);
  if (!c.cp) {const o = c.pt ? 420 : 380; const w = c.bw * .8;
    return <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34}}>
      <Ghost t="STEP" size={c.pt ? 260 : 300} style={{top: c.bh * .06, left: c.bw * .06}}/>
      <div style={{width: o, height: o, background: C.gold, display: 'grid', placeItems: 'center', boxShadow: '18px 18px 0 #3A3628', transform: `perspective(1100px) rotateY(${(1 - a) * -90}deg)`, transformOrigin: 'left'}}>
        <Txt t={g.lead} w={o * .9} h={o * .9} max={o * .78} color={C.dark} align="center" lh={1}/></div>
      <div style={{fontFamily: 'Be Vietnam Pro', fontWeight: 800, fontSize: 34, letterSpacing: 12, color: C.muted, opacity: pr(ms, 200, 400)}}>BƯỚC</div>
      <div style={{opacity: pr(ms, 300, 450), transform: `translateY(${(1 - pr(ms, 300, 550)) * 40}px)`, textAlign: 'center'}}>
        <Txt t={g.title} w={w} h={c.pt ? 330 : 200} max={c.pt ? 120 : 120} color={C.white} align="center"/>
        {g.subtitle && <div style={{marginTop: 14}}><Txt t={g.subtitle} w={w} h={c.pt ? 140 : 80} max={c.pt ? 54 : 48} f="B" weight={700} italic color={C.cream} align="center"/></div>}</div>
    </div>;}
  return <div style={{position: 'absolute', inset: 30, display: 'flex', alignItems: 'center', gap: 40}}>
    <div style={{width: 300, height: 300, background: C.gold, display: 'grid', placeItems: 'center', fontFamily: 'Anton', fontSize: 220, color: C.dark, flexShrink: 0,
      transform: `perspective(900px) rotateY(${(1 - a) * -90}deg)`, transformOrigin: 'left'}}>{g.lead}</div>
    <div style={{opacity: pr(ms, 250, 400)}}><Txt t={g.title} w={c.bw - 420} h={300} max={110} color={C.white}/>
      {g.subtitle && <Txt t={g.subtitle} w={c.bw - 420} h={80} max={44} f="B" weight={700} italic color={C.cream}/>}</div>
  </div>;
};

// GX26 đếm số: đồng hồ đo bán nguyệt, cung vàng chạy theo số đếm, đơn vị Anton cạnh số
const DemSo = (c: Ctx) => {
  const {g, ms} = c; const v = g.value ?? 0, from = g.from ?? 0; const le = (String(g.value).split('.')[1] || '').length;
  const t = pr(ms, 250, 1500); const cur = lerp(from, v, t); const R = c.cp ? 200 : c.pt ? 380 : 330;
  const so = soDep(le ? cur : Math.round(cur), le); const ss = fz(so + (g.unit || ''), R * 1.6, R * .7, c.cp ? 150 : 230);
  const arc = <svg width={R * 2 + 40} height={R + 40} viewBox={`${-R - 20} ${-R - 20} ${R * 2 + 40} ${R + 40}`}>
    <path d={`M${-R} 0 A${R} ${R} 0 0 1 ${R} 0`} fill="none" stroke="#2A2B2E" strokeWidth={30}/>
    <path d={`M${-R} 0 A${R} ${R} 0 0 1 ${R} 0`} fill="none" stroke={C.gold} strokeWidth={30} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t}/>
    {Array.from({length: 11}, (_, i) => {const ag = Math.PI + (i / 10) * Math.PI; return <line key={i} x1={Math.cos(ag) * (R - 34)} y1={Math.sin(ag) * (R - 34)}
      x2={Math.cos(ag) * (R - 52)} y2={Math.sin(ag) * (R - 52)} stroke={C.muted} strokeWidth={3}/>;})}
  </svg>;
  const soEl = <div style={{fontFamily: 'Anton', fontSize: ss, color: C.white, lineHeight: 1, whiteSpace: 'nowrap'}}>{so}<span style={{color: C.gold, fontSize: ss * .55, marginLeft: 8}}>{g.unit}</span></div>;
  if (c.cp) return <div style={{position: 'absolute', inset: 30, display: 'flex', alignItems: 'center', gap: 40}}>
    <div style={{position: 'relative', flexShrink: 0}}>{arc}<div style={{position: 'absolute', left: 0, right: 0, bottom: 20, textAlign: 'center'}}>{soEl}</div></div>
    <Txt t={g.title} w={c.bw - R * 2 - 140} h={300} max={64} f="B" color={C.cream}/></div>;
  return <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `scale(${lerp(.9, 1, pr(ms, 0, 600))})`}}>
    <div style={{position: 'relative'}}>{arc}<div style={{position: 'absolute', left: 0, right: 0, bottom: 24, textAlign: 'center'}}>{soEl}</div></div>
    <div style={{marginTop: 40, opacity: pr(ms, 600, 500)}}><Txt t={g.title} w={c.bw * .8} h={c.pt ? 260 : 160} max={c.pt ? 66 : 62} f="B" color={C.cream} align="center"/></div>
  </div>;
};

// GX27 số lớn: chữ số Anton đúc nổi nhiều lớp (chiều sâu), ngả từ sau ra, dải kem dưới
const SoLon = (c: Ctx) => {
  const {g, ms} = c; const a = pr(ms, 0, 800); const sau = Math.round(lerp(2, 14, pr(ms, 200, 700)));
  const so = g.title || ''; const ss = fz(so, c.cp ? 520 : c.bw * .8, c.cp ? 380 : c.bh * .5, c.cp ? 300 : c.pt ? 520 : 480);
  const khoi = <div style={{position: 'relative', fontFamily: 'Anton', fontSize: ss, lineHeight: 1.05, transform: `perspective(1400px) rotateX(${(1 - a) * 65}deg) scale(${lerp(.7, 1, a)})`, whiteSpace: 'nowrap'}}>
    {Array.from({length: sau}, (_, i) => <div key={i} style={{position: 'absolute', left: (sau - i) * 3, top: (sau - i) * 3, color: i === 0 ? '#00000088' : `rgb(${120 - i * 3},${100 - i * 3},${30})`}}>{so}</div>)}
    <div style={{position: 'relative', background: 'linear-gradient(180deg,#FFF1B0,#F4DA68 55%,#C9A93C)', WebkitBackgroundClip: 'text', color: 'transparent'}}>{so}</div></div>;
  const dai = g.subtitle ? <div style={{background: C.cream, padding: '12px 32px', transform: `scaleX(${pr(ms, 500, 500)})`, transformOrigin: 'left', display: 'inline-block'}}>
    <Txt t={g.subtitle} w={c.cp ? c.bw - 700 : c.bw * .74} h={c.cp ? 200 : c.pt ? 220 : 150} max={c.cp ? 56 : 72} color={C.dark} align={c.cp ? 'left' : 'center'}/></div> : null;
  if (c.cp) return <div style={{position: 'absolute', inset: 30, display: 'flex', alignItems: 'center', gap: 50}}>{khoi}{dai}</div>;
  return <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30}}>{khoi}{dai}</div>;
};

// GX28 so sánh: tấm trái tối (gạch chéo đỏ) và tấm phải kem nổi khối, mở như cánh cửa bản lề
const SoSanh = (c: Ctx) => {
  const {g, ms} = c; const L = g.left || {}, R = g.right || {}; const doc = c.pt && !c.cp; const pad = c.cp ? 26 : c.pt ? 70 : 100;
  const th = g.title ? (c.cp ? 60 : 150) : 0; const W = c.bw - pad * 2, H = c.bh - pad * 2 - th; const mid = doc ? 110 : 120;
  const pw = doc ? W : (W - mid) / 2, ph = doc ? (H - mid) / 2 : H; const sw = pr(ms, g.compareAtMs ?? 1200, 750);
  const mat = (S: {title?: string; items?: string[]}, phai: boolean) => {const ds = S.items || []; const ih = Math.min(c.cp ? 70 : 110, (ph * .62) / Math.max(1, ds.length));
    return <div style={{width: pw, height: ph, boxSizing: 'border-box', borderRadius: 22, padding: c.cp ? 22 : 40, background: phai ? C.cream : C.card, border: phai ? 'none' : '2px solid #ffffff22',
      boxShadow: phai ? '0 30px 60px #0009' : 'none', display: 'flex', flexDirection: 'column', gap: c.cp ? 8 : 16}}>
      <Txt t={S.title} w={pw - (c.cp ? 44 : 80)} h={ph * .26} max={c.cp ? 52 : 84} color={phai ? C.dark : C.muted}/>
      <div style={{height: 3, background: phai ? C.gold : '#ffffff22'}}/>
      {ds.map((x, i) => <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, height: ih}}>
        <div style={{width: ih * .5, height: ih * .5, flexShrink: 0, borderRadius: 8, background: phai ? C.gold : 'transparent', border: phai ? 'none' : `3px solid ${C.red}`, display: 'grid', placeItems: 'center'}}>
          {phai ? <Check size={ih * .44} draw={pr(ms, (g.compareAtMs ?? 1200) + 300 + i * 200, 400)}/> :
            <svg width={ih * .3} height={ih * .3} viewBox="0 0 10 10"><path d="M1 1L9 9M9 1L1 9" stroke={C.red} strokeWidth={2}/></svg>}</div>
        <Txt t={x} w={pw - ih * .5 - (c.cp ? 60 : 100)} h={ih * .92} max={c.cp ? 40 : 50} f="B" color={phai ? C.dark : C.white}/></div>)}
    </div>;};
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column'}}>
    <div style={{height: th}}>{TieuDeBang(c, W, th * .85)}</div>
    <div style={{display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: 'center', perspective: 1800}}>
      <div style={{opacity: pr(ms, 0, 450), transform: `translateX(${(1 - pr(ms, 0, 500)) * -60}px)`}}>{mat(L, false)}</div>
      <div style={{width: doc ? W : mid, height: doc ? mid : 120, display: 'grid', placeItems: 'center'}}>
        <svg width={70} height={70} viewBox="0 0 70 70" style={{transform: `rotate(${doc ? 90 : 0}deg) scale(${sw})`}}><path d="M10 35H58M40 15L60 35L40 55" fill="none" stroke={C.gold} strokeWidth={8} strokeLinecap="square"/></svg></div>
      <div style={{transform: `rotate${doc ? 'X' : 'Y'}(${(1 - sw) * (doc ? 90 : -95)}deg)`, transformOrigin: doc ? 'top' : 'left', opacity: sw > 0 ? 1 : 0}}>{mat(R, true)}</div>
    </div>
  </div>;
};

// GX29 biểu đồ cột: cột mọc có nảy, cột cuối vàng, số Anton đếm trên đỉnh, chân đường vàng
const BieuDo = (c: Ctx) => {
  const {g, ms, f, fps} = c; const it = g.items || []; const n = it.length || 1; const pad = c.cp ? 28 : c.pt ? 80 : 110;
  const th = g.title ? (c.cp ? 80 : c.pt ? 200 : 140) : 0; const W = c.bw - pad * 2, H = c.bh - pad * 2 - th;
  const max = Math.max(1e-9, ...it.map((x) => Math.abs(Number(x.value) || 0))); const lab = c.cp ? 56 : c.pt ? 130 : 110; const top = c.cp ? 60 : 110;
  const bw = Math.min(c.pt ? 200 : 240, (W / n) * .62); const hMax = H - lab - top;
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column'}}>
    {!c.cp && <Ghost t="DATA" size={c.pt ? 170 : 200} style={{top: -pad * .3, right: 0}}/>}
    <div style={{height: th}}>{TieuDeBang(c, W, th * .85)}</div>
    <div style={{position: 'relative', height: H}}>
      {[.25, .5, .75, 1].map((k) => <div key={k} style={{position: 'absolute', left: 0, right: 0, bottom: lab + hMax * k, height: 1, background: '#ffffff14'}}/>)}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: lab, height: 4, background: C.gold, transform: `scaleX(${pr(ms, 0, 500)})`}}/>
      {it.map((x, i) => {const at = luc(c, x, i, n); const s = spring({frame: f - (at * fps) / 1000, fps, config: {damping: 12, stiffness: 90}});
        const v = Number(x.value) || 0; const h = (Math.abs(v) / max) * hMax * s; const cuoi = i === n - 1; const le = (String(x.value).split('.')[1] || '').length;
        const cx = (W / n) * (i + .5);
        return <React.Fragment key={i}>
          <div style={{position: 'absolute', left: cx - bw / 2, bottom: lab + 4, width: bw, height: Math.max(0, h), background: cuoi ? C.gold : '#4A4B4F',
            borderRadius: '8px 8px 0 0', boxShadow: cuoi ? '0 0 40px #F4DA6840' : 'none'}}/>
          <div style={{position: 'absolute', left: cx - W / n / 2, width: W / n, bottom: lab + 14 + h, textAlign: 'center', fontFamily: 'Anton', whiteSpace: 'nowrap',
            fontSize: fz(soDep(v, le) + (g.unit || ''), W / n * .9, top, c.cp ? 50 : 84), color: cuoi ? C.gold : C.white, opacity: Math.min(1, s * 2)}}>
            {soDep(v * Math.min(1, s), le)}<span style={{fontSize: '.6em', marginLeft: 4}}>{g.unit}</span></div>
          <div style={{position: 'absolute', left: cx - W / n / 2 + 8, width: W / n - 16, bottom: 0, height: lab - 12, display: 'flex', justifyContent: 'center', opacity: s}}>
            <Txt t={x.label} w={W / n - 16} h={lab - 14} max={c.cp ? 36 : c.pt ? 48 : 52} f="B" color={C.cream} align="center"/></div>
        </React.Fragment>;})}
    </div>
  </div>;
};

const MAU: Record<string, (c: Ctx) => React.ReactNode> = {
  GX01: TrichDan, GX02: BongThoai, GX03: TheIcon, GX04: CanhBao, GX05: GoChu, GX06: EmojiNoi, GX07: NutCta, GX08: MuiTen, GX09: ThongBao,
  GX10: TheAnh, GX11: ChuSauNguoi, GX12: DauMoc, GX13: TieuDe, GX14: TenChucDanh,
  GX20: Checklist, GX21: TheViec, GX22: TheNhom, GX23: SoDo, GX24: DongTG, GX25: BuocNho, GX26: DemSo, GX27: SoLon, GX28: SoSanh, GX29: BieuDo,
};
const BANG = ['GX20', 'GX21', 'GX22', 'GX23', 'GX24', 'GX25', 'GX26', 'GX27', 'GX28', 'GX29'];

export const Tisa26: React.FC<TP> = (g) => {
  const f = useCurrentFrame(); const {fps, width: W, height: H} = useVideoConfig(); const ms = (f / fps) * 1000; const dur = g.durationMs;
  const pt = H > W; const VW = pt ? 1080 : 1920; const VH = (H * VW) / W; const sc = W / VW;
  const ra = pr(ms, dur - 280, 260); // thoát chung: mờ + trôi nhẹ
  const ve = MAU[g.templateId]; const bang = BANG.includes(g.templateId);
  let noi: React.ReactNode;
  if (g.compact && bang) { // bản phủ nhỏ: khung ảo 1600×560 đặt sát đáy, thẻ than mờ viền vàng
    const BW = 1600, BH = 560; const k = (VW * (pt ? .94 : .66)) / BW; const a = pr(ms, 0, 500);
    noi = <div style={{position: 'absolute', width: BW, height: BH, left: (VW - BW * k) / 2, top: VH - BH * k - VH * .06, transform: `scale(${k}) perspective(1600px) rotateX(${(1 - a) * 25}deg)`,
      transformOrigin: 'top left', background: 'linear-gradient(180deg,#1B1D20f2,#101216f2)', border: '2px solid #F4DA6866', borderRadius: 26, boxShadow: '0 20px 50px #0008', overflow: 'hidden', opacity: a}}>
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 10, background: C.gold}}/>
      {ve({g, ms, f, fps, bw: BW, bh: BH, pt, cp: true, dur})}</div>;
  } else noi = ve ? ve({g, ms, f, fps, bw: VW, bh: VH, pt, cp: !!g.compact, dur}) : null;
  const nen = g.transparent ? 'transparent' : 'radial-gradient(ellipse at 50% 70%,#27251c 0%,#101216 60%,#0B0D10 100%)';
  return <AbsoluteFill style={{background: nen}}>
    <div style={{position: 'absolute', width: VW, height: VH, transform: `scale(${sc})`, transformOrigin: 'top left', fontFamily: 'Be Vietnam Pro', color: C.white,
      opacity: 1 - ra, translate: `0 ${-ra * 14}px`}}>{noi}</div>
  </AbsoluteFill>;
};
export const laMoi = (id: string) => /^GX\d\d$/.test(id);
