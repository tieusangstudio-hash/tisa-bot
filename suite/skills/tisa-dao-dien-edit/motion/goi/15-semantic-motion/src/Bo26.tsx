// Bộ 26 kiểu graphic TISA viết riêng cho Semantic Motion (Tím Đỏ Ý Nghĩa):
// thẻ tím than bo tròn, nhãn ý nghĩa (Label), bút dạ hồng quét sau chữ, sóng âm, kính lúp, dải phim, đồng hồ nhịp.
// Vẽ thẳng ở khổ thật (w×h), đơn vị u = 1 ở 1080 cạnh ngắn. Chữ tự co/xuống dòng (Txt đo thật).
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Img, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {T} from './theme';
import {Background, Finish} from './primitives';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const F = 'Be Vietnam Pro';

let fontP: Promise<void> | null = null;
const napFont = () => fontP ??= (async () => {
  await Promise.all([['BeVietnamPro-Regular.ttf', '400'], ['BeVietnamPro-SemiBold.ttf', '600'], ['BeVietnamPro-Bold.ttf', '700'], ['BeVietnamPro-ExtraBold.ttf', '800'], ['BeVietnamPro-Black.ttf', '900']]
    .map(async ([file, w]) => { const f = new FontFace(F, `url("${staticFile('fonts/' + file)}")`, {weight: w}); await f.load(); (document.fonts as any).add(f); }));
  await (document as any).fonts.ready;
})();

// Chữ tự vừa khung (đo thật): nhỏ dần tới khi không tràn ngang, không quá n dòng.
const Txt: React.FC<{t: string; s: number; w: number; n?: number; lh?: number; st?: React.CSSProperties; show?: number; caret?: React.ReactNode; min?: number}> =
  ({t, s, w, n = 1, lh = 1.14, st, show, caret, min = .25}) => {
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
    return <div ref={r} style={{fontFamily: F, fontSize: fs ?? s, lineHeight: lh, maxWidth: w, width: 'max-content', whiteSpace: n > 1 ? 'normal' : 'nowrap',
      textWrap: 'balance' as any, ...st}}>{body}</div>;
  };

const useT = () => { const f = useCurrentFrame(); const {fps, durationInFrames} = useVideoConfig(); return {f, fps, t: f / fps, dur: durationInFrames / fps}; };
const sp = (f: number, fps: number, d: number, cfg: any = T.spring) => spring({frame: f - Math.round(d * fps), fps, config: cfg});
const ez = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...cl, easing: T.ease});
const io = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...cl, easing: T.inOut});
const NAY = {damping: 10, stiffness: 140, mass: .7};

// ---------- khối hình của bộ ----------
const the = (u: number, vien: string = T.line): React.CSSProperties => ({
  background: 'linear-gradient(145deg,#3D1533F2,#1C0A19F7)', border: `${2 * u}px solid ${vien}`, borderRadius: 26 * u,
  boxShadow: `0 0 ${45 * u}px ${T.pink}1A, 0 ${20 * u}px ${50 * u}px #0007`});
// nhãn ý nghĩa: viền mảnh, nền pha màu
// toi=true: nền tối đặc (dùng trên video cho dễ đọc)
const Nhan: React.FC<{t: string; u: number; c?: string; s?: number; toi?: boolean; w?: number}> = ({t, u, c = T.pink, s = 28, toi, w = 880}) =>
  <div style={{display: 'inline-block', padding: `${9 * u}px ${18 * u}px`, border: `${(toi ? 2.5 : 1.5) * u}px solid ${toi ? c : c + '88'}`, background: toi ? '#170711EE' : c + '1F', borderRadius: 12 * u}}>
    <Txt t={t} s={s * u} w={w * u} st={{color: c, fontWeight: 800, letterSpacing: '.04em'}}/></div>;
// bút dạ hồng quét sau chữ
const Da: React.FC<{p: number; c?: string; u: number; children: React.ReactNode; dam?: number}> = ({p, c = T.pink, u, children, dam = .85}) =>
  <div style={{position: 'relative', display: 'inline-block', padding: `${2 * u}px ${16 * u}px`}}>
    <div style={{position: 'absolute', left: 0, top: '12%', bottom: '8%', width: `${p * 100}%`, background: c, opacity: dam, borderRadius: 10 * u, transform: 'skewX(-6deg)'}}/>
    <div style={{position: 'relative'}}>{children}</div></div>;
// sóng âm nhỏ
const Song: React.FC<{u: number; w: number; h?: number; p?: number; t: number; c?: string; n?: number}> = ({u, w, h = 60, p = 1, t, c = T.pink, n = 46}) =>
  <svg width={w} height={h * u} viewBox={`0 0 ${n * 10} 100`} preserveAspectRatio="none">{Array.from({length: n}, (_, i) => {
    const a = 14 + Math.abs(Math.sin(i * 1.71 + t * 4) * Math.cos(i * .38 + t * 1.3)) * 80;
    return <rect key={i} x={i * 10 + 2} y={(100 - a) / 2} width={5} height={a} rx={2.5} fill={i / n <= p ? c : T.line}/>; })}</svg>;
const ICN: Record<string, string> = {
  code: 'M12 12h40v40H12zM24 24l-6 8 6 8M40 24l6 8-6 8', chart: 'M16 44V30h8v14M28 44V20h8v24M40 44V12h8v32', mail: 'M12 20h40v24H12zM12 20l20 16 20-16',
  doc: 'M20 10h25l8 9v35H20zM43 10v13h10M27 32h18M27 41h18', check: 'M14 32l12 12 25-28', cube: 'M32 10l23 13v20L32 56 9 43V23zM32 23v20M22 32h20',
  user: 'M24 22a8 8 0 1 0 16 0a8 8 0 1 0-16 0M14 52c0-12 8-18 18-18s18 6 18 18', fire: 'M32 56c-12 0-18-8-15-18 3-8 9-10 8-22 9 6 13 13 11 21 5-2 6-6 6-10 8 9 10 17 6 23-3 4-8 6-16 6z',
  heart: 'M32 52 12 32c-7-7-3-20 8-20 6 0 9 4 12 8 3-4 6-8 12-8 11 0 15 13 8 20z', star: 'M32 8l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 26l17-2z',
  bolt: 'M36 6 16 36h14l-4 22 22-32H34z', bulb: 'M24 42c-6-4-9-10-8-16 1-9 9-14 16-14s15 5 16 14c1 6-2 12-8 16v6H24zM26 54h12',
  robot: 'M16 22h32v26H16zM26 33h2M36 33h2M26 41h12M32 22v-9M10 30v10M54 30v10', chat: 'M10 14h44v28H30l-12 10V42h-8z',
  money: 'M8 20h48v26H8zM32 26a7 7 0 1 0 0 14a7 7 0 1 0 0-14', target: 'M32 10a22 22 0 1 0 0 44a22 22 0 1 0 0-44M32 22a10 10 0 1 0 0 20a10 10 0 1 0 0-20',
  clock: 'M32 10a22 22 0 1 0 0 44a22 22 0 1 0 0-44M32 20v12l9 6', warn: 'M32 8l26 46H6zM32 26v14M32 46v2', play: 'M20 14l30 18-30 18z',
  people: 'M22 26a7 7 0 1 0 14 0a7 7 0 1 0-14 0M10 52c0-10 6-16 19-16s19 6 19 16M42 20a6 6 0 1 1 6 10M48 36c5 2 8 7 8 14',
  globe: 'M32 10a22 22 0 1 0 0 44a22 22 0 1 0 0-44M10 32h44M32 10c-8 8-8 36 0 44M32 10c8 8 8 36 0 44', image: 'M10 14h44v36H10zM10 42l14-12 10 8 8-6 12 10M22 24a3 3 0 1 0 0 1',
  pen: 'M14 50l4-12 26-26 8 8-26 26zM40 16l8 8', phone: 'M22 8h20v48H22zM29 50h6', rocket: 'M32 8c10 8 12 22 8 36H24c-4-14-2-28 8-36zM24 36l-8 10h8M40 36l8 10h-8M28 48l4 8 4-8'};
