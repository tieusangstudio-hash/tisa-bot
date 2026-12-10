// Bộ mẫu MX (Magenta Explainer) cho 26 kiểu graphic chung của TISA, cùng ngôn ngữ ME:
// nền mận #100810 có quầng hồng + lưới mảnh, hồng #EC258B phát sáng, thẻ kính gradient mận, vàng #F4BF34 cho hành động,
// chữ Barlow Condensed 900 + Be Vietnam Pro 900, giao diện công cụ (công tắc, cửa sổ ● ● ●), trang tài liệu trắng, hiện dần có nhòe.
// Khung ảo 1920×1080 / 1080×H rồi phóng theo khổ thật. compact=true: bản phủ nhỏ khi đang chiếu cảnh quay màn hình.
import React from 'react';
import {AbsoluteFill, Img, useCurrentFrame, useVideoConfig, interpolate, Easing, spring} from 'remotion';
import {C, Background} from './primitives';

export type It = {label: string; detail?: string; value?: number | string; atMs?: number};
export type TP = {
  templateId: string; title?: string; subtitle?: string; lead?: string; items?: It[];
  left?: {title?: string; items?: string[]}; right?: {title?: string; items?: string[]};
  value?: number; from?: number; unit?: string; dir?: string; image?: string; icon?: string;
  app?: string; tail?: string; tilt?: number; compact?: boolean; transparent?: boolean; durationMs: number; compareAtMs?: number;
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const KINH = 'linear-gradient(145deg,#3D102Eee,#160912ee)', VIEN = '#A1417055';

// ---------- tiện ích ----------
const EZ = Easing.bezier(.16, 1, .3, 1);
const pr = (ms: number, a: number, d = 420) => interpolate(ms, [a, a + d], [0, 1], {...clamp, easing: EZ});
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const dong = (t: string, cpl: number) => {
  let n = 0;
  for (const para of String(t).split('\n')) {
    let cur = 0; n++;
    for (const w of para.split(/\s+/).filter(Boolean)) {if (cur === 0) cur = w.length; else if (cur + 1 + w.length <= cpl) cur += 1 + w.length; else {n++; cur = w.length;}}
  }
  return n;
};
type F = 'C' | 'B';  // C = Barlow Condensed, B = Be Vietnam Pro
const heSo = (t: string, f: F) => {
  const s = String(t).replace(/\s/g, ''); const hoa = s.length ? s.split('').filter((c) => c !== c.toLowerCase()).length / s.length : 0;
  return f === 'C' ? (hoa > .6 ? .5 : .44) : hoa > .6 ? .76 : .64;
};
const fz = (t: string, w: number, h: number, max: number, f: F = 'B', lh = 1.16, min = 14) => {
  t = String(t || ''); const k = heSo(t, f); const dai = Math.max(1, ...t.split(/\s+/).map((x) => x.length));
  for (let s = max; s > min; s -= 1) {const cpl = Math.floor(w / (s * k)); if (cpl < dai) continue; if (dong(t, cpl) * s * lh <= h) return s;}
  return min;
};
const Txt: React.FC<{t?: string; w: number; h: number; max: number; f?: F; color?: string; weight?: number; align?: any; lh?: number; glow?: boolean; style?: React.CSSProperties}> =
  ({t = '', w, h, max, f = 'B', color = C.white, weight = 900, align = 'left', lh = 1.16, glow, style}) =>
    <div style={{width: w, fontFamily: f === 'C' ? 'Barlow Condensed' : 'Be Vietnam Pro', fontWeight: weight, fontSize: fz(t, w, h, max, f, lh), lineHeight: lh, color,
      textAlign: align, whiteSpace: 'pre-line', textShadow: glow ? `0 0 30px ${C.pink}88` : undefined, ...style}}>{t}</div>;
// hiện dần có nhòe (giống Reveal của bộ)
const nhoe = (ms: number, at: number, d = 380) => {const a = pr(ms, at, d); return {opacity: a, filter: `blur(${(1 - a) * 8}px)`};};
const soDep = (v: number, le: number) => v.toLocaleString('vi-VN', {minimumFractionDigits: le, maximumFractionDigits: le});
const Tick: React.FC<{size: number; draw: number; color?: string}> = ({size, draw, color = C.white}) =>
  <svg width={size} height={size} viewBox="0 0 64 64"><path d="M14 33l12 12 26-27" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
    pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw}/></svg>;

type Ctx = {g: TP; ms: number; f: number; fps: number; bw: number; bh: number; pt: boolean; cp: boolean; dur: number};
const buoc = (c: Ctx, n: number) => Math.max(260, Math.min(750, (c.dur - 1300) / Math.max(1, n)));
const luc = (c: Ctx, it: It | undefined, i: number, n: number) => it?.atMs ?? 350 + i * buoc(c, n);
const dangSang = (c: Ctx, n: number) => {let a = -1; (c.g.items || []).forEach((x, i) => {if (c.ms >= luc(c, x, i, n)) a = i;}); return a;};

// ================= LỚP PHỦ =================
// MX01 từ khóa: khung neon hồng phát sáng, chữ Barlow trắng, vệt sáng quét chéo, lật trục Y
const TuKhoa = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 900 : 1100; const a = pr(ms, 0, 550);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .24 : .14), width: w, textAlign: 'center', perspective: 1400}}>
    <div style={{display: 'inline-block', position: 'relative', padding: '18px 46px', border: `4px solid ${C.pink}`, borderRadius: 14, background: '#100810cc', overflow: 'hidden',
      boxShadow: `0 0 34px ${C.pink}99, inset 0 0 24px ${C.pink}55`, transform: `rotateY(${(1 - a) * 80}deg)`, opacity: Math.min(1, a * 2)}}>
      <Txt t={g.title} w={w - 100} h={c.pt ? 260 : 190} max={c.pt ? 120 : 130} f="C" color={C.white} align="center" style={{width: 'auto', maxWidth: w - 100}}/>
      <div style={{position: 'absolute', top: -20, bottom: -20, width: 90, left: `${-30 + pr(ms, 300, 900) * 160}%`, background: 'linear-gradient(90deg,transparent,#ffffff77,transparent)', transform: 'skewX(-20deg)'}}/>
    </div>
  </div>;
};

// MX02 thẻ icon: ô vuông gradient hồng nảy lên có icon 3D, chữ trắng + chữ hồng phát sáng bên phải
const TheIcon = (c: Ctx) => {
  const {g, ms, f, fps} = c; const w = c.pt ? 960 : 1180; const o = c.pt ? 220 : 230; const s = spring({frame: f - 2, fps, config: {damping: 10, stiffness: 120}});
  const [d1, ...r] = (g.title || '').split('\n');
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .22 : .12), width: w, display: 'flex', alignItems: 'center', gap: 40}}>
    <div style={{width: o, height: o, borderRadius: 40, flexShrink: 0, background: `linear-gradient(145deg,${C.pink},#6A0F44)`, display: 'grid', placeItems: 'center',
      boxShadow: `0 0 50px ${C.pink}77`, transform: `translateY(${(1 - s) * 120}px) scale(${lerp(.3, 1, s)}) rotate(${(1 - s) * -20}deg)`}}>
      {g.icon ? <Img src={g.icon} style={{width: o * .62, height: o * .62, objectFit: 'contain'}}/> : <Tick size={o * .6} draw={pr(ms, 300, 500)}/>}</div>
    <div>
      <div style={nhoe(ms, 250)}><Txt t={d1} w={w - o - 40} h={c.pt ? 120 : 90} max={c.pt ? 58 : 56} color={C.white} weight={700}/></div>
      <div style={nhoe(ms, 500)}><Txt t={r.join(' ')} w={w - o - 40} h={c.pt ? 220 : 170} max={c.pt ? 130 : 130} f="C" color={C.pink} glow/></div>
    </div>
  </div>;
};

