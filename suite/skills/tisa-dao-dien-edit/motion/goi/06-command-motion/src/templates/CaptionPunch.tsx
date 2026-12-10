import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Sfx} from '../components/Sfx';
import {Stage} from '../components/Stage';
import {theme} from '../theme';

export const CaptionPunch = ({words = ['CHỈ CẦN','MỘT CÂU LỆNH']}: {words?: string[]}) => {const frame=useCurrentFrame();const {fps,durationInFrames}=useVideoConfig();return <Stage><Sfx file="pop.mp3"/><div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:34,padding:100}}><div style={{display:'flex',alignItems:'center',justifyContent:'center',flexWrap:'wrap',gap:26}}>{words.map((word,i)=>{const p=spring({frame:frame-i*5,fps,config:theme.spring.snappy});return <div key={i} style={{maxWidth:900,textAlign:'center',lineHeight:1.02,fontSize:i===words.length-1?100:74,fontStyle:'italic',fontWeight:900,color:i===words.length-1?theme.colors.hero:theme.colors.white,WebkitTextStroke:'3px #05080B',textShadow:'8px 10px 0 rgba(0,0,0,.45)',opacity:p,translate:`0px ${(1-p)*58}px`,scale:p*(1+Math.sin(frame/(fps*.45))*0.012),rotate:`${(1-p)*(i%2?4:-4)}deg`,filter:`blur(${(1-p)*5}px)`}}>{word}</div>})}</div><div style={{width:340,height:9,borderRadius:9,backgroundColor:theme.colors.accent,opacity:spring({frame:frame-fps*.4,fps,config:theme.spring.smooth})*(frame<durationInFrames-fps*.25?1:0)}}/></div></Stage>};

