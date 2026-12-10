// Bộ 26 kiểu graphic TISA vẽ theo ngôn ngữ Proof Motion: thẻ minh chứng navy bo 42, khung nhấn coral/vàng "chụp" vào,
// chip nhiều màu, terminal, chữ neon xanh, nút bấm + con trỏ. Chuyển động: đập, chia bài, lật đồng xu, xoay.
// props: k = tên kiểu chung, d = nội dung chuẩn hóa (khop.py), transparent = lớp phủ, gon = bản gọn khi đang chiếu cảnh quay màn hình.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {T} from './theme';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const DISP = T.fonts.display, BODY = T.fonts.body; const MONO = 'Menlo, Consolas, monospace';
const COL = [T.orange, T.purple, T.blue, T.green, T.coral, T.yellow];
type B = {x: number; y: number; w: number; h: number};
type P = {d: any; b: B; gon?: boolean};

const useK = () => {
  const f = useCurrentFrame(); const {fps, width: W, height: H, durationInFrames} = useVideoConfig();
  const doc = H > W; return {f, fps, s: f / fps, W, H, doc, dur: durationInFrames / fps, u: doc ? W / 1080 : H / 1080};
};
const spr = (f: number, fps: number, at: number, cfg: any = T.spring) => spring({frame: f - Math.round(at * fps), fps, config: cfg});
const ease = (s: number, a: number, d: number) => interpolate(s, [a, a + d], [0, 1], {...cl, easing: T.ease});
const fit = (t: any, maxW: number, base: number, cw = .5, lines = 1) => {
  const ls = String(t ?? '').split('\n'); const L = Math.max(1, ...ls.map((x) => x.length));
  const Wd = Math.max(1, ...ls.join(' ').split(/\s+/).map((x) => x.length)); // từ dài nhất phải nằm gọn một dòng
  return Math.max(base * .22, Math.min(base, (maxW * (lines > 1 ? lines * .82 : 1)) / (L * cw), (maxW * .96) / (Wd * cw * 1.08)));
};
const tAt = (x: any, i: number, step = .3, from = .25) => (typeof x === 'number' ? x : from + i * step);

// Vào 3D kiểu Proof: đập (slam), chia bài (deal), đồng xu (coin), bật (pop), nghiêng (tilt), trượt có quán tính (slide)
type K3 = 'slam' | 'deal' | 'coin' | 'pop' | 'tilt' | 'slide' | 'fold';
const In3: React.FC<{at?: number; k?: K3; style?: React.CSSProperties; o?: string; children?: React.ReactNode}> = ({at = 0, k = 'pop', style, o, children}) => {
  const {f, fps, u} = useK(); const p = spr(f, fps, at, k === 'slam' ? {damping: 13, stiffness: 210, mass: .8} : T.spring); const q = 1 - p; let tr = '', blur = 0;
  if (k === 'slam') { tr = `scale(${1 + q * .55})`; blur = q * 10; }
  else if (k === 'deal') tr = `perspective(1300px) translateX(${q * -260 * u}px) rotateZ(${q * -16}deg) rotateY(${q * 50}deg)`;
  else if (k === 'coin') tr = `perspective(1300px) rotateY(${q * 360}deg) scale(${.7 + .3 * p})`;
  else if (k === 'tilt') tr = `perspective(1300px) rotateX(${q * 55}deg) translateY(${q * 40 * u}px)`;
  else if (k === 'slide') tr = `perspective(1300px) translateX(${q * 220 * u}px) rotateY(${q * -35}deg)`;
  else if (k === 'fold') tr = `perspective(1300px) rotateX(${q * -90}deg)`;
  else tr = `translateY(${q * 38 * u}px) scale(${.9 + .1 * p})`;
  return <div style={{...style, opacity: Math.min(1, Math.max(0, p * 1.8)), transform: tr, transformOrigin: o ?? '50% 50%', filter: blur > .3 ? `blur(${blur}px)` : undefined}}>{children}</div>;
};
const Center: React.FC<{children?: React.ReactNode}> = ({children}) =>
  <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</AbsoluteFill>;
// Khung nhấn của bộ: viền coral/vàng chụp vào (thu từ to về đúng cỡ)
const Khung: React.FC<{at: number; color?: string; inset?: number; r?: number; w?: number}> = ({at, color = T.coral, inset = 0, r = 26, w = 6}) => {
  const {f, fps, u} = useK(); const p = spr(f, fps, at, {damping: 14, stiffness: 200, mass: .7});
  return <div style={{position: 'absolute', inset: -inset * u, border: `${w * u}px solid ${color}`, borderRadius: r * u, opacity: Math.min(1, p * 2), transform: `scale(${1.18 - .18 * p})`, pointerEvents: 'none'}}/>;
};

const IC: Record<string, string> = {
  robot: 'M20 24h24v22H20zM32 16v8M26 33h2M36 33h2M27 40h10M14 31v8M50 31v8',
  nao: 'M30 14a8 8 0 0 0-14 6 9 9 0 0 0-2 15 8 8 0 0 0 10 11 7 7 0 0 0 6 4zM34 14a8 8 0 0 1 14 6 9 9 0 0 1 2 15 8 8 0 0 1-10 11 7 7 0 0 1-6 4z',
  lua: 'M32 54c-10 0-16-7-16-15 0-9 8-13 9-23 6 4 9 9 9 14 2-2 3-5 3-8 6 5 11 11 11 17 0 9-6 15-16 15z',
  tim: 'M32 52S12 40 12 26a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 14-20 26-20 26z',
  sao: 'M32 10l6.5 14 15 1.6-11.3 10 3.3 15L32 43l-13.5 7.6 3.3-15-11.3-10 15-1.6z',
  tien: 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M38 25c-2-3-10-3-11 1s11 5 11 10-9 5-12 1M32 18v28',
  'dong-ho': 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M32 20v12l8 6',
  'dien-thoai': 'M22 10h20v44H22zM29 47h6', 'tia-set': 'M36 8L18 36h12l-4 20 20-30H34z',
  'muc-tieu': 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M32 22a10 10 0 1 0 0 20 10 10 0 1 0 0-20M32 31v2',
  'ten-lua': 'M32 8c10 8 12 20 8 32H24c-4-12-2-24 8-32zM24 40l-8 8 8 2M40 40l8 8-8 2M28 50l4 8 4-8M32 22v6',
  'canh-bao': 'M32 10l24 42H8zM32 26v12M32 45v1', video: 'M10 18h32v28H10zM42 28l12-8v24l-12-8',
  viet: 'M44 12l8 8-28 28-10 2 2-10zM38 18l8 8', anh: 'M10 14h44v36H10zM10 42l14-14 12 12 6-6 12 12M42 24a3 3 0 1 0 0 1',
  nhom: 'M24 26a8 8 0 1 0 0-1M8 50c0-12 32-12 32 0M44 24a6 6 0 1 0 0-1M42 36c10 0 16 4 16 12', nguoi: 'M32 26a10 10 0 1 0 0-1M14 54c0-20 36-20 36 0',
  khoa: 'M18 30h28v22H18zM24 30v-8a8 8 0 0 1 16 0v8M32 39v5', 'bong-den': 'M32 10a14 14 0 0 0-8 26v6h16v-6a14 14 0 0 0-8-26zM26 48h12M28 54h8',
  chat: 'M10 14h44v28H28l-12 10V42h-6zM20 24h24M20 32h16', 'bieu-do': 'M14 45V31h8v14M28 45V22h8v23M42 45V12h8v33',
  'kinh-lup': 'M40 40l14 14M43 28a15 15 0 1 1-30 0 15 15 0 1 1 30 0', ok: 'M15 32l11 11 24-26', x: 'M18 18l28 28M46 18L18 46',
  like: 'M22 28v24H12V28zM22 30l10-18c4 0 6 3 5 7l-2 7h13c3 0 5 3 4 6l-4 14c-1 3-3 4-6 4H22',
  loa: 'M10 26v12h10l14 12V14L20 26zM42 24c4 4 4 12 0 16M48 18c8 8 8 20 0 28', lich: 'M12 16h40v36H12zM12 26h40M22 10v10M42 10v10',
  qua: 'M12 26h40v10H12zM16 36h32v18H16zM32 26v28', 'may-tinh': 'M14 14h36v28H14zM10 49h44M26 42v7M38 42v7', thu: 'M12 18h40v28H12zM12 18l20 16 20-16',
  cup: 'M20 12h24v12a12 12 0 0 1-24 0zM20 16h-8c0 8 4 12 8 12M44 16h8c0 8-4 12-8 12M32 36v10M22 52h20M26 46h12', hoi: 'M24 24a8 8 0 1 1 12 7c-3 2-4 4-4 7M32 46v1',
  hex: 'M32 10l23 13v20L32 56 9 43V23zM32 23v20M22 32h20', code: 'M12 12h40v40H12zM24 24l-6 8 6 8M40 24l6 8-6 8', tay: 'M24 34V14a4 4 0 0 1 8 0v16M32 28a4 4 0 0 1 8 0v4M40 30a4 4 0 0 1 8 0v8c0 10-6 16-14 16h-4c-6 0-10-4-14-10l-4-8a4 4 0 0 1 7-4l3 5',
};
const ALIAS: Record<string, string> = {'bat-tay': 'nhom', 'tay-chi': 'tay', camera: 'video', mic: 'loa', 'so-tay': 'viet', 'kim-cuong': 'sao', 'dong-ho-cat': 'dong-ho', giam: 'bieu-do', the: 'tien', nha: 'khoa', ghim: 'muc-tieu', xe: 'ten-lua', bang: 'bieu-do'};
const Ic: React.FC<{n?: string; size: number; color?: string; sw?: number}> = ({n, size, color = T.orange, sw = 3.5}) =>
  <svg viewBox="0 0 64 64" width={size} height={size} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{flexShrink: 0}}><path d={IC[n ?? ''] ?? IC[ALIAS[n ?? ''] ?? ''] ?? IC.hex}/></svg>;
