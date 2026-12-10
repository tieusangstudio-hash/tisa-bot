// Bộ 26 kiểu graphic TISA vẽ theo ngôn ngữ Kem Cam: nền kem, thẻ trắng bo 32 bóng mềm, tiêu đề serif Lora (nghiêng cam để nhấn),
// nhãn Be Vietnam ExtraBold, đường nét đứt có chấm chạy, vòng elip sáng, thước thời gian + đầu phát. Nhịp chậm, tinh tế.
// Chuyển động: đẩy từ sâu ra, bản lề trên, mở màn (clip từ giữa), lật 3D, mờ → nét.
// props: k = tên kiểu chung, d = nội dung chuẩn hóa (khop.py), transparent = lớp phủ, gon = bản gọn khi đang chiếu cảnh quay màn hình.
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme as T} from './theme';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
type B = {x: number; y: number; w: number; h: number};
type P = {d: any; b: B; gon?: boolean};
const C5 = T.colors;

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
const tAt = (x: any, i: number, step = .35, from = .3) => (typeof x === 'number' ? x : from + i * step);

// Vào: đẩy từ sâu (depth), bản lề trên (hinge), mở màn (curtain), lật 3D (flip), mờ → nét (focus), trượt nghiêng (drift)
type K3 = 'depth' | 'hinge' | 'curtain' | 'flip' | 'focus' | 'drift';
const In3: React.FC<{at?: number; k?: K3; style?: React.CSSProperties; o?: string; children?: React.ReactNode}> = ({at = 0, k = 'depth', style, o, children}) => {
  const {f, fps, u} = useK(); const p = spr(f, fps, at); const q = 1 - p; const pc = Math.min(1, Math.max(0, p));
  let tr = '', clip: string | undefined, blur = 0;
  if (k === 'depth') tr = `perspective(1500px) translateZ(${q * -420}px) translateY(${q * 30 * u}px)`;
  else if (k === 'hinge') tr = `perspective(1500px) rotateX(${q * -75}deg)`;
  else if (k === 'curtain') { clip = `inset(0 ${(1 - pc) * 50}% 0 ${(1 - pc) * 50}% round ${32 * u}px)`; tr = `scale(${.96 + .04 * pc})`; }
  else if (k === 'flip') tr = `perspective(1500px) rotateY(${q * -70}deg)`;
  else if (k === 'focus') { tr = `scale(${1.06 - .06 * pc})`; blur = q * 12; }
  else tr = `perspective(1500px) translateX(${q * -60 * u}px) rotateY(${q * 25}deg) rotateZ(${q * -3}deg)`;
  return <div style={{...style, opacity: Math.min(1, Math.max(0, p * 1.6)), transform: tr, transformOrigin: o ?? (k === 'hinge' ? '50% 0%' : '50% 50%'), clipPath: clip, filter: blur > .3 ? `blur(${blur}px)` : undefined}}>{children}</div>;
};
const Center: React.FC<{children?: React.ReactNode}> = ({children}) =>
  <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</AbsoluteFill>;

// Icon nét dày bo tròn kiểu Kem Cam (viewBox 64, nét 4.2)
const IC: Record<string, string> = {
  robot: 'M20 24h24v22H20zM32 16v8M26 33h2M36 33h2M27 40h10', nao: 'M30 14a8 8 0 0 0-14 6 9 9 0 0 0-2 15 8 8 0 0 0 10 11 7 7 0 0 0 6 4zM34 14a8 8 0 0 1 14 6 9 9 0 0 1 2 15 8 8 0 0 1-10 11 7 7 0 0 1-6 4z',
  lua: 'M32 54c-10 0-16-7-16-15 0-9 8-13 9-23 6 4 9 9 9 14 2-2 3-5 3-8 6 5 11 11 11 17 0 9-6 15-16 15z', tim: 'M32 52S12 40 12 26a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 14-20 26-20 26z',
  sao: 'M32 8l7 17 18 2-14 12 5 18-16-10-16 10 5-18L7 27l18-2z', tien: 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M38 25c-2-3-10-3-11 1s11 5 11 10-9 5-12 1M32 18v28',
  'dong-ho': 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M32 20v12l8 6', 'dien-thoai': 'M22 10h20v44H22zM29 47h6', 'tia-set': 'M36 8L18 36h12l-4 20 20-30H34z',
  'muc-tieu': 'M32 12a20 20 0 1 0 0 40 20 20 0 1 0 0-40M32 22a10 10 0 1 0 0 20 10 10 0 1 0 0-20', 'ten-lua': 'M32 8c10 8 12 20 8 32H24c-4-12-2-24 8-32zM24 40l-8 8 8 2M40 40l8 8-8 2',
  'canh-bao': 'M32 10l24 42H8zM32 26v12M32 45v1', video: 'M10 16h44v34H10zM27 25l13 8-13 8z', viet: 'M44 12l8 8-28 28-10 2 2-10z',
  anh: 'M10 14h44v36H10zM10 42l14-14 12 12 6-6 12 12', nhom: 'M24 26a8 8 0 1 0 0-1M8 50c0-12 32-12 32 0M44 24a6 6 0 1 0 0-1M42 36c10 0 16 4 16 12', nguoi: 'M32 26a10 10 0 1 0 0-1M14 54c0-20 36-20 36 0',
  khoa: 'M18 30h28v22H18zM24 30v-8a8 8 0 0 1 16 0v8', 'bong-den': 'M32 10a14 14 0 0 0-8 26v6h16v-6a14 14 0 0 0-8-26zM26 48h12M28 54h8',
  chat: 'M10 14h44v28H28l-12 10V42h-6z', 'bieu-do': 'M14 45V31h8v14M28 45V22h8v23M42 45V12h8v33', 'kinh-lup': 'M40 40l14 14M43 28a15 15 0 1 1-30 0 15 15 0 1 1 30 0',
  ok: 'M15 32l11 11 24-26', x: 'M18 18l28 28M46 18L18 46', like: 'M22 28v24H12V28zM22 30l10-18c4 0 6 3 5 7l-2 7h13c3 0 5 3 4 6l-4 14c-1 3-3 4-6 4H22',
  loa: 'M10 26v12h10l14 12V14L20 26zM44 22q12 10 0 20', lich: 'M12 16h40v36H12zM12 26h40M22 10v10M42 10v10', qua: 'M12 26h40v10H12zM16 36h32v18H16zM32 26v28',
  'may-tinh': 'M14 14h36v28H14zM10 49h44', thu: 'M12 18h40v28H12zM12 18l20 16 20-16', cup: 'M20 12h24v12a12 12 0 0 1-24 0zM32 36v10M22 52h20', hoi: 'M24 24a8 8 0 1 1 12 7c-3 2-4 4-4 7M32 46v1',
  nha: 'M14 30l18-14 18 14v22H14zM27 52V40h10v12', hoc: 'M8 26l24-12 24 12-24 13zM16 32v14q16 12 32 0V32', sparkle: 'M32 6l6 20 20 6-20 6-6 20-6-20-20-6 20-6z',
  tay: 'M24 34V14a4 4 0 0 1 8 0v16M32 28a4 4 0 0 1 8 0v4M40 30a4 4 0 0 1 8 0v8c0 10-6 16-14 16h-4c-6 0-10-4-14-10l-4-8a4 4 0 0 1 7-4l3 5',
};
const ALIAS: Record<string, string> = {'bat-tay': 'nhom', 'tay-chi': 'tay', camera: 'video', mic: 'loa', 'so-tay': 'viet', 'kim-cuong': 'sao', 'dong-ho-cat': 'dong-ho', giam: 'bieu-do', the: 'tien', ghim: 'muc-tieu', xe: 'ten-lua', bang: 'bieu-do', 'phao-hoa': 'sparkle'};
const Ic: React.FC<{n?: string; size: number; color?: string}> = ({n, size, color = T.orange}) =>
  <svg viewBox="0 0 64 64" width={size} height={size} fill="none" stroke={color} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" style={{flexShrink: 0}}><path d={IC[n ?? ''] ?? IC[ALIAS[n ?? ''] ?? ''] ?? IC.sparkle}/></svg>;
