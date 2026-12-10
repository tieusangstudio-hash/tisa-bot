// Bộ 26 kiểu graphic TISA vẽ theo ngôn ngữ Warm Flow: kem–cam–mực, Barlow nghiêng đậm, node bo vuông viền vàng,
// dây sáng vàng tự vẽ, panel 2,5D. Vẽ thẳng ở khổ w×h (ngang/dọc), không qua sân khấu 1080×1920.
// props: k = tên kiểu chung, d = nội dung đã chuẩn hóa (khop.py), gon = bản phủ nhỏ khi đang chiếu cảnh quay màn hình.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme as T} from './theme';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const DISP = T.fonts.display, BODY = T.fonts.body, NUM = T.fonts.number;
type B = {x: number; y: number; w: number; h: number};
type P = {d: any; b: B; gon?: boolean};

// ---------- tiện ích ----------
const useK = () => {
  const f = useCurrentFrame(); const {fps, width: W, height: H, durationInFrames} = useVideoConfig();
  const doc = H > W; return {f, fps, s: f / fps, W, H, doc, dur: durationInFrames / fps, u: doc ? W / 1080 : H / 1080};
};
const spr = (f: number, fps: number, at: number, cfg: any = T.spring) => spring({frame: f - Math.round(at * fps), fps, config: cfg});
const ease = (s: number, a: number, d: number) => interpolate(s, [a, a + d], [0, 1], {...cl, easing: T.ease});
// cỡ chữ vừa khung: cw = bề rộng trung bình 1 ký tự / cỡ chữ
const fit = (t: any, maxW: number, base: number, cw = .5, lines = 1) => {
  const ls = String(t ?? '').split('\n'); const L = Math.max(1, ...ls.map((x) => x.length));
  const Wd = Math.max(1, ...ls.join(' ').split(/\s+/).map((x) => x.length)); // từ dài nhất phải nằm gọn một dòng
  return Math.max(base * .22, Math.min(base, (maxW * (lines > 1 ? lines * .82 : 1)) / (L * cw), (maxW * .96) / (Wd * cw * 1.08)));
};
const tAt = (x: any, i: number, step = .3, from = .25) => (typeof x === 'number' ? x : from + i * step);

// Vào 3D: lật, bản lề, xoay, đập từ gần
type Kind3 = 'flipX' | 'flipY' | 'swing' | 'drop' | 'spin' | 'rise' | 'hinge';
const In3: React.FC<{at?: number; k?: Kind3; style?: React.CSSProperties; o?: string; children?: React.ReactNode}> = ({at = 0, k = 'rise', style, o, children}) => {
  const {f, fps} = useK(); const p = spr(f, fps, at); const q = 1 - p; let tr = '';
  if (k === 'flipX') tr = `perspective(1400px) rotateX(${q * -88}deg)`;
  else if (k === 'hinge') tr = `perspective(1400px) rotateX(${q * 80}deg)`;
  else if (k === 'flipY') tr = `perspective(1400px) rotateY(${q * 85}deg)`;
  else if (k === 'swing') tr = `perspective(1200px) rotateY(${q * -55}deg) translateX(${q * -50}px)`;
  else if (k === 'drop') tr = `perspective(1200px) translateZ(${q * 260}px) rotateX(${q * 18}deg)`;
  else if (k === 'spin') tr = `perspective(1200px) rotateZ(${q * -28}deg) scale(${.55 + .45 * p})`;
  else tr = `perspective(1200px) translateY(${q * 50}px) rotateX(${q * 30}deg)`;
  return <div style={{...style, opacity: Math.min(1, Math.max(0, p * 1.7)), transform: tr, transformOrigin: o ?? '50% 50%'}}>{children}</div>;
};
const Center: React.FC<{children?: React.ReactNode}> = ({children}) =>
  <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</AbsoluteFill>;