const it900 = (size: number, color: string = T.white): React.CSSProperties => ({fontFamily: DISP, fontWeight: 900, fontStyle: 'italic', fontSize: size, lineHeight: 1.05, color, whiteSpace: 'pre-line', overflowWrap: 'anywhere'});
const bd = (size: number, color: string = T.white): React.CSSProperties => ({fontFamily: BODY, fontWeight: 700, fontSize: size, lineHeight: 1.22, color, overflowWrap: 'anywhere'});
const card = (u: number, bg: string = T.dark): React.CSSProperties => ({background: bg, borderRadius: 42 * u, border: `${2 * u}px solid ${T.white}22`, boxShadow: `0 ${24 * u}px ${60 * u}px ${T.shadow}`, position: 'relative'});

const BG: React.FC<{kind?: 'dark' | 'orange'}> = ({kind = 'dark'}) => {
  const {s, u} = useK();
  return <AbsoluteFill style={{background: kind === 'orange' ? `linear-gradient(155deg,${T.orange},${T.yellow} 62%,${T.coral})` : T.dark}}>
    <AbsoluteFill style={{background: `radial-gradient(circle at ${45 + Math.sin(s * .5) * 8}% 30%,${kind === 'orange' ? T.white + '40' : T.orange + '38'},transparent 52%)`}}/>
    <AbsoluteFill style={{backgroundImage: `linear-gradient(${T.white}12 1px,transparent 1px),linear-gradient(90deg,${T.white}12 1px,transparent 1px)`, backgroundSize: `${80 * u}px ${80 * u}px`}}/>
  </AbsoluteFill>;
};

