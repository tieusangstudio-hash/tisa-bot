// Cổng TISA: vẽ một graphic gốc ME01–ME20 (Magenta Explainer) hoặc mẫu MX (src/Tisa26.tsx, đủ 26 kiểu) ở khổ bất kỳ, nền trong suốt khi transparent=true.
// Mẫu ME khi trong suốt (overlay): cắt bỏ dải "brand" trên cùng (đường kẻ trang trí, brand rỗng) để khung bao chỉ còn nội dung.
import React from 'react';
import {Composition, AbsoluteFill, registerRoot} from 'remotion';
import {Graphic} from './src/Graphics';
import {Tisa26, laMoi} from './src/Tisa26';
import {Fonts} from './src/primitives';

const V: React.FC<any> = (p) => {
  const w = p.w, h = p.h, portrait = h > w;
  if (laMoi(p.templateId)) return <AbsoluteFill><Fonts/><Tisa26 {...p} durationMs={Math.round(p.giay * 1000)}/></AbsoluteFill>;
  const W = portrait ? 1000 : 1600, H = portrait ? 1550 : 900;
  const scale = Math.min(w / W, h / H);
  const cat = h / 2 - (H * scale) / 2 + 110 * scale; // hết dải brand (top 55 + cao ~30, trong hệ W×H)
  return (
    <AbsoluteFill>
      <Fonts/>
      <AbsoluteFill style={p.transparent ? {clipPath: `inset(${cat}px 0 0 0)`} : undefined}>
        <Graphic {...p} brand={p.brand ?? ''} demo={false} sound={false} durationMs={Math.round(p.giay * 1000)}/>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const R = () => <Composition id="TISA" component={V} width={1920} height={1080} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'ME02', w: 1920, h: 1080, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
