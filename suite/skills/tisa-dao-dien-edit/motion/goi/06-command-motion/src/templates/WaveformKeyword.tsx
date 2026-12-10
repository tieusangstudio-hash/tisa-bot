import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Entrance, Label} from '../components/Motion';
import {Sfx} from '../components/Sfx';
import {Stage} from '../components/Stage';
import {theme} from '../theme';

export const WaveformKeyword = ({caption = 'CẮT SẠCH TIẾNG À, ỪM'}: {caption?: string}) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const bars = [36,70,46,92,58,80,42,98,62,76,52,88,40,72,55,93,48,65];
  return <Stage><Sfx file="digital.mp3"/><div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:54}}><Entrance><div style={{display:'flex',alignItems:'center',gap:9,padding:'35px 42px',border:`3px solid ${theme.colors.hero}`,borderRadius:28,backgroundColor:theme.colors.black,boxShadow:`0 0 55px ${theme.colors.hero}55`}}>{bars.map((h,i)=>{const p=spring({frame:frame-i*1.5,fps,config:theme.spring.snappy});return <div key={i} style={{width:15,height:h*p*(.84+Math.sin(frame/(fps*.11)+i)*.16),borderRadius:12,backgroundColor:i%4===0?theme.colors.hero:theme.colors.heroBright}}/>})}</div></Entrance><Entrance delay={Math.round(fps*.3)}><Label>{caption}</Label></Entrance></div></Stage>;
};