// ================= LỚP PHỦ =================
// tieu-de: chữ đập vào (mờ → nét), dòng 2 vàng có khung nhấn coral vẽ quanh
const TieuDe: React.FC<P> = ({d}) => {
  const {u, W, doc} = useK(); const mw = doc ? W * .86 : W * .58; const f1 = fit(d.l1, mw, (doc ? 92 : 84) * u, .46), f2 = fit(d.l2, mw - 60 * u, (doc ? 128 : 116) * u, .46);
  const sang = d.kieu === 'sang';
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}}>
    {d.l1 && <In3 at={.03} k="slam"><div style={{...it900(f1, sang ? T.dark : T.white), textShadow: sang ? 'none' : `0 6px 10px ${T.shade}`}}>{d.l1}</div></In3>}
    {d.l2 && <In3 at={.2} k="slam" style={{position: 'relative', marginTop: 10 * u, padding: `${4 * u}px ${28 * u}px ${10 * u}px`}}>
      <div style={{...it900(f2, T.yellow), textShadow: `0 0 ${18 * u}px ${T.orange}, 0 6px 8px ${T.shade}`}}>{d.l2}</div><Khung at={.55} r={22}/></In3>}
  </div></Center>;
};
// tu-khoa: bút dạ vàng quét ngang sau chữ đen + ô icon trắng
const TuKhoa: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .86 : W * .56; const fz = fit(d.chu, mw - 170 * u, (doc ? 100 : 92) * u, .47, 2); const p = ease(s, .2, .55);
  return <Center><div style={{display: 'flex', alignItems: 'center', gap: 22 * u, maxWidth: mw}}>
    <In3 at={.02} k="coin"><div style={{width: 130 * u, height: 130 * u, background: T.white, borderRadius: 34 * u, display: 'grid', placeItems: 'center', boxShadow: `0 14px 28px ${T.shadow}`}}><Ic n={d.icon} size={92 * u}/></div></In3>
    <div style={{position: 'relative', padding: `${8 * u}px ${26 * u}px`}}>
      <div style={{position: 'absolute', inset: 0, background: T.yellow, transform: `skewX(-10deg) scaleX(${p})`, transformOrigin: 'left', borderRadius: 8 * u, boxShadow: `0 10px 24px ${T.shadow}`}}/>
      <div style={{position: 'relative', ...it900(fz, T.dark), opacity: ease(s, .3, .3)}}>{d.chu}</div>
    </div>
  </div></Center>;
};
// dau-moc: con dấu chữ nhật viền kép coral, đập từ xa + rung
const DauMoc: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .8 : W * .5; const fz = fit(d.chu, mw - 90 * u, (doc ? 118 : 110) * u, .47, 2);
  const sh = s > .2 && s < .5 ? Math.sin(s * 95) * 6 * u * (1 - (s - .2) / .3) : 0;
  return <Center><In3 at={.03} k="slam"><div style={{transform: `rotate(${d.xoay ?? -7}deg) translateX(${sh}px)`, border: `${10 * u}px solid ${T.coral}`, borderRadius: 18 * u, padding: 10 * u, background: '#0D132199'}}>
    <div style={{border: `${4 * u}px solid ${T.coral}`, borderRadius: 10 * u, padding: `${14 * u}px ${36 * u}px`, ...it900(fz, T.coral), textAlign: 'center', letterSpacing: 2,
      WebkitMaskImage: 'repeating-linear-gradient(115deg,#000 0 14px,#000c 14px 17px,#000 17px 31px)', maskImage: 'repeating-linear-gradient(115deg,#000 0 14px,#000c 14px 17px,#000 17px 31px)'}}>{d.chu}</div>
  </div></In3></Center>;
};
// the-icon: ô trắng bo 44 lật đồng xu phía trên, chữ hai tầng phía dưới
const TheIcon: React.FC<P> = ({d}) => {
  const {u, W, doc} = useK(); const mw = doc ? W * .86 : W * .55; const f1 = fit(d.l1, mw, 44 * u, .58), f2 = fit(d.l2, mw, (doc ? 96 : 88) * u, .46, 2);
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 * u, textAlign: 'center', maxWidth: mw}}>
    <In3 at={.02} k="coin"><div style={{width: 200 * u, height: 200 * u, background: T.white, borderRadius: 48 * u, display: 'grid', placeItems: 'center', boxShadow: `0 16px 30px ${T.shadow}`, position: 'relative'}}><Ic n={d.icon} size={130 * u}/><Khung at={.5} color={T.yellow} inset={12} r={58}/></div></In3>
    <In3 at={.25} k="pop">{d.l1 && <div style={{...bd(f1, T.white), textShadow: `0 4px 8px ${T.shade}`}}>{d.l1}</div>}<div style={{...it900(f2, T.white), textShadow: `0 6px 8px ${T.shade}`}}>{d.l2}</div></In3>
  </div></Center>;
};
// trich-dan: tờ giấy kem chia bài vào, ngoặc vàng, khung nhấn quanh dòng 2
const TrichDan: React.FC<P> = ({d}) => {
  const {u, W, doc} = useK(); const mw = doc ? W * .86 : W * .55; const f = fit([d.l1, d.l2].join('\n'), mw - 110 * u, (doc ? 80 : 74) * u, .46);
  return <Center><In3 at={.03} k="deal"><div style={{...card(u, T.cream), padding: `${56 * u}px ${54 * u}px ${44 * u}px`, maxWidth: mw, transform: 'rotate(1.5deg)', border: `${4 * u}px solid ${T.orange}`}}>
    <div style={{position: 'absolute', left: 36 * u, top: -60 * u, ...it900(170 * u, T.orange), lineHeight: 1}}>“</div>
    {d.l1 && <div style={it900(f, T.ink)}>{d.l1}</div>}
    {d.l2 && <div style={{position: 'relative', display: 'inline-block', marginTop: 10 * u, padding: `${2 * u}px ${14 * u}px`}}><div style={it900(f, T.orange)}>{d.l2}</div><Khung at={.6} color={T.coral} r={14} w={5}/></div>}
    {d.tac_gia && <div style={{...bd(30 * u, T.ink), marginTop: 20 * u, opacity: .7}}>— {d.tac_gia}</div>}
  </div></In3></Center>;
};
// ten-chuc-danh: thẻ hồ sơ kem viền cam dày, bóng đặc cam lệch, ảnh tròn giữ chỗ
const TenChucDanh: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .86 : W * .5; const A = 150 * u; const f1 = fit(d.ten, mw - A - 110 * u, 84 * u, .47), f2 = fit(d.cd, mw - A - 110 * u, 36 * u, .58);
  return <Center><In3 at={.03} k="tilt" o="50% 100%"><div style={{display: 'flex', alignItems: 'center', gap: 30 * u, background: `linear-gradient(145deg,${T.cream},${T.white})`, border: `${5 * u}px solid ${T.orange}`, borderRadius: 34 * u, padding: `${22 * u}px ${40 * u}px ${22 * u}px ${24 * u}px`, boxShadow: `0 ${14 * u}px 0 ${T.orange}BB, 0 ${30 * u}px ${44 * u}px ${T.shadow}`, maxWidth: mw, transform: `rotate(${Math.sin(s * .6) * .5}deg)`}}>
    <div style={{width: A, height: A, borderRadius: '50%', border: `${7 * u}px solid ${T.orange}`, background: T.cream, display: 'grid', placeItems: 'center', flexShrink: 0}}><Ic n="nguoi" size={A * .6}/></div>
    <div>{d.cd && <div style={bd(f2, T.ink)}>{d.cd}</div>}<div style={{...it900(f1, T.orange), marginTop: 4 * u}}>{d.ten}</div></div>
  </div></In3></Center>;
};
// mui-ten: mũi tên khối cam viền vàng nhún, nhãn chip tối
const MuiTen: React.FC<P> = ({d}) => {
  const {u, s, doc} = useK(); const h = d.huong || 'xuong'; const rot = {xuong: 90, len: -90, phai: 0, trai: 180}[h as 'xuong'] ?? 90;
  const A = (doc ? 260 : 230) * u; const bob = Math.sin(s * 6) * 16 * u * ease(s, .6, .3); const fz = fit(d.chu, (doc ? 860 : 760) * u, 80 * u, .47);
  const dir = {xuong: [0, 1], len: [0, -1], phai: [1, 0], trai: [-1, 0]}[h as 'xuong'] ?? [0, 1];
  const arrow = <In3 at={.2} k="pop"><div style={{transform: `translate(${dir[0] * bob}px,${dir[1] * bob}px)`}}><svg viewBox="0 0 100 60" width={A} height={A * .6} style={{transform: `rotate(${rot}deg)`, overflow: 'visible', filter: `drop-shadow(0 10px 14px ${T.shadow})`}}>
    <path d="M4 18 H58 V4 L96 30 L58 56 V42 H4 Z" fill={T.orange} stroke={T.yellow} strokeWidth="4" strokeLinejoin="round"/></svg></div></In3>;
  const lab = <In3 at={.02} k="slam"><div style={{background: T.shade, border: `${2 * u}px solid ${T.white}`, borderRadius: 30 * u, padding: `${16 * u}px ${36 * u}px`, ...it900(fz, T.yellow)}}>{d.chu}</div></In3>;
  const vert = h === 'xuong' || h === 'len';
  return <Center><div style={{display: 'flex', flexDirection: vert ? 'column' : 'row', alignItems: 'center', gap: (vert ? 50 : 20) * u}}>{h === 'len' || h === 'trai' ? <>{arrow}{lab}</> : <>{lab}{arrow}</>}</div></Center>;
};
// canh-bao: hộp trạng thái đỏ (viền đỏ, nền đỏ nhạt), vòng tròn cảnh báo, vạch quét
const CanhBao: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .88 : W * .56; const fz = fit(d.chu, mw - 230 * u, (doc ? 84 : 78) * u, .47, 2);
  const sh = s > .25 && s < .6 ? Math.sin(s * 80) * 7 * u * (1 - (s - .25) / .35) : 0;
  return <Center><In3 at={.03} k="slam"><div style={{...card(u, T.dark), border: `${4 * u}px solid ${T.red}`, overflow: 'hidden', transform: `translateX(${sh}px)`, maxWidth: mw}}>
    <div style={{position: 'absolute', inset: 0, background: T.red + '1E'}}/>
    <div style={{position: 'absolute', left: 0, right: 0, height: 6 * u, background: T.red, opacity: .7, top: `${((s * .8) % 1) * 100}%`, boxShadow: `0 0 ${20 * u}px ${T.red}`}}/>
    <div style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 30 * u, padding: `${30 * u}px ${44 * u}px`}}>
      <div style={{width: 130 * u, height: 130 * u, borderRadius: '50%', border: `${5 * u}px solid ${T.red}`, display: 'grid', placeItems: 'center', flexShrink: 0, transform: `scale(${1 + Math.sin(s * 7) * .05})`}}><Ic n="canh-bao" size={84 * u} color={T.red} sw={5}/></div>
      <div><div style={{...bd(26 * u, T.red), letterSpacing: 3}}>CẢNH BÁO</div><div style={it900(fz, T.white)}>{d.chu}</div></div>
    </div>
  </div></In3></Center>;
};
// bong-thoai: bong bóng navy đuôi nhọn, chữ vàng, dấu ??? bật quanh
const BongThoai: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .8 : W * .48; const fz = fit(d.chu, mw - 100 * u, (doc ? 80 : 74) * u, .47, 2); const phai = d.duoi !== 'trai';
  return <Center><div style={{position: 'relative'}}>
    {[0, 1, 2].map((i) => <In3 key={i} at={.35 + i * .1} k="pop" style={{position: 'absolute', top: -70 * u - (i % 2) * 30 * u, [phai ? 'left' : 'right']: (i * 70 + 10) * u, ...it900((70 + i * 18) * u, COL[(i + 5) % 6]), transform: `rotate(${(i - 1) * 14}deg) translateY(${Math.sin(s * 3 + i) * 6 * u}px)`} as any}>?</In3>)}
    <In3 at={.03} k="coin"><div style={{...card(u, T.dark), border: `${3 * u}px solid ${T.yellow}`, padding: `${30 * u}px ${48 * u}px`, maxWidth: mw}}>
      <div style={{...it900(fz, T.yellow), textAlign: 'center'}}>{d.chu}</div>
      <svg width={60 * u} height={56 * u} viewBox="0 0 60 56" style={{position: 'absolute', bottom: -50 * u, [phai ? 'right' : 'left']: 60 * u, transform: phai ? undefined : 'scaleX(-1)'} as any}><path d="M2 0 L44 0 L58 54 Z" fill={T.dark} stroke={T.yellow} strokeWidth="3"/><path d="M0 -2 H46" stroke={T.dark} strokeWidth="6"/></svg>
    </div></In3>
  </div></Center>;
};
// thong-bao: thẻ trắng có dải màu trái, trượt vào từ phải có quán tính, chấm xanh "mới"
const ThongBao: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .88 : W * .5; const f1 = fit(d.tieu_de, mw - 230 * u, 50 * u, .58), f2 = fit(d.noi_dung, mw - 100 * u, 40 * u, .55, 2);
  return <Center><In3 at={.03} k="slide"><div style={{...card(u, T.white), borderRadius: 32 * u, width: mw, overflow: 'hidden', display: 'flex'}}>
    <div style={{width: 18 * u, background: `linear-gradient(${T.orange},${T.coral})`}}/>
    <div style={{flex: 1, padding: `${26 * u}px ${34 * u}px`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18 * u}}>
        <div style={{width: 70 * u, height: 70 * u, borderRadius: 20 * u, background: T.blue, display: 'grid', placeItems: 'center'}}><Ic n={d.icon || 'chat'} size={46 * u} color={T.white} sw={4.5}/></div>
        <div style={{...bd(32 * u, T.ink)}}>{d.ung_dung || 'Tin nhắn'}</div>
        <div style={{marginLeft: 'auto', width: 22 * u, height: 22 * u, borderRadius: '50%', background: T.green, boxShadow: `0 0 ${14 * u}px ${T.green}`, opacity: .5 + .5 * Math.abs(Math.sin(s * 4))}}/>
      </div>
      {d.tieu_de && <div style={{...bd(f1, T.ink), marginTop: 16 * u}}>{d.tieu_de}</div>}
      <div style={{...bd(f2, '#4A5468'), fontWeight: 400, marginTop: 8 * u}}>{d.noi_dung}</div>
    </div>
  </div></In3></Center>;
};
// go-chu: thẻ yêu cầu trắng: chữ gõ dần, con trỏ bay tới bấm "Thực hiện →" thành "Đã nhận"
const GoChu: React.FC<P> = ({d}) => {
  const {u, W, doc, s, dur} = useK(); const mw = doc ? W * .88 : W * .56; const t = String(d.chu || ''); const fz = fit(t, mw - 90 * u, (doc ? 60 : 56) * u, .55, 3);
  const end = Math.max(.9, dur * .58); const n = Math.round(t.length * interpolate(s, [.3, end], [0, 1], cl)); const cur = ease(s, end, .45); const click = s > end + .45;
  return <Center><In3 at={.03} k="tilt"><div style={{...card(u, T.white), width: mw, padding: `${32 * u}px ${42 * u}px`}}>
    <div style={{...bd(28 * u, T.muted), letterSpacing: 2}}>YÊU CẦU CỦA BẠN</div>
    <div style={{...bd(fz, T.ink), marginTop: 18 * u, minHeight: fz * 1.3}}>{t.slice(0, n)}<span style={{color: T.orange, opacity: Math.sin(s * 9) > 0 ? 1 : 0}}>▍</span></div>
    <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: 24 * u, position: 'relative'}}>
      <div style={{padding: `${16 * u}px ${34 * u}px`, borderRadius: 18 * u, background: click ? T.green : T.coral, ...bd(32 * u, T.ink), transform: `scale(${s > end + .4 && s < end + .55 ? .93 : 1})`}}>{click ? 'Đã nhận ✓' : 'Thực hiện →'}</div>
      <svg viewBox="0 0 74 90" width={56 * u} height={68 * u} style={{position: 'absolute', right: 40 * u - (1 - cur) * 140 * u, top: 30 * u + (1 - cur) * 80 * u, opacity: cur}}><path d="M8 4v66l18-18 13 30 14-6-13-29h27z" fill={T.white} stroke={T.ink} strokeWidth="5"/></svg>
    </div>
  </div></In3></Center>;
};
// emoji-noi: ô gradient cam–vàng lật đồng xu, emoji nảy, chấm màu bung ra
const EmojiNoi: React.FC<P> = ({d}) => {
  const {u, s} = useK(); const D = Math.min(380, Math.max(220, (d.co || 260) * 1.15)) * u;
  return <Center><div style={{position: 'relative', width: D * 1.7, height: D * 1.7, display: 'grid', placeItems: 'center'}}>
    {Array.from({length: 10}, (_, i) => { const a = i / 10 * Math.PI * 2; const p = ease(s, .3, .8); const r = D * (.55 + .3 * p);
      return <div key={i} style={{position: 'absolute', left: D * .85 + Math.cos(a) * r - 10 * u, top: D * .85 + Math.sin(a) * r - 10 * u, width: 20 * u, height: 20 * u, borderRadius: i % 2 ? '50%' : 5 * u, background: COL[i % 6], opacity: p * (1 - ease(s, 1.4, .6) * .6)}}/>; })}
    <In3 at={.03} k="coin"><div style={{width: D, height: D, borderRadius: 60 * u, background: `linear-gradient(150deg,${T.yellow},${T.orange})`, display: 'grid', placeItems: 'center', boxShadow: `0 ${20 * u}px ${40 * u}px ${T.shadow}`, transform: `translateY(${Math.sin(s * 2.6) * 12 * u}px) rotate(${Math.sin(s * 1.8) * 4}deg)`}}>
      {d.img ? <Img src={d.img} style={{width: D * .74, height: D * .74, objectFit: 'contain'}}/> : <Ic n={d.icon} size={D * .6} color={T.dark} sw={4}/>}</div></In3>
  </div></Center>;
};
// nut-cta: nút vàng bo 26 có khung nhấn coral nhịp, con trỏ bấm → nút chuyển xanh ✓
const NutCta: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .84 : W * .5; const fz = fit(d.chu, mw - 140 * u, (doc ? 84 : 76) * u, .47); const cur = ease(s, .7, .5); const ok = s > 1.3;
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 * u}}>
    <In3 at={.03} k="slam"><div style={{position: 'relative'}}>
      <div style={{...it900(fz, T.dark), background: ok ? T.green : T.yellow, padding: `${26 * u}px ${56 * u}px`, borderRadius: 26 * u, boxShadow: `0 ${10 * u}px 0 ${ok ? '#4FA82E' : T.orange}, 0 ${26 * u}px ${40 * u}px ${T.shadow}`, transform: `scale(${s > 1.15 && s < 1.32 ? .94 : 1})`, maxWidth: mw, textAlign: 'center'}}>{ok ? '✓ ' : ''}{d.chu}</div>
      <div style={{position: 'absolute', inset: -18 * u, border: `${5 * u}px solid ${T.coral}`, borderRadius: 38 * u, opacity: .5 + .5 * Math.sin(s * 5), transform: `scale(${1 + Math.sin(s * 5) * .02})`}}/>
      <svg viewBox="0 0 74 90" width={64 * u} height={78 * u} style={{position: 'absolute', right: 30 * u - (1 - cur) * 150 * u, bottom: -50 * u - (1 - cur) * 90 * u, opacity: cur}}><path d="M8 4v66l18-18 13 30 14-6-13-29h27z" fill={T.white} stroke={T.ink} strokeWidth="5"/></svg>
    </div></In3>
    {d.phu && <In3 at={.35} k="pop"><div style={{...bd(38 * u, T.white), textShadow: `0 4px 8px ${T.shade}`, textAlign: 'center'}}>{d.phu}</div></In3>}
  </div></Center>;
};
// the-anh: thẻ navy chứa ảnh, khung nhấn vàng chụp vào giữa ảnh, chú thích dưới
const TheAnh: React.FC<P> = ({d}) => {
  const {u, W, H, doc, s} = useK(); const wI = doc ? W * .84 : W * .46; const hI = Math.min(wI * .62, H * (doc ? .38 : .56));
  return <Center><In3 at={.03} k="deal"><div style={{...card(u), padding: 18 * u, width: wI + 36 * u}}>
    <div style={{position: 'relative', width: wI, height: hI, borderRadius: 28 * u, overflow: 'hidden', background: `linear-gradient(150deg,${T.ink},${T.purple}55)`, display: 'grid', placeItems: 'center'}}>
      {d.img ? <Img src={d.img} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + s * .012})`}}/> : <Ic n="anh" size={hI * .4} color={T.muted}/>}
      <div style={{position: 'absolute', left: '22%', top: '22%', width: '56%', height: '56%'}}><Khung at={.6} color={T.yellow} r={20}/></div>
    </div>
    {d.chu && <div style={{...bd(fit(d.chu, wI, 42 * u, .56), T.white), padding: `${18 * u}px ${10 * u}px ${6 * u}px`}}>{d.chu}</div>}
  </div></In3></Center>;
};
// chu-sau-nguoi: chữ khổng lồ gradient vàng→cam (dòng 1) + trắng (dòng 2), chỉ chữ
const ChuSau: React.FC<P> = ({d}) => {
  const {u, W, H, doc, f, fps} = useK(); const l = [d.l1, d.l2].filter(Boolean);
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>{l.map((x, i) => {
    const sz = Math.min(fit(x, W * .94, (doc ? 340 : 400) * u, .48), H * (l.length > 1 ? .4 : .62)) * (i ? .8 : 1); const p = spr(f, fps, .05 + i * .18, {damping: 15, stiffness: 150, mass: 1});
    return <div key={i} style={{...it900(sz, i ? T.white : T.yellow), lineHeight: .92, whiteSpace: 'nowrap', opacity: Math.min(1, p * 1.7), transform: `scale(${1.35 - .35 * p})`, filter: `blur(${(1 - Math.min(1, p)) * 12}px)`,
      ...(i ? {} : {backgroundImage: `linear-gradient(180deg,${T.yellow},${T.orange})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'})}}>{x}</div>;
  })}</div></Center>;
};
// chu-khoa-2-tang: chip đen chấm xanh (dòng nhỏ) + chữ neon xanh phát sáng (dòng lớn)
const ChuKhoa: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .88 : W * .6; const f2 = fit(d.lon, mw, (doc ? 140 : 128) * u, .47); const fl = s > .45 && s < .6 ? .5 : 1;
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 * u}}>
    {d.nho && <In3 at={.03} k="pop"><div style={{background: T.shade, border: `${2 * u}px solid ${T.white}`, borderRadius: 35 * u, padding: `${14 * u}px ${32 * u}px`, display: 'flex', alignItems: 'center', gap: 18 * u}}>
      <div style={{width: 40 * u, height: 40 * u, borderRadius: '50%', background: T.green, display: 'grid', placeItems: 'center'}}><Ic n="ok" size={26 * u} color={T.ink} sw={6}/></div><div style={bd(fit(d.nho, mw * .8, 44 * u, .58))}>{d.nho}</div></div></In3>}
    <In3 at={.25} k="slam"><div style={{...it900(f2, T.white), textAlign: 'center', opacity: fl, textShadow: `0 0 ${14 * u}px ${T.green},0 0 ${50 * u}px ${T.green},0 0 ${90 * u}px ${T.green}88`}}>{d.lon}</div></In3>
  </div></Center>;
};

