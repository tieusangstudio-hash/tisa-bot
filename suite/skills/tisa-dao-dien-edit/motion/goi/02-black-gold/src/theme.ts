import {Easing} from "remotion";

export const theme = {
  colors: {
    bg: "#090806",
    bgWarm: "#1D1108",
    panel: "rgba(18, 13, 8, 0.90)",
    panelSoft: "rgba(28, 19, 10, 0.68)",
    gold: "#FFD400",
    amber: "#FFAA00",
    cream: "#FFF8E8",
    white: "#FFFFFF",
    muted: "#C9BEA7",
    red: "#E52638",
    redSoft: "rgba(229, 38, 56, 0.22)",
    goldSoft: "rgba(255, 212, 0, 0.18)",
    goldGlow: "rgba(255, 180, 0, 0.42)",
    goldFaint: "rgba(255, 212, 0, 0.08)",
    line: "rgba(255, 196, 0, 0.28)",
    border: "rgba(255, 220, 90, 0.46)",
    shadow: "rgba(0, 0, 0, 0.62)",
    grade: "rgba(255, 141, 0, 0.09)",
    vignette: "rgba(0, 0, 0, 0.56)",
    transparent: "rgba(0, 0, 0, 0)",
  },
  fonts: {
    display: "TisaDisplay, Arial Black, sans-serif",
    body: "TisaBody, Arial, sans-serif",
  },
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
  },
  spring: {
    snappy: {damping: 14, stiffness: 170, mass: 0.62},
    smooth: {damping: 22, stiffness: 92, mass: 0.9},
    heavy: {damping: 18, stiffness: 120, mass: 1.1},
  },
} as const;