// MX03 dấu mốc: con dấu viền hồng đôi phát sáng, chữ Barlow, đóng từ to xuống có dư ảnh
const DauMoc = (c: Ctx) => {
  const {g, ms, f, fps} = c; const s = spring({frame: f - 2, fps, config: {damping: 12, stiffness: 180, mass: .7}}); const w = c.pt ? 860 : 960; const e = pr(ms, 200, 600);
  const khung = (op: number, k: number) => <div style={{position: 'absolute', inset: 0, border: `6px solid ${C.pink}`, borderRadius: 10, outline: `2px solid ${C.light}`, outlineOffset: -18,
    boxShadow: `0 0 40px ${C.pink}aa`, opacity: op, transform: `scale(${k})`}}/>;
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .45 : .38), width: w, transform: `rotate(${g.tilt ?? -6}deg) scale(${lerp(2.2, 1, s)})`, opacity: Math.min(1, s * 2)}}>
    {khung(1, 1)}{khung(1 - e, 1 + e * .2)}
    <div style={{padding: '44px 56px', background: '#100810d8', borderRadius: 10}}><Txt t={(g.title || '').toUpperCase()} w={w - 112} h={c.pt ? 300 : 230} max={150} f="C" color={C.white} align="center" glow/></div>
  </div>;
};

// MX04 cảnh báo: thẻ kính mận, tam giác vàng nhấp nháy, viền hồng nhiễu sóng khi vào (rung kiểu glitch)
const CanhBao = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 960 : 1150; const a = pr(ms, 0, 350); const gl = ms < 500 ? (Math.floor(ms / 50) % 2 ? 12 : -12) * (1 - ms / 500) : 0;
  return <div style={{position: 'absolute', left: (c.bw - w) / 2 + gl, bottom: c.bh * (c.pt ? .24 : .13), width: w, opacity: a}}>
    <div style={{background: KINH, border: `3px solid ${C.pink}`, borderRadius: 22, display: 'flex', alignItems: 'center', gap: 34, padding: '30px 40px',
      boxShadow: `${-gl}px 0 0 #00E5FF55, ${gl}px 0 0 ${C.pink}88, 0 25px 50px #0009`}}>
      <svg width={130} height={118} viewBox="0 0 64 58" style={{flexShrink: 0, opacity: .6 + .4 * Math.abs(Math.sin(ms / 160))}}>
        <path d="M32 3 L61 54 L3 54 Z" fill={C.gold} stroke={C.gold} strokeWidth={4} strokeLinejoin="round"/><path d="M32 20 V38 M32 45 V47" stroke={C.dark} strokeWidth={6} strokeLinecap="round"/></svg>
      <Txt t={g.title} w={w - 250} h={c.pt ? 250 : 170} max={c.pt ? 84 : 86} color={C.white}/>
    </div>
  </div>;
};

// MX05 trích dẫn: thẻ kính, ngoặc kép hồng phát sáng, dòng 1 trắng đậm, dòng 2 Barlow hồng; nghiêng trục X khi vào
const TrichDan = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 920 : 1150; const a = pr(ms, 0, 650); const [d1, ...r] = (g.title || '').split('\n');
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .2 : .1), width: w, perspective: 1500}}>
    <div style={{background: KINH, border: `2px solid ${VIEN}`, borderRadius: 26, padding: '60px 60px 44px', boxShadow: '0 30px 60px #0009', position: 'relative',
      transform: `rotateX(${(1 - a) * -60}deg) translateY(${(1 - a) * 60}px)`, transformOrigin: 'top', opacity: Math.min(1, a * 2)}}>
      <div style={{position: 'absolute', top: -60, left: 40, fontFamily: 'Georgia', fontSize: 200, lineHeight: 1, color: C.pink, textShadow: `0 0 40px ${C.pink}`}}>“</div>
      <div style={nhoe(ms, 200)}><Txt t={d1} w={w - 120} h={c.pt ? 200 : 140} max={c.pt ? 70 : 68} color={C.white}/></div>
      {r.length > 0 && <div style={nhoe(ms, 450)}><Txt t={r.join(' ')} w={w - 120} h={c.pt ? 220 : 160} max={c.pt ? 110 : 120} f="C" color={C.pink} glow/></div>}
    </div>
  </div>;
};

// MX06 bóng thoại: bóng chat kiểu ứng dụng nhắn tin (hồng phải / mận trái), ba chấm đang gõ rồi chữ, trượt lên có nảy
const BongThoai = (c: Ctx) => {
  const {g, ms, f, fps} = c; const phai = g.tail !== 'trai'; const w = c.pt ? 860 : 900; const s = spring({frame: f - 2, fps, config: {damping: 11, stiffness: 130}});
  const go = ms < 650;
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .3 : .18), width: w, display: 'flex', justifyContent: phai ? 'flex-end' : 'flex-start'}}>
    <div style={{maxWidth: w, background: phai ? `linear-gradient(135deg,${C.pink},#B0166A)` : KINH, border: phai ? 'none' : `2px solid ${VIEN}`,
      borderRadius: phai ? '40px 40px 8px 40px' : '40px 40px 40px 8px', padding: go ? '30px 40px' : '34px 46px', boxShadow: `0 20px 40px #0008${phai ? `, 0 0 30px ${C.pink}55` : ''}`,
      transform: `translateY(${(1 - s) * 140}px) scale(${lerp(.6, 1, s)})`, transformOrigin: phai ? 'bottom right' : 'bottom left'}}>
      {go ? <div style={{display: 'flex', gap: 16}}>{[0, 1, 2].map((i) => <div key={i} style={{width: 22, height: 22, borderRadius: 22, background: '#fff', opacity: .35 + .65 * Math.abs(Math.sin(ms / 150 - i * .8))}}/>)}</div>
        : <Txt t={g.title} w={w - 92} h={c.pt ? 300 : 230} max={c.pt ? 76 : 74} color="#fff" style={{width: 'auto', maxWidth: w - 92, ...nhoe(ms, 650, 300)}}/>}
    </div>
  </div>;
};