const MAP: Record<string, string> = {lua: 'fire', hot: 'fire', tim: 'heart', yeu: 'heart', sao: 'star', set: 'bolt', nhanh: 'bolt', 'bong-den': 'bulb', 'y-tuong': 'bulb', robot: 'robot', ai: 'robot',
  chat: 'chat', 'tin-nhan': 'chat', loa: 'chat', tien: 'money', 'doanh-thu': 'money', 'muc-tieu': 'target', 'dong-ho': 'clock', 'thoi-gian': 'clock', 'canh-bao': 'warn',
  video: 'play', play: 'play', check: 'check', xong: 'check', nao: 'cube', 'he-thong': 'cube', 'bat-tay': 'people', nguoi: 'people', 'khach-hang': 'people',
  'the-gioi': 'globe', web: 'globe', anh: 'image', viet: 'pen', 'dien-thoai': 'phone', 'ten-lua': 'rocket', 'tang-truong': 'chart', 'bieu-do': 'chart', email: 'mail', 'tai-lieu': 'doc'};
const Icon: React.FC<{k?: string; s: number; c?: string; sw?: number}> = ({k = 'star', s, c = T.pink, sw = 3.6}) =>
  <svg width={s} height={s} viewBox="0 0 64 64" fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d={ICN[k] || ICN[MAP[k]] || ICN.star}/></svg>;
