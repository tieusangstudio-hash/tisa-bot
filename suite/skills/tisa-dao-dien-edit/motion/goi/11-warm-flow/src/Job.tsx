import React from 'react';
import {AbsoluteFill,Audio,Img,OffthreadVideo,Sequence,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Graphic} from './Graphics';
import {GraphicProps,TemplateId} from './catalog';
import {asset,Background,Enter,Finish,Sfx} from './primitives';
import {theme as T} from './theme';

export type Caption={startMs:number;endMs:number;text:string;y?:number};
export type Scene={startMs:number;endMs:number;sourceInMs?:number;layout:'talking'|'split'|'broll'|'graphic';templateId?:TemplateId;graphic?:Partial<GraphicProps>;broll?:string;brollInMs?:number;brollType?:'video'|'image';headline?:string;captionY?:number;facePosition?:string;sfx?:{at:number;file:string;gain?:number}[]};
export type Job={schemaVersion:1;fps:number;durationMs:number;source?:string;sourceDurationMs?:number;sourceHasAudio?:boolean;scenes:Scene[];captions:Caption[];music?:{file:string;gain:number};sound?:boolean;title?:string};
const Source:React.FC<{src:string;inMs:number;muted?:boolean;position?:string}>=({src,inMs,muted=true,position='50% 42%'})=>{
 const {fps}=useVideoConfig();return <OffthreadVideo src={asset(src)} trimBefore={Math.round(inMs/1000*fps)} muted={muted} style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:position}}/>;
};
const Broll:React.FC<{scene:Scene}>=({scene})=>{
 const f=useCurrentFrame();const {fps}=useVideoConfig();
 if(!scene.broll)return <Background dark/>;
 return scene.brollType==='image'?<Img src={asset(scene.broll)} style={{width:'100%',height:'100%',objectFit:'cover',transform:`scale(${1+Math.min(.08,f/fps*.006)}) translateX(${Math.sin(f/fps*.2)*8}px)`}}/>:<Source src={scene.broll} inMs={scene.brollInMs??0}/>;
};
const Subtitles:React.FC<{job:Job;scene:Scene}>=({job,scene})=>{
 const f=useCurrentFrame();const {fps}=useVideoConfig();const ms=scene.startMs+f/fps*1000;
 const c=job.captions.find(x=>x.startMs<=ms&&x.endMs>ms);
 if(!c)return null;
 const y=c.y??scene.captionY??(scene.layout==='split'?.425:scene.layout==='graphic'?.79:.64);
 return <div style={{position:'absolute',top:`${y*100}%`,left:96,right:150,display:'flex',justifyContent:'center',pointerEvents:'none'}}><div style={{maxWidth:800,padding:'12px 22px',borderRadius:12,fontFamily:T.fonts.body,fontSize:44,lineHeight:1.35,fontWeight:700,color:T.white,textAlign:'center',background:'#14151D75',textShadow:'0 3px 5px #00000090',whiteSpace:'pre-line'}}>{c.text}</div></div>;
};
const UpperGraphic:React.FC<{scene:Scene;job:Job}>=({scene,job})=>{
 const g=scene.graphic??{};
 return <AbsoluteFill style={{overflow:'hidden',background:T.cream}}><Background/><div style={{position:'absolute',width:1080,height:1920,left:205,top:-235,transform:'scale(.62)',transformOrigin:'0 0'}}><Graphic templateId={scene.templateId??'WF05'} {...g} title="" subtitle="" transparent={true} sound={false}/></div></AbsoluteFill>;
};
const SceneView:React.FC<{scene:Scene;job:Job}>=({scene,job})=>{
 const {fps}=useVideoConfig();const inMs=scene.sourceInMs??scene.startMs;
 return <AbsoluteFill style={{background:T.ink}}>
 {scene.layout==='graphic'?<Graphic templateId={scene.templateId??'WF02'} {...scene.graphic} sound={false}/>:
 scene.layout==='split'?<><div style={{position:'absolute',inset:'0 0 auto',height:770,overflow:'hidden'}}>{scene.broll?<Broll scene={scene}/>:<UpperGraphic scene={scene} job={job}/>}</div><div style={{position:'absolute',left:0,right:0,top:770,bottom:0,overflow:'hidden'}}>{job.source?<Source src={job.source} inMs={inMs} position={scene.facePosition}/>:<Background dark/>}</div></>:
 scene.layout==='broll'?<Broll scene={scene}/>:
 job.source?<Source src={job.source} inMs={inMs} position={scene.facePosition}/>:<Background dark/>}
 {job.source&&job.sourceHasAudio!==false&&<Audio src={asset(job.source)} trimBefore={Math.round(inMs/1000*fps)} volume={1}/>}
 {scene.headline&&<Enter delay={.12} style={{position:'absolute',left:100,right:150,top:scene.layout==='split'?130:1020,fontFamily:T.fonts.display,fontSize:85,lineHeight:1.04,fontStyle:'italic',fontWeight:900,color:T.white,textShadow:'0 5px 14px #000000',whiteSpace:'pre-line'}}>{scene.headline}</Enter>}
 <Subtitles job={job} scene={scene}/>
 <Sfx enabled={job.sound!==false} events={scene.sfx??[]}/>
 {scene.layout!=='graphic'&&<Finish/>}
 </AbsoluteFill>;
};
export const Edit:React.FC<{job:Job}>=({job})=>{
 const {fps}=useVideoConfig();
 return <AbsoluteFill>{job.scenes.map((scene,i)=>{const from=Math.round(scene.startMs/1000*fps);const end=Math.round(scene.endMs/1000*fps);return <Sequence key={i} from={from} durationInFrames={end-from}><SceneView scene={scene} job={job}/></Sequence>;})}
 {job.music&&<Audio loop src={asset(job.music.file)} volume={job.music.gain}/>}</AbsoluteFill>;
};