// MX07 tên – chức danh: tấm kính trượt ngang có vạch hồng sáng trên đầu, tên Barlow lớn, chức danh chữ hồng nhạt
const TenChucDanh = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 920 : 860; const a = pr(ms, 0, 600);
  return <div style={{position: 'absolute', left: c.pt ? (c.bw - w) / 2 : c.bw * .07, bottom: c.bh * (c.pt ? .22 : .1), width: w, perspective: 1400}}>
    <div style={{background: KINH, border: `2px solid ${VIEN}`, borderRadius: 22, padding: '26px 40px 30px', overflow: 'hidden', position: 'relative',
      transform: `translateX(${(1 - a) * -200}px) rotateY(${(1 - a) * 40}deg)`, opacity: a, boxShadow: '0 20px 40px #0008'}}>
      <div style={{position: 'absolute', left: 0, top: 0, height: 6, width: `${pr(ms, 200, 600) * 100}%`, background: C.pink, boxShadow: `0 0 20px ${C.pink}`}}/>
      <Txt t={(g.title || '').toUpperCase()} w={w - 80} h={c.pt ? 200 : 130} max={c.pt ? 120 : 112} f="C" color={C.white}/>
      <div style={nhoe(ms, 400)}><Txt t={g.subtitle} w={w - 80} h={c.pt ? 120 : 70} max={c.pt ? 46 : 42} color={C.light} weight={700}/></div>
    </div>
  </div>;
};

// MX08 mũi tên: mũi tên neon hồng nét đứt chạy, nhãn Barlow trắng; nhún theo hướng chỉ
const MuiTen = (c: Ctx) => {
  const {g, ms} = c; const huong = g.dir || 'xuong'; const ngangH = huong === 'trai' || huong === 'phai'; const goc = {xuong: 90, len: -90, trai: 180, phai: 0}[huong] ?? 90;
  const w = c.pt ? 860 : 900; const nhun = Math.sin(ms / 160) * 14;
  const mt = <svg width={220} height={220} viewBox="0 0 220 220" style={{transform: `rotate(${goc}deg) translateX(${nhun}px)`, flexShrink: 0, filter: `drop-shadow(0 0 14px ${C.pink})`}}>
    <path d="M20 110 H170" stroke={C.pink} strokeWidth={18} strokeLinecap="round" strokeDasharray="30 18" strokeDashoffset={-ms / 12}/>
    <path d="M130 60 L190 110 L130 160" fill="none" stroke={C.pink} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round"/></svg>;
  const nhan = <div style={nhoe(ms, 0)}><Txt t={(g.title || '').toUpperCase()} w={ngangH ? w - 260 : w} h={c.pt ? 230 : 170} max={c.pt ? 120 : 124} f="C" color={C.white} align="center" glow/></div>;
  const truoc = huong === 'xuong' || huong === 'phai';
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .42 : .28), width: w, display: 'flex', flexDirection: ngangH ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: 10}}>
    {truoc ? nhan : mt}{truoc ? mt : nhan}</div>;
};

// MX09 thông báo: thẻ kính kiểu thông báo điện thoại, ô ứng dụng hồng, rơi từ trên xuống có lật trục X
const ThongBao = (c: Ctx) => {
  const {g, ms, f, fps} = c; const w = c.pt ? 960 : 980; const s = spring({frame: f - 2, fps, config: {damping: 13, stiffness: 120}});
  const app = (g.app || 'App').trim(); const viet = app.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.bh * (c.pt ? .12 : .07), width: w, perspective: 1300}}>
    <div style={{background: KINH, border: `2px solid ${VIEN}`, borderRadius: 34, padding: '28px 32px', display: 'flex', gap: 28, boxShadow: '0 25px 50px #000a',
      transform: `translateY(${(1 - s) * -280}px) rotateX(${(1 - s) * -55}deg)`, transformOrigin: 'top', opacity: Math.min(1, s * 2)}}>
      <div style={{width: 116, height: 116, borderRadius: 28, background: `linear-gradient(145deg,${C.pink},#6A0F44)`, flexShrink: 0, display: 'grid', placeItems: 'center',
        fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 60, color: '#fff'}}>{viet}</div>
      <div style={{flex: 1}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 28, color: C.muted}}><span>{app}</span><span>bây giờ</span></div>
        <Txt t={g.title} w={w - 210} h={c.pt ? 120 : 70} max={c.pt ? 52 : 50} color={C.white}/>
        <Txt t={g.subtitle} w={w - 210} h={c.pt ? 170 : 120} max={c.pt ? 44 : 40} color={C.light} weight={500} lh={1.35}/>
      </div>
    </div>
  </div>;
};

// MX10 gõ chữ: cửa sổ công cụ (● ● ●) có ô nhập, chữ gõ từng ký tự, con trỏ hồng, nút gửi sáng khi gõ xong
const GoChu = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 960 : 1300; const t = g.title || ''; const a = pr(ms, 0, 450);
  const toc = Math.max(18, t.length / Math.max(.8, (c.dur - 1200) / 1000)); const n = Math.min(t.length, Math.floor(Math.max(0, ms - 350) / 1000 * toc)); const xong = n >= t.length;
  const s = fz(t, w - 260, c.pt ? 300 : 200, c.pt ? 60 : 62, 'B', 1.3);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .22 : .12), width: w, perspective: 1400}}>
    <div style={{background: KINH, border: `2px solid ${VIEN}`, borderRadius: 24, padding: '18px 26px 26px', boxShadow: '0 25px 50px #0009', transform: `rotateX(${(1 - a) * 45}deg) scale(${lerp(.9, 1, a)})`, opacity: a}}>
      <div style={{fontSize: 24, color: C.muted, letterSpacing: 3, marginBottom: 14}}>● ● ● &nbsp; NHẬP LỆNH</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 20, background: '#100810', border: `2px solid ${xong ? C.pink : VIEN}`, borderRadius: 16, padding: '20px 24px'}}>
        <div style={{flex: 1, fontWeight: 700, fontSize: s, lineHeight: 1.3, color: C.white, position: 'relative'}}><span style={{visibility: 'hidden'}}>{t}</span>
          <span style={{position: 'absolute', left: 0, top: 0}}>{t.slice(0, n)}<span style={{display: 'inline-block', width: 4, height: s * 1.1, background: C.pink, verticalAlign: 'text-bottom',
            marginLeft: 3, opacity: !xong || Math.floor(ms / 380) % 2 ? 1 : 0}}/></span></div>
        <div style={{width: 120, height: 84, borderRadius: 16, flexShrink: 0, background: xong ? C.pink : '#51253F', display: 'grid', placeItems: 'center', boxShadow: xong ? `0 0 26px ${C.pink}` : 'none'}}>
          <svg width={44} height={44} viewBox="0 0 64 64"><path d="M6 30L57 7 41 58 28 37z" fill="#fff"/></svg></div>
      </div>
    </div>
  </div>;
};

