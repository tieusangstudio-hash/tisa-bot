import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Entrance, Stage, accentColor} from '../components/Shared';
import {TemplateSound} from '../components/Sound';
import {theme} from '../theme';
import type {BaseTemplateProps} from '../types';

export const KeywordCaption: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  highlight,
  caption,
  accent,
  overlayOnly,
}) => {
  const frame = useCurrentFrame();
  const color = accentColor(accent);
  const words = title.split(' ');
  const highlightSet = new Set(highlight.toLowerCase().split(' '));
  const progress = interpolate(frame, [12, 112], [0.12, 1], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Stage overlayOnly={overlayOnly}>
      <AbsoluteFill style={{padding: '190px 76px 260px'}}>
        <Entrance delay={5} distance={28}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              color: theme.colors.textDim,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: 5,
              textTransform: 'uppercase',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                width: 46,
                height: 5,
                borderRadius: 99,
                background: color,
              }}
            />
            {kicker}
          </div>
        </Entrance>

        <div style={{position: 'absolute', left: 76, right: 76, top: 300}}>
          <Entrance delay={15} distance={42}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 14,
                padding: '24px 26px',
                borderRadius: 28,
                background: 'rgba(8,15,21,0.78)',
                border: `1px solid ${theme.colors.line}`,
                boxShadow: '0 26px 72px rgba(0,0,0,0.38)',
                backdropFilter: 'blur(24px)',
              }}
            >
              {words.map((word, index) => {
                const clean = word.toLowerCase().replace(/[.,!?]/g, '');
                const isHot = highlightSet.has(clean);
                return (
                  <Entrance key={`${word}-${index}`} delay={22 + index * 4} distance={24}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '8px 14px 10px',
                        borderRadius: 15,
                        color: isHot ? color : theme.colors.white,
                        background: isHot ? `${color}17` : 'transparent',
                        fontSize: 51,
                        fontWeight: 800,
                        letterSpacing: -1.6,
                        lineHeight: 1.08,
                      }}
                    >
                      {word}
                    </span>
                  </Entrance>
                );
              })}
            </div>
          </Entrance>

          <Entrance delay={62} distance={28}>
            <div
              style={{
                marginTop: 18,
                color: theme.colors.textDim,
                fontSize: 28,
                fontWeight: 600,
              }}
            >
              {caption}
            </div>
          </Entrance>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 76,
            top: 560,
            width: 928,
            height: 5,
            borderRadius: 99,
            background: 'rgba(255,255,255,0.12)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progress * 100}%`,
              height: '100%',
              borderRadius: 99,
              background: color,
              boxShadow: `0 0 22px ${color}77`,
            }}
          />
        </div>
      </AbsoluteFill>
      <TemplateSound sound="keyword-scan" />
    </Stage>
  );
};
