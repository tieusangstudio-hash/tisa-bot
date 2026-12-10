import {Composition} from 'remotion';
import {data,ProjectVideo} from './ProjectVideo';
export const Root=()=> <Composition id="TisaCommandMotionVideo" component={ProjectVideo} durationInFrames={data.durationInFrames} fps={data.fps} width={1080} height={1920}/>;
