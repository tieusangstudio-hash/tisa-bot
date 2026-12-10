// Cổng TISA: vẽ một mẫu gốc bộ TISA Navy Motion (M01–M18) ở khổ bất kỳ.
// props: templateId (M01…M18) + props của Motion (title, detail, accent, icon, value, unit, steps, labels, tag, note,
//        hostMode) + w,h,fps,giay, zoom (tùy).
// transparent=true: không vẽ nền (lớp chồng lên video người nói, thường kèm hostMode).
// Bộ gốc là khổ dọc 1080×1920; khổ ngang: nền phủ cả khung, cột thiết kế được cắt theo vùng có nội dung rồi thu cho vừa chiều cao.
import React from 'react';
import {AbsoluteFill, Composition, registerRoot} from 'remotion';
import {Motion} from './src/Motion';
import {Fonts, Background, Finish} from './src/components';
import {Bo26} from './src/Bo26';

// vùng dọc (trên canvas 1080×1920) chứa nội dung của từng mẫu — dùng khi khổ ngang
const VUNG: Record<string, [number, number]> = {M01: [220, 760], M02: [140, 1420], M03: [1300, 1650], M04: [180, 1420], M05: [180, 1420],
  M06: [140, 1420], M07: [140, 1420], M08: [180, 1420], M09: [180, 1420], M10: [170, 1420], M12: [180, 1420], M15: [170, 1420], M16: [180, 1500], M17: [180, 1420], M18: [290, 1250]};
const VUNG_HOST: Record<string, [number, number]> = {M01: [220, 760], M02: [140, 640], M06: [140, 640], M07: [140, 640], M03: [1300, 1650], M16: [180, 1420]};

const V: React.FC<any> = (p) => {
  if (p.kieu) return <Bo26 {...p}/>; // 26 kiểu TISA viết riêng cho bộ (src/Bo26.tsx)
  const trong = Boolean(p.transparent);
  const doc = p.w < p.h;
  const z = Number(p.zoom) || 1;
  const vung = (p.hostMode ? VUNG_HOST[p.templateId] : null) || VUNG[p.templateId] || [0, 1920];
  // zoom < 1: cột thiết kế rộng hơn (1080/zoom) để chữ dài không xuống dòng, rồi thu lại cho vừa khung
  const cw = 1080 / z;
  let k: number, top: number;
  if (doc) { k = p.w / cw; top = (p.h - 1920 * k) / 2; }
  else {
    const cao = vung[1] - vung[0] + 120;
    k = Math.min(p.h / cao, p.w / cw);
    if (p.hostMode) k = Math.min(k, (p.h / 1080) * 1.2 * z); // lớp chồng khổ ngang: giữ cỡ chữ như khổ dọc, không phóng to
    top = (p.h - cao * k) / 2 - (vung[0] - 60) * k;
  }
  const left = (p.w - cw * k) / 2;
  const {w, h, fps, giay, zoom, transparent, ...mp} = p;
  return <AbsoluteFill><Fonts/>
    {!trong && <AbsoluteFill><Background variant={p.background || 'paper'}/></AbsoluteFill>}
    <div style={{position: 'absolute', left, top, width: cw, height: 1920, transform: `scale(${k})`, transformOrigin: '0 0'}}>
      <Motion {...mp} transparent sound={false}/>
    </div>
    {!trong && <Finish/>}
  </AbsoluteFill>;
};
const R = () => <Composition id="TISA" component={V} width={1080} height={1920} fps={30} durationInFrames={120}
  defaultProps={{templateId: 'M01', w: 1080, h: 1920, fps: 30, giay: 4, transparent: false}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
