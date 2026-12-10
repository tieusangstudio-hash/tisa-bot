import {Audio} from '@remotion/media';
import {getInputProps, Sequence, staticFile, useVideoConfig} from 'remotion';

export const Sfx = ({file, volume = 0.72, delaySeconds = 0}: {file: string; volume?: number; delaySeconds?: number}) => {
  const {fps} = useVideoConfig();
  const ip = getInputProps() as {sound?: boolean; giay?: number};
  if (ip.sound === false || ip.giay !== undefined) return null; // cổng TISA (tisa.tsx) tự trộn SFX
  return (
    <Sequence from={Math.round(delaySeconds * fps)} layout="none">
      <Audio src={staticFile(`sfx/${file}`)} volume={volume * 0.55} />
    </Sequence>
  );
};