// MX11 icon nổi: quả cầu sáng hồng, vòng nét đứt xoay quanh, icon 3D nảy lên
const EmojiNoi = (c: Ctx) => {
  const {g, ms, f, fps} = c; const o = c.pt ? 400 : 360; const s = spring({frame: f - 2, fps, config: {damping: 8, stiffness: 110}});
  return <div style={{position: 'absolute', left: (c.bw - o) / 2, top: (c.bh - o) / 2 - 40, width: o, height: o}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: o, background: `radial-gradient(circle,${C.pink}aa,${C.pink}22 55%,transparent 70%)`, opacity: pr(ms, 0, 500), transform: `scale(${1 + .05 * Math.sin(ms / 250)})`}}/>
    <svg width={o} height={o} viewBox="0 0 100 100" style={{position: 'absolute', inset: 0, transform: `rotate(${ms / 18}deg)`, opacity: pr(ms, 200, 400)}}>
      <circle cx={50} cy={50} r={46} fill="none" stroke={C.light} strokeWidth={1.4} strokeDasharray="5 6"/></svg>
    <div style={{position: 'absolute', inset: o * .18, transform: `scale(${s}) translateY(${Math.sin(ms / 300) * 8}px)`}}>
      {g.icon ? <Img src={g.icon} style={{width: '100%', height: '100%', objectFit: 'contain'}}/> : <Txt t={g.title || '!'} w={o * .64} h={o * .64} max={o * .5} f="C" align="center"/>}</div>
  </div>;
};

// MX12 nút CTA: thẻ kính có tiêu đề Barlow, nút vàng chữ nhật bo vừa nhịp đập, viền hồng sáng chạy quanh
const NutCta = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 920 : 1000; const a = pr(ms, 0, 600); const nhip = 1 + .03 * Math.max(0, Math.sin(ms / 170)) * (ms > 800 ? 1 : 0);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, bottom: c.bh * (c.pt ? .2 : .1), width: w, perspective: 1400}}>
    <div style={{background: KINH, border: `3px solid ${C.pink}`, borderRadius: 28, padding: '34px 44px', textAlign: 'center', boxShadow: `0 0 40px ${C.pink}55, 0 25px 50px #0009`,
      transform: `rotateX(${(1 - a) * 70}deg)`, transformOrigin: 'bottom', opacity: Math.min(1, a * 2)}}>
      {g.subtitle && <div style={nhoe(ms, 300)}><Txt t={g.subtitle} w={w - 88} h={c.pt ? 110 : 70} max={c.pt ? 48 : 44} color={C.light} weight={700} align="center"/></div>}
      <div style={{display: 'inline-block', marginTop: 18, background: C.gold, borderRadius: 18, padding: '20px 46px', transform: `scale(${nhip})`, boxShadow: '0 10px 0 #9C7410'}}>
        <Txt t={(g.title || '').toUpperCase()} w={w - 200} h={c.pt ? 200 : 130} max={c.pt ? 96 : 92} f="C" color={C.dark} align="center" style={{width: 'auto', maxWidth: w - 200}}/></div>
    </div>
  </div>;
};

// MX13 thẻ ảnh: ảnh như một trang tài liệu trắng xoay 3D vào (gáy trái), bóng phối cảnh, nhãn hồng dưới
const TheAnh = (c: Ctx) => {
  const {g, ms} = c; const w = c.pt ? 860 : 900, h = c.pt ? 620 : 520; const a = pr(ms, 0, 800);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: (c.bh - h - 120) / 2, width: w, perspective: 1600}}>
    <div style={{background: '#F9F5F6', padding: 16, boxShadow: '0 30px 60px #000b', borderRight: '12px solid #650C49', transform: `rotateY(${(1 - a) * -80}deg) rotate(${-3 * a}deg)`,
      transformOrigin: 'left center', opacity: Math.min(1, a * 2)}}>
      <div style={{height: h, overflow: 'hidden', background: '#E9DCE4', display: 'grid', placeItems: 'center'}}>
        {g.image ? <Img src={g.image} style={{width: '100%', height: '100%', objectFit: 'cover'}}/> : <div style={{fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 80, color: '#C9A8BB'}}>ẢNH</div>}</div>
    </div>
    {g.title && <div style={{textAlign: 'center', marginTop: 22, ...nhoe(ms, 600)}}><Txt t={g.title} w={w} h={c.pt ? 120 : 80} max={c.pt ? 54 : 50} color={C.pink} align="center" glow/></div>}
  </div>;
};

// MX14 chữ sau người: Barlow Condensed 900 cực lớn, dòng 2 hồng phát sáng, chữ hiện từ nhòe và giãn khoảng
const ChuSauNguoi = (c: Ctx) => {
  const {g, ms} = c; const [d1, ...r] = (g.title || '').split('\n'); const w = c.bw * (c.cp ? .7 : .94); const k = c.cp ? .45 : 1;
  const a = pr(ms, 0, 800), b = pr(ms, 250, 800);
  return <div style={{position: 'absolute', left: (c.bw - w) / 2, top: c.cp ? c.bh * .08 : c.bh * (c.pt ? .12 : .04), width: w, textAlign: 'center'}}>
    <div style={{opacity: a, filter: `blur(${(1 - a) * 14}px)`, transform: `scale(${lerp(1.25, 1, a)})`}}>
      <Txt t={(d1 || '').toUpperCase()} w={w} h={(c.pt ? 720 : 560) * k} max={(c.pt ? 420 : 520) * k} f="C" color={C.white} align="center" lh={.98}/></div>
    {r.length > 0 && <div style={{opacity: b, filter: `blur(${(1 - b) * 14}px)`}}>
      <Txt t={r.join(' ').toUpperCase()} w={w} h={(c.pt ? 420 : 330) * k} max={(c.pt ? 300 : 340) * k} f="C" color={C.pink} align="center" lh={.98} glow/></div>}
  </div>;
};

// ================= CẢNH BẢNG (toàn màn / bản phủ nhỏ) =================
const Dau = (c: Ctx, w: number, h: number) => (c.g.title || c.g.lead) ? <div style={nhoe(c.ms, 0)}>
  {c.g.lead && <div style={{fontSize: c.cp ? 24 : 28, color: C.muted, letterSpacing: 4, fontWeight: 700, marginBottom: 8}}>— {c.g.lead.toUpperCase()}</div>}
  <Txt t={c.g.title} w={w} h={h * (c.g.lead ? .7 : .95)} max={c.cp ? 64 : c.pt ? 96 : 92} color={C.white}/></div> : null;

// MX20 checklist: tờ giấy trắng "CHECKLIST", dòng đang nói tô hồng nhạt, ô vuông được tick hồng
const Checklist = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 24 : c.pt ? 70 : 110; const act = dangSang(c, n);
  const th = c.g.title ? (c.cp ? 80 : c.pt ? 200 : 140) : 0; const W = c.bw - pad * 2; const cols = c.cp && n > 3 ? 2 : !c.pt && !c.cp && n > 4 ? 2 : 1; const rows = Math.ceil(n / cols);
  const ph = c.bh - pad * 2 - th; const head = c.cp ? 0 : 90; const rh = Math.min(c.cp ? 120 : c.pt ? 210 : 160, (ph - head - 60) / rows); const cw = (W - 60 - (cols - 1) * 30) / cols;
  const a = pr(c.ms, 0, 600);
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{height: th}}>{Dau(c, W, th * .9)}</div>
    <div style={{background: '#FAF5F8', color: '#301126', borderRadius: 20, padding: '24px 30px', boxShadow: '0 30px 60px #0008', transform: `perspective(1600px) rotateX(${(1 - a) * 35}deg) translateY(${(1 - a) * 80}px)`, opacity: a}}>
      {!c.cp && <div style={{fontSize: 40, fontWeight: 900, borderBottom: '2px solid #E5C7D8', paddingBottom: 18, marginBottom: 10, letterSpacing: 2}}>CHECKLIST</div>}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols},${cw}px)`, columnGap: 30}}>
        {it.map((x, i) => {const at = luc(c, x, i, n); const b = pr(c.ms, at, 400); const o = rh * .42;
          return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: 24, padding: '0 14px', borderBottom: '1px solid #E8CEDD', background: i === act ? '#F9C9E3' : 'transparent', ...nhoe(c.ms, at)}}>
            <div style={{width: o, height: o, border: `3px solid #BC6D98`, display: 'grid', placeItems: 'center', flexShrink: 0, background: i <= act && b > .5 ? C.pink : 'transparent'}}>
              <Tick size={o * .9} draw={i <= act ? pr(c.ms, at + 200, 350) : 0}/></div>
            <Txt t={x.label} w={cw - o - 60} h={rh * .86} max={c.cp ? 52 : c.pt ? 70 : 66} color="#301126" weight={800}/></div>;})}
      </div>
    </div>
  </div>;
};

