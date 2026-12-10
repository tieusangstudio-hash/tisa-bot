import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {
  Entrance,
  GlassCard,
  Kicker,
  Stage,
  Underline,
  WordLine,
} from '../components/Shared';
import {TemplateSound} from '../components/Sound';
import {theme} from '../theme';
import type {BaseTemplateProps} from '../types';

export const Warning: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  highlight,
  caption,
  overlayOnly,
}) => {
  const frame = useCurrentFrame();
  const sweep = interpolate(frame, [4, 24], [-110, 118], {
    easing: theme.ease.out,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Stage overlayOnly={overlayOnly}>
      <AbsoluteFill style={{padding: '230px 76px 250px'}}>
        <Entrance delay={4}>
          <GlassCard accent="orange" style={{padding: '48px 48px 46px'}}>
            <div
              style={{
                position: 'absolute',
                top: 0,
                right: sweep,
                width: 210,
                height: '100%',
                rotate: '16deg',
                background:
                  'linear-gradient(90deg, transparent, rgba(255,112,71,0.12), transparent)',
              }}
            />
            <Entrance delay={9} distance={24}>
              <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
                <div
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    width: 48,
                    height: 48,
                    borderRadius: 16,
                    color: theme.colors.orange,
                    border: `2px solid ${theme.colors.orange}`,
                    fontSize: 29,
                    fontWeight: 800,
                  }}
                >
                  !
                </div>
                <Kicker>{kicker}</Kicker>
              </div>
            </Entrance>
            <div style={{height: 28}} />
            <WordLine
              text={title}
              highlight={highlight}
              accent="orange"
              delay={14}
              fontSize={82}
            />
            <Underline accent="orange" delay={31} />
            {caption ? <Entrance delay={54} distance={24}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  marginTop: 30,
                  padding: '16px 22px',
                  borderRadius: 20,
                  background: 'rgba(38,18,14,0.72)',
                  border: '1px solid rgba(255,112,71,0.34)',
                  color: theme.colors.white,
                  fontSize: 28,
                  fontWeight: 700,
                  lineHeight: 1.35,
                }}
              >
                <span style={{color: theme.colors.orange, fontWeight: 800}}>RỦI RO</span>
                <span style={{color: theme.colors.textDim}}>•</span>
                <span>{caption}</span>
              </div>
            </Entrance> : null}
          </GlassCard>
        </Entrance>
      </AbsoluteFill>
      <TemplateSound sound="warning-alert" />
    </Stage>
  );
};