const serif = (size: number, color: string = T.ink, it = false): React.CSSProperties => ({fontFamily: T.serif, fontWeight: 700, fontStyle: it ? 'italic' : 'normal', fontSize: size, lineHeight: 1.16, color, whiteSpace: 'pre-line', overflowWrap: 'anywhere'});
const sans = (size: number, color: string = T.ink, w = 800): React.CSSProperties => ({fontFamily: T.sans, fontWeight: w, fontSize: size, lineHeight: 1.25, color, overflowWrap: 'anywhere'});
const white = (u: number, r = 32): React.CSSProperties => ({background: T.white, borderRadius: r * u, border: `${2 * u}px solid ${T.line}`, boxShadow: T.shadow, position: 'relative'});
const Rule: React.FC<{u: number; p: number; w?: number; center?: boolean}> = ({u, p, w = 100, center}) => <div style={{width: w * u * p, height: 5 * u, background: T.orange, borderRadius: 8, margin: center ? `${16 * u}px auto 0` : `${16 * u}px 0 0`}}/>;

const BG: React.FC = () => {
  const {s, W, H} = useK();
  return <AbsoluteFill style={{background: T.cream, overflow: 'hidden'}}>
    <div style={{position: 'absolute', width: Math.max(W, H) * .9, height: Math.max(W, H) * .9, left: -W * .15 + Math.sin(s * .3) * 22, top: -H * .2, background: `radial-gradient(circle,${T.orange}30,transparent 66%)`}}/>
    <AbsoluteFill style={{background: `radial-gradient(ellipse at bottom,${T.gold}20,transparent 65%)`}}/>
  </AbsoluteFill>;
};

