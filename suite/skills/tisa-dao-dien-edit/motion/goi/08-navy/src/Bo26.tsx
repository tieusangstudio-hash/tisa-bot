// Bộ 26 kiểu graphic TISA viết riêng cho Navy Motion: kính navy, viền teal, góc HUD, số serif vàng.
// Vẽ thẳng ở khổ thật (w×h), đơn vị u = 1 ở 1080 cạnh ngắn. Chữ tự co/xuống dòng cho vừa (Txt đo thật).
// props: kieu (tên kiểu chung), nd (nội dung đã chuẩn hóa ở khop.py), full (cảnh toàn màn), phu (đang chiếu b-roll), w, h.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Img, continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from './theme';
import {Background, Finish} from './components';

const C = theme.colors;
const SANS = theme.fonts.sans, SERIF = theme.fonts.serif;
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------- font + đo chữ ----------
let fontP: Promise<void> | null = null;
const napFont = () => fontP ??= (async () => {
  const ds: [string, string, string, string?][] = [
    ['Be Vietnam Pro', 'bevietnampro/BeVietnamPro-Regular.ttf', '400'], ['Be Vietnam Pro', 'bevietnampro/BeVietnamPro-Bold.ttf', '700'],
    ['Be Vietnam Pro', 'bevietnampro/BeVietnamPro-ExtraBold.ttf', '800'], ['Noto Serif Display', 'notoserifdisplay/NotoSerifDisplay[wdth,wght].ttf', '100 900'],
    ['Noto Serif Display', 'notoserifdisplay/NotoSerifDisplay-Italic[wdth,wght].ttf', '100 900', 'italic']];
  await Promise.all(ds.map(async ([fam, p, w, st]) => {
    const f = new FontFace(fam, `url(${staticFile('fonts/' + p)})`, {weight: w, style: st || 'normal'});
    await f.load(); (document.fonts as any).add(f);
  }));
  await (document as any).fonts.ready;
})();

// Chữ tự vừa khung: thử cỡ s, nhỏ dần tới khi không tràn ngang và không quá n dòng.
// show: số ký tự hiện (gõ chữ) — phần còn lại vẫn chiếm chỗ nhưng ẩn, nên khung không nhảy.
const Txt: React.FC<{t: string; s: number; w: number; n?: number; lh?: number; st?: React.CSSProperties; show?: number; caret?: React.ReactNode; min?: number}> =
  ({t, s, w, n = 1, lh = 1.14, st, show, caret, min = .25}) => {
    const r = useRef<HTMLDivElement>(null);
    const [fs, setFs] = useState<number | null>(null);
    const [h] = useState(() => delayRender('vua-chu'));
    useLayoutEffect(() => {
      napFont().then(() => {
        const el = r.current; let k = s;
        if (el) {
          for (let i = 0; i < 80; i++) {
            el.style.fontSize = k + 'px';
            if (el.scrollWidth <= w + 1 && el.offsetHeight <= n * lh * k + k * .5) break;
            k *= .95; if (k < s * min) { k = s * min; el.style.fontSize = k + 'px'; break; }
          }
        }
        setFs(k); continueRender(h);
      });
    }, []);
    const body = show == null ? t : <>{t.slice(0, show)}{caret}<span style={{opacity: 0}}>{t.slice(show)}</span></>;
    return <div ref={r} style={{fontSize: fs ?? s, lineHeight: lh, maxWidth: w, width: 'max-content', whiteSpace: n > 1 ? 'normal' : 'nowrap',
      textWrap: 'balance' as any, overflowWrap: 'normal', ...st}}>{body}</div>;
  };

// ---------- thời gian, chuyển động ----------
const useT = () => { const f = useCurrentFrame(); const {fps, durationInFrames} = useVideoConfig(); return {f, fps, t: f / fps, dur: durationInFrames / fps}; };
const SP = {damping: 15, stiffness: 120, mass: .9};
const sp = (f: number, fps: number, d: number, cfg: any = SP) => spring({frame: f - Math.round(d * fps), fps, config: cfg});
const ez = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...cl, easing: theme.ease.out});
const vao = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...cl, easing: theme.ease.inOut});

// ---------- khối dựng hình của bộ ----------
const kinh = (u: number, vien: string = C.line, dam = .95): React.CSSProperties => ({
  background: `linear-gradient(155deg, rgba(16,46,92,${dam}), rgba(3,12,28,${dam}) 70%)`, border: `${Math.max(1.5, 2 * u)}px solid ${vien}`,
  boxShadow: `0 ${22 * u}px ${56 * u}px rgba(0,0,0,.45), inset 0 ${1.5 * u}px 0 rgba(255,255,255,.09)`, borderRadius: 14 * u});
