import {AbsoluteFill} from 'remotion';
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

export const Conclusion: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  highlight,
  caption,
  accent,
  overlayOnly,
  items = ['THỬ NHANH', 'ĐO LƯỜNG', 'LẶP LẠI'],
}) => (
  <Stage overlayOnly={overlayOnly}>
    <AbsoluteFill style={{padding: '270px 76px 250px'}}>
      <Entrance delay={4}>
        <GlassCard accent={accent} style={{padding: '48px 48px 46px'}}>
          <Kicker>{kicker}</Kicker>
          <div style={{height: 28}} />
          <WordLine
            text={title}
            highlight={highlight}
            accent={accent}
            delay={12}
            fontSize={82}
          />
          <Underline accent={accent} delay={28} />

          <div style={{display: 'flex', gap: 14, marginTop: 42}}>
            {items.map((item, index) => (
              <Entrance key={item} delay={44 + index * 6} style={{flex: 1}} distance={28}>
                <div
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    minHeight: 78,
                    padding: '0 14px',
                    borderRadius: 20,
                    border:
                      index === 1
                        ? `1px solid ${theme.colors.cyan}66`
                        : `1px solid ${theme.colors.line}`,
                    background:
                      index === 1
                        ? 'rgba(40,199,244,0.10)'
                        : 'rgba(255,255,255,0.035)',
                    color:
                      index === 1 ? theme.colors.cyan : theme.colors.textDim,
                    fontSize: 20,
                    fontWeight: 800,
                    letterSpacing: 1.6,
                    textAlign: 'center',
                  }}
                >
                  {item}
                </div>
              </Entrance>
            ))}
          </div>

          <Entrance delay={72} distance={22}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 34,
                paddingTop: 28,
                borderTop: `1px solid ${theme.colors.line}`,
                color: theme.colors.textDim,
                fontSize: 27,
                fontWeight: 600,
              }}
            >
              <span>{caption}</span>
              <span
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 58,
                  height: 58,
                  borderRadius: '50%',
                  background: theme.colors.cyan,
                  color: theme.colors.ink,
                  fontSize: 34,
                  fontWeight: 800,
                  boxShadow: '0 0 42px rgba(40,199,244,0.38)',
                }}
              >
                →
              </span>
            </div>
          </Entrance>
        </GlassCard>
      </Entrance>
    </AbsoluteFill>
    <TemplateSound sound="conclusion-cta" />
  </Stage>
);
