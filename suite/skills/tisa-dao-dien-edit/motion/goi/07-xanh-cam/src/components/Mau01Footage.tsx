import {
  AbsoluteFill,
  interpolate,
  OffthreadVideo,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {theme} from '../theme';

export type FocusBeat = {from: number; duration?: number; amount?: number};
export type CoverBeat = {from: number; duration: number; shiftY?: number};

const envelope = (frame: number, from: number, duration: number, rampFrames: number) =>
  interpolate(
    frame,
    [
      from,
      from + rampFrames,
      Math.max(from + rampFrames + 1, from + duration - rampFrames),
      from + duration,
    ],
    [0, 1, 1, 0],
    {easing: theme.ease.inOut, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

const OutroSlowMotion: React.FC<{src: string; startFrom: number; duration: number}> = ({
  src,
  startFrom,
  duration,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const fadeFrames = Math.max(1, Math.round(fps * 0.3));
  const fade = interpolate(frame, [0, fadeFrames, Math.max(fadeFrames + 1, duration - 3)], [0, 1, 1], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const darken = interpolate(frame, [0, duration - 2], [0.04, 0.82], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <OffthreadVideo
        src={src}
        startFrom={startFrom}
        playbackRate={0.55}
        volume={() => 0}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: fade,
          scale: 1.06,
          filter: 'saturate(1.02) contrast(1.04) brightness(0.94)',
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(7,16,24,0.05), rgba(2,7,11,0.92))',
          opacity: darken,
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Reusable footage treatment for Mẫu 01. Focus beats are small emphasis zooms;
 * cover beats reframe the talking head down so an upper graphic can breathe.
 */
export const Mau01Footage: React.FC<{
  src: string;
  /** Source duration when the final composition appends a dedicated outro. */
  sourceFrames?: number;
  totalFrames: number;
  focusBeats?: FocusBeat[];
  coverBeats?: CoverBeat[];
  outroFrames?: number;
}> = ({src, sourceFrames, totalFrames, focusBeats = [], coverBeats = [], outroFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const outroDuration = outroFrames ?? Math.round(fps * 1.5);
  const sourceEnd = sourceFrames ?? totalFrames;
  const ending = sourceFrames ?? totalFrames - outroDuration;
  const rampFrames = Math.max(1, Math.round(fps * 0.4));
  const baseScale = interpolate(frame, [0, sourceEnd], [1.012, 1.038], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const focusScale = focusBeats.reduce(
    (scale, beat) =>
      Math.max(
        scale,
        envelope(frame, beat.from, beat.duration ?? Math.round(fps * 2.4), rampFrames) *
          (beat.amount ?? 0.055),
      ),
    0,
  );
  const cover = coverBeats.reduce(
    (active, beat) => {
      const progress = envelope(frame, beat.from, beat.duration, rampFrames);
      return progress > active.progress
        ? {progress, shiftY: beat.shiftY ?? 240}
        : active;
    },
    {progress: 0, shiftY: 0},
  );
  const outroAudio = interpolate(frame, [sourceEnd - Math.round(fps * 0.25), sourceEnd], [1, 0], {
    easing: theme.ease.inOut,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slowStart = Math.max(0, sourceEnd - Math.round(outroDuration * 0.55));

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <Sequence durationInFrames={sourceEnd} layout="none">
        <OffthreadVideo
          src={src}
          volume={() => outroAudio}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translateY(${cover.progress * cover.shiftY}px) scale(${baseScale + focusScale + cover.progress * 0.28})`,
            filter: 'saturate(1.04) contrast(1.04) brightness(0.96)',
          }}
        />
      </Sequence>
      <Sequence from={ending} durationInFrames={outroDuration} layout="none">
        <OutroSlowMotion src={src} startFrom={slowStart} duration={outroDuration} />
      </Sequence>
    </AbsoluteFill>
  );
};
