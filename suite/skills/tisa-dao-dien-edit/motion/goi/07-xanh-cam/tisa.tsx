// Cổng TISA: vẽ một template gốc bộ XANH-CAM (Mẫu 01) ở khổ bất kỳ.
// props: templateId (HookGlass, KeywordCaption, Comparison, Warning, ChapterTransition, Conclusion,
//        StatHighlight, ProcessFlow, Checklist, SocialProof) + props của mẫu + w,h,fps,giay, zoom (tùy).
// transparent=true: chỉ còn thẻ kính (overlayOnly) trên nền trong suốt — bộ gốc chỉ cho ChapterTransition toàn màn.
// Âm thanh tắt (TemplateSound tự im trong cổng TISA).
import React from 'react';
import {AbsoluteFill, Composition, continueRender, delayRender, cancelRender, registerRoot, staticFile} from 'remotion';
import {HookGlass} from './src/templates/HookGlass';
import {KeywordCaption} from './src/templates/KeywordCaption';
import {Comparison} from './src/templates/Comparison';
import {Warning} from './src/templates/Warning';
import {ChapterTransition} from './src/templates/ChapterTransition';
import {Conclusion} from './src/templates/Conclusion';
import {StatHighlight} from './src/templates/StatHighlight';
import {ProcessFlow} from './src/templates/ProcessFlow';
import {Checklist} from './src/templates/Checklist';
import {SocialProof} from './src/templates/SocialProof';
import {theme} from './src/theme';
import {MOI} from './src/tisa/Mau';

const Fonts: React.FC = () => {
  const [h] = React.useState(() => delayRender('Be Vietnam Pro'));
  React.useEffect(() => {
    Promise.all([['Regular', '400'], ['SemiBold', '600'], ['Bold', '700'], ['ExtraBold', '800']].map(async ([f, w]) => {
      const font = new FontFace('Be Vietnam Pro', `url("${staticFile(`fonts/BeVietnamPro-${f}.woff2`)}")`, {weight: w});
      await font.load(); (document.fonts as any).add(font);
    })).then(() => continueRender(h)).catch(cancelRender);
  }, [h]);
  return null;
};

const MAU: Record<string, React.FC<any>> = {HookGlass, KeywordCaption, Comparison, Warning, ChapterTransition: ChapterTransition as React.FC<any>,
  Conclusion, StatHighlight, ProcessFlow, Checklist, SocialProof};

const V: React.FC<any> = (p) => {
  // mẫu TISA mới: vẽ thẳng ở khổ thật, tự đo chữ
  const M = MOI[p.templateId];
  if (M) {
    const at = Array.isArray(p.atMs) ? p.atMs.map((x: number) => Math.round(x * p.fps / 1000)) : undefined;
    return <AbsoluteFill style={{backgroundColor: 'transparent'}}><Fonts/><M {...p} at={at} transparent={!!p.transparent}/></AbsoluteFill>;
  }
  const C = MAU[p.templateId];
  const chuong = p.templateId === 'ChapterTransition';
  const trong = Boolean(p.transparent);
  const doc = p.w < p.h;
  const z = Number(p.zoom) || 1;
  // Bộ gốc thiết kế khổ 1080×1920. Toàn màn: khung ảo phủ cả khổ (cạnh ngắn = 1080).
  // Thẻ chồng: giữ cột thiết kế rộng 1080; khổ ngang thu theo chiều cao (khung ảo cao 1200).
  const k = (chuong && !trong ? Math.min(p.w, p.h) / 1080 : doc ? p.w / 1080 : p.h / 1200) * z;
  const vw = chuong && !trong ? p.w / k : 1080, vh = p.h / k;
  const props = {accent: 'cyan', kicker: '', title: '', highlight: '', caption: '', ...p,
    // không bao giờ vẽ người giả (PortraitPlaceholder): thẻ thường luôn overlayOnly
    overlayOnly: chuong ? trong : true};
  return <AbsoluteFill style={{backgroundColor: trong ? 'transparent' : theme.colors.bg}}><Fonts/>
    <div style={{position: 'absolute', top: 0, left: (p.w - vw * k) / 2, width: vw, height: vh, transform: `scale(${k})`, transformOrigin: '0 0'}}>
      {C ? <C {...props}/> : null}
    </div></AbsoluteFill>;
};
const R = () => <Composition id="TISA" component={V} width={1080} height={1920} fps={30} durationInFrames={150}
  defaultProps={{templateId: 'HookGlass', w: 1080, h: 1920, fps: 30, giay: 5, transparent: false}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
