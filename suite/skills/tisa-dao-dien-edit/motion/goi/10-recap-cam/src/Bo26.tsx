// Bộ 26 kiểu graphic TISA viết riêng cho Recap Cam (Cam Tổng Kết): chữ nghiêng đậm trắng–cam có bóng,
// đồ vật "sổ tay tổng kết": giấy ghi chú dán băng keo, ảnh polaroid, ghim bản đồ, tem tròn, nhãn treo, bảng lật số.
// Vẽ thẳng ở khổ thật (w×h), đơn vị u = 1 ở 1080 cạnh ngắn. Chữ tự co/xuống dòng (Txt đo thật).
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Img, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from './theme';
import {Background, Finish, Pin} from './primitives';

const C = theme.colors; const F = theme.font; const SH = theme.shadow;
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const CAM = C.hero, GIAY = '#F6EFE3', MUC = '#2A2622';

const fontCSS = `@font-face{font-family:BeVietnam;src:url('${staticFile('fonts/BeVietnamPro-ExtraBold.woff2')}') format('woff2');font-weight:800;font-display:block;}@font-face{font-family:BeVietnam;src:url('${staticFile('fonts/BeVietnamPro-Regular.woff2')}') format('woff2');font-weight:400;font-display:block;}.bo26 *,.bo26{box-sizing:border-box}`;
let fontP: Promise<void> | null = null;
const napFont = () => fontP ??= (async () => {
  await Promise.all([(document as any).fonts.load('800 64px BeVietnam'), (document as any).fonts.load('italic 800 64px BeVietnam'), (document as any).fonts.load('400 32px BeVietnam')]);
  await (document as any).fonts.ready;
})();

// Chữ tự vừa khung (đo thật)
const Txt: React.FC<{t: string; s: number; w: number; n?: number; lh?: number; st?: React.CSSProperties; show?: number; caret?: React.ReactNode; min?: number}> =
  ({t, s, w, n = 1, lh = 1.16, st, show, caret, min = .25}) => {
    const r = useRef<HTMLDivElement>(null);
    const [fs, setFs] = useState<number | null>(null);
    const [h] = useState(() => delayRender('vua-chu'));
    useLayoutEffect(() => {
      napFont().then(() => {
        const el = r.current; let k = s;
        if (el) for (let i = 0; i < 80; i++) {
          el.style.fontSize = k + 'px';
          if (el.scrollWidth <= w + 1 && el.offsetHeight <= n * lh * k + k * .5) break;
          k *= .95; if (k < s * min) { k = s * min; el.style.fontSize = k + 'px'; break; }
        }
        setFs(k); continueRender(h);
      });
    }, []);
    const body = show == null ? t : <>{t.slice(0, show)}{caret}<span style={{opacity: 0}}>{t.slice(show)}</span></>;
    return <div ref={r} style={{fontFamily: F, fontWeight: 800, fontStyle: 'italic', fontSize: fs ?? s, lineHeight: lh, maxWidth: w, width: 'max-content',
      whiteSpace: n > 1 ? 'normal' : 'nowrap', textWrap: 'balance' as any, paddingRight: '.12em', ...st}}>{body}</div>;
  };

const useT = () => { const f = useCurrentFrame(); const {fps, durationInFrames} = useVideoConfig(); return {f, fps, t: f / fps, dur: durationInFrames / fps}; };
const sp = (f: number, fps: number, d: number, cfg: any = theme.spring) => spring({frame: f - Math.round(d * fps), fps, config: cfg});
const ez = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...cl, easing: theme.ease.out});
const io = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...cl, easing: theme.ease.inOut});
const NEM = {damping: 13, stiffness: 120, mass: .9}; // ném xuống bàn
const NAY = {damping: 9, stiffness: 150, mass: .7};

// ---------- đồ vật của bộ ----------
const BangKeo: React.FC<{u: number; w?: number; rot?: number; style?: React.CSSProperties}> = ({u, w = 150, rot = -4, style}) =>
  <div style={{position: 'absolute', width: w * u, height: 44 * u, background: 'rgba(245,166,35,.55)', transform: `rotate(${rot}deg)`,
    clipPath: 'polygon(2% 0,98% 6%,100% 50%,97% 100%,1% 94%,0 50%)', boxShadow: '0 2px 4px rgba(0,0,0,.15)', ...style}}/>;