// 4 góc HUD chữ L (dấu hiệu của bộ)
const Goc: React.FC<{u: number; p?: number; c?: string; len?: number; off?: number}> = ({u, p = 1, c = C.teal, len = 30, off = 12}) => {
  const L = len * u, b = 3.5 * u, o = off * u + (1 - p) * 40 * u;
  const one = (s: React.CSSProperties, k: string) => <div key={k} style={{position: 'absolute', width: L, height: L, opacity: p, ...s}}/>;
  return <>{one({left: -o, top: -o, borderLeft: `${b}px solid ${c}`, borderTop: `${b}px solid ${c}`}, 'a')}
    {one({right: -o, top: -o, borderRight: `${b}px solid ${c}`, borderTop: `${b}px solid ${c}`}, 'b')}
    {one({left: -o, bottom: -o, borderLeft: `${b}px solid ${c}`, borderBottom: `${b}px solid ${c}`}, 'c')}
    {one({right: -o, bottom: -o, borderRight: `${b}px solid ${c}`, borderBottom: `${b}px solid ${c}`}, 'd')}</>;
};
// vệt sáng quét ngang qua khối
const Quet: React.FC<{t: number; a: number; d?: number}> = ({t, a, d = .7}) => {
  const p = vao(t, a, a + d); if (p <= 0 || p >= 1) return null;
  return <div style={{position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit', pointerEvents: 'none'}}>
    <div style={{position: 'absolute', top: '-20%', bottom: '-20%', width: '18%', left: `${-25 + p * 130}%`, transform: 'skewX(-18deg)',
      background: 'linear-gradient(90deg,transparent,rgba(103,230,194,.28),transparent)'}}/></div>;
};
// chữ nhãn nhỏ giãn chữ (tag)
const Tag: React.FC<{t: string; u: number; c?: string; bg?: string}> = ({t, u, c = C.ink, bg = C.teal}) =>
  <div style={{display: 'inline-block', background: bg, color: c, fontWeight: 800, fontSize: 26 * u, letterSpacing: '.14em', padding: `${7 * u}px ${16 * u}px`,
    clipPath: `polygon(0 0,calc(100% - ${12 * u}px) 0,100% ${12 * u}px,100% 100%,0 100%)`, textTransform: 'uppercase'}}>{t}</div>;

// Icon nét mảnh kiểu navy
const IC: Record<string, React.ReactNode> = {
  spark: <path d="M50 9 L59 39 L89 50 L59 60 L50 91 L40 60 L10 50 L40 39Z"/>,
  eye: <><path d="M8 50 Q50 8 92 50 Q50 92 8 50Z"/><circle cx="50" cy="50" r="15"/></>,
  globe: <><circle cx="50" cy="50" r="37"/><ellipse cx="50" cy="50" rx="17" ry="37"/><path d="M14 37 H86 M14 63 H86"/></>,
  network: <><path d="M22 25 L76 20 L85 70 L40 88 Z M22 25 L85 70 M76 20 L40 88"/><circle cx="22" cy="25" r="5"/><circle cx="76" cy="20" r="5"/><circle cx="85" cy="70" r="5"/><circle cx="40" cy="88" r="5"/></>,
  check: <path d="M18 50 L40 73 L84 25"/>, play: <path d="M35 20 L80 50 L35 80Z"/>,
  fire: <path d="M50 92 C25 92 18 70 26 55 C32 44 40 40 38 24 C52 32 58 44 56 54 C62 50 64 44 63 38 C78 52 82 66 76 78 C71 87 62 92 50 92Z M50 84 C42 84 38 76 42 68 C45 62 50 60 50 52 C58 60 62 68 58 76 C56 81 54 84 50 84Z"/>,
  heart: <path d="M50 86 L16 52 C4 40 12 18 30 18 C40 18 46 25 50 31 C54 25 60 18 70 18 C88 18 96 40 84 52Z"/>,
  star: <path d="M50 10 L61 38 L91 40 L68 59 L76 88 L50 72 L24 88 L32 59 L9 40 L39 38Z"/>,
  bolt: <path d="M56 8 L22 56 H46 L40 92 L78 40 H54Z"/>,
  bulb: <><path d="M36 66 C24 58 20 46 22 36 C26 18 40 10 50 10 C60 10 74 18 78 36 C80 46 76 58 64 66 V76 H36Z"/><path d="M38 84 H62 M42 92 H58"/></>,
  robot: <><rect x="22" y="32" width="56" height="44" rx="8"/><circle cx="39" cy="52" r="6"/><circle cx="61" cy="52" r="6"/><path d="M50 32 V18 M40 66 H60 M14 48 V60 M86 48 V60"/><circle cx="50" cy="15" r="4"/></>,
  chat: <path d="M14 22 H86 V66 H46 L28 82 V66 H14Z M28 38 H72 M28 50 H60"/>,
  money: <><rect x="10" y="28" width="80" height="44" rx="6"/><circle cx="50" cy="50" r="12"/><path d="M20 38 V62 M80 38 V62"/></>,
  target: <><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="24"/><circle cx="50" cy="50" r="9"/><path d="M50 50 L86 14 M76 14 H86 V24"/></>,
  clock: <><circle cx="50" cy="50" r="38"/><path d="M50 26 V50 L66 60"/></>,
  warn: <><path d="M50 12 L90 84 H10Z"/><path d="M50 38 V60 M50 70 V74"/></>,
  rocket: <><path d="M50 8 C66 22 70 44 64 66 H36 C30 44 34 22 50 8Z"/><circle cx="50" cy="38" r="8"/><path d="M36 58 L22 74 L36 72 M64 58 L78 74 L64 72 M44 74 L50 90 L56 74"/></>,
  people: <><circle cx="36" cy="34" r="12"/><circle cx="68" cy="38" r="10"/><path d="M12 84 C12 62 24 54 36 54 C48 54 60 62 60 84 M58 60 C62 56 66 56 70 56 C80 56 90 62 90 80"/></>,
  image: <><rect x="12" y="18" width="76" height="64" rx="6"/><circle cx="34" cy="40" r="8"/><path d="M12 72 L40 52 L58 66 L70 56 L88 70"/></>,
  phone: <><rect x="28" y="8" width="44" height="84" rx="8"/><path d="M44 80 H56"/></>,
  pen: <path d="M20 80 L28 60 L68 20 L80 32 L40 72Z M62 26 L74 38 M20 80 L40 72"/>,
};
const ICON_MAP: Record<string, string> = {
  lua: 'fire', 'ngon-lua': 'fire', hot: 'fire', tim: 'heart', 'trai-tim': 'heart', yeu: 'heart', sao: 'star', set: 'bolt', 'tia-set': 'bolt', nhanh: 'bolt',
  'bong-den': 'bulb', 'y-tuong': 'bulb', robot: 'robot', ai: 'robot', chat: 'chat', 'tin-nhan': 'chat', 'bat-tay': 'people', nguoi: 'people', 'khach-hang': 'people',
  tien: 'money', 'doanh-thu': 'money', 'muc-tieu': 'target', 'dong-ho': 'clock', 'thoi-gian': 'clock', 'canh-bao': 'warn', 'ten-lua': 'rocket', 'tang-truong': 'rocket',
  nao: 'network', mang: 'network', 'he-thong': 'network', 'ket-noi': 'network', video: 'play', play: 'play', check: 'check', xong: 'check', dung: 'check',
  'the-gioi': 'globe', web: 'globe', mat: 'eye', xem: 'eye', anh: 'image', 'dien-thoai': 'phone', viet: 'pen', loa: 'chat'};
const Icon: React.FC<{k?: string; s: number; c?: string; sw?: number; draw?: number}> = ({k = 'spark', s, c = C.gold, sw = 3.2, draw = 1}) => {
  const key = IC[k] ? k : ICON_MAP[k] || 'spark';
  return <svg viewBox="0 0 100 100" width={s} height={s} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
    style={{filter: `drop-shadow(0 0 ${s * .08}px ${c}88)`, clipPath: draw < 1 ? `circle(${draw * 72}% at 50% 50%)` : undefined}}>{IC[key]}</svg>;
};
// vòng tròn nét đứt quay — mô-típ quả cầu công nghệ
const Vong: React.FC<{s: number; c?: string; t: number; children?: React.ReactNode}> = ({s, c = C.teal, t, children}) =>
  <div style={{width: s, height: s, position: 'relative', display: 'grid', placeItems: 'center', flex: 'none'}}>
    <svg viewBox="0 0 100 100" width={s} height={s} style={{position: 'absolute', inset: 0}}>
      <circle cx="50" cy="50" r="47" fill="rgba(3,12,28,.88)" stroke={c} strokeOpacity=".9" strokeWidth="1.6"/>
      <circle cx="50" cy="50" r="42" fill="none" stroke={C.line} strokeWidth="1.2" strokeDasharray="2 4" transform={`rotate(${t * 40} 50 50)`}/>
      <path d="M50 3 A47 47 0 0 1 97 50" fill="none" stroke={c} strokeWidth="3" transform={`rotate(${t * 90} 50 50)`}/>
    </svg>{children}</div>;

const fmt = (v: number, le = 0) => {
  const [a, b] = Math.abs(v).toFixed(le).split('.');
  return (v < 0 ? '-' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : '');
};

// ---------- khung chung ----------
type K = {u: number; W: number; H: number; doc: boolean; nd: any; t: number; f: number; fps: number; dur: number};
// mờ dần ở cuối
const Ra: React.FC<{k: K; children: React.ReactNode; style?: React.CSSProperties}> = ({k, children, style}) => {
  const q = vao(k.t, k.dur - .28, k.dur);
  return <div style={{opacity: 1 - q, transform: `translateY(${-14 * k.u * q}px)`, ...style}}>{children}</div>;
};
const Giua: React.FC<{children: React.ReactNode}> = ({children}) =>
  <AbsoluteFill style={{display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 1600}}>{children}</AbsoluteFill>;

// ================= LỚP PHỦ (nền trong suốt) =================
const TieuDe: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 900 : 1180) * u;
  const p = sp(f, fps, 0), w2 = ez(t, .22, .75);
  return <Giua><Ra k={k}><div style={{position: 'relative', ...kinh(u), padding: `${30 * u}px ${46 * u}px ${34 * u}px ${58 * u}px`,
    transform: `perspective(${1400 * u}px) rotateX(${(1 - p) * 78}deg)`, transformOrigin: '50% 0', opacity: Math.min(1, p * 2)}}>
    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 10 * u, background: `linear-gradient(${C.teal},${C.blue})`, borderRadius: `${14 * u}px 0 0 ${14 * u}px`}}/>
    <Goc u={u} p={ez(t, .3, .7)}/>
    {nd.dong1 && <Txt t={nd.dong1} s={56 * u} w={mw} n={2} st={{fontWeight: 800, color: C.white, letterSpacing: '.01em'}}/>}
    <div style={{clipPath: `inset(-20% ${100 - w2 * 100}% -20% 0)`, marginTop: 6 * u}}>
      <Txt t={nd.dong2} s={98 * u} w={mw} n={2} lh={1.08} st={{fontFamily: SERIF, fontWeight: 700, color: C.gold}}/></div>
    <Quet t={t} a={.55}/>
  </div></Ra></Giua>;
};

const ChuKhoa2: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 920 : 1260) * u;
  const p1 = sp(f, fps, 0), p2 = sp(f, fps, .15, {damping: 13, stiffness: 110, mass: 1});
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
    {nd.nho && <div style={{transform: `translateX(${(1 - p1) * -120 * u}px)`, opacity: p1, marginBottom: 14 * u, marginLeft: 22 * u}}>
      <div style={{background: C.teal, color: C.ink, fontWeight: 800, padding: `${10 * u}px ${22 * u}px`, clipPath: `polygon(0 0,calc(100% - ${16 * u}px) 0,100% 50%,calc(100% - ${16 * u}px) 100%,0 100%)`}}>
        <Txt t={nd.nho} s={40 * u} w={mw * .8}/></div></div>}
    <div style={{position: 'relative', padding: `${22 * u}px ${48 * u}px`, transform: `perspective(${1500 * u}px) rotateY(${(1 - p2) * -62}deg)`, transformOrigin: '0 50%', opacity: Math.min(1, p2 * 1.6)}}>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(100deg,rgba(3,12,28,.94),rgba(10,34,70,.9))', transform: 'skewX(-9deg)',
        borderLeft: `${8 * u}px solid ${C.gold}`, boxShadow: `0 ${20 * u}px ${50 * u}px rgba(0,0,0,.45)`}}/>
      <div style={{position: 'relative'}}><Txt t={nd.lon} s={110 * u} w={mw} n={2} lh={1.04} st={{fontWeight: 800, color: C.white, letterSpacing: '-.01em'}}/></div>
      <div style={{position: 'relative', height: 7 * u, marginTop: 12 * u, width: `${ez(t, .5, 1.1) * 100}%`, background: `linear-gradient(90deg,${C.gold},${C.teal})`}}/>
    </div></div></Ra></Giua>;
};

const TrichDan: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 820 : 1060) * u;
  const p = sp(f, fps, 0, {damping: 18, stiffness: 90, mass: 1});
  return <Giua><Ra k={k}><div style={{position: 'relative', ...kinh(u), borderLeft: `${6 * u}px solid ${C.gold}`, padding: `${50 * u}px ${56 * u}px ${44 * u}px ${70 * u}px`,
    transform: `perspective(${1300 * u}px) rotateY(${(1 - p) * -88}deg)`, transformOrigin: '0 50%', opacity: Math.min(1, p * 2)}}>
    <div style={{position: 'absolute', left: 18 * u, top: -70 * u, fontFamily: SERIF, fontSize: 230 * u, lineHeight: 1, color: C.gold,
      transform: `scale(${.4 + .6 * ez(t, .25, .7)})`, opacity: ez(t, .25, .5)}}>“</div>
    {nd.dong1 && <Txt t={nd.dong1} s={66 * u} w={mw} n={3} lh={1.12} st={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, color: C.white}}/>}
    {nd.dong2 && <div style={{marginTop: 16 * u, opacity: ez(t, .45, .9), transform: `translateY(${(1 - ez(t, .45, .9)) * 20 * u}px)`}}>
      <Txt t={nd.dong2} s={54 * u} w={mw} n={2} st={{fontWeight: 800, color: C.teal, textTransform: 'uppercase'}}/></div>}
    <div style={{marginTop: 22 * u, height: 2 * u, width: 160 * u * ez(t, .6, 1.1), background: C.muted}}/>
  </div></Ra></Giua>;
};

