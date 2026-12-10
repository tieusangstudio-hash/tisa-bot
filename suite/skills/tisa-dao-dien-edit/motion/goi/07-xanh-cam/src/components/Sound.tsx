import {Audio} from '@remotion/media';
import {getInputProps, Sequence, staticFile} from 'remotion';

type TenTemplateSound =
  | 'hook-glass'
  | 'keyword-scan'
  | 'comparison-gate'
  | 'warning-alert'
  | 'chapter-orbit'
  | 'conclusion-cta'
  | 'stat-rise'
  | 'process-flow'
  | 'checklist-proof'
  | 'social-proof';

type SoundCue = {
  asset: string;
  at: number;
  preRoll?: number;
  volume: number;
};

const TISA_TEN_SOUNDS: Record<TenTemplateSound, SoundCue[]> = {
  // Glass card opens, title locks in, then the supporting label gets a light pluck.
  'hook-glass': [
    {asset: 'open_002', at: 8, preRoll: 9, volume: 0.18},
    {asset: 'glass_004', at: 12, volume: 0.16},
    {asset: 'pluck_002', at: 47, volume: 0.15},
  ],
  // A scan follows the keyword build; the final progress cue is deliberately tiny.
  'keyword-scan': [
    {asset: 'scroll_004', at: 15, preRoll: 28, volume: 0.14},
    {asset: 'select_006', at: 38, volume: 0.1},
    {asset: 'tick_002', at: 62, volume: 0.11},
  ],
  // Each side of the comparison receives a different mechanical cue.
  'comparison-gate': [
    {asset: 'switch_003', at: 8, volume: 0.16},
    {asset: 'toggle_004', at: 28, volume: 0.13},
    {asset: 'drop_003', at: 38, volume: 0.14},
  ],
  // Warning uses a concise alert followed by a textured sweep, never a generic impact.
  'warning-alert': [
    {asset: 'error_003', at: 8, volume: 0.15},
    {asset: 'scratch_003', at: 24, volume: 0.1},
    {asset: 'question_004', at: 54, volume: 0.12},
  ],
  // The chapter card gets a panel-expand cue, orbit acknowledgement and a soft marker.
  'chapter-orbit': [
    {asset: 'maximize_004', at: 7, volume: 0.15},
    {asset: 'back_002', at: 28, volume: 0.1},
    {asset: 'bong_001', at: 55, volume: 0.11},
  ],
  // CTA resolves with a confirmation instead of another whoosh/hit pair.
  'conclusion-cta': [
    {asset: 'confirmation_003', at: 8, volume: 0.15},
    {asset: 'tick_002', at: 50, volume: 0.09},
    {asset: 'pluck_002', at: 72, volume: 0.13},
  ],
  'stat-rise': [
    {asset: 'maximize_004', at: 8, volume: 0.15},
    {asset: 'tick_002', at: 34, volume: 0.11},
    {asset: 'bong_001', at: 58, volume: 0.1},
  ],
  'process-flow': [
    {asset: 'open_002', at: 8, volume: 0.15},
    {asset: 'switch_003', at: 30, volume: 0.12},
    {asset: 'confirmation_003', at: 58, volume: 0.12},
  ],
  'checklist-proof': [
    {asset: 'select_006', at: 8, volume: 0.13},
    {asset: 'tick_002', at: 28, volume: 0.11},
    {asset: 'tick_002', at: 46, volume: 0.11},
    {asset: 'tick_002', at: 64, volume: 0.11},
  ],
  'social-proof': [
    {asset: 'glass_004', at: 8, volume: 0.14},
    {asset: 'pluck_002', at: 34, volume: 0.12},
    {asset: 'confirmation_003', at: 64, volume: 0.12},
  ],
};

/** Dialogue-safe, semantic SFX map for the ten blue–orange templates. */
export const TemplateSound: React.FC<{sound: TenTemplateSound}> = ({sound}) => (getInputProps() as {giay?: number}).giay !== undefined ? null : (
  <>
    {TISA_TEN_SOUNDS[sound].map((cue) => (
      <Sequence
        key={`${sound}-${cue.asset}-${cue.at}`}
        from={Math.max(0, cue.at - (cue.preRoll ?? 0))}
        layout="none"
      >
        <Audio
          src={staticFile(`sfx/tisa-six-v2/${cue.asset}.wav`)}
          volume={() => Math.min(0.23, cue.volume * 1.22)}
        />
      </Sequence>
    ))}
  </>
);
