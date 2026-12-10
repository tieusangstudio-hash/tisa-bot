import type {Accent} from './theme';
export type Caption={start:number;end:number;text:string;highlight?:string;y?:number;};
export type Clip={src?:string;hasAudio?:boolean;start:number;end:number;layout?:'host'|'panel'|'graphic'|'comparison'|'before-after'|'broll';templateId?:string;title?:string;detail?:string;accent?:Accent;icon?:string;values?:number[];value?:number;unit?:string;steps?:string[];labels?:string[];compareSrc?:string;compareStart?:number;brollSrc?:string;brollStart?:number;pipSrc?:string;pipStart?:number;pipTransparent?:boolean;proofSrcs?:string[];proofStart?:number;zoom?:number;fit?:'cover'|'contain';objectPosition?:string;};
export type SfxCue={at:number;file:string;volume?:number;};
export type Plan={version:1;fps:number;width:number;height:number;clips:Clip[];captions:Caption[];sfx:SfxCue[];background?:string;voiceVolume?:number;music?:{src:string;volume:number};};
