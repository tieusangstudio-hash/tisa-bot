// Cổng TISA: vẽ một graphic gốc bộ Command Motion (đen–cam) ở khổ bất kỳ.
// props: templateId (hero-number, caption-punch, command-pill, …) + props của mẫu + w,h,fps,giay
//        zoom (tùy, <1 thu nhỏ nội dung khi chữ dài), transparent (true = bỏ nền, chỉ còn chữ/thẻ).
// Âm thanh tắt (Sfx tự im khi sound=false); nền trong suốt do Stage đọc transparent từ input props.
import React from 'react';
import {AbsoluteFill, Composition, continueRender, delayRender, cancelRender, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import {BeforeAfter} from './src/templates/BeforeAfter';
import {CaptionPunch} from './src/templates/CaptionPunch';
import {CommandPill} from './src/templates/CommandPill';
import {CTAEndCard} from './src/templates/CTAEndCard';
import {FocusCallout} from './src/templates/FocusCallout';
import {HeroNumber} from './src/templates/HeroNumber';
import {ProcessSteps} from './src/templates/ProcessSteps';
import {StatCounter} from './src/templates/StatCounter';
import {WarningCard} from './src/templates/WarningCard';
import {WaveformKeyword} from './src/templates/WaveformKeyword';
import {theme} from './src/theme';
import {MOI} from './src/tisa/Mau';

const Fonts: React.FC = () => {
  const [h] = React.useState(() => delayRender('Be Vietnam Pro'));
  React.useEffect(() => {
    Promise.all([['BeVietnamPro-Regular.woff2', '400'], ['BeVietnamPro-ExtraBold.woff2', '800 900']].map(async ([f, w]) => {
      const font = new FontFace('Be Vietnam Pro', `url("${staticFile('fonts/' + f)}")`, {weight: w});
      await font.load(); (document.fonts as any).add(font);
    })).then(() => continueRender(h)).catch(cancelRender);
  }, [h]);
  return null;
};

const S = (x: unknown, d = '') => (x === undefined || x === null ? d : String(x));
const scene = (p: any) => {
  switch (p.templateId) {
    case 'hero-number': return <HeroNumber eyebrow={S(p.eyebrow)} value={S(p.value)} subline={S(p.subline)}/>;
    case 'waveform-keyword': return <WaveformKeyword caption={S(p.caption)}/>;
    case 'caption-punch': return <CaptionPunch words={(p.words || []).map(String)}/>;
    case 'command-pill': return <CommandPill text={S(p.text)}/>;
    case 'focus-callout': return <FocusCallout label={S(p.label)}/>;
    case 'before-after': return <BeforeAfter leftTitle={S(p.leftTitle)} rightTitle={S(p.rightTitle)} leftNote={S(p.leftNote)} rightNote={S(p.rightNote)}/>;
    case 'process-steps': return <ProcessSteps steps={(p.steps || []).map(String)} label={S(p.label)}/>;
    case 'stat-counter': return <StatCounter target={Number(p.target ?? 0)} from={Number(p.from ?? 0)} suffix={S(p.suffix)} label={S(p.label)} decimals={Number(p.decimals ?? 0)}/>;
    case 'warning-card': return <WarningCard title={S(p.title)} detail={S(p.detail)}/>;
    case 'cta-end-card': return <CTAEndCard title={S(p.title)} cta={S(p.cta)} brand={S(p.brand)}/>;
    default: return null;
  }
};

// Giống GraphicFade của ProjectVideo gốc: mờ vào/ra 7–8 khung, thu nhẹ 1.035 -> 1.
const V: React.FC<any> = (p) => {
  const f = useCurrentFrame(); const n = Math.max(2, Math.round(p.giay * p.fps));
  // mẫu TISA mới (src/tisa/Mau.tsx): vẽ thẳng ở khổ thật, tự đo chữ, tự vào/ra
  const M = MOI[p.templateId];
  if (M) {
    const fps = p.fps || 30; const at = Array.isArray(p.atMs) ? p.atMs.map((x: number) => Math.round(x * fps / 1000)) : undefined;
    return <AbsoluteFill style={{backgroundColor: 'transparent'}}><Fonts/><M {...p} at={at}/></AbsoluteFill>;
  }
  const op = interpolate(f, [0, 7, n - 8, n], [0, 1, 1, 0], {easing: theme.ease.inOut, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const sc = interpolate(f, [0, n], [1.035, 1], {easing: theme.ease.out, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // bộ gốc thiết kế cho cạnh ngắn 1080px; zoom < 1 = vẽ trên khung ảo lớn hơn rồi thu lại cho vừa chữ dài
  const k = (Math.min(p.w, p.h) / 1080) * (Number(p.zoom) || 1);
  return <AbsoluteFill style={{backgroundColor: p.transparent ? 'transparent' : theme.colors.bg}}><Fonts/>
    <AbsoluteFill style={{opacity: op, scale: String(sc)}}>
      {/* tren = đang chiếu cảnh quay màn hình: đẩy khối lên dải trên (tâm ở 22% chiều cao) */}
      <div style={{position: 'absolute', left: 0, top: p.tren ? -p.h * 0.28 : 0, width: p.w / k, height: p.h / k, transform: `scale(${k})`, transformOrigin: '0 0'}}>{scene(p)}</div>
    </AbsoluteFill></AbsoluteFill>;
};
const R = () => <Composition id="TISA" component={V} width={1080} height={1920} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'hero-number', w: 1080, h: 1920, fps: 30, giay: 3, transparent: false, sound: false}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps)), props: {...props, sound: false}})}/>;
registerRoot(R);