// ================= LỚP PHỦ =================
// tieu-de: thẻ trắng biên tập mở màn từ giữa: dòng 1 serif đậm, gạch cam, dòng 2 serif nghiêng cam
const TieuDe: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .86 : W * .56; const f1 = fit(d.l1, mw - 100 * u, (doc ? 80 : 74) * u, .5, 2), f2 = fit(d.l2, mw - 100 * u, (doc ? 92 : 86) * u, .5, 2);
  return <Center><In3 at={.03} k="curtain"><div style={{...white(u), padding: `${40 * u}px ${54 * u}px`, maxWidth: mw, textAlign: 'center'}}>
    {d.l1 && <div style={serif(f1)}>{d.l1}</div>}
    <Rule u={u} p={ease(s, .4, .6)} center/>
    {d.l2 && <In3 at={.45} k="focus"><div style={{...serif(f2, T.orange, true), marginTop: 14 * u}}>{d.l2}</div></In3>}
  </div></In3></Center>;
};
// tu-khoa: khối cam bo 22 lật trục X, chữ trắng ExtraBold, vòng tròn trắng chứa ngôi sao
const TuKhoa: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .86 : W * .55; const fz = fit(d.chu, mw - 180 * u, (doc ? 74 : 68) * u, .62, 2);
  return <Center><In3 at={.03} k="hinge"><div style={{display: 'flex', alignItems: 'center', gap: 24 * u, background: T.orange, borderRadius: 26 * u, padding: `${24 * u}px ${42 * u}px ${24 * u}px ${24 * u}px`, boxShadow: '0 18px 34px rgba(120,50,20,.3)', maxWidth: mw}}>
    <div style={{width: 96 * u, height: 96 * u, borderRadius: '50%', background: T.white, display: 'grid', placeItems: 'center', flexShrink: 0, transform: `rotate(${s * 30}deg)`}}><Ic n={d.icon || 'sparkle'} size={60 * u}/></div>
    <div style={sans(fz, T.white)}>{d.chu}</div>
  </div></In3></Center>;
};
// dau-moc: con dấu sáp cam viền lượn sóng, chữ serif nghiêng trắng, đẩy từ sâu ra rồi ấn xuống
const DauMoc: React.FC<P> = ({d}) => {
  const {u, s, doc, f, fps} = useK(); const D = (doc ? 500 : 460) * u; const t = String(d.chu || ''); const ws = t.split(' '); const h = Math.ceil(ws.length / 2);
  const lines = t.length > 9 ? [ws.slice(0, h).join(' '), ws.slice(h).join(' ')] : [t]; const fz = fit(lines.join('\n'), D * .62, D * .2, .5);
  const p = spr(f, fps, .05, {damping: 12, stiffness: 170, mass: .9}); const pts = Array.from({length: 36}, (_, i) => { const a = i / 36 * Math.PI * 2; const r = i % 2 ? .47 : .5; return `${50 + Math.cos(a) * r * 100} ${50 + Math.sin(a) * r * 100}`; }).join(' L');
  return <Center><div style={{width: D, height: D, position: 'relative', opacity: Math.min(1, p * 2), transform: `perspective(1200px) translateZ(${(1 - p) * 320}px) rotate(${(d.xoay ?? -7) + (1 - p) * 20}deg)`}}>
    <svg viewBox="0 0 100 100" width={D} height={D} style={{position: 'absolute', filter: 'drop-shadow(0 14px 18px rgba(90,40,15,.35))'}}><path d={`M${pts}Z`} fill={T.orange}/><circle cx="50" cy="50" r="39" fill="none" stroke={T.white} strokeWidth="1.2" strokeDasharray="2 2" opacity=".8"/></svg>
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', ...serif(fz, T.white, true), textAlign: 'center'}}>{lines.map((x, i) => <div key={i}>{x}</div>)}</div>
  </div></Center>;
};
// the-icon: đĩa trắng viền cam đặt trên mép thẻ trắng, chữ hai tầng giữa thẻ (bản lề trên)
const TheIcon: React.FC<P> = ({d}) => {
  const {u, W, doc} = useK(); const mw = doc ? W * .8 : W * .44; const D = 170 * u; const f1 = fit(d.l1, mw - 80 * u, 36 * u, .62, 2), f2 = fit(d.l2, mw - 80 * u, (doc ? 76 : 70) * u, .5, 2);
  return <Center><In3 at={.03} k="hinge"><div style={{position: 'relative', paddingTop: D / 2}}>
    <div style={{...white(u), padding: `${D / 2 + 26 * u}px ${44 * u}px ${36 * u}px`, width: mw, textAlign: 'center'}}>
      {d.l1 && <div style={sans(f1, T.muted, 800)}>{d.l1}</div>}<div style={{...serif(f2), marginTop: 8 * u}}>{d.l2}</div></div>
    <In3 at={.25} k="flip" style={{position: 'absolute', left: mw / 2 - D / 2, top: 0, width: D, height: D}}><div style={{width: D, height: D, borderRadius: '50%', background: T.white, border: `${6 * u}px solid ${T.orange}`, display: 'grid', placeItems: 'center', boxShadow: T.shadow}}><Ic n={d.icon} size={D * .55}/></div></In3>
  </div></In3></Center>;
};
// trich-dan: thẻ trắng mờ, vạch cam dọc trái, chữ serif nghiêng lớn hiện từ mờ → nét, ngoặc vàng
const TrichDan: React.FC<P> = ({d}) => {
  const {u, W, doc} = useK(); const mw = doc ? W * .86 : W * .56; const fz = fit([d.l1, d.l2].join('\n'), mw - 140 * u, (doc ? 70 : 64) * u, .5);
  return <Center><In3 at={.03} k="focus"><div style={{...white(u), background: '#FFFDFAEE', padding: `${40 * u}px ${50 * u}px ${40 * u}px ${56 * u}px`, borderLeft: `${12 * u}px solid ${T.orange}`, maxWidth: mw}}>
    <div style={{position: 'absolute', right: 30 * u, top: -40 * u, ...serif(180 * u, T.gold), lineHeight: 1}}>”</div>
    {d.l1 && <div style={serif(fz, T.ink, true)}>{d.l1}</div>}
    {d.l2 && <In3 at={.4} k="focus"><div style={{...serif(fz, T.orange, true), marginTop: 6 * u}}>{d.l2}</div></In3>}
    {d.tac_gia && <div style={{...sans(28 * u, T.muted), marginTop: 20 * u}}>{d.tac_gia}</div>}
  </div></In3></Center>;
};
// ten-chuc-danh: thẻ trắng mảnh mở từ trái, vạch cam dọc, tên serif, chức danh chữ thường xám, chấm cam nhịp
const TenChucDanh: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .84 : W * .48; const f1 = fit(d.ten, mw - 120 * u, 76 * u, .52), f2 = fit(d.cd, mw - 120 * u, 38 * u, .6);
  return <Center><div style={{clipPath: `inset(0 ${(1 - ease(s, .05, .7)) * 100}% 0 0)`}}><div style={{...white(u, 22), display: 'flex', gap: 28 * u, padding: `${26 * u}px ${44 * u}px ${26 * u}px ${30 * u}px`, maxWidth: mw}}>
    <div style={{width: 8 * u, borderRadius: 8, background: T.orange}}/>
    <div><div style={serif(f1)}>{d.ten}</div>{d.cd && <div style={{display: 'flex', alignItems: 'center', gap: 12 * u, marginTop: 6 * u}}><div style={{width: 14 * u, height: 14 * u, borderRadius: '50%', background: T.orange, opacity: .5 + .5 * Math.sin(s * 3)}}/><div style={sans(f2, T.muted, 400)}>{d.cd}</div></div>}</div>
  </div></div></Center>;
};
// mui-ten: đường cong nét đứt trắng có chấm cam chạy dọc tới đầu mũi tên + nhãn thẻ trắng
const MuiTen: React.FC<P> = ({d}) => {
  const {u, s, doc} = useK(); const h = d.huong || 'xuong'; const vert = h === 'xuong' || h === 'len'; const L = (doc ? 440 : 400) * u; const w = vert ? 300 * u : L, hh = vert ? L : 280 * u;
  const fz = fit(d.chu, (doc ? 840 : 760) * u, 74 * u, .62); const t = (ease(s, .3, 1.1) + Math.max(0, s - 1.4) * .5) % 1.0001; const ps = ease(s, .2, .5);
  const P0 = {xuong: [w * .3, 0], len: [w * .3, hh], phai: [0, hh * .3], trai: [w, hh * .3]}[h as 'xuong'] ?? [w * .3, 0];
  const P3 = {xuong: [w * .55, hh * .9], len: [w * .55, hh * .1], phai: [w * .9, hh * .55], trai: [w * .1, hh * .55]}[h as 'xuong'] ?? [0, 0];
  const C1 = vert ? [w * .95, (P0[1] + P3[1]) / 2] : [(P0[0] + P3[0]) / 2, hh]; const C2 = vert ? [w * .05, (P0[1] * .3 + P3[1] * .7)] : [(P0[0] * .3 + P3[0] * .7), 0];
  const bz = (k: number) => [0, 1].map((j) => (1 - k) ** 3 * P0[j] + 3 * (1 - k) ** 2 * k * C1[j] + 3 * (1 - k) * k * k * C2[j] + k ** 3 * P3[j]);
  const [dx, dy] = bz(Math.min(1, t)); const [ax, ay] = bz(.97); const ang = Math.atan2(P3[1] - ay, P3[0] - ax) * 180 / Math.PI;
  const arrow = <div style={{position: 'relative', width: w, height: hh, opacity: ps}}>
    <svg width={w} height={hh} style={{position: 'absolute', overflow: 'visible', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.45))'}}>
      <path d={`M${P0[0]} ${P0[1]} C${C1[0]} ${C1[1]} ${C2[0]} ${C2[1]} ${P3[0]} ${P3[1]}`} fill="none" stroke={T.white} strokeWidth={10 * u} strokeDasharray={`${20 * u} ${15 * u}`} strokeLinecap="round"/>
      <g transform={`translate(${P3[0]} ${P3[1]}) rotate(${ang})`}><path d={`M${-30 * u} ${-24 * u} L0 0 L${-30 * u} ${24 * u}`} fill="none" stroke={T.white} strokeWidth={8 * u} strokeLinecap="round" strokeLinejoin="round"/></g>
      <circle cx={dx} cy={dy} r={16 * u} fill={T.orange} stroke={T.white} strokeWidth={6 * u}/></svg></div>;
  const lab = <In3 at={.03} k="hinge"><div style={{...white(u, 60), padding: `${18 * u}px ${40 * u}px`, ...sans(fz, T.ink)}}>{d.chu}</div></In3>;
  return <Center><div style={{display: 'flex', flexDirection: vert ? 'column' : 'row', alignItems: 'center', gap: 6 * u}}>{h === 'len' || h === 'trai' ? <>{arrow}{lab}</> : <>{lab}{arrow}</>}</div></Center>;
};
// canh-bao: thẻ kem, dải cam dày bên trái chứa dấu "!" nhịp, chữ serif đậm, rung nhẹ
const CanhBao: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .88 : W * .56; const fz = fit(d.chu, mw - 260 * u, (doc ? 72 : 66) * u, .52, 2);
  const sh = s > .3 && s < .7 ? Math.sin(s * 60) * 5 * u * (1 - (s - .3) / .4) : 0;
  return <Center><In3 at={.03} k="depth"><div style={{...white(u), background: T.cream, display: 'flex', overflow: 'hidden', transform: `translateX(${sh}px)`, maxWidth: mw, border: `${3 * u}px solid ${T.orange}`}}>
    <div style={{width: 170 * u, background: T.orange, display: 'grid', placeItems: 'center', flexShrink: 0}}><div style={{width: 100 * u, height: 100 * u, borderRadius: '50%', border: `${6 * u}px solid ${T.white}`, display: 'grid', placeItems: 'center', ...serif(66 * u, T.white), transform: `scale(${1 + Math.sin(s * 5) * .06})`}}>!</div></div>
    <div style={{padding: `${30 * u}px ${40 * u}px`}}><div style={{...sans(26 * u, T.orange), letterSpacing: 4}}>LƯU Ý</div><div style={{...serif(fz), marginTop: 6 * u}}>{d.chu}</div></div>
  </div></In3></Center>;
};
// bong-thoai: bong bóng suy nghĩ trắng (chữ serif nghiêng) + chuỗi vòng tròn nhỏ làm đuôi
const BongThoai: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .8 : W * .46; const fz = fit(d.chu, mw - 100 * u, (doc ? 66 : 60) * u, .5, 2); const phai = d.duoi !== 'trai';
  return <Center><div style={{position: 'relative', paddingBottom: 110 * u}}>
    <In3 at={.25} k="depth"><div style={{...white(u, 70), padding: `${34 * u}px ${56 * u}px`, maxWidth: mw, textAlign: 'center'}}><div style={serif(fz, T.ink, true)}>{d.chu}</div></div></In3>
    {[0, 1, 2].map((i) => <In3 key={i} at={.03 + (2 - i) * .08} k="depth" style={{position: 'absolute', bottom: (i * 34 + 6) * u, [phai ? 'right' : 'left']: (30 + i * 28) * u} as any}>
      <div style={{width: (20 + i * 12) * u, height: (20 + i * 12) * u, borderRadius: '50%', background: T.white, border: `${2 * u}px solid ${T.line}`, boxShadow: T.shadow, transform: `translateY(${Math.sin(s * 3 + i) * 4 * u}px)`}}/></In3>)}
  </div></Center>;
};
// thong-bao: thẻ kem sáng, avatar tròn cam, bong bóng đếm "1" ở góc, đẩy từ sâu ra
const ThongBao: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .88 : W * .48; const f1 = fit(d.tieu_de, mw - 260 * u, 54 * u, .6), f2 = fit(d.noi_dung, mw - 220 * u, 44 * u, .55, 2);
  return <Center><In3 at={.03} k="depth"><div style={{...white(u), width: mw, display: 'flex', gap: 26 * u, padding: `${28 * u}px ${34 * u}px`, alignItems: 'center'}}>
    <div style={{width: 110 * u, height: 110 * u, borderRadius: '50%', background: `linear-gradient(140deg,${T.gold},${T.orange})`, display: 'grid', placeItems: 'center', flexShrink: 0}}><Ic n={d.icon || 'chat'} size={64 * u} color={T.white}/></div>
    <div style={{flex: 1, minWidth: 0}}><div style={{...sans(26 * u, T.orange), letterSpacing: 2}}>{(d.ung_dung || 'Tin nhắn').toUpperCase()} · vừa xong</div>
      {d.tieu_de && <div style={{...serif(f1), marginTop: 4 * u}}>{d.tieu_de}</div>}<div style={{...sans(f2, T.muted, 400), marginTop: 4 * u}}>{d.noi_dung}</div></div>
    <In3 at={.45} k="depth" style={{position: 'absolute', right: -18 * u, top: -18 * u}}><div style={{width: 54 * u, height: 54 * u, borderRadius: '50%', background: T.orange, ...sans(30 * u, T.white), display: 'grid', placeItems: 'center', transform: `scale(${1 + Math.sin(s * 4) * .05})`}}>1</div></In3>
  </div></In3></Center>;
};
// go-chu: ô nhập trắng, chữ gõ dần + con trỏ cam mảnh, nút tròn cam "→" bên phải sáng lên khi gõ xong
const GoChu: React.FC<P> = ({d}) => {
  const {u, W, doc, s, dur} = useK(); const mw = doc ? W * .88 : W * .56; const t = String(d.chu || ''); const fz = fit(t, mw - 200 * u, (doc ? 52 : 48) * u, .55, 3);
  const end = Math.max(.9, dur * .65); const n = Math.round(t.length * interpolate(s, [.3, end], [0, 1], cl)); const done = ease(s, end, .3);
  return <Center><In3 at={.03} k="drift"><div style={{...white(u, 36), width: mw, display: 'flex', alignItems: 'center', gap: 20 * u, padding: `${30 * u}px ${30 * u}px ${30 * u}px ${44 * u}px`}}>
    <div style={{flex: 1, ...sans(fz, T.ink, 400), minHeight: fz * 1.3}}>{t.slice(0, n)}<span style={{color: T.orange, fontWeight: 400, opacity: Math.sin(s * 8) > 0 ? 1 : 0}}>│</span></div>
    <div style={{width: 84 * u, height: 84 * u, borderRadius: '50%', background: done > .5 ? T.orange : T.line, display: 'grid', placeItems: 'center', ...sans(46 * u, T.white), transform: `scale(${1 + done * .08 * Math.sin(s * 6)})`, flexShrink: 0}}>→</div>
  </div></In3></Center>;
};
// emoji-noi: emoji trên đĩa trắng, vòng elip vàng phát sáng nét đứt quay quanh, chấm trắng chạy trên vòng
const EmojiNoi: React.FC<P> = ({d}) => {
  const {u, s} = useK(); const D = Math.min(360, Math.max(220, (d.co || 260) * 1.1)) * u; const R = D * .9;
  return <Center><div style={{position: 'relative', width: R * 2.3, height: D * 1.6, display: 'grid', placeItems: 'center'}}>
    <svg width={R * 2.3} height={D * 1.6} style={{position: 'absolute', opacity: ease(s, .3, .5)}}>
      <ellipse cx={R * 1.15} cy={D * 1.05} rx={R * 1.05} ry={D * .25} stroke={T.gold} strokeWidth={16 * u} fill="none" opacity=".45" style={{filter: `blur(${6 * u}px)`}}/>
      <ellipse cx={R * 1.15} cy={D * 1.05} rx={R * 1.05} ry={D * .25} stroke={T.white} strokeWidth={5 * u} fill="none" strokeDasharray={`${R * 1.2} ${R * 2.6}`} strokeDashoffset={-s * R * 1.4}/>
      {[0, 1, 2].map((i) => <circle key={i} cx={R * 1.15 + Math.cos(s * 1.3 + i * 2.1) * R * 1.05} cy={D * 1.05 + Math.sin(s * 1.3 + i * 2.1) * D * .25} r={7 * u} fill={T.white}/>)}
    </svg>
    <In3 at={.03} k="depth"><div style={{width: D, height: D, borderRadius: '50%', background: T.white, boxShadow: T.shadow, display: 'grid', placeItems: 'center', transform: `translateY(${Math.sin(s * 2.2) * 12 * u - D * .1}px)`}}>
      {d.img ? <Img src={d.img} style={{width: D * .68, height: D * .68, objectFit: 'contain'}}/> : <Ic n={d.icon} size={D * .55}/>}</div></In3>
  </div></Center>;
};
// nut-cta: nút cam bo tròn lớn có vòng tròn trắng "→" bên trong, quầng sáng thở, dòng phụ serif nghiêng
const NutCta: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .86 : W * .5; const fz = fit(d.chu, mw - 220 * u, (doc ? 64 : 58) * u, .62); const br = (Math.sin(s * 3) + 1) / 2;
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 * u}}>
    <In3 at={.03} k="flip"><div style={{display: 'flex', alignItems: 'center', gap: 24 * u, background: T.orange, borderRadius: 80 * u, padding: `${18 * u}px ${18 * u}px ${18 * u}px ${48 * u}px`, boxShadow: `0 0 0 ${(8 + br * 10) * u}px ${T.orange}33, 0 18px 34px rgba(120,50,20,.3)`, maxWidth: mw}}>
      <div style={sans(fz, T.white)}>{d.chu}</div>
      <div style={{width: 96 * u, height: 96 * u, borderRadius: '50%', background: T.white, display: 'grid', placeItems: 'center', ...sans(52 * u, T.orange), transform: `translateX(${Math.sin(s * 4) * 5 * u}px)`, flexShrink: 0}}>→</div></div></In3>
    {d.phu && <In3 at={.4} k="focus"><div style={{...serif(40 * u, T.white, true), textShadow: '0 3px 8px rgba(0,0,0,.5)'}}>{d.phu}</div></In3>}
  </div></Center>;
};
// the-anh: thẻ trắng viền dày như ảnh in, lật 3D vào, chú thích serif nghiêng dưới ảnh
const TheAnh: React.FC<P> = ({d}) => {
  const {u, W, H, doc, s} = useK(); const wI = doc ? W * .8 : W * .42; const hI = Math.min(wI * .7, H * (doc ? .38 : .56));
  return <Center><In3 at={.03} k="flip"><div style={{...white(u, 26), padding: `${20 * u}px ${20 * u}px ${d.chu ? 0 : 20 * u}px`, transform: 'rotate(1.5deg)'}}>
    <div style={{width: wI, height: hI, borderRadius: 16 * u, overflow: 'hidden', background: `linear-gradient(140deg,${T.cream},${T.gold}80)`, display: 'grid', placeItems: 'center'}}>
      {d.img ? <Img src={d.img} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + s * .012})`}}/> : <Ic n="anh" size={hI * .4} color={T.white}/>}</div>
    {d.chu && <div style={{...serif(fit(d.chu, wI, 42 * u, .5), T.ink, true), padding: `${18 * u}px ${6 * u}px ${20 * u}px`, textAlign: 'center'}}>{d.chu}</div>}
  </div></In3></Center>;
};
// chu-sau-nguoi: chữ serif khổng lồ (dòng 1 trắng kem, dòng 2 cam nghiêng), chỉ có chữ, hiện từ mờ
const ChuSau: React.FC<P> = ({d}) => {
  const {u, W, H, doc, f, fps} = useK(); const l = [d.l1, d.l2].filter(Boolean);
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>{l.map((x, i) => {
    const sz = Math.min(fit(x, W * .94, (doc ? 300 : 340) * u, .56), H * (l.length > 1 ? .38 : .58)) * (i ? .85 : 1); const p = Math.min(1, spr(f, fps, .05 + i * .25, {damping: 26, stiffness: 90, mass: 1}));
    return <div key={i} style={{...serif(sz, i ? T.orange : T.white, !!i), lineHeight: .98, whiteSpace: 'nowrap', opacity: p, filter: `blur(${(1 - p) * 16}px)`, transform: `translateY(${(1 - p) * 40 * u}px)`}}>{x}</div>;
  })}</div></Center>;
};
// chu-khoa-2-tang: dòng nhỏ chữ trắng + dòng lớn serif trắng trên dải cam quét ngang
const ChuKhoa: React.FC<P> = ({d}) => {
  const {u, W, doc, s} = useK(); const mw = doc ? W * .88 : W * .6; const f1 = fit(d.nho, mw, (doc ? 50 : 46) * u, .6), f2 = fit(d.lon, mw - 60 * u, (doc ? 104 : 96) * u, .52); const p = ease(s, .35, .6);
  return <Center><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}}>
    {d.nho && <In3 at={.03} k="focus"><div style={{...sans(f1, T.white), textShadow: '0 3px 8px rgba(0,0,0,.45)', marginBottom: 14 * u}}>{d.nho}</div></In3>}
    <div style={{position: 'relative', padding: `${8 * u}px ${30 * u}px ${14 * u}px`}}>
      <div style={{position: 'absolute', inset: 0, background: T.orange, transform: `scaleX(${p})`, transformOrigin: 'left', borderRadius: 6 * u}}/>
      <div style={{position: 'relative', ...serif(f2, T.white), opacity: ease(s, .5, .4)}}>{d.lon}</div></div>
  </div></Center>;
};

// ================= DẠNG BẢNG =================
const Head: React.FC<{t?: string; b: B; size: number}> = ({t, b, size}) => {
  const {u, s} = useK(); return t ? <In3 at={.02} k="focus" style={{position: 'absolute', left: b.x, top: b.y, width: b.w, textAlign: 'center'}}><div style={serif(fit(t, b.w, size, .5))}>{t}</div><Rule u={u} p={ease(s, .3, .6)} center/></In3> : null;
};
const hH = (t: any, b: B, u: number, base = 64) => (t ? Math.min(base * u, b.h * .12) * 1.25 + 40 * u : 0);

// the-viec: lưới thẻ trắng, số trong vòng màu, đẩy từ sâu lần lượt; gạch ngang mảnh khi xong
const TheViec: React.FC<P> = ({d, b}) => {
  const {u, doc, s} = useK(); const it: any[] = d.items || []; const n = it.length; const th = hH(d.title, b, u);
  const cols = doc ? (n <= 4 ? 1 : 2) : d.cot ? Math.min(d.cot, n) : n <= 3 ? n : n === 4 ? 2 : 3; const rows = Math.ceil(n / cols); const g = 28 * u;
  const cw = (b.w - g * (cols - 1)) / cols; const ch = Math.min((b.h - th - g * (rows - 1)) / rows, cols === 1 ? 230 * u : 260 * u); const gy = b.y + th + (b.h - th - rows * ch - (rows - 1) * g) / 2;
  const D = Math.min(ch * .55, 110 * u);
  return <><Head t={d.title} b={b} size={64 * u}/>{it.map((m, i) => { const c = i % cols, r = Math.floor(i / cols); const gp = typeof m.gach === 'number' ? ease(s, m.gach, .4) : 0;
    return <In3 key={i} at={tAt(m.at, i, .3, .2)} k="depth" style={{position: 'absolute', left: b.x + c * (cw + g), top: gy + r * (ch + g), width: cw, height: ch}}>
      <div style={{...white(u, 28), width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 26 * u, padding: `0 ${30 * u}px`}}>
        <div style={{width: D, height: D, borderRadius: '50%', border: `${5 * u}px solid ${C5[i % 5]}`, display: 'grid', placeItems: 'center', ...serif(D * .48, C5[i % 5]), flexShrink: 0}}>{m.icon ? <Ic n={m.icon} size={D * .55} color={C5[i % 5]}/> : i + 1}</div>
        <div style={{position: 'relative', ...sans(fit(m.t, cw - D - 90 * u, Math.min(ch * .32, 70 * u), .6, 2), gp > .5 ? T.muted : T.ink)}}>{m.t}
          {gp > 0 && <div style={{position: 'absolute', left: 0, right: 0, top: '52%', height: 4 * u, background: T.orange, transform: `scaleX(${gp})`, transformOrigin: 'left'}}/>}</div>
      </div></In3>; })}</>;
};
// checklist: tờ giấy trắng có tiêu đề serif + gạch cam, ô tròn tô cam đánh dấu theo lời, dòng kẻ mảnh
const Checklist: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const tt = d.title2 && typeof d.doi_at === 'number' && s >= d.doi_at ? d.title2 : d.title;
  const hd = tt ? Math.min(b.h * .2, 150 * u) : 30 * u; const rh = Math.min((b.h - hd - 60 * u) / n, 170 * u); const ph = hd + rh * n + 60 * u; const top = b.y + (b.h - ph) / 2;
  return <In3 at={.02} k="hinge" style={{position: 'absolute', left: b.x, top, width: b.w, height: ph}}><div style={{...white(u), width: '100%', height: '100%', padding: `${30 * u}px ${50 * u}px`}}>
    {tt && <div style={{height: hd - 30 * u}}><div style={serif(fit(tt, b.w - 120 * u, Math.min(hd * .42, 66 * u), .5))}>{tt}</div><Rule u={u} p={ease(s, .3, .6)}/></div>}
    {it.map((m, i) => { const a = tAt(m.at, i, .45); const ok = ease(s, a, .35);
      return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: 26 * u, borderTop: `${2 * u}px solid ${T.line}`, opacity: .35 + .65 * ok}}>
        <div style={{width: rh * .48, height: rh * .48, borderRadius: '50%', border: `${4 * u}px solid ${T.orange}`, background: ok > .5 ? T.orange : 'transparent', display: 'grid', placeItems: 'center', flexShrink: 0, transform: `scale(${1 + Math.sin(ok * Math.PI) * .15})`}}>
          <svg viewBox="0 0 64 64" width={rh * .32} height={rh * .32}><path d="M14 33l12 12 24-26" pathLength={1} fill="none" stroke={T.white} strokeWidth="8" strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - ok}/></svg></div>
        <div style={sans(fit(m.t, b.w - rh * .48 - 160 * u, Math.min(rh * .38, 60 * u), .6, 2))}>{m.t}</div></div>; })}
  </div></In3>;
};
// so-do-nhanh: vòng cam trung tâm, các thẻ trắng quanh, nối bằng đường cong nét đứt có chấm cam chạy
const SoDo: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const cx = b.w / 2, cy = b.h / 2; const C = Math.min(b.w, b.h) * .28;
  const rx = b.w * (doc ? .28 : .37), ry = b.h * (doc ? .4 : .37); const cw = Math.min(b.w * (doc ? .4 : .27), 520 * u), chh = Math.min(b.h * (doc ? .14 : .18), 150 * u); const v0 = typeof d.ve_at === 'number' ? d.ve_at : .35;
  const pos = it.map((_, i) => { const a = n === 2 ? (i ? 0 : Math.PI) : -Math.PI / 2 + (i / n) * Math.PI * 2 + (n === 4 ? Math.PI / 4 : 0); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h}}>
    <svg width={b.w} height={b.h} style={{position: 'absolute', overflow: 'visible'}}>{pos.map(([x, y], i) => { const mx = (cx + x) / 2 + (y - cy) * .3, my = (cy + y) / 2 - (x - cx) * .2; const p = ease(s, v0 + i * .1, .5); const t = ((s - v0) * .5 + i * .25) % 1;
      const qx = (1 - t) ** 2 * cx + 2 * (1 - t) * t * mx + t * t * x, qy = (1 - t) ** 2 * cy + 2 * (1 - t) * t * my + t * t * y;
      return <g key={i} opacity={p}><path d={`M${cx} ${cy} Q${mx} ${my} ${x} ${y}`} stroke={T.muted} strokeWidth={4 * u} strokeDasharray={`${12 * u} ${10 * u}`} fill="none"/><circle cx={qx} cy={qy} r={10 * u} fill={T.orange} stroke={T.white} strokeWidth={4 * u}/></g>; })}</svg>
    <In3 at={.02} k="depth" style={{position: 'absolute', left: cx - C / 2, top: cy - C / 2, width: C, height: C}}><div style={{width: C, height: C, borderRadius: '50%', background: T.orange, boxShadow: `0 0 0 ${14 * u}px ${T.orange}22, ${T.shadow}`, display: 'grid', placeItems: 'center', padding: 20 * u, textAlign: 'center'}}>
      {d.chu ? <div style={serif(fit(d.chu, C * .75, C * .2, .5, 2), T.white)}>{d.chu}</div> : <Ic n={d.icon || 'nao'} size={C * .5} color={T.white}/>}</div></In3>
    {pos.map(([x, y], i) => <In3 key={i} at={tAt(it[i].at, i, .15, v0 + .35)} k="depth" style={{position: 'absolute', left: x - cw / 2, top: y - chh / 2, width: cw, height: chh}}>
      <div style={{...white(u, 26), width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: `0 ${22 * u}px`, borderBottom: `${6 * u}px solid ${C5[i % 5]}`}}>
        <div style={{...sans(fit(it[i].t, cw - 60 * u, chh * .32, .6, 2)), textAlign: 'center'}}>{it[i].t}</div></div></In3>)}
  </div>;
};
// the-nhom: nhãn cam + tiêu đề serif, các thẻ xếp chồng viền màu có số 01/02 tròn bên phải (thu gọn dần như danh mục)
const TheNhom: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const hd = Math.min(b.h * .24, 190 * u);
  const rh = Math.min((b.h - hd - 20 * u * n) / n, 160 * u); const H2 = hd + n * (rh + 20 * u); const top = b.y + (b.h - H2) / 2; const cw = Math.min(b.w, 1100 * u); const x0 = b.x + (b.w - cw) / 2;
  return <div style={{position: 'absolute', left: x0, top, width: cw, height: H2}}>
    <In3 at={.02} k="focus" style={{height: hd, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
      {d.nhan && <div style={{alignSelf: 'flex-start', background: T.orange, ...sans(Math.min(hd * .16, 30 * u), T.white), letterSpacing: 3, padding: `${8 * u}px ${22 * u}px`, borderRadius: 40 * u}}>{d.nhan}</div>}
      <div style={{...serif(fit(d.title, cw, Math.min(hd * .42, 84 * u), .5), T.ink), marginTop: 10 * u}}>{d.title}</div></In3>
    {it.map((m, i) => <In3 key={i} at={tAt(m.at, i, .35, .4)} k="drift" style={{height: rh, marginBottom: 20 * u}}>
      <div style={{...white(u, 24), height: '100%', border: `${3 * u}px solid ${C5[i % 5]}`, display: 'flex', alignItems: 'center', padding: `0 ${30 * u}px`, gap: 24 * u, background: `linear-gradient(90deg,${T.white},${T.white}E6)`}}>
        <div style={{flex: 1, ...sans(fit(m.t, cw - rh - 120 * u, Math.min(rh * .38, 58 * u), .6, 2))}}>{m.t}</div>
        <div style={{width: rh * .6, height: rh * .6, borderRadius: '50%', background: C5[i % 5], display: 'grid', placeItems: 'center', ...sans(rh * .24, T.white), flexShrink: 0}}>{String(i + 1).padStart(2, '0')}</div></div></In3>)}
  </div>;
};
// dem-so: số serif cam chạy giữa vòng tròn mảnh có chấm chạy theo tiến độ, nhãn chữ thường bên dưới
const DemSo: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const p = ease(s, .3, 1.4); const v = d.from + (d.to - d.from) * p; const txt = v.toFixed(d.dec ?? 0).replace('.', ',');
  const R = Math.min(b.w * .3, b.h * .34); const frac = (d.unit === '%' ? Math.max(0, Math.min(1, d.to / 100)) : 1) * p; const a = -Math.PI / 2 + frac * Math.PI * 2;
  const fz = fit(txt + (d.unit || ''), R * 1.5, R * .62, .52); const cx = b.x + b.w / 2, cy = b.y + b.h * (d.label ? .42 : .5);
  return <><div style={{position: 'absolute', left: cx - R, top: cy - R, width: R * 2, height: R * 2}}>
    <svg width={R * 2} height={R * 2} style={{position: 'absolute', overflow: 'visible'}}><circle cx={R} cy={R} r={R * .94} stroke={T.line} strokeWidth={6 * u} fill="none"/>
      <circle cx={R} cy={R} r={R * .94} stroke={T.orange} strokeWidth={6 * u} fill="none" strokeDasharray={`${frac * 2 * Math.PI * R * .94} 99999`} transform={`rotate(-90 ${R} ${R})`} strokeLinecap="round"/>
      <circle cx={R + Math.cos(a) * R * .94} cy={R + Math.sin(a) * R * .94} r={16 * u} fill={T.orange} stroke={T.white} strokeWidth={6 * u}/></svg>
    <In3 at={.1} k="focus" style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center'}}><div style={{...serif(fz, T.orange), fontVariantNumeric: 'tabular-nums'}}>{txt}<span style={{fontSize: fz * .45, fontStyle: 'italic'}}>{d.unit}</span></div></In3></div>
    {d.label && <In3 at={.6} k="focus" style={{position: 'absolute', left: b.x, width: b.w, top: cy + R + 40 * u, textAlign: 'center'}}><div style={sans(fit(d.label, b.w * .9, Math.min(58 * u, b.h * .08), .6, 2), T.ink)}>{d.label}</div></In3>}</>;
};
// so-sanh: hai thẻ rõ ràng: TRƯỚC (kem, chữ xám, dấu ✕ mảnh) | SAU (trắng, viền cam, ✓ tròn cam);
// núm trượt cam "→" ở giữa (gợi thanh trượt của bộ) và thẻ SAU mở màn khi đến hien_tu
const SoSanh: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const ha = typeof d.hien_at === 'number' ? d.hien_at : 1; const th = hH(d.title, b, u); const g = (doc ? 70 : 100) * u;
  const cw = doc ? b.w : (b.w - g) / 2; const chh = doc ? (b.h - th - g) / 2 : b.h - th; const y0 = b.y + th; const kp = ease(s, ha - .3, .6);
  const box = (side: any, good: boolean) => { const ds: string[] = side.muc || []; const nr = Math.max(1, ds.length);
    const tf = fit(side.tieu_de, cw - 100 * u, Math.min(chh * .17, 76 * u), .5); const rh = Math.min((chh - tf * 1.4 - 130 * u) / nr, 150 * u);
    const fz = fit(ds.reduce((a, x) => (x.length > a.length ? x : a), ''), cw - rh * .5 - 110 * u, Math.min(rh * .42, 58 * u), .6, 2);
    return <div style={{...white(u), width: '100%', height: '100%', background: good ? T.white : '#EFE7D8', border: `${good ? 4 : 2}px solid ${good ? T.orange : T.line}`, padding: `${34 * u}px ${40 * u}px`, overflow: 'hidden', boxShadow: good ? '0 22px 40px rgba(120,60,20,.22)' : 'none'}}>
      <div style={{...sans(24 * u, good ? T.orange : T.muted), letterSpacing: 4}}>{good ? 'SAU' : 'TRƯỚC'}</div>
      <div style={{...serif(tf, good ? T.ink : T.muted, !good), marginTop: 4 * u}}>{side.tieu_de}</div>
      <div style={{height: 3 * u, background: good ? T.orange : T.line, margin: `${18 * u}px 0 ${10 * u}px`, width: 90 * u}}/>
      {ds.map((x, j) => <In3 key={j} at={(good ? ha + .3 : .3) + j * .2} k="focus" style={{height: rh, display: 'flex', alignItems: 'center', gap: 20 * u}}>
        <div style={{width: rh * .46, height: rh * .46, borderRadius: '50%', background: good ? T.orange : 'transparent', border: good ? 'none' : `${3 * u}px solid ${T.muted}`, display: 'grid', placeItems: 'center', flexShrink: 0}}><Ic n={good ? 'ok' : 'x'} size={rh * .3} color={good ? T.white : T.muted}/></div>
        <div style={{...sans(fz, good ? T.ink : T.muted, good ? 800 : 400), lineHeight: 1.15}}>{x}</div></In3>)}
    </div>; };
  const kx = doc ? b.x + b.w / 2 : b.x + cw + g / 2, ky = doc ? y0 + chh + g / 2 : y0 + chh / 2; const K = 96 * u;
  return <><Head t={d.title} b={b} size={64 * u}/>
    <In3 at={.05} k="depth" style={{position: 'absolute', left: b.x, top: y0, width: cw, height: chh}}>{box(d.trai || {}, false)}</In3>
    <div style={{position: 'absolute', background: T.line, ...(doc ? {left: kx - b.w * .2, width: b.w * .4, top: ky - 2 * u, height: 4 * u} : {left: kx - 2 * u, width: 4 * u, top: y0 + chh * .1, height: chh * .8})}}>
      <div style={{background: T.orange, ...(doc ? {height: '100%', width: `${kp * 100}%`} : {width: '100%', height: `${kp * 100}%`})}}/></div>
    <In3 at={ha} k="curtain" style={{position: 'absolute', left: doc ? b.x : b.x + cw + g, top: doc ? y0 + chh + g : y0, width: cw, height: chh}}>{box(d.phai || {}, true)}</In3>
    <div style={{position: 'absolute', left: kx - K / 2, top: ky - K / 2, width: K, height: K, borderRadius: '50%', background: T.orange, border: `${5 * u}px solid ${T.white}`, boxShadow: T.shadow, display: 'grid', placeItems: 'center', ...sans(50 * u, T.white), transform: `${doc ? 'rotate(90deg) ' : ''}scale(${1 + kp * .12 * Math.sin(s * 4)})`, opacity: ease(s, .2, .4)}}>→</div>
  </>;
};
// bieu-do-cot: thẻ trắng, thanh NGANG bo tròn nhiều màu chạy từ trái, nhãn trái, số + đơn vị phải
const BieuDo: React.FC<P> = ({d, b}) => {
  const {u, s, f, fps} = useK(); const bars: any[] = d.bars || []; const n = Math.max(1, bars.length); const mx = Math.max(1e-6, ...bars.map((x) => x.v)); const pad = 46 * u;
  const tf = d.title ? Math.min(62 * u, b.h * .1) : 0; const top = pad + (tf ? tf * 1.3 + 40 * u : 0); const rh = Math.min((b.h - top - pad) / n, 170 * u); const lw = Math.min(b.w * .3, 380 * u); const vw = Math.min(b.w * .18, 220 * u);
  const bw = b.w - 2 * pad - lw - vw - 40 * u; const a0 = typeof d.chay_at === 'number' ? d.chay_at : .3; const H2 = top + n * rh + pad;
  return <In3 at={.02} k="hinge" style={{position: 'absolute', left: b.x, top: b.y + (b.h - H2) / 2, width: b.w, height: H2}}><div style={{...white(u), width: '100%', height: '100%'}}>
    {d.title && <div style={{position: 'absolute', left: pad, top: pad}}><div style={serif(fit(d.title, b.w - 2 * pad, tf, .5))}>{d.title}</div><Rule u={u} p={ease(s, .3, .6)}/></div>}
    {bars.map((x, i) => { const q = Math.min(1, spr(f, fps, a0 + i * .15, {damping: 24, stiffness: 90, mass: 1})); const vv = x.v * q; const vt = (Number.isInteger(x.v) ? Math.round(vv).toString() : vv.toFixed(1).replace('.', ',')) + (d.unit || '');
      return <div key={i} style={{position: 'absolute', left: pad, top: top + i * rh, height: rh, width: b.w - 2 * pad, display: 'flex', alignItems: 'center', gap: 20 * u}}>
        <div style={{width: lw, ...sans(fit(x.label, lw, Math.min(rh * .34, 54 * u), .6, 2)), textAlign: 'right'}}>{x.label}</div>
        <div style={{width: bw, height: Math.min(rh * .42, 64 * u), background: T.cream, borderRadius: 60 * u}}><div style={{width: `${Math.max(2, (x.v / mx) * 100 * q)}%`, height: '100%', background: C5[i % 5], borderRadius: 60 * u}}/></div>
        <div style={{width: vw, ...serif(fit(vt, vw, Math.min(rh * .42, 64 * u), .55), C5[i % 5])}}>{vt}</div></div>; })}
  </div></In3>;
};
// dong-thoi-gian: thước có vạch chia + đầu phát cam chạy; các thẻ mốc xếp bậc thang hiện khi đầu phát đi qua
const DongTG: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const it: any[] = d.items || []; const n = Math.max(1, it.length); const ats = it.map((m, i) => tAt(m.at, i, .5, .35));
  const t0 = Math.min(...ats) - .25, t1 = Math.max(...ats) + .3; const ph = interpolate(s, [t0, t1], [0, 1], cl); const pad = 40 * u; const rul = 50 * u;
  const rh = Math.min((b.h - rul - 2 * pad - 14 * u * n) / n, 150 * u); const H2 = 2 * pad + rul + n * (rh + 14 * u); const iw = b.w - 2 * pad; const cw = iw * (doc ? .8 : .62);
  return <In3 at={.02} k="hinge" style={{position: 'absolute', left: b.x, top: b.y + (b.h - H2) / 2, width: b.w, height: H2}}><div style={{...white(u), width: '100%', height: '100%'}}>
    <div style={{position: 'absolute', left: pad, right: pad, top: pad, height: rul, borderBottom: `${2 * u}px solid ${T.line}`, backgroundImage: `repeating-linear-gradient(90deg,transparent 0 ${19 * u}px,#b9aa98 ${19 * u}px ${21 * u}px)`, backgroundSize: `100% ${rul * .5}px`, backgroundRepeat: 'no-repeat', backgroundPosition: 'bottom'}}/>
    {it.map((m, i) => { const x = pad + (iw - cw) * (n > 1 ? i / (n - 1) : 0); const on = ease(s, ats[i], .4);
      return <div key={i} style={{position: 'absolute', left: x, top: pad + rul + 14 * u + i * (rh + 14 * u), width: cw, height: rh, opacity: on, transform: `translateY(${(1 - on) * 20 * u}px)`}}>
        <div style={{width: '100%', height: '100%', borderRadius: 18 * u, background: i % 2 ? T.cream : T.white, border: `${2 * u}px solid ${s >= ats[i] && (i === n - 1 || s < ats[i + 1]) ? T.orange : T.line}`, display: 'flex', alignItems: 'center', gap: 20 * u, padding: `0 ${24 * u}px`}}>
          <div style={{...serif(Math.min(rh * .42, 54 * u), C5[i % 5], true), flexShrink: 0}}>{m.nhan || String(i + 1).padStart(2, '0')}</div>
          <div style={sans(fit(m.t, cw - 150 * u, Math.min(rh * .38, 60 * u), .6, 2))}>{m.t}</div></div></div>; })}
    <div style={{position: 'absolute', top: pad - 10 * u, bottom: pad, left: pad + iw * ph, width: 4 * u, background: T.orange}}><div style={{position: 'absolute', top: 0, left: -12 * u, width: 28 * u, height: 28 * u, borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', background: T.orange}}/></div>
  </div></In3>;
};
// buoc: chữ số serif nghiêng khổng lồ trong vòng mảnh, "Bước n" chữ cam giãn, tiêu đề serif, dòng phụ, thước vạch đánh dấu tiến độ
const Buoc: React.FC<P> = ({d, b}) => {
  const {u, s, doc} = useK(); const D = Math.min(doc ? b.w * .5 : b.h * .6, 440 * u); const tw = doc ? b.w : b.w - D - 80 * u; const tot = Math.max(Number(d.tong) || 0, Number(d.so) || 1, 4); const cur = Number(d.so) || 1;
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: 70 * u}}>
    <In3 at={.02} k="depth" style={{width: D, height: D, position: 'relative', flexShrink: 0}}>
      <svg width={D} height={D} style={{position: 'absolute'}}><circle cx={D / 2} cy={D / 2} r={D * .47} stroke={T.orange} strokeWidth={4 * u} fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ease(s, .15, 1)} transform={`rotate(-90 ${D / 2} ${D / 2})`}/></svg>
      <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', ...serif(D * .62, T.orange, true), lineHeight: 1}}>{d.so}</div></In3>
    <div style={{width: tw, textAlign: doc ? 'center' : 'left'}}>
      <In3 at={.25} k="focus"><div style={{...sans(30 * u, T.orange), letterSpacing: 8}}>BƯỚC {cur}</div></In3>
      <In3 at={.4} k="focus"><div style={{...serif(fit(d.title, tw, Math.min(104 * u, b.h * .16), .5, 2)), marginTop: 10 * u}}>{d.title}</div></In3>
      {d.phu && <In3 at={.6} k="focus"><div style={{...sans(fit(d.phu, tw, 40 * u, .6, 2), T.muted, 400), marginTop: 14 * u}}>{d.phu}</div></In3>}
      <div style={{display: 'flex', gap: 8 * u, marginTop: 34 * u, justifyContent: doc ? 'center' : 'flex-start', alignItems: 'flex-end'}}>{Array.from({length: tot * 4 - 3}, (_, i) => { const big = i % 4 === 0; const on = i / 4 < cur - 1 + ease(s, .6, .8) * .001 || (Math.floor(i / 4) < cur && big);
        return <div key={i} style={{width: 4 * u, height: (big ? 34 : 16) * u, background: on ? T.orange : '#b9aa98', borderRadius: 3, opacity: ease(s, .5 + i * .015, .3)}}/>; })}</div>
    </div>
  </div>;
};
// so-lon-nhan: số serif nghiêng khổng lồ cam, vòng elip vàng sáng nằm ngang phía sau, dòng chữ serif đậm bên dưới
const SoLon: React.FC<P> = ({d, b}) => {
  const {u, s} = useK(); const so = String(d.so || ''); const fz = Math.min(fit(so, b.w * .85, b.h * .52, .55), b.h * .52); const cy = b.y + b.h * .4;
  return <>
    <svg width={b.w} height={b.h} style={{position: 'absolute', left: b.x, top: b.y, overflow: 'visible', opacity: ease(s, .3, .6)}}>
      <ellipse cx={b.w / 2} cy={cy - b.y + fz * .1} rx={Math.min(b.w * .46, fz * 1.4)} ry={fz * .22} stroke={T.gold} strokeWidth={18 * u} fill="none" opacity=".5" style={{filter: `blur(${8 * u}px)`}}/>
      <ellipse cx={b.w / 2} cy={cy - b.y + fz * .1} rx={Math.min(b.w * .46, fz * 1.4)} ry={fz * .22} stroke={T.white} strokeWidth={5 * u} fill="none" strokeDasharray={`${fz} ${fz * 2.5}`} strokeDashoffset={-s * fz}/></svg>
    <In3 at={.05} k="depth" style={{position: 'absolute', left: b.x, width: b.w, top: cy - fz * .6, textAlign: 'center'}}><div style={{...serif(fz, T.orange, true), lineHeight: 1.1}}>{so}</div></In3>
    {d.dong && <In3 at={.45} k="focus" style={{position: 'absolute', left: b.x, width: b.w, top: cy + fz * .62, textAlign: 'center'}}><div style={serif(fit(d.dong, b.w * .9, Math.min(80 * u, b.h * .11), .5, 2))}>{d.dong}</div></In3>}
  </>;
};

