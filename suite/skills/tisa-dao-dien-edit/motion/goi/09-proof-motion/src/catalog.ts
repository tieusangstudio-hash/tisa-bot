import data from '../catalog.json';
export const catalog=data;
export type TemplateId=string;
export type Item={label:string;value?:number;icon?:string;color?:string;atMs?:number};
export type GraphicProps={templateId:TemplateId;title?:string;subtitle?:string;items?:Item[];value?:number;unit?:string;keyword?:string;name?:string;role?:string;portrait?:string;screenshot?:string;code?:string[];codeAtMs?:number[];dark?:boolean;highlight?:{x:number;y:number;width:number;height:number};sound?:boolean;transparent?:boolean};
