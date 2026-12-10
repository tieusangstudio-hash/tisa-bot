import React from 'react';
import {Composition,Sequence,AbsoluteFill} from 'remotion';
import {Motion} from './Motion';
import {catalog} from './catalog';
import {Fonts,Background,Finish} from './components';
import {Editor,frames} from './Editor';
import type {Plan} from './types';
const Gallery:React.FC=()=><AbsoluteFill><Fonts/>{catalog.map((t,i)=><Sequence key={t.id} from={i*120} durationInFrames={120}><Motion templateId={t.id}/></Sequence>)}</AbsoluteFill>;
const Template:React.FC<React.ComponentProps<typeof Motion>>=(p)=><><Fonts/><Motion {...p}/></>;
const Edit:React.FC<{plan:Plan}>=(p)=><><Fonts/><div style={{position:'absolute',inset:0,transform:`scale(${p.plan.width/1080},${p.plan.height/1920})`,transformOrigin:'top left',width:1080,height:1920}}><Editor {...p}/></div></>;
const Backdrop:React.FC<{variant?:string}>=({variant='paper'})=><><Background variant={variant}/><Finish/></>;
const defaultPlan:Plan={version:1,fps:30,width:1080,height:1920,clips:[{start:0,end:4,layout:'graphic',templateId:'M04'}],captions:[],sfx:[]};
export const Root:React.FC=()=><>
 <Composition id='NavyGallery' component={Gallery} fps={30} width={1080} height={1920} durationInFrames={catalog.length*120}/>
 <Composition id='NavyTemplate' component={Template} fps={30} width={1080} height={1920} durationInFrames={120} defaultProps={{templateId:'M01'}}/>
 <Composition id='NavyBackground' component={Backdrop} fps={30} width={1080} height={1920} durationInFrames={180} defaultProps={{variant:'paper'}}/>
 <Composition id='NavyEdit' component={Edit} fps={30} width={1080} height={1920} durationInFrames={120} defaultProps={{plan:defaultPlan}} calculateMetadata={({props})=>({durationInFrames:props.plan.clips.reduce((n,c)=>n+frames(c,props.plan.fps),0),fps:props.plan.fps,width:props.plan.width,height:props.plan.height})}/>
</>;
