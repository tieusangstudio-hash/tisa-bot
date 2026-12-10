// Cổng TISA: vẽ một graphic gốc PM01–PM20 (thẻ 880×620 của bộ Proof Motion) ở khổ bất kỳ.
// transparent=true: chỉ thẻ, nền trong suốt (lớp phủ trên video). false: nền tối lưới của bộ + thẻ (+ tiêu đề head/sub nếu có).
import React from 'react';
import {Composition, AbsoluteFill, registerRoot} from 'remotion';
import {CardContent} from './src/Graphics';
import {TisaPM} from './src/TisaPM';
import {Background, Enter, Exit, Finish, Fonts, Text} from './src/primitives';
import {T} from './src/theme';

const CW = 880, CH = 620;
const V: React.FC<any> = (p) => {
  // bộ 26 kiểu TISA (src/TisaPM.tsx): vẽ thẳng ở khổ w×h
  if (p.k) return <AbsoluteFill><Fonts/><TisaPM {...p}/></AbsoluteFill>;
  const {w, h} = p; const doc = h > w; const g = {...p, sound: false};
  const card = (s: number, left: number, top: number) => (
    <div style={{position: 'absolute', left, top, width: CW, height: CH, transform: `scale(${s})`, transformOrigin: 'top left'}}>
      <Exit style={{position: 'absolute', inset: 0}}><Enter delay={.04} style={{position: 'absolute', inset: 0}}><CardContent {...g}/></Enter></Exit>
    </div>);
  if (p.transparent) {
    const s = doc ? (w * .84) / CW : (h * .6) / CH;
    return <AbsoluteFill><Fonts/>{card(s, (w - CW * s) / 2, (h - CH * s) / 2)}</AbsoluteFill>;
  }
  const head = p.head || p.sub;
  let s: number, l: number, t: number, hd: React.CSSProperties = {};
  if (doc) { s = (w * .86) / CW; l = (w - CW * s) / 2; t = head ? h * .36 : (h - CH * s) / 2; hd = {left: w * .074, right: w * .14, top: h * .13}; }
  else if (head) { s = (h * .7) / CH; l = w - CW * s - w * .06; t = (h - CH * s) / 2; hd = {left: w * .06, width: l - w * .1, top: h * .32}; }
  else { s = (h * .74) / CH; l = (w - CW * s) / 2; t = (h - CH * s) / 2; }
  const k = doc ? w / 1080 : h / 1080;
  return <AbsoluteFill style={{fontFamily: T.fonts.body}}><Fonts/>
    <Background kind={p.templateId === 'PM01' ? 'orange' : 'dark'}/>
    {head && <Exit style={{position: 'absolute', ...hd}}><Enter delay={.04}>
      {p.head && <Text italic size={(doc ? 78 : 92) * k} color={T.white}>{p.head}</Text>}
      {p.sub && <Text size={(doc ? 29 : 36) * k} color={T.muted} style={{marginTop: 22 * k}}>{p.sub}</Text>}
    </Enter></Exit>}
    {card(s, l, t)}
    <Finish/>
  </AbsoluteFill>;
};
const R = () => <Composition id="TISA" component={V} width={1920} height={1080} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'PM03', w: 1920, h: 1080, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
