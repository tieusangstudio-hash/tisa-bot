// Cổng TISA: vẽ một graphic gốc SM01–SM20 (Semantic Motion) ở khổ bất kỳ.
// transparent=true (overlay): chỉ thẻ CardContent 880×620 (như composition Overlay gốc), co theo khổ.
// transparent=false (toàn màn): bố cục cảnh "graphic" của Job.tsx gốc — nền + (headline) + thẻ;
//   khổ dọc giữ đúng vị trí gốc (1080×1920), khổ ngang đặt headline bên trái, thẻ bên phải.
import React from 'react';
import {Composition, AbsoluteFill, registerRoot} from 'remotion';
import {CardContent} from './src/Graphics';
import {Background, Enter, Exit, Finish, Fonts, Text} from './src/primitives';
import {T} from './src/theme';
import {Bo26} from './src/Bo26';

const V: React.FC<any> = (p) => {
  if (p.kieu) return <Bo26 {...p}/>; // 26 kiểu TISA viết riêng cho bộ (src/Bo26.tsx)
  const {w, h} = p;
  const portrait = h > w;
  const g = {...p, title: p.title ?? '', subtitle: p.subtitle ?? '', sound: false};
  const head: string = p.headline ?? '';
  if (p.transparent) {
    const k = portrait ? (w / 1080) * 0.85 : (h / 1080) * 1.0;
    return (
      <AbsoluteFill>
        <Fonts/>
        <Exit style={{position: 'absolute', left: (w - 880 * k) / 2, top: (h - 620 * k) / 2, width: 880 * k, height: 620 * k}}>
          <Enter delay={0.04}>
            <div style={{transform: `scale(${k})`, transformOrigin: 'top left', width: 880, height: 620}}><CardContent {...g}/></div>
          </Enter>
        </Exit>
      </AbsoluteFill>
    );
  }
  // toàn màn: khung thiết kế 1080×1920 (dọc) hoặc 1920×1080 (ngang), co theo khổ thật
  const DW = portrait ? 1080 : 1920, DH = portrait ? 1920 : 1080;
  const s = Math.min(w / DW, h / DH);
  let card: React.CSSProperties, cs: number, header: React.CSSProperties;
  if (portrait) {
    cs = head ? 1 : 1.1;
    card = {left: (1080 - 880 * cs) / 2, top: head ? 700 : (1920 - 620 * cs) / 2, width: 880 * cs, height: 620 * cs};
    header = {left: 80, right: 170, top: 220};
  } else if (head) {
    cs = 1.12;
    card = {left: 1920 - 80 - 880 * cs, top: (1080 - 620 * cs) / 2, width: 880 * cs, height: 620 * cs};
    header = {left: 90, width: 1920 - 80 - 880 * cs - 160, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center'};
  } else {
    cs = 1.35;
    card = {left: (1920 - 880 * cs) / 2, top: (1080 - 620 * cs) / 2, width: 880 * cs, height: 620 * cs};
    header = {};
  }
  return (
    <AbsoluteFill style={{background: T.dark, fontFamily: T.fonts.body}}>
      <Fonts/>
      <Background/>
      <div style={{position: 'absolute', left: (w - DW * s) / 2, top: (h - DH * s) / 2, width: DW, height: DH, transform: `scale(${s})`, transformOrigin: 'top left'}}>
        {head && <Enter delay={0.04} style={{position: 'absolute', ...header}}><Text size={67}>{head}</Text>{p.headline_phu && <Text size={29} color={T.muted} style={{marginTop: 24}}>{p.headline_phu}</Text>}</Enter>}
        <Exit style={{position: 'absolute', ...card}}>
          <Enter delay={0.12}><div style={{transform: `scale(${cs})`, transformOrigin: 'top left', width: 880, height: 620}}><CardContent {...g}/></div></Enter>
        </Exit>
      </div>
      <Finish/>
    </AbsoluteFill>
  );
};
const R = () => <Composition id="TISA" component={V} width={1080} height={1920} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'SM01', w: 1080, h: 1920, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
