import {Easing} from 'remotion';
export const T={
 cream:'#FFF7FA',orange:'#FF8739',yellow:'#FFD17A',coral:'#FF78AD',pink:'#F54F9E',dark:'#170711',ink:'#250C20',white:'#FFF8FC',muted:'#C8A9BD',green:'#75F0B0',purple:'#BE83FF',blue:'#7EBFF5',line:'#713255',red:'#FA737A',shadow:'#00000066',shade:'#000000',
 fonts:{display:'Be Vietnam Pro',body:'Be Vietnam Pro'},
 ease:Easing.bezier(.16,1,.3,1),inOut:Easing.inOut(Easing.cubic),exit:Easing.in(Easing.cubic),
 spring:{damping:22,stiffness:145,mass:.85},
 stage:{width:880,height:620},safe:{left:70,right:150,top:160,bottom:290},
};
