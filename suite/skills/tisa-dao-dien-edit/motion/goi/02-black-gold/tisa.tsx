// Cổng TISA: vẽ một graphic gốc bộ Black–Gold (8 component) ở khổ bất kỳ, nền trong suốt khi transparent=true.
// Bộ gốc thiết kế cho 1080×1920: dọc vẽ đúng khổ thiết kế rồi phóng theo chiều ngang;
// ngang vẽ trên khung 1920×1080, nội dung giữa (padding 18%), nền phủ hết khung; lớp phủ chữ thì nới khung ảo cho từ khóa vừa 1 dòng.
import React from 'react';
import {Composition, AbsoluteFill, registerRoot, staticFile, delayRender, continueRender, cancelRender} from 'remotion';
import {CtaOrbit, FormulaCard, HeroNumber, KeywordBurst, PainAlert, RevenueChart, SocialProof, StepStack} from './src/Graphics';
import {ShellCtx} from './src/Layers';
import {SfxOn} from './src/Sfx';
import {MOI} from './src/tisa/Mau';

const MAU: Record<string, React.FC<any>> = {HeroNumber, RevenueChart, FormulaCard, SocialProof, PainAlert, StepStack, CtaOrbit, KeywordBurst};

const Fonts: React.FC = () => {
  const [h] = React.useState(() => delayRender('Fonts Black-Gold'));
  React.useEffect(() => {
    Promise.all([
      ['TisaDisplay', 'BeVietnamPro-Black.ttf', '900'], ['TisaDisplay', 'BeVietnamPro-ExtraBold.ttf', '800'],
      ['TisaBody', 'BeVietnamPro-Regular.ttf', '400'], ['TisaBody', 'BeVietnamPro-SemiBold.ttf', '600'],
    ].map(async ([family, file, weight]) => {
      const f = new FontFace(family, `url("${staticFile('fonts/' + file)}")`, {weight});
      await f.load(); (document.fonts as any).add(f);
    })).then(() => continueRender(h)).catch(cancelRender);
  }, [h]);
  return null;
};

const V: React.FC<any> = (p) => {
  const {w, h, fps, giay, templateId, transparent, atMs, tren, ...props} = p;
  if (Array.isArray(atMs)) props.at = atMs.map((x: number) => Math.round(x * fps / 1000));
  // mẫu TISA mới: vẽ thẳng ở khổ thật, tự đo chữ
  const M = MOI[templateId];
  if (M) return <AbsoluteFill style={{background: 'transparent'}}><Fonts/><SfxOn.Provider value={false}><M {...props} transparent={!!transparent}/></SfxOn.Provider></AbsoluteFill>;
  const C = MAU[templateId] ?? KeywordBurst;
  const doc = h >= w;
  let vw = doc ? 1080 : 1920;
  let pad = doc ? undefined : '80px 18%';
  if (transparent) {
    // lớp phủ chữ: cỡ chữ gốc cố định (132/118px) -> nới khung ảo để từ khóa nằm 1 dòng (câu rất dài: 2 dòng)
    if (!doc) vw = 2400;
    pad = tren ? `${doc ? 110 : 40}px 78px 0` : '180px 78px 210px';
    const chu = String(templateId === 'PainAlert' ? props.title ?? '' : props.keyword ?? '');
    const dai = Math.max(0, ...chu.split('\n').map((x) => x.length)) * (templateId === 'PainAlert' ? 84 : 94);
    const can = dai > 2.2 * (vw - 156) ? dai / 1.9 : dai;
    vw = Math.max(vw, can + 156);
  }
  const vh = Math.round(vw * h / w), s = w / vw;
  return (
    <AbsoluteFill style={{background: 'transparent'}}>
      <Fonts/>
      <div style={{position: 'absolute', left: 0, top: 0, width: vw, height: vh, transform: `scale(${s})`, transformOrigin: '0 0'}}>
        <SfxOn.Provider value={false}>
          <ShellCtx.Provider value={{transparent: !!transparent, hideLabel: true, padding: pad, tren: !!tren}}>
            <C {...props} duration={Math.max(1, Math.round(giay * fps))}/>
          </ShellCtx.Provider>
        </SfxOn.Provider>
      </div>
    </AbsoluteFill>
  );
};

const R = () => <Composition id="TISA" component={V} width={1080} height={1920} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'KeywordBurst', w: 1080, h: 1920, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
