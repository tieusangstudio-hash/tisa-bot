import type {ReactNode} from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme';

export const Entrance = ({children, delay = 0, y = 55}: {children: ReactNode; delay?: number; y?: number}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: theme.spring.snappy});
  return (
    <div style={{
      opacity: p * interpolate(frame, [durationInFrames - fps * 0.34, durationInFrames - fps * 0.06], [1, 0], {easing: theme.ease.in, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
      translate: `0px ${interpolate(p, [0, 1], [y, 0], {easing: Easing.bezier(0.16, 1, 0.3, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px`,
      scale: interpolate(p, [0, 1], [0.9, 1], {easing: Easing.bezier(0.16, 1, 0.3, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
    }}>{children}</div>
  );
};

export const Label = ({children}: {children: ReactNode}) => (
  <div style={{fontSize: 27, lineHeight: 1, fontWeight: 800, letterSpacing: 2.5, color: theme.colors.black, backgroundColor: theme.colors.hero, borderRadius: 10, padding: '11px 18px', display: 'inline-flex'}}>{children}</div>
);

export const Title = ({children, size = 112, color = theme.colors.white}: {children: ReactNode; size?: number; color?: string}) => (
  <div style={{fontSize: size, lineHeight: 0.98, fontWeight: 900, letterSpacing: -4, color, textTransform: 'uppercase', textAlign: 'center', textShadow: '0 12px 34px rgba(0,0,0,.55)'}}>{children}</div>
);