// Icon nét đều kiểu Warm Flow (viewBox 64)
const IC: Record<string, string> = {
  robot: 'M20 24h24v22H20zM32 16v8M26 33h2M36 33h2M27 40h10M14 31v8M50 31v8',
  nao: 'M30 14a8 8 0 0 0-14 6 9 9 0 0 0-2 15 8 8 0 0 0 10 11 7 7 0 0 0 6 4zM34 14a8 8 0 0 1 14 6 9 9 0 0 1 2 15 8 8 0 0 1-10 11 7 7 0 0 1-6 4z',
  lua: 'M32 54c-10 0-16-7-16-15 0-9 8-13 9-23 6 4 9 9 9 14 2-2 3-5 3-8 6 5 11 11 11 17 0 9-6 15-16 15z',
  tim: 'M32 52S12 40 12 26a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 14-20 26-20 26z',
  sao: 'M32 10l6.5 14 15 1.6-11.3 10 3.3 15L32 43l-13.5 7.6 3.3-15-11.3-10 15-1.6z',
  tien: 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M38 25c-2-3-10-3-11 1s11 5 11 10-9 5-12 1M32 18v28',
  'dong-ho': 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M32 20v12l8 6',
  'dien-thoai': 'M22 10h20v44H22zM29 47h6',
  'tia-set': 'M36 8L18 36h12l-4 20 20-30H34z',
  'muc-tieu': 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M32 22a10 10 0 1 0 0 20 10 10 0 1 0 0-20M32 31v2',
  'ten-lua': 'M32 8c10 8 12 20 8 32H24c-4-12-2-24 8-32zM24 40l-8 8 8 2M40 40l8 8-8 2M28 50l4 8 4-8M32 22v6',
  'canh-bao': 'M32 10l24 42H8zM32 26v12M32 45v1',
  video: 'M10 18h32v28H10zM42 28l12-8v24l-12-8',
  viet: 'M44 12l8 8-28 28-10 2 2-10zM38 18l8 8',
  anh: 'M10 14h44v36H10zM10 42l14-14 12 12 6-6 12 12M42 24a3 3 0 1 0 0 1',
  nhom: 'M24 26a8 8 0 1 0 0-1M8 50c0-12 32-12 32 0M44 24a6 6 0 1 0 0-1M42 36c10 0 16 4 16 12',
  nguoi: 'M32 26a10 10 0 1 0 0-1M14 54c0-20 36-20 36 0',
  khoa: 'M18 30h28v22H18zM24 30v-8a8 8 0 0 1 16 0v8M32 39v5',
  'bong-den': 'M32 10a14 14 0 0 0-8 26v6h16v-6a14 14 0 0 0-8-26zM26 48h12M28 54h8',
  chat: 'M10 14h44v28H28l-12 10V42h-6zM20 24h24M20 32h16',
  'bieu-do': 'M14 45V31h8v14M28 45V22h8v23M42 45V12h8v33',
  'kinh-lup': 'M40 40l14 14M43 28a15 15 0 1 1-30 0 15 15 0 1 1 30 0',
  ok: 'M15 32l11 11 24-26', x: 'M18 18l28 28M46 18L18 46',
  like: 'M22 28v24H12V28zM22 30l10-18c4 0 6 3 5 7l-2 7h13c3 0 5 3 4 6l-4 14c-1 3-3 4-6 4H22',
  loa: 'M10 26v12h10l14 12V14L20 26zM42 24c4 4 4 12 0 16M48 18c8 8 8 20 0 28',
  lich: 'M12 16h40v36H12zM12 26h40M22 10v10M42 10v10',
  qua: 'M12 26h40v10H12zM16 36h32v18H16zM32 26v28M32 26c-4-10-16-10-12-2 2 3 12 2 12 2zM32 26c4-10 16-10 12-2-2 3-12 2-12 2z',
  'may-tinh': 'M14 14h36v28H14zM10 49h44M26 42v7M38 42v7',
  thu: 'M12 18h40v28H12zM12 18l20 16 20-16',
  cup: 'M20 12h24v12a12 12 0 0 1-24 0zM20 16h-8c0 8 4 12 8 12M44 16h8c0 8-4 12-8 12M32 36v10M22 52h20M26 46h12',
  hoi: 'M24 24a8 8 0 1 1 12 7c-3 2-4 4-4 7M32 46v1',
  spark: 'M15 32h34M32 15v34M20 20l24 24M44 20L20 44',
  tay: 'M24 34V14a4 4 0 0 1 8 0v16M32 28a4 4 0 0 1 8 0v4M40 30a4 4 0 0 1 8 0v8c0 10-6 16-14 16h-4c-6 0-10-4-14-10l-4-8a4 4 0 0 1 7-4l3 5',
};
const ALIAS: Record<string, string> = {'bat-tay': 'nhom', 'tay-chi': 'tay', camera: 'video', mic: 'loa', 'so-tay': 'viet', 'kim-cuong': 'sao', 'phao-hoa': 'spark', 'dong-ho-cat': 'dong-ho', giam: 'bieu-do', the: 'tien', nha: 'khoa', ghim: 'muc-tieu', cay: 'spark', xe: 'ten-lua', bang: 'bieu-do'};
const Ic: React.FC<{n?: string; size: number; color?: string; sw?: number}> = ({n, size, color = T.orange, sw = 3.2}) => {
  const d = IC[n ?? ''] ?? IC[ALIAS[n ?? ''] ?? ''] ?? IC.spark;
  return <svg viewBox="0 0 64 64" width={size} height={size} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
};
// Node bo vuông viền vàng của bộ
const NodeBox: React.FC<{size: number; n?: string; dark?: boolean; children?: React.ReactNode; glow?: number}> = ({size, n, dark, children, glow = 0}) => {
  const {s} = useK();
  return <div style={{width: size, height: size, borderRadius: size * .2, background: dark ? T.ink : T.white, border: `${Math.max(2, size * .02)}px solid ${T.gold}`,
    boxShadow: `0 ${size * .12}px ${size * .3}px #5E341F35, 0 0 ${size * .2 * glow}px ${T.gold}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
    transform: `scale(${1 + Math.sin(s * 1.9) * .015})`, flexShrink: 0}}>{children ?? <Ic n={n} size={size * .56} color={dark ? T.gold : T.orange}/>}</div>;
};
// Dây sáng tự vẽ (svg path), toạ độ trong khung svg
const Wire: React.FC<{d: string; p: number; w: number; h: number; sw: number; color?: string; style?: React.CSSProperties}> = ({d, p, w, h, sw, color = T.orange, style}) =>
  <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none', ...style}}>
    <path d={d} fill="none" stroke={T.gold} strokeWidth={sw * 2.6} opacity={.18 * p}/>
    <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={sw} strokeDasharray="1" strokeDashoffset={1 - p} strokeLinecap="round" style={{filter: `drop-shadow(0 0 ${sw * 1.2}px ${T.gold})`}}/>
  </svg>;
const Tag: React.FC<{children?: React.ReactNode; size: number; style?: React.CSSProperties}> = ({children, size, style}) =>
  <div style={{background: T.ink, color: T.gold, padding: `${size * .2}px ${size * .45}px`, borderRadius: size * .22, fontFamily: DISP, fontWeight: 900, fontStyle: 'italic', fontSize: size,
    lineHeight: 1.05, textAlign: 'center', boxShadow: T.shadow, ...style}}>{children}</div>;
const head = (size: number, color: string = T.ink): React.CSSProperties => ({fontFamily: DISP, fontWeight: 900, fontStyle: 'italic', fontSize: size, lineHeight: 1.02, color, whiteSpace: 'pre-line'});

// Nền toàn màn của bộ
const BG: React.FC<{kind?: 'cream' | 'dark' | 'peach'}> = ({kind = 'cream'}) => {
  const {s, u, W, H} = useK(); const dark = kind === 'dark';
  return <AbsoluteFill style={{background: kind === 'peach' ? `linear-gradient(145deg,${T.peach},${T.orange})` : dark ? T.dark : T.cream}}>
    <AbsoluteFill style={{background: `radial-gradient(circle at ${35 + Math.sin(s * .6) * 8}% 28%,${T.gold}${dark ? '30' : '55'},transparent 55%)`}}/>
    <AbsoluteFill style={{backgroundImage: `linear-gradient(${dark ? T.gold + '14' : T.line + '40'} 1px,transparent 1px),linear-gradient(90deg,${dark ? T.gold + '14' : T.line + '40'} 1px,transparent 1px)`, backgroundSize: `${64 * u}px ${64 * u}px`}}/>
    <svg width={W} height={H} style={{position: 'absolute', opacity: .16}}><path d={`M${-W * .2} ${H * .2} L${W * 1.2} ${H * .9} M${W * .1} 0 L${W * 1.2} ${H * .5} M${W * .65} ${-H * .1} L${-W * .2} ${H * .9}`} stroke={dark ? T.gold : T.ink} strokeWidth="1.2" fill="none"/></svg>
  </AbsoluteFill>;
};

// ================= LỚP PHỦ (trong suốt) =================
// tieu-de: hai khối xiên chồng nhau (mực + cam), lật bản lề từ trên
const TieuDe: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .84 : W * .56;
  const l1 = d.l1 || '', l2 = d.l2 || ''; const f1 = fit(l1, mw - 70 * u, (doc ? 96 : 88) * u, .46); const f2 = fit(l2, mw - 70 * u, (doc ? 124 : 112) * u, .46);
  const sang = d.kieu === 'sang';
  const blk = (bg: string, c: string, fz: number): React.CSSProperties => ({...head(fz, c), background: bg, padding: `${12 * u}px ${32 * u}px ${16 * u}px`, transform: 'skewX(-8deg)', boxShadow: '0 18px 40px #00000040', borderRadius: 6 * u});
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 * u, maxWidth: mw}}>
    {l1 && <In3 at={.04} k="flipX" o="50% 0%"><div style={blk(sang ? T.cream : T.ink, sang ? T.ink : T.cream, f1)}>{l1}</div></In3>}
    {l2 && <In3 at={.26} k="flipX" o="50% 0%" style={{marginLeft: 46 * u}}><div style={blk(`linear-gradient(100deg,${T.orange},${T.gold})`, T.ink, f2)}>{l2}</div></In3>}
    <div style={{marginLeft: 46 * u, height: 8 * u, width: `${ease(s, .6, .6) * 70}%`, borderRadius: 8, background: T.gold, boxShadow: `0 0 ${18 * u}px ${T.gold}`}}/>
  </div></Center>;
};
// tu-khoa: một khối mực, chữ vàng, vệt sáng quét ngang, xoay trục Y vào
const TuKhoa: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .84 : W * .55; const fz = fit(d.chu, mw - 190 * u, (doc ? 104 : 96) * u, .47, 2);
  const sw = ease(s, .45, .7);
  return <Center><In3 at={.03} k="flipY"><div style={{position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 26 * u, background: T.ink, padding: `${22 * u}px ${42 * u}px`, borderRadius: 20 * u, border: `${3 * u}px solid ${T.gold}`, boxShadow: `0 24px 50px #00000055`, maxWidth: mw}}>
    <Ic n={d.icon || 'spark'} size={84 * u} color={T.orange} sw={3.6}/>
    <div style={{...head(fz, T.gold), textShadow: `0 0 ${16 * u}px ${T.orange}66`}}>{d.chu}</div>
    <div style={{position: 'absolute', inset: 0, background: `linear-gradient(105deg,transparent 30%,${T.gold}66 48%,transparent 62%)`, transform: `translateX(${(sw * 2 - 1) * 110}%)`}}/>
  </div></In3></Center>;
};
// dau-moc: con dấu tròn viền conic xoay, đập từ gần màn hình
const DauMoc: React.FC<P> = ({d}) => {
  const {u, s, f, fps, doc} = useK(); const D = (doc ? 520 : 470) * u; const t = String(d.chu || '');
  const words = t.split(' '); const half = Math.ceil(words.length / 2); const lines = t.length > 9 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [t];
  const fz = fit(lines.join('\n'), D * .66, D * .24, .46);
  const hit = spr(f, fps, .05, {damping: 11, stiffness: 190, mass: .8}); const sh = s > .25 && s < .55 ? Math.sin(s * 90) * 6 * u * (1 - (s - .25) / .3) : 0;
  return <Center><div style={{width: D, height: D, position: 'relative', transform: `perspective(1100px) translateZ(${(1 - hit) * 300}px) rotate(${d.xoay ?? -7}deg) translateX(${sh}px)`, opacity: Math.min(1, hit * 2)}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `conic-gradient(${T.orange} 0deg 80deg,${T.gold} 80deg 160deg,${T.ink} 160deg 175deg,${T.orange} 175deg 270deg,${T.gold} 270deg 350deg,${T.ink} 350deg)`, transform: `rotate(${s * 40}deg)`, boxShadow: '0 25px 55px #00000055'}}/>
    <div style={{position: 'absolute', inset: D * .07, borderRadius: '50%', background: T.cream, border: `${4 * u}px dashed ${T.orange}`}}/>
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', ...head(fz, T.red), textAlign: 'center', letterSpacing: -1}}>{lines.map((x, i) => <div key={i}>{x}</div>)}</div>
  </div></Center>;
};
// the-icon: node lớn + dây cong + thẻ kem hai dòng
const TheIcon: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const N = (doc ? 200 : 190) * u; const mw = (doc ? W * .86 : W * .58) - N - 60 * u;
  const f1 = fit(d.l1, mw - 60 * u, 40 * u, .6), f2 = fit(d.l2, mw - 60 * u, 92 * u, .47, 2);
  return <Center><div style={{display: 'flex', alignItems: 'center', position: 'relative'}}>
    <In3 at={.03} k="spin"><NodeBox size={N} n={d.icon || 'spark'} glow={.8}/></In3>
    <div style={{width: 60 * u, height: 8 * u, position: 'relative'}}><div style={{height: 8 * u, width: `${ease(s, .3, .4) * 100}%`, background: T.orange, boxShadow: `0 0 ${14 * u}px ${T.gold}`, borderRadius: 8}}/></div>
    <In3 at={.45} k="flipY" o="0% 50%"><div style={{background: T.cream, borderRadius: 22 * u, padding: `${24 * u}px ${34 * u}px`, borderLeft: `${10 * u}px solid ${T.orange}`, boxShadow: '0 22px 45px #00000045', maxWidth: mw}}>
      {d.l1 && <div style={{fontFamily: BODY, fontWeight: 700, fontSize: f1, color: T.muted, letterSpacing: 1}}>{d.l1}</div>}
      {d.l2 && <div style={{...head(f2, T.ink), marginTop: 6 * u}}>{d.l2}</div>}
    </div></In3>
  </div></Center>;
};
// trich-dan: thẻ kem nghiêng, ngoặc kép serif cam lớn, bản lề trên
const TrichDan: React.FC<P> = ({d}) => {
  const {u, W, doc} = useK(); const mw = doc ? W * .84 : W * .56; const t = [d.l1, d.l2].filter(Boolean);
  const fz = fit(t.join('\n'), mw - 120 * u, (doc ? 84 : 78) * u, .46);
  return <Center><In3 at={.03} k="hinge" o="50% 0%"><div style={{position: 'relative', background: T.cream, borderRadius: 26 * u, padding: `${70 * u}px ${56 * u}px ${36 * u}px`, transform: 'rotate(-1.5deg)', boxShadow: '0 28px 60px #00000055', maxWidth: mw, border: `${2 * u}px solid ${T.gold}`}}>
    <div style={{position: 'absolute', left: 30 * u, top: -70 * u, fontFamily: NUM, fontStyle: 'italic', fontWeight: 800, fontSize: 220 * u, color: T.orange, lineHeight: 1}}>“</div>
    {t.map((x, i) => <In3 key={i} at={.3 + i * .25} k="rise"><div style={{...head(fz, i ? T.orange : T.ink)}}>{x}</div></In3>)}
    {d.tac_gia && <div style={{display: 'flex', alignItems: 'center', gap: 14 * u, marginTop: 22 * u, fontFamily: BODY, fontWeight: 700, fontSize: 30 * u, color: T.muted}}><Ic n="nguoi" size={40 * u}/>{d.tac_gia}</div>}
  </div></In3></Center>;
};
// ten-chuc-danh: node mực + tên trên khối mực, chức danh trên dải kem, dây vàng gạch dưới
const TenChucDanh: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .84 : W * .5; const N = 150 * u;
  const f1 = fit(d.ten, mw - N - 80 * u, 92 * u, .47), f2 = fit(d.cd, mw - N - 80 * u, 42 * u, .58);
  return <Center><In3 at={.03} k="swing" o="0% 50%"><div style={{display: 'flex', alignItems: 'stretch', gap: 16 * u}}>
    <NodeBox size={N} n="nguoi" dark/>
    <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
      <div style={{...head(f1, T.gold), background: T.ink, padding: `${8 * u}px ${28 * u}px`, borderRadius: `${14 * u}px ${14 * u}px 0 0`}}>{d.ten}</div>
      {d.cd && <div style={{background: T.cream, color: T.ink, fontFamily: BODY, fontWeight: 700, fontSize: f2, padding: `${10 * u}px ${28 * u}px`, borderRadius: `0 0 ${14 * u}px ${14 * u}px`, clipPath: `inset(0 ${(1 - ease(s, .3, .5)) * 100}% 0 0)`}}>{d.cd}</div>}
      <div style={{height: 6 * u, marginTop: 10 * u, width: `${ease(s, .55, .5) * 100}%`, background: T.orange, boxShadow: `0 0 ${14 * u}px ${T.gold}`, borderRadius: 6}}/>
    </div>
  </div></In3></Center>;
};
// mui-ten: dây cong phát sáng tự vẽ thành mũi tên + nhãn mực, nhún theo hướng
const MuiTen: React.FC<P> = ({d}) => {
  const {u, s, doc} = useK(); const h = d.huong || 'xuong'; const vert = h === 'xuong' || h === 'len';
  const L = (doc ? 420 : 380) * u; const p = ease(s, .2, .7); const bob = Math.sin(s * 5) * 12 * u * ease(s, .8, .3);
  const fz = fit(d.chu, (doc ? 820 : 760) * u, 88 * u, .47);
  const w = vert ? 300 * u : L, hh = vert ? L : 280 * u; const sw = 15 * u;
  let path = '', tip = '';
  if (h === 'xuong') { path = `M${w * .3} 0 C${w * .95} ${hh * .3} ${w * .05} ${hh * .6} ${w * .5} ${hh * .92}`; tip = `M${w * .5 - 30 * u} ${hh * .8} L${w * .5} ${hh * .95} L${w * .5 + 28 * u} ${hh * .78}`; }
  else if (h === 'len') { path = `M${w * .3} ${hh} C${w * .95} ${hh * .7} ${w * .05} ${hh * .4} ${w * .5} ${hh * .08}`; tip = `M${w * .5 - 30 * u} ${hh * .2} L${w * .5} ${hh * .05} L${w * .5 + 28 * u} ${hh * .22}`; }
  else if (h === 'phai') { path = `M0 ${hh * .3} C${w * .3} ${hh * .95} ${w * .6} ${hh * .05} ${w * .92} ${hh * .5}`; tip = `M${w * .8} ${hh * .5 - 30 * u} L${w * .95} ${hh * .5} L${w * .78} ${hh * .5 + 28 * u}`; }
  else { path = `M${w} ${hh * .3} C${w * .7} ${hh * .95} ${w * .4} ${hh * .05} ${w * .08} ${hh * .5}`; tip = `M${w * .2} ${hh * .5 - 30 * u} L${w * .05} ${hh * .5} L${w * .22} ${hh * .5 + 28 * u}`; }
  const arrow = <div style={{position: 'relative', width: w, height: hh, transform: vert ? `translateY(${h === 'xuong' ? bob : -bob}px)` : `translateX(${h === 'phai' ? bob : -bob}px)`}}>
    <Wire d={path} p={p} w={w} h={hh} sw={sw}/>
    <svg width={w} height={hh} style={{position: 'absolute', left: 0, top: 0, opacity: ease(s, .8, .2), overflow: 'visible'}}><path d={tip} fill="none" stroke={T.orange} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{filter: `drop-shadow(0 0 ${sw}px ${T.gold})`}}/></svg>
  </div>;
  const lab = <In3 at={.05} k="flipX"><Tag size={fz}>{d.chu}</Tag></In3>;
  return <Center><div style={{display: 'flex', flexDirection: vert ? 'column' : 'row', alignItems: 'center', gap: 10 * u}}>
    {h === 'len' || h === 'trai' ? <>{arrow}{lab}</> : <>{lab}{arrow}</>}
  </div></Center>;
};
// canh-bao: panel tối, sọc nguy hiểm chạy, tam giác đỏ nhịp, rung khi vào
const CanhBao: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .86 : W * .58; const fz = fit(d.chu, mw - 230 * u, (doc ? 88 : 80) * u, .47, 2);
  const sh = s > .2 && s < .6 ? Math.sin(s * 80) * 7 * u * (1 - (s - .2) / .4) : 0; const pl = 1 + Math.sin(s * 6) * .06;
  return <Center><In3 at={.03} k="drop"><div style={{transform: `translateX(${sh}px)`, background: T.dark, borderRadius: 22 * u, overflow: 'hidden', boxShadow: '0 28px 60px #00000066', border: `${3 * u}px solid ${T.red}`, maxWidth: mw}}>
    <div style={{height: 26 * u, backgroundImage: `repeating-linear-gradient(-45deg,${T.orange} 0 ${22 * u}px,${T.ink} ${22 * u}px ${44 * u}px)`, backgroundPosition: `${s * 120 * u}px 0`}}/>
    <div style={{display: 'flex', alignItems: 'center', gap: 30 * u, padding: `${26 * u}px ${40 * u}px`}}>
      <div style={{width: 130 * u, height: 130 * u, borderRadius: '50%', background: T.red + '30', display: 'grid', placeItems: 'center', transform: `scale(${pl})`, boxShadow: `0 0 ${30 * u}px ${T.red}80`, flexShrink: 0}}><Ic n="canh-bao" size={92 * u} color={T.red} sw={4}/></div>
      <div style={{...head(fz, T.white)}}>{d.chu}</div>
    </div>
  </div></In3></Center>;
};
// bong-thoai: bong bóng trắng viền vàng có đuôi, ba chấm gõ trước rồi hiện chữ
const BongThoai: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .8 : W * .5; const fz = fit(d.chu, mw - 90 * u, (doc ? 70 : 64) * u, .56, 2);
  const phai = d.duoi !== 'trai'; const typing = s < .7;
  return <Center><In3 at={.03} k="spin" o={phai ? '90% 100%' : '10% 100%'}><div style={{position: 'relative', background: T.white, border: `${4 * u}px solid ${T.gold}`, borderRadius: 44 * u, padding: `${30 * u}px ${46 * u}px`, boxShadow: '0 24px 50px #00000050', maxWidth: mw, minWidth: 220 * u}}>
    {typing ? <div style={{display: 'flex', gap: 14 * u, justifyContent: 'center', padding: `${fz * .25}px 0`}}>{[0, 1, 2].map((i) => <div key={i} style={{width: 22 * u, height: 22 * u, borderRadius: '50%', background: T.orange, opacity: .35 + .65 * Math.abs(Math.sin(s * 7 - i * .7))}}/>)}</div>
      : <div style={{fontFamily: BODY, fontWeight: 700, fontSize: fz, color: T.ink, lineHeight: 1.25, opacity: ease(s, .7, .25)}}>{d.chu}</div>}
    <svg width={70 * u} height={60 * u} viewBox="0 0 70 60" style={{position: 'absolute', bottom: -52 * u, [phai ? 'right' : 'left']: 50 * u, transform: phai ? undefined : 'scaleX(-1)'} as any}><path d="M8 0 L60 0 L66 56 Z" fill={T.white} stroke={T.gold} strokeWidth="4" strokeLinejoin="round"/><path d="M6 -3 H62" stroke={T.white} strokeWidth="8"/></svg>
  </div></In3></Center>;
};
// thong-bao: thẻ kính tối kiểu thông báo điện thoại, trượt xuống + bản lề, có thẻ ma phía sau tạo chiều sâu
const ThongBao: React.FC<P> = ({d}) => {
  const {u, W, doc} = useK(); const mw = doc ? W * .88 : W * .5; const f1 = fit(d.tieu_de, mw - 220 * u, 50 * u, .58), f2 = fit(d.noi_dung, mw - 80 * u, 42 * u, .55, 2);
  return <Center><div style={{position: 'relative', width: mw}}>
    <In3 at={.2} k="hinge" o="50% 0%" style={{position: 'absolute', left: 36 * u, right: 36 * u, top: 26 * u, bottom: -26 * u}}><div style={{width: '100%', height: '100%', borderRadius: 34 * u, background: '#2A2420CC'}}/></In3>
    <In3 at={.04} k="hinge" o="50% 0%"><div style={{position: 'relative', background: '#14151DEE', borderRadius: 34 * u, padding: `${26 * u}px ${30 * u}px`, boxShadow: '0 26px 55px #00000066', border: `${2 * u}px solid ${T.gold}55`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18 * u}}>
        <div style={{width: 64 * u, height: 64 * u, borderRadius: 16 * u, background: `linear-gradient(140deg,${T.gold},${T.orange})`, display: 'grid', placeItems: 'center'}}><Ic n={d.icon || 'chat'} size={42 * u} color={T.ink} sw={4}/></div>
        <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 32 * u, color: T.peach, letterSpacing: 2, textTransform: 'uppercase'}}>{d.ung_dung || 'Tin nhắn'}</div>
        <div style={{marginLeft: 'auto', fontFamily: BODY, fontSize: 24 * u, color: T.muted}}>bây giờ</div>
      </div>
      {d.tieu_de && <div style={{fontFamily: BODY, fontWeight: 700, fontSize: f1, color: T.white, marginTop: 18 * u}}>{d.tieu_de}</div>}
      <div style={{fontFamily: BODY, fontWeight: 400, fontSize: f2, color: T.cream, marginTop: 8 * u, lineHeight: 1.35}}>{d.noi_dung}</div>
    </div></In3>
  </div></Center>;
};
// go-chu: panel tối 2,5D có thanh ●●●, chữ gõ từng ký tự, con trỏ khối cam
const GoChu: React.FC<P> = ({d}) => {
  const {u, W, doc, s, dur} = useK(); const mw = doc ? W * .86 : W * .56; const t = String(d.chu || '');
  const fz = fit(t, mw - 90 * u, (doc ? 64 : 62) * u, .55, 3); const n = Math.round(t.length * interpolate(s, [.35, Math.max(.9, dur * .7)], [0, 1], cl));
  return <Center><In3 at={.03} k="rise"><div style={{width: mw, background: T.dark, borderRadius: 24 * u, overflow: 'hidden', boxShadow: '0 30px 60px #00000060', transform: 'perspective(1500px) rotateX(6deg)'}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 12 * u, padding: `${16 * u}px ${26 * u}px`, borderBottom: `1px solid ${T.muted}40`, color: T.muted, fontFamily: BODY, fontSize: 22 * u}}>{[T.red, T.gold, T.green].map((c) => <div key={c} style={{width: 16 * u, height: 16 * u, borderRadius: '50%', background: c}}/>)}<span style={{marginLeft: 'auto'}}>✦ TISA</span></div>
    <div style={{padding: `${30 * u}px ${40 * u}px ${36 * u}px`, fontFamily: BODY, fontWeight: 700, fontSize: fz, color: T.cream, lineHeight: 1.35, minHeight: fz * 1.4}}>
      <span>{t.slice(0, n)}</span><span style={{display: 'inline-block', width: fz * .5, height: fz * 1.05, background: T.orange, verticalAlign: 'text-bottom', marginLeft: 4 * u, opacity: Math.sin(s * 9) > 0 ? 1 : .2}}/>
    </div>
    <div style={{height: 6 * u, width: `${(n / Math.max(1, t.length)) * 100}%`, background: T.orange, boxShadow: `0 0 ${14 * u}px ${T.gold}`}}/>
  </div></In3></Center>;
};
// emoji-noi: icon 3D trên đĩa vàng, vòng nét đứt xoay, tia sáng bay quanh
const EmojiNoi: React.FC<P> = ({d}) => {
  const {u, s, f, fps} = useK(); const D = Math.min(420, Math.max(220, (d.co || 260) * 1.3)) * u; const p = spr(f, fps, .03, {damping: 10, stiffness: 160, mass: .8});
  return <Center><div style={{width: D * 1.5, height: D * 1.5, position: 'relative', transform: `scale(${p}) translateY(${Math.sin(s * 2.4) * 14 * u}px)`, opacity: Math.min(1, p * 2)}}>
    <div style={{position: 'absolute', inset: D * .25, borderRadius: '50%', background: `radial-gradient(circle,${T.gold}AA,${T.orange}33 60%,transparent 72%)`}}/>
    <svg width={D * 1.5} height={D * 1.5} style={{position: 'absolute', transform: `rotate(${s * 35}deg)`}}><circle cx={D * .75} cy={D * .75} r={D * .62} fill="none" stroke={T.orange} strokeWidth={5 * u} strokeDasharray={`${18 * u} ${16 * u}`}/></svg>
    {[0, 1, 2].map((i) => { const a = s * 1.6 + i * 2.1; return <div key={i} style={{position: 'absolute', left: D * .75 + Math.cos(a) * D * .62 - 22 * u, top: D * .75 + Math.sin(a) * D * .62 - 22 * u}}><Ic n="spark" size={44 * u} color={T.gold} sw={5}/></div>; })}
    <div style={{position: 'absolute', inset: D * .3, display: 'grid', placeItems: 'center', transform: `perspective(900px) rotateY(${Math.sin(s * 1.7) * 16}deg)`}}>
      {d.img ? <Img src={d.img} style={{width: D * .9, height: D * .9, objectFit: 'contain', filter: 'drop-shadow(0 18px 22px #00000055)'}}/> : <Ic n={d.icon} size={D * .8} color={T.orange} sw={4}/>}
    </div>
  </div></Center>;
};
// nut-cta: nút cam–vàng bo vuông, vệt sáng quét, con trỏ bay vào bấm, gợn sóng
const NutCta: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .82 : W * .5; const fz = fit(d.chu, mw - 120 * u, (doc ? 84 : 76) * u, .47);
  const c = ease(s, .55, .5); const click = s > 1.05 && s < 1.25 ? .94 : 1; const rp = interpolate(s, [1.1, 1.8], [0, 1], cl);
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 * u}}>
    <In3 at={.03} k="hinge" o="50% 100%"><div style={{position: 'relative', transform: `scale(${click})`}}>
      <div style={{position: 'absolute', inset: -16 * u * rp, borderRadius: 30 * u, border: `${4 * u}px solid ${T.gold}`, opacity: 1 - rp}}/>
      <div style={{position: 'relative', overflow: 'hidden', ...head(fz, T.ink), background: `linear-gradient(120deg,${T.orange},${T.gold})`, padding: `${26 * u}px ${60 * u}px`, borderRadius: 24 * u, boxShadow: `0 ${12 * u}px 0 #B4601A, 0 30px 50px #00000055`, maxWidth: mw, textAlign: 'center'}}>
        {d.chu}<div style={{position: 'absolute', inset: 0, background: `linear-gradient(105deg,transparent 35%,#FFFFFFAA 50%,transparent 65%)`, transform: `translateX(${((s * .6) % 1.6 - .6) * 160}%)`}}/>
      </div>
      <svg viewBox="0 0 50 65" width={70 * u} height={90 * u} style={{position: 'absolute', right: 10 * u - (1 - c) * 160 * u, bottom: -60 * u - (1 - c) * 120 * u, opacity: c}}><path d="M5 5L42 32H26L36 53 26 58 17 38 5 48Z" fill={T.white} stroke={T.ink} strokeWidth="3"/></svg>
    </div></In3>
    {d.phu && <In3 at={.4} k="rise"><div style={{fontFamily: BODY, fontWeight: 700, fontSize: 36 * u, color: T.ink, background: T.cream, padding: `${10 * u}px ${26 * u}px`, borderRadius: 12 * u, boxShadow: T.shadow}}>{d.phu}</div></In3>}
  </div></Center>;
};
// the-anh: khung ảnh trắng nghiêng có thanh ●●●, chú thích trên nhãn mực
const TheAnh: React.FC<P> = ({d}) => {
  const {u, W, H, doc, s} = useK(); const wI = doc ? W * .8 : W * .44; const hI = Math.min(wI * .68, H * (doc ? .4 : .6));
  return <Center><In3 at={.03} k="drop"><div style={{position: 'relative', transform: 'rotate(-2deg)'}}>
    <div style={{background: T.white, padding: 14 * u, paddingTop: 44 * u, borderRadius: 22 * u, boxShadow: '0 30px 60px #00000055', border: `${3 * u}px solid ${T.gold}`, position: 'relative'}}>
      <div style={{position: 'absolute', left: 22 * u, top: 14 * u, display: 'flex', gap: 9 * u}}>{[T.red, T.gold, T.green].map((c) => <div key={c} style={{width: 13 * u, height: 13 * u, borderRadius: '50%', background: c}}/>)}</div>
      <div style={{width: wI, height: hI, borderRadius: 14 * u, overflow: 'hidden', background: `linear-gradient(140deg,${T.peach},${T.gold})`, display: 'grid', placeItems: 'center'}}>
        {d.img ? <Img src={d.img} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.03 + s * .012})`}}/> : <Ic n="anh" size={hI * .45} color={T.white} sw={3}/>}
      </div>
    </div>
    {d.chu && <In3 at={.4} k="flipX" style={{position: 'absolute', left: 40 * u, bottom: -36 * u}}><Tag size={fit(d.chu, wI * .85, 46 * u, .47)}>{d.chu}</Tag></In3>}
  </div></In3></Center>;
};
// chu-sau-nguoi: chữ khổng lồ, chỉ có chữ (lõi đặt sau người)
const ChuSau: React.FC<P> = ({d}) => {
  const {u, W, H, doc, s, f, fps} = useK(); const l = [d.l1, d.l2].filter(Boolean); const mw = W * .94;
  const sizes = l.map((x, i) => Math.min(fit(x, mw, (doc ? 330 : 380) * u, .5), H * (l.length > 1 ? .4 : .62)) * (i ? .82 : 1));
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>{l.map((x, i) => {
    const p = spr(f, fps, .05 + i * .2, {damping: 18, stiffness: 120, mass: 1});
    return <div key={i} style={{...head(sizes[i], i ? T.orange : T.cream), lineHeight: .92, letterSpacing: `${(1 - p) * 30 * u}px`, transform: `perspective(1400px) rotateX(${(1 - p) * 70}deg) translateY(${(1 - p) * 60}px)`, opacity: Math.min(1, p * 1.6), textShadow: i ? 'none' : `0 0 ${30 * u}px ${T.gold}55`, whiteSpace: 'nowrap'}}>{x}</div>;
  })}</div></Center>;
};
// chu-khoa-2-tang: dòng nhỏ trắng + dòng lớn gradient cam–vàng phát sáng, dây sáng có tia chạy
const ChuKhoa: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .86 : W * .6; const f1 = fit(d.nho, mw, (doc ? 50 : 46) * u, .6), f2 = fit(d.lon, mw, (doc ? 140 : 130) * u, .48);
  const p = ease(s, .55, .7);
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}}>
    {d.nho && <In3 at={.03} k="rise"><div style={{fontFamily: BODY, fontWeight: 700, fontSize: f1, color: T.white, textShadow: '0 4px 14px #000000AA'}}>{d.nho}</div></In3>}
    <In3 at={.2} k="flipX" o="50% 100%"><div style={{...head(f2, T.orange), backgroundImage: `linear-gradient(95deg,${T.orange},${T.gold} 60%,${T.orange})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 6px 14px #000000AA) drop-shadow(0 0 ${16 * u}px ${T.orange}88)`, padding: `0 ${10 * u}px`}}>{d.lon}</div></In3>
    <div style={{position: 'relative', width: mw * .7, height: 10 * u, marginTop: 6 * u}}>
      <div style={{height: 8 * u, width: `${p * 100}%`, margin: '0 auto', background: `linear-gradient(90deg,transparent,${T.gold},transparent)`, boxShadow: `0 0 ${18 * u}px ${T.gold}`}}/>
      <div style={{position: 'absolute', top: -8 * u, left: `${((s * .5) % 1) * 100}%`, width: 24 * u, height: 24 * u, borderRadius: '50%', background: T.white, boxShadow: `0 0 ${20 * u}px ${T.gold}`, opacity: p}}/>
    </div>
  </div></Center>;
};

