// Bộ "Đỏ Đen Năng Lượng": màu, chữ, đo chữ, chuyển động và khối dùng chung.
// Ngôn ngữ thiết kế: khối cắt xiên (hình bình hành), chữ nghiêng đậm Montserrat Black,
// vệt chém đỏ, bóng cứng không nhòe, rung khi va, chớp trắng, chuyển động nhanh – gắt.
import React from 'react';
import {Easing, interpolate, staticFile} from 'remotion';

export const C = {
  red: '#E50914', redHot: '#FF2A36', redD: '#8E0710', black: '#0E0E0E', ink: '#151515', ink2: '#202020',
  white: '#FFFFFF', grey: '#9C9C9C', greyD: '#4A4A4A',
};
export const F = {disp: 'TMont', body: 'TBVP'};
export const NGHIENG = -11; // độ nghiêng chữ (độ)
const TAN = Math.tan((11 * Math.PI) / 180);

export const E = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  io: Easing.bezier(0.65, 0, 0.35, 1),
  back: Easing.bezier(0.34, 1.7, 0.5, 1),
  expo: Easing.bezier(0.05, 0.9, 0.1, 1),
};

export const ip = (f: number, a: number, b: number, x: number, y: number, e = E.out) =>
  interpolate(f, [a, b], [x, y], {easing: e, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

// ---------- chuyển động ----------
// đập: phóng to rồi rơi mạnh về 1, nảy dội nhỏ sau va chạm
export const dap = (f: number, t0: number, d = 6, tu = 2.2) => {
  if (f < t0) return tu;
  if (f < t0 + d) return interpolate(f, [t0, t0 + d], [tu, 1], {easing: Easing.in(Easing.cubic)});
  const k = f - t0 - d;
  return 1 - 0.07 * Math.exp(-k / 2.6) * Math.cos(k * 1.25);
};
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// rung khi va: lệch x,y tắt dần
export const rung = (f: number, t0: number, amp = 14, len = 9): [number, number] => {
  const k = Math.floor(f - t0);
  if (k < 0 || k > len) return [0, 0];
  const a = amp * (1 - k / len);
  return [(rnd(k + t0) - 0.5) * 2 * a, (rnd(k + t0 + 71) - 0.5) * 2 * a];
};
// chớp trắng: 1 -> 0
export const chop = (f: number, t0: number, len = 5) => (f < t0 ? 0 : ip(f, t0, t0 + len, 1, 0, E.out));
// quất ngang có quán tính: từ dx về 0, vượt nhẹ
export const quat = (f: number, t0: number, d: number, dx: number) =>
  f < t0 ? dx : interpolate(f, [t0, t0 + d], [dx, 0], {easing: E.back, extrapolateRight: 'clamp'});

// ---------- chữ ----------
export const HOA = (s: string) => String(s || '').toLocaleUpperCase('vi');

let cv: CanvasRenderingContext2D | null = null;
const nho: Record<string, number> = {};
export const doRong = (t: string, w = 900, fam = F.disp) => {
  const k = `${fam}|${w}|${t}`;
  if (nho[k] !== undefined) return nho[k];
  if (!cv) cv = document.createElement('canvas').getContext('2d');
  cv!.font = `${w} 100px "${fam}"`;
  return (nho[k] = cv!.measureText(t).width / 100);
};

type VuaOpt = {maxW: number; maxH: number; maxSize: number; minSize?: number; lines?: number; w?: number; fam?: string; lh?: number; ls?: number; nghieng?: boolean};
const rongDong = (l: string, o: VuaOpt) => doRong(l, o.w ?? 900, o.fam ?? F.disp) + l.length * (o.ls ?? 0) + (o.nghieng === false ? 0 : TAN);

// chia câu thành n dòng cân nhau (vét cạn điểm ngắt, câu dài thì tham lam)
const chia = (ws: string[], n: number, o: VuaOpt): string[] => {
  if (n <= 1) return [ws.join(' ')];
  if (ws.length > 22) {
    const tong = rongDong(ws.join(' '), o), muc = tong / n, ra: string[] = [];
    let cur: string[] = [];
    for (const w of ws) {
      if (cur.length && rongDong([...cur, w].join(' '), o) > muc * 1.08 && ra.length < n - 1) { ra.push(cur.join(' ')); cur = []; }
      cur.push(w);
    }
    ra.push(cur.join(' '));
    return ra;
  }
  let tot: string[] = [ws.join(' ')], diem = Infinity;
  const di = (bat: number, con: number, acc: string[]) => {
    if (con === 1) {
      const all = [...acc, ws.slice(bat).join(' ')];
      const m = Math.max(...all.map((l) => rongDong(l, o)));
      if (m < diem) { diem = m; tot = all; }
      return;
    }
    for (let i = bat + 1; i <= ws.length - con + 1; i++) di(i, con - 1, [...acc, ws.slice(bat, i).join(' ')]);
  };
  di(0, n, []);
  return tot;
};

// chọn cỡ chữ + cách xuống dòng để vừa khung (ưu tiên ít dòng, trừ khi nhiều dòng to hơn rõ)
export const vua = (text: string, o: VuaOpt): {size: number; lines: string[]} => {
  const ws = String(text || '').split(/\s+/).filter(Boolean);
  if (!ws.length) return {size: o.maxSize, lines: []};
  const lh = o.lh ?? 1.12, maxL = Math.min(o.lines ?? 1, ws.length);
  let best: {size: number; lines: string[]} | null = null;
  for (let n = 1; n <= maxL; n++) {
    const ls = chia(ws, n, o);
    const per = Math.max(...ls.map((l) => rongDong(l, o)));
    const size = Math.min(o.maxSize, o.maxW / per, o.maxH / (n * lh));
    if (!best || size > best.size * 1.14) best = {size, lines: ls};
  }
  best!.size = Math.max(o.minSize ?? 0, Math.floor(best!.size));
  return best!;
};

// khối chữ nghiêng
export const Chu: React.FC<{lines: string[]; size: number; color?: string; fam?: string; w?: number; lh?: number; ls?: number;
  align?: 'left' | 'center' | 'right'; nghieng?: boolean; style?: React.CSSProperties; dongStyle?: (i: number) => React.CSSProperties}> =
  ({lines, size, color = C.white, fam = F.disp, w = 900, lh = 1.12, ls = 0, align = 'left', nghieng = true, style, dongStyle}) => (
    <div style={{fontFamily: `"${fam}"`, fontWeight: w, fontSize: size, lineHeight: lh, color, letterSpacing: `${ls}em`, textAlign: align,
      whiteSpace: 'nowrap', transform: nghieng ? `skewX(${NGHIENG}deg)` : undefined, ...style}}>
      {lines.map((l, i) => <div key={i} style={dongStyle ? dongStyle(i) : undefined}>{l}</div>)}
    </div>
  );

// ---------- khối ----------
// hình bình hành cắt xiên hai cạnh (cat = độ xiên px)
export const xien = (cat: number) => `polygon(${cat}px 0, 100% 0, calc(100% - ${cat}px) 100%, 0 100%)`;
// cắt chéo hai góc đối (trên trái + dưới phải)
export const catGoc = (c: number) => `polygon(${c}px 0, 100% 0, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, 0 100%, 0 ${c}px)`;

export const Khoi: React.FC<{bg: string; cat?: number; bong?: string; bongXY?: [number, number]; clip?: string; loe?: number; style?: React.CSSProperties; children?: React.ReactNode}> =
  ({bg, cat = 30, bong, bongXY = [12, 12], clip, loe = 0, style, children}) => {
    const cp = clip ?? xien(cat);
    return (
      <div style={{position: 'relative', ...style}}>
        {bong ? <div style={{position: 'absolute', inset: 0, background: bong, clipPath: cp, transform: `translate(${bongXY[0]}px, ${bongXY[1]}px)`}}/> : null}
        <div style={{position: 'absolute', inset: 0, background: bg, clipPath: cp}}/>
        <div style={{position: 'relative'}}>{children}</div>
        {loe > 0.01 ? <div style={{position: 'absolute', inset: 0, background: C.white, opacity: loe, clipPath: cp}}/> : null}
      </div>
    );
  };

// tia sét (icon mặc định khi không có icon)
export const TiaSet: React.FC<{size: number; color?: string}> = ({size, color = C.white}) => (
  <svg width={size} height={size} viewBox="0 0 100 100"><polygon points="58,0 18,56 46,56 36,100 84,38 54,38 70,0" fill={color}/></svg>
);

export const Icon: React.FC<{ten?: string; size: number; mau?: string; style?: React.CSSProperties}> = ({ten, size, mau, style}) =>
  ten ? <img src={staticFile(`icon/${ten}.png`)} style={{width: size, height: size, objectFit: 'contain', ...style}}/> : <span style={style}><TiaSet size={size} color={mau}/></span>;

// vệt tốc độ: các nét mảnh quét ngang
export const VetToc: React.FC<{f: number; t0: number; w: number; h: number; so?: number; mau?: string; huong?: 1 | -1}> = ({f, t0, w, h, so = 5, mau = C.white, huong = 1}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: w, height: h, pointerEvents: 'none'}}>
    {Array.from({length: so}, (_, i) => {
      const t = t0 + (i % 3) * 1.5, y = ((i * 0.618 + 0.1) % 1) * h, len = w * (0.25 + ((i * 37) % 10) / 25);
      const p = ip(f, t, t + 8, 0, 1, E.out), x = huong > 0 ? -len + p * (w + len) : w - p * (w + len);
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: len, height: 3 + (i % 2) * 3, background: mau,
        opacity: (1 - p) * 0.9, transform: `skewX(${NGHIENG * 2}deg)`}}/>;
    })}
  </div>
);

