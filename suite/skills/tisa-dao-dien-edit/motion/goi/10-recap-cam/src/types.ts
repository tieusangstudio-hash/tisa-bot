export type Media = {src: string; type: 'image'|'video'; start?: number; fit?: 'cover'|'contain'; position?: string};
export type TemplateProps = {id: string; name: string; kind: string; kicker: string; headline: string; accent?: string; duration: number; color?: string; fontSize?: number; number?: number; address?: string; locationLabel?: string; items?: string[]; itemsAt?: number[]; media?: Media; media2?: Media; media3?: Media; map?: Media; label?: string; transparent?: boolean; position?: number; sound?: boolean; sfx?: string; origin?: string; showcaseLabel?: boolean};
export type Segment = {start:number; duration:number; sourceStart:number};
export type Graphic = Partial<TemplateProps> & {template:string; start:number; duration:number};
export type Job = {schemaVersion:1; id:string; version:number; duration:number; fps:number; source:Media; segments:Segment[]; graphics:Graphic[]; music?:{src:string; volume:number}; sourceHasAudio?:boolean; voiceVolume?:number; sound?:boolean};