// ================= DẠNG BẢNG (toàn màn hoặc thẻ gọn) =================
const Title: React.FC<{t?: string; b: B; size: number; dark?: boolean; at?: number}> = ({t, b, size, dark, at = .02}) => t ?
  <In3 at={at} k="flipX" o="50% 0%" style={{position: 'absolute', left: b.x, top: b.y, width: b.w, textAlign: 'center'}}><div style={{...head(fit(t, b.w, size, .46), dark ? T.white : T.ink)}}>{t}</div></In3> : null;
const titleH = (t: any, b: B, u: number, base = 86) => (t ? Math.min(base * u, b.h * .16) * 1.35 : 0);

// the-viec: lưới thẻ trắng, mỗi thẻ có node số, lật trục Y theo lời; gạch ngang nếu có
const TheViec: React.FC<P> = ({d, b}) => {
  const {u, doc, s} = useK(); const it: any[] = d.items || []; const n = it.length;
  const cols = doc ? (n <= 4 ? 1 : 2) : d.cot ? Math.min(d.cot, n) : n <= 3 ? n : n === 4 ? 2 : 3; const rows = Math.ceil(n / cols);
  const th = titleH(d.title, b, u); const g = 26 * u; const cw = (b.w - g * (cols - 1)) / cols; const ch = Math.min((b.h - th - g * (rows - 1)) / rows, cw * (doc ? .42 : .5));
  const gy = b.y + th + (b.h - th - rows * ch - (rows - 1) * g) / 2; const N = Math.min(ch * .52, 150 * u);
  return <><Title t={d.title} b={b} size={86 * u}/>
    {it.map((m, i) => { const c = i % cols, r = Math.floor(i / cols); const lastRow = r === rows - 1 ? n - r * cols : cols; const off = (cols - lastRow) * (cw + g) / 2;
      const fz = fit(m.t, cw - N - 70 * u, Math.min(ch * .34, 80 * u), .56, 2); const gp = typeof m.gach === 'number' ? ease(s, m.gach, .4) : 0;
      return <In3 key={i} at={tAt(m.at, i)} k="flipY" style={{position: 'absolute', left: b.x + off + c * (cw + g), top: gy + r * (ch + g), width: cw, height: ch}}>
        <div style={{width: '100%', height: '100%', background: T.white, borderRadius: 24 * u, boxShadow: T.shadow, display: 'flex', alignItems: 'center', gap: 24 * u, padding: `0 ${28 * u}px`, borderBottom: `${6 * u}px solid ${T.orange}`, position: 'relative'}}>
          <NodeBox size={N} dark>{m.icon ? <Ic n={m.icon} size={N * .55} color={T.gold}/> : <span style={{...head(N * .55, T.gold)}}>{i + 1}</span>}</NodeBox>
          <div style={{fontFamily: BODY, fontWeight: 700, fontSize: fz, lineHeight: 1.2, color: gp > .5 ? T.muted : T.ink}}>{m.t}</div>
          {gp > 0 && <div style={{position: 'absolute', left: N + 40 * u, right: 24 * u, top: '50%', height: 6 * u, background: T.red, transform: `scaleX(${gp})`, transformOrigin: 'left'}}/>}
        </div></In3>; })}</>;
};
// checklist: panel tối 2,5D nghiêng, ô tích vàng → xanh, tiêu đề vàng (đổi tiêu đề khi đủ)
const Checklist: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const hd = Math.min(130 * u, b.h * .18);
  const rh = Math.min((b.h - hd - 50 * u) / n, 185 * u); const ph = hd + rh * n + 50 * u; const top = b.y + (b.h - ph) / 2;
  const tt = d.title2 && typeof d.doi_at === 'number' && s >= d.doi_at ? d.title2 : d.title; const rot = interpolate(s, [0, 1.2], [-12, -4], {...cl, easing: T.ease});
  return <In3 at={.02} k="rise" style={{position: 'absolute', left: b.x, top, width: b.w, height: ph}}><div style={{width: '100%', height: '100%', background: T.dark, borderRadius: 30 * u, boxShadow: T.panelShadow, transform: `perspective(1800px) rotateY(${rot}deg) rotateX(5deg)`, overflow: 'hidden', border: `${2 * u}px solid ${T.gold}55`}}>
    <div style={{height: hd, display: 'flex', alignItems: 'center', gap: 14 * u, padding: `0 ${34 * u}px`, borderBottom: `1px solid ${T.muted}40`}}>
      {[T.red, T.gold, T.green].map((c) => <div key={c} style={{width: 16 * u, height: 16 * u, borderRadius: '50%', background: c, flexShrink: 0}}/>)}
      <div style={{...head(fit(tt, b.w - 200 * u, hd * .62, .46), T.gold), marginLeft: 20 * u}}>{tt || 'CHECKLIST'}</div>
    </div>
    <div style={{padding: `${25 * u}px ${34 * u}px`}}>{it.map((m, i) => { const a = tAt(m.at, i, .45); const ok = ease(s, a + .15, .35); const fz = fit(m.t, b.w - 220 * u, Math.min(rh * .42, 74 * u), .56, 2);
      return <In3 key={i} at={a} k="swing" o="0% 50%" style={{height: rh, display: 'flex', alignItems: 'center', gap: 28 * u, borderBottom: i < n - 1 ? `1px solid ${T.muted}25` : 'none'}}>
        <div style={{width: rh * .55, height: rh * .55, borderRadius: rh * .14, border: `${3 * u}px solid ${ok > .5 ? T.green : T.gold}`, background: ok > .5 ? T.green : 'transparent', display: 'grid', placeItems: 'center', flexShrink: 0}}>
          <svg viewBox="0 0 64 64" width={rh * .4} height={rh * .4}><path d="M14 33l12 12 24-26" pathLength={1} fill="none" stroke={T.white} strokeWidth="7" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - ok}/></svg></div>
        <div style={{fontFamily: BODY, fontWeight: 700, fontSize: fz, color: T.cream, lineHeight: 1.2}}>{m.t}</div>
      </In3>; })}</div>
  </div></In3>;
};
// so-do-nhanh: node trung tâm mực + dây cong tỏa ra các thẻ nhánh xếp theo hình elip
const SoDo: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length);
  const cx = b.w / 2, cy = b.h / 2; const C = Math.min(b.w, b.h) * (doc ? .26 : .3); const rx = b.w * (doc ? .33 : .36), ry = b.h * (doc ? .36 : .37);
  const cardW = Math.min(b.w * (doc ? .44 : .28), 540 * u), cardH = Math.min(b.h * .19, 170 * u);
  const pos = it.map((_, i) => { const a = n === 2 ? (i ? 0 : Math.PI) : -Math.PI / 2 + (i / n) * Math.PI * 2 + (n === 4 ? Math.PI / 4 : 0); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const v0 = typeof d.ve_at === 'number' ? d.ve_at : .3;
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h}}>
    {pos.map(([x, y], i) => <Wire key={i} d={`M${cx} ${cy} Q${(cx + x) / 2 + (y - cy) * .25} ${(cy + y) / 2 - (x - cx) * .15} ${x} ${y}`} p={ease(s, v0 + i * .12, .6)} w={b.w} h={b.h} sw={6 * u}/>)}
    <In3 at={.02} k="spin" style={{position: 'absolute', left: cx - C / 2, top: cy - C / 2}}><NodeBox size={C} dark glow={1}>{d.chu ? <div style={{...head(fit(d.chu, C * .8, C * .26, .46), T.gold), textAlign: 'center', padding: 8 * u}}>{d.chu}</div> : <Ic n={d.icon || 'nao'} size={C * .55} color={T.gold}/>}</NodeBox></In3>
    {pos.map(([x, y], i) => <In3 key={i} at={tAt(it[i].at, i, .15, v0 + .35)} k="flipY" style={{position: 'absolute', left: x - cardW / 2, top: y - cardH / 2, width: cardW, height: cardH}}>
      <div style={{width: '100%', height: '100%', background: T.white, borderRadius: 22 * u, border: `${3 * u}px solid ${T.gold}`, boxShadow: T.shadow, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 * u, padding: `0 ${18 * u}px`}}>
        {it[i].icon && <Ic n={it[i].icon} size={cardH * .45}/>}<div style={{fontFamily: BODY, fontWeight: 700, fontSize: fit(it[i].t, cardW - 50 * u - (it[i].icon ? cardH * .45 : 0), cardH * .32, .56, 2), color: T.ink, lineHeight: 1.15, textAlign: 'center'}}>{it[i].t}</div>
      </div></In3>)}
  </div>;
};
// the-nhom: khối đầu mục mực (nhãn vàng + tiêu đề) treo các thẻ con bằng dây (cây)
const TheNhom: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length);
  const hh = Math.min(b.h * (doc ? .24 : .3), 220 * u); const hw = Math.min(b.w * (doc ? .9 : .55), 760 * u);
  const cols = doc ? 1 : Math.min(n, 4); const rows = Math.ceil(n / cols); const g = 22 * u; const top2 = b.y + hh + 70 * u;
  const cw = doc ? b.w * .78 : (b.w - g * (cols - 1)) / cols; const ch = Math.min((b.y + b.h - top2 - g * (rows - 1)) / rows, doc ? 150 * u : 230 * u);
  const hx = b.x + (b.w - hw) / 2;
  return <>
    <In3 at={.02} k="flipX" o="50% 0%" style={{position: 'absolute', left: hx, top: b.y, width: hw, height: hh}}><div style={{width: '100%', height: '100%', background: T.ink, borderRadius: 28 * u, boxShadow: T.panelShadow, display: 'flex', alignItems: 'center', gap: 28 * u, padding: `0 ${36 * u}px`, border: `${3 * u}px solid ${T.gold}`}}>
      <NodeBox size={hh * .58} n={d.icon || 'nhom'}/>
      <div>{d.nhan && <div style={{fontFamily: BODY, fontWeight: 700, fontSize: Math.min(hh * .17, 34 * u), color: T.gold, letterSpacing: 4}}>{d.nhan}</div>}
        <div style={{...head(fit(d.title, hw - hh * .58 - 110 * u, hh * .42, .46), T.cream)}}>{d.title}</div></div>
    </div></In3>
    {it.map((m, i) => { const c = i % cols, r = Math.floor(i / cols); const x = doc ? b.x + b.w - cw : b.x + c * (cw + g); const y = top2 + r * (ch + g); const a = tAt(m.at, i, .4, .45);
      const sx = doc ? b.x + b.w * .1 : x + cw / 2;
      return <React.Fragment key={i}>
        <Wire d={doc ? `M${b.w * .1} ${hh} L${b.w * .1} ${y - b.y + ch / 2} L${x - b.x} ${y - b.y + ch / 2}` : `M${hw / 2 + hx - b.x} ${hh} L${hw / 2 + hx - b.x} ${hh + 35 * u} L${sx - b.x} ${hh + 35 * u} L${sx - b.x} ${y - b.y}`} p={ease(s, a - .2, .45)} w={b.w} h={b.h} sw={5 * u} style={{left: b.x, top: b.y}}/>
        <In3 at={a} k="hinge" o="50% 0%" style={{position: 'absolute', left: x, top: y, width: cw, height: ch}}><div style={{width: '100%', height: '100%', background: T.white, borderRadius: 20 * u, borderTop: `${8 * u}px solid ${T.orange}`, boxShadow: T.shadow, display: 'flex', alignItems: 'center', justifyContent: doc ? 'flex-start' : 'center', padding: `0 ${26 * u}px`, gap: 16 * u}}>
          <Ic n={m.icon || 'ok'} size={Math.min(ch * .4, 56 * u)}/><div style={{fontFamily: BODY, fontWeight: 700, fontSize: fit(m.t, cw - 110 * u, Math.min(ch * .34, 64 * u), .56, 2), color: T.ink, lineHeight: 1.2}}>{m.t}</div>
        </div></In3></React.Fragment>; })}
  </>;
};
// dem-so: số Barlow cam chạy + cung đồng hồ vàng tự vẽ + nhãn
const DemSo: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const p = ease(s, .25, 1.3); const v = d.from + (d.to - d.from) * p; const dec = d.dec ?? 0;
  const R = Math.min(b.w * .36, b.h * .5); const txt = `${v.toFixed(dec).replace('.', ',')}`; const fz = fit(txt + (d.unit || ''), R * 1.45, R * .72, .5);
  const frac = d.unit === '%' ? Math.max(0, Math.min(1, d.to / 100)) : 1; const arc = (a: number) => `M${R * .1} ${R * 1.05} A${R * .95} ${R * .95} 0 ${a > .5 ? 1 : 0} 1 ${R + R * .95 * Math.cos(Math.PI * (1 - a))} ${R * 1.05 - R * .95 * Math.sin(Math.PI * (1 - a))}`;
  const cx = b.x + b.w / 2;
  return <div style={{position: 'absolute', left: cx - R, top: b.y + b.h / 2 - R * .85, width: R * 2, height: R * 2}}>
    <svg width={R * 2} height={R * 1.2} style={{position: 'absolute', overflow: 'visible'}}>
      <path d={arc(.9999)} fill="none" stroke={T.line} strokeWidth={22 * u} strokeLinecap="round"/>
      <path d={arc(Math.max(.001, frac * p))} fill="none" stroke={T.orange} strokeWidth={22 * u} strokeLinecap="round" style={{filter: `drop-shadow(0 0 ${12 * u}px ${T.gold})`}}/>
    </svg>
    <In3 at={.1} k="drop" style={{position: 'absolute', left: 0, right: 0, top: R * .35, textAlign: 'center'}}><div style={{...head(fz, T.red), fontVariantNumeric: 'tabular-nums', lineHeight: 1}}>{txt}<span style={{fontSize: fz * .45, color: T.orange}}>{d.unit}</span></div></In3>
    {d.label && <In3 at={.5} k="rise" style={{position: 'absolute', left: -R * .3, right: -R * .3, top: R * 1.25, textAlign: 'center'}}><div style={{fontFamily: BODY, fontWeight: 700, fontSize: fit(d.label, R * 2.4, Math.min(70 * u, R * .2), .56, 2), color: T.ink, lineHeight: 1.25}}>{d.label}</div></In3>}
  </div>;
};
// so-sanh: thẻ trắng (trước, gạch ✗) lùi xa khi thẻ mực (sau, ✓ vàng) lật vào; dây sáng nối hai thẻ
const SoSanh: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const ha = typeof d.hien_at === 'number' ? d.hien_at : 1; const L = d.trai || {}, R = d.phai || {};
  const th = titleH(d.title, b, u, 72); const g = (doc ? 60 : 110) * u;
  const cw = doc ? b.w : (b.w - g) / 2; const chh = doc ? (b.h - th - g) / 2 : b.h - th;
  const back = ease(s, ha, .6); const card = (side: any, dark: boolean, i: number) => { const ds: any[] = side.muc || []; const nr = Math.max(1, ds.length);
    const tf = fit(side.tieu_de, cw - 80 * u, Math.min(chh * .2, 110 * u), .46); const rh = Math.min((chh - tf * 1.5 - 70 * u) / nr, 170 * u); const fz = fit(ds.reduce((a: string, x: string) => (x.length > a.length ? x : a), ''), cw - 150 * u, Math.min(rh * .4, 72 * u), .56, 2);
    return <div style={{width: '100%', height: '100%', borderRadius: 28 * u, background: dark ? T.ink : T.white, padding: `${30 * u}px ${36 * u}px`, boxShadow: T.panelShadow, border: `${3 * u}px solid ${dark ? T.gold : T.line}`}}>
      <div style={{...head(tf, dark ? T.gold : T.muted)}}>{side.tieu_de}</div>
      <div style={{height: 5 * u, width: 90 * u, background: dark ? T.orange : T.line, margin: `${14 * u}px 0 ${18 * u}px`}}/>
      {ds.map((x: string, j: number) => <In3 key={j} at={(i ? ha + .25 : .3) + j * .18} k="rise" style={{display: 'flex', alignItems: 'center', gap: 20 * u, height: rh}}>
        <div style={{width: rh * .5, height: rh * .5, borderRadius: rh * .12, background: dark ? T.green : T.red + '25', display: 'grid', placeItems: 'center', flexShrink: 0}}><Ic n={dark ? 'ok' : 'x'} size={rh * .38} color={dark ? T.white : T.red} sw={6}/></div>
        <div style={{fontFamily: BODY, fontWeight: 700, fontSize: fz, color: dark ? T.cream : T.muted, lineHeight: 1.2, textDecoration: dark ? 'none' : 'line-through', textDecorationColor: T.red + '90'}}>{x}</div></In3>)}
    </div>; };
  const y0 = b.y + th;
  return <><Title t={d.title} b={b} size={72 * u}/>
    <In3 at={.05} k="rise" style={{position: 'absolute', left: b.x, top: y0, width: cw, height: chh}}><div style={{width: '100%', height: '100%', transform: `perspective(1600px) ${doc ? `rotateX(${back * 10}deg)` : `rotateY(${back * 14}deg)`} scale(${1 - back * .05})`, opacity: 1 - back * .2, transformOrigin: doc ? '50% 0%' : '0% 50%'}}>{card(L, false, 0)}</div></In3>
    <Wire d={doc ? `M${b.w / 2} ${y0 - b.y + chh} L${b.w / 2} ${y0 - b.y + chh + g}` : `M${cw} ${y0 - b.y + chh / 2} L${cw + g} ${y0 - b.y + chh / 2}`} p={ease(s, ha - .2, .4)} w={b.w} h={b.h} sw={8 * u} style={{left: b.x, top: b.y}}/>
    <In3 at={ha} k="flipY" o={doc ? '50% 0%' : '0% 50%'} style={{position: 'absolute', left: doc ? b.x : b.x + cw + g, top: doc ? y0 + chh + g : y0, width: cw, height: chh}}>{card(R, true, 1)}</In3>
  </>;
};
// bieu-do-cot: trục dây sáng tự vẽ, cột đào/cam mọc lên (cột cao nhất cam phát sáng), cả biểu đồ nghiêng 3D
const BieuDo: React.FC<P> = ({d, b}) => {
  const {u, s, f, fps} = useK(); const bars: any[] = d.bars || []; const n = Math.max(1, bars.length); const mx = Math.max(1e-6, ...bars.map((x) => x.v));
  const th = titleH(d.title, b, u, 76); const ch = b.h - th - 90 * u; const g = Math.min(60 * u, b.w * .04); const bw = Math.min((b.w - 120 * u - g * (n + 1)) / n, 260 * u);
  const tot = n * bw + (n + 1) * g; const x0 = (b.w - tot) / 2; const a0 = typeof d.chay_at === 'number' ? d.chay_at : .3;
  return <><Title t={d.title} b={b} size={76 * u}/>
    <div style={{position: 'absolute', left: b.x, top: b.y + th, width: b.w, height: ch + 90 * u, transform: 'perspective(1800px) rotateY(-7deg) rotateX(4deg)'}}>
      <Wire d={`M${x0} ${ch * .05} L${x0} ${ch} L${x0 + tot} ${ch}`} p={ease(s, .05, .6)} w={b.w} h={ch + 90 * u} sw={5 * u}/>
      {bars.map((x, i) => { const q = spr(f, fps, a0 + i * .15, {damping: 16, stiffness: 110, mass: 1}); const hh = Math.max(6 * u, (ch * .82) * (x.v / mx) * Math.min(1.05, q)); const top = x.v === mx;
        const val = (x.v * Math.min(1, q)); const vt = (Number.isInteger(x.v) ? Math.round(val).toString() : val.toFixed(1).replace('.', ',')) + (d.unit || '');
        return <div key={i} style={{position: 'absolute', left: x0 + g + i * (bw + g), top: ch - hh, width: bw, height: hh, borderRadius: `${18 * u}px ${18 * u}px 0 0`, background: top ? `linear-gradient(${T.gold},${T.orange})` : `linear-gradient(${T.peach},${T.peach}CC)`, boxShadow: top ? `0 0 ${30 * u}px ${T.gold}AA` : T.shadow}}>
          <div style={{position: 'absolute', top: -Math.min(bw * .4, 90 * u) * 1.2, left: -30 * u, right: -30 * u, textAlign: 'center', ...head(fit(vt, bw + 50 * u, Math.min(bw * .4, 90 * u), .5), top ? T.red : T.ink)}}>{vt}</div>
          <div style={{position: 'absolute', top: hh + 16 * u, left: -g / 2, right: -g / 2, textAlign: 'center', fontFamily: BODY, fontWeight: 700, fontSize: fit(x.label, bw + g, 46 * u, .56, 2), color: T.ink, lineHeight: 1.15}}>{x.label}</div>
        </div>; })}
    </div></>;
};
// dong-thoi-gian: dây chữ S uốn qua các node, xung sáng chạy tới từng mốc, node đổi sang cam khi tới
const DongTG: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const N = Math.min((doc ? b.h / n * .52 : b.w / n * .3), 170 * u);
  const pts = it.map((_, i) => doc ? [b.w * (i % 2 ? .72 : .28), (b.h / n) * (i + .5)] : [(b.w / n) * (i + .5), b.h * (i % 2 ? .62 : .38)]);
  let path = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < n; i++) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i]; path += doc ? ` C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}` : ` C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`; }
  const ats = it.map((m, i) => tAt(m.at, i, .45, .3)); const last = ats[n - 1] ?? 1; const wp = interpolate(s, [ats[0] ?? .3, last + .2], [0, 1], cl);
  const lw = doc ? b.w * .42 : b.w / n - 20 * u;
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h}}>
    <svg width={b.w} height={b.h} style={{position: 'absolute'}}><path d={path} fill="none" stroke={T.line} strokeWidth={8 * u} strokeDasharray={`${2 * u} ${14 * u}`} strokeLinecap="round"/></svg>
    <Wire d={path} p={wp} w={b.w} h={b.h} sw={8 * u}/>
    {pts.map(([x, y], i) => { const on = s >= ats[i]; const up = doc ? false : i % 2 === 0;
      return <In3 key={i} at={ats[i]} k="spin" style={{position: 'absolute', left: x - N / 2, top: y - N / 2, width: N, height: N}}>
        <div style={{width: N, height: N, borderRadius: N * .24, background: on ? `linear-gradient(140deg,${T.gold},${T.orange})` : T.white, border: `${3 * u}px solid ${T.gold}`, boxShadow: on ? `0 0 ${30 * u}px ${T.gold}` : T.shadow, display: 'grid', placeItems: 'center', ...head(fit(it[i].nhan || String(i + 1), N * .8, N * .5, .5), T.ink)}}>{it[i].nhan || i + 1}</div>
        <div style={{position: 'absolute', width: lw, left: doc ? (i % 2 ? -lw - 24 * u : N + 24 * u) : N / 2 - lw / 2, top: doc ? N / 2 : up ? undefined : N + 18 * u, bottom: !doc && up ? N + 18 * u : undefined, transform: doc ? 'translateY(-50%)' : undefined, textAlign: doc ? (i % 2 ? 'right' : 'left') : 'center', fontFamily: BODY, fontWeight: 700, fontSize: fit(it[i].t, lw, Math.min(N * (doc ? .5 : .42), 62 * u), .56, 2), color: T.ink, lineHeight: 1.2}}>{it[i].t}</div>
      </In3>; })}
  </div>;
};
// buoc: đĩa conic xoay chứa số bước (nền đào–cam), tiêu đề Barlow, dòng phụ, thanh tiến trình sáng chạy
const Buoc: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const D = Math.min(doc ? b.w * .55 : b.h * .62, 460 * u); const tw = doc ? b.w : b.w - D - 70 * u;
  const tf = fit(d.title, tw, Math.min(130 * u, b.h * .2), .46, 2);
  const txt = <div style={{width: tw, textAlign: doc ? 'center' : 'left'}}>
    <In3 at={.2} k="swing" o="0% 50%"><div style={{fontFamily: BODY, fontWeight: 700, fontSize: 38 * u, color: T.ink, letterSpacing: 6}}>BƯỚC {d.so}{d.tong ? ` / ${d.tong}` : ''}</div></In3>
    <In3 at={.35} k="flipX" o="50% 0%"><div style={{...head(tf, T.white), textShadow: '0 8px 24px #5E341F80', marginTop: 10 * u}}>{d.title}</div></In3>
    {d.phu && <In3 at={.55} k="rise"><Tag size={fit(d.phu, tw * .9, 44 * u, .47)} style={{display: 'inline-block', marginTop: 22 * u}}>{d.phu}</Tag></In3>}
    <div style={{height: 10 * u, marginTop: 30 * u, background: '#FFFFFF55', borderRadius: 10, overflow: 'hidden'}}><div style={{height: '100%', width: `${ease(s, .6, 1.2) * 100}%`, background: T.ink}}/></div>
  </div>;
  const disk = <In3 at={.02} k="spin" style={{width: D, height: D, position: 'relative', flexShrink: 0}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `conic-gradient(${T.white} 0deg 76deg,${T.peach} 76deg 88deg,${T.white} 88deg 177deg,${T.ink} 177deg 187deg,${T.gold} 187deg 274deg,${T.peach} 274deg 285deg,${T.white} 285deg)`, transform: `rotate(${s * 18}deg)`, boxShadow: T.panelShadow}}/>
    <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', ...head(D * .62, T.white), textShadow: `${D * .03}px ${D * .04}px ${D * .05}px #211C1B90`}}>{d.so}</div>
  </In3>;
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: 60 * u}}>{disk}{txt}</div>;
};
// so-lon-nhan: số serif nghiêng khổng lồ giữa vòng thẻ kính xoay chậm (nền tối), nhãn vàng dưới
const SoLon: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const R = Math.min(b.w, b.h) * .42; const so = String(d.so || ''); const fz = fit(so, R * 1.5, R * 1.1, .55);
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h}}>
    <div style={{position: 'absolute', left: b.w / 2 - R * .6, top: b.h * .42 - R * .6, width: R * 1.2, height: R * 1.2, borderRadius: '50%', background: `radial-gradient(circle,${T.orange}90,transparent 70%)`, filter: `blur(${20 * u}px)`}}/>
    {Array.from({length: 6}, (_, i) => { const a = i / 6 * Math.PI * 2 - Math.PI / 2 + s * .25; const tw = R * .42, thh = R * .28;
      return <In3 key={i} at={.05 + i * .08} k="flipY" style={{position: 'absolute', left: b.w / 2 + Math.cos(a) * R * 1.05 - tw / 2, top: b.h * .42 + Math.sin(a) * R * .9 - thh / 2, width: tw, height: thh}}>
        <div style={{width: '100%', height: '100%', border: `${2 * u}px solid ${T.orange}`, borderRadius: 18 * u, background: T.glass, boxShadow: `0 0 ${18 * u}px ${T.gold}55`, display: 'grid', placeItems: 'center'}}><Ic n={['spark', 'may-tinh', 'bieu-do', 'thu', 'video', 'kinh-lup'][i]} size={thh * .55}/></div></In3>; })}
    <In3 at={.1} k="drop" style={{position: 'absolute', left: 0, right: 0, top: b.h * .42 - fz * .55, textAlign: 'center'}}><div style={{fontFamily: NUM, fontStyle: 'italic', fontWeight: 800, fontSize: fz, lineHeight: 1.1, color: T.white, textShadow: '0 15px 40px #000'}}>{so}</div></In3>
    {d.dong && <In3 at={.45} k="flipX" o="50% 0%" style={{position: 'absolute', left: 0, right: 0, top: b.h * .42 + R * 1.02, display: 'flex', justifyContent: 'center'}}><Tag size={fit(d.dong, b.w * .9, Math.min(80 * u, b.h * .1), .47)} style={{background: T.gold, color: T.ink}}>{d.dong}</Tag></In3>}
  </div>;
};

