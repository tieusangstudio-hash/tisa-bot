// Bộ công cụ cho các mẫu TISA mới (không mang hình dạng riêng): đo chữ thật bằng canvas, ngắt dòng,
// lò xo, mốc ra, và khung đặt (giữa / trên / thẻ dưới). Mọi số đo tính theo px thật của khung hình.
import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, type SpringConfig} from 'remotion';

export type Bo = {f: number; W: number; H: number; fps: number; D: number; doc: boolean; u: number};
export const useBo = (): Bo => {
  const f = useCurrentFrame();
  const {width: W, height: H, fps, durationInFrames: D} = useVideoConfig();
  return {f, W, H, fps, D, doc: H > W, u: Math.min(W, H) / 1080};
};

// ---- đo + ngắt chữ ----
let cv: HTMLCanvasElement | null = null;
export const doChu = (t: string, px: number, font: string, weight: number | string = 900, ls = 0) => {
  cv = cv || document.createElement('canvas');
  const c = cv.getContext('2d')!;
  c.font = `${weight} ${px}px ${font}`;
  return c.measureText(t).width + ls * px * Math.max(0, [...t].length - 1);
};

export const ngat = (t: string, px: number, maxW: number, font: string, weight: number | string = 900, ls = 0): string[] => {
  const ra: string[] = [];
  for (const doan of String(t ?? '').split('\n')) {
    const tu = doan.split(/\s+/).filter(Boolean);
    let dong = '';
    for (const w of tu) {
      const thu = dong ? dong + ' ' + w : w;
      if (dong && doChu(thu, px, font, weight, ls) > maxW) { ra.push(dong); dong = w; } else dong = thu;
    }
    ra.push(dong);
  }
  return ra.length ? ra : [''];
};

// cỡ chữ lớn nhất (từ max xuống min) để chữ nằm trong maxW và tối đa `dong` dòng; dòng ngắn không bị cắt chữ
export const vua = (t: string, o: {maxW: number; max: number; min?: number; font: string; weight?: number | string; ls?: number; dong?: number}) => {
  const min = o.min ?? o.max * 0.35, dong = o.dong ?? 2, w = o.weight ?? 900, ls = o.ls ?? 0;
  for (let px = o.max; px >= min; px *= 0.95) {
    const lines = ngat(t, px, o.maxW, o.font, w, ls);
    if (lines.length <= dong && lines.every((l) => doChu(l, px, o.font, w, ls) <= o.maxW)) return {px, lines};
  }
  // vẫn dài: cỡ nhỏ nhất, thêm dòng, và thu tiếp nếu một từ đơn lẻ vẫn tràn
  let px = min; let lines = ngat(t, px, o.maxW, o.font, w, ls);
  const rong = Math.max(...lines.map((l) => doChu(l, px, o.font, w, ls)));
  if (rong > o.maxW) { px *= o.maxW / rong; lines = ngat(t, px, o.maxW, o.font, w, ls); }
  return {px, lines};
};
// cỡ chữ chung cho nhiều chuỗi (danh sách cùng cỡ)
export const vuaNhieu = (ts: string[], o: {maxW: number; max: number; min?: number; font: string; weight?: number | string; ls?: number; dong?: number}) =>
  Math.min(...ts.map((t) => vua(t, o).px));

// ---- chuyển động ----
export const lo = (f: number, fps: number, tre = 0, cfg: Partial<SpringConfig> = {damping: 16, stiffness: 150, mass: 0.8}) =>
  spring({frame: f - tre, fps, config: cfg});
export const noi = (v: number, a: number[], b: number[], ease?: (x: number) => number) =>
  interpolate(v, a, b, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
// 1 -> 0 ở 0.3 giây cuối (mẫu tự ra; lõi vẫn có hiệu ứng ra riêng)
export const ra = (b: Bo, giay = 0.3) => noi(b.f, [b.D - Math.round(b.fps * giay), b.D - 1], [1, 0]);
// mốc xuất hiện của mục i: theo lời (at, khung) nếu có, không thì so le đều
export const moc = (i: number, at: number[] | undefined, dau: number, buoc: number) => (at && at[i] != null ? at[i] : dau + i * buoc);

// ---- khung đặt ----
// vi: 'giua' = giữa khung (lõi tự dời né mặt); 'tren' = dải trên (đang chiếu cảnh quay màn hình); 'duoi' = vùng một phần ba dưới
export const Dat: React.FC<{vi?: 'giua' | 'tren' | 'duoi' | 'duoi-trai'; children: React.ReactNode; style?: React.CSSProperties}> = ({vi = 'giua', children, style}) => {
  const {W, H, doc} = useBo();
  const top = vi === 'tren' ? H * (doc ? 0.07 : 0.05) : undefined;
  const bottom = vi === 'duoi' || vi === 'duoi-trai' ? H * (doc ? 0.24 : 0.14) : undefined;
  return (
    <div style={{position: 'absolute', left: 0, width: W, top: vi === 'giua' ? 0 : top, bottom, height: vi === 'giua' ? H : undefined,
      display: 'flex', alignItems: vi === 'giua' ? 'center' : vi === 'tren' ? 'flex-start' : 'flex-end',
      justifyContent: vi === 'duoi-trai' ? 'flex-start' : 'center', paddingLeft: vi === 'duoi-trai' ? W * (doc ? 0.07 : 0.06) : 0, ...style}}>
      {children}
    </div>
  );
};

// hộp nội dung cho mẫu bảng: full = vùng lớn giữa khung; nho = dải gọn phía trên (khi đang chiếu cảnh quay màn hình)
export const hop = (b: Bo, nho: boolean) => nho
  ? {w: b.W * (b.doc ? 0.92 : 0.84), h: b.H * (b.doc ? 0.26 : 0.4)}
  : {w: b.W * (b.doc ? 0.86 : 0.8), h: b.H * (b.doc ? 0.62 : 0.76)};

export const ds = (x: unknown): string[] => (Array.isArray(x) ? x.map((v) => String(v ?? '')).filter(Boolean) : []);
