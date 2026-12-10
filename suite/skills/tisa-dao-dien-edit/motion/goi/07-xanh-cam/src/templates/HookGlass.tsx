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

export const HookGlass: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  highlight,
  caption,
  accent,
  overlayOnly,
}) => (
  <Stage overlayOnly={overlayOnly}>
    <AbsoluteFill style={{padding: '176px 76px 230px'}}>
      <Entrance delay={4}>
        <GlassCard accent={accent} style={{padding: '48px 48px 44px'}}>
          <Entrance delay={8} distance={26}>
            <Kicker>{kicker}</Kicker>
          </Entrance>
          <div style={{height: 24}} />
          <WordLine
            text={title}
            highlight={highlight}
            accent={accent}
            delay={12}
            fontSize={82}
          />
          <Underline accent={accent} delay={27} />
          {caption ? <Entrance delay={47} distance={24}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 14,
                marginTop: 30,
                padding: '15px 22px',
                borderRadius: 20,
                background: theme.colors.surfaceSoft,
                border: `1px solid ${theme.colors.line}`,
                fontSize: 30,
                fontWeight: 700,
                lineHeight: 1.35,
              }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: 99,
                  background: theme.colors.cyan,
                  boxShadow: '0 0 24px rgba(40,199,244,0.8)',
                }}
              />
              {caption}
            </div>
          </Entrance> : null}
        </GlassCard>
      </Entrance>
    </AbsoluteFill>
    <TemplateSound sound="hook-glass" />
  </Stage>
);
