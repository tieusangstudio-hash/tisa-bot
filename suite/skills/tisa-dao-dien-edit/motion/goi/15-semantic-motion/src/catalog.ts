import data from '../catalog.json';
export const catalog=data;
export type TemplateId=string;
export type Item={label:string;value?:number;icon?:string;color?:string;status?:"keep"|"cut"};
export type GraphicProps={templateId:TemplateId;title?:string;subtitle?:string;items?:Item[];value?:number;unit?:string;keyword?:string;name?:string;role?:string;portrait?:string;screenshot?:string;code?:string[];dark?:boolean;highlight?:{x:number;y:number;width:number;height:number};waveform?:number[];sound?:boolean;transparent?:boolean};
