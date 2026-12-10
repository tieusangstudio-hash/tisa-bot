import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, getInputProps, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme';

const noise = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='.48'/%3E%3C/svg%3E")`;

export const Stage = ({children, style}: {children: ReactNode; style?: CSSProperties}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const trong = Boolean((getInputProps() as {transparent?: boolean}).transparent);
  if (trong) return <AbsoluteFill style={{overflow: 'hidden', fontFamily: theme.font, ...style}}><AbsoluteFill style={{
        opacity: interpolate(frame, [durationInFrames - fps * 0.34, durationInFrames - fps * 0.06], [1, 0], {easing: theme.ease.in, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
        translate: `0px ${interpolate(frame, [durationInFrames - fps * 0.34, durationInFrames - fps * 0.06], [0, -38], {easing: theme.ease.in, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px`,
      }}>{children}</AbsoluteFill></AbsoluteFill>;
  return (
    <AbsoluteFill style={{backgroundColor: theme.colors.bg, overflow: 'hidden', fontFamily: theme.font, ...style}}>
      <AbsoluteFill style={{backgroundImage: `linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px),linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px)`, backgroundSize: '90px 90px', translate: `${interpolate(frame, [0, fps * 4], [0, -24], {easing: theme.ease.inOut, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px 0px`}} />
      <div style={{position: 'absolute', width: 900, height: 900, borderRadius: '50%', top: -360, left: -330 + Math.sin(frame / (fps * 1.7)) * 50, filter: 'blur(65px)', background: `radial-gradient(circle, ${theme.colors.hero}35, transparent 65%)`}} />
      <div style={{position: 'absolute', width: 780, height: 780, borderRadius: '50%', bottom: -380, right: -250 + Math.cos(frame / (fps * 2.1)) * 40, filter: 'blur(85px)', background: `radial-gradient(circle, ${theme.colors.accent}20, transparent 68%)`}} />
      <AbsoluteFill style={{
        opacity: interpolate(frame, [durationInFrames - fps * 0.34, durationInFrames - fps * 0.06], [1, 0], {easing: theme.ease.in, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
        translate: `0px ${interpolate(frame, [durationInFrames - fps * 0.34, durationInFrames - fps * 0.06], [0, -38], {easing: theme.ease.in, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px`,
        scale: interpolate(frame, [durationInFrames - fps * 0.34, durationInFrames - fps * 0.06], [1, 1.035], {easing: theme.ease.in, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
      }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{pointerEvents: 'none', background: `linear-gradient(180deg, ${theme.colors.hero}14, transparent 25%, transparent 72%, rgba(0,0,0,.28))`, mixBlendMode: 'soft-light'}} />
      <AbsoluteFill style={{pointerEvents: 'none', backgroundImage: noise, backgroundSize: '220px', backgroundPosition: `${(frame * 7) % 220}px ${(frame * 13) % 220}px`, opacity: 0.055, mixBlendMode: 'overlay'}} />
      <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,.42) 100%)'}} />
    </AbsoluteFill>
  );
};
