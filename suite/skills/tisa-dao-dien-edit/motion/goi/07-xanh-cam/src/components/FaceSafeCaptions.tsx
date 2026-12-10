import {AbsoluteFill, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme';

export type CaptionWord = {text: string; startMs: number; endMs: number};
export type CaptionLowerWindow = {from: number; to: number};
type CaptionGroup = {tokens: CaptionWord[]; startMs: number; endMs: number};

const Page: React.FC<{group: CaptionGroup; lowerWindows: CaptionLowerWindow[]}> = ({group, lowerWindows}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const globalFrame = Math.round((group.startMs / 1000) * fps) + frame;
  const lowered = lowerWindows.some(({from, to}) => globalFrame >= from && globalFrame < to);
  const now = group.startMs + (frame / fps) * 1000;
  const enter = spring({frame, fps, config: theme.spring.snappy});
  const exit = interpolate(frame, [Math.max(0, durationInFrames - 7), Math.max(1, durationInFrames - 1)], [1, 0], {easing: Easing.bezier(0.7, 0, 0.84, 0), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{alignItems: 'center', paddingTop: lowered ? 1690 : 1570}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 13, rowGap: 6, maxWidth: 900, padding: '16px 23px 18px', borderRadius: 24, border: `1px solid ${theme.colors.line}`, background: 'rgba(7,16,24,0.78)', boxShadow: '0 24px 66px rgba(0,0,0,0.38)', backdropFilter: 'blur(22px)', color: theme.colors.white, fontFamily: theme.fonts.display, fontSize: 40, fontWeight: 800, letterSpacing: -1.3, lineHeight: 1.16, textAlign: 'center', textTransform: 'uppercase', opacity: enter * exit, translate: `0px ${interpolate(enter, [0, 1], [28, 0], {easing: theme.ease.out, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px`, scale: interpolate(enter, [0, 1], [0.96, 1], {easing: theme.ease.out, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
        {group.tokens.map((token) => (
          <span key={`${token.startMs}-${token.text}`} style={{color: token.startMs <= now && token.endMs > now ? theme.colors.orange : theme.colors.white}}>
            {token.text.trim()}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const FaceSafeCaptions: React.FC<{
  words: CaptionWord[];
  lowerWindows?: CaptionLowerWindow[];
  wordsPerGroup?: number;
  outroFrames?: number;
}> = ({words, lowerWindows = [], wordsPerGroup = 4, outroFrames = 45}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const outroStart = durationInFrames - outroFrames;
  const groups: CaptionGroup[] = [];
  for (let index = 0; index < words.length; index += wordsPerGroup) {
    const tokens = words.slice(index, index + wordsPerGroup);
    if (tokens.length) groups.push({tokens, startMs: tokens[0].startMs, endMs: tokens.at(-1)!.endMs});
  }
  return (
    <AbsoluteFill>
      {groups.map((group) => {
        const from = Math.round((group.startMs / 1000) * fps);
        const duration = Math.min(Math.max(2, Math.round(((group.endMs - group.startMs) / 1000) * fps)), outroStart - from);
        if (duration < 2) return null;
        return <Sequence key={group.startMs} from={from} durationInFrames={duration}><Page group={group} lowerWindows={lowerWindows} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};
