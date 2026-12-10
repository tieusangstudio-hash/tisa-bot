import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {
  Entrance,
  Kicker,
  NumberBadge,
  Stage,
  WordLine,
} from '../components/Shared';
import {TemplateSound} from '../components/Sound';
import {theme} from '../theme';
import type {BaseTemplateProps} from '../types';

export const ChapterTransition = ({
  kicker,
  title,
  highlight,
  caption,
  accent,
  overlayOnly,
  badge = '05 / 06',
  number = '05',
}: BaseTemplateProps & {badge?: string; number?: string}) => {
  const frame = useCurrentFrame();
  const orbit = interpolate(frame, [0, 150], [-14, 18], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const numberDrift = interpolate(frame, [0, 150], [26, -22], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Stage chapter overlayOnly={overlayOnly}>
      <AbsoluteFill style={{padding: '250px 76px'}}>
        <div
          style={{
            position: 'absolute',
            right: -100,
            top: 170,
            width: 680,
            height: 680,
            borderRadius: '50%',
            border: '2px solid rgba(40,199,244,0.22)',
            rotate: `${orbit}deg`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 72,
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.13)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: 22,
              height: 22,
              borderRadius: '50%',
              left: 62,
              top: 116,
              background: theme.colors.cyan,
              boxShadow: '0 0 38px rgba(40,199,244,0.8)',
            }}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            right: 66,
            bottom: 150 + numberDrift,
            color: 'rgba(255,255,255,0.055)',
            fontSize: 490,
            fontWeight: 800,
            letterSpacing: -30,
            lineHeight: 0.8,
          }}
        >
          {number}
        </div>

        {badge ? <Entrance delay={5} distance={28}>
          <NumberBadge value={badge} accent={accent} />
        </Entrance> : null}
        <Entrance delay={12} distance={28} style={{marginTop: 34}}>
          <Kicker>{kicker}</Kicker>
        </Entrance>
        <div style={{height: 42}} />
        <WordLine
          text={title}
          highlight={highlight}
          accent={accent}
          delay={18}
          fontSize={104}
        />
        <Entrance delay={58} distance={28}>
          <div
            style={{
              marginTop: 52,
              maxWidth: 730,
              color: theme.colors.textDim,
              fontSize: 34,
              fontWeight: 500,
              lineHeight: 1.5,
            }}
          >
            {caption}
          </div>
        </Entrance>

        <Entrance
          delay={74}
          style={{position: 'absolute', left: 76, bottom: 264}}
          distance={22}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                style={{
                  width: index === 1 ? 82 : 14,
                  height: 7,
                  borderRadius: 99,
                  background:
                    index === 1 ? theme.colors.cyan : 'rgba(255,255,255,0.22)',
                }}
              />
            ))}
          </div>
        </Entrance>
      </AbsoluteFill>
      <TemplateSound sound="chapter-orbit" />
    </Stage>
  );
};