const KIND: Record<string, React.FC<P>> = {
  'tieu-de': TieuDe, 'tu-khoa': TuKhoa, 'dau-moc': DauMoc, 'the-icon': TheIcon, 'trich-dan': TrichDan, 'ten-chuc-danh': TenChucDanh, 'mui-ten': MuiTen,
  'canh-bao': CanhBao, 'bong-thoai': BongThoai, 'thong-bao': ThongBao, 'go-chu': GoChu, 'emoji-noi': EmojiNoi, 'nut-cta': NutCta, 'the-anh': TheAnh,
  'chu-sau-nguoi': ChuSau, 'chu-khoa-2-tang': ChuKhoa,
  'the-viec': TheViec, checklist: Checklist, 'so-do-nhanh': SoDo, 'the-nhom': TheNhom, 'dem-so': DemSo, 'so-sanh': SoSanh, 'bieu-do-cot': BieuDo,
  'dong-thoi-gian': DongTG, buoc: Buoc, 'so-lon-nhan': SoLon,
};
const NEN: Record<string, 'cream' | 'dark' | 'peach'> = {'so-lon-nhan': 'dark', buoc: 'peach'};
const TU_NEN = new Set(['checklist', 'so-sanh']); // tự có panel riêng: bản gọn không lót thẻ