// MX21 thẻ việc: hàng thẻ kính có số hồng + nhãn trạng thái ("ĐANG LÀM" sáng hồng, "XONG" mờ), thêm dần theo lời
const TheViec = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 24 : c.pt ? 70 : 110; const act = dangSang(c, n);
  const th = c.g.title ? (c.cp ? 70 : c.pt ? 200 : 140) : 0; const W = c.bw - pad * 2; const cols = c.cp ? (n > 3 ? 2 : 1) : !c.pt && n > 3 ? 2 : 1; const rows = Math.ceil(n / cols);
  const gap = c.cp ? 12 : 20; const rh = Math.min(c.cp ? 120 : c.pt ? 230 : 210, (c.bh - pad * 2 - th - gap * (rows - 1)) / rows); const cw = (W - (cols - 1) * 26) / cols;
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{height: th}}>{Dau(c, W, th * .9)}</div>
    <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols},${cw}px)`, columnGap: 26, rowGap: gap, perspective: 1600}}>
      {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 500); const on = i === act; const xong = i < act;
        return <div key={i} style={{height: rh, boxSizing: 'border-box', background: KINH, border: `2px solid ${on ? C.pink : VIEN}`, borderRadius: 20, display: 'flex', alignItems: 'center',
          gap: 26, padding: '0 28px', boxShadow: on ? `0 0 30px ${C.pink}55` : 'none', transform: `rotateY(${(1 - a) * -70}deg) translateX(${(1 - a) * 100}px)`, transformOrigin: 'left', opacity: a * (xong ? .7 : 1)}}>
          <div style={{fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: rh * .5, color: C.pink, width: rh * .6, flexShrink: 0}}>{String(i + 1).padStart(2, '0')}</div>
          <Txt t={x.label} w={cw - rh * .6 - (c.cp ? 220 : 280)} h={rh * .84} max={c.cp ? 50 : c.pt ? 66 : 66} color={C.white} weight={800}/>
          <div style={{marginLeft: 'auto', flexShrink: 0, fontSize: c.cp ? 22 : 28, fontWeight: 900, letterSpacing: 2, padding: '10px 18px', borderRadius: 10,
            background: on ? C.pink : 'transparent', border: `2px solid ${on ? C.pink : VIEN}`, color: on ? '#fff' : C.muted}}>{on ? 'ĐANG LÀM' : xong ? 'XONG ✓' : 'CHỜ'}</div>
        </div>;})}
    </div>
  </div>;
};

// MX22 thẻ nhóm: bảng công cụ (● ● ● + tên nhóm), mỗi việc con một hàng có công tắc bật sang hồng khi tới lượt
const TheNhom = (c: Ctx) => {
  const {g} = c; const it = g.items || []; const n = it.length || 1; const pad = c.cp ? 24 : c.pt ? 70 : 120; const act = dangSang(c, n);
  const W = c.cp ? c.bw - pad * 2 : c.pt ? c.bw - pad * 2 : c.bw * .7; const head = c.cp ? 70 : c.pt ? 230 : 170;
  const cols = c.cp && n > 3 ? 2 : 1; const rows = Math.ceil(n / cols); const rh = Math.min(c.cp ? 110 : c.pt ? 190 : 150, (c.bh - pad * 2 - head - 60) / rows); const cw = (W - 60 - (cols - 1) * 24) / cols;
  const a = pr(c.ms, 0, 600);
  return <div style={{position: 'absolute', left: (c.bw - W) / 2, top: pad, width: W, height: c.bh - pad * 2, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{background: KINH, border: `2px solid ${VIEN}`, borderRadius: 24, padding: '22px 30px', boxShadow: '0 30px 60px #0009', transform: `perspective(1600px) rotateY(${(1 - a) * 30}deg) scale(${lerp(.92, 1, a)})`, opacity: a}}>
      <div style={{display: 'flex', alignItems: c.cp ? 'center' : 'flex-end', gap: 24, borderBottom: `1px solid #753553`, paddingBottom: 16, marginBottom: 8, minHeight: head - 40}}>
        <div style={{flex: 1}}><div style={{fontSize: c.cp ? 20 : 24, color: C.muted, letterSpacing: 3}}>● ● ● &nbsp; {(g.lead || 'BỘ CÔNG CỤ').toUpperCase()}</div>
          <Txt t={g.title} w={W - 80} h={head - (c.cp ? 40 : 70)} max={c.cp ? 50 : 84} f="C" color={C.white}/></div></div>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols},${cw}px)`, columnGap: 24}}>
        {it.map((x, i) => {const at = luc(c, x, i, n); const bat = pr(c.ms, at + 150, 300); const on = i === act;
          return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: 20, padding: '0 16px', borderBottom: '1px solid #602541', background: on ? '#68123F' : 'transparent', ...nhoe(c.ms, at)}}>
            <Txt t={x.label} w={cw - 150} h={rh * .84} max={c.cp ? 46 : c.pt ? 64 : 62} color={C.white} weight={800}/>
            <div style={{marginLeft: 'auto', width: 92, height: 46, borderRadius: 46, background: bat > .5 ? C.pink : '#51253F', padding: 5, boxSizing: 'border-box', flexShrink: 0, boxShadow: bat > .5 ? `0 0 18px ${C.pink}` : 'none'}}>
              <div style={{width: 36, height: 36, borderRadius: 36, background: '#fff', transform: `translateX(${bat * 46}px)`}}/></div>
          </div>;})}
      </div>
    </div>
  </div>;
};

// MX23 sơ đồ nhánh: quả cầu hồng trung tâm, tia sáng gradient hồng bắn ra các thẻ kính quanh elip
const SoDo = (c: Ctx) => {
  const {g} = c; const it = g.items || []; const n = it.length || 1; const cx = c.bw / 2, cy = c.bh / 2 + (c.cp ? 0 : 30);
  const rx = c.bw * (c.cp ? .35 : c.pt ? .3 : .33), ry = c.bh * (c.cp ? .3 : c.pt ? .27 : .3); const hub = Math.min(c.bw, c.bh) * (c.cp ? .34 : .28);
  const cw = c.cp ? 340 : c.pt ? 420 : 420, ch = c.cp ? 110 : 150; const goc = (i: number) => (n === 2 ? [Math.PI, 0][i] : -Math.PI / 2 + (i * 2 * Math.PI) / n + (n === 4 ? Math.PI / 4 : 0));
  return <div style={{position: 'absolute', inset: 0}}>
    <svg width={c.bw} height={c.bh} style={{position: 'absolute', inset: 0}}><defs><linearGradient id="tia" x1="0" x2="1"><stop offset="0" stopColor={C.pink}/><stop offset="1" stopColor={C.light}/></linearGradient></defs>
      {it.map((x, i) => {const at = luc(c, x, i, n); const q = pr(c.ms, at - 200, 400); const ex = cx + Math.cos(goc(i)) * rx * q, ey = cy + Math.sin(goc(i)) * ry * q;
        return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke={C.pink} strokeWidth={6} style={{filter: `drop-shadow(0 0 8px ${C.pink})`}}/>;})}</svg>
    <div style={{position: 'absolute', left: cx - hub / 2, top: cy - hub / 2, width: hub, height: hub, borderRadius: hub, background: `radial-gradient(circle at 35% 30%,${C.light},${C.pink} 45%,#6A0F44)`,
      boxShadow: `0 0 70px ${C.pink}`, display: 'grid', placeItems: 'center', transform: `scale(${pr(c.ms, 0, 500)})`}}>
      {g.icon ? <Img src={g.icon} style={{width: hub * .55, height: hub * .55, objectFit: 'contain'}}/> : <Txt t={(g.title || '').toUpperCase()} w={hub * .76} h={hub * .6} max={c.cp ? 56 : 80} f="C" align="center"/>}</div>
    {it.map((x, i) => {const at = luc(c, x, i, n); const a = pr(c.ms, at, 450); const ex = cx + Math.cos(goc(i)) * rx, ey = cy + Math.sin(goc(i)) * ry;
      return <div key={i} style={{position: 'absolute', left: Math.max(6, Math.min(c.bw - cw - 6, ex - cw / 2)), top: Math.max(6, Math.min(c.bh - ch - 6, ey - ch / 2)), width: cw, height: ch, boxSizing: 'border-box',
        background: KINH, border: `2px solid ${C.pink}`, borderRadius: 18, display: 'grid', placeItems: 'center', padding: 14, transform: `scale(${lerp(.6, 1, a)})`, ...nhoe(c.ms, at)}}>
        <Txt t={x.label} w={cw - 30} h={ch - 26} max={c.cp ? 46 : 54} color={C.white} align="center" weight={800}/></div>;})}
  </div>;
};

