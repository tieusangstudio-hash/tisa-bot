import React from 'react';
import {AbsoluteFill,Audio,OffthreadVideo,Sequence,useCurrentFrame,useVideoConfig} from 'remotion';
import {GraphicProps} from './catalog';
import {CardContent} from './Graphics';
import {asset,Background,Enter,Exit,Finish,Sfx,SfxEvent,Still,Text} from './primitives';
import {T} from './theme';
export type Caption={startMs:number;endMs:number;text:string;y?:number;words?:{text:string;startMs:number;endMs:number}[]};
export type Scene={startMs:number;endMs:number;sourceInMs?:number;layout:'talking'|'hook'|'broll'|'graphic';templateId?:string;graphic?:Partial<GraphicProps>;broll?:string;brollInMs?:number;brollDurationMs?:number;brollType?:'video'|'image';facePosition?:string;cardTop?:number;cardScale?:number;captionY?:number;headline?:string;sfx?:SfxEvent[]};
export type Job={schemaVersion:1;fps:number;durationMs:number;source?:string;sourceDurationMs?:number;sourceHasAudio?:boolean;scenes:Scene[];captions:Caption[];music?:{file:string;gain:number};sound?:boolean;allowDemo?:boolean;title?:string};
const Source:React.FC<{src:string;inMs:number;position?:string}>=({src,inMs,position='50% 40%'})=>{const{fps}=useVideoConfig();return <OffthreadVideo src={asset(src)} trimBefore={Math.round(inMs/1000*fps)} muted style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',objectPosition:position}}/>;};
const Captions:React.FC<{job:Job;scene:Scene}>=({job,scene})=>{const f=useCurrentFrame();const{fps}=useVideoConfig();const ms=scene.startMs+f/fps*1000,c=job.captions.find(x=>x.startMs<=ms&&x.endMs>ms);if(!c)return null;return <div style={{position:'absolute',top:(c.y??scene.captionY??(scene.templateId&&scene.layout==='talking'?.47:.75))*1920,left:80,right:170,textAlign:'center'}}><div style={{display:'inline-block',padding:'14px 22px',borderRadius:14,background:'#12070DD9',fontFamily:T.fonts.body,fontWeight:800,fontSize:43,lineHeight:1.3,color:T.white,whiteSpace:'pre-line'}}>{c.words?.length?c.words.map((w,i)=><React.Fragment key={i}><span style={{color:w.startMs<=ms&&w.endMs>ms?T.pink:T.white}}>{w.text}</span>{i<c.words!.length-1?' ':''}</React.Fragment>):c.text}</div></div>;};
const SceneView:React.FC<{job:Job;scene:Scene}>=({job,scene})=>{
 const{fps}=useVideoConfig();const input=scene.sourceInMs??scene.startMs,src=job.source,g={...scene.graphic,templateId:scene.templateId??'SM01',sound:false};const scale=scene.cardScale??.85;
 return <AbsoluteFill style={{background:T.dark,fontFamily:T.fonts.body}}><Background/>
 {['talking','hook'].includes(scene.layout)&&src&&<Source src={src} inMs={input} position={scene.facePosition}/>}
 {scene.layout==='broll'&&scene.broll&&(scene.brollType==='image'?<Still src={scene.broll} fit="contain" style={{position:'absolute',inset:0}}/>:<Source src={scene.broll} inMs={scene.brollInMs??0}/>)}
 {scene.layout==='graphic'&&<><Enter delay={.04} style={{position:'absolute',left:80,right:170,top:220}}><Text size={67}>{g.title??scene.headline??''}</Text>{g.subtitle&&<Text size={29} color={T.muted} style={{marginTop:24}}>{g.subtitle}</Text>}</Enter><Exit style={{position:'absolute',left:60,top:700,width:880,height:620}}><Enter delay={.12}><CardContent {...g}/></Enter></Exit></>}
 {scene.layout==='talking'&&scene.templateId&&<Exit style={{position:'absolute',left:70,top:scene.cardTop??1060,width:880*scale,height:620*scale}}><Enter delay={.05}><div style={{transform:`scale(${scale})`,transformOrigin:'top left'}}><CardContent {...g}/></div></Enter></Exit>}
 {(scene.headline||scene.layout==='hook')&&scene.layout!=='graphic'&&<Enter delay={.08} style={{position:'absolute',left:80,right:170,top:160,textAlign:'center',padding:'22px 18px',background:'#160711BF',borderRadius:20,borderBottom:`4px solid ${T.pink}`}}><Text size={scene.layout==='hook'?66:52}>{scene.headline??g.title??''}</Text></Enter>}
 {src&&job.sourceHasAudio!==false&&<Audio src={asset(src)} trimBefore={Math.round(input/1000*fps)} volume={1}/>}
 <Captions job={job} scene={scene}/><Sfx enabled={job.sound!==false} events={scene.sfx??[]}/><Finish/>
 </AbsoluteFill>;
};
export const Edit:React.FC<{job:Job}>=({job})=>{const{fps}=useVideoConfig();return <AbsoluteFill>{job.scenes.map((s,i)=><Sequence key={i} from={Math.round(s.startMs/1000*fps)} durationInFrames={Math.round(s.endMs/1000*fps)-Math.round(s.startMs/1000*fps)}><SceneView job={job} scene={s}/></Sequence>)}{job.music&&<Audio loop src={asset(job.music.file)} volume={f=>{const ms=f/fps*1000;const voice=job.captions.some(c=>ms>=c.startMs-100&&ms<=c.endMs+180);return job.music!.gain*(voice?.55:1);}}/>}</AbsoluteFill>;};
