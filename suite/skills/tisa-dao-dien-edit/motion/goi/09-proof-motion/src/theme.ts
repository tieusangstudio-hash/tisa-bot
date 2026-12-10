import {Easing} from 'remotion';
export const T={
 cream:'#FFF4E5',orange:'#F47725',yellow:'#FFDD36',coral:'#EF806B',dark:'#0D1321',ink:'#161C27',white:'#FFFFFF',muted:'#A7B1C4',green:'#84ED54',purple:'#A389F4',blue:'#62A9F8',line:'#D8CABC',red:'#F06772',shadow:'#00000055',shade:'#000000',
 fonts:{display:'Barlow Condensed',body:'Be Vietnam Pro'},
 ease:Easing.bezier(.16,1,.3,1),inOut:Easing.inOut(Easing.cubic),exit:Easing.in(Easing.cubic),
 spring:{damping:22,stiffness:145,mass:.85},
 stage:{width:880,height:620},safe:{left:70,right:150,top:160,bottom:290},
};