const fmt = (v: number, le = 0) => { const [a, b] = Math.abs(v).toFixed(le).split('.'); return (v < 0 ? '-' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };

type K = {u: number; W: number; H: number; doc: boolean; nd: any; t: number; f: number; fps: number; dur: number};
const Ra: React.FC<{k: K; children: React.ReactNode; style?: React.CSSProperties}> = ({k, children, style}) => {
  const q = io(k.t, k.dur - .26, k.dur); return <div style={{opacity: 1 - q, transform: `scale(${1 - .03 * q})`, ...style}}>{children}</div>;
};
const Giua: React.FC<{children: React.ReactNode}> = ({children}) => <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</AbsoluteFill>;

// ================= LỚP PHỦ =================
const TieuDe: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 880 : 1150) * u; const p = sp(f, fps, 0);
  return <Giua><Ra k={k}><div style={{...the(u), padding: `${34 * u}px ${46 * u}px ${28 * u}px`, transform: `perspective(${1300 * u}px) rotateX(${(1 - p) * 60}deg) translateY(${(1 - p) * 60 * u}px)`, opacity: Math.min(1, p * 2)}}>
    {nd.dong1 && <Txt t={nd.dong1} s={54 * u} w={mw} n={2} st={{fontWeight: 800, color: T.white}}/>}
    <div style={{marginTop: 10 * u, marginLeft: -16 * u}}><Da p={ez(t, .3, .8)} u={u}><Txt t={nd.dong2} s={92 * u} w={mw} n={2} lh={1.08} st={{fontWeight: 900, color: T.white}}/></Da></div>
    <div style={{marginTop: 16 * u}}><Song u={u} w={mw * .55} h={36} t={t} p={ez(t, .2, 1.4)}/></div>
  </div></Ra></Giua>;
};
const ChuKhoa2: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 940 : 1300) * u;
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', padding: `${30 * u}px ${50 * u}px`,
    background: `radial-gradient(ellipse at center,#170711E6 30%,#17071100 72%)`}}>
    {nd.nho && <div style={{opacity: ez(t, 0, .3), transform: `translateY(${(1 - ez(t, 0, .4)) * 20 * u}px)`, marginBottom: 18 * u}}><Nhan t={nd.nho} u={u} s={44} toi/></div>}
    <Txt t={nd.lon} s={118 * u} w={mw} n={2} lh={1.04} st={{fontWeight: 900, color: T.white, textAlign: 'center', textShadow: `0 ${6 * u}px ${24 * u}px #000A`}}/>
    <div style={{height: 12 * u, borderRadius: 8 * u, marginTop: 14 * u, width: Math.min(mw, 640 * u) * ez(t, .35, .9), background: `linear-gradient(90deg,${T.orange},${T.pink})`}}/>
  </div></Ra></Giua>;
};
const TrichDan: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 820 : 1040) * u; const p = sp(f, fps, 0, {damping: 18, stiffness: 95, mass: 1});
  return <Giua><Ra k={k}><div style={{position: 'relative', ...the(u), padding: `${56 * u}px ${54 * u}px ${36 * u}px`, transform: `perspective(${1400 * u}px) rotateY(${(1 - p) * 75}deg)`, opacity: Math.min(1, p * 2)}}>
    <div style={{position: 'absolute', left: 40 * u, top: -48 * u, width: 96 * u, height: 96 * u, borderRadius: '50%', background: T.pink, display: 'grid', placeItems: 'center',
      fontSize: 110 * u, fontWeight: 900, color: T.dark, lineHeight: 1, paddingTop: 44 * u, transform: `scale(${sp(f, fps, .25, NAY)})`}}>“</div>
    {nd.dong1 && <Txt t={nd.dong1} s={64 * u} w={mw} n={3} lh={1.14} st={{fontWeight: 800, color: T.white}}/>}
    {nd.dong2 && <div style={{marginTop: 10 * u, opacity: ez(t, .4, .8)}}><Txt t={nd.dong2} s={64 * u} w={mw} n={2} st={{fontWeight: 900, color: T.pink}}/></div>}
    <div style={{marginTop: 22 * u}}><Song u={u} w={mw * .7} h={44} t={t} p={ez(t, .3, 1.6)} c={T.coral}/></div>
  </div></Ra></Giua>;
};
const TuKhoa: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 760 : 980) * u; const p = sp(f, fps, 0);
  const lx = interpolate(t, [.15, .9], [1, 0], {...cl, easing: T.ease}); const L = 130 * u;
  return <Giua><Ra k={k}><div style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 26 * u, ...the(u), borderRadius: 999, padding: `${18 * u}px ${54 * u}px ${18 * u}px ${22 * u}px`,
    transform: `perspective(${1200 * u}px) rotateY(${(1 - p) * -40}deg) scale(${.7 + .3 * p})`, opacity: Math.min(1, p * 2)}}>
    <div style={{width: L, height: L, flex: 'none', transform: `translateX(${lx * mw * .8}px) rotate(${lx * 30}deg)`, position: 'relative'}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: '50%', border: `${9 * u}px solid ${T.pink}`, background: '#3D1832EE', display: 'grid', placeItems: 'center'}}>
        <Icon k={nd.icon || 'star'} s={L * .48} c={T.yellow}/></div>
      <div style={{position: 'absolute', width: 14 * u, height: 54 * u, background: T.pink, right: -14 * u, bottom: -36 * u, transform: 'rotate(-42deg)', borderRadius: 10 * u}}/></div>
    <Da p={ez(t, .6, 1.1)} u={u} c={T.pink} dam={.35}><Txt t={nd.chu} s={76 * u} w={mw} n={2} lh={1.06} st={{fontWeight: 900, color: T.white, textTransform: 'uppercase'}}/></Da>
  </div></Ra></Giua>;
};
const TheIcon: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 820 : 980) * u; const pi = sp(f, fps, 0, NAY);
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <div style={{width: 170 * u, height: 170 * u, borderRadius: 40 * u, background: `linear-gradient(145deg,${T.pink},${T.orange})`, display: 'grid', placeItems: 'center',
      boxShadow: `0 ${16 * u}px ${40 * u}px ${T.pink}55`, transform: `perspective(${700 * u}px) rotateY(${(1 - pi) * 180}deg) translateY(${Math.sin(t * 3) * 6 * u}px)`, zIndex: 2}}>
      <Icon k={nd.icon} s={110 * u} c={T.white} sw={4}/></div>
    <div style={{...the(u), marginTop: -40 * u, padding: `${60 * u}px ${50 * u}px ${30 * u}px`, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center',
      opacity: ez(t, .15, .45), transform: `translateY(${(1 - ez(t, .15, .6)) * -40 * u}px)`}}>
      {nd.dong1 && <Txt t={nd.dong1} s={42 * u} w={mw} n={2} st={{fontWeight: 700, color: T.muted, textAlign: 'center'}}/>}
      <Txt t={nd.dong2} s={86 * u} w={mw} n={2} lh={1.05} st={{fontWeight: 900, color: T.yellow, textAlign: 'center'}}/></div>
  </div></Ra></Giua>;
};
const DauMoc: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 760 : 960) * u; const p = sp(f, fps, 0, {damping: 9, stiffness: 160, mass: .8});
  return <Giua><Ra k={k}><div style={{transform: `rotate(${nd.xoay ?? -6}deg) perspective(${800 * u}px) translateY(${(1 - p) * -300 * u}px) rotateX(${(1 - p) * -70}deg)`, opacity: Math.min(1, p * 2)}}>
    <div style={{border: `${7 * u}px solid ${T.coral}`, borderRadius: 30 * u, padding: 9 * u, background: '#170711D9'}}>
      <div style={{border: `${3 * u}px dashed ${T.coral}AA`, borderRadius: 22 * u, padding: `${18 * u}px ${40 * u}px`, display: 'flex', alignItems: 'center', gap: 24 * u}}>
        <div style={{width: 74 * u, height: 74 * u, flex: 'none', borderRadius: '50%', background: T.coral, display: 'grid', placeItems: 'center', color: T.dark, fontWeight: 900, fontSize: 56 * u}}>!</div>
        <Txt t={nd.chu} s={92 * u} w={mw} n={2} lh={1.02} st={{fontWeight: 900, color: T.coral, textTransform: 'uppercase'}}/></div></div>
  </div></Ra></Giua>;
};
const CanhBao: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 700 : 940) * u; const p = sp(f, fps, 0);
  const rung = t < .6 ? Math.sin(t * 70) * 14 * u * (1 - t / .6) : 0;
  return <Giua><Ra k={k}><div style={{...the(u, T.red), display: 'flex', alignItems: 'center', gap: 30 * u, padding: `${26 * u}px ${46 * u}px ${26 * u}px ${30 * u}px`,
    transform: `translateX(${rung}px) perspective(${1000 * u}px) rotateX(${(1 - p) * 70}deg)`, opacity: Math.min(1, p * 2), boxShadow: `0 0 ${50 * u}px ${T.red}44`}}>
    <div style={{position: 'relative', width: 120 * u, height: 120 * u, flex: 'none', display: 'grid', placeItems: 'center'}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: T.red + '33', transform: `scale(${1 + .2 * Math.sin(t * 8)})`}}/>
      <div style={{width: 92 * u, height: 92 * u, borderRadius: '50%', background: T.red, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 66 * u, color: T.dark}}>!</div></div>
    <div><Nhan t="CẢNH BÁO" u={u} c={T.red} s={26} toi/>
      <div style={{marginTop: 10 * u}}><Txt t={nd.chu} s={70 * u} w={mw} n={2} lh={1.08} st={{fontWeight: 900, color: T.white}}/></div>
      <div style={{marginTop: 8 * u}}><Song u={u} w={mw * .5} h={28} t={t * 2} c={T.red}/></div></div>
  </div></Ra></Giua>;
};
const TenChucDanh: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 700 : 860) * u; const p = sp(f, fps, 0);
  const tat = String(nd.ten).split(/\s+/).filter(Boolean).slice(-2).map((x) => x[0]).join('').toUpperCase();
  return <Giua><Ra k={k}><div style={{display: 'flex', alignItems: 'center', gap: 24 * u, ...the(u), borderRadius: 999, padding: `${16 * u}px ${48 * u}px ${16 * u}px ${16 * u}px`,
    transform: `perspective(${1200 * u}px) translateX(${(1 - p) * -220 * u}px) rotateY(${(1 - p) * 40}deg)`, opacity: Math.min(1, p * 2)}}>
    <div style={{width: 120 * u, height: 120 * u, flex: 'none', borderRadius: '50%', background: `conic-gradient(from ${t * 120}deg,${T.pink},${T.orange},${T.purple},${T.pink})`, padding: 6 * u}}>
      <div style={{width: '100%', height: '100%', borderRadius: '50%', background: T.ink, display: 'grid', placeItems: 'center', fontSize: 44 * u, fontWeight: 900, color: T.white}}>{tat}</div></div>
    <div><Txt t={nd.ten} s={62 * u} w={mw} st={{fontWeight: 900, color: T.white}}/>
      {nd.chuc_danh && <div style={{marginTop: 8 * u, opacity: ez(t, .3, .6)}}><Nhan t={nd.chuc_danh} u={u} c={T.orange} s={32} toi w={mw / u}/></div>}</div>
  </div></Ra></Giua>;
};
const MuiTen: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const hg = nd.huong || 'xuong'; const ngang = hg === 'trai' || hg === 'phai';
  const rot = {xuong: 0, len: 180, trai: 90, phai: -90}[hg as 'xuong'] ?? 0; const dr = ez(t, .2, .8); const p = sp(f, fps, 0);
  const nh = Math.sin(t * 6) * 10 * u;
  const ar = <div style={{width: 150 * u, height: 190 * u, transform: `rotate(${rot}deg) translateY(${nh}px)`}}>
    <svg viewBox="0 0 100 130" width="100%" height="100%"><path d="M30 6 C80 30 84 70 52 112" fill="none" stroke={T.pink} strokeWidth="11" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - dr}/>
      <path d="M30 98 L52 116 L72 92" fill="none" stroke={T.pink} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" opacity={ez(t, .7, .9)}/></svg></div>;
  const nhan = <div style={{...the(u, T.pink), borderRadius: 20 * u, padding: `${16 * u}px ${36 * u}px`, transform: `scale(${p})`}}>
    <Txt t={nd.chu} s={62 * u} w={(doc ? 760 : 860) * u} n={2} st={{fontWeight: 900, color: T.white, textAlign: 'center'}}/></div>;
  const truoc = hg === 'len' || hg === 'trai';
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center', gap: 6 * u}}>{truoc ? <>{ar}{nhan}</> : <>{nhan}{ar}</>}</div></Ra></Giua>;
};
const BongThoai: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const phai = nd.duoi !== 'trai'; const mw = (doc ? 780 : 900) * u; const p = sp(f, fps, 0, NAY);
  return <Giua><Ra k={k}><div style={{position: 'relative', transform: `scale(${p}) rotate(${(1 - p) * (phai ? 12 : -12)}deg)`, transformOrigin: phai ? '80% 120%' : '20% 120%'}}>
    <div style={{background: `linear-gradient(135deg,${T.pink},${T.coral})`, borderRadius: 44 * u, padding: `${30 * u}px ${52 * u}px`, boxShadow: `0 ${18 * u}px ${44 * u}px #0008`}}>
      <Txt t={nd.chu} s={64 * u} w={mw} n={3} st={{fontWeight: 900, color: T.white, textAlign: 'center'}}/></div>
    <svg width={80 * u} height={70 * u} viewBox="0 0 80 70" style={{position: 'absolute', bottom: -60 * u, [phai ? 'right' : 'left']: 80 * u, transform: phai ? 'none' : 'scaleX(-1)'} as any}>
      <path d="M0 0 H60 C58 30 66 52 80 68 C50 62 24 40 0 0Z" fill={T.coral}/></svg>
  </div></Ra></Giua>;
};
const ThongBao: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const Wc = (doc ? 920 : 900) * u; const tw = Wc - 190 * u; const p = sp(f, fps, 0, {damping: 15, stiffness: 120, mass: .9});
  const app = String(nd.ung_dung || 'Tin nhắn');
  return <Giua><Ra k={k}><div style={{width: Wc, background: T.cream, borderRadius: 34 * u, padding: `${24 * u}px ${28 * u}px`, display: 'flex', gap: 24 * u, boxShadow: `0 ${20 * u}px ${50 * u}px #000A`,
    transform: `perspective(${1200 * u}px) translateY(${(1 - p) * -240 * u}px) rotateX(${(1 - p) * -40}deg)`, opacity: Math.min(1, p * 2)}}>
    <div style={{width: 100 * u, height: 100 * u, flex: 'none', borderRadius: 26 * u, background: `linear-gradient(145deg,${T.pink},${T.orange})`, display: 'grid', placeItems: 'center',
      fontSize: 50 * u, fontWeight: 900, color: T.white}}>{app.trim().charAt(0).toUpperCase()}</div>
    <div style={{flex: 1}}>
      <div style={{fontSize: 26 * u, color: '#8A6F7F', fontWeight: 700}}>{app} · bây giờ</div>
      {nd.tieu_de && <Txt t={nd.tieu_de} s={46 * u} w={tw} st={{fontWeight: 800, color: T.ink, marginTop: 4 * u}}/>}
      {nd.noi_dung && <div style={{marginTop: 4 * u}}><Da p={ez(t, .7, 1.2)} u={u} c={T.pink} dam={.18}><Txt t={nd.noi_dung} s={38 * u} w={tw - 32 * u} n={3} lh={1.25} st={{fontWeight: 600, color: '#4A2F40'}}/></Da></div>}
    </div></div></Ra></Giua>;
};
const GoChu: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc, dur} = k; const mw = (doc ? 820 : 1060) * u; const chu = String(nd.chu || ''); const p = sp(f, fps, 0);
  const het = Math.max(.9, Math.min(dur * .62, .5 + chu.length * .045)); const n = Math.round(interpolate(t, [.3, het], [0, chu.length], cl));
  const caret = <span style={{display: 'inline-block', width: 0, position: 'relative'}}><span style={{position: 'absolute', left: 3 * u, top: '.08em', width: 6 * u, height: '1.05em', borderRadius: 3 * u,
    background: T.pink, opacity: Math.floor(t * 3) % 2 ? .25 : 1}}/></span>;
  return <Giua><Ra k={k}><div style={{background: T.cream, borderRadius: 18 * u, padding: `${30 * u}px ${40 * u}px`, boxShadow: `0 ${16 * u}px ${40 * u}px #000A`, borderLeft: `${10 * u}px solid ${T.pink}`,
    transform: `perspective(${1100 * u}px) rotateX(${(1 - p) * -80}deg)`, transformOrigin: '50% 0', opacity: Math.min(1, p * 2)}}>
    <div style={{display: 'flex', gap: 10 * u, marginBottom: 14 * u}}>{[0, 1, 2].map((i) => <div key={i} style={{height: 8 * u, width: (90 - i * 22) * u, borderRadius: 4 * u, background: '#E7CFDB'}}/>)}</div>
    <Txt t={chu} s={56 * u} w={mw} n={3} lh={1.24} show={n} caret={caret} st={{fontWeight: 700, color: T.ink}}/>
  </div></Ra></Giua>;
};
const EmojiNoi: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps} = k; const S = Math.max(200, Math.min(380, Number(nd.co) || 260)) * u; const p = sp(f, fps, 0, NAY);
  return <Giua><Ra k={k}><div style={{position: 'relative', width: S * 1.6, height: S * 1.6, display: 'grid', placeItems: 'center'}}>
    {Array.from({length: 10}, (_, i) => { const a = i * 36 * Math.PI / 180; const r = S * (.55 + .32 * ez(t, .15, .6)); const o = 1 - io(t, .45, .9);
      return <div key={i} style={{position: 'absolute', left: '50%', top: '50%', width: 16 * u, height: 40 * u, borderRadius: 8 * u, background: i % 2 ? T.yellow : T.pink, opacity: o,
        transform: `translate(-50%,-50%) translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${i * 36 + 90}deg)`}}/>; })}
    <div style={{width: S, height: S, borderRadius: S * .26, background: `linear-gradient(145deg,${T.pink},${T.orange})`, display: 'grid', placeItems: 'center', boxShadow: `0 ${24 * u}px ${60 * u}px ${T.pink}55`,
      transform: `perspective(${900 * u}px) scale(${p}) rotateX(${Math.sin(t * 2.4) * 12}deg) rotateY(${Math.cos(t * 2) * 16}deg) translateY(${Math.sin(t * 3) * 8 * u}px)`}}>
      <Icon k={nd.icon} s={S * .62} c={T.white} sw={4.2}/></div>
  </div></Ra></Giua>;
};
const NutCta: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 740 : 880) * u; const p = sp(f, fps, 0, NAY);
  const bam = 1.0; const nhan = t > bam && t < bam + .16 ? .94 : 1; const g = .5 + .5 * Math.sin(t * 5);
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 * u}}>
    <div style={{position: 'relative', transform: `perspective(${900 * u}px) rotateY(${(1 - p) * 60}deg) scale(${p * nhan})`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 24 * u, padding: `${28 * u}px ${46 * u}px`, borderRadius: 22 * u, background: `linear-gradient(120deg,${T.orange},${T.yellow})`,
        boxShadow: `0 0 ${(30 + 30 * g) * u}px ${T.orange}88, 0 ${14 * u}px ${30 * u}px #0008`}}>
        <Txt t={nd.chu} s={60 * u} w={mw} n={2} st={{fontWeight: 900, color: T.dark, textAlign: 'center'}}/>
        <div style={{width: 64 * u, height: 64 * u, flex: 'none', borderRadius: '50%', background: T.dark, display: 'grid', placeItems: 'center', transform: `translateX(${Math.sin(t * 6) * 5 * u}px)`}}>
          <svg width={34 * u} height={34 * u} viewBox="0 0 40 40"><path d="M8 20H32M22 10l10 10-10 10" fill="none" stroke={T.yellow} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg></div></div>
    </div>
    {nd.phu && <div style={{opacity: ez(t, .4, .8)}}><Nhan t={nd.phu} u={u} c={T.yellow} s={38} toi/></div>}
  </div></Ra></Giua>;
};
const TheAnh: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc, dur} = k; const Wf = (doc ? 900 : 960) * u, Hf = Wf * (doc ? .68 : .56); const p = sp(f, fps, 0, {damping: 17, stiffness: 90, mass: 1});
  const lo = (top: boolean) => <div style={{width: Wf + 32 * u, height: 34 * u, overflow: 'hidden', [top ? 'marginBottom' : 'marginTop']: 4 * u} as any}><div style={{display: 'flex', gap: 18 * u, padding: `${8 * u}px ${14 * u}px`, transform: `translateX(${-((t * 60 * u) % (40 * u))}px)`}}>
    {Array.from({length: 30}, (_, i) => <div key={i} style={{width: 22 * u, height: 18 * u, borderRadius: 4 * u, background: T.cream, opacity: .85, flex: 'none'}}/>)}</div></div>;
  return <Giua><Ra k={k}><div style={{background: '#080408', borderRadius: 16 * u, overflow: 'hidden', boxShadow: `0 ${20 * u}px ${50 * u}px #000A`,
    transform: `perspective(${1500 * u}px) translateX(${(1 - p) * 500 * u}px) rotateY(${(1 - p) * -35}deg)`, opacity: Math.min(1, p * 2)}}>
    {lo(true)}
    <div style={{width: Wf, height: Hf, margin: `0 ${16 * u}px`, overflow: 'hidden', borderRadius: 8 * u, position: 'relative', background: 'linear-gradient(170deg,#7B2E60,#211126)'}}>
      {nd.anh ? <Img src={nd.anh} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.06 - .06 * t / dur})`}}/>
        : <svg width="100%" height="100%" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice"><circle cx="600" cy="120" r="56" fill={T.orange}/><path d="M0 450L260 170 460 400 620 240 800 450Z" fill="#6A416A"/><path d="M0 450L260 170 330 450Z" fill="#AB7098"/></svg>}
      {nd.chu && <div style={{position: 'absolute', left: 20 * u, bottom: 20 * u, right: 20 * u, display: 'flex'}}><div style={{background: '#170711D9', borderRadius: 12 * u, padding: `${10 * u}px ${20 * u}px`}}>
        <Txt t={nd.chu} s={38 * u} w={Wf - 90 * u} st={{fontWeight: 800, color: T.white}}/></div></div>}
    </div>
    {lo(false)}
  </div></Ra></Giua>;
};
const ChuSauNguoi: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 1040 : 1800) * u;
  const dong = (txt: string, d: number, s: number, grad: boolean) => { const p = sp(f, fps, d, {damping: 15, stiffness: 90, mass: 1});
    return <div style={{transform: `scale(${1.5 - .5 * p})`, opacity: Math.min(1, p * 1.5), filter: `blur(${(1 - p) * 16 * u}px)`}}>
      <Txt t={txt} s={s} w={mw} lh={1} st={{fontWeight: 900, textAlign: 'center', textTransform: 'uppercase', letterSpacing: '-.02em',
        ...(grad ? {background: `linear-gradient(90deg,${T.orange},${T.pink})`, WebkitBackgroundClip: 'text', color: 'transparent'} : {color: T.white})}}/></div>; };
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    {nd.dong1 && dong(nd.dong1, 0, (doc ? 300 : 340) * u, false)}{nd.dong2 && dong(nd.dong2, .14, (doc ? 220 : 250) * u, true)}</div></Ra></Giua>;
};

// ================= CẢNH TOÀN MÀN / BẢN GỌN TRÊN B-ROLL =================
type B = K & {bw: number; bh: number; full: boolean};
const San: React.FC<{k: K; full: boolean; children: (b: B) => React.ReactNode}> = ({k, full, children}) => {
  const {W, H, doc} = k; const u0 = k.u;
  if (full) {
    const mx = (doc ? 70 : 120) * u0, top = (doc ? 220 : 90) * u0, bot = (doc ? 360 : 110) * u0;
    const b: B = {...k, u: u0 * (doc ? 1 : 1.18), bw: W - 2 * mx, bh: H - top - bot, full};
    return <AbsoluteFill><Background/><div style={{position: 'absolute', left: mx, top, width: b.bw, height: b.bh}}><Ra k={k} style={{width: '100%', height: '100%'}}>{children(b)}</Ra></div><Finish/></AbsoluteFill>;
  }
  const u = u0 * (doc ? .74 : .62); const pad = 32 * u;
  const bw = (doc ? 960 : 1180) * u0 - 2 * pad, bh = (doc ? 640 : 470) * u0 - 2 * pad; const p = sp(k.f, k.fps, 0);
  return <Giua><Ra k={k}><div style={{...the(u0), padding: pad, width: bw, height: bh, boxSizing: 'content-box', transform: `translateY(${(1 - p) * 60 * u0}px) scale(${.92 + .08 * p})`, opacity: Math.min(1, p * 2)}}>
    {children({...k, u, bw, bh, full})}</div></Ra></Giua>;
};
const Dau: React.FC<{b: B; td?: string; nhan?: string}> = ({b, td, nhan}) => {
  const {u, t} = b; if (!td && !nhan) return null;
  return <div style={{marginBottom: 28 * u, opacity: ez(t, 0, .35)}}>{nhan && <div style={{marginBottom: 12 * u}}><Nhan t={nhan} u={u}/></div>}
    {td && <Txt t={td} s={66 * u} w={b.bw} n={2} lh={1.08} st={{fontWeight: 900, color: T.white}}/>}
    <div style={{height: 7 * u, borderRadius: 4 * u, width: 160 * u * ez(t, .15, .6), background: T.pink, marginTop: 14 * u}}/></div>;
};
const caoDau = (b: B, td?: string) => (td ? 66 * b.u * 1.1 + 50 * b.u : 0);
const Tick: React.FC<{u: number; s: number; p: number; c?: string}> = ({u, s, p, c = T.green}) =>
  <div style={{width: s, height: s, flex: 'none', borderRadius: '50%', background: c, display: 'grid', placeItems: 'center', transform: `scale(${p})`}}>
    <svg width={s * .6} height={s * .6} viewBox="0 0 64 64"><path d={ICN.check} fill="none" stroke={T.dark} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></svg></div>;

// thẻ việc: thẻ bo tròn rơi xuống (lật trục X), chấm số hồng, xong thì dấu ✓ xanh bật lên
const TheViec: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length;
  const cot = Math.max(1, Math.min(n, nd.cot || (doc ? (n >= 4 ? 2 : 1) : (n === 4 ? 2 : Math.min(3, n))))); const hang = Math.ceil(n / cot);
  const g = 26 * u; const tw = (bw - g * (cot - 1)) / cot; const th = Math.min((bh - caoDau(b, nd.tieu_de) - g * (hang - 1)) / hang, (doc ? 340 : 280) * u);
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}><Dau b={b} td={nd.tieu_de}/>
    <div style={{display: 'flex', flexWrap: 'wrap', gap: g, justifyContent: 'center'}}>{ds.map((m, i) => {
      const d = m.tu ?? .2 + i * .22; const p = sp(f, fps, d, {damping: 13, stiffness: 120, mass: .8}); const x = sp(f, fps, d + .55, NAY);
      return <div key={i} style={{width: tw, height: th, ...the(u, x > .5 ? T.green + 'AA' : T.line), padding: `${26 * u}px ${30 * u}px`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        transform: `perspective(${1100 * u}px) translateY(${(1 - p) * -120 * u}px) rotateX(${(1 - p) * 80}deg)`, transformOrigin: '50% 0', opacity: Math.min(1, p * 2)}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div style={{width: 58 * u, height: 58 * u, borderRadius: '50%', background: T.pink + '33', border: `${2 * u}px solid ${T.pink}`, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 28 * u, color: T.pink}}>{i + 1}</div>
          <Tick u={u} s={58 * u} p={x}/></div>
        <Txt t={m.chu} s={46 * u} w={tw - 60 * u} n={2} st={{fontWeight: 800, color: T.white}}/></div>;
    })}</div></div>;
};
// checklist: mỗi mục một thanh tiến trình chạy đầy rồi hiện ✓ (đọc từng lớp)
const Checklist: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length;
  const pw = Math.min(bw, (doc ? 940 : 1260) * u); const doi = nd.doi_tu != null && t >= nd.doi_tu; const td = doi ? nd.tieu_de_sau : nd.tieu_de;
  const rh = Math.min(150 * u, (bh - (td ? 150 * u : 0)) / n); const lw = doc ? pw : pw * .5;
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center'}}>
    <div style={{width: pw}}>{td && <div style={{marginBottom: 26 * u, display: 'flex', alignItems: 'center', gap: 20 * u}}>
      <Txt t={td} s={64 * u} w={pw - 140 * u} n={2} st={{fontWeight: 900, color: doi ? T.green : T.white}}/>{doi && <Tick u={u} s={64 * u} p={sp(f, fps, nd.doi_tu, NAY)}/>}</div>}
      {ds.map((m, i) => {
        const d = m.tu ?? .3 + i * .4; const a = ez(t, d - .3, d + .3); const xong = a >= .99; const pv = sp(f, fps, d - .4);
        const thanh = <div style={{flex: 1, height: 20 * u, borderRadius: 20 * u, background: T.line, overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${a * 100}%`, background: xong ? T.green : T.pink, borderRadius: 20 * u}}/></div>;
        return <div key={i} style={{minHeight: rh, display: 'flex', flexDirection: doc ? 'column' : 'row', alignItems: doc ? 'stretch' : 'center', justifyContent: 'center', gap: (doc ? 10 : 26) * u,
          opacity: Math.min(1, pv * 2), transform: `translateY(${(1 - pv) * 40 * u}px)`}}>
          <Txt t={m.chu} s={48 * u} w={lw - 20 * u} n={2} st={{fontWeight: 800, color: T.white}}/>
          <div style={{display: 'flex', alignItems: 'center', gap: 18 * u, flex: doc ? undefined : 1}}>{thanh}
            <div style={{width: 76 * u, textAlign: 'right', fontWeight: 900, fontSize: 32 * u, color: xong ? T.green : T.muted}}>{xong ? '✓' : `${Math.floor(a * 100)}%`}</div></div></div>;
      })}</div></div>;
};
// nhóm: sân khấu có rèm kéo ra, đèn chiếu, các vai đứng thành hàng
const TheNhom: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length; const v = ez(t, .1, .9);
  const cot = doc ? (n > 3 ? 2 : 1) : Math.min(n, 4); const hang = Math.ceil(n / cot); const g = 22 * u;
  const head = 230 * u; const iw = (bw - 120 * u - g * (cot - 1)) / cot; const ih = Math.min(doc ? 190 * u : 260 * u, (bh - head - 60 * u - g * (hang - 1)) / hang);
  const rem = <div style={{position: 'absolute', top: 0, bottom: 0, width: bw * .2, background: 'repeating-linear-gradient(90deg,#531333,#7D1C4B 18px,#3B0D26 35px)'}}/>;
  return <div style={{position: 'relative', height: '100%', ...the(u), overflow: 'hidden', background: 'radial-gradient(ellipse at 50% 0%,#B36BA640,transparent 65%),linear-gradient(160deg,#2A0D22,#12060F)'}}>
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: `0 ${60 * u}px`}}>
      <div style={{height: head, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: ez(t, .2, .6)}}>
        {nd.nhan && <Nhan t={nd.nhan} u={u} c={T.yellow}/>}
        {nd.tieu_de && <div style={{marginTop: 14 * u}}><Txt t={nd.tieu_de} s={80 * u} w={bw - 160 * u} n={2} lh={1.04} st={{fontWeight: 900, color: T.white, textAlign: 'center'}}/></div>}</div>
      <div style={{display: 'flex', flexWrap: 'wrap', gap: g, justifyContent: 'center', marginTop: 20 * u}}>{ds.map((m, i) => {
        const p = sp(f, fps, m.tu ?? .45 + i * .16, NAY);
        return <div key={i} style={{width: iw, height: ih, borderRadius: 22 * u, background: T.pink + '22', border: `${2 * u}px solid ${T.pink}`, display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 10 * u, padding: 16 * u, transform: `perspective(${900 * u}px) translateY(${(1 - p) * 80 * u}px) rotateY(${(1 - p) * 90}deg)`, opacity: Math.min(1, p * 2)}}>
          <div style={{height: 6 * u, width: iw * .5, background: T.line, borderRadius: 3 * u}}/>
          <Txt t={m.chu} s={44 * u} w={iw - 40 * u} n={2} st={{fontWeight: 800, color: T.white, textAlign: 'center'}}/></div>;
      })}</div></div>
    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, transform: `translateX(${-v * bw * .2}px)`}}>{rem}</div>
    <div style={{position: 'absolute', right: bw * .2, top: 0, bottom: 0, transform: `translateX(${v * bw * .2}px)`}}>{rem}</div>
  </div>;
};
// dòng thời gian: dải phim, mỗi mốc một khung hình, sóng âm chạy bên dưới
const DongThoiGian: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.moc || []; const n = Math.max(1, ds.length); const doc2 = doc || bh > bw;
  const dl = ds.map((m, i) => m.tu ?? .3 + i * .38); for (let i = 1; i < n; i++) dl[i] = Math.max(dl[i], dl[i - 1] + .05);
  const lo = (dir: 'row' | 'column') => <div style={{display: 'flex', flexDirection: dir, gap: 16 * u, padding: 10 * u, overflow: 'hidden', flex: 'none',
    [dir === 'row' ? 'height' : 'width']: 40 * u, [dir === 'row' ? 'width' : 'height']: '100%'} as any}>
    {Array.from({length: 40}, (_, i) => <div key={i} style={{flex: 'none', width: 24 * u, height: 20 * u, borderRadius: 4 * u, background: '#FFF7FA22'}}/>)}</div>;
  const khung = (m: any, i: number) => { const on = ez(t, dl[i] - .1, dl[i] + .25); const p = sp(f, fps, dl[i] - .2, NAY);
    return <div key={i} style={{flex: 1, minWidth: 0, minHeight: 0, borderRadius: 10 * u, border: `${2 * u}px solid ${on > .5 ? T.pink : T.line}`, background: on > .5 ? `linear-gradient(145deg,${T.pink}44,${T.dark})` : '#170711',
      display: 'flex', flexDirection: 'column', alignItems: doc2 ? 'flex-start' : 'center', justifyContent: 'center', gap: 8 * u, padding: `${14 * u}px ${20 * u}px`, transform: `scale(${.85 + .15 * p})`, opacity: .35 + .65 * on}}>
      <div style={{fontWeight: 900, fontSize: 34 * u, color: on > .5 ? T.yellow : T.muted}}>{m.nhan || String(i + 1).padStart(2, '0')}</div>
      <Txt t={m.chu} s={46 * u} w={doc2 ? bw - 160 * u : (bw - 80 * u) / n - 50 * u} n={2} st={{fontWeight: 800, color: T.white, textAlign: doc2 ? 'left' : 'center'}}/></div>; };
  const tong = n > 1 ? interpolate(t, dl, dl.map((_, i) => (i + 1) / n), cl) : ez(t, .2, 1);
  const ph = sp(f, fps, 0);
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column'}}><Dau b={b} td={nd.tieu_de}/>
    <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', transform: `perspective(${1500 * u}px) rotateY(${(1 - ph) * (doc2 ? 0 : -25)}deg) rotateX(${(1 - ph) * (doc2 ? 25 : 0)}deg)`}}>
      <div style={{background: '#080408', borderRadius: 18 * u, display: 'flex', flexDirection: doc2 ? 'row' : 'column', height: doc2 ? '100%' : Math.min(bh * .6, 420 * u)}}>
        {lo(doc2 ? 'column' : 'row')}
        <div style={{flex: 1, display: 'flex', flexDirection: doc2 ? 'column' : 'row', gap: 12 * u, padding: 6 * u}}>{ds.map(khung)}</div>
        {lo(doc2 ? 'column' : 'row')}</div>
      {!doc2 && <div style={{marginTop: 24 * u}}><Song u={u} w={bw} h={70} t={t} p={tong} c={T.green} n={90}/></div>}
    </div></div>;
};
// bước: bảng clapper đóng lại rồi lộ tiêu đề chương
const Buoc: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, bw, bh} = b; const v = sp(f, fps, 0, {damping: 12, stiffness: 120, mass: .8});
  const so = String(nd.so ?? 1); const so2 = /^\d$/.test(so) ? '0' + so : so; const Wc = Math.min(bw, 1200 * u), hc = Math.min(bh * .62, 460 * u); const hep = Wc < 1100 * u; const tw = hep ? Wc - 110 * u : Wc - 480 * u; // khung hẹp (dọc): số ở trên, chữ ở dưới
  const dong = sp(f, fps, .35, NAY);
  return <div style={{height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{width: Wc, transform: `scale(${.75 + .25 * v})`, opacity: Math.min(1, v * 2)}}>
      <div style={{height: 90 * u, background: `repeating-linear-gradient(135deg,${T.cream} 0 ${36 * u}px,#271222 ${36 * u}px ${72 * u}px)`, borderRadius: `${18 * u}px ${18 * u}px 0 0`,
        border: `${3 * u}px solid ${T.pink}`, transform: `rotate(${-24 * (1 - dong)}deg)`, transformOrigin: 'left bottom'}}/>
      <div style={{...the(u), borderRadius: `0 0 ${26 * u}px ${26 * u}px`, minHeight: hc, padding: `${40 * u}px ${50 * u}px`, display: 'flex', flexDirection: hep ? 'column' : 'row', alignItems: hep ? 'flex-start' : 'center', gap: (hep ? 10 : 44) * u}}>
        <div style={{fontWeight: 900, fontSize: hep ? 200 * u : Math.min(hc * .6, 260 * u), color: T.pink, lineHeight: 1, opacity: ez(t, .4, .7)}}>{so2}</div>
        <div style={{flex: 1, minWidth: 0, width: hep ? tw : undefined}}><Nhan t={`BƯỚC ${so2}`} u={u}/>
          <div style={{marginTop: 18 * u, opacity: ez(t, .5, .85), transform: `translateX(${(1 - ez(t, .5, .95)) * 60 * u}px)`}}>
            <Txt t={nd.tieu_de} s={84 * u} w={tw} n={hep ? 3 : 2} lh={1.05} st={{fontWeight: 900, color: T.white}}/></div>
          {nd.phu && <div style={{marginTop: 12 * u, opacity: ez(t, .65, 1)}}><Txt t={nd.phu} s={42 * u} w={tw} n={2} st={{fontWeight: 700, color: T.muted}}/></div>}
          <div style={{marginTop: 22 * u, height: 4 * u, background: T.line}}><div style={{height: '100%', width: `${ez(t, .6, 2) * 100}%`, background: T.pink}}/></div></div>
      </div></div></div>;
};
// sơ đồ nhánh: cây ý nghĩa — ô gốc một bên, các nhánh xếp cột, đường cong có mũi tên
const SoDoNhanh: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.nhanh || []; const n = Math.max(1, ds.length); const doc2 = doc || bh > bw * .9;
  const R = 220 * u; const pg = sp(f, fps, 0, NAY);
  const goc = doc2 ? [bw / 2, R / 2 + 10 * u] : [R / 2 + 20 * u, bh / 2];
  const cot = doc2 && n > 3 ? 2 : 1; const hang = Math.ceil(n / cot);
  const nw = doc2 ? (bw - 30 * u * (cot - 1)) / cot : bw * .5; const vung0 = doc2 ? R + 140 * u : 0; const vh = doc2 ? bh - vung0 : bh;
  const nh = Math.min(130 * u, (vh - 20 * u * (hang - 1)) / hang);
  const pts = ds.map((_, i) => { const c = i % cot, r = Math.floor(i / cot); const y = vung0 + (vh - (hang * nh + (hang - 1) * 20 * u)) / 2 + r * (nh + 20 * u) + nh / 2;
    return doc2 ? [c * (nw + 30 * u) + nw / 2, y] : [bw - nw / 2, (bh - (n * nh + (n - 1) * 20 * u)) / 2 + i * (nh + 20 * u) + nh / 2]; });
  return <div style={{position: 'relative', width: bw, height: bh}}>
    <svg width={bw} height={bh} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs><marker id="mui" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill={T.pink}/></marker></defs>
      {pts.map(([x, y], i) => { const dr = ez(t, .35 + i * .14, .95 + i * .14); const x0 = goc[0] + (doc2 ? 0 : R / 2), y0 = goc[1] + (doc2 ? R / 2 : 0);
        const x1 = doc2 ? x : x - nw / 2 - 10 * u, y1 = doc2 ? y - nh / 2 - 10 * u : y;
        const d = doc2 ? `M${x0} ${y0} C${x0} ${(y0 + y1) / 2} ${x1} ${(y0 + y1) / 2} ${x1} ${y1}` : `M${x0} ${y0} C${(x0 + x1) / 2} ${y0} ${(x0 + x1) / 2} ${y1} ${x1} ${y1}`;
        return <path key={i} d={d} fill="none" stroke={T.pink} strokeWidth={4 * u} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - dr} markerEnd={dr > .95 ? 'url(#mui)' : undefined}/>; })}</svg>
    <div style={{position: 'absolute', left: goc[0] - R / 2, top: goc[1] - R / 2, width: R, height: R, borderRadius: 50 * u, background: `linear-gradient(145deg,${T.pink},${T.purple})`, display: 'grid', placeItems: 'center',
      transform: `perspective(${800 * u}px) rotateY(${(1 - pg) * 180}deg)`, boxShadow: `0 0 ${50 * u}px ${T.pink}55`}}><Icon k={nd.icon || 'cube'} s={R * .55} c={T.white} sw={4}/></div>
    {ds.map((m, i) => { const [x, y] = pts[i]; const p = sp(f, fps, .7 + i * .14, NAY);
      return <div key={i} style={{position: 'absolute', left: x - nw / 2, top: y - nh / 2, width: nw, height: nh, borderRadius: 18 * u, border: `${2 * u}px solid ${T.pink}88`, background: '#2A0D22F0',
        display: 'flex', alignItems: 'center', gap: 18 * u, padding: `0 ${24 * u}px`, transform: `translateX(${(1 - p) * 60 * u}px)`, opacity: Math.min(1, p * 2)}}>
        <div style={{width: 14 * u, height: nh * .5, borderRadius: 7 * u, background: [T.pink, T.orange, T.green, T.purple, T.yellow, T.blue][i % 6], flex: 'none'}}/>
        <Txt t={m.chu} s={46 * u} w={nw - 80 * u} n={2} st={{fontWeight: 800, color: T.white}}/></div>; })}
  </div>;
};
// đếm số: đồng hồ nhịp bán nguyệt, kim quay theo số
const DemSo: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh, dur} = b; const ngang = !doc && bw > bh * 1.2;
  const a = Number(nd.tu_so ?? 0), z = Number(nd.den_so ?? 0); const p = interpolate(t, [.25, Math.min(dur * .7, 1.9)], [0, 1], {...cl, easing: T.ease}); const v = a + (z - a) * p;
  const pct = String(nd.don_vi || '').trim() === '%' ? Math.max(0, Math.min(1, z / 100)) : 1; const G = (ngang ? 680 : 760) * u * (b.full ? 1 : .8);
  const tw = ngang ? bw - G - 100 * u : bw;
  return <div style={{height: '100%', display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: 60 * u}}>
    <div style={{position: 'relative', width: G, height: G * .62, transform: `perspective(${1000 * u}px) rotateX(${(1 - sp(f, fps, 0)) * 50}deg)`}}>
      <svg width={G} height={G * .62} viewBox="0 0 320 200" style={{position: 'absolute', inset: 0}}>
        <path d="M30 180A130 130 0 0 1 290 180" fill="none" stroke={T.line} strokeWidth="24" strokeLinecap="round"/>
        <path d="M30 180A130 130 0 0 1 290 180" fill="none" stroke={T.pink} strokeWidth="24" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p * pct}/>
        <g transform={`rotate(${-90 + 180 * p * pct} 160 180)`}><path d="M160 180V70" stroke={T.white} strokeWidth="6" strokeLinecap="round"/></g><circle cx="160" cy="180" r="12" fill={T.pink}/></svg>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: G * .14, display: 'flex', justifyContent: 'center', alignItems: 'baseline'}}>
        <div style={{fontWeight: 900, color: T.white, fontVariantNumeric: 'tabular-nums', textShadow: `0 ${6 * u}px ${20 * u}px #000`, lineHeight: 1, whiteSpace: 'nowrap', fontSize: Math.min(G * .2, G * .6 / (Math.max(fmt(z, nd.le || 0).length, fmt(a, nd.le || 0).length) + String(nd.tien_to || '').length) / .62)}}>{`${nd.tien_to || ''}${fmt(v, nd.le || 0)}`}</div>
        {nd.don_vi && <span style={{fontWeight: 900, fontSize: G * .08, color: T.pink, marginLeft: 8 * u}}>{nd.don_vi}</span>}</div></div>
    {nd.nhan && <div style={{width: tw, display: 'flex', justifyContent: ngang ? 'flex-start' : 'center', opacity: ez(t, .5, .9)}}>
      <div style={{background: T.pink, borderRadius: 18 * u, padding: `${22 * u}px ${30 * u}px`}}><Txt t={nd.nhan} s={58 * u} w={tw - 60 * u} n={3} st={{fontWeight: 900, color: T.white, textAlign: ngang ? 'left' : 'center'}}/></div></div>}
  </div>;
};
// so sánh: thẻ trái viền đỏ ×, thẻ phải viền xanh ✓ lật vào, mũi tên chuyển ý ở giữa
const SoSanh: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const doc2 = doc || bh > bw; const tr = nd.trai || {}, ph = nd.phai || {}; const hien = nd.hien_tu ?? .9; const g = 100 * u;
  const nmax = Math.max(1, (tr.muc || []).length, (ph.muc || []).length); const can = 200 * u + nmax * 100 * u; // cao vừa nội dung
  const pw = doc2 ? bw : (bw - g) / 2, phh = Math.min(doc2 ? (bh - g) / 2 : bh, can);
  const khoi = (s: any, ben: number) => { const p = ben ? sp(f, fps, hien, {damping: 14, stiffness: 100, mass: 1}) : sp(f, fps, .05); const c = ben ? T.green : T.red; const ds: string[] = s.muc || [];
    const ih = Math.min(100 * u, (phh - 170 * u) / Math.max(1, ds.length));
    return <div style={{width: pw, height: phh, ...the(u, c + 'AA'), padding: `${28 * u}px ${34 * u}px`, transform: `perspective(${1300 * u}px) rotateY(${(1 - p) * (ben ? -90 : 0)}deg) translateY(${ben ? 0 : (1 - p) * 40 * u}px)`,
      transformOrigin: ben ? '100% 50%' : '50% 50%', opacity: Math.min(1, p * 2)}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16 * u}}><div style={{width: 14 * u, height: 54 * u, borderRadius: 7 * u, background: c, flex: 'none'}}/><Txt t={s.tieu_de || ''} s={54 * u} w={pw - 120 * u} st={{fontWeight: 900, color: T.white}}/></div>
      <div style={{marginTop: 20 * u}}>{ds.map((m, i) => <div key={i} style={{height: ih, display: 'flex', alignItems: 'center', gap: 16 * u, opacity: ez(t, (ben ? hien : 0) + .2 + i * .14, (ben ? hien : 0) + .5 + i * .14)}}>
        <div style={{width: 40 * u, height: 40 * u, flex: 'none', borderRadius: 10 * u, background: c + '33', color: c, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 28 * u}}>{ben ? '✓' : '×'}</div>
        <Txt t={m} s={44 * u} w={pw - 130 * u} n={ih > 90 * u ? 2 : 1} st={{fontWeight: 700, color: ben ? T.white : T.muted}}/></div>)}</div></div>; };
  const pm = ez(t, hien - .3, hien + .2);
  return <div style={{height: '100%', display: 'flex', flexDirection: doc2 ? 'column' : 'row', alignItems: 'center', justifyContent: 'center'}}>
    {khoi(tr, 0)}
    <div style={{width: doc2 ? bw : g, height: doc2 ? g : phh, display: 'grid', placeItems: 'center'}}>
      <svg width={70 * u} height={60 * u} viewBox="0 0 70 60" style={{transform: `rotate(${doc2 ? 90 : 0}deg) translateX(${(pm - 1) * 30 * u}px)`, opacity: pm}}><path d="M4 30H59M43 13l18 17-18 17" fill="none" stroke={T.pink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
    {khoi(ph, 1)}</div>;
};
// biểu đồ cột: cột bo đầu, cột cao nhất màu hồng, số chạy, nền sóng âm mờ
const BieuDoCot: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, bw, bh} = b; const ds: any[] = nd.cot || []; const n = Math.max(1, ds.length); const mx = Math.max(1e-6, ...ds.map((c) => Math.abs(Number(c.gia_tri) || 0)));
  const ph = bh - caoDau(b, nd.tieu_de) - 170 * u; const slot = bw / n; const cw = Math.min(200 * u, slot * .5);
  const le = ds.some((c) => !Number.isInteger(Number(c.gia_tri))) ? 1 : 0;
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column'}}><Dau b={b} td={nd.tieu_de}/>
    <div style={{position: 'relative', flex: 1}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 70 * u + ph - 80 * u, opacity: .25}}><Song u={u} w={bw} h={80} t={t} c={T.line} n={80}/></div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 70 * u + ph, height: 3 * u, background: T.line}}/>
      {ds.map((c, i) => { const v = Number(c.gia_tri) || 0; const p = sp(f, fps, (nd.chay_tu ?? .2) + i * .18, {damping: 13, stiffness: 80, mass: 1});
        const hh = ph * Math.abs(v) / mx * p; const x = slot * i + (slot - cw) / 2; const lon = Math.abs(v) === mx;
        return <React.Fragment key={i}>
          <div style={{position: 'absolute', left: x, width: cw, top: 70 * u + ph - hh, height: hh, borderRadius: `${cw * .3}px ${cw * .3}px 0 0`, background: lon ? `linear-gradient(${T.pink},${T.coral})` : T.line}}/>
          <div style={{position: 'absolute', left: slot * i, width: slot, top: 70 * u + ph - hh - 76 * u, textAlign: 'center', fontWeight: 900, fontSize: 56 * u, color: lon ? T.pink : T.white}}>
            {fmt(v * Math.min(1, p), nd.le ?? le)}<span style={{fontSize: 32 * u}}>{nd.don_vi || ''}</span></div>
          <div style={{position: 'absolute', left: slot * i + 10 * u, width: slot - 20 * u, top: 70 * u + ph + 22 * u, display: 'flex', justifyContent: 'center'}}>
            <Nhan t={c.nhan || ''} u={u} c={lon ? T.pink : T.muted} s={34} w={(slot - 60 * u) / u}/></div></React.Fragment>; })}
    </div></div>;
};
// số lớn: bút dạ hồng quét sau con số khổng lồ
const SoLonNhan: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, bw, bh} = b; const p = sp(f, fps, 0, NAY);
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{transform: `perspective(${1000 * u}px) rotateX(${(1 - p) * -70}deg)`, opacity: Math.min(1, p * 2)}}>
      <Da p={ez(t, .35, .9)} u={u} c={T.pink}><Txt t={String(nd.so)} s={Math.min(bh * .5, 440 * u)} w={bw - 120 * u} lh={1} st={{fontWeight: 900, color: T.white, letterSpacing: '-.03em'}}/></Da></div>
    {nd.dong && <div style={{marginTop: 34 * u, opacity: ez(t, .55, .9), transform: `translateY(${(1 - ez(t, .55, 1)) * 30 * u}px)`}}>
      <Txt t={nd.dong} s={64 * u} w={bw - 100 * u} n={2} st={{fontWeight: 900, color: T.yellow, textAlign: 'center'}}/></div>}
    <div style={{marginTop: 24 * u}}><Song u={u} w={Math.min(bw, 700 * u)} h={50} t={t} p={ez(t, .4, 1.6)}/></div>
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
  return <AbsoluteFill className="bo26" style={{fontFamily: F, color: T.white}}><style>{'.bo26 *,.bo26{box-sizing:border-box}'}</style>{P ? <P k={k}/> : Bg ? <San k={k} full={!!p.full}>{(b) => <Bg b={b}/>}</San> : null}</AbsoluteFill>;
};