const KIND: Record<string, React.FC<P>> = {
  'tieu-de': TieuDe, 'tu-khoa': TuKhoa, 'dau-moc': DauMoc, 'the-icon': TheIcon, 'trich-dan': TrichDan, 'ten-chuc-danh': TenChucDanh, 'mui-ten': MuiTen,
  'canh-bao': CanhBao, 'bong-thoai': BongThoai, 'thong-bao': ThongBao, 'go-chu': GoChu, 'emoji-noi': EmojiNoi, 'nut-cta': NutCta, 'the-anh': TheAnh,
  'chu-sau-nguoi': ChuSau, 'chu-khoa-2-tang': ChuKhoa, 'the-viec': TheViec, checklist: Checklist, 'so-do-nhanh': SoDo, 'the-nhom': TheNhom, 'dem-so': DemSo,
  'so-sanh': SoSanh, 'bieu-do-cot': BieuDo, 'dong-thoi-gian': DongTG, buoc: Buoc, 'so-lon-nhan': SoLon,
};
const BANG = new Set(['the-viec', 'checklist', 'so-do-nhanh', 'the-nhom', 'dem-so', 'so-sanh', 'bieu-do-cot', 'dong-thoi-gian', 'buoc', 'so-lon-nhan']);
const TU_NEN = new Set(['checklist', 'bieu-do-cot', 'dong-thoi-gian']); // đã có thẻ trắng riêng: bản gọn không lót thêm

