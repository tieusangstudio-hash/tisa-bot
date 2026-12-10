import {Easing} from 'remotion';
export const theme = {
  colors: {navy:'#06162F', ink:'#030C1C', blue:'#1264C7', teal:'#67E6C2', gold:'#F0D46B', purple:'#B799EE', red:'#F36755', white:'#F5F5F1', muted:'#A4B8D4', line:'#29456A', darkGlass:'rgba(3,12,28,.92)', lightGlass:'rgba(245,245,241,.10)'},
  ease: {out:Easing.bezier(.16,1,.3,1), in:Easing.bezier(.7,0,.84,0), inOut:Easing.bezier(.65,0,.35,1)},
  spring:{damping:22, stiffness:150, mass:.8},
  fonts:{sans:'Be Vietnam Pro',serif:'Noto Serif Display'},
  layout:{captionY:1420,top:230,inset:96},
};
export type Accent = 'teal'|'gold'|'purple'|'red';
