import {AbsoluteFill, Sequence, useVideoConfig} from "remotion";
import {CtaOrbit, FormulaCard, HeroNumber, KeywordBurst, PainAlert, RevenueChart, SocialProof, StepStack} from "./Graphics";

export const SCENE_FRAMES = 90;
export const PREVIEW_FRAMES = SCENE_FRAMES * 8;

export const GraphicPackPreview: React.FC = () => {
  const {fps} = useVideoConfig();
  const premount = Math.round(fps * 0.5);
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={SCENE_FRAMES} premountFor={premount}><HeroNumber duration={SCENE_FRAMES}/></Sequence>
      <Sequence from={SCENE_FRAMES} durationInFrames={SCENE_FRAMES} premountFor={premount}><RevenueChart duration={SCENE_FRAMES}/></Sequence>
      <Sequence from={SCENE_FRAMES * 2} durationInFrames={SCENE_FRAMES} premountFor={premount}><FormulaCard duration={SCENE_FRAMES}/></Sequence>
      <Sequence from={SCENE_FRAMES * 3} durationInFrames={SCENE_FRAMES} premountFor={premount}><SocialProof duration={SCENE_FRAMES}/></Sequence>
      <Sequence from={SCENE_FRAMES * 4} durationInFrames={SCENE_FRAMES} premountFor={premount}><PainAlert duration={SCENE_FRAMES}/></Sequence>
      <Sequence from={SCENE_FRAMES * 5} durationInFrames={SCENE_FRAMES} premountFor={premount}><StepStack duration={SCENE_FRAMES}/></Sequence>
      <Sequence from={SCENE_FRAMES * 6} durationInFrames={SCENE_FRAMES} premountFor={premount}><CtaOrbit duration={SCENE_FRAMES}/></Sequence>
      <Sequence from={SCENE_FRAMES * 7} durationInFrames={SCENE_FRAMES} premountFor={premount}><KeywordBurst duration={SCENE_FRAMES}/></Sequence>
    </AbsoluteFill>
  );
};