const TuKhoa: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 700 : 980) * u;
  const p = sp(f, fps, 0, {damping: 14, stiffness: 100, mass: 1}), pi = sp(f, fps, .2);
  const H = 132 * u;
  return <Giua><Ra k={k}><div style={{display: 'flex', alignItems: 'stretch', transform: `perspective(${1200 * u}px) translateZ(${(1 - p) * -900 * u}px)`, opacity: Math.min(1, p * 1.5)}}>
    <div style={{width: H, minHeight: H, background: `linear-gradient(140deg,${C.blue},#0A2E66)`, display: 'grid', placeItems: 'center', flex: 'none',
      transform: `perspective(${600 * u}px) rotateY(${(1 - pi) * 180}deg)`, border: `${2 * u}px solid ${C.teal}`}}>
      <Icon k={nd.icon || 'spark'} s={80 * u} c={C.white} sw={4}/></div>
    <div style={{position: 'relative', background: 'rgba(3,12,28,.93)', border: `${2.5 * u}px solid ${C.teal}`, borderLeft: 'none', display: 'flex', alignItems: 'center',
      padding: `${18 * u}px ${80 * u}px ${18 * u}px ${36 * u}px`, clipPath: `polygon(0 0,calc(100% - ${46 * u}px) 0,100% 50%,calc(100% - ${46 * u}px) 100%,0 100%)`}}>
      <Txt t={nd.chu} s={74 * u} w={mw} n={2} lh={1.06} st={{fontWeight: 800, color: C.white, textTransform: 'uppercase', letterSpacing: '.01em'}}/>
      <Quet t={t} a={.5}/></div></div></Ra></Giua>;
};

const TheIcon: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 600 : 860) * u; const R = 230 * u;
  const pr = sp(f, fps, 0), pb = ez(t, .2, .75);
  return <Giua><Ra k={k}><div style={{display: 'flex', alignItems: 'center'}}>
    <div style={{zIndex: 2, transform: `rotate(${(1 - pr) * -200}deg) scale(${.3 + .7 * pr})`, opacity: Math.min(1, pr * 2)}}>
      <Vong s={R} t={t}><Icon k={nd.icon} s={R * .5} draw={ez(t, .2, 1)}/></Vong></div>
    <div style={{marginLeft: -R * .5, paddingLeft: R * .5 + 34 * u, paddingRight: 48 * u, paddingTop: 26 * u, paddingBottom: 26 * u, ...kinh(u),
      borderRadius: `0 ${16 * u}px ${16 * u}px 0`, clipPath: `inset(0 ${(1 - pb) * 100}% 0 0)`}}>
      {nd.dong1 && <Txt t={nd.dong1} s={42 * u} w={mw} n={2} st={{fontWeight: 700, color: C.muted, letterSpacing: '.04em'}}/>}
      <Txt t={nd.dong2} s={86 * u} w={mw} n={2} lh={1.06} st={{fontWeight: 800, color: C.gold}}/></div>
  </div></Ra></Giua>;
};

const DauMoc: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 760 : 980) * u;
  const p = sp(f, fps, 0, {damping: 11, stiffness: 170, mass: .7});
  const sh = t > .2 && t < .55 ? Math.sin(t * 90) * 7 * u * (1 - vao(t, .2, .55)) : 0;
  const wave = vao(t, .18, .8);
  return <Giua><Ra k={k}><div style={{position: 'relative', transform: `translate(${sh}px,${sh * .4}px) rotate(${nd.xoay ?? -6}deg) perspective(${900 * u}px) rotateX(${(1 - p) * 40}deg) scale(${2.3 - 1.3 * p})`, opacity: Math.min(1, p * 2.5)}}>
    {wave > 0 && wave < 1 && <div style={{position: 'absolute', inset: -40 * u * wave, border: `${4 * u}px solid ${C.gold}`, opacity: 1 - wave}}/>}
    <div style={{border: `${6 * u}px solid ${C.gold}`, padding: 8 * u, background: 'rgba(3,12,28,.78)'}}>
      <div style={{border: `${2.5 * u}px solid ${C.gold}`, padding: `${18 * u}px ${44 * u}px`,
        backgroundImage: 'repeating-linear-gradient(45deg,rgba(240,212,107,.06) 0 6px,transparent 6px 14px)'}}>
        <Txt t={nd.chu} s={96 * u} w={mw} n={2} lh={1.02} st={{fontWeight: 800, color: C.gold, textTransform: 'uppercase', textAlign: 'center', letterSpacing: '.03em'}}/>
      </div></div></div></Ra></Giua>;
};