const giay = (u: number): React.CSSProperties => ({background: GIAY, boxShadow: `0 ${18 * u}px ${36 * u}px rgba(0,0,0,.55)`, borderRadius: 4 * u});
const tam = (u: number, vien = C.line): React.CSSProperties => ({background: C.panel, border: `${1.5 * u}px solid ${vien}`, borderRadius: 20 * u, boxShadow: `0 ${24 * u}px ${50 * u}px rgba(0,0,0,.55)`});
// gạch cọ cam dưới chữ
const Co: React.FC<{u: number; p: number; w: number; h?: number; c?: string}> = ({u, p, w, h = 18, c = CAM}) =>
  <svg width={w} height={h * u} viewBox="0 0 200 20" preserveAspectRatio="none" style={{display: 'block', clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`}}>
    <path d="M2 12 C40 4 90 6 130 8 C160 9 185 7 198 10 L197 16 C160 14 120 17 70 16 C40 15 15 18 3 17Z" fill={c}/></svg>;
const IC: Record<string, string> = {
  fire: 'M32 56c-12 0-18-8-15-18 3-8 9-10 8-22 9 6 13 13 11 21 5-2 6-6 6-10 8 9 10 17 6 23-3 4-8 6-16 6z', heart: 'M32 52 12 32c-7-7-3-20 8-20 6 0 9 4 12 8 3-4 6-8 12-8 11 0 15 13 8 20z',
  star: 'M32 8l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 26l17-2z', bolt: 'M36 6 16 36h14l-4 22 22-32H34z', bulb: 'M24 42c-6-4-9-10-8-16 1-9 9-14 16-14s15 5 16 14c1 6-2 12-8 16v6H24zM26 54h12',
  robot: 'M16 22h32v26H16zM26 33h2M36 33h2M26 41h12M32 22v-9M10 30v10M54 30v10', chat: 'M10 14h44v28H30l-12 10V42h-8z', money: 'M8 20h48v26H8zM32 26a7 7 0 1 0 0 14a7 7 0 1 0 0-14',
  target: 'M32 10a22 22 0 1 0 0 44a22 22 0 1 0 0-44M32 22a10 10 0 1 0 0 20a10 10 0 1 0 0-20', clock: 'M32 10a22 22 0 1 0 0 44a22 22 0 1 0 0-44M32 20v12l9 6',
  warn: 'M32 8l26 46H6zM32 26v14M32 46v2', play: 'M22 14l28 18-28 18z', check: 'M14 32l12 12 25-28', people: 'M22 26a7 7 0 1 0 14 0a7 7 0 1 0-14 0M10 52c0-10 6-16 19-16s19 6 19 16M42 20a6 6 0 1 1 6 10M48 36c5 2 8 7 8 14',
  globe: 'M32 10a22 22 0 1 0 0 44a22 22 0 1 0 0-44M10 32h44M32 10c-8 8-8 36 0 44M32 10c8 8 8 36 0 44', pen: 'M14 50l4-12 26-26 8 8-26 26zM40 16l8 8',
  camera: 'M8 20h12l4-6h16l4 6h12v30H8zM32 26a9 9 0 1 0 0 18a9 9 0 1 0 0-18', pin: 'M32 56C16 40 14 30 14 24a18 18 0 0 1 36 0c0 6-2 16-18 32zM32 18a6 6 0 1 0 0 12a6 6 0 1 0 0-12',
  rocket: 'M32 8c10 8 12 22 8 36H24c-4-14-2-28 8-36zM24 36l-8 10h8M40 36l8 10h-8M28 48l4 8 4-8', chart: 'M14 50V34h8v16M28 50V22h8v28M42 50V12h8v38', cube: 'M32 10l23 13v20L32 56 9 43V23zM32 23v20M22 32h20'};
const MAP: Record<string, string> = {lua: 'fire', hot: 'fire', tim: 'heart', yeu: 'heart', sao: 'star', set: 'bolt', nhanh: 'bolt', 'bong-den': 'bulb', 'y-tuong': 'bulb', robot: 'robot', ai: 'robot',
  chat: 'chat', 'tin-nhan': 'chat', loa: 'chat', tien: 'money', 'doanh-thu': 'money', 'muc-tieu': 'target', 'dong-ho': 'clock', 'thoi-gian': 'clock', 'canh-bao': 'warn', video: 'play', play: 'play',
  check: 'check', xong: 'check', 'bat-tay': 'people', nguoi: 'people', 'khach-hang': 'people', 'the-gioi': 'globe', web: 'globe', viet: 'pen', anh: 'camera', 'dia-diem': 'pin',
  'ten-lua': 'rocket', 'tang-truong': 'chart', nao: 'cube', 'he-thong': 'cube'};
const Icon: React.FC<{k?: string; s: number; c?: string; sw?: number}> = ({k = 'star', s, c = CAM, sw = 4.5}) =>
  <svg width={s} height={s} viewBox="0 0 64 64" fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d={IC[k] || IC[MAP[k]] || IC.star}/></svg>;
const fmt = (v: number, le = 0) => { const [a, b] = Math.abs(v).toFixed(le).split('.'); return (v < 0 ? '-' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };

type K = {u: number; W: number; H: number; doc: boolean; nd: any; t: number; f: number; fps: number; dur: number};
const Ra: React.FC<{k: K; children: React.ReactNode; style?: React.CSSProperties}> = ({k, children, style}) => {
  const q = io(k.t, k.dur - .26, k.dur); return <div style={{opacity: 1 - q, transform: `translateY(${-16 * k.u * q}px)`, ...style}}>{children}</div>;
};
const Giua: React.FC<{children: React.ReactNode}> = ({children}) => <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</AbsoluteFill>;
// từng chữ trồi lên (kiểu recap)
const Troi: React.FC<{t: string; k: K; d: number; s: number; w: number; c?: string; n?: number; center?: boolean}> = ({t, k, d, s, w, c = C.white, n = 2, center = true}) => {
  const p = sp(k.f, k.fps, d); return <div style={{transform: `perspective(${900 * k.u}px) translateY(${(1 - p) * 40 * k.u}px) rotateX(${(1 - p) * -50}deg)`, opacity: Math.min(1, p * 1.6), transformOrigin: '50% 100%'}}>
    <Txt t={t} s={s} w={w} n={n} st={{color: c, textShadow: SH, textAlign: center ? 'center' : 'left'}}/></div>;
};

// ================= LỚP PHỦ =================
const TieuDe: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, doc} = k; const mw = (doc ? 920 : 1300) * u;
  return <Giua><Ra k={k}><div style={{position: 'relative', padding: `${44 * u}px ${120 * u}px`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg,transparent,rgba(0,0,0,.62) 22%,rgba(0,0,0,.62) 78%,transparent)', clipPath: `inset(0 ${(1 - io(t, 0, .45)) * 50}%)`}}/>
    {nd.dong1 && <div style={{position: 'relative'}}><Troi t={nd.dong1} k={k} d={.08} s={54 * u} w={mw}/></div>}
    <div style={{position: 'relative', marginTop: 4 * u}}><Troi t={nd.dong2} k={k} d={.22} s={104 * u} w={mw} c={CAM}/></div>
  </div></Ra></Giua>;
};
const ChuKhoa2: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 920 : 1240) * u; const p = sp(f, fps, .15, NEM);
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    {nd.nho && <div style={{position: 'relative', ...giay(u), padding: `${10 * u}px ${30 * u}px`, transform: `rotate(-3deg) translateY(${(1 - sp(f, fps, 0, NAY)) * -60 * u}px)`, opacity: ez(t, 0, .25), marginBottom: 6 * u}}>
      <BangKeo u={u} w={90} rot={-30} style={{left: -40 * u, top: -10 * u}}/><Txt t={nd.nho} s={50 * u} w={mw * .85} st={{color: MUC}}/></div>}
    <div style={{transform: `perspective(${1100 * u}px) rotateX(${(1 - p) * 90}deg)`, transformOrigin: '50% 100%', opacity: Math.min(1, p * 2), marginTop: 6 * u}}>
      <Txt t={nd.lon} s={112 * u} w={mw} n={2} lh={1.06} st={{color: C.white, textShadow: SH, textAlign: 'center'}}/></div>
    <div style={{marginTop: -6 * u}}><Co u={u} p={ez(t, .45, .9)} w={Math.min(mw, 620 * u)} h={22}/></div>
  </div></Ra></Giua>;
};
const TrichDan: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 780 : 940) * u; const p = sp(f, fps, 0, NEM);
  return <Giua><Ra k={k}><div style={{position: 'relative', ...giay(u), padding: `${70 * u}px ${60 * u}px ${44 * u}px`,
    transform: `perspective(${1300 * u}px) translateY(${(1 - p) * -120 * u}px) rotate(${-2 + (1 - p) * 14}deg) scale(${1 + (1 - p) * .3}) rotateX(${(1 - p) * 30}deg)`, opacity: Math.min(1, p * 2)}}>
    <BangKeo u={u} style={{left: '50%', marginLeft: -75 * u, top: -20 * u}}/>
    <div style={{position: 'absolute', left: 26 * u, top: 4 * u, fontFamily: F, fontWeight: 800, fontStyle: 'italic', fontSize: 150 * u, color: CAM, lineHeight: 1}}>“</div>
    {nd.dong1 && <Txt t={nd.dong1} s={62 * u} w={mw} n={3} st={{color: MUC}}/>}
    {nd.dong2 && <div style={{marginTop: 8 * u}}><Txt t={nd.dong2} s={66 * u} w={mw} n={2} st={{color: '#C9781A'}}/></div>}
    <div style={{marginTop: 18 * u, width: 140 * u}}><Co u={u} p={ez(t, .5, .9)} w={140 * u} h={12}/></div>
  </div></Ra></Giua>;
};
const TuKhoa: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, doc} = k; const mw = (doc ? 700 : 900) * u;
  const lac = Math.exp(-t * 2.6) * Math.cos(t * 9) * 22 - 3; // nhãn treo đung đưa rồi dừng
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `rotate(${lac}deg)`, transformOrigin: '50% 0'}}>
    <div style={{width: 3 * u, height: 70 * u, background: C.dim}}/>
    <div style={{position: 'relative', background: CAM, padding: `${26 * u}px ${54 * u}px ${26 * u}px ${96 * u}px`, boxShadow: `0 ${16 * u}px ${32 * u}px rgba(0,0,0,.5)`,
      clipPath: `polygon(${50 * u}px 0,100% 0,100% 100%,${50 * u}px 100%,0 50%)`, display: 'flex', alignItems: 'center', gap: 20 * u}}>
      <div style={{position: 'absolute', left: 34 * u, top: '50%', marginTop: -13 * u, width: 26 * u, height: 26 * u, borderRadius: '50%', background: C.bg}}/>
      {nd.icon && <Icon k={nd.icon} s={64 * u} c={MUC} sw={5.5}/>}
      <Txt t={nd.chu} s={74 * u} w={mw} n={2} lh={1.04} st={{color: MUC, textTransform: 'uppercase'}}/></div>
  </div></Ra></Giua>;
};
const TheIcon: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 600 : 780) * u; const p = sp(f, fps, 0);
  return <Giua><Ra k={k}><div style={{display: 'flex', alignItems: 'center', gap: 30 * u, background: C.blue, border: `${3 * u}px solid ${CAM}`, borderRadius: 28 * u, padding: `${26 * u}px ${44 * u}px ${26 * u}px ${28 * u}px`,
    boxShadow: SH, transform: `perspective(${1200 * u}px) translateX(${(1 - p) * -200 * u}px) rotateY(${(1 - p) * 45}deg)`, opacity: Math.min(1, p * 2)}}>
    <div style={{width: 150 * u, height: 150 * u, flex: 'none', borderRadius: '50%', background: CAM, display: 'grid', placeItems: 'center', transform: `rotate(${(1 - sp(f, fps, .1, NAY)) * -90}deg)`}}>
      <Icon k={nd.icon} s={92 * u} c={C.blue} sw={5.5}/></div>
    <div style={{width: 7 * u, alignSelf: 'stretch', background: CAM, transform: 'rotate(-8deg)', opacity: ez(t, .2, .5)}}/>
    <div>{nd.dong1 && <Txt t={nd.dong1} s={44 * u} w={mw} n={2} st={{color: C.dim}}/>}
      <Txt t={nd.dong2} s={80 * u} w={mw} n={2} lh={1.06} st={{color: C.white}}/></div>
  </div></Ra></Giua>;
};
const DauMoc: React.FC<{k: K}> = ({k}) => {
  const {u, nd, f, fps, doc} = k; const D = (doc ? 600 : 620) * u; const p = sp(f, fps, 0, {damping: 10, stiffness: 180, mass: .7});
  return <Giua><Ra k={k}><div style={{width: D, height: D, borderRadius: '50%', border: `${10 * u}px solid ${CAM}`, padding: 12 * u, background: 'rgba(16,17,20,.72)',
    transform: `rotate(${(nd.xoay ?? -8) * 1.4}deg) scale(${2.2 - 1.2 * p})`, opacity: Math.min(1, p * 2.5)}}>
    <div style={{width: '100%', height: '100%', borderRadius: '50%', border: `${3 * u}px dashed ${CAM}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 * u}}>
      <div style={{color: CAM, fontSize: 40 * u, letterSpacing: '.3em'}}>★ ★ ★</div>
      <Txt t={nd.chu} s={92 * u} w={D * .72} n={3} lh={1.02} st={{color: CAM, textAlign: 'center', textTransform: 'uppercase'}}/>
      <div style={{color: CAM, fontSize: 40 * u, letterSpacing: '.3em'}}>★ ★ ★</div></div>
  </div></Ra></Giua>;
};
const CanhBao: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, doc} = k; const mw = (doc ? 680 : 900) * u; const mo = io(t, 0, .5);
  return <Giua><Ra k={k}><div style={{position: 'relative', display: 'flex', alignItems: 'center', transform: `perspective(${1000 * u}px) rotateY(${(1 - mo) * 70}deg)`}}>
    <div style={{width: 60 * u, height: 120 * u, background: '#5a181b', clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%,40% 50%)', marginRight: -10 * u, alignSelf: 'center', marginTop: 40 * u}}/>
    <div style={{position: 'relative', zIndex: 1, background: C.red, padding: `${26 * u}px ${50 * u}px`, display: 'flex', alignItems: 'center', gap: 26 * u, boxShadow: SH,
      clipPath: `inset(0 ${(1 - mo) * 50}% 0 ${(1 - mo) * 50}%)`, border: `${3 * u}px solid ${CAM}`}}>
      <svg width={84 * u} height={76 * u} viewBox="0 0 64 58"><path d="M32 4 62 54H2Z" fill={CAM}/><path d="M32 22v16M32 45v2" stroke={C.red} strokeWidth="6" strokeLinecap="round"/></svg>
      <Txt t={nd.chu} s={70 * u} w={mw} n={2} lh={1.06} st={{color: C.white}}/></div>
    <div style={{width: 60 * u, height: 120 * u, background: '#5a181b', clipPath: 'polygon(0 0,100% 0,60% 50%,100% 100%,0 100%)', marginLeft: -10 * u, alignSelf: 'center', marginTop: 40 * u}}/>
  </div></Ra></Giua>;
};
const TenChucDanh: React.FC<{k: K}> = ({k}) => {
  const {u, nd, f, fps, doc} = k; const mw = (doc ? 760 : 860) * u; const p = sp(f, fps, 0, NEM), p2 = sp(f, fps, .25);
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start', transform: `translateX(${(1 - p) * -260 * u}px) rotate(${(1 - p) * -6}deg)`, opacity: Math.min(1, p * 2)}}>
    <div style={{background: GIAY, padding: `${16 * u}px ${40 * u}px`, boxShadow: SH, borderRadius: 6 * u}}><Txt t={nd.ten} s={66 * u} w={mw} st={{color: MUC, textTransform: 'uppercase'}}/></div>
    {nd.chuc_danh && <div style={{marginLeft: 36 * u, marginTop: -4 * u, background: CAM, padding: `${10 * u}px ${28 * u}px`, transform: `rotate(-2deg) translateY(${(1 - p2) * 30 * u}px)`, opacity: p2, boxShadow: SH}}>
      <Txt t={nd.chuc_danh} s={38 * u} w={mw * .9} st={{color: MUC}}/></div>}
  </div></Ra></Giua>;
};
const MuiTen: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, doc} = k; const hg = nd.huong || 'xuong'; const ngang = hg === 'trai' || hg === 'phai';
  const rot = {xuong: 0, len: 180, trai: 90, phai: -90}[hg as 'xuong'] ?? 0; const dr = ez(t, .15, .7); const nh = Math.sin(t * 6) * 10 * u;
  const ar = <div style={{width: 170 * u, height: 200 * u, transform: `rotate(${rot}deg) translateY(${nh}px)`, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.6))'}}>
    <svg viewBox="0 0 100 120" width="100%" height="100%"><path d="M20 8 C70 10 30 60 78 84" fill="none" stroke={CAM} strokeWidth="10" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - dr}/>
      <path d="M60 96 L82 88 L78 64" fill="none" stroke={CAM} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" opacity={ez(t, .6, .8)}/></svg></div>;
  const nhan = <div style={{padding: `${10 * u}px ${30 * u}px`, background: 'radial-gradient(ellipse,rgba(0,0,0,.55) 30%,transparent 72%)'}}><Troi t={nd.chu} k={k} d={0} s={72 * u} w={(doc ? 800 : 900) * u}/></div>;
  const truoc = hg === 'len' || hg === 'trai';
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center'}}>{truoc ? <>{ar}{nhan}</> : <>{nhan}{ar}</>}</div></Ra></Giua>;
};
const BongThoai: React.FC<{k: K}> = ({k}) => {
  const {u, nd, f, fps, doc} = k; const phai = nd.duoi !== 'trai'; const mw = (doc ? 760 : 880) * u; const p = sp(f, fps, 0, NAY);
  return <Giua><Ra k={k}><div style={{position: 'relative', transform: `scale(${p}) rotate(${(1 - p) * 10 + (phai ? 2 : -2)}deg)`, transformOrigin: phai ? '75% 120%' : '25% 120%'}}>
    <div style={{background: C.white, borderRadius: 60 * u, padding: `${32 * u}px ${56 * u}px`, boxShadow: SH, border: `${5 * u}px solid ${MUC}`}}>
      <Txt t={nd.chu} s={66 * u} w={mw} n={3} st={{color: MUC, textAlign: 'center'}}/></div>
    <svg width={90 * u} height={80 * u} viewBox="0 0 90 80" style={{position: 'absolute', bottom: -68 * u, [phai ? 'right' : 'left']: 90 * u, transform: phai ? 'none' : 'scaleX(-1)'} as any}>
      <path d="M4 2 L58 2 L84 76 Z" fill={C.white} stroke={MUC} strokeWidth="5" strokeLinejoin="round"/><rect x="0" y="0" width="70" height="7" fill={C.white}/></svg>
  </div></Ra></Giua>;
};
const ThongBao: React.FC<{k: K}> = ({k}) => {
  const {u, nd, f, fps, doc} = k; const Wc = (doc ? 920 : 900) * u; const tw = Wc - 190 * u; const p = sp(f, fps, 0, {damping: 16, stiffness: 120, mass: .9}); const app = String(nd.ung_dung || 'Tin nhắn');
  return <Giua><Ra k={k}><div style={{width: Wc, background: 'rgba(255,250,243,.94)', borderRadius: 36 * u, padding: `${24 * u}px ${28 * u}px`, display: 'flex', gap: 24 * u, boxShadow: SH,
    transform: `translateY(${(1 - p) * -260 * u}px) scale(${.9 + .1 * p})`, opacity: Math.min(1, p * 2)}}>
    <div style={{width: 100 * u, height: 100 * u, flex: 'none', borderRadius: 24 * u, background: CAM, display: 'grid', placeItems: 'center', fontFamily: F, fontWeight: 800, fontSize: 52 * u, color: C.white}}>{app.trim().charAt(0).toUpperCase()}</div>
    <div style={{flex: 1}}><div style={{fontFamily: F, fontWeight: 400, fontSize: 27 * u, color: '#7a746c'}}>{app} · vừa xong</div>
      {nd.tieu_de && <Txt t={nd.tieu_de} s={46 * u} w={tw} st={{color: MUC, fontStyle: 'normal'}}/>}
      {nd.noi_dung && <Txt t={nd.noi_dung} s={38 * u} w={tw} n={3} lh={1.25} st={{color: '#4b4640', fontStyle: 'normal', fontWeight: 400}}/>}</div>
  </div></Ra></Giua>;
};
const GoChu: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc, dur} = k; const mw = (doc ? 820 : 1060) * u; const chu = String(nd.chu || ''); const p = sp(f, fps, 0);
  const het = Math.max(.9, Math.min(dur * .62, .5 + chu.length * .045)); const n = Math.round(interpolate(t, [.3, het], [0, chu.length], cl));
  const caret = <span style={{display: 'inline-block', width: 0, position: 'relative'}}><span style={{position: 'absolute', left: 4 * u, bottom: '-.05em', width: '.55em', height: 6 * u, background: CAM, opacity: Math.floor(t * 3) % 2 ? .2 : 1}}/></span>;
  return <Giua><Ra k={k}><div style={{...giay(u), padding: `${34 * u}px ${46 * u}px`, transform: `translateY(${(1 - p) * 120 * u - n * .4 * u}px)`, opacity: Math.min(1, p * 2),
    backgroundImage: `repeating-linear-gradient(transparent 0 ${66 * u}px,rgba(42,38,34,.12) ${66 * u}px ${68 * u}px)`}}>
    <Txt t={chu} s={56 * u} w={mw} n={3} lh={1.2} show={n} caret={caret} st={{color: MUC, fontStyle: 'normal', fontWeight: 400, fontFamily: 'BeVietnam'}}/>
  </div></Ra></Giua>;
};
const EmojiNoi: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps} = k; const S = Math.max(200, Math.min(380, Number(nd.co) || 260)) * u; const p = sp(f, fps, 0, NAY);
  return <Giua><Ra k={k}><div style={{width: S, height: S, borderRadius: '50%', background: C.white, border: `${12 * u}px solid ${C.white}`, boxShadow: `0 ${18 * u}px ${36 * u}px rgba(0,0,0,.55)`,
    display: 'grid', placeItems: 'center', position: 'relative', overflow: 'hidden', transform: `scale(${2 - p}) rotate(${(1 - p) * -25 + Math.sin(t * 2.5) * 4}deg) translateY(${Math.sin(t * 3) * 6 * u}px)`, opacity: Math.min(1, p * 2)}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle at 35% 30%,#ffd27a,${CAM} 70%)`}}/>
    <div style={{position: 'relative'}}><Icon k={nd.icon} s={S * .6} c={C.white} sw={5}/></div>
    <div style={{position: 'absolute', right: 0, bottom: 0, width: S * .3, height: S * .3, background: 'linear-gradient(135deg,transparent 50%,#e8e2d8 50%)', opacity: ez(t, .4, .7)}}/>
  </div></Ra></Giua>;
};
const NutCta: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 720 : 860) * u; const p = sp(f, fps, 0, NAY); const bam = 1.05; const nhan = t > bam && t < bam + .16 ? .93 : 1;
  const tay = interpolate(t, [.3, bam], [1, 0], {...cl, easing: theme.ease.out});
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 * u}}>
    <div style={{position: 'relative', transform: `scale(${p * nhan}) rotate(${(1 - p) * 8}deg)`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 22 * u, background: CAM, borderRadius: 24 * u, padding: `${26 * u}px ${48 * u}px`, boxShadow: `0 ${10 * u}px 0 #a96a0c, ${SH}`}}>
        <Txt t={nd.chu} s={62 * u} w={mw} n={2} st={{color: C.white, textShadow: '0 3px 0 rgba(0,0,0,.25)', textAlign: 'center'}}/>
        <svg width={46 * u} height={46 * u} viewBox="0 0 40 40"><path d="M8 20H32M22 10l10 10-10 10" fill="none" stroke={C.white} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
      <svg width={90 * u} height={110 * u} viewBox="0 0 64 80" style={{position: 'absolute', right: 20 * u, bottom: -80 * u, transform: `translate(${tay * 160 * u}px,${tay * 120 * u}px)`, opacity: ez(t, .25, .45), filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.5))'}}>
        <path d="M24 6c4 0 6 3 6 6v22l4-2c3-1 6 0 7 3l1 2 3-1c3-1 6 1 7 4l3-1c3 0 6 2 6 6v12c0 10-8 18-18 18H34c-6 0-10-3-13-8L8 50c-2-3-1-7 2-8 3-2 6-1 8 2l0 0V12c0-3 2-6 6-6z" fill={C.white} stroke={MUC} strokeWidth="3"/></svg>
    </div>
    {nd.phu && <div style={{opacity: ez(t, .4, .8)}}><Txt t={nd.phu} s={40 * u} w={mw} st={{color: C.white, textShadow: SH}}/></div>}
  </div></Ra></Giua>;
};
const TheAnh: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc, dur} = k; const Wf = (doc ? 820 : 860) * u, Hf = Wf * (doc ? .8 : .66); const p = sp(f, fps, 0, NEM);
  return <Giua><Ra k={k}><div style={{position: 'relative', background: '#fbf8f2', padding: `${22 * u}px ${22 * u}px ${nd.chu ? 100 * u : 60 * u}px`, boxShadow: SH,
    transform: `perspective(${1300 * u}px) translateY(${(1 - p) * -160 * u}px) rotate(${-3 + (1 - p) * 16}deg) scale(${1 + (1 - p) * .35}) rotateX(${(1 - p) * 25}deg)`, opacity: Math.min(1, p * 2)}}>
    <BangKeo u={u} w={170} rot={6} style={{right: -30 * u, top: -16 * u}}/>
    <div style={{width: Wf, height: Hf, overflow: 'hidden', background: `linear-gradient(160deg,${C.blue},${C.bg})`, position: 'relative'}}>
      {nd.anh ? <Img src={nd.anh} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + .05 * t / dur})`}}/>
        : <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center'}}><Icon k="camera" s={180 * u} c={C.dim} sw={3}/></div>}
      <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: 1 - ez(t, .3, .7)}}/></div>
    {nd.chu && <div style={{position: 'absolute', left: 0, right: 0, bottom: 22 * u, display: 'flex', justifyContent: 'center'}}><Txt t={nd.chu} s={44 * u} w={Wf - 40 * u} st={{color: MUC}}/></div>}
  </div></Ra></Giua>;
};
const ChuSauNguoi: React.FC<{k: K}> = ({k}) => {
  const {u, nd, f, fps, doc} = k; const mw = (doc ? 1040 : 1800) * u;
  const dong = (txt: string, d: number, s: number, c: string) => { const p = sp(f, fps, d, {damping: 12, stiffness: 110, mass: .9});
    return <div style={{transform: `scale(${.4 + .6 * p})`, opacity: Math.min(1, p * 1.6)}}><Txt t={txt} s={s} w={mw} lh={1} st={{color: c, textAlign: 'center', textTransform: 'uppercase', textShadow: `0 ${10 * u}px ${30 * u}px rgba(0,0,0,.5)`}}/></div>; };
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    {nd.dong1 && dong(nd.dong1, 0, (doc ? 300 : 340) * u, C.white)}{nd.dong2 && dong(nd.dong2, .14, (doc ? 220 : 250) * u, CAM)}</div></Ra></Giua>;
};

// ================= CẢNH TOÀN MÀN / BẢN GỌN TRÊN B-ROLL =================
type B = K & {bw: number; bh: number; full: boolean};
const San: React.FC<{k: K; full: boolean; luoi?: boolean; children: (b: B) => React.ReactNode}> = ({k, full, luoi = true, children}) => {
  const {W, H, doc} = k; const u0 = k.u;
  if (full) {
    const mx = (doc ? 80 : 120) * u0, top = (doc ? 220 : 90) * u0, bot = (doc ? 360 : 110) * u0;
    const b: B = {...k, u: u0 * (doc ? 1 : 1.18), bw: W - 2 * mx, bh: H - top - bot, full};
    return <AbsoluteFill><Background grid={luoi}/><div style={{position: 'absolute', left: mx, top, width: b.bw, height: b.bh}}><Ra k={k} style={{width: '100%', height: '100%'}}>{children(b)}</Ra></div><Finish/></AbsoluteFill>;
  }
  const u = u0 * (doc ? .74 : .62); const pad = 32 * u;
  const bw = (doc ? 960 : 1180) * u0 - 2 * pad, bh = (doc ? 640 : 470) * u0 - 2 * pad; const p = sp(k.f, k.fps, 0, NEM);
  return <Giua><Ra k={k}><div style={{...tam(u0), background: 'rgba(16,17,20,.9)', padding: pad, width: bw, height: bh, boxSizing: 'content-box', transform: `translateY(${(1 - p) * 80 * u0}px) rotate(${(1 - p) * 3}deg)`, opacity: Math.min(1, p * 2)}}>
    {children({...k, u, bw, bh, full})}</div></Ra></Giua>;
};
const Dau: React.FC<{b: B; td?: string; nhan?: string}> = ({b, td, nhan}) => {
  const {u, t} = b; if (!td && !nhan) return null;
  return <div style={{marginBottom: 26 * u}}>{nhan && <Txt t={nhan} s={40 * u} w={b.bw} st={{color: C.white, textShadow: SH}}/>}
    {td && <Troi t={td} k={b} d={0} s={70 * u} w={b.bw} c={CAM} center={false}/>}
    {td && <div style={{width: 220 * u}}><Co u={u} p={ez(t, .2, .6)} w={220 * u} h={12} c={C.white}/></div>}</div>;
};
const caoDau = (b: B, td?: string) => (td ? 70 * b.u * 1.16 + 44 * b.u : 0);
const DauTick: React.FC<{u: number; s: number; p: number}> = ({u, s, p}) =>
  <svg width={s} height={s} viewBox="0 0 40 40" style={{overflow: 'visible'}}><path d="M5 22 C10 26 13 30 16 34 C22 22 28 12 38 4" fill="none" stroke={CAM} strokeWidth="6" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p}/></svg>;

// thẻ việc: thẻ mục lục bìa tối có tab số cam, xong thì đóng tem "✓"
const TheViec: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length;
  const cot = Math.max(1, Math.min(n, nd.cot || (doc ? (n >= 4 ? 2 : 1) : (n === 4 ? 2 : Math.min(3, n))))); const hang = Math.ceil(n / cot);
  const g = 34 * u; const tw = (bw - g * (cot - 1)) / cot; const th = Math.min((bh - caoDau(b, nd.tieu_de) - g * (hang - 1) - 30 * u) / hang, 270 * u);
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}><Dau b={b} td={nd.tieu_de}/>
    <div style={{display: 'flex', flexWrap: 'wrap', gap: g, justifyContent: 'center', paddingTop: 30 * u}}>{ds.map((m, i) => {
      const d = m.tu ?? .2 + i * .22; const p = sp(f, fps, d, NEM); const x = sp(f, fps, d + .55, {damping: 10, stiffness: 200, mass: .6}); const r = [-2, 1.5, -1, 2, -1.5, 1][i % 6];
      return <div key={i} style={{position: 'relative', width: tw, height: th, ...tam(u), padding: `${116 * u}px ${30 * u}px ${22 * u}px`, display: 'flex', alignItems: 'flex-end',
        transform: `perspective(${1100 * u}px) translateY(${(1 - p) * -140 * u}px) rotate(${r + (1 - p) * 10}deg) scale(${1 + (1 - p) * .25})`, opacity: Math.min(1, p * 2)}}>
        <div style={{position: 'absolute', left: 24 * u, top: -26 * u, background: CAM, padding: `${4 * u}px ${18 * u}px`, borderRadius: `${10 * u}px ${10 * u}px 0 0`}}>
          <Txt t={String(i + 1).padStart(2, '0')} s={40 * u} w={120 * u} st={{color: MUC}}/></div>
        <Txt t={m.chu} s={48 * u} w={tw - 64 * u} n={th > 200 * u ? 3 : 2} st={{color: C.white}}/>
        <div style={{position: 'absolute', right: 22 * u, top: 20 * u, width: 96 * u, height: 96 * u, borderRadius: '50%', border: `${5 * u}px solid ${CAM}`, display: 'grid', placeItems: 'center',
          transform: `rotate(-14deg) scale(${2 - x})`, opacity: Math.min(1, x * 2) * .95}}><DauTick u={u} s={56 * u} p={1}/></div></div>;
    })}</div></div>;
};
// checklist: tờ giấy kẻ dòng, ô vuông vẽ tay, dấu tích cam
const Checklist: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length; const pw = Math.min(bw, (doc ? 940 : 1150) * u);
  const doi = nd.doi_tu != null && t >= nd.doi_tu; const td = doi ? nd.tieu_de_sau : nd.tieu_de; const rh = Math.min(130 * u, (bh - (td ? 170 * u : 40 * u)) / n); const p = sp(f, fps, 0, NEM);
  return <div style={{height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'relative', width: pw, ...giay(u), padding: `${40 * u}px ${50 * u}px ${30 * u}px ${110 * u}px`, transform: `perspective(${1400 * u}px) rotate(${-1.5 + (1 - p) * 8}deg) translateY(${(1 - p) * 200 * u}px)`,
      backgroundImage: `linear-gradient(90deg,transparent ${80 * u}px,rgba(200,60,50,.35) ${80 * u}px,rgba(200,60,50,.35) ${83 * u}px,transparent ${83 * u}px)`}}>
      <BangKeo u={u} style={{left: -30 * u, top: -16 * u}} rot={-28}/><BangKeo u={u} style={{right: -30 * u, top: -16 * u}} rot={28}/>
      {td && <div style={{marginBottom: 14 * u, display: 'flex', alignItems: 'center', gap: 16 * u}}><Txt t={td} s={60 * u} w={pw - 220 * u} n={2} st={{color: doi ? '#C9781A' : MUC}}/></div>}
      {ds.map((m, i) => { const d = m.tu ?? .3 + i * .35; const x = ez(t, d, d + .35); const v = ez(t, d - .3, d);
        return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: 26 * u, borderBottom: `${2 * u}px solid rgba(42,38,34,.14)`, opacity: .35 + .65 * v}}>
          <div style={{position: 'relative', width: 56 * u, height: 56 * u, flex: 'none', border: `${4 * u}px solid ${MUC}`, borderRadius: 6 * u, transform: 'rotate(-3deg)'}}>
            <div style={{position: 'absolute', left: 2 * u, top: -16 * u}}><DauTick u={u} s={62 * u} p={x}/></div></div>
          <Txt t={m.chu} s={48 * u} w={pw - 260 * u} n={rh > 110 * u ? 2 : 1} st={{color: MUC, fontStyle: 'normal'}}/></div>; })}
    </div></div>;
};
// nhóm: bìa hồ sơ có tab nhãn, giấy nhớ dán bên trong
const TheNhom: React.FC<{b: B}> = ({b}) => {
  const {u, nd, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length; const p = sp(f, fps, 0, NEM);
  const cot = doc ? (n > 2 ? 2 : 1) : Math.min(n, n === 4 ? 2 : 3); const hang = Math.ceil(n / cot); const pw = Math.min(bw, (doc ? 940 : 1500) * u);
  const g = 26 * u; const iw = (pw - 80 * u - g * (cot - 1)) / cot; const ih = Math.min(200 * u, (bh - 330 * u - g * (hang - 1)) / hang);
  return <div style={{height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'relative', width: pw, marginTop: 60 * u, transform: `perspective(${1400 * u}px) rotateX(${(1 - p) * 60}deg)`, transformOrigin: '50% 100%', opacity: Math.min(1, p * 2)}}>
      <div style={{position: 'absolute', left: 0, top: -64 * u, height: 70 * u, padding: `${10 * u}px ${36 * u}px`, background: '#C9862A', borderRadius: `${18 * u}px ${18 * u}px 0 0`, display: 'flex', alignItems: 'center'}}>
        <Txt t={nd.nhan || 'NHÓM'} s={38 * u} w={pw * .6} st={{color: MUC, textTransform: 'uppercase'}}/></div>
      <div style={{background: 'linear-gradient(170deg,#E0A048,#C9862A)', borderRadius: `0 ${20 * u}px ${20 * u}px ${20 * u}px`, padding: `${30 * u}px ${40 * u}px ${40 * u}px`, boxShadow: SH}}>
        {nd.tieu_de && <Txt t={nd.tieu_de} s={74 * u} w={pw - 80 * u} n={2} lh={1.04} st={{color: C.white, textShadow: '0 4px 8px rgba(0,0,0,.35)'}}/>}
        <div style={{display: 'flex', flexWrap: 'wrap', gap: g, marginTop: 26 * u}}>{ds.map((m, i) => { const q = sp(f, fps, m.tu ?? .45 + i * .16, NAY); const r = [-2.5, 2, -1.5, 3, -2, 1.5][i % 6];
          return <div key={i} style={{position: 'relative', width: iw, height: ih, background: i % 2 ? '#FFF3C4' : GIAY, padding: `${22 * u}px ${24 * u}px`, display: 'flex', alignItems: 'center',
            boxShadow: '0 8px 14px rgba(0,0,0,.25)', transform: `rotate(${r}deg) scale(${q})`, opacity: Math.min(1, q * 2)}}>
            <div style={{position: 'absolute', left: '50%', top: -12 * u, marginLeft: -12 * u, width: 24 * u, height: 24 * u, borderRadius: '50%', background: C.red, boxShadow: '0 3px 4px rgba(0,0,0,.4)'}}/>
            <Txt t={m.chu} s={46 * u} w={iw - 50 * u} n={2} st={{color: MUC}}/></div>; })}</div>
      </div></div></div>;
};
// dòng thời gian: đường đi chấm chấm trên bản đồ, mỗi mốc cắm một ghim
const DongThoiGian: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.moc || []; const n = Math.max(1, ds.length); const doc2 = doc || bh > bw;
  const dl = ds.map((m, i) => m.tu ?? .3 + i * .4); for (let i = 1; i < n; i++) dl[i] = Math.max(dl[i], dl[i - 1] + .05);
  const prog = n > 1 ? interpolate(t, dl, dl.map((_, i) => i / (n - 1)), cl) : 1; const hh = caoDau(b, nd.tieu_de); const ah = bh - hh;
  const pts = ds.map((_, i) => { const s = n > 1 ? i / (n - 1) : .5;
    return doc2 ? [bw * (.25 + .5 * (i % 2)), 90 * u + s * (ah - 200 * u)] : [100 * u + s * (bw - 200 * u), ah * (.42 + (i % 2 ? .16 : -.06))]; });
  const path = pts.map(([x, y], i) => i ? `S${(pts[i - 1][0] + x) / 2 + (doc2 ? 0 : 0)} ${doc2 ? (pts[i - 1][1] + y) / 2 : y} ${x} ${y}` : `M${x} ${y}`).join(' ');
  const cw = doc2 ? bw * .5 - 40 * u : Math.min(400 * u, (bw - 120 * u) / n);
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column'}}><Dau b={b} td={nd.tieu_de}/>
    <div style={{position: 'relative', flex: 1}}>
      <svg width={bw} height={ah} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <path d={path} fill="none" stroke="rgba(255,250,243,.25)" strokeWidth={6 * u} strokeDasharray={`${2 * u} ${16 * u}`} strokeLinecap="round"/>
        <path d={path} fill="none" stroke={CAM} strokeWidth={7 * u} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - prog}/></svg>
      {ds.map((m, i) => { const [x, y] = pts[i]; const q = sp(f, fps, dl[i] - .1, NAY); const S = 100 * u; const benTrai = doc2 && i % 2 === 1;
        return <React.Fragment key={i}>
          <div style={{position: 'absolute', left: x - S / 2, top: y - S * 1.2, width: S, height: S * 1.25, transform: `translateY(${(1 - q) * -80 * u}px) scale(${q})`, transformOrigin: '50% 100%'}}>
            <div style={{transform: `scale(${S / 100})`, transformOrigin: '0 0'}}><Pin color={q > .5 ? CAM : C.dim}/></div></div>
          <div style={{position: 'absolute', left: doc2 ? (benTrai ? x - cw - 50 * u : x + 50 * u) : x - cw / 2, top: doc2 ? y - 60 * u : y + 26 * u, width: cw, display: 'flex', flexDirection: 'column',
            alignItems: doc2 ? (benTrai ? 'flex-end' : 'flex-start') : 'center', opacity: ez(t, dl[i], dl[i] + .3)}}>
            <Txt t={m.nhan || `Mốc ${i + 1}`} s={40 * u} w={cw} st={{color: CAM, textShadow: SH}}/>
            <Txt t={m.chu} s={56 * u} w={cw} n={2} st={{color: C.white, textShadow: SH, textAlign: doc2 ? (benTrai ? 'right' : 'left') : 'center'}}/></div></React.Fragment>; })}
    </div></div>;
};
// bước: số khổng lồ viền chữ cam + vé xé (cuống vé)
const Buoc: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ngang = !doc && bw > bh * 1.2; const so = String(nd.so ?? 1); const so2 = /^\d$/.test(so) ? '0' + so : so;
  const p = sp(f, fps, 0, NEM); const N = (ngang ? 430 : 420) * u * (b.full ? 1 : .8); const tw = ngang ? bw - N - 100 * u : bw - 60 * u;
  return <div style={{height: '100%', display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: 40 * u}}>
    <div style={{fontFamily: F, fontWeight: 800, fontStyle: 'italic', fontSize: N, lineHeight: .9, color: 'transparent', WebkitTextStroke: `${6 * u}px ${CAM}`, paddingRight: 30 * u,
      transform: `perspective(${1000 * u}px) rotateY(${(1 - p) * -70}deg) translateX(${(1 - p) * -100 * u}px)`, opacity: Math.min(1, p * 2), textShadow: 'none'}}>{so2}</div>
    <div style={{position: 'relative', display: 'flex', ...tam(u, CAM), overflow: 'hidden', transform: `rotate(-1.5deg) translateY(${(1 - ez(t, .2, .7)) * 60 * u}px)`, opacity: ez(t, .2, .5)}}>
      <div style={{width: 120 * u, flex: 'none', background: CAM, display: 'grid', placeItems: 'center', borderRight: `${4 * u}px dashed ${C.panel}`}}>
        <div style={{transform: 'rotate(-90deg)', fontFamily: F, fontWeight: 800, fontStyle: 'italic', fontSize: 38 * u, color: MUC, whiteSpace: 'nowrap'}}>BƯỚC {so2}</div></div>
      <div style={{padding: `${34 * u}px ${44 * u}px`}}>
        <Txt t={nd.tieu_de} s={84 * u} w={tw - 210 * u} n={3} lh={1.05} st={{color: C.white}}/>
        {nd.phu && <div style={{marginTop: 10 * u}}><Txt t={nd.phu} s={44 * u} w={tw - 210 * u} n={2} st={{color: CAM}}/></div>}</div></div>
  </div>;
};
// sơ đồ nhánh: bảng ghim — thẻ giữa, dây cam nối tới các giấy nhớ
const SoDoNhanh: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.nhanh || []; const n = Math.max(1, ds.length); const cx = bw / 2; let cy = bh / 2;
  const nw = Math.min((doc ? 400 : 420) * u, doc ? bw * .46 : bw * .27), nh = 150 * u; const C0 = 300 * u;
  const rx = bw / 2 - nw / 2 - 10 * u, ry = bh / 2 - nh / 2 - 10 * u; const p0 = sp(f, fps, 0, NEM);
  // dọc nhiều nhánh: ảnh giữa ở trên, giấy nhớ xếp 2 cột bên dưới
  const luoi = doc && n > 4; const hang = Math.ceil(n / 2), gy = 200 * u; let y0 = 0;
  if (luoi) { const cao = C0 * 1.1 + 120 * u + (hang - 1) * gy + nh; const lech = Math.max(0, (bh - cao) / 2); cy = lech + C0 * .55; y0 = lech + C0 * 1.1 + 120 * u + nh / 2; }
  const pts = ds.map((_, i) => { if (luoi) return [i % 2 ? bw * .74 : bw * .26, y0 + Math.floor(i / 2) * gy];
    const a = (-90 + 360 * i / n + (n % 2 === 0 ? 180 / n : 0)) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  return <div style={{position: 'relative', width: bw, height: bh}}>
    <svg width={bw} height={bh} style={{position: 'absolute', inset: 0}}>{pts.map(([x, y], i) => { const dr = ez(t, .35 + i * .12, .8 + i * .12);
      return <line key={i} x1={cx} y1={cy} x2={cx + (x - cx) * dr} y2={cy + (y - cy) * dr} stroke="#d0442f" strokeWidth={4 * u}/>; })}</svg>
    <div style={{position: 'absolute', left: cx - C0 / 2, top: cy - C0 * .55, width: C0, background: '#fbf8f2', padding: 14 * u, paddingBottom: 30 * u, boxShadow: SH,
      transform: `rotate(${-3 + (1 - p0) * 14}deg) scale(${1 + (1 - p0) * .4})`, opacity: Math.min(1, p0 * 2)}}>
      <div style={{height: C0 * .75, background: `linear-gradient(160deg,${C.blue},${C.bg})`, display: 'grid', placeItems: 'center'}}><Icon k={nd.icon || 'bulb'} s={C0 * .45}/></div>
      <div style={{position: 'absolute', left: '50%', top: -12 * u, marginLeft: -14 * u, width: 28 * u, height: 28 * u, borderRadius: '50%', background: C.red}}/></div>
    {ds.map((m, i) => { const [x, y] = pts[i]; const q = sp(f, fps, .6 + i * .14, NAY); const r = [2, -2.5, 1.5, -1.5, 3, -2][i % 6];
      return <div key={i} style={{position: 'absolute', left: x - nw / 2, top: y - nh / 2, width: nw, height: nh, background: i % 2 ? '#FFF3C4' : GIAY, display: 'grid', placeItems: 'center',
        padding: `0 ${22 * u}px`, boxShadow: '0 10px 18px rgba(0,0,0,.45)', transform: `rotate(${r}deg) scale(${q})`, opacity: Math.min(1, q * 2)}}>
        <div style={{position: 'absolute', left: '50%', top: -10 * u, marginLeft: -12 * u, width: 24 * u, height: 24 * u, borderRadius: '50%', background: C.red}}/>
        <Txt t={m.chu} s={46 * u} w={nw - 44 * u} n={2} st={{color: MUC, textAlign: 'center'}}/></div>; })}
  </div>;
};
// đếm số: bảng lật số (từng ô lật trục X)
const DemSo: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh, dur} = b; const a = Number(nd.tu_so ?? 0), z = Number(nd.den_so ?? 0);
  const p = interpolate(t, [.25, Math.min(dur * .7, 1.9)], [0, 1], {...cl, easing: theme.ease.out}); const v = a + (z - a) * p;
  const s = `${nd.tien_to || ''}${fmt(v, nd.le || 0)}`; const dai = `${nd.tien_to || ''}${fmt(z, nd.le || 0)}`; const chu = s.padStart(dai.length, ' ').split('');
  const cw = Math.min(200 * u, (bw * .9) / (chu.length + (nd.don_vi ? 1.4 : 0))); const ch = cw * 1.45;
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 * u}}>
    <div style={{display: 'flex', alignItems: 'flex-end', gap: 10 * u}}>{chu.map((c, i) => { const lat = (v * 7 + i * .37) % 1; const dang = p < 1 && /\d/.test(c);
      return <div key={i} style={{width: cw, height: ch, position: 'relative', borderRadius: 12 * u, background: c === ' ' ? 'transparent' : '#25282d', boxShadow: c === ' ' ? 'none' : SH,
        display: 'grid', placeItems: 'center', perspective: 600 * u}}>
        {c !== ' ' && <><div style={{position: 'absolute', left: 0, right: 0, top: '50%', height: 3 * u, background: C.bg, zIndex: 2}}/>
          <div style={{fontFamily: F, fontWeight: 800, fontSize: ch * .78, color: C.white, lineHeight: 1, transform: `rotateX(${dang ? lat * 50 : 0}deg)`}}>{c}</div></>}</div>; })}
      {nd.don_vi && <div style={{fontFamily: F, fontWeight: 800, fontStyle: 'italic', fontSize: ch * .5, color: CAM, textShadow: SH, marginLeft: 10 * u}}>{nd.don_vi}</div>}</div>
    {nd.nhan && <div style={{opacity: ez(t, .5, .9)}}><Troi t={nd.nhan} k={b} d={.5} s={64 * u} w={bw - 40 * u} c={CAM} n={2}/></div>}
  </div>;
};
// so sánh: 2 ảnh polaroid (trước xám / sau cam), mũi tên vẽ tay ở giữa
const SoSanh: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const doc2 = doc || bh > bw; const tr = nd.trai || {}, ph = nd.phai || {}; const hien = nd.hien_tu ?? .9; const g = 120 * u;
  const nmax = Math.max(1, (tr.muc || []).length, (ph.muc || []).length);
  const pw = doc2 ? bw * .92 : (bw - g) / 2, phh = Math.min(doc2 ? (bh - g) / 2 : bh, 200 * u + nmax * 100 * u);
  const the = (s: any, ben: number) => { const p = ben ? sp(f, fps, hien, NEM) : sp(f, fps, .05, NEM); const ds: string[] = s.muc || []; const ih = Math.min(100 * u, (phh - 180 * u) / Math.max(1, ds.length));
    return <div style={{width: pw, height: phh, background: ben ? GIAY : '#d9d4cb', padding: `${26 * u}px ${32 * u}px`, boxShadow: SH, position: 'relative', filter: ben ? 'none' : 'saturate(.3)',
      transform: `perspective(${1200 * u}px) rotate(${(ben ? 2 : -2) + (1 - p) * (ben ? 12 : -12)}deg) translateY(${(1 - p) * -150 * u}px) scale(${1 + (1 - p) * .2})`, opacity: Math.min(1, p * 2)}}>
      <BangKeo u={u} style={{left: '50%', marginLeft: -75 * u, top: -20 * u}} rot={ben ? 3 : -3}/>
      <div style={{background: ben ? CAM : '#8d877d', display: 'inline-block', padding: `${6 * u}px ${20 * u}px`}}><Txt t={s.tieu_de || ''} s={52 * u} w={pw - 104 * u} st={{color: ben ? MUC : '#f1ede6', textTransform: 'uppercase'}}/></div>
      <div style={{marginTop: 16 * u}}>{ds.map((m, i) => <div key={i} style={{height: ih, display: 'flex', alignItems: 'center', gap: 16 * u, opacity: ez(t, (ben ? hien : 0) + .2 + i * .14, (ben ? hien : 0) + .5 + i * .14)}}>
        <div style={{width: 16 * u, height: 16 * u, flex: 'none', borderRadius: '50%', background: ben ? CAM : '#8d877d'}}/>
        <Txt t={m} s={44 * u} w={pw - 110 * u} n={ih > 90 * u ? 2 : 1} st={{color: MUC, fontStyle: 'normal'}}/></div>)}</div></div>; };
  const pm = ez(t, hien - .3, hien + .2);
  return <div style={{height: '100%', display: 'flex', flexDirection: doc2 ? 'column' : 'row', alignItems: 'center', justifyContent: 'center'}}>
    {the(tr, 0)}
    <div style={{width: doc2 ? bw : g, height: doc2 ? g : 200 * u, display: 'grid', placeItems: 'center'}}>
      <svg width={100 * u} height={70 * u} viewBox="0 0 100 70" style={{transform: `rotate(${doc2 ? 90 : 0}deg)`, filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.5))'}}>
        <path d="M6 44 C30 20 60 20 86 36" fill="none" stroke={CAM} strokeWidth="9" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - pm}/>
        <path d="M70 18 L90 38 L64 46" fill="none" stroke={CAM} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity={ez(t, hien, hien + .2)}/></svg></div>
    {the(ph, 1)}</div>;
};
// biểu đồ: thanh ngang (kiểu bảng tổng kết), nhãn trái, số phải, thanh cam
const BieuDoCot: React.FC<{b: B}> = ({b}) => {
  const {u, nd, f, fps, doc, bw, bh} = b; const ds: any[] = nd.cot || []; const n = Math.max(1, ds.length); const mx = Math.max(1e-6, ...ds.map((c) => Math.abs(Number(c.gia_tri) || 0)));
  const rh = Math.min(230 * u, (bh - caoDau(b, nd.tieu_de)) / n); const lw = doc ? bw : bw * .26; const vw = 230 * u; const barW = doc ? bw - vw : bw - lw - vw - 30 * u;
  const le = ds.some((c) => !Number.isInteger(Number(c.gia_tri))) ? 1 : 0;
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}><Dau b={b} td={nd.tieu_de}/>
    {ds.map((c, i) => { const v = Number(c.gia_tri) || 0; const p = sp(f, fps, (nd.chay_tu ?? .2) + i * .2, {damping: 15, stiffness: 70, mass: 1}); const lon = Math.abs(v) === mx;
      return <div key={i} style={{height: rh, display: 'flex', flexDirection: doc ? 'column' : 'row', justifyContent: 'center', alignItems: doc ? 'flex-start' : 'center', gap: (doc ? 6 : 30) * u}}>
        <div style={{width: lw, display: 'flex', justifyContent: doc ? 'flex-start' : 'flex-end'}}><Txt t={c.nhan || ''} s={58 * u} w={lw} n={doc ? 1 : 2} st={{color: C.white, textShadow: SH, textAlign: doc ? 'left' : 'right'}}/></div>
        <div style={{display: 'flex', alignItems: 'center', gap: 20 * u}}>
          <div style={{width: barW, height: rh * (doc ? .34 : .5), background: 'rgba(255,255,255,.08)', borderRadius: 10 * u, overflow: 'hidden'}}>
            <div style={{height: '100%', width: `${Math.abs(v) / mx * p * 100}%`, borderRadius: 10 * u, backgroundColor: C.dim,
              backgroundImage: lon ? `repeating-linear-gradient(-45deg,rgba(255,255,255,.16) 0 ${12 * u}px,transparent ${12 * u}px ${24 * u}px),linear-gradient(90deg,#d98a14,${CAM})` : undefined}}/></div>
          <div style={{width: vw, fontFamily: F, fontWeight: 800, fontStyle: 'italic', fontSize: 72 * u, color: lon ? CAM : C.white, textShadow: SH, whiteSpace: 'nowrap'}}>{fmt(v * Math.min(1, p), nd.le ?? le)}<span style={{fontSize: 36 * u}}>{nd.don_vi || ''}</span></div></div>
      </div>; })}
  </div>;
};
// số lớn: con số nghiêng cam viền trắng, dải băng chữ phía dưới
const SoLonNhan: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, bw, bh} = b; const p = sp(f, fps, 0, NAY);
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{transform: `scale(${2.2 - 1.2 * p}) rotate(${(1 - p) * -10}deg)`, opacity: Math.min(1, p * 2)}}>
      <Txt t={String(nd.so)} s={Math.min(bh * .55, 470 * u)} w={bw - 100 * u} lh={1} st={{color: CAM, WebkitTextStroke: `${5 * u}px ${C.white}`, textShadow: `0 ${14 * u}px ${30 * u}px rgba(0,0,0,.6)`}}/></div>
    {nd.dong && <div style={{marginTop: 20 * u, background: C.white, padding: `${12 * u}px ${40 * u}px`, transform: `rotate(-2deg) scaleX(${ez(t, .45, .8)})`, boxShadow: SH}}>
      <Txt t={nd.dong} s={62 * u} w={bw - 180 * u} n={2} st={{color: MUC, textAlign: 'center', textTransform: 'uppercase'}}/></div>}
  </div>;
};

