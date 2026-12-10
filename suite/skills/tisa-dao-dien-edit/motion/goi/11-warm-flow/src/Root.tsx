import React from 'react';
import {AbsoluteFill,Composition,Sequence} from 'remotion';
import {catalog,GraphicProps} from './catalog';
import {Graphic} from './Graphics';
import {Fonts} from './primitives';
import {Edit,Job} from './Job';

const One:React.FC<GraphicProps>=props=><><Fonts/><Graphic {...props}/></>;
const Gallery:React.FC=()=><AbsoluteFill><Fonts/>{catalog.map((t,i)=><Sequence key={t.id} from={i*120} durationInFrames={120}><Graphic templateId={t.id}/></Sequence>)}</AbsoluteFill>;
const Movie:React.FC<{job:Job}>=({job})=><><Fonts/><Edit job={job}/></>;
const demo:Job={schemaVersion:1,fps:30,durationMs:4000,scenes:[{startMs:0,endMs:4000,layout:'graphic',templateId:'WF02'}],captions:[]};
export const Root:React.FC=()=><>{catalog.map(t=><Composition key={t.id} id={t.id} component={One} defaultProps={{templateId:t.id,sound:true}} durationInFrames={120} fps={30} width={1080} height={1920}/>)}<Composition id="WarmFlowGallery" component={Gallery} durationInFrames={catalog.length*120} fps={30} width={1080} height={1920}/><Composition id="WarmFlowEdit" component={Movie} defaultProps={{job:demo}} durationInFrames={120} fps={30} width={1080} height={1920} calculateMetadata={({props})=>({durationInFrames:Math.ceil(props.job.durationMs/1000*props.job.fps),fps:props.job.fps})}/></>;
