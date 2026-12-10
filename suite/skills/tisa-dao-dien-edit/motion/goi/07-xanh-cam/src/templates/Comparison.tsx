import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {
  Entrance,
  GlassCard,
  Kicker,
  Stage,
  Underline,
} from '../components/Shared';
import {TemplateSound} from '../components/Sound';
import {theme} from '../theme';
import type {BaseTemplateProps} from '../types';

export const Comparison: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  caption,
  accent,
  overlayOnly,
  leftLabel = 'THỬ NHANH',
  leftValue = '2 giờ',
  leftNote = 'Có dữ liệu đầu tiên',
  rightLabel = 'LÀM HOÀN CHỈNH',
  rightValue = '2 tuần',
  rightNote = 'Mới biết đúng hay sai',
}) => {
  const frame = useCurrentFrame();
  const cyanProgress = interpolate(frame, [38, 70], [0, 1], {
    easing: theme.ease.out,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const orangeProgress = interpolate(frame, [50, 88], [0, 0.72], {
    easing: theme.ease.out,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Stage overlayOnly={overlayOnly}>
      <AbsoluteFill style={{padding: '230px 76px 260px'}}>
        <Entrance delay={4}>
          <GlassCard accent={accent} style={{padding: '48px'}}>
            <Kicker>{kicker}</Kicker>
            <div
              style={{
                marginTop: 22,
                fontSize: 72,
                fontWeight: 800,
                letterSpacing: -3,
                lineHeight: 1.08,
              }}
            >
              {title}
            </div>
            <Underline accent={accent} delay={19} />

            <div style={{display: 'flex', gap: 22, marginTop: 40}}>
              <Entrance delay={28} style={{flex: 1}} distance={36}>
                <MetricCard
                  color={theme.colors.cyan}
                  label={leftLabel}
                  value={leftValue}
                  note={leftNote}
                  progress={cyanProgress}
                />
              </Entrance>
              <Entrance delay={38} style={{flex: 1}} distance={36}>
                <MetricCard
                  color={theme.colors.orange}
                  label={rightLabel}
                  value={rightValue}
                  note={rightNote}
                  progress={orangeProgress}
                />
              </Entrance>
            </div>

            <Entrance delay={70} distance={26}>
              <div
                style={{
                  marginTop: 30,
                  color: theme.colors.textDim,
                  fontSize: 29,
                  fontWeight: 600,
                  lineHeight: 1.45,
                }}
              >
                {caption}
              </div>
            </Entrance>
          </GlassCard>
        </Entrance>
      </AbsoluteFill>
      <TemplateSound sound="comparison-gate" />
    </Stage>
  );
};

const MetricCard: React.FC<{
  color: string;
  label: string;
  value: string;
  note: string;
  progress: number;
}> = ({color, label, value, note, progress}) => (
  <div
    style={{
      height: 330,
      padding: '28px 26px',
      borderRadius: 25,
      border: `1px solid ${color}45`,
      background: `linear-gradient(160deg, ${color}18, rgba(255,255,255,0.035))`,
    }}
  >
    <div
      style={{
        color,
        fontSize: 21,
        fontWeight: 800,
        letterSpacing: 2.4,
      }}
    >
      {label}
    </div>
    <div
      style={{
        marginTop: 30,
        color: theme.colors.white,
        fontSize: 62,
        fontWeight: 800,
        letterSpacing: -2.8,
      }}
    >
      {value}
    </div>
    <div
      style={{
        marginTop: 12,
        color: theme.colors.textDim,
        fontSize: 22,
        lineHeight: 1.35,
      }}
    >
      {note}
    </div>
    <div
      style={{
        marginTop: 26,
        height: 7,
        borderRadius: 99,
        background: 'rgba(255,255,255,0.10)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${progress * 100}%`,
          borderRadius: 99,
          background: color,
        }}
      />
    </div>
  </div>
);
