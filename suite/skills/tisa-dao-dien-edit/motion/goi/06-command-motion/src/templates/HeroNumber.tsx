import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Entrance, Label, Title} from '../components/Motion';
import {Sfx} from '../components/Sfx';
import {Stage} from '../components/Stage';
import {theme} from '../theme';

export const HeroNumber = ({eyebrow = 'AI CHỈ MẤT', value = '2 PHÚT', subline = 'CẮT SẠCH KHOẢNG LẶNG'}: {eyebrow?: string; value?: string; subline?: string}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <Stage><Sfx file="impact.mp3" volume={0.82}/><Sfx file="whoosh.mp3" delaySeconds={0.1}/><div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30}}>{eyebrow ? <Entrance delay={Math.round(fps * .1)}><Label>{eyebrow}</Label></Entrance> : null}<Entrance delay={Math.round(fps * .2)}><Title size={Math.max(154, Math.min(360, 820 / (Math.max(1, value.length) * 0.7)))} color={theme.colors.hero}>{value}</Title></Entrance><div style={{width: interpolate(frame, [fps * .34, fps * .82], [0, 610], {easing: theme.ease.out, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), height: 15, borderRadius: 20, background: `linear-gradient(90deg,${theme.colors.hero},${theme.colors.accent})`, boxShadow: `0 0 42px ${theme.colors.hero}77`}}/><Entrance delay={Math.round(fps * .42)}><div style={{fontSize: 38, fontWeight: 800, color: theme.colors.white, letterSpacing: 1.2}}>{subline}</div></Entrance></div></Stage>;
};