const Out: React.FC<{children?: React.ReactNode}> = ({children}) => {
  const {s, dur} = useK(); const q = interpolate(s, [dur - .25, dur], [0, 1], {...cl, easing: T.ease});
  return <AbsoluteFill style={{opacity: 1 - q, transform: `perspective(1500px) translateZ(${-120 * q}px)`}}>{children}</AbsoluteFill>;
};
export const TisaKC: React.FC<any> = (p) => {
  const {W, H, doc, u} = useK(); const C = KIND[p.k] ?? TieuDe; const full = !p.transparent; const bang = BANG.has(p.k);
  let b: B = {x: 0, y: 0, w: W, h: H}; let lot: B | null = null;
  if (bang) {
    if (full) b = doc ? {x: W * .07, y: H * .2, w: W * .86, h: H * .56} : {x: W * .07, y: H * .1, w: W * .86, h: H * .8};
    else {
      const cw = doc ? W * .9 : W * .6, ch = doc ? H * .32 : H * .52; const c = {x: (W - cw) / 2, y: (H - ch) / 2, w: cw, h: ch};
      if (TU_NEN.has(p.k)) b = c; else { lot = c; const pd = 32 * u; b = {x: c.x + pd, y: c.y + pd, w: cw - 2 * pd, h: ch - 2 * pd}; }
    }
  }
  return <AbsoluteFill style={{fontFamily: T.sans, color: T.ink}}>
    {full && <BG/>}
    <Out>
      {lot && <In3 at={0} k="depth" style={{position: 'absolute', left: lot.x, top: lot.y, width: lot.w, height: lot.h}}><div style={{width: '100%', height: '100%', borderRadius: 34 * u, background: T.cream + 'F4', border: `${2 * u}px solid ${T.line}`, boxShadow: '0 18px 36px rgba(60,40,20,.25)'}}/></In3>}
      <C d={p.d || {}} b={b} gon={!full}/>
    </Out>
  </AbsoluteFill>;
};
