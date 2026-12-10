import {Easing} from 'remotion';

export const theme = {
  colors: {
    bg: '#071018',
    bgAlt: '#0D1820',
    surface: 'rgba(12, 22, 29, 0.86)',
    surfaceSoft: 'rgba(19, 32, 40, 0.72)',
    line: 'rgba(255, 255, 255, 0.12)',
    cyan: '#28C7F4',
    cyanSoft: '#83E2FA',
    orange: '#FF7047',
    orangeSoft: '#FFAA84',
    white: '#F6FAFC',
    textDim: '#AEBAC3',
    ink: '#071018',
  },
  fonts: {
    display: 'Be Vietnam Pro',
    body: 'Be Vietnam Pro',
  },
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
  },
  spring: {
    snappy: {damping: 15, stiffness: 170, mass: 0.65},
    smooth: {damping: 22, stiffness: 95, mass: 1},
    bouncy: {damping: 12, stiffness: 165, mass: 0.7},
  },
} as const;

export const TEMPLATE_FRAMES = 150;
