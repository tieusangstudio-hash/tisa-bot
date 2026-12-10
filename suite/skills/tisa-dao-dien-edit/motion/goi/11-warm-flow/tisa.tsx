// Cổng TISA: vẽ một graphic gốc WF01–WF18 (bộ Warm Flow, sân khấu 1080×1920) ở khổ bất kỳ.
// Dọc: đúng tọa độ gốc. Ngang: sân khấu được co để cụm nội dung (vùng theo mẫu) nằm giữa khung.
// transparent=false: nền kem/tối/cam của bộ trải hết khung + dòng phụ (subtitle) đặt ngay dưới nội dung.
import React from 'react';
import {AbsoluteFill, Composition, registerRoot} from 'remotion';
import {Graphic} from './src/Graphics';
import {TisaWF} from './src/TisaWF';
import {Background, Finish, Fonts, Foot} from './src/primitives';

// vùng nội dung (y trên sân khấu 1080×1920) của từng mẫu
const vung = (id: string, n: number): [number, number] => ({
  WF01: [370, 1330], WF03: [190, 1460], WF04: [340, 960], WF05: [190, 1450], WF12: [190, 600 + Math.max(1, n) * 205],
  WF14: [590, 1260], WF15: [190, 620 + Math.max(1, n) * 280 - 140], WF16: [190, 1430], WF18: [700, 960],
} as Record<string, [number, number]>)[id] ?? [190, 1460];

const V: React.FC<any> = (p) => {
  // bộ 26 kiểu TISA (src/TisaWF.tsx): vẽ thẳng ở khổ w×h
  if (p.k) return <AbsoluteFill><Fonts/><TisaWF {...p}/></AbsoluteFill>;
  const {w, h} = p; const doc = h > w; const id = p.templateId || 'WF04';
  const n = (p.labels || []).length;
  const [y0, y1] = vung(id, n);
  const sub = p.subtitle || '';
  const yb = sub ? y1 + 140 : y1;
  let k: number, left: number, top: number;
  if (doc) { k = w / 1080; left = 0; top = 0; }
  else { k = Math.min(1.1, (h * .92) / (yb - y0)); left = (w - 1080 * k) / 2; top = h / 2 - k * (y0 + yb) / 2; }
  const dark = ['WF01', 'WF04'].includes(id), orange = ['WF02', 'WF17'].includes(id);
  return <AbsoluteFill><Fonts/>
    {!p.transparent && <Background dark={dark} orange={orange}/>}
    <div style={{position: 'absolute', left, top, width: 1080, height: 1920, transform: `scale(${k})`, transformOrigin: 'top left'}}>
      <Graphic {...p} templateId={id} subtitle={sub} sound={false} transparent/>
      {!p.transparent && sub && <div style={{position: 'absolute', left: 0, right: 0, top: doc ? 0 : y1 + 30, height: doc ? 1920 : 300, fontFamily: 'Be Vietnam Pro'}}><Foot text={sub} dark={dark}/></div>}
    </div>
    {!p.transparent && <Finish/>}
  </AbsoluteFill>;
};
const R = () => <Composition id="TISA" component={V} width={1920} height={1080} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'WF04', w: 1920, h: 1080, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