// Thoát: mờ + lùi nhẹ trong 0,22 giây cuối
const Out: React.FC<{children?: React.ReactNode}> = ({children}) => {
  const {s, dur, u} = useK(); const q = interpolate(s, [dur - .22, dur], [0, 1], {...cl, easing: T.inOut});
  return <AbsoluteFill style={{opacity: 1 - q, transform: `perspective(1400px) translateY(${-16 * u * q}px) rotateX(${q * 10}deg)`}}>{children}</AbsoluteFill>;
};

export const TisaWF: React.FC<any> = (p) => {
  const {W, H, doc, u} = useK(); const C = KIND[p.k] ?? TieuDe; const full = !p.transparent; const bang = !!KIND[p.k] && ['the-viec', 'checklist', 'so-do-nhanh', 'the-nhom', 'dem-so', 'so-sanh', 'bieu-do-cot', 'dong-thoi-gian', 'buoc', 'so-lon-nhan'].includes(p.k);
  let b: B = {x: 0, y: 0, w: W, h: H}; let card: B | null = null;
  if (bang) {
    if (full) b = doc ? {x: W * .07, y: H * .2, w: W * .86, h: H * .56} : {x: W * .07, y: H * .1, w: W * .86, h: H * .8};
    else {
      const cw = doc ? W * .9 : W * .6, ch = doc ? H * .32 : H * .52; card = {x: (W - cw) / 2, y: (H - ch) / 2, w: cw, h: ch};
      const pd = 34 * u; b = {x: card.x + pd, y: card.y + pd, w: cw - 2 * pd, h: ch - 2 * pd};
      if (TU_NEN.has(p.k)) { b = card; card = null; }
    }
  }
  const nen = NEN[p.k] ?? 'cream';
  return <AbsoluteFill style={{fontFamily: BODY, color: T.ink}}>
    {full && <BG kind={nen}/>}
    <Out>
      {card && <In3 at={0} k="rise" style={{position: 'absolute', left: card.x, top: card.y, width: card.w, height: card.h}}><div style={{width: '100%', height: '100%', borderRadius: 30 * u, background: nen === 'dark' ? T.dark + 'F0' : nen === 'peach' ? `linear-gradient(145deg,${T.peach},${T.orange})` : T.cream + 'F4', border: `${3 * u}px solid ${T.gold}`, boxShadow: '0 20px 40px #00000040'}}/></In3>}
      <C d={p.d || {}} b={b} gon={!full}/>
    </Out>
  </AbsoluteFill>;
};