// lóe trắng phủ trong khối (đặt trong phần tử có position: relative)
export const Loe: React.FC<{o: number; clip?: string}> = ({o, clip}) =>
  o > 0.01 ? <div style={{position: 'absolute', inset: 0, background: C.white, opacity: o, clipPath: clip, mixBlendMode: 'normal'}}/> : null;

// nền toàn màn: đen, dải đỏ chéo lớn trôi chậm, sọc mảnh, mép tối
export const Nen: React.FC<{f: number; n: number; W: number; H: number}> = ({f, n, W, H}) => {
  const tr = ip(f, 0, n, 0, -60, Easing.linear);
  return (
    <div style={{position: 'absolute', inset: 0, background: C.black, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(115deg, rgba(255,255,255,0.035) 0 2px, transparent 2px 26px)'}}/>
      <div style={{position: 'absolute', left: W * 0.55 + tr, top: -H * 0.2, width: W * 0.22, height: H * 1.4, background: C.red, opacity: 0.16, transform: 'skewX(-24deg)'}}/>
      <div style={{position: 'absolute', left: W * 0.8 + tr * 1.6, top: -H * 0.2, width: W * 0.05, height: H * 1.4, background: C.red, opacity: 0.35, transform: 'skewX(-24deg)'}}/>
      <div style={{position: 'absolute', left: -W * 0.1 - tr, top: -H * 0.2, width: W * 0.03, height: H * 1.4, background: C.white, opacity: 0.06, transform: 'skewX(-24deg)'}}/>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)'}}/>
    </div>
  );
};

// vệt chém đỏ quét qua màn khi vào cảnh toàn màn
export const ChemVao: React.FC<{f: number; W: number; H: number}> = ({f, W, H}) => {
  if (f > 12) return null;
  const x = ip(f, 0, 10, -W * 0.6, W * 1.3, E.io);
  return (
    <>
      <div style={{position: 'absolute', left: x - W * 0.5, top: -H * 0.2, width: W * 0.5, height: H * 1.4, background: C.red, transform: 'skewX(-24deg)'}}/>
      <div style={{position: 'absolute', left: x, top: -H * 0.2, width: W * 0.04, height: H * 1.4, background: C.white, transform: 'skewX(-24deg)'}}/>
    </>
  );
};

// thời điểm (khung) mục hiện: theo mốc lời (ms) nếu có, không thì so le đều; luôn kịp trước khi hết
export const mocHien = (i: number, so: number, atMs: (number | null)[] | undefined, fps: number, n: number, bat = 6, cach = 5) => {
  const tre = Math.max(2, Math.min(cach, Math.floor((n * 0.55 - bat) / Math.max(1, so))));
  const mac = bat + i * tre;
  const t = atMs && atMs[i] !== null && atMs[i] !== undefined ? Math.round((atMs[i] as number) / 1000 * fps) : mac;
  return Math.max(bat - 2, Math.min(t, Math.max(bat, n - 22) + i));
};
