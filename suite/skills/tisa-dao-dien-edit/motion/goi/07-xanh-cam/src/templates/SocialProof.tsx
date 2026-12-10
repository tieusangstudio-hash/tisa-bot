import {AbsoluteFill} from 'remotion';
import {Entrance, GlassCard, Kicker, Stage, Underline} from '../components/Shared';
import {TemplateSound} from '../components/Sound';
import {theme} from '../theme';
import type {BaseTemplateProps} from '../types';

export const SocialProof: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  highlight,
  caption,
  accent,
  overlayOnly,
}) => (
  <Stage overlayOnly={overlayOnly}>
    <AbsoluteFill style={{padding: '188px 76px 250px'}}>
      <Entrance delay={4}>
        <GlassCard accent={accent} style={{padding: '44px 48px 46px'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <Kicker>{kicker}</Kicker>
            <div style={{color: theme.colors.orange, fontSize: 26, letterSpacing: 4}}>★★★★★</div>
          </div>
          <Entrance delay={14} distance={30}>
            <div style={{marginTop: 34, color: theme.colors.white, fontSize: 58, fontWeight: 800, letterSpacing: -2.2, lineHeight: 1.14}}>“{title}”</div>
          </Entrance>
          <Underline accent={accent} delay={28} />
          <Entrance delay={46} distance={24}>
            <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 34}}>
              <div style={{display: 'grid', placeItems: 'center', width: 60, height: 60, borderRadius: '50%', background: 'linear-gradient(145deg, #28C7F4, #FF7047)', color: theme.colors.ink, fontSize: 22, fontWeight: 800}}>HV</div>
              <div>
                <div style={{color: theme.colors.cyan, fontSize: 24, fontWeight: 800, letterSpacing: 1.5}}>{highlight}</div>
                <div style={{marginTop: 5, color: theme.colors.textDim, fontSize: 23, fontWeight: 600}}>{caption}</div>
              </div>
            </div>
          </Entrance>
        </GlassCard>
      </Entrance>
    </AbsoluteFill>
    <TemplateSound sound="social-proof" />
  </Stage>
);
