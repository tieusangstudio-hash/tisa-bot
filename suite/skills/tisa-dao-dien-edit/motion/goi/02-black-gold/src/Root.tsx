import {Composition, Folder} from "remotion";
import {CtaOrbit, FormulaCard, HeroNumber, KeywordBurst, PainAlert, RevenueChart, SocialProof, StepStack} from "./Graphics";
import {GraphicPackPreview, PREVIEW_FRAMES, SCENE_FRAMES} from "./Preview";

const common = {durationInFrames: SCENE_FRAMES, fps: 30, width: 1080, height: 1920};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="TisaBlackGoldGraphicPack" component={GraphicPackPreview} durationInFrames={PREVIEW_FRAMES} fps={30} width={1080} height={1920}/>
    <Folder name="TISA-Black-Gold-Components">
      <Composition id="HeroNumber" component={HeroNumber} {...common} defaultProps={{duration: SCENE_FRAMES}}/>
      <Composition id="RevenueChart" component={RevenueChart} {...common} defaultProps={{duration: SCENE_FRAMES}}/>
      <Composition id="FormulaCard" component={FormulaCard} {...common} defaultProps={{duration: SCENE_FRAMES}}/>
      <Composition id="SocialProof" component={SocialProof} {...common} defaultProps={{duration: SCENE_FRAMES}}/>
      <Composition id="PainAlert" component={PainAlert} {...common} defaultProps={{duration: SCENE_FRAMES}}/>
      <Composition id="StepStack" component={StepStack} {...common} defaultProps={{duration: SCENE_FRAMES}}/>
      <Composition id="CtaOrbit" component={CtaOrbit} {...common} defaultProps={{duration: SCENE_FRAMES}}/>
      <Composition id="KeywordBurst" component={KeywordBurst} {...common} defaultProps={{duration: SCENE_FRAMES}}/>
    </Folder>
  </>
);
