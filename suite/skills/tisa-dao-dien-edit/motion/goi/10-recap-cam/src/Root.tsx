import React,{useEffect,useState} from 'react';
import {AbsoluteFill,Audio,Composition,Sequence,continueRender,delayRender,staticFile,useVideoConfig} from 'remotion';
import {presets} from './catalog';
import {Graphic} from './Templates';
import {Asset} from './primitives';
import type {Job,TemplateProps} from './types';
const fontCSS=`div{box-sizing:border-box;}@font-face{font-family:BeVietnam;src:url('${staticFile('fonts/BeVietnamPro-ExtraBold.woff2')}') format('woff2');font-weight:800;font-display:block;}@font-face{font-family:BeVietnam;src:url('${staticFile('fonts/BeVietnamPro-Regular.woff2')}') format('woff2');font-weight:400;font-display:block;}`;
const FontGate:React.FC<{children:React.ReactNode}>=({children})=>{const [h]=useState(()=>delayRender('Vietnamese fonts'));useEffect(()=>{Promise.all([document.fonts.load('800 64px BeVietnam'),document.fonts.load('400 32px BeVietnam')]).then(()=>continueRender(h));},[h]);return <><style>{fontCSS}</style>{children}</>;};
const Template:React.FC<TemplateProps>=p=><FontGate><Graphic {...p}/></FontGate>;
const Showcase:React.FC=()=>{const {fps}=useVideoConfig();return <FontGate>{presets.map((p,i)=><Sequence key={p.id} from={Math.round(i*3.5*fps)} durationInFrames={Math.round(3.5*fps)}><Graphic {...p} showcaseLabel/></Sequence>)}</FontGate>;};
const defaultJob:Job={schemaVersion:1,id:'example',version:1,duration:3.5,fps:30,source:{src:'demo/event.svg',type:'image'},segments:[{start:0,duration:3.5,sourceStart:0}],graphics:[{template:'M01',start:0,duration:3.5}],sound:true};
const EditJob:React.FC<Job>=job=>{const {fps}=useVideoConfig();return <FontGate><AbsoluteFill style={{background:'#101114'}}>{job.segments.map((s,i)=><Sequence key={i} from={Math.round(s.start*fps)} durationInFrames={Math.round(s.duration*fps)}><Asset media={{...job.source,start:s.sourceStart}} stillMotion={false}/>{job.source.type==='video'&&job.sourceHasAudio!==false&&<Audio src={staticFile(job.source.src)} startFrom={Math.round(s.sourceStart*fps)} volume={job.voiceVolume??1}/>}</Sequence>)}
{job.graphics.map((g,i)=>{const preset=presets.find(p=>p.id===g.template);if(!preset)throw new Error('Unknown template '+g.template);const over=['hook','caption','condition','learning','badge'].includes(preset.kind);return <Sequence key={i} from={Math.round(g.start*fps)} durationInFrames={Math.round(g.duration*fps)}><Graphic {...preset} {...g} media={g.media??(over?undefined:preset.media)} transparent={over} sound={job.sound??false}/></Sequence>;})}
{job.music&&<Audio src={staticFile(job.music.src)} loop volume={job.music.volume}/>}</AbsoluteFill></FontGate>;};
export const Root:React.FC=()=><>
{presets.map(p=><Composition key={p.id} id={p.id} component={Template} defaultProps={p} width={1080} height={1920} fps={30} durationInFrames={105} calculateMetadata={({props})=>({durationInFrames:Math.max(30,Math.round(props.duration*30))})}/>)}
<Composition id="Showcase" component={Showcase} width={1080} height={1920} fps={30} durationInFrames={1890}/>
<Composition id="EditJob" component={EditJob} defaultProps={defaultJob} width={1080} height={1920} fps={30} durationInFrames={105} calculateMetadata={({props})=>({fps:props.fps,durationInFrames:Math.round(props.duration*props.fps)})}/>
</>;
