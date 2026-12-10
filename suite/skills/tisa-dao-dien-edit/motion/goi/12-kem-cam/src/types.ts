export type Media={src:string;type:'image'|'video';start?:number};
export type SceneProps={id:string;title:string;subtitle?:string;items?:string[];itemsAt?:number[];media?:Media;images?:string[];source?:Media;mode?:'overlay'|'split'|'full';duration?:number;color?:string;sound?:boolean;sfx?:string;sounds?:{at:number;file:string;volume?:number}[];transparent?:boolean;showLabel?:boolean};
export type Event=SceneProps&{start:number;duration:number};
export type Caption={start:number;end:number;text:string;words?:{text:string;start:number;end:number}[]};
export type Job={id:string;duration:number;fps:number;source:Media;scenes:Event[];captions?:Caption[];captionMode?:'off'|'phrase'|'word';voiceVolume?:number;music?:{src:string;volume:number};};
