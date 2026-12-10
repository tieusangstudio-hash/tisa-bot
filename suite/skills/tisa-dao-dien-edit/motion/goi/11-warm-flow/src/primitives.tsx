import React from 'react';
import {AbsoluteFill,Audio,continueRender,delayRender,Img,interpolate,Sequence,spring,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {theme as T} from './theme';

export const asset=(src:string)=>/^https?:|^data:/.test(src)?src:staticFile(src);
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export const useProgress=(delay=0,seconds=.65)=>{
 const f=useCurrentFrame();const {fps}=useVideoConfig();
 return interpolate(f,[delay*fps,(delay+seconds)*fps],[0,1],{...clamp,easing:T.ease});
};
export const Enter:React.FC<{delay?:number;children?:React.ReactNode;style?:React.CSSProperties}>=({delay=0,children,style})=>{
 const f=useCurrentFrame();const {fps}=useVideoConfig();
 const p=spring({frame:f-delay*fps,fps,config:T.spring});
 return <div style={{opacity:Math.min(1,p),transform:`translateY(${(1-p)*55}px) scale(${.92+.08*p})`,...style}}>{children}</div>;
};
export const Fonts:React.FC=()=>{
 const [handle]=React.useState(()=>delayRender('Local Vietnamese fonts'));
 React.useEffect(()=>{let alive=true;Promise.all([
  ['Be Vietnam Pro','BeVietnamPro-Regular.ttf','400','normal'],
  ['Be Vietnam Pro','BeVietnamPro-Bold.ttf','700','normal'],
  ['Barlow Condensed','BarlowCondensed-Bold.ttf','700','normal'],
  ['Barlow Condensed','BarlowCondensed-BlackItalic.ttf','900','italic'],
  ['Source Serif 4','SourceSerif4-Italic[opsz,wght].ttf','100 900','italic'],
 ].map(async([name,file,weight,style])=>{const face=new FontFace(name,`url("${staticFile('fonts/'+file)}")`,{weight,style});await face.load();document.fonts.add(face);})).then(()=>{if(alive)continueRender(handle);}).catch(err=>{throw err;});return()=>{alive=false;};},[handle]);
 return null;
};
export const Background:React.FC<{dark?:boolean;orange?:boolean}>=({dark=false,orange=false})=>{
 const f=useCurrentFrame(); const {fps}=useVideoConfig();const time=f/fps;
 return <AbsoluteFill style={{background:orange?`linear-gradient(145deg,${T.peach},${T.orange})`:dark?T.dark:T.cream}}>
  <AbsoluteFill style={{background:`radial-gradient(circle at ${35+Math.sin(time*.6)*8}% 25%,${T.gold}${dark?'25':'48'},transparent 55%)`}}/>
  <AbsoluteFill style={{backgroundImage:`linear-gradient(${T.line}22 1px,transparent 1px),linear-gradient(90deg,${T.line}22 1px,transparent 1px)`,backgroundSize:'64px 64px'}}/>
  <svg width="1080" height="1920" style={{position:'absolute',opacity:.17}}><path d="M-200 400 L1400 1700 M100 0 L1400 950 M700 -300 L-200 1700" stroke={dark?T.gold:T.ink} strokeWidth="1" fill="none"/></svg>
 </AbsoluteFill>;
};
export const Finish:React.FC=()=>{
 const f=useCurrentFrame();const {fps,durationInFrames}=useVideoConfig();
 const exit=interpolate(f,[durationInFrames-fps*.22,durationInFrames],[0,1],{...clamp,easing:T.inOut});
 const noise='url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'100\' height=\'100\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence baseFrequency=\'.7\' numOctaves=\'2\'/%3E%3C/filter%3E%3Crect width=\'100\' height=\'100\' filter=\'url(%23n)\'/%3E%3C/svg%3E")';
 return <><AbsoluteFill style={{background:T.peach,mixBlendMode:'soft-light',opacity:.045,pointerEvents:'none'}}/><AbsoluteFill style={{backgroundImage:noise,opacity:.025,mixBlendMode:'multiply',pointerEvents:'none'}}/><AbsoluteFill style={{background:'radial-gradient(ellipse,transparent 48%,#00000018)',pointerEvents:'none'}}/><AbsoluteFill style={{background:T.cream,opacity:exit,pointerEvents:'none'}}/></>;
};
export const Icon:React.FC<{kind?:number;size?:number;color?:string}>=({kind=0,size=80,color=T.orange})=>{
 const paths=[
  'M15 32h34M32 15v34M20 20l24 24M44 20L20 44',
  'M14 14h36v28H14zM10 49h44M26 42v7M38 42v7',
  'M14 45V31h8v14M28 45V22h8v23M42 45V12h8v33',
  'M12 18h40v28H12zM12 18l20 16 20-16',
  'M22 16l26 16-26 16z',
  'M40 40l14 14M43 28a15 15 0 1 1-30 0 15 15 0 1 1 30 0',
  'M20 22a12 12 0 1 0 24 0 12 12 0 1 0-24 0M12 55c0-19 40-19 40 0',
  'M18 10h23l8 9v35H18zM40 10v12h9M25 30h17M25 38h17M25 46h10',
  'M15 32l11 11 24-26',
  'M18 12c28 14 0 28 28 40M46 12C18 26 46 40 18 52M22 20h20M22 32h20M22 44h20',
  'M15 16h34v25H30l-10 10V41h-5zM22 25h20M22 33h15',
  'M32 12l20 11v19L32 53 12 42V23zM32 22v20M23 32h18',
 ];
 return <svg viewBox="0 0 64 64" width={size} height={size} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind%paths.length]}/></svg>;
};
export const Node:React.FC<{x:number;y:number;label?:string;kind?:number;delay?:number;size?:number;dark?:boolean}>=({x,y,label,kind=0,delay=0,size=150,dark=false})=>{
 const f=useCurrentFrame(); const {fps}=useVideoConfig();const pulse=1+Math.sin(f/fps*1.9)*.015;
 return <Enter delay={delay} style={{position:'absolute',left:x-size/2,top:y-size/2,width:size,textAlign:'center'}}><div style={{height:size,display:'flex',alignItems:'center',justifyContent:'center',borderRadius:28,background:dark?T.ink:T.white,boxShadow:T.shadow,border:`2px solid ${T.gold}`,transform:`scale(${pulse})`}}><Icon kind={kind} size={size*.55}/></div>{label&&<div style={{fontSize:28,fontWeight:700,marginTop:15,color:dark?T.cream:T.ink,lineHeight:1.25}}>{label}</div>}</Enter>;
};
export const Wire:React.FC<{d:string;delay?:number;seconds?:number;color?:string}>=({d,delay=0,seconds=.7,color=T.orange})=>{
 const p=useProgress(delay,seconds);
 return <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{position:'absolute',inset:0,pointerEvents:'none'}}><path d={d} fill="none" stroke={T.gold} strokeWidth="18" opacity=".18"/><path d={d} pathLength="1" stroke={color} strokeWidth="7" strokeDasharray="1" strokeDashoffset={1-p} fill="none" strokeLinecap="round" style={{filter:`drop-shadow(0 0 8px ${T.gold})`}}/></svg>;
};
export const Head:React.FC<{text:string;dark?:boolean;delay?:number;top?:number}>=({text,dark=false,delay=0,top=190})=> <Enter delay={delay} style={{position:'absolute',left:100,right:100,top,textAlign:'center',fontFamily:T.fonts.display,fontWeight:900,fontStyle:'italic',fontSize:78,lineHeight:1.02,color:dark?T.white:T.ink,whiteSpace:'pre-line',textShadow:dark?'0 7px 15px #00000080':'none'}}>{text}</Enter>;
export const Foot:React.FC<{text:string;dark?:boolean}>=({text,dark=false})=><Enter delay={.35} style={{position:'absolute',left:100,right:100,bottom:260,textAlign:'center',fontSize:27,fontWeight:700,lineHeight:1.45,color:dark?T.cream:T.muted}}>{text}</Enter>;
export const Panel:React.FC<{screenshot?:string;title?:string;style?:React.CSSProperties;light?:boolean}>=({screenshot,title='BỘ CÔNG CỤ CỦA BẠN',style,light=false})=>{
 const f=useCurrentFrame();const {fps}=useVideoConfig();
 return <div style={{overflow:'hidden',borderRadius:22,boxShadow:T.panelShadow,background:light?T.white:T.dark,color:light?T.ink:T.cream,...style}}>
  {screenshot?<Img src={asset(screenshot)} style={{width:'100%',display:'block',transform:`scale(${1+.008*Math.sin(f/fps)})`}}/>:<><div style={{padding:'20px 28px',fontSize:19,borderBottom:`1px solid ${T.muted}40`,display:'flex',justifyContent:'space-between'}}><span>● ● ●</span><span>{title}</span><span>↗</span></div><div style={{padding:30}}>{['Tổng quan','Dữ liệu đầu vào','Kế hoạch thực hiện','Kết quả & kiểm tra'].map((s,i)=><div key={s} style={{display:'flex',alignItems:'center',gap:24,padding:20,borderBottom:`1px solid ${T.muted}25`,fontSize:22}}><Icon size={30} kind={7+i}/><span>{s}</span><span style={{marginLeft:'auto',background:i===3?T.green:T.muted,width:70,height:10,borderRadius:10}}/></div>)}</div></>}
 </div>;
};
export const Sfx:React.FC<{enabled:boolean;events?:{at:number;file:string;gain?:number}[]}>=({enabled,events=[{at:0,file:'whoosh-soft.wav',gain:.32},{at:.6,file:'ui-pop.wav',gain:.25},{at:1.4,file:'confirm-chime.wav',gain:.17}]})=>{
 const {fps,durationInFrames}=useVideoConfig();return enabled?<>{events.filter(e=>e.at*fps<durationInFrames).map((e,i)=><Sequence key={i} from={Math.round(e.at*fps)}><Audio src={staticFile('sfx/'+e.file)} volume={e.gain??.2}/></Sequence>)}</>:null;
};
