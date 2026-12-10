import {Easing} from 'remotion';
export const theme = {
  colors:{bg:'#101114',panel:'#1d2024',white:'#fffaf3',dim:'#c2beb6',hero:'#F5A623',red:'#7c2428',blue:'#183448',line:'rgba(255,255,255,.20)',black:'#000000'},
  ease:{out:Easing.bezier(.18,.8,.22,1),in:Easing.bezier(.7,0,.9,.3),inOut:Easing.bezier(.45,0,.3,1)},
  font:'BeVietnam', safe:{left:90,right:150,top:180,bottom:300},
  shadow:'0 8px 16px rgba(0,0,0,.6)', spring:{damping:24,stiffness:100,mass:.8}
};