const CanhBao: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 640 : 900) * u;
  const p = sp(f, fps, 0, {damping: 12, stiffness: 140, mass: .8});
  const nhay = t < 1.2 ? (Math.floor(t * 8) % 2 ? 1 : .35) : 1;
  return <Giua><Ra k={k}><div style={{display: 'flex', alignItems: 'stretch', transform: `translateX(${(1 - p) * 500 * u}px) skewX(${(1 - p) * -22}deg)`, opacity: Math.min(1, p * 2),
    border: `${3 * u}px solid rgba(243,103,85,${nhay})`, borderRadius: 10 * u, overflow: 'hidden', boxShadow: `0 0 ${40 * u}px rgba(243,103,85,.35)`}}>
    <div style={{width: 150 * u, flex: 'none', display: 'grid', placeItems: 'center', background: `repeating-linear-gradient(-45deg,${C.red} 0 ${18 * u}px,#5a1b17 ${18 * u}px ${36 * u}px)`}}>
      <div style={{background: 'rgba(3,12,28,.9)', width: 104 * u, height: 104 * u, display: 'grid', placeItems: 'center', borderRadius: 8 * u}}>
        <Icon k="warn" s={78 * u} c={C.red} sw={5}/></div></div>
    <div style={{background: 'rgba(3,12,28,.94)', padding: `${20 * u}px ${44 * u}px`, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
      <div style={{fontSize: 24 * u, letterSpacing: '.3em', color: C.red, fontWeight: 800}}>CẢNH BÁO</div>
      <Txt t={nd.chu} s={70 * u} w={mw} n={2} lh={1.08} st={{fontWeight: 800, color: C.white, marginTop: 6 * u}}/></div>
  </div></Ra></Giua>;
};

const TenChucDanh: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 760 : 900) * u;
  const p = ez(t, 0, .55), p2 = sp(f, fps, .3);
  return <Giua><Ra k={k}><div style={{display: 'flex', alignItems: 'center', gap: 22 * u}}>
    <div style={{transform: `scale(${sp(f, fps, 0)})`}}><Vong s={110 * u} t={t}><div style={{width: 22 * u, height: 22 * u, background: C.teal, transform: 'rotate(45deg)'}}/></Vong></div>
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start', transform: `perspective(${1200 * u}px) rotateY(${(1 - p) * 30}deg)`, transformOrigin: '0 50%'}}>
      <div style={{...kinh(u), borderRadius: 6 * u, padding: `${16 * u}px ${40 * u}px`, clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`, borderLeft: `${6 * u}px solid ${C.teal}`}}>
        <Txt t={nd.ten} s={66 * u} w={mw} st={{fontWeight: 800, color: C.white, letterSpacing: '.02em'}}/></div>
      {nd.chuc_danh && <div style={{marginTop: 8 * u, marginLeft: 30 * u, background: C.teal, color: C.ink, padding: `${8 * u}px ${24 * u}px`, transform: `translateY(${(1 - p2) * 40 * u}px)`, opacity: p2,
        clipPath: `polygon(0 0,100% 0,calc(100% - ${14 * u}px) 100%,0 100%)`}}>
        <Txt t={nd.chuc_danh} s={36 * u} w={mw * .9} st={{fontWeight: 700}}/></div>}
    </div></div></Ra></Giua>;
};

const MuiTen: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const hg = nd.huong || 'xuong'; const ngang = hg === 'trai' || hg === 'phai';
  const rot = {xuong: 0, len: 180, trai: 90, phai: -90}[hg as 'xuong'] ?? 0;
  const p = sp(f, fps, 0); const nhun = Math.sin(t * 7) * 12 * u;
  const dx = hg === 'trai' ? -nhun : hg === 'phai' ? nhun : 0, dy = hg === 'xuong' ? nhun : hg === 'len' ? -nhun : 0;
  const arrows = <div style={{transform: `translate(${dx}px,${dy}px) rotate(${rot}deg)`, width: 120 * u, height: 150 * u}}>
    <svg viewBox="0 0 100 125" width="100%" height="100%">{[0, 1, 2].map((i) => {
      const on = (Math.floor(t * 6) % 3) === i ? 1 : .35;
      return <path key={i} d={`M12 ${12 + i * 34} L50 ${44 + i * 34} L88 ${12 + i * 34}`} fill="none" stroke={C.teal} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity={on}
        style={{filter: `drop-shadow(0 0 6px ${C.teal})`}}/>;
    })}</svg></div>;
  const nhan = <div style={{...kinh(u, C.teal), borderRadius: 8 * u, padding: `${16 * u}px ${36 * u}px`, transform: `perspective(${900 * u}px) rotateX(${(1 - p) * -80}deg)`, opacity: p}}>
    <Txt t={nd.chu} s={64 * u} w={(doc ? 760 : 860) * u} n={2} st={{fontWeight: 800, color: C.white, textAlign: 'center', textTransform: 'uppercase'}}/></div>;
  const truoc = hg === 'len' || hg === 'trai';
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center', gap: 18 * u}}>
    {truoc ? <>{arrows}{nhan}</> : <>{nhan}{arrows}</>}</div></Ra></Giua>;
};

const BongThoai: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const phai = nd.duoi !== 'trai'; const mw = (doc ? 780 : 900) * u;
  const p = sp(f, fps, 0, {damping: 12, stiffness: 130, mass: .8}); const go = t < .65;
  return <Giua><Ra k={k}><div style={{position: 'relative', transform: `perspective(${1000 * u}px) rotateX(${(1 - p) * 50}deg) scale(${.4 + .6 * p})`, transformOrigin: phai ? '85% 120%' : '15% 120%', opacity: Math.min(1, p * 2)}}>
    <div style={{...kinh(u, C.teal), borderRadius: 18 * u, padding: `${28 * u}px ${46 * u}px`, minWidth: 220 * u, minHeight: 80 * u, display: 'grid', placeItems: 'center'}}>
      <div style={{opacity: go ? 0 : ez(t, .65, .85)}}><Txt t={nd.chu} s={64 * u} w={mw} n={3} st={{fontWeight: 800, color: C.white, textAlign: 'center'}}/></div>
      {go && <div style={{position: 'absolute', display: 'flex', gap: 16 * u}}>{[0, 1, 2].map((i) =>
        <div key={i} style={{width: 18 * u, height: 18 * u, background: C.teal, transform: `rotate(45deg) translateY(${Math.sin(t * 14 - i) * 5 * u}px)`, opacity: .4 + .6 * ((Math.floor(t * 9) + i) % 3 === 0 ? 1 : 0)}}/>)}</div>}
    </div>
    <svg width={70 * u} height={56 * u} viewBox="0 0 70 56" style={{position: 'absolute', bottom: -52 * u, [phai ? 'right' : 'left']: 70 * u, transform: phai ? 'none' : 'scaleX(-1)'} as any}>
      <path d="M2 0 L62 0 L58 54Z" fill="rgba(3,12,28,.95)"/><path d="M2 2 L58 54 L62 2" fill="none" stroke={C.teal} strokeWidth="2.5"/></svg>
  </div></Ra></Giua>;
};

const ThongBao: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const Wc = (doc ? 920 : 900) * u; const tw = Wc - 200 * u;
  const p = sp(f, fps, 0, {damping: 14, stiffness: 120, mass: .9});
  const app = String(nd.ung_dung || 'Tin nhắn');
  return <Giua><Ra k={k}><div style={{width: Wc, ...kinh(u), borderRadius: 30 * u, padding: `${26 * u}px ${30 * u}px`, display: 'flex', gap: 26 * u,
    transform: `perspective(${1200 * u}px) translateY(${(1 - p) * -260 * u}px) rotateX(${(1 - p) * 35}deg)`, opacity: Math.min(1, p * 1.8)}}>
    <div style={{width: 104 * u, height: 104 * u, flex: 'none', borderRadius: 24 * u, background: `linear-gradient(140deg,${C.teal},${C.blue})`, display: 'grid', placeItems: 'center',
      fontWeight: 800, fontSize: 52 * u, color: C.ink}}>{app.trim().charAt(0).toUpperCase()}</div>
    <div style={{flex: 1, minWidth: 0}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 26 * u, color: C.muted, fontWeight: 700, letterSpacing: '.08em'}}>
        <span>{app.toUpperCase()} • BÂY GIỜ</span>
        <span style={{width: 16 * u, height: 16 * u, borderRadius: '50%', background: C.teal, opacity: t > .8 ? .5 + .5 * Math.sin(t * 8) : 0}}/></div>
      {nd.tieu_de && <Txt t={nd.tieu_de} s={46 * u} w={tw} st={{fontWeight: 800, color: C.white, marginTop: 6 * u}}/>}
      {nd.noi_dung && <Txt t={nd.noi_dung} s={38 * u} w={tw} n={3} lh={1.25} st={{fontWeight: 400, color: '#D4DEEE', marginTop: 4 * u}}/>}
    </div></div></Ra></Giua>;
};

const GoChu: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc, dur} = k; const mw = (doc ? 820 : 1080) * u; const chu = String(nd.chu || '');
  const p = sp(f, fps, 0); const het = Math.max(.9, Math.min(dur * .62, .5 + chu.length * .045));
  const n = Math.round(interpolate(t, [.35, het], [0, chu.length], cl));
  const caret = <span style={{display: 'inline-block', width: 0, position: 'relative'}}><span style={{position: 'absolute', left: 4 * u, top: '.1em', width: '.5em', height: '1em',
    background: C.teal, opacity: Math.floor(t * 3) % 2 ? .2 : 1}}/></span>;
  return <Giua><Ra k={k}><div style={{...kinh(u), borderRadius: 12 * u, overflow: 'hidden', transform: `perspective(${1200 * u}px) rotateX(${(1 - p) * -90}deg)`, transformOrigin: '50% 0', opacity: Math.min(1, p * 2)}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 12 * u, padding: `${12 * u}px ${24 * u}px`, borderBottom: `${1.5 * u}px solid ${C.line}`, background: 'rgba(18,100,199,.22)'}}>
      {[C.teal, C.gold, C.red].map((c, i) => <div key={i} style={{width: 14 * u, height: 14 * u, background: c, transform: 'rotate(45deg)'}}/>)}
      <div style={{marginLeft: 12 * u, fontSize: 22 * u, letterSpacing: '.24em', color: C.muted, fontWeight: 700}}>TISA • LỆNH</div></div>
    <div style={{display: 'flex', gap: 20 * u, padding: `${26 * u}px ${40 * u}px ${30 * u}px ${30 * u}px`}}>
      <div style={{fontSize: 56 * u, color: C.teal, fontWeight: 800, lineHeight: 1.2}}>›</div>
      <Txt t={chu} s={56 * u} w={mw} n={3} lh={1.22} show={n} caret={caret} st={{fontWeight: 700, color: C.white}}/></div>
  </div></Ra></Giua>;
};

const EmojiNoi: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps} = k; const S = Math.max(200, Math.min(380, Number(nd.co) || 260)) * u * 1.05;
  const p = sp(f, fps, 0, {damping: 9, stiffness: 120, mass: .8});
  return <Giua><Ra k={k}><div style={{position: 'relative', width: S * 1.5, height: S * 1.5, display: 'grid', placeItems: 'center',
    transform: `translateY(${Math.sin(t * 3) * 10 * u}px) scale(${p})`}}>
    <div style={{position: 'absolute', inset: 0, transform: `perspective(${900 * u}px) rotateX(68deg) rotateZ(${t * 70}deg)`}}>
      <svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="46" fill="none" stroke={C.teal} strokeWidth="1.2" strokeDasharray="3 3"/>
        <circle cx="96" cy="50" r="3.2" fill={C.gold}/><circle cx="4" cy="50" r="2.4" fill={C.teal}/></svg></div>
    <div style={{width: S, height: S, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%,rgba(18,100,199,.95),rgba(3,12,28,.95) 70%)',
      border: `${3 * u}px solid ${C.teal}`, boxShadow: `0 0 ${60 * u}px rgba(103,230,194,.35)`, display: 'grid', placeItems: 'center',
      transform: `perspective(${900 * u}px) rotateY(${Math.sin(t * 2.2) * 18}deg)`}}>
      <Icon k={nd.icon} s={S * .62} c={C.gold} sw={4.2} draw={ez(t, .1, .8)}/></div>
  </div></Ra></Giua>;
};

const NutCta: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 720 : 860) * u;
  const p = sp(f, fps, 0); const bam = 1.05; const nhan = t > bam && t < bam + .18 ? .95 : 1;
  const rip = vao(t, bam, bam + .7);
  const cx = interpolate(t, [.35, bam], [260, 0], {...cl, easing: theme.ease.out}) * u;
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 * u}}>
    <div style={{position: 'relative', transform: `perspective(${1000 * u}px) rotateX(${(1 - p) * 85}deg) scale(${nhan})`, transformOrigin: '50% 100%', opacity: Math.min(1, p * 2)}}>
      {rip > 0 && rip < 1 && <div style={{position: 'absolute', inset: -30 * u * rip, border: `${3 * u}px solid ${C.teal}`, opacity: 1 - rip, borderRadius: 8 * u}}/>}
      <div style={{position: 'absolute', inset: -10 * u, border: `${2 * u}px solid ${C.teal}`, opacity: .45 + .35 * Math.sin(t * 5), borderRadius: 8 * u}}/>
      <div style={{display: 'flex', alignItems: 'center', gap: 26 * u, padding: `${26 * u}px ${44 * u}px`, borderRadius: 6 * u,
        background: `linear-gradient(180deg,#F8E28A,${C.gold} 55%,#C9A842)`, boxShadow: `0 ${16 * u}px ${40 * u}px rgba(0,0,0,.45)`}}>
        <Txt t={nd.chu} s={60 * u} w={mw} n={2} st={{fontWeight: 800, color: C.ink, textTransform: 'uppercase', textAlign: 'center'}}/>
        <svg width={44 * u} height={44 * u} viewBox="0 0 40 40"><path d="M8 20 H32 M22 10 L32 20 L22 30" fill="none" stroke={C.ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </div>
      <svg width={70 * u} height={80 * u} viewBox="0 0 70 80" style={{position: 'absolute', right: 30 * u - cx, bottom: -50 * u - cx * .3, opacity: ez(t, .3, .5)}}>
        <path d="M10 4 L10 60 L24 48 L34 72 L44 68 L34 44 L54 44Z" fill={C.white} stroke={C.ink} strokeWidth="4" strokeLinejoin="round"/></svg>
    </div>
    {nd.phu && <div style={{display: 'flex', alignItems: 'center', gap: 14 * u, opacity: ez(t, .4, .8), background: 'rgba(3,12,28,.82)', padding: `${8 * u}px ${20 * u}px`}}>
      <div style={{width: 34 * u, height: 3 * u, background: C.teal}}/>
      <Txt t={nd.phu} s={38 * u} w={mw} st={{fontWeight: 700, color: C.white}}/></div>}
  </div></Ra></Giua>;
};

const TheAnh: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc, dur} = k; const Wf = (doc ? 900 : 980) * u, Hf = Wf * (doc ? .72 : .6);
  const p = sp(f, fps, 0, {damping: 17, stiffness: 90, mass: 1});
  return <Giua><Ra k={k}><div style={{position: 'relative', transform: `perspective(${1600 * u}px) rotateY(${(1 - p) * 38}deg) rotateX(${(1 - p) * 12}deg) translateZ(${(1 - p) * -300 * u}px)`, opacity: Math.min(1, p * 2)}}>
    <Goc u={u} p={ez(t, .25, .7)} len={44} off={16}/>
    <div style={{width: Wf, height: Hf, overflow: 'hidden', border: `${2.5 * u}px solid ${C.teal}`, borderRadius: 8 * u, background: `linear-gradient(150deg,#0B2A55,${C.ink})`, position: 'relative'}}>
      {nd.anh ? <Img src={nd.anh} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + .08 * t / dur})`}}/>
        : <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', backgroundImage: `linear-gradient(${C.line}66 1px,transparent 1px),linear-gradient(90deg,${C.line}66 1px,transparent 1px)`, backgroundSize: `${60 * u}px ${60 * u}px`}}>
          <Icon k="image" s={200 * u} c={C.muted} sw={2.5}/></div>}
      <Quet t={t} a={.5} d={.9}/></div>
    {nd.chu && <div style={{position: 'absolute', left: 30 * u, bottom: -36 * u, background: 'rgba(3,12,28,.94)', borderLeft: `${6 * u}px solid ${C.gold}`, padding: `${12 * u}px ${28 * u}px`,
      transform: `translateX(${(1 - ez(t, .4, .9)) * -60 * u}px)`, opacity: ez(t, .4, .8)}}>
      <Txt t={nd.chu} s={40 * u} w={Wf - 120 * u} st={{fontWeight: 800, color: C.white}}/></div>}
  </div></Ra></Giua>;
};

const ChuSauNguoi: React.FC<{k: K}> = ({k}) => {
  const {u, nd, t, f, fps, doc} = k; const mw = (doc ? 1040 : 1800) * u;
  const dong = (txt: string, d: number, s: number, c: string) => {
    const p = sp(f, fps, d, {damping: 16, stiffness: 100, mass: 1});
    return <div style={{overflow: 'hidden', padding: `0 ${10 * u}px`}}><div style={{transform: `perspective(${1400 * u}px) translateY(${(1 - p) * 70}%) rotateX(${(1 - p) * -55}deg)`, transformOrigin: '50% 100%', opacity: Math.min(1, p * 1.5)}}>
      <Txt t={txt} s={s} w={mw} lh={1} st={{fontWeight: 800, color: c, letterSpacing: `${(1 - p) * .18 - .02}em`, textAlign: 'center', textTransform: 'uppercase'}}/></div></div>;
  };
  return <Giua><Ra k={k}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    {nd.dong1 && dong(nd.dong1, 0, (doc ? 300 : 340) * u, C.white)}
    {nd.dong2 && dong(nd.dong2, .15, (doc ? 210 : 240) * u, C.gold)}
  </div></Ra></Giua>;
};

// ================= CẢNH TOÀN MÀN (hoặc bản gọn khi đang chiếu b-roll) =================
type B = K & {bw: number; bh: number; full: boolean};
// Khung cảnh: toàn màn = nền navy + vùng an toàn; bản gọn = tấm kính trong suốt nhỏ.
const San: React.FC<{k: K; full: boolean; children: (b: B) => React.ReactNode}> = ({k, full, children}) => {
  const {W, H, doc} = k; const u0 = k.u;
  if (full) {
    const mx = (doc ? 70 : 120) * u0, top = (doc ? 220 : 90) * u0, bot = (doc ? 360 : 110) * u0;
    const b: B = {...k, u: u0 * (doc ? 1 : 1.18), bw: W - 2 * mx, bh: H - top - bot, full}; // khổ ngang: chữ to hơn cho dễ đọc
    return <AbsoluteFill><Background variant="paper"/><div style={{position: 'absolute', left: mx, top, width: b.bw, height: b.bh, perspective: 1800}}><Ra k={k} style={{width: '100%', height: '100%'}}>{children(b)}</Ra></div><Finish/></AbsoluteFill>;
  }
  const u = u0 * (doc ? .74 : .62); const pad = 34 * u;
  const bw = (doc ? 960 : 1180) * u0 - 2 * pad, bh = (doc ? 640 : 470) * u0 - 2 * pad;
  const b: B = {...k, u, bw, bh, full};
  const p = sp(k.f, k.fps, 0);
  return <Giua><Ra k={k}><div style={{...kinh(u0, C.line, .9), padding: pad, width: bw, height: bh, boxSizing: 'content-box', position: 'relative',
    transform: `perspective(${1400 * u0}px) rotateX(${(1 - p) * 30}deg)`, opacity: Math.min(1, p * 2)}}><Goc u={u} p={ez(k.t, .2, .6)}/>{children(b)}</div></Ra></Giua>;
};
// đầu cảnh: nhãn + tiêu đề + gạch teal
const Dau: React.FC<{b: B; td?: string; nhan?: string; phai?: React.ReactNode}> = ({b, td, nhan, phai}) => {
  const {u, t} = b; if (!td && !nhan) return null;
  return <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 30 * u, opacity: ez(t, 0, .4), transform: `translateY(${(1 - ez(t, 0, .5)) * 30 * u}px)`}}>
    <div>{nhan && <div style={{marginBottom: 12 * u}}><Tag t={nhan} u={u}/></div>}
      {td && <Txt t={td} s={68 * u} w={b.bw - (phai ? 260 * u : 0)} n={2} lh={1.08} st={{fontWeight: 800, color: C.white}}/>}
      <div style={{height: 6 * u, width: 130 * u * ez(t, .2, .7), background: C.teal, marginTop: 16 * u}}/></div>{phai}</div>;
};
const doCao = (b: B, td?: string, nhan?: string) => (td ? 68 * b.u * 1.1 + 52 * b.u : 0) + (nhan ? 54 * b.u : 0) + (td && !nhan ? 0 : 0);

const TheViec: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length;
  const cot = Math.max(1, Math.min(n, nd.cot || (doc ? (n >= 4 ? 2 : 1) : (n === 4 ? 2 : Math.min(3, n)))));
  const hang = Math.ceil(n / cot); const g = 26 * u; const hh = doCao(b, nd.tieu_de);
  const tw = (bw - g * (cot - 1)) / cot; const th = Math.min((bh - hh - g * (hang - 1)) / hang, (doc ? 300 : 330) * u);
  return <div style={{display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center'}}><Dau b={b} td={nd.tieu_de}/>
    <div style={{display: 'flex', flexWrap: 'wrap', gap: g, justifyContent: 'center'}}>{ds.map((m, i) => {
      const d = m.tu ?? .2 + i * .22; const p = sp(f, fps, d, {damping: 14, stiffness: 110, mass: .9}); const xong = ez(t, d + .55, d + .85);
      return <div key={i} style={{width: tw, height: th, position: 'relative', ...kinh(u, xong > .5 ? C.teal : C.line), borderRadius: 16 * u, padding: `${24 * u}px ${28 * u}px`,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between', overflow: 'hidden',
        transform: `perspective(${1200 * u}px) rotateY(${(1 - p) * 95}deg) translateZ(${(1 - p) * -200 * u}px)`, opacity: Math.min(1, p * 2), transformOrigin: '0 50%'}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 7 * u, background: `linear-gradient(90deg,${C.teal},${C.blue})`}}/>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
          <div style={{fontFamily: SERIF, fontSize: 60 * u, color: xong > .5 ? C.gold : C.muted, lineHeight: 1}}>{String(i + 1).padStart(2, '0')}</div>
          <div style={{width: 50 * u, height: 50 * u, border: `${3 * u}px solid ${C.teal}`, background: `rgba(103,230,194,${xong * .9})`, display: 'grid', placeItems: 'center'}}>
            <svg viewBox="0 0 40 40" width={36 * u} height={36 * u}><path d="M8 21 L17 30 L33 11" fill="none" stroke={C.ink} strokeWidth="6" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - xong}/></svg></div></div>
        <Txt t={m.chu} s={46 * u} w={tw - 66 * u} n={2} lh={1.15} st={{fontWeight: 800, color: C.white}}/>
      </div>;
    })}</div></div>;
};

const Checklist: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length;
  const pw = Math.min(bw, (doc ? 940 : 1180) * u); const doi = nd.doi_tu != null && t >= nd.doi_tu; const td = doi ? nd.tieu_de_sau : nd.tieu_de;
  const head = td ? 120 * u : 0; const rh = Math.min(130 * u, (bh - head - 60 * u) / n);
  const delays = ds.map((m, i) => m.tu ?? .3 + i * .35); const dem = delays.filter((d) => t >= d + .4).length;
  const lat = nd.doi_tu != null ? vao(t, nd.doi_tu - .15, nd.doi_tu + .15) : 0;
  return <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%'}}>
    <div style={{width: pw, ...kinh(u, C.line), borderRadius: 22 * u, padding: `${30 * u}px ${44 * u}px`, transform: `perspective(${1600 * u}px) rotateX(${(1 - sp(f, fps, 0)) * 25}deg)`}}>
      {td && <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 20 * u, borderBottom: `${2 * u}px solid ${C.line}`, marginBottom: 10 * u,
        transform: `perspective(${800 * u}px) rotateX(${Math.sin(lat * Math.PI) * 90}deg)`}}>
        <Txt t={td} s={56 * u} w={pw - 300 * u} n={2} st={{fontWeight: 800, color: doi ? C.teal : C.white}}/>
        <div style={{fontFamily: SERIF, fontSize: 64 * u, color: C.gold, lineHeight: 1}}>{dem}<span style={{fontSize: 36 * u, color: C.muted}}>/{n}</span></div></div>}
      {ds.map((m, i) => {
        const d = delays[i]; const p = sp(f, fps, d - .25, {damping: 13, stiffness: 120, mass: .8}); const x = ez(t, d + .1, d + .45);
        return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: 28 * u, borderBottom: i < n - 1 ? `${1.5 * u}px dashed ${C.line}` : 'none',
          transform: `translateX(${(1 - p) * -160 * u}px)`, opacity: Math.min(1, p * 2)}}>
          <div style={{width: 58 * u, height: 58 * u, flex: 'none', border: `${3.5 * u}px solid ${C.teal}`, borderRadius: 6 * u, background: x > .3 ? 'rgba(103,230,194,.18)' : 'transparent', display: 'grid', placeItems: 'center'}}>
            <svg viewBox="0 0 40 40" width={44 * u} height={44 * u}><path d="M7 21 L16 30 L34 9" fill="none" stroke={C.teal} strokeWidth="6" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - x}/></svg></div>
          <Txt t={m.chu} s={48 * u} w={pw - 200 * u} n={rh > 110 * u ? 2 : 1} st={{fontWeight: 700, color: x > .5 ? C.white : C.muted}}/>
        </div>;
      })}</div></div>;
};

const TheNhom: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.muc || []; const n = ds.length;
  const ngang = !doc && bw > bh * 1.3; const R = (ngang ? 230 : 190) * u;
  const hw = ngang ? bw * .38 : bw; const iw = ngang ? bw - hw - 80 * u : bw - 120 * u;
  const cot = !ngang && n > 4 ? 2 : 1; const ih = Math.min(118 * u, ((ngang ? bh : bh - R - 220 * u) - 20 * u * n) / Math.ceil(n / cot));
  const ph = sp(f, fps, 0);
  const head = <div style={{width: hw, display: 'flex', flexDirection: 'column', alignItems: ngang ? 'flex-start' : 'center', transform: `perspective(${1200 * u}px) rotateX(${(1 - ph) * -70}deg)`, transformOrigin: '50% 0', opacity: ph}}>
    <Vong s={R} t={t}><Icon k={nd.icon || 'people'} s={R * .5} c={C.teal}/></Vong>
    {nd.nhan && <div style={{marginTop: 20 * u}}><Tag t={nd.nhan} u={u} bg={C.gold}/></div>}
    {nd.tieu_de && <div style={{marginTop: 12 * u}}><Txt t={nd.tieu_de} s={74 * u} w={hw} n={2} lh={1.05} st={{fontWeight: 800, color: C.white, textAlign: ngang ? 'left' : 'center'}}/></div>}</div>;
  const items = <div style={{position: 'relative', width: iw + 60 * u, paddingLeft: 60 * u, display: 'flex', flexWrap: 'wrap', gap: 20 * u}}>
    <div style={{position: 'absolute', left: 18 * u, top: 0, width: 4 * u, height: `${ez(t, .3, 1.2) * 100}%`, background: `linear-gradient(${C.teal},${C.blue})`}}/>
    {ds.map((m, i) => {
      const d = m.tu ?? .45 + i * .2; const p = sp(f, fps, d, {damping: 12, stiffness: 140, mass: .7});
      const w = cot === 2 ? (iw - 20 * u) / 2 : iw;
      return <div key={i} style={{position: 'relative', width: w, height: ih, ...kinh(u), borderRadius: 10 * u, display: 'flex', alignItems: 'center', padding: `0 ${26 * u}px`,
        borderLeft: `${6 * u}px solid ${C.teal}`, transform: `scale(${.6 + .4 * p})`, opacity: Math.min(1, p * 2), transformOrigin: '0 50%'}}>
        {cot === 1 && <div style={{position: 'absolute', left: -48 * u, top: '50%', width: 42 * u, height: 3 * u, background: C.teal}}/>}
        {cot === 1 && <div style={{position: 'absolute', left: -50 * u, top: `calc(50% - ${7 * u}px)`, width: 16 * u, height: 16 * u, background: C.gold, transform: 'rotate(45deg)'}}/>}
        <Txt t={m.chu} s={44 * u} w={w - 70 * u} n={ih > 100 * u ? 2 : 1} st={{fontWeight: 700, color: C.white}}/></div>;
    })}</div>;
  return <div style={{display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: (ngang ? 70 : 40) * u, height: '100%'}}>{head}{items}</div>;
};

const DongThoiGian: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.moc || []; const n = Math.max(1, ds.length);
  const dl = ds.map((m, i) => m.tu ?? .3 + i * .4); for (let i = 1; i < n; i++) dl[i] = Math.max(dl[i], dl[i - 1] + .05);
  const prog = n > 1 ? interpolate(t, dl, dl.map((_, i) => i / (n - 1)), cl) : ez(t, dl[0], dl[0] + .3);
  const doc2 = doc || bh > bw; const hh = doCao(b, nd.tieu_de); const ph = sp(f, fps, 0);
  const nhan = (m: any, i: number) => String(m.nhan || String(i + 1).padStart(2, '0'));
  const kc = (s: number, on: number) => <div style={{width: s, height: s, transform: `rotate(45deg) scale(${.7 + .3 * on})`, background: on > .5 ? C.gold : C.ink, border: `${3 * u}px solid ${on > .5 ? C.gold : C.teal}`,
    boxShadow: on > .5 ? `0 0 ${24 * u}px ${C.gold}` : 'none'}}/>;
  if (!doc2) {
    const span = bw - 160 * u; const cw = Math.min(380 * u, span / n * .95 + (n <= 2 ? 200 * u : 0)); const y = (bh - hh) * .5;
    return <div style={{height: '100%', display: 'flex', flexDirection: 'column'}}><Dau b={b} td={nd.tieu_de}/>
      <div style={{position: 'relative', flex: 1, transform: `perspective(${1400 * u}px) rotateX(${(1 - ph) * 45}deg)`, transformOrigin: '50% 60%'}}>
        <div style={{position: 'absolute', left: 80 * u, width: span, top: y, height: 4 * u, background: C.line}}/>
        <div style={{position: 'absolute', left: 80 * u, width: span * prog, top: y - 1 * u, height: 6 * u, background: `linear-gradient(90deg,${C.blue},${C.teal})`, boxShadow: `0 0 ${20 * u}px ${C.teal}`}}/>
        {ds.map((m, i) => {
          const x = 80 * u + (n > 1 ? span * i / (n - 1) : span / 2); const on = ez(t, dl[i] - .05, dl[i] + .2); const tren = i % 2 === 0;
          return <React.Fragment key={i}>
            <div style={{position: 'absolute', left: x - 22 * u, top: y - 20 * u}}>{kc(44 * u, on)}</div>
            <div style={{position: 'absolute', left: x - cw / 2, width: cw, top: tren ? y - 210 * u : y + 50 * u, height: 160 * u, display: 'flex', flexDirection: 'column',
              justifyContent: tren ? 'flex-end' : 'flex-start', alignItems: 'center', opacity: .25 + .75 * on, transform: `translateY(${(1 - on) * (tren ? 30 : -30) * u}px)`}}>
              {tren && <div style={{fontFamily: SERIF, fontSize: 60 * u, color: C.gold, lineHeight: 1.1}}>{nhan(m, i)}</div>}
              <Txt t={m.chu} s={50 * u} w={cw} n={2} st={{fontWeight: 800, color: C.white, textAlign: 'center'}}/>
              {!tren && <div style={{fontFamily: SERIF, fontSize: 60 * u, color: C.gold, lineHeight: 1.1}}>{nhan(m, i)}</div>}
            </div></React.Fragment>;
        })}</div></div>;
  }
  const top = 40 * u, span = bh - hh - 120 * u; const tw = bw - 200 * u;
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column'}}><Dau b={b} td={nd.tieu_de}/>
    <div style={{position: 'relative', flex: 1, transform: `perspective(${1400 * u}px) rotateY(${(1 - ph) * 35}deg)`, transformOrigin: '0 50%'}}>
      <div style={{position: 'absolute', left: 58 * u, top, height: span, width: 4 * u, background: C.line}}/>
      <div style={{position: 'absolute', left: 57 * u, top, height: span * prog, width: 6 * u, background: `linear-gradient(${C.blue},${C.teal})`, boxShadow: `0 0 ${20 * u}px ${C.teal}`}}/>
      {ds.map((m, i) => {
        const y = top + (n > 1 ? span * i / (n - 1) : 0); const on = ez(t, dl[i] - .05, dl[i] + .2);
        return <React.Fragment key={i}><div style={{position: 'absolute', left: 38 * u, top: y - 22 * u}}>{kc(44 * u, on)}</div>
          <div style={{position: 'absolute', left: 140 * u, top: y - 50 * u, width: tw, display: 'flex', alignItems: 'center', gap: 22 * u, opacity: .25 + .75 * on, transform: `translateX(${(1 - on) * 40 * u}px)`}}>
            <div style={{fontFamily: SERIF, fontSize: 54 * u, color: C.gold, minWidth: 80 * u}}>{nhan(m, i)}</div>
            <Txt t={m.chu} s={46 * u} w={tw - 110 * u} n={2} st={{fontWeight: 800, color: C.white}}/></div></React.Fragment>;
      })}</div></div>;
};

const Buoc: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh, dur} = b; const ngang = !doc && bw > bh * 1.2;
  const so = String(nd.so ?? 1); const so2 = /^\d$/.test(so) ? '0' + so : so;
  const pn = sp(f, fps, 0, {damping: 14, stiffness: 80, mass: 1}); const R = (ngang ? 420 : 340) * u * (b.full ? 1 : .9);
  const tw = ngang ? bw - R - 120 * u : bw;
  const chay = interpolate(t, [.3, Math.max(.8, dur - .4)], [0, 1], cl);
  return <div style={{height: '100%', display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: 70 * u}}>
    <div style={{transform: `perspective(${1000 * u}px) rotateY(${(1 - pn) * 180}deg)`}}><Vong s={R} t={t}>
      <div style={{fontFamily: SERIF, fontSize: R * .5, color: C.gold, lineHeight: 1, textShadow: `0 0 ${30 * u}px rgba(240,212,107,.4)`}}>{so2}</div></Vong></div>
    <div style={{width: tw, display: 'flex', flexDirection: 'column', alignItems: ngang ? 'flex-start' : 'center'}}>
      <div style={{opacity: ez(t, .2, .5)}}><Tag t={`BƯỚC ${so2}`} u={u * 1.2}/></div>
      <div style={{marginTop: 18 * u, transform: `translateX(${(1 - ez(t, .25, .75)) * 80 * u}px)`, opacity: ez(t, .25, .6)}}>
        <Txt t={nd.tieu_de} s={92 * u} w={tw} n={2} lh={1.04} st={{fontWeight: 800, color: C.white, textAlign: ngang ? 'left' : 'center'}}/></div>
      {nd.phu && <div style={{marginTop: 14 * u, opacity: ez(t, .45, .8)}}><Txt t={nd.phu} s={46 * u} w={tw} n={2} st={{fontWeight: 700, color: C.muted, textAlign: ngang ? 'left' : 'center', letterSpacing: '.04em'}}/></div>}
      <div style={{marginTop: 34 * u, width: Math.min(tw, 720 * u), display: 'flex', gap: 8 * u}}>{Array.from({length: 12}, (_, i) =>
        <div key={i} style={{flex: 1, height: 14 * u, background: (i + 1) / 12 <= chay + .001 ? C.teal : C.line, transform: 'skewX(-20deg)', boxShadow: (i + 1) / 12 <= chay ? `0 0 ${10 * u}px ${C.teal}` : 'none'}}/>)}</div>
    </div></div>;
};

const SoDoNhanh: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const ds: any[] = nd.nhanh || []; const n = Math.max(1, ds.length);
  const cx = bw / 2; let cy = bh / 2; const R = (doc ? 240 : 250) * u * (b.full ? 1 : .85);
  const nw = Math.min((doc ? 380 : 400) * u, doc ? bw * .46 : bw * .28), nh = 120 * u;
  const rx = doc ? bw / 2 - nw / 2 : Math.min(bw / 2 - nw / 2, R / 2 + nw / 2 + 180 * u + (n > 4 ? 60 * u : 0)), ry = doc ? Math.min(bh / 2 - nh / 2, R / 2 + nh + 160 * u) : bh / 2 - nh / 2;
  const ph = sp(f, fps, 0, {damping: 14, stiffness: 90, mass: 1});
  const luoi = doc && n > 4; // dọc nhiều nhánh: vòng ở trên, nhánh xếp 2 cột bên dưới
  const hang = Math.ceil(n / 2); let y0 = 0; const gy = 200 * u;
  if (luoi) { const cao = R + 110 * u + (hang - 1) * gy + nh; const lech = Math.max(0, (bh - cao) / 2); cy = lech + R / 2; y0 = lech + R + 110 * u + nh / 2; }
  const pts = ds.map((_, i) => { if (luoi) return [i % 2 ? bw * .75 : bw * .25, y0 + Math.floor(i / 2) * gy];
    const a = (-90 + 360 * i / n + (n % 2 === 0 ? 180 / n : 0)) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const ql = (i: number, s: number) => { const [x, y] = pts[i]; const mx = (cx + x) / 2 + (y - cy) * .18, my = (cy + y) / 2 - (x - cx) * .18;
    return [(1 - s) * (1 - s) * cx + 2 * (1 - s) * s * mx + s * s * x, (1 - s) * (1 - s) * cy + 2 * (1 - s) * s * my + s * s * y, mx, my]; };
  return <div style={{position: 'relative', width: bw, height: bh, transform: `perspective(${1600 * u}px) rotateX(${(1 - ph) * 50}deg) scale(${.85 + .15 * ph})`}}>
    <svg width={bw} height={bh} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{ds.map((_, i) => {
      const [, , mx, my] = ql(i, 0); const [x, y] = pts[i]; const d = .3 + i * .15; const dr = ez(t, d, d + .6);
      const s = ((t - d - .6) * .5 + i * .23) % 1; const [px, py] = ql(i, Math.max(0, s));
      return <g key={i}><path d={`M${cx} ${cy} Q${mx} ${my} ${x} ${y}`} fill="none" stroke={C.teal} strokeWidth={3 * u} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - dr} opacity=".8"/>
        {t > d + .6 && <circle cx={px} cy={py} r={7 * u} fill={C.gold} style={{filter: `drop-shadow(0 0 ${6 * u}px ${C.gold})`}}/>}</g>;
    })}</svg>
    <div style={{position: 'absolute', left: cx - R / 2, top: cy - R / 2, transform: `rotate(${(1 - ph) * -120}deg)`}}><Vong s={R} t={t}><Icon k={nd.icon || 'network'} s={R * .5}/></Vong></div>
    {ds.map((m, i) => {
      const d = .55 + i * .15; const p = sp(f, fps, d, {damping: 12, stiffness: 140, mass: .7}); const [x, y] = pts[i];
      return <div key={i} style={{position: 'absolute', left: x - nw / 2, top: y - nh / 2, width: nw, height: nh, ...kinh(u, C.teal), borderRadius: 10 * u, display: 'grid', placeItems: 'center',
        padding: `0 ${18 * u}px`, transform: `scale(${p})`, opacity: Math.min(1, p * 2)}}>
        <Txt t={m.chu} s={44 * u} w={nw - 40 * u} n={2} lh={1.08} st={{fontWeight: 800, color: C.white, textAlign: 'center'}}/></div>;
    })}</div>;
};

const DemSo: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh, dur} = b; const ngang = !doc && bw > bh * 1.2;
  const a = Number(nd.tu_so ?? 0), z = Number(nd.den_so ?? 0); const le = nd.le ?? (String(nd.den_so).includes('.') ? 1 : 0);
  const p = interpolate(t, [.25, Math.min(dur * .7, 1.9)], [0, 1], {...cl, easing: theme.ease.out}); const v = a + (z - a) * p;
  const R = (ngang ? 600 : 560) * u * (b.full ? 1 : .8); const pct = String(nd.don_vi || '').trim() === '%' ? Math.max(0, Math.min(1, z / 100)) : 1;
  const so = `${nd.tien_to || ''}${fmt(v, le)}`;
  // cỡ chữ cố định theo số cuối (dài nhất) để không tràn vòng khi đang đếm
  const dai = Math.max(so.length, `${nd.tien_to || ''}${fmt(z, le)}`.length, `${nd.tien_to || ''}${fmt(a, le)}`.length);
  const fs = Math.min(R * .3, R * (nd.don_vi ? .62 : .72) / (dai * .58));
  const tw = ngang ? bw - R - 120 * u : bw;
  return <div style={{height: '100%', display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: 70 * u}}>
    <div style={{position: 'relative', width: R, height: R, display: 'grid', placeItems: 'center', transform: `perspective(${1200 * u}px) rotateY(${(1 - sp(f, fps, 0)) * -60}deg)`}}>
      <svg viewBox="0 0 200 200" width={R} height={R} style={{position: 'absolute', inset: 0, transform: 'rotate(-90deg)'}}>
        {Array.from({length: 60}, (_, i) => { const on = i / 60 < p * pct; const ag = i * 6 * Math.PI / 180;
          return <line key={i} x1={100 + 92 * Math.cos(ag)} y1={100 + 92 * Math.sin(ag)} x2={100 + 98 * Math.cos(ag)} y2={100 + 98 * Math.sin(ag)} stroke={on ? C.teal : C.line} strokeWidth="1.6"/>; })}
        <circle cx="100" cy="100" r="82" fill="rgba(3,12,28,.85)" stroke={C.line} strokeWidth="6"/>
        <circle cx="100" cy="100" r="82" fill="none" stroke={C.gold} strokeWidth="6" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p * pct}/></svg>
      <div style={{position: 'relative', display: 'flex', alignItems: 'baseline', justifyContent: 'center'}}>
        <div style={{fontFamily: SERIF, fontWeight: 600, color: C.gold, fontVariantNumeric: 'tabular-nums', lineHeight: 1, whiteSpace: 'nowrap', fontSize: fs}}>{so}</div>
        {nd.don_vi && <div style={{fontFamily: SERIF, fontSize: R * .12, color: C.white, marginLeft: 6 * u}}>{nd.don_vi}</div>}</div></div>
    {nd.nhan && <div style={{width: tw, opacity: ez(t, .5, .9), transform: `translateY(${(1 - ez(t, .5, 1)) * 30 * u}px)`}}>
      <div style={{height: 6 * u, width: 120 * u, background: C.teal, marginBottom: 22 * u, marginLeft: ngang ? 0 : 'auto', marginRight: ngang ? 0 : 'auto'}}/>
      <Txt t={nd.nhan} s={64 * u} w={tw} n={3} lh={1.12} st={{fontWeight: 800, color: C.white, textAlign: ngang ? 'left' : 'center', margin: ngang ? 0 : '0 auto'}}/></div>}
  </div>;
};

const SoSanh: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, doc, bw, bh} = b; const doc2 = doc || bh > bw; const tr = nd.trai || {}, ph = nd.phai || {};
  const hien = nd.hien_tu ?? .9; const g = 110 * u;
  const nmax = Math.max(1, (tr.muc || []).length, (ph.muc || []).length); const can = 190 * u + nmax * 96 * u; // cao vừa nội dung
  const pw = doc2 ? bw : (bw - g) / 2, phh = Math.min(doc2 ? (bh - g) / 2 : bh, can);
  const the = (s: any, ben: number) => {
    const p = ben ? sp(f, fps, hien, {damping: 15, stiffness: 100, mass: 1}) : sp(f, fps, .05); const ds: string[] = s.muc || []; const n = Math.max(1, ds.length);
    const ih = Math.min(96 * u, (phh - 150 * u) / n);
    return <div style={{width: pw, height: phh, ...kinh(u, ben ? C.teal : C.line), borderRadius: 18 * u, padding: `${30 * u}px ${36 * u}px`, opacity: Math.min(1, p * 2) * (ben ? 1 : 1 - .35 * ez(t, hien, hien + .5)),
      transform: `perspective(${1400 * u}px) rotateY(${(1 - p) * (ben ? 80 : -80)}deg)`, transformOrigin: ben ? '0 50%' : '100% 50%', boxShadow: ben ? `0 0 ${50 * u}px rgba(103,230,194,.25)` : undefined}}>
      <Txt t={s.tieu_de || ''} s={58 * u} w={pw - 72 * u} st={{fontWeight: 800, color: ben ? C.teal : C.muted, textTransform: 'uppercase'}}/>
      <div style={{height: 3 * u, background: ben ? C.teal : C.line, margin: `${16 * u}px 0 ${10 * u}px`}}/>
      {ds.map((m, i) => <div key={i} style={{height: ih, display: 'flex', alignItems: 'center', gap: 18 * u, opacity: ez(t, (ben ? hien : 0) + .25 + i * .15, (ben ? hien : 0) + .55 + i * .15)}}>
        {ben ? <svg width={36 * u} height={36 * u} viewBox="0 0 40 40" style={{flex: 'none'}}><path d="M7 21 L16 30 L34 9" fill="none" stroke={C.teal} strokeWidth="6" strokeLinecap="round"/></svg>
          : <div style={{width: 26 * u, height: 4 * u, background: C.muted, flex: 'none', margin: `0 ${5 * u}px`}}/>}
        <Txt t={m} s={44 * u} w={pw - 130 * u} n={ih > 90 * u ? 2 : 1} st={{fontWeight: 700, color: ben ? C.white : C.muted}}/></div>)}
    </div>;
  };
  const pv = sp(f, fps, hien - .2);
  return <div style={{height: '100%', display: 'flex', flexDirection: doc2 ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', position: 'relative'}}>
    {the(tr, 0)}
    <div style={{width: doc2 ? bw : g, height: doc2 ? g : phh, display: 'grid', placeItems: 'center', position: 'relative'}}>
      <div style={{position: 'absolute', [doc2 ? 'height' : 'width']: 2 * u, [doc2 ? 'width' : 'height']: '100%', background: C.line} as any}/>
      <div style={{transform: `scale(${pv}) rotate(${(1 - pv) * 180}deg)`}}><Vong s={100 * u} t={t}><div style={{fontFamily: SERIF, fontSize: 40 * u, color: C.gold}}>vs</div></Vong></div></div>
    {the(ph, 1)}</div>;
};

const BieuDoCot: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, bw, bh} = b; const ds: any[] = nd.cot || []; const n = Math.max(1, ds.length);
  const mx = Math.max(1e-6, ...ds.map((c) => Math.abs(Number(c.gia_tri) || 0))); const hh = doCao(b, nd.tieu_de);
  const ph = bh - hh - 150 * u; const slot = bw / n; const cw = Math.min(220 * u, slot * .52); const le = nd.le ?? (ds.some((c) => String(c.gia_tri).includes('.')) ? 1 : 0);
  const pl = sp(f, fps, 0);
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column'}}><Dau b={b} td={nd.tieu_de}/>
    <div style={{position: 'relative', flex: 1, transform: `perspective(${1500 * u}px) rotateX(${(1 - pl) * 35}deg)`, transformOrigin: '50% 100%'}}>
      {[0, .25, .5, .75, 1].map((g, i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, top: 60 * u + ph * (1 - g), height: g === 0 ? 3 * u : 1.5 * u, background: g === 0 ? C.muted : C.line, opacity: g === 0 ? 1 : .7}}/>)}
      {ds.map((c, i) => {
        const v = Number(c.gia_tri) || 0; const d = (nd.chay_tu ?? .2) + i * .2; const p = sp(f, fps, d, {damping: 11, stiffness: 90, mass: .9});
        const hgt = ph * Math.abs(v) / mx * p; const x = slot * i + (slot - cw) / 2; const top = i === n - 1 || v === mx;
        return <React.Fragment key={i}>
          <div style={{position: 'absolute', left: x, width: cw, top: 60 * u + ph - hgt, height: hgt, background: `linear-gradient(${top ? C.teal : C.blue},rgba(18,100,199,.35))`,
            borderTop: `${6 * u}px solid ${C.gold}`, boxShadow: top ? `0 0 ${40 * u}px rgba(103,230,194,.3)` : 'none'}}/>
          <div style={{position: 'absolute', left: slot * i, width: slot, top: 60 * u + ph - hgt - 84 * u, textAlign: 'center', fontFamily: SERIF, fontSize: 62 * u, color: C.gold, opacity: Math.min(1, p * 2)}}>
            {fmt(v * Math.min(1, p), le)}<span style={{fontSize: 34 * u, color: C.white}}>{nd.don_vi || ''}</span></div>
          <div style={{position: 'absolute', left: slot * i + 10 * u, width: slot - 20 * u, top: 60 * u + ph + 22 * u, display: 'flex', justifyContent: 'center'}}>
            <Txt t={c.nhan || ''} s={40 * u} w={slot - 20 * u} n={2} st={{fontWeight: 800, color: C.white, textAlign: 'center'}}/></div>
        </React.Fragment>;
      })}</div></div>;
};

const SoLonNhan: React.FC<{b: B}> = ({b}) => {
  const {u, nd, t, f, fps, bw, bh} = b; const p = sp(f, fps, 0, {damping: 14, stiffness: 70, mass: 1});
  return <div style={{height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'relative', padding: `${20 * u}px ${70 * u}px`}}>
      <Goc u={u} p={ez(t, .5, .9)} len={60} off={0}/>
      <div style={{transform: `scale(${3 - 2 * p})`, opacity: Math.min(1, p * 1.6), filter: `blur(${(1 - p) * 14 * u}px)`}}>
        <Txt t={String(nd.so)} s={Math.min(bh * .52, 460 * u)} w={bw - 180 * u} lh={1} st={{fontFamily: SERIF, fontWeight: 700, color: C.gold, textShadow: `0 0 ${60 * u}px rgba(240,212,107,.35)`}}/></div>
      <Quet t={t} a={.8} d={.8}/></div>
    {nd.dong && <div style={{marginTop: 40 * u, display: 'flex', alignItems: 'center', gap: 26 * u, opacity: ez(t, .6, 1)}}>
      <div style={{width: 70 * u * ez(t, .6, 1.1), height: 4 * u, background: C.teal}}/>
      <Txt t={nd.dong} s={62 * u} w={bw - 300 * u} n={2} st={{fontWeight: 800, color: C.white, letterSpacing: '.06em', textAlign: 'center'}}/>
      <div style={{width: 70 * u * ez(t, .6, 1.1), height: 4 * u, background: C.teal}}/></div>}
  </div>;
};

const PHU: Record<string, React.FC<{k: K}>> = {
  'tieu-de': TieuDe, 'chu-khoa-2-tang': ChuKhoa2, 'trich-dan': TrichDan, 'tu-khoa': TuKhoa, 'the-icon': TheIcon, 'dau-moc': DauMoc, 'canh-bao': CanhBao,
  'ten-chuc-danh': TenChucDanh, 'mui-ten': MuiTen, 'bong-thoai': BongThoai, 'thong-bao': ThongBao, 'go-chu': GoChu, 'emoji-noi': EmojiNoi, 'nut-cta': NutCta,
  'the-anh': TheAnh, 'chu-sau-nguoi': ChuSauNguoi};
const BANG: Record<string, React.FC<{b: B}>> = {
  'the-viec': TheViec, checklist: Checklist, 'the-nhom': TheNhom, 'dong-thoi-gian': DongThoiGian, buoc: Buoc, 'so-do-nhanh': SoDoNhanh, 'dem-so': DemSo,
  'so-sanh': SoSanh, 'bieu-do-cot': BieuDoCot, 'so-lon-nhan': SoLonNhan};

export const Bo26: React.FC<any> = (p) => {
  const {t, f, fps, dur} = useT(); const W = p.w, H = p.h, doc = H > W;
  const [h] = useState(() => delayRender('font-bo26')); useState(() => { napFont().then(() => continueRender(h)); return 0; });
  const k: K = {u: (doc ? W : H) / 1080, W, H, doc, nd: p.nd || {}, t, f, fps, dur};
  if (p.phu && !BANG[p.kieu]) k.u *= .88; // đang chiếu b-roll: lớp phủ gọn hơn
  const P = PHU[p.kieu]; const Bg = BANG[p.kieu];
  return <AbsoluteFill className="bo26" style={{fontFamily: SANS, color: C.white}}><style>{'.bo26 *,.bo26{box-sizing:border-box}'}</style>
    {P ? <P k={k}/> : Bg ? <San k={k} full={!!p.full}>{(b) => <Bg b={b}/>}</San> : null}
  </AbsoluteFill>;
};
