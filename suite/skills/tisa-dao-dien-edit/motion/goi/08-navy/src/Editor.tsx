import React from 'react';
import {AbsoluteFill,Sequence,OffthreadVideo,Audio,staticFile,useCurrentFrame,useVideoConfig,interpolate} from 'remotion';
import {Background,Finish,CaptionBox} from './components';
import {theme} from './theme';
import {Motion} from './Motion';
import type {Plan,Clip} from './types';
export const frames=(c:Clip,fps:number)=>Math.max(1,Math.round((c.end-c.start)*fps));
const Source:React.FC<{clip:Clip}>=({clip})=>{const f=useCurrentFrame();const{fps,durationInFrames}=useVideoConfig();const scale=interpolate(f,[0,durationInFrames],[1,clip.zoom||1],{easing:theme.ease.inOut,extrapolateLeft:'clamp',extrapolateRight:'clamp'});const style:React.CSSProperties={width:'100%',height:'100%',objectFit:clip.fit||'cover',objectPosition:clip.objectPosition||'center',transform:`scale(${scale})`};
 if(clip.layout==='graphic')return null;
 const video=(src:string,trim=clip.start)=> <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(trim*fps)} muted style={style}/>;
 if(clip.layout==='before-after')return <div style={{position:'absolute',left:96,right:96,top:560,bottom:370,borderRadius:30,overflow:'hidden'}}>{clip.src&&video(clip.src)}{clip.compareSrc&&<div style={{position:'absolute',inset:0,clipPath:`inset(0 ${100-interpolate(f,[0,durationInFrames],[20,80],{easing:theme.ease.inOut,extrapolateLeft:'clamp',extrapolateRight:'clamp'})}% 0 0)`}}>{video(clip.compareSrc,clip.compareStart??clip.start)}</div>}</div>;
 if(clip.layout==='comparison')return <div style={{position:'absolute',left:96,right:96,top:560,bottom:370,display:'flex',gap:30}}>{[clip.src,clip.compareSrc].map((src,i)=><div key={i} style={{width:'50%',borderRadius:30,overflow:'hidden',background:theme.colors.ink,position:'relative'}}>{src&&video(src,i?(clip.compareStart??clip.start):clip.start)}<div style={{position:'absolute',top:20,left:20,right:20,background:theme.colors.darkGlass,padding:14,fontSize:27,fontWeight:800,textAlign:'center'}}>{clip.labels?.[i]||`BẢN ${i?'B':'A'}`}</div></div>)}</div>;
 const src=clip.brollSrc||clip.src;if(!src)return null;const panel=clip.layout==='panel';return <div style={panel?{position:'absolute',left:115,right:115,top:155,bottom:375,borderRadius:32,overflow:'hidden',border:`1px solid ${theme.colors.line}`}:{position:'absolute',inset:0,overflow:'hidden'}}>{video(src,clip.brollSrc?(clip.brollStart||0):clip.start)}</div>;
};
export const Editor:React.FC<{plan:Plan}>=({plan})=>{let offset=0;return <AbsoluteFill style={{fontFamily:theme.fonts.sans,color:theme.colors.white}}><Background variant={plan.background||'paper'}/>{plan.clips.map((clip,i)=>{const d=frames(clip,plan.fps),from=offset;offset+=d;return <Sequence key={i} from={from} durationInFrames={d} name={`Clip ${i+1}`}>
 {clip.src&&clip.hasAudio!==false&&<Audio src={staticFile(clip.src)} trimBefore={Math.round(clip.start*plan.fps)} trimAfter={Math.round(clip.end*plan.fps)} volume={plan.voiceVolume??1}/>}
 <Source clip={clip}/>
 {clip.proofSrcs&&<div style={{position:'absolute',left:96,right:96,top:930,height:660,display:'flex',gap:30}}>{clip.proofSrcs.map((src,k)=><div key={k} style={{width:'50%',height:'100%',borderRadius:26,overflow:'hidden',border:`1px solid ${theme.colors.line}`}}><OffthreadVideo src={staticFile(src)} trimBefore={Math.round((clip.proofStart||0)*plan.fps)} muted style={{width:'100%',height:'100%',objectFit:'cover'}}/></div>)}</div>}
 {clip.templateId&&<Motion {...clip} sound={false} transparent={clip.layout!=='graphic'} hostMode={clip.layout!=='graphic'}/>}
 {clip.pipSrc&&<div style={{position:'absolute',right:80,bottom:260,width:300,height:420,borderRadius:22,overflow:'hidden'}}><OffthreadVideo src={staticFile(clip.pipSrc)} trimBefore={Math.round((clip.pipStart||0)*plan.fps)} transparent={clip.pipTransparent} muted style={{width:'100%',height:'100%',objectFit:'contain'}}/></div>}
 </Sequence>})}
 {plan.captions.map((cap,i)=><Sequence key={i} from={Math.round(cap.start*plan.fps)} durationInFrames={Math.max(1,Math.round((cap.end-cap.start)*plan.fps))}><CaptionBox text={cap.text} highlight={cap.highlight} y={cap.y}/></Sequence>)}
 {plan.sfx.map((cue,i)=><Sequence key={i} from={Math.round(cue.at*plan.fps)}><Audio src={staticFile(cue.file)} volume={cue.volume??.2}/></Sequence>)}
 {plan.music&&<Audio src={staticFile(plan.music.src)} loop volume={plan.music.volume}/>}
 <Finish/>
 </AbsoluteFill>};