const PHU: Record<string, React.FC<{k: K}>> = {'tieu-de': TieuDe, 'chu-khoa-2-tang': ChuKhoa2, 'trich-dan': TrichDan, 'tu-khoa': TuKhoa, 'the-icon': TheIcon, 'dau-moc': DauMoc,
  'canh-bao': CanhBao, 'ten-chuc-danh': TenChucDanh, 'mui-ten': MuiTen, 'bong-thoai': BongThoai, 'thong-bao': ThongBao, 'go-chu': GoChu, 'emoji-noi': EmojiNoi, 'nut-cta': NutCta,
  'the-anh': TheAnh, 'chu-sau-nguoi': ChuSauNguoi};
const BANG: Record<string, React.FC<{b: B}>> = {'the-viec': TheViec, checklist: Checklist, 'the-nhom': TheNhom, 'dong-thoi-gian': DongThoiGian, buoc: Buoc, 'so-do-nhanh': SoDoNhanh,
  'dem-so': DemSo, 'so-sanh': SoSanh, 'bieu-do-cot': BieuDoCot, 'so-lon-nhan': SoLonNhan};

export const Bo26: React.FC<any> = (p) => {
  const {t, f, fps, dur} = useT(); const W = p.w, H = p.h, doc = H > W;
  const k: K = {u: (doc ? W : H) / 1080, W, H, doc, nd: p.nd || {}, t, f, fps, dur};
  if (p.phu && !BANG[p.kieu]) k.u *= .88;
  const P = PHU[p.kieu]; const Bg = BANG[p.kieu];
  return <AbsoluteFill className="bo26" style={{fontFamily: F, color: C.white}}><style>{fontCSS}</style>
    {P ? <P k={k}/> : Bg ? <San k={k} full={!!p.full} luoi={p.kieu !== 'so-lon-nhan'}>{(b) => <Bg b={b}/>}</San> : null}</AbsoluteFill>;
};
