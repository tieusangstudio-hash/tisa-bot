import {Audio} from "@remotion/media";
import {createContext, useContext} from "react";
import {Sequence, staticFile} from "remotion";

// TISA: tắt âm (lõi tự trộn SFX)
export const SfxOn = createContext(true);

export const SFX = {
  whoosh: "sfx-modern/modern-digital-hit-02.mp3",
  transition: "sfx-modern/modern-tech-transition.mp3",
  light: "sfx-modern/modern-digital-hit-04.mp3",
  heavy: "sfx-modern/modern-intro-impact.mp3",
  boom: "sfx-modern/modern-digital-hit-07.mp3",
  riser: "sfx-modern/modern-cinematic-sweep-a.mp3",
  pop: "sfx-modern/modern-digital-hit-05.mp3",
  tick: "sfx-modern/modern-digital-hit-08.mp3",
  success: "sfx-modern/modern-cinematic-sweep-b.mp3",
  shimmer: "sfx-modern/modern-cinematic-sweep-c.mp3",
} as const;

export type SfxName = keyof typeof SFX;

const volumeByType: Record<SfxName, number> = {
  whoosh: 0.14,
  transition: 0.12,
  light: 0.11,
  heavy: 0.30,
  boom: 0.12,
  riser: 0.12,
  pop: 0.11,
  tick: 0.10,
  success: 0.12,
  shimmer: 0.10,
};

export const SfxCue: React.FC<{type: SfxName; from?: number; volume?: number}> = ({type, from = 0, volume}) => !useContext(SfxOn) ? null : (
  <Sequence from={Math.max(0, from)} layout="none">
    <Audio src={staticFile(SFX[type])} volume={volume ?? volumeByType[type]} />
  </Sequence>
);
