// Cổng TISA: vẽ một graphic gốc M01–M18 (bộ Kem Cam, sân khấu 1080×1920) ở khổ bất kỳ.
// Dọc: đúng tọa độ gốc. Ngang: sân khấu 1080 rộng được dời/co để cụm nội dung nằm giữa khung.
// transparent=true: chỉ nhãn/chữ (lớp phủ, chế độ overlay của bộ). false: nền kem + glow cam của bộ (chế độ full).
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Composition, cancelRender, continueRender, delayRender, registerRoot, staticFile} from 'remotion';
import {catalog} from './src/catalog';
import {Graphic} from './src/Templates';
import {TisaKC} from './src/TisaKC';
import {Background, Finish} from './src/primitives';

const css = `*{box-sizing:border-box}@font-face{font-family:BeVietnam;src:url('${staticFile('fonts/bevietnampro/BeVietnamPro-Regular.ttf')}');font-weight:400}@font-face{font-family:BeVietnam;src:url('${staticFile('fonts/bevietnampro/BeVietnamPro-ExtraBold.ttf')}');font-weight:800}@font-face{font-family:Lora;src:url('${staticFile('fonts/lora/Lora[wght].ttf')}');font-weight:400 700}@font-face{font-family:Lora;src:url('${staticFile('fonts/lora/Lora-Italic[wght].ttf')}');font-style:italic;font-weight:400 700}`;
const Fonts: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [h] = useState(() => delayRender('Load packaged Vietnamese fonts'));
  useEffect(() => { Promise.all([document.fonts.load('800 40px BeVietnam'), document.fonts.load('700 40px Lora'), document.fonts.load('italic 700 40px Lora')]).then(() => continueRender(h)).catch((e) => cancelRender(e)); }, [h]);
  return <><style>{css}</style>{children}</>;
};

const V: React.FC<any> = (p) => {
  // bộ 26 kiểu TISA (src/TisaKC.tsx): vẽ thẳng ở khổ w×h
  if (p.k) return <AbsoluteFill><Fonts><TisaKC {...p}/></Fonts></AbsoluteFill>;
  const {w, h} = p; const doc = h > w; const id = p.templateId || p.id || 'M13';
  const preset = catalog.find((x) => x.id === id) ?? catalog[12];
  const mode = p.transparent ? 'overlay' : 'full';
  const g: any = {...preset, title: '', subtitle: '', items: [], images: undefined, media: undefined, ...p, id, mode, sound: false, transparent: true};
  const n = (g.items || []).length;
  // vùng nội dung theo tọa độ sân khấu
  const vung: [number, number] = id === 'M17' ? [1040, 1560] : mode === 'overlay' ? [1050, 1400]
    : id === 'M04' ? [470, 470 + 160 + Math.max(1, n) * 135] : id === 'M02' ? [470, 1060] : [470, 1300];
  let k = 1, left = 0, top = 0;
  if (doc) { k = w / 1080; if (mode === 'full') top = Math.max(0, h / 2 - k * (vung[0] + vung[1]) / 2); }
  else { k = Math.min(1.15, (h * .88) / (vung[1] - vung[0])); left = (w - 1080 * k) / 2; top = h / 2 - k * (vung[0] + vung[1]) / 2; }
  return <AbsoluteFill><Fonts>
    {!p.transparent && <Background/>}
    <div style={{position: 'absolute', left, top, width: 1080, height: 1920, transform: `scale(${k})`, transformOrigin: 'top left'}}><Graphic {...g}/></div>
    {!p.transparent && <Finish/>}
  </Fonts></AbsoluteFill>;
};
const R = () => <Composition id="TISA" component={V} width={1920} height={1080} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'M13', w: 1920, h: 1080, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
