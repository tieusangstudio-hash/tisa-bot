import type {CSSProperties, ReactNode} from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {theme, TEMPLATE_FRAMES} from '../theme';
import type {Accent} from '../types';

export const accentColor = (accent: Accent) =>
  accent === 'cyan' ? theme.colors.cyan : theme.colors.orange;

export const Stage: React.FC<{
  children: ReactNode;
  chapter?: boolean;
  overlayOnly?: boolean;
}> = ({children, chapter = false, overlayOnly = false}) => {
  const frame = useCurrentFrame();
  // thoát theo độ dài thật của composition/Sequence (gốc = TEMPLATE_FRAMES = 150)
  const len = useVideoConfig().durationInFrames || TEMPLATE_FRAMES;
  const exitOpacity = interpolate(
    frame,
    [len - 12, len - 2],
    [1, 0],
    {
      easing: theme.ease.in,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: overlayOnly ? 'transparent' : theme.colors.bg,
        color: theme.colors.white,
        fontFamily: theme.fonts.body,
        opacity: exitOpacity,
        overflow: 'hidden',
      }}
    >
      {!overlayOnly || chapter ? <MeshBackground chapter={chapter} /> : null}
      {!overlayOnly && !chapter ? <PortraitPlaceholder /> : null}
      <AbsoluteFill>{children}</AbsoluteFill>
      {!overlayOnly ? <PolishLayers /> : null}
    </AbsoluteFill>
  );
};

export const MeshBackground: React.FC<{chapter: boolean}> = ({chapter}) => {
  const frame = useCurrentFrame();
  const cyanDrift = Math.sin(frame / 31) * 54;
  const orangeDrift = Math.cos(frame / 39) * 42;
  const gridShift = interpolate(frame, [0, TEMPLATE_FRAMES], [0, 56], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{backgroundColor: theme.colors.bg}}>
      <div
        style={{
          position: 'absolute',
          width: 1050,
          height: 1050,
          borderRadius: 999,
          left: -510 + cyanDrift,
          top: chapter ? -170 : -440,
          filter: 'blur(44px)',
          background:
            'radial-gradient(circle, rgba(40,199,244,0.32), rgba(40,199,244,0.04) 52%, transparent 70%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 980,
          height: 980,
          borderRadius: 999,
          right: -460 - orangeDrift,
          bottom: chapter ? -190 : -420,
          filter: 'blur(54px)',
          background:
            'radial-gradient(circle, rgba(255,112,71,0.30), rgba(255,112,71,0.04) 54%, transparent 72%)',
        }}
      />
      <AbsoluteFill
        style={{
          opacity: chapter ? 0.22 : 0.1,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.11) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.11) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          backgroundPosition: `${gridShift}px ${gridShift}px`,
          maskImage:
            'linear-gradient(to bottom, transparent 4%, black 30%, black 72%, transparent 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

const PortraitPlaceholder: React.FC = () => {
  const frame = useCurrentFrame();
  const breathe = 1 + Math.sin(frame / 24) * 0.006;
  const pan = interpolate(frame, [0, TEMPLATE_FRAMES], [-10, 14], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        scale: breathe,
        translate: `${pan}px 0px`,
        background:
          'linear-gradient(180deg, rgba(8,16,23,0.18), rgba(7,16,24,0.76)), radial-gradient(circle at 70% 27%, rgba(255,183,112,0.72), transparent 28%), linear-gradient(145deg, #33424D 0%, #192731 52%, #111B22 100%)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 312,
          top: 458,
          width: 456,
          height: 456,
          borderRadius: '50%',
          background:
            'radial-gradient(circle at 60% 38%, #E8B187 0%, #C17E5E 54%, #6F493D 100%)',
          boxShadow:
            '-28px -12px 0 12px rgba(18,24,28,0.92), 18px 8px 90px rgba(255,112,71,0.18)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 134,
          bottom: -160,
          width: 812,
          height: 850,
          borderRadius: '46% 46% 10% 10%',
          background:
            'linear-gradient(145deg, #1F6680 0%, #163F55 45%, #0D2534 100%)',
          boxShadow: '0 -40px 110px rgba(40,199,244,0.08)',
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(7,16,24,0.02) 0%, rgba(7,16,24,0.10) 46%, rgba(7,16,24,0.86) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

const ColorGrade: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.cyan,
        mixBlendMode: 'soft-light',
        opacity: 0.1,
      }}
    />
    <AbsoluteFill
      style={{
        background:
          'linear-gradient(180deg, rgba(0,0,0,0.14), transparent 25%, transparent 68%, rgba(0,0,0,0.28))',
      }}
    />
  </AbsoluteFill>
);

