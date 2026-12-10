// Cổng TISA: vẽ một graphic gốc GS01–GS24 hoặc mẫu GX (Tisa26.tsx, đủ 26 kiểu) ở khổ bất kỳ, nền trong suốt khi transparent=true.
import React from 'react';
import {Composition, AbsoluteFill, registerRoot} from 'remotion';
import {Graphic} from './src/Graphics';
import {Tisa26, laMoi} from './src/Tisa26';
import {Fonts} from './src/primitives';
const V: React.FC<any> = (p) => <AbsoluteFill><Fonts/>{laMoi(p.templateId)
  ? <Tisa26 {...p} durationMs={Math.round(p.giay * 1000)}/>
  : <Graphic {...p} sound={false} durationMs={Math.round(p.giay * 1000)}/>}</AbsoluteFill>;
const R = () => <Composition id="TISA" component={V} width={1920} height={1080} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'GS01', w: 1920, h: 1080, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