// ================= DẠNG BẢNG =================
const Head: React.FC<{t?: string; b: B; size: number; color?: string}> = ({t, b, size, color = T.white}) => t ?
  <In3 at={.02} k="slam" style={{position: 'absolute', left: b.x, top: b.y, width: b.w}}><div style={{...it900(fit(t, b.w, size, .46), color), textShadow: `0 6px 8px ${T.shade}`}}>{t}</div></In3> : null;
const hH = (t: any, b: B, u: number, base = 84) => (t ? Math.min(base * u, b.h * .15) * 1.4 : 0);

// the-viec: lưới ô navy, icon màu, khung coral chụp cả lưới; gạch đỏ nếu có
const TheViec: React.FC<P> = ({d, b}) => {
  const {u, doc, s} = useK(); const it: any[] = d.items || []; const n = it.length; const th = hH(d.title, b, u);
  const cols = d.cot ? Math.min(d.cot, n) : doc ? (n <= 5 ? 1 : 2) : n <= 4 ? n : 3; const rows = Math.ceil(n / cols); const g = 24 * u; const pad = 30 * u;
  const cw = (b.w - 2 * pad - g * (cols - 1)) / cols; const ch = Math.min((b.h - th - 2 * pad - g * (rows - 1)) / rows, doc ? 230 * u : 330 * u); const gh = rows * ch + (rows - 1) * g + 2 * pad;
  const top = b.y + th + (b.h - th - gh) / 2; const horiz = doc || ch < cw * .45;
  return <><Head t={d.title} b={b} size={84 * u}/>
    <div style={{position: 'absolute', left: b.x, top, width: b.w, height: gh}}>
      {it.map((m, i) => { const c = i % cols, r = Math.floor(i / cols); const isz = Math.min(ch * (horiz ? .5 : .34), 110 * u); const gp = typeof m.gach === 'number' ? ease(s, m.gach, .35) : 0;
        return <In3 key={i} at={tAt(m.at, i, .25, .15)} k="deal" style={{position: 'absolute', left: pad + c * (cw + g), top: pad + r * (ch + g), width: cw, height: ch}}>
          <div style={{width: '100%', height: '100%', background: T.white + '0D', border: `${2 * u}px solid ${COL[i % 6]}66`, borderRadius: 26 * u, display: 'flex', flexDirection: horiz ? 'row' : 'column', alignItems: 'center', justifyContent: horiz ? 'flex-start' : 'center', gap: 20 * u, padding: `0 ${26 * u}px`, position: 'relative'}}>
            {m.icon ? <Ic n={m.icon} size={isz} color={COL[i % 6]}/> : <div style={{...it900(isz, COL[i % 6]), whiteSpace: 'nowrap', flexShrink: 0}}>{String(i + 1).padStart(2, '0')}</div>}
            <div style={{...bd(fit(m.t, cw - (horiz ? isz + 70 * u : 50 * u), Math.min(ch * .26, 60 * u), .56, 2), gp > .5 ? T.muted : T.white), textAlign: horiz ? 'left' : 'center'}}>{m.t}</div>
            {gp > 0 && <div style={{position: 'absolute', left: 20 * u, right: 20 * u, top: '50%', height: 6 * u, background: T.red, transform: `scaleX(${gp})`, transformOrigin: 'left'}}/>}
          </div></In3>; })}
      <Khung at={Math.max(...it.map((m, i) => tAt(m.at, i, .25, .15))) + .45} r={34}/>
    </div></>;
};
// checklist: terminal navy, dòng "✓" gõ ra theo lời, con trỏ xanh nhấp nháy
const Checklist: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const hd = Math.min(100 * u, b.h * .16);
  const rh = Math.min((b.h - hd - 110 * u) / n, 150 * u); const ph = hd + rh * n + 110 * u; const top = b.y + (b.h - ph) / 2;
  const tt = d.title2 && typeof d.doi_at === 'number' && s >= d.doi_at ? d.title2 : d.title; const fz = (t: string) => fit('✓ ' + t, b.w - 120 * u, Math.min(rh * .42, 60 * u), .6, 2);
  return <In3 at={.02} k="tilt" style={{position: 'absolute', left: b.x, top, width: b.w, height: ph}}><div style={{...card(u), width: '100%', height: '100%', overflow: 'hidden'}}>
    <div style={{height: hd, display: 'flex', alignItems: 'center', gap: 14 * u, padding: `0 ${36 * u}px`, borderBottom: `${2 * u}px solid ${T.white}12`}}>
      {[T.coral, T.yellow, T.green].map((c) => <div key={c} style={{width: 18 * u, height: 18 * u, borderRadius: '50%', background: c}}/>)}
      <div style={{marginLeft: 'auto', ...it900(fit(tt, b.w * .7, hd * .55, .46), T.white)}}>{tt || 'KIỂM TRA'}</div></div>
    <div style={{padding: `${30 * u}px ${40 * u}px`}}>{it.map((m, i) => { const a = tAt(m.at, i, .45); const k = Math.round(m.t.length * ease(s, a, .45));
      return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', opacity: s >= a ? 1 : 0, fontFamily: MONO, fontWeight: 700, fontSize: fz(m.t), color: i % 2 ? T.green : T.white}}>
        <span style={{color: T.green, marginRight: 18 * u}}>✓</span>{m.t.slice(0, k)}</div>; })}
      <div style={{width: 22 * u, height: 34 * u, background: T.green, opacity: .5 + .5 * Math.sin(s * 6)}}/></div>
  </div></In3>;
};
// so-do-nhanh: chòm sao: ô trung tâm vàng, các chip màu quanh, đường chấm màu nối + hạt sáng chạy
const SoDo: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const cx = b.w / 2, cy = b.h / 2;
  const C = Math.min(b.w, b.h) * (doc ? .3 : .26); const rx = b.w * (doc ? .27 : .37), ry = b.h * (doc ? .38 : .36); const v0 = typeof d.ve_at === 'number' ? d.ve_at : .3;
  const cw = Math.min(b.w * (doc ? .47 : .27), 520 * u), chh = Math.min(b.h * (doc ? .14 : .18), 150 * u);
  const pos = it.map((_, i) => { const a = n === 2 ? (i ? 0 : Math.PI) : -Math.PI / 2 + (i / n) * Math.PI * 2 + (n === 4 ? Math.PI / 4 : 0); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h}}>
    <svg width={b.w} height={b.h} style={{position: 'absolute', overflow: 'visible'}}>{pos.map(([x, y], i) => { const p = ease(s, v0 + i * .1, .5); const t = (s * .6 + i * .2) % 1;
      return <g key={i}><path d={`M${cx} ${cy} L${x} ${y}`} pathLength={1} stroke={COL[i % 6]} strokeWidth={5 * u} strokeDasharray=".02 .025" strokeDashoffset={0} opacity={p} fill="none"/>
        <circle cx={cx + (x - cx) * t} cy={cy + (y - cy) * t} r={9 * u} fill={COL[i % 6]} opacity={p}/></g>; })}</svg>
    <In3 at={.02} k="coin" style={{position: 'absolute', left: cx - C / 2, top: cy - C / 2, width: C, height: C}}><div style={{width: '100%', height: '100%', borderRadius: 40 * u, background: T.yellow, display: 'grid', placeItems: 'center', boxShadow: `0 0 ${40 * u}px ${T.orange}88`, padding: 12 * u, textAlign: 'center'}}>
      {d.chu ? <div style={it900(fit(d.chu, C * .85, C * .24, .46, 2), T.dark)}>{d.chu}</div> : <Ic n={d.icon || 'nao'} size={C * .6} color={T.dark} sw={4}/>}</div></In3>
    {pos.map(([x, y], i) => <In3 key={i} at={tAt(it[i].at, i, .15, v0 + .3)} k="pop" style={{position: 'absolute', left: x - cw / 2, top: y - chh / 2, width: cw, height: chh}}>
      <div style={{width: '100%', height: '100%', borderRadius: 28 * u, background: `linear-gradient(${COL[i % 6]}30,${COL[i % 6]}30),${T.dark}`, border: `${3 * u}px solid ${COL[i % 6]}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 * u, padding: `0 ${20 * u}px`}}>
        <div style={{width: 18 * u, height: 18 * u, borderRadius: '50%', background: COL[i % 6], flexShrink: 0}}/><div style={{...bd(fit(it[i].t, cw - 90 * u, chh * .32, .56, 2)), textAlign: 'center'}}>{it[i].t}</div></div></In3>)}
  </div>;
};
// the-nhom: sơ đồ tổ chức trên thẻ trắng: thanh từ khóa xanh nhạt trên, nhánh xuống các ô, ô sáng viền cam lần lượt
const TheNhom: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const pad = 40 * u;
  const kh = Math.min(b.h * .2, 150 * u); const cols = doc ? Math.min(n, 2) : Math.min(n, 4); const rows = Math.ceil(n / cols); const g = 22 * u;
  const gy = pad + kh + 90 * u; const cw = (b.w - 2 * pad - g * (cols - 1)) / cols; const ch = Math.min((b.h - gy - pad - g * (rows - 1)) / rows, 220 * u);
  const H2 = gy + rows * ch + (rows - 1) * g + pad; const top = b.y + (b.h - H2) / 2; const p = ease(s, .3, .6);
  return <In3 at={.02} k="tilt" style={{position: 'absolute', left: b.x, top, width: b.w, height: H2}}><div style={{...card(u, T.white), width: '100%', height: '100%'}}>
    <div style={{position: 'absolute', left: b.w * .18, right: b.w * .18, top: pad, height: kh, background: T.green + '35', borderRadius: 28 * u, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
      {d.nhan && <div style={{...bd(Math.min(kh * .2, 30 * u), '#3E7D22'), letterSpacing: 4}}>{d.nhan}</div>}
      <div style={it900(fit(d.title, b.w * .58, kh * .5, .46), T.ink)}>{d.title}</div></div>
    <svg width={b.w} height={H2} style={{position: 'absolute', left: 0, top: 0}}>{Array.from({length: Math.min(cols, n)}, (_, c) => { const x = pad + c * (cw + g) + cw / 2;
      return <path key={c} d={`M${b.w / 2} ${pad + kh} V${pad + kh + 45 * u} H${x} V${gy}`} pathLength={1} stroke={T.line} strokeWidth={5 * u} fill="none" strokeDasharray="1" strokeDashoffset={1 - p}/>; })}</svg>
    {it.map((m, i) => { const c = i % cols, r = Math.floor(i / cols); const act = Math.floor(s / 1.1) % n === i;
      return <In3 key={i} at={tAt(m.at, i, .2, .45)} k="pop" style={{position: 'absolute', left: pad + c * (cw + g), top: gy + r * (ch + g), width: cw, height: ch}}>
        <div style={{width: '100%', height: '100%', border: `${4 * u}px solid ${act ? T.orange : T.line}`, borderRadius: 24 * u, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 * u, padding: `0 ${20 * u}px`, background: act ? T.orange + '10' : 'transparent'}}>
          <Ic n={m.icon || ['hex', 'code', 'bieu-do', 'thu', 'kinh-lup', 'ok'][i % 6]} size={Math.min(ch * .4, 64 * u)} color={COL[i % 6]}/><div style={bd(fit(m.t, cw - 120 * u, Math.min(ch * .3, 52 * u), .56, 2), T.ink)}>{m.t}</div></div></In3>; })}
  </div></In3>;
};
// dem-so: thẻ kem đếm số cam lớn + đường biểu đồ tăng tự vẽ
const DemSo: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const p = ease(s, .3, 1.2); const v = d.from + (d.to - d.from) * p; const txt = v.toFixed(d.dec ?? 0).replace('.', ',');
  const cw = Math.min(b.w, b.h * 1.5), chh = Math.min(b.h, cw * .72); const fz = fit(txt + (d.unit || ''), cw * .85, chh * .4, .5);
  return <In3 at={.02} k="deal" style={{position: 'absolute', left: b.x + (b.w - cw) / 2, top: b.y + (b.h - chh) / 2, width: cw, height: chh}}>
    <div style={{...card(u, T.cream), width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 30 * u}}>
      {d.label && <div style={{...bd(fit(d.label, cw * .85, chh * .085, .56, 2), T.ink), textAlign: 'center'}}>{d.label}</div>}
      <div style={{...it900(fz, T.orange), fontVariantNumeric: 'tabular-nums', letterSpacing: -2, lineHeight: 1.1}}>{txt}<span style={{fontSize: fz * .5}}>{d.unit}</span></div>
      <svg width={cw * .82} height={chh * .2} viewBox="0 0 720 110"><path d="M0 100L80 88 130 95 190 62 250 72 340 36 430 48 520 18 590 29 720 2" stroke={T.orange} strokeWidth="8" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ease(s, .5, .9)} strokeLinecap="round"/></svg>
    </div></In3>;
};
// so-sanh: hai hộp trạng thái: TRƯỚC viền đỏ ✗, SAU viền xanh ✓ chia bài vào ở hien_tu, thẻ trước mờ đi
const SoSanh: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const ha = typeof d.hien_at === 'number' ? d.hien_at : 1; const th = hH(d.title, b, u, 76); const g = (doc ? 40 : 60) * u;
  const cw = doc ? b.w : (b.w - g) / 2; const chh = doc ? (b.h - th - g) / 2 : b.h - th; const dim = ease(s, ha, .5);
  const box = (side: any, good: boolean) => { const ds: string[] = side.muc || []; const nr = Math.max(1, ds.length); const c = good ? T.green : T.red;
    const tf = fit(side.tieu_de, cw - 190 * u, Math.min(chh * .17, 92 * u), .46); const rh = Math.min((chh - tf * 1.6 - 80 * u) / nr, 160 * u);
    const fz = fit(ds.reduce((a, x) => (x.length > a.length ? x : a), ''), cw - 150 * u, Math.min(rh * .4, 64 * u), .56, 2);
    return <div style={{...card(u), width: '100%', height: '100%', border: `${4 * u}px solid ${c}`, padding: `${32 * u}px ${38 * u}px`, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: c + '12'}}/>
      <div style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 22 * u}}><div style={{width: tf * 1.2, height: tf * 1.2, borderRadius: '50%', background: c, display: 'grid', placeItems: 'center', flexShrink: 0}}><Ic n={good ? 'ok' : 'x'} size={tf * .8} color={T.dark} sw={7}/></div><div style={it900(tf, T.white)}>{side.tieu_de}</div></div>
      <div style={{position: 'relative', marginTop: 24 * u}}>{ds.map((x, j) => <In3 key={j} at={(good ? ha + .25 : .25) + j * .15} k="pop" style={{height: rh, display: 'flex', alignItems: 'center', gap: 18 * u}}>
        <div style={{width: 14 * u, height: 14 * u, borderRadius: 4 * u, background: c, flexShrink: 0}}/><div style={bd(fz, good ? T.white : T.muted)}>{x}</div></In3>)}</div>
    </div>; };
  const y0 = b.y + th;
  return <><Head t={d.title} b={b} size={76 * u}/>
    <In3 at={.04} k="deal" style={{position: 'absolute', left: b.x, top: y0, width: cw, height: chh, opacity: 1 - dim * .35}}>{box(d.trai || {}, false)}</In3>
    <In3 at={ha} k="slide" style={{position: 'absolute', left: doc ? b.x : b.x + cw + g, top: doc ? y0 + chh + g : y0, width: cw, height: chh}}>{box(d.phai || {}, true)}</In3>
    <In3 at={ha - .1} k="coin" style={{position: 'absolute', left: doc ? b.x + b.w / 2 - 50 * u : b.x + cw + g / 2 - 50 * u, top: doc ? y0 + chh + g / 2 - 50 * u : y0 + chh / 2 - 50 * u, width: 100 * u, height: 100 * u}}>
      <div style={{width: '100%', height: '100%', borderRadius: '50%', background: T.yellow, display: 'grid', placeItems: 'center', ...it900(60 * u, T.dark), transform: doc ? 'rotate(90deg)' : undefined, boxShadow: `0 0 ${30 * u}px ${T.orange}`}}>→</div></In3>
  </>;
};
// bieu-do-cot: thẻ trắng, cột nhiều màu theo thang giá trị lớn nhất, số đếm lên, khung coral bao cột cao nhất
const BieuDo: React.FC<P> = ({d, b}) => {
  const {u, s, f, fps} = useK(); const bars: any[] = d.bars || []; const n = Math.max(1, bars.length); const mx = Math.max(1e-6, ...bars.map((x) => x.v)); const pad = 44 * u;
  const tf = d.title ? Math.min(66 * u, b.h * .1) : 0; const top = pad + (tf ? tf * 1.5 : 0); const lab = 70 * u; const val = 70 * u; const ch = b.h - top - pad - lab - val;
  const g = Math.min(40 * u, b.w * .03); const bw = Math.min((b.w - 2 * pad - g * (n - 1)) / n, 240 * u); const x0 = (b.w - n * bw - (n - 1) * g) / 2; const a0 = typeof d.chay_at === 'number' ? d.chay_at : .25;
  const im = bars.findIndex((x) => x.v === mx);
  return <In3 at={.02} k="tilt" style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h}}><div style={{...card(u, T.white), width: '100%', height: '100%'}}>
    {d.title && <div style={{position: 'absolute', left: pad, right: pad, top: pad, ...it900(fit(d.title, b.w - 2 * pad, tf, .46), T.ink)}}>{d.title}</div>}
    <div style={{position: 'absolute', left: pad, right: pad, top: top + val + ch, height: 3 * u, background: T.line}}/>
    {bars.map((x, i) => { const q = Math.min(1, spr(f, fps, a0 + i * .12, {damping: 18, stiffness: 110, mass: 1})); const hh = Math.max(6 * u, ch * (x.v / mx) * q); const vv = x.v * q;
      const vt = (Number.isInteger(x.v) ? Math.round(vv).toString() : vv.toFixed(1).replace('.', ',')) + (d.unit || '');
      return <div key={i} style={{position: 'absolute', left: x0 + i * (bw + g), top: top + val + ch - hh, width: bw, height: hh}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: `${16 * u}px ${16 * u}px 0 0`, background: `linear-gradient(${COL[i % 6]},${COL[i % 6]}99)`}}/>
        <div style={{position: 'absolute', bottom: hh + 8 * u, left: -20 * u, right: -20 * u, textAlign: 'center', ...it900(fit(vt, bw + 30 * u, 60 * u, .5), COL[i % 6] === T.yellow ? T.orange : COL[i % 6])}}>{vt}</div>
        <div style={{position: 'absolute', top: hh + 14 * u, left: -g / 2, right: -g / 2, textAlign: 'center', ...bd(fit(x.label, bw + g, 36 * u, .56, 2), T.ink)}}>{x.label}</div>
        {i === im && n > 1 && <div style={{position: 'absolute', left: -12 * u, right: -12 * u, top: -val - 6 * u, bottom: -6 * u}}><Khung at={a0 + n * .12 + .5} r={20} w={5}/></div>}
      </div>; })}
  </div></In3>;
};
// dong-thoi-gian: băng chuyền thẻ trượt ngang, thẻ đang nói phóng to viền cam, thẻ khác nhỏ lại
const DongTG: React.FC<P> = ({d, b}) => {
  const {u, s, doc, f, fps} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const ats = it.map((m, i) => tAt(m.at, i, .55, .3));
  let idx = 0; for (let i = 0; i < n; i++) { if (s >= ats[i]) { const p = spr(f, fps, ats[i], {damping: 20, stiffness: 120, mass: 1}); idx = i - 1 + Math.min(1, p); } } idx = Math.max(0, idx);
  const cw = Math.min(doc ? b.w * .66 : b.w * .34, 620 * u), chh = Math.min(b.h * (doc ? .52 : .7), cw * 1.1); const gap = cw * .14; const cy = b.y + b.h * .48;
  return <><div style={{position: 'absolute', left: b.x, top: cy + chh / 2 + 40 * u, width: b.w, display: 'flex', justifyContent: 'center', gap: 14 * u}}>
    {it.map((_, i) => <div key={i} style={{width: Math.abs(i - idx) < .5 ? 60 * u : 22 * u, height: 14 * u, borderRadius: 8 * u, background: Math.abs(i - idx) < .5 ? T.orange : T.white + '40'}}/>)}</div>
    {/* băng chuyền: cắt gọn trong khung, thẻ xa quá 1 bậc mờ dần */}<div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, overflow: 'hidden'}}>{it.map((m, i) => { const dx = (i - idx) * (cw + gap); const dd = Math.min(1, Math.abs(i - idx)); const act = dd < .5; const xa = Math.max(0, Math.min(1, 1.8 - Math.abs(i - idx)));
      return <In3 key={i} at={.04 + i * .06} k="pop" style={{position: 'absolute', left: b.w / 2 - cw / 2 + dx, top: cy - b.y - chh / 2, width: cw, height: chh, zIndex: 10 - Math.round(dd * 5)}}>
        <div style={{width: '100%', height: '100%', transform: `perspective(1400px) rotateY(${Math.max(-1, Math.min(1, i - idx)) * -28}deg) scale(${1 - .16 * dd})`, borderRadius: 34 * u, background: T.cream, border: `${4 * u}px solid ${act ? T.orange : T.line}`, boxShadow: act ? `0 ${16 * u}px ${36 * u}px ${T.orange}40` : 'none', opacity: (1 - .35 * dd) * xa,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 * u, padding: 26 * u, textAlign: 'center'}}>
          <div style={{width: chh * .3, height: chh * .3, borderRadius: '50%', background: COL[i % 6], display: 'grid', placeItems: 'center', ...it900(fit(m.nhan || String(i + 1), chh * .25, chh * .17, .5), T.dark)}}>{m.nhan || i + 1}</div>
          <div style={bd(fit(m.t, cw - 60 * u, Math.min(chh * .12, 62 * u), .56, 2), T.ink)}>{m.t}</div></div></In3>; })}</div></>;
};
// buoc: thẻ trắng lớn (nền cam–vàng): số bước viền rỗng khổng lồ, tiêu đề, chip màu, thanh đoạn màu
const Buoc: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const tot = Math.max(Number(d.tong) || 0, Number(d.so) || 1, 3); const cur = Number(d.so) || 1;
  const cw = Math.min(b.w, doc ? b.w : b.h * 1.75), chh = Math.min(b.h, doc ? b.h * .8 : b.h); const num = String(d.so).padStart(2, '0');
  return <In3 at={.02} k="deal" style={{position: 'absolute', left: b.x + (b.w - cw) / 2, top: b.y + (b.h - chh) / 2, width: cw, height: chh}}>
    <div style={{...card(u, T.white), width: '100%', height: '100%', overflow: 'hidden', display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: 40 * u, padding: 50 * u}}>
      <div style={{...it900(Math.min(chh * (doc ? .34 : .6), 420 * u), 'transparent'), WebkitTextStroke: `${6 * u}px ${T.orange}`, lineHeight: .9, flexShrink: 0}}>{num}</div>
      <div style={{flex: 1, minWidth: 0, textAlign: doc ? 'center' : 'left'}}>
        <div style={{...bd(30 * u, T.orange), letterSpacing: 5}}>BƯỚC {cur}</div>
        <In3 at={.25} k="slam"><div style={{...it900(fit(d.title, doc ? cw - 100 * u : cw * .5, Math.min(120 * u, chh * .2), .46, 2), T.ink), marginTop: 8 * u}}>{d.title}</div></In3>
        {d.phu && <In3 at={.45} k="pop"><div style={{display: 'inline-block', marginTop: 20 * u, background: T.purple, ...bd(fit(d.phu, cw * .45, 34 * u, .58), T.ink), padding: `${10 * u}px ${20 * u}px`, borderRadius: 20 * u}}>{d.phu}</div></In3>}
        <div style={{display: 'flex', gap: 10 * u, marginTop: 30 * u}}>{Array.from({length: tot}, (_, i) => <div key={i} style={{flex: 1, height: 16 * u, borderRadius: 8 * u, background: i < cur ? COL[i % 6] : T.line, transform: `scaleX(${i < cur ? ease(s, .5 + i * .1, .4) : 1})`, transformOrigin: 'left'}}/>)}</div>
      </div>
    </div></In3>;
};
// so-lon-nhan: số khổng lồ vàng + dàn cột màu mọc phía dưới (kiểu bảng chỉ số), nhãn chip
const SoLon: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const so = String(d.so || ''); const fz = Math.min(fit(so, b.w * .9, b.h * .5, .5), b.h * .5);
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h}}>
    <div style={{position: 'absolute', left: b.w * .1, right: b.w * .1, bottom: 0, height: b.h * .42, display: 'flex', alignItems: 'flex-end', gap: 14 * u, opacity: .45}}>
      {Array.from({length: 15}, (_, i) => <div key={i} style={{flex: 1, height: `${(30 + ((i * 37) % 60) + i * 2) * ease(s, .1 + i * .04, .6)}%`, background: COL[i % 6], borderRadius: `${6 * u}px ${6 * u}px 0 0`}}/>)}</div>
    <In3 at={.05} k="slam" style={{position: 'absolute', left: 0, right: 0, top: b.h * .06, textAlign: 'center'}}><div style={{...it900(fz, T.yellow), lineHeight: 1, textShadow: `0 0 ${30 * u}px ${T.orange}, 0 ${10 * u}px ${16 * u}px ${T.shade}`}}>{so}</div></In3>
    {d.dong && <In3 at={.4} k="pop" style={{position: 'absolute', left: 0, right: 0, top: b.h * .06 + fz * 1.05, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: T.white, borderRadius: 26 * u, padding: `${16 * u}px ${36 * u}px`, ...it900(fit(d.dong, b.w * .8, Math.min(80 * u, b.h * .1), .46), T.dark)}}>{d.dong}</div></In3>}
  </div>;
};

const KIND: Record<string, React.FC<P>> = {
  'tieu-de': TieuDe, 'tu-khoa': TuKhoa, 'dau-moc': DauMoc, 'the-icon': TheIcon, 'trich-dan': TrichDan, 'ten-chuc-danh': TenChucDanh, 'mui-ten': MuiTen,
  'canh-bao': CanhBao, 'bong-thoai': BongThoai, 'thong-bao': ThongBao, 'go-chu': GoChu, 'emoji-noi': EmojiNoi, 'nut-cta': NutCta, 'the-anh': TheAnh,
  'chu-sau-nguoi': ChuSau, 'chu-khoa-2-tang': ChuKhoa, 'the-viec': TheViec, checklist: Checklist, 'so-do-nhanh': SoDo, 'the-nhom': TheNhom, 'dem-so': DemSo,
  'so-sanh': SoSanh, 'bieu-do-cot': BieuDo, 'dong-thoi-gian': DongTG, buoc: Buoc, 'so-lon-nhan': SoLon,
};
const BANG = new Set(['the-viec', 'checklist', 'so-do-nhanh', 'the-nhom', 'dem-so', 'so-sanh', 'bieu-do-cot', 'dong-thoi-gian', 'buoc', 'so-lon-nhan']);
const TU_NEN = new Set(['checklist', 'the-nhom', 'dem-so', 'so-sanh', 'bieu-do-cot', 'buoc']); // đã có thẻ riêng: bản gọn không lót thêm

const Out: React.FC<{children?: React.ReactNode}> = ({children}) => {
  const {s, dur, u} = useK(); const q = interpolate(s, [dur - .2, dur], [0, 1], {...cl, easing: T.exit});
  return <AbsoluteFill style={{opacity: 1 - q, transform: `translateY(${-18 * u * q}px) scale(${1 - .02 * q})`}}>{children}</AbsoluteFill>;
};
export const TisaPM: React.FC<any> = (p) => {
  const {W, H, doc, u} = useK(); const C = KIND[p.k] ?? TieuDe; const full = !p.transparent; const bang = BANG.has(p.k);
  let b: B = {x: 0, y: 0, w: W, h: H}; let lot: B | null = null;
  if (bang) {
    if (full) b = doc ? {x: W * .07, y: H * .2, w: W * .86, h: H * .56} : {x: W * .06, y: H * .1, w: W * .88, h: H * .8};
    else {
      const cw = doc ? W * .9 : W * .6, ch = doc ? H * .32 : H * .52; const c = {x: (W - cw) / 2, y: (H - ch) / 2, w: cw, h: ch};
      if (TU_NEN.has(p.k)) b = c; else { lot = c; const pd = 30 * u; b = {x: c.x + pd, y: c.y + pd, w: cw - 2 * pd, h: ch - 2 * pd}; }
    }
  }
  return <AbsoluteFill style={{fontFamily: BODY}}>
    {full && <BG kind={p.k === 'buoc' ? 'orange' : 'dark'}/>}
    <Out>
      {lot && <In3 at={0} k="pop" style={{position: 'absolute', left: lot.x, top: lot.y, width: lot.w, height: lot.h}}><div style={{...card(u), width: '100%', height: '100%', background: T.dark + 'F2'}}/></In3>}
      <C d={p.d || {}} b={b} gon={!full}/>
    </Out>
  </AbsoluteFill>;
};