// MX24 dòng thời gian: các thẻ "chương" xếp hàng, thẻ đang nói nổi lên + sáng hồng + gạch chân dài, thẻ khác mờ (kiểu mục lục ME03)
const DongTG = (c: Ctx) => {
  const it = c.g.items || []; const n = it.length || 1; const pad = c.cp ? 24 : c.pt ? 70 : 100; const doc = c.pt && !c.cp; const act = Math.max(0, dangSang(c, n));
  const th = c.g.title ? (c.cp ? 70 : 150) : 0; const W = c.bw - pad * 2; const gap = c.cp ? 14 : 22;
  const cols = doc ? 1 : n; const cw = (W - gap * (cols - 1)) / cols; const ch = doc ? Math.min(230, (c.bh - pad * 2 - th - gap * (n - 1)) / n) : Math.min(c.cp ? 360 : 420, c.bh - pad * 2 - th);
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
    <div style={{height: th}}>{Dau(c, W, th * .9)}</div>
    <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols},${cw}px)`, gap, alignItems: 'center'}}>
      {it.map((x, i) => {const on = i === act; const a = pr(c.ms, 120 * i, 450);
        return <div key={i} style={{height: ch * (on || doc ? 1 : .88), boxSizing: 'border-box', background: KINH, border: `2px solid ${on ? C.pink : VIEN}`, borderRadius: 20, padding: c.cp ? 18 : 26,
          display: 'flex', flexDirection: doc ? 'row' : 'column', justifyContent: doc ? 'flex-start' : 'space-between', alignItems: doc ? 'center' : 'stretch', gap: doc ? 30 : 6,
          transform: `translateY(${(1 - a) * 80}px) scale(${on ? 1.04 : 1})`, opacity: a * (on ? 1 : .58), boxShadow: on ? `0 0 34px ${C.pink}66` : 'none', transition: 'none'}}>
          <div style={{fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: fz(String(x.value), doc ? 200 : cw * .8, doc ? ch * .7 : ch * .34, c.cp ? 70 : 100, 'C'), lineHeight: 1,
            color: on ? C.white : C.muted, whiteSpace: 'nowrap', flexShrink: 0}}>{x.value}</div>
          <Txt t={x.label} w={doc ? W - 300 : cw - (c.cp ? 36 : 52)} h={doc ? ch * .7 : ch * .4} max={c.cp ? 48 : doc ? 66 : 62} color={C.white} weight={800}/>
          {!doc && <div style={{height: 4, background: C.pink, width: on ? '100%' : '25%', boxShadow: on ? `0 0 12px ${C.pink}` : 'none'}}/>}
        </div>;})}
    </div>
  </div>;
};

// MX25 bước: số Barlow khổng lồ viền rỗng được tô hồng dần từ dưới lên, nhãn "BƯỚC", tiêu đề trắng + dòng phụ hồng nhạt
const Buoc = (c: Ctx) => {
  const {g, ms} = c; const doc = c.pt && !c.cp; const so = String(g.lead || '').padStart(2, '0'); const ss = c.cp ? 320 : doc ? 520 : 560; const fill = pr(ms, 200, 900);
  const khoi = <div style={{position: 'relative', fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: ss, lineHeight: .9, flexShrink: 0, ...nhoe(ms, 0, 500)}}>
    <div style={{color: 'transparent', WebkitTextStroke: `4px ${C.pink}`}}>{so}</div>
    <div style={{position: 'absolute', inset: 0, color: C.pink, clipPath: `inset(${(1 - fill) * 100}% 0 0 0)`, textShadow: `0 0 50px ${C.pink}`}}>{so}</div></div>;
  const chu = <div style={{textAlign: doc ? 'center' : 'left'}}>
    <div style={{fontSize: c.cp ? 26 : 34, letterSpacing: 10, fontWeight: 900, color: C.muted, ...nhoe(ms, 300)}}>BƯỚC</div>
    <div style={nhoe(ms, 450)}><Txt t={g.title} w={c.cp ? c.bw - 520 : doc ? c.bw * .84 : c.bw * .5} h={c.cp ? 260 : 340} max={c.cp ? 84 : 130} color={C.white} align={doc ? 'center' : 'left'}/></div>
    {g.subtitle && <div style={nhoe(ms, 650)}><Txt t={g.subtitle} w={c.cp ? c.bw - 520 : doc ? c.bw * .84 : c.bw * .48} h={c.cp ? 80 : 120} max={c.cp ? 40 : 54} color={C.light} weight={700} align={doc ? 'center' : 'left'}/></div>}</div>;
  return <div style={{position: 'absolute', inset: c.cp ? 24 : 0, display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: c.cp ? 40 : 70}}>{khoi}{chu}</div>;
};

// MX26 đếm số: thẻ kính, số Barlow hồng chạy, thanh tiến độ hồng phát sáng chạy theo, các vạch mốc 0–25–50–75–100%
const DemSo = (c: Ctx) => {
  const {g, ms} = c; const v = g.value ?? 0, from = g.from ?? 0; const le = (String(g.value).split('.')[1] || '').length; const t = pr(ms, 250, 1500);
  const so = soDep(le ? lerp(from, v, t) : Math.round(lerp(from, v, t)), le); const W = c.cp ? c.bw - 48 : c.pt ? c.bw * .86 : c.bw * .74; const a = pr(ms, 0, 500);
  const ss = fz(so + (g.unit || ''), W * (c.cp ? .45 : .9), c.cp ? 260 : c.pt ? 300 : 320, c.cp ? 230 : 300, 'C');
  const phan = g.unit === '%' ? Math.min(1, Math.abs(lerp(from, v, t)) / 100) : t;
  return <div style={{position: 'absolute', left: (c.bw - W) / 2, top: 0, bottom: 0, width: W, display: 'flex', alignItems: 'center'}}>
    <div style={{width: '100%', background: c.cp ? 'transparent' : KINH, border: c.cp ? 'none' : `2px solid ${VIEN}`, borderRadius: 28, padding: c.cp ? 10 : 50, boxSizing: 'border-box',
      transform: `perspective(1600px) rotateX(${(1 - a) * 30}deg)`, opacity: a}}>
      <div style={{display: 'flex', alignItems: 'flex-end', gap: 40, flexDirection: c.pt && !c.cp ? 'column' : 'row', justifyContent: 'space-between'}}>
        <div style={{fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: ss, lineHeight: .95, color: C.pink, whiteSpace: 'nowrap', textShadow: `0 0 40px ${C.pink}88`}}>{so}<span style={{fontSize: ss * .5, color: C.white, marginLeft: 8}}>{g.unit}</span></div>
        <div style={{...nhoe(ms, 600), paddingBottom: 20}}><Txt t={g.title} w={c.cp ? W * .48 : c.pt ? W - 100 : W * .42} h={c.cp ? 180 : 220} max={c.cp ? 54 : 62} color={C.white} weight={800} align={c.pt && !c.cp ? 'left' : 'right'}/></div>
      </div>
      <div style={{position: 'relative', height: c.cp ? 22 : 30, borderRadius: 30, background: '#51253F', marginTop: c.cp ? 20 : 40}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${phan * 100}%`, borderRadius: 30, background: `linear-gradient(90deg,#B0166A,${C.pink})`, boxShadow: `0 0 24px ${C.pink}`}}/></div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 10, color: C.muted, fontSize: c.cp ? 20 : 24, fontWeight: 700}}>{['0', '25', '50', '75', '100'].map((x) => <span key={x}>{g.unit === '%' ? x + '%' : '|'}</span>)}</div>
    </div>
  </div>;
};

