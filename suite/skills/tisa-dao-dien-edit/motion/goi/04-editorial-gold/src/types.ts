export type Media={src:string;type:'image'|'video';inMs?:number;position?:string};
export type Item={label:string;detail?:string;icon?:string};
export type GraphicProps={templateId:string;title?:string;subtitle?:string;keyword?:string;label?:string;number?:string;value?:number;unit?:string;items?:Item[];images?:string[];media?:Media;host?:Media;foreground?:Media;brand?:string;footer?:string;name?:string;role?:string;dark?:boolean;sound?:boolean;transparent?:boolean;durationFrames?:number;demo?:boolean};
export type Caption={startMs:number;endMs:number;text:string;before?:string;emphasis?:string;after?:string;y?:number};
export type SfxEvent={at:number;file:string;gain?:number};
export type Scene={startMs:number;endMs:number;sourceInMs?:number;layout:'talking'|'hook'|'graphic'|'inset'|'broll'|'screen';templateId?:string;graphic?:Partial<GraphicProps>;broll?:Media;foreground?:Media;position?:string;zoom?:number;captionY?:number;hideCaptions?:boolean;sfx?:SfxEvent[]};
export type Job={schemaVersion:1;fps:number;durationMs:number;source?:string;sourceDurationMs?:number;sourceHasAudio?:boolean;voiceGain?:number;scenes:Scene[];captions:Caption[];music?:{file:string;gain:number;duckGain?:number;speechRanges?:{startMs:number;endMs:number}[]};sound?:boolean;allowDemo?:boolean;title?:string};
