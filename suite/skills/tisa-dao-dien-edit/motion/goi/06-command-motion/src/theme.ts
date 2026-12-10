import {Easing} from 'remotion';

export const theme = {
  colors: {
    bg: '#0E141B',
    panel: '#17202A',
    panel2: '#202B36',
    hero: '#FFB000',
    heroBright: '#FFC83D',
    accent: '#FF4D36',
    white: '#F5F5F2',
    muted: '#B9C0C8',
    black: '#05080B',
  },
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
    inOut: Easing.bezier(0.65, 0, 0.35, 1),
  },
  spring: {
    snappy: {damping: 16, stiffness: 210, mass: 0.7},
    smooth: {damping: 24, stiffness: 130, mass: 0.9},
  },
  font: 'Be Vietnam Pro, Arial, sans-serif',
} as const;