// MX27 số lớn: số Barlow khổng lồ gradient trắng→hồng có quầng, ba vạch sáng quét, dòng giải thích trong thẻ kính bên dưới
const SoLon = (c: Ctx) => {
  const {g, ms, f, fps} = c; const s = spring({frame: f - 2, fps, config: {damping: 12, stiffness: 100}}); const doc = c.pt && !c.cp;
  const so = g.title || ''; const ss = fz(so, c.cp ? 520 : c.bw * .8, c.cp ? 400 : c.bh * .5, c.cp ? 360 : 560, 'C', .95);
  const khoi = <div style={{fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: ss, lineHeight: .95, whiteSpace: 'nowrap', background: `linear-gradient(180deg,#fff 20%,${C.pink})`,
    WebkitBackgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 0 40px ${C.pink}88)`, transform: `scale(${lerp(.4, 1, s)})`, flexShrink: 0}}>{so}</div>;
  const dai = g.subtitle ? <div style={{background: KINH, border: `2px solid ${C.pink}`, borderRadius: 18, padding: '18px 34px', ...nhoe(ms, 500)}}>
    <Txt t={g.subtitle} w={c.cp ? c.bw - 700 : doc ? c.bw * .76 : c.bw * .6} h={c.cp ? 220 : 160} max={c.cp ? 60 : 72} color={C.white} align={c.cp ? 'left' : 'center'}/></div> : null;
  return <div style={{position: 'absolute', inset: c.cp ? 24 : 0, display: 'flex', flexDirection: c.cp ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: 30}}>{khoi}{dai}</div>;
};

// MX28 so sánh: hai thẻ kính "PHƯƠNG ÁN", thẻ thắng sáng viền hồng + huy hiệu ✓ nảy, thẻ thua mờ đi khi tới lượt
const SoSanh = (c: Ctx) => {
  const {g, ms, f, fps} = c; const L = g.left || {}, R = g.right || {}; const doc = c.pt && !c.cp; const pad = c.cp ? 24 : c.pt ? 70 : 100; const at = g.compareAtMs ?? 1300;
  const th = g.title ? (c.cp ? 60 : 140) : 0; const W = c.bw - pad * 2, H = c.bh - pad * 2 - th; const gap = c.cp ? 24 : 40; const k = pr(ms, at, 500);
  const pw = doc ? W : (W - gap) / 2, ph = doc ? (H - gap) / 2 : H * .9; const hh = spring({frame: f - (at * fps) / 1000 - 6, fps, config: {damping: 9, stiffness: 140}});
  const the = (S: {title?: string; items?: string[]}, j: number) => {const ds = S.items || []; const ih = Math.min(c.cp ? 64 : 96, (ph * .58) / Math.max(1, ds.length)); const tot = j === 1;
    return <div style={{width: pw, height: ph, boxSizing: 'border-box', position: 'relative', background: KINH, borderRadius: 24, padding: c.cp ? 22 : 36,
      border: `3px solid ${tot && k > 0 ? C.pink : VIEN}`, boxShadow: tot && k > 0 ? `0 0 40px ${C.pink}66` : 'none', opacity: tot ? pr(ms, at - 200, 400) : lerp(1, .55, k),
      transform: tot ? `perspective(1400px) rotateY(${(1 - pr(ms, at - 200, 500)) * -50}deg)` : `scale(${lerp(1, .96, k)})`}}>
      <div style={{fontSize: c.cp ? 20 : 24, color: C.muted, letterSpacing: 3, fontWeight: 700}}>PHƯƠNG ÁN {j + 1}</div>
      <Txt t={S.title} w={pw - (c.cp ? 44 : 72)} h={ph * .24} max={c.cp ? 56 : 80} f="C" color={tot ? C.white : C.light}/>
      <div style={{height: 2, background: VIEN, margin: c.cp ? '6px 0' : '12px 0'}}/>
      {ds.map((x, i) => <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, height: ih}}>
        <div style={{width: 12, height: 12, borderRadius: 12, background: tot ? C.pink : C.muted, flexShrink: 0}}/>
        <Txt t={x} w={pw - (c.cp ? 80 : 110)} h={ih * .92} max={c.cp ? 40 : 50} color={C.white} weight={700}/></div>)}
      {tot && <div style={{position: 'absolute', top: -34, right: -24, width: 86, height: 86, borderRadius: 86, background: C.pink, display: 'grid', placeItems: 'center',
        boxShadow: `0 0 30px ${C.pink}`, transform: `scale(${hh})`}}><Tick size={58} draw={pr(ms, at + 300, 400)}/></div>}
    </div>;};
  return <div style={{position: 'absolute', inset: pad}}>
    <div style={{height: th}}>{Dau(c, W, th * .9)}</div>
    <div style={{display: 'flex', flexDirection: doc ? 'column' : 'row', gap, height: H, alignItems: 'center', justifyContent: 'center'}}>{the(L, 0)}{the(R, 1)}</div>
  </div>;
};

// MX29 biểu đồ cột: cột gradient hồng mọc lên có nảy, cột cao nhất phát sáng, số Barlow trên đỉnh, nền lưới mảnh
const BieuDo = (c: Ctx) => {
  const {g, ms, f, fps} = c; const it = g.items || []; const n = it.length || 1; const pad = c.cp ? 24 : c.pt ? 80 : 110;
  const th = g.title ? (c.cp ? 70 : c.pt ? 200 : 140) : 0; const W = c.bw - pad * 2, H = c.bh - pad * 2 - th;
  const vs = it.map((x) => Number(x.value) || 0); const max = Math.max(1e-9, ...vs.map(Math.abs)); const imax = vs.indexOf(Math.max(...vs));
  const lab = c.cp ? 56 : c.pt ? 130 : 100; const top = c.cp ? 60 : 110; const bw = Math.min(c.pt ? 200 : 230, (W / n) * .6); const hMax = H - lab - top;
  return <div style={{position: 'absolute', inset: pad, display: 'flex', flexDirection: 'column'}}>
    <div style={{height: th}}>{Dau(c, W, th * .9)}</div>
    <div style={{position: 'relative', height: H}}>
      {[0, .25, .5, .75, 1].map((k) => <div key={k} style={{position: 'absolute', left: 0, right: 0, bottom: lab + hMax * k, height: 1, background: '#ffffff12'}}/>)}
      {it.map((x, i) => {const at = luc(c, x, i, n); const s = spring({frame: f - (at * fps) / 1000, fps, config: {damping: 11, stiffness: 90}}); const v = vs[i];
        const h = (Math.abs(v) / max) * hMax * s; const top1 = i === imax; const le = (String(x.value).split('.')[1] || '').length; const cx = (W / n) * (i + .5);
        return <React.Fragment key={i}>
          <div style={{position: 'absolute', left: cx - bw / 2, bottom: lab, width: bw, height: Math.max(0, h), borderRadius: '14px 14px 4px 4px',
            background: top1 ? `linear-gradient(180deg,${C.light},${C.pink})` : 'linear-gradient(180deg,#7A2A5B,#3D102E)', boxShadow: top1 ? `0 0 40px ${C.pink}88` : 'none'}}/>
          <div style={{position: 'absolute', left: cx - W / n / 2, width: W / n, bottom: lab + h + 10, textAlign: 'center', fontFamily: 'Barlow Condensed', fontWeight: 900, whiteSpace: 'nowrap',
            fontSize: fz(soDep(v, le) + (g.unit || ''), (W / n) * .9, top, c.cp ? 52 : 90, 'C'), color: top1 ? C.pink : C.white, opacity: Math.min(1, s * 2)}}>
            {soDep(v * Math.min(1, s), le)}<span style={{fontSize: '.6em', marginLeft: 4}}>{g.unit}</span></div>
          <div style={{position: 'absolute', left: cx - W / n / 2 + 6, width: W / n - 12, bottom: 0, height: lab - 10, opacity: Math.min(1, s * 2)}}>
            <Txt t={x.label} w={W / n - 12} h={lab - 12} max={c.cp ? 34 : c.pt ? 48 : 46} color={C.light} weight={700} align="center"/></div>
        </React.Fragment>;})}
    </div>
  </div>;
};

const MAU: Record<string, (c: Ctx) => React.ReactNode> = {
  MX01: TuKhoa, MX02: TheIcon, MX03: DauMoc, MX04: CanhBao, MX05: TrichDan, MX06: BongThoai, MX07: TenChucDanh, MX08: MuiTen, MX09: ThongBao, MX10: GoChu,
  MX11: EmojiNoi, MX12: NutCta, MX13: TheAnh, MX14: ChuSauNguoi,
  MX20: Checklist, MX21: TheViec, MX22: TheNhom, MX23: SoDo, MX24: DongTG, MX25: Buoc, MX26: DemSo, MX27: SoLon, MX28: SoSanh, MX29: BieuDo,
};
const BANG = ['MX20', 'MX21', 'MX22', 'MX23', 'MX24', 'MX25', 'MX26', 'MX27', 'MX28', 'MX29'];

export const Tisa26: React.FC<TP> = (g) => {
  const f = useCurrentFrame(); const {fps, width: W, height: H} = useVideoConfig(); const ms = (f / fps) * 1000; const dur = g.durationMs;
  const pt = H > W; const VW = pt ? 1080 : 1920; const VH = (H * VW) / W; const sc = W / VW; const ra = pr(ms, dur - 260, 240);
  const ve = MAU[g.templateId]; const bang = BANG.includes(g.templateId);
  let noi: React.ReactNode;
  if (g.compact && bang) { // bản phủ nhỏ: khung ảo 1600×560 sát đáy, thẻ kính mận viền hồng sáng
    const BW = 1600, BH = 560; const k = (VW * (pt ? .94 : .66)) / BW; const a = pr(ms, 0, 500);
    noi = <div style={{position: 'absolute', width: BW, height: BH, left: (VW - BW * k) / 2, top: VH - BH * k - VH * .06, transform: `scale(${k})`, transformOrigin: 'top left',
      background: 'linear-gradient(145deg,#3D102Ef4,#160912f4)', border: `3px solid ${C.pink}`, borderRadius: 30, boxShadow: `0 0 40px ${C.pink}55, 0 20px 50px #0009`, overflow: 'hidden',
      opacity: a, filter: `blur(${(1 - a) * 8}px)`}}>
      {ve({g, ms, f, fps, bw: BW, bh: BH, pt, cp: true, dur})}</div>;
  } else noi = ve ? ve({g, ms, f, fps, bw: VW, bh: VH, pt, cp: !!g.compact, dur}) : null;
  return <AbsoluteFill style={{background: 'transparent'}}>
    {!g.transparent && <Background/>}
    <div style={{position: 'absolute', width: VW, height: VH, transform: `scale(${sc})`, transformOrigin: 'top left', fontFamily: 'Be Vietnam Pro', color: C.white,
      opacity: 1 - ra, translate: `0 ${-ra * 14}px`}}>{noi}</div>
  </AbsoluteFill>;
};
export const laMoi = (id: string) => /^MX\d\d$/.test(id);
