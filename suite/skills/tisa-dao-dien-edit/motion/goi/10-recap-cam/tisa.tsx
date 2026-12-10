// Cổng TISA: vẽ một graphic gốc M01–M18 (bộ Recap Cam, sân khấu 1080×1920) ở khổ bất kỳ.
// Dọc: giữ đúng tọa độ gốc. Ngang: sân khấu 1080 rộng được co/dời để cụm nội dung nằm giữa khung.
// transparent=true: chỉ chữ/thẻ (lớp phủ). false: nền tối (lưới cho quote/gift/checklist) + nội dung.
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Composition, continueRender, delayRender, registerRoot, staticFile} from 'remotion';
import {presets} from './src/catalog';
import {Graphic} from './src/Templates';
import {Background, Finish} from './src/primitives';
import {Bo26} from './src/Bo26';

const fontCSS = `div{box-sizing:border-box;}@font-face{font-family:BeVietnam;src:url('${staticFile('fonts/BeVietnamPro-ExtraBold.woff2')}') format('woff2');font-weight:800;font-display:block;}@font-face{font-family:BeVietnam;src:url('${staticFile('fonts/BeVietnamPro-Regular.woff2')}') format('woff2');font-weight:400;font-display:block;}`;
const FontGate: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [h] = useState(() => delayRender('Vietnamese fonts'));
  useEffect(() => { Promise.all([document.fonts.load('800 64px BeVietnam'), document.fonts.load('400 32px BeVietnam')]).then(() => continueRender(h)); }, [h]);
  return <><style>{fontCSS}</style>{children}</>;
};

const OVER = ['hook', 'caption', 'condition', 'learning', 'badge'];
const V: React.FC<any> = (p) => {
  if (p.kieu) return <Bo26 {...p}/>; // 26 kiểu TISA viết riêng cho bộ (src/Bo26.tsx)
  const {w, h} = p; const doc = h > w;
  const id = p.templateId || p.id || 'M02';
  const preset = presets.find((x) => x.id === id) ?? presets[1];
  // bỏ chữ/ảnh demo của preset: chỉ dùng chữ do khop truyền vào
  const g: any = {...preset, kicker: '', headline: '', accent: '', items: [], media: undefined, map: undefined, label: undefined,
    ...p, id, duration: p.giay, sound: false, transparent: true};
  const kind = preset.kind;
  const pos = g.position ?? .4; if (!doc && OVER.includes(kind)) g.position = .4;
  const n = (g.items || []).length;
  const vung: Record<string, [number, number]> = {
    hook: [230, 660], quote: [690, 1060], gift: [690, 1060], badge: [(g.position ?? pos) * 1920, (g.position ?? pos) * 1920 + 260],
    checklist: [340, n ? 750 + (Math.min(3, n) - 1) * 230 + 190 : 900], counter: [260, 1430],
  };
  const [y0, y1] = vung[kind] ?? [(g.position ?? pos) * 1920, (g.position ?? pos) * 1920 + 380];
  let k = 1, left = 0, top = 0, sw = 1080;
  if (doc) { k = w / 1080; }
  else {
    k = kind === 'checklist' || kind === 'counter' ? Math.min(1, (h * .9) / (y1 - y0)) : kind === 'quote' || kind === 'gift' ? 1.12 : 1;
    top = h / 2 - k * (y0 + y1) / 2;
    if (kind === 'hook') { sw = w / k; left = 0; } else left = (w - 1080 * k) / 2;
  }
  const grid = ['quote', 'gift', 'checklist'].includes(kind);
  return <AbsoluteFill><FontGate>
    {!p.transparent && <><Background grid={grid} red={kind === 'gift'}/></>}
    <div style={{position: 'absolute', left, top, width: sw, height: 1920, transform: `scale(${k})`, transformOrigin: 'top left'}}>
      <Graphic {...g}/>
    </div>
    {!p.transparent && <Finish/>}
  </FontGate></AbsoluteFill>;
};
const R = () => <Composition id="TISA" component={V} width={1920} height={1080} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'M02', w: 1920, h: 1080, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
