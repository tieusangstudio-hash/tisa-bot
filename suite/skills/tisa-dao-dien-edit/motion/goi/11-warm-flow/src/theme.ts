import {Easing} from 'remotion';
export const theme = {
  cream: '#FFF4E4', peach: '#E7AD94', orange: '#ED8B26', gold: '#FFC974',
  ink: '#211C1B', dark: '#14151D', white: '#FFFFFF', muted: '#9B8170',
  red: '#E94545', green: '#39896B', line: '#E5D2BA', glass: '#FFFFFF18',
  fonts: {display:'Barlow Condensed', body:'Be Vietnam Pro', number:'Source Serif 4'},
  ease: Easing.bezier(0.16,1,0.3,1), inOut:Easing.inOut(Easing.cubic),
  spring:{damping:21,stiffness:140,mass:0.85},
  shadow:'0 24px 55px #5E341F30', panelShadow:'0 30px 70px #00000045',
};
