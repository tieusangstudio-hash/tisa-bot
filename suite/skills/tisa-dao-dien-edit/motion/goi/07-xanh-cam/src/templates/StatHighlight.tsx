import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Entrance, GlassCard, Kicker, Stage, Underline} from '../components/Shared';
import {TemplateSound} from '../components/Sound';
import {theme} from '../theme';
import type {BaseTemplateProps} from '../types';

export const StatHighlight: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  highlight,
  caption,
  accent,
  overlayOnly,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [18, 72], [0, 1], {
    easing: theme.ease.out,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Stage overlayOnly={overlayOnly}>
      <AbsoluteFill style={{padding: '190px 76px 250px'}}>
        <Entrance delay={4}>
          <GlassCard accent={accent} style={{padding: '44px 48px 46px'}}>
            <Kicker>{kicker}</Kicker>
            <div style={{display: 'flex', alignItems: 'flex-end', gap: 28, marginTop: 28}}>
              <Entrance delay={12} distance={34}>
                <div style={{color: theme.colors.cyan, fontSize: 142, fontWeight: 800, letterSpacing: -8, lineHeight: 0.92}}>
                  {highlight}
                </div>
              </Entrance>
              <Entrance delay={24} distance={28} style={{paddingBottom: 10}}>
                <div style={{maxWidth: 430, color: theme.colors.white, fontSize: 54, fontWeight: 800, letterSpacing: -2, lineHeight: 1.08}}>
                  {title}
                </div>
              </Entrance>
            </div>
            <Underline accent={accent} delay={30} />
            <div style={{height: 10, marginTop: 30, overflow: 'hidden', borderRadius: 99, background: 'rgba(255,255,255,0.10)'}}>
              <div style={{height: '100%', width: `${progress * 100}%`, borderRadius: 99, background: theme.colors.cyan, boxShadow: '0 0 26px rgba(40,199,244,0.55)'}} />
            </div>
            <Entrance delay={58} distance={22}>
              <div style={{marginTop: 24, color: theme.colors.textDim, fontSize: 28, fontWeight: 600}}>{caption}</div>
            </Entrance>
          </GlassCard>
        </Entrance>
      </AbsoluteFill>
      <TemplateSound sound="stat-rise" />
    </Stage>
  );
};
