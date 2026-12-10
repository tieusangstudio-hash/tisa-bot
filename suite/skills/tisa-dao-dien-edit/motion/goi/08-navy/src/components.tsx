import React,{useEffect,useState} from 'react';
import {AbsoluteFill,Img,staticFile,useCurrentFrame,useVideoConfig,spring,interpolate,delayRender,continueRender} from 'remotion';
import {theme,type Accent} from './theme';
export const color=(a:Accent='teal')=>theme.colors[a];
export const ease=(f:number,a:number,b:number,x=0,y=1)=>interpolate(f,[a,b],[x,y],{easing:theme.ease.out,extrapolateLeft:'clamp',extrapolateRight:'clamp'});
export const Fonts:React.FC=()=>{
 const [handle]=useState(()=>delayRender('Load bundled Vietnamese fonts'));
 useEffect(()=>{const data=[['Be Vietnam Pro','bevietnampro/BeVietnamPro-Regular.ttf','400'],['Be Vietnam Pro','bevietnampro/BeVietnamPro-Bold.ttf','700'],['Be Vietnam Pro','bevietnampro/BeVietnamPro-ExtraBold.ttf','800'],['Noto Serif Display','notoserifdisplay/NotoSerifDisplay[wdth,wght].ttf','100 900']];
 Promise.all(data.map(async([family,path,weight])=>{const f=new FontFace(family,`url(${staticFile('fonts/'+path)})`,{weight});await f.load();(document.fonts as FontFaceSet & {add:(font:FontFace)=>FontFaceSet}).add(f);})).then(()=>continueRender(handle)).catch(e=>{console.error(e);throw e;});},[handle]);return null;
};
export const Enter:React.FC<{delay?:number;children?:React.ReactNode;style?:React.CSSProperties}>=({delay=0,children,style})=>{
 const f=useCurrentFrame();const{fps,durationInFrames}=useVideoConfig();const p=Math.min(1,spring({frame:f-Math.round(delay*fps),fps,config:theme.spring}));const out=ease(f,durationInFrames-Math.round(.22*fps),durationInFrames,1,0);
 return <div style={{opacity:p*out,transform:`translateY(${(1-p)*32+(1-out)*-18}px) scale(${.95+.05*p})`,...style}}>{children}</div>;
};
export const Background:React.FC<{variant?:string;transparent?:boolean}>=({variant='paper',transparent=false})=>{
 const f=useCurrentFrame();const{fps,durationInFrames}=useVideoConfig();if(transparent)return null;const angle=2*Math.PI*f/durationInFrames;return <AbsoluteFill style={{background:theme.colors.navy}}>
 <Img src={staticFile(`backgrounds/${variant}.svg`)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
 <AbsoluteFill style={{background:`radial-gradient(ellipse at ${46+Math.sin(angle)*14}% ${42+Math.cos(angle)*14}%, ${theme.colors.blue}44, transparent 58%)`}}/>
 <AbsoluteFill style={{opacity:.28,backgroundImage:`linear-gradient(${theme.colors.line}44 1px,transparent 1px),linear-gradient(90deg,${theme.colors.line}44 1px,transparent 1px)`,backgroundSize:'72px 72px',transform:`translate(${Math.sin(f/fps)*2}px,${Math.cos(f/fps)*2}px)`}}/>
 </AbsoluteFill>;
};
export const Finish:React.FC=()=>{const f=useCurrentFrame();return <><AbsoluteFill style={{pointerEvents:'none',background:theme.colors.blue,opacity:.025,mixBlendMode:'soft-light'}}/><AbsoluteFill style={{pointerEvents:'none',backgroundImage:`url(${staticFile('backgrounds/grain.svg')})`,backgroundPosition:`${(f*7)%256}px ${(f*13)%256}px`,opacity:.035,mixBlendMode:'screen'}}/><AbsoluteFill style={{pointerEvents:'none',background:'radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.28))'}}/></>};
export const Header:React.FC<{title:string;detail?:string;accent?:Accent;tag?:string}>=({title,detail,accent='teal',tag='TISA NAVY MOTION'})=><div style={{position:'absolute',left:96,right:96,top:220}}>{tag&&<Enter><div style={{fontSize:25,letterSpacing:4,color:theme.colors.muted,fontWeight:700}}>{tag}</div></Enter>}<Enter delay={.12}><div style={{fontSize:title.length>27?56:70,lineHeight:1.13,fontWeight:800,color:theme.colors.white,marginTop:24,overflowWrap:'anywhere'}}>{title}</div></Enter><Enter delay={.25}><div style={{height:5,width:130,background:color(accent),marginTop:28}}/></Enter>{detail&&<Enter delay={.34}><div style={{fontSize:31,lineHeight:1.45,color:theme.colors.muted,marginTop:25}}>{detail}</div></Enter>}</div>;
export const Icon:React.FC<{kind?:string;accent?:Accent;size?:number}>=({kind='spark',accent='gold',size=130})=>{
 const f=useCurrentFrame();const{fps}=useVideoConfig();const c=color(accent);const paths:Record<string,React.ReactNode>={
 spark:<path d="M50 9 L59 39 L89 50 L59 60 L50 91 L40 60 L10 50 L40 39Z"/>,
 eye:<><path d="M8 50 Q50 8 92 50 Q50 92 8 50Z"/><circle cx="50" cy="50" r="15"/><circle cx="50" cy="50" r="5"/></>,
 globe:<><circle cx="50" cy="50" r="37"/><ellipse cx="50" cy="50" rx="17" ry="37"/><path d="M14 37 H86 M14 63 H86 M50 13 V87"/></>,
 network:<><path d="M22 25 L76 20 L85 70 L40 88 L22 25 L85 70 M76 20 L40 88"/>{[[22,25],[76,20],[85,70],[40,88]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="5" fill={c}/>)}</>,
 check:<path d="M18 50 L40 73 L84 25"/>,play:<path d="M35 20 L80 50 L35 80Z"/>,};
 return <div style={{width:size,height:size,position:'relative',filter:`drop-shadow(0 0 18px ${c}77)`,transform:`scale(${1+Math.sin(f/fps*2)*.012})`}}><svg viewBox="0 0 100 100" width="100%" height="100%" fill="none" stroke={c} strokeWidth="2.2"><circle cx="50" cy="50" r="47" strokeOpacity=".45" strokeDasharray="2 4" transform={`rotate(${f/fps*12} 50 50)`}/>{paths[kind]||paths.spark}</svg></div>;
};
export const CaptionBox:React.FC<{text:string;highlight?:string;y?:number}>=({text,highlight,y=1420})=>{
 const bits=highlight?text.split(highlight):[text];return <div style={{position:'absolute',top:y,left:100,right:100,display:'flex',justifyContent:'center'}}><Enter><div style={{background:theme.colors.darkGlass,borderRadius:20,padding:'17px 25px',fontWeight:800,fontSize:48,lineHeight:1.28,textAlign:'center',color:theme.colors.white,boxShadow:'0 10px 25px rgba(0,0,0,.3)',maxWidth:860}}>{bits.map((t,i)=><React.Fragment key={i}>{i>0&&<span style={{color:theme.colors.teal}}>{highlight}</span>}{t}</React.Fragment>)}</div></Enter></div>;
};
export const Portrait:React.FC<{label?:string;style?:React.CSSProperties}>=({label='VIDEO CỦA BẠN',style})=>{
 const f=useCurrentFrame();const{durationInFrames}=useVideoConfig();const k=interpolate(f,[0,durationInFrames],[1,1.025],{easing:theme.ease.inOut,extrapolateLeft:'clamp',extrapolateRight:'clamp'});return <div style={{position:'relative',background:`linear-gradient(140deg,${theme.colors.line},${theme.colors.ink})`,overflow:'hidden',...style}}><Img src={staticFile('illustrations/host.svg')} style={{width:'100%',height:'100%',objectFit:'cover',transform:`scale(${k})`}}/><div style={{position:'absolute',bottom:22,left:20,right:20,fontSize:24,color:theme.colors.muted,textAlign:'center',letterSpacing:2}}>{label}</div></div>;
};
export const Panel:React.FC<{children?:React.ReactNode;style?:React.CSSProperties}>=({children,style})=><div style={{position:'absolute',left:96,right:96,top:620,height:760,borderRadius:32,border:`1px solid ${theme.colors.line}`,background:theme.colors.darkGlass,boxShadow:'0 30px 65px rgba(0,0,0,.35)',overflow:'hidden',...style}}>{children}</div>;