export const PolishLayers: React.FC = () => (
  <>
    <ColorGrade />
    <Grain />
    <Vignette />
    <SafeFrame />
  </>
);

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const noise =
    'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'220\' height=\'220\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\'/%3E%3C/filter%3E%3Crect width=\'220\' height=\'220\' filter=\'url(%23n)\' opacity=\'.5\'/%3E%3C/svg%3E")';

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        backgroundImage: noise,
        backgroundPosition: `${(frame * 7) % 220}px ${(frame * 13) % 220}px`,
        backgroundSize: '220px',
        mixBlendMode: 'overlay',
        opacity: 0.045,
      }}
    />
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      background:
        'radial-gradient(ellipse at center, transparent 50%, rgba(2,7,11,0.42) 100%)',
    }}
  />
);

const SafeFrame: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: 44,
      top: 54,
      height: 2,
      width: 96,
      borderRadius: 99,
      background: theme.colors.cyan,
      boxShadow: '0 0 28px rgba(40,199,244,0.45)',
      opacity: 0.8,
    }}
  />
);

export const Entrance: React.FC<{
  children: ReactNode;
  delay?: number;
  style?: CSSProperties;
  distance?: number;
}> = ({children, delay = 0, style, distance = 54}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const progress = spring({
    frame: frame - delay,
    fps,
    config: theme.spring.smooth,
  });

  return (
    <div
      style={{
        opacity: progress,
        translate: `0px ${interpolate(progress, [0, 1], [distance, 0], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })}px`,
        scale: interpolate(progress, [0, 1], [0.94, 1], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const GlassCard: React.FC<{
  children: ReactNode;
  accent: Accent;
  style?: CSSProperties;
}> = ({children, accent, style}) => {
  const frame = useCurrentFrame();
  const float = Math.sin(frame / 27) * 3;
  const color = accentColor(accent);

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 34,
        border: `1px solid ${theme.colors.line}`,
        background: theme.colors.surface,
        boxShadow: `0 34px 90px rgba(0,0,0,0.44), 0 0 70px ${color}12`,
        backdropFilter: 'blur(28px)',
        translate: `0px ${float}px`,
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: `linear-gradient(135deg, ${color}12, transparent 48%)`,
        }}
      />
      {children}
    </div>
  );
};

export const Kicker: React.FC<{children: ReactNode}> = ({children}) => (
  <div
    style={{
      color: theme.colors.textDim,
      fontSize: 28,
      fontWeight: 700,
      letterSpacing: 6,
      lineHeight: 1.2,
      textTransform: 'uppercase',
    }}
  >
    {children}
  </div>
);

export const Underline: React.FC<{accent: Accent; delay?: number}> = ({
  accent,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const width = interpolate(frame, [delay, delay + 13], [0, 148], {
    easing: theme.ease.out,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const color = accentColor(accent);

  return (
    <div
      style={{
        marginTop: 26,
        width,
        height: 6,
        borderRadius: 99,
        background: color,
        boxShadow: `0 0 24px ${color}66`,
      }}
    />
  );
};

export const WordLine: React.FC<{
  text: string;
  highlight: string;
  accent: Accent;
  delay?: number;
  fontSize?: number;
  align?: 'left' | 'center';
}> = ({text, highlight, accent, delay = 0, fontSize = 82, align = 'left'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = text.split(' ');
  const highlightWords = new Set(highlight.toLowerCase().split(' '));
  const color = accentColor(accent);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        columnGap: 22,
        rowGap: 5,
        color: theme.colors.white,
        fontSize,
        fontWeight: 800,
        letterSpacing: -3.2,
        lineHeight: 1.08,
        textAlign: align,
      }}
    >
      {words.map((word, index) => {
        const clean = word.toLowerCase().replace(/[.,!?]/g, '');
        const progress = spring({
          frame: frame - delay - index * 3,
          fps,
          config: theme.spring.snappy,
        });

        return (
          <span
            key={`${word}-${index}`}
            style={{
              color: highlightWords.has(clean) ? color : theme.colors.white,
              opacity: progress,
              translate: `0px ${interpolate(progress, [0, 1], [28, 0], {
                easing: theme.ease.out,
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })}px`,
              scale: interpolate(progress, [0, 1], [0.92, 1], {
                easing: theme.ease.out,
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

export const NumberBadge: React.FC<{value: string; accent: Accent}> = ({
  value,
  accent,
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 94,
      height: 48,
      padding: '0 20px',
      borderRadius: 99,
      background: `${accentColor(accent)}18`,
      border: `1px solid ${accentColor(accent)}55`,
      color: accentColor(accent),
      fontSize: 22,
      fontWeight: 800,
      letterSpacing: 2,
    }}
  >
    {value}
  </div>
);
