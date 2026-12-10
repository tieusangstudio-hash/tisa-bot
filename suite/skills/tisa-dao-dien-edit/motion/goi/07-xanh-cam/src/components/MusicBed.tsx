import {Audio} from '@remotion/media';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme';

export const MusicBed: React.FC<{src: string; level?: number; fadeSeconds?: number}> = ({src, level = 0.12, fadeSeconds = 1.5}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const edge = Math.max(1, Math.round(fps * fadeSeconds));
  const fadeIn = interpolate(frame, [0, Math.min(edge, durationInFrames - 1)], [0, 1], {easing: theme.ease.inOut, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeOut = interpolate(frame, [Math.max(0, durationInFrames - edge), durationInFrames - 1], [1, 0], {easing: theme.ease.inOut, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <Audio src={src} loop volume={() => level * fadeIn * fadeOut} />;
};
