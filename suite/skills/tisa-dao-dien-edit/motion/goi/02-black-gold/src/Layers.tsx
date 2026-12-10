import {createContext, useContext, type CSSProperties, type ReactNode} from "react";
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {theme} from "./theme";

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 32) * 34;
  return (
    <AbsoluteFill style={{backgroundColor: theme.colors.bg, overflow: "hidden"}}>
      <div style={{position: "absolute", width: 1100, height: 1100, top: -520, left: -420 + drift, borderRadius: "50%", filter: "blur(70px)", background: `radial-gradient(circle, ${theme.colors.goldSoft}, ${theme.colors.transparent} 68%)`}} />
      <div style={{position: "absolute", width: 900, height: 900, right: -380 - drift, bottom: -310, borderRadius: "50%", filter: "blur(84px)", background: `radial-gradient(circle, ${theme.colors.grade}, ${theme.colors.transparent} 70%)`}} />
      <div style={{position: "absolute", left: -180, right: -180, bottom: -440, height: 1050, perspective: 760, opacity: 0.72}}>
        <div style={{position: "absolute", inset: 0, rotate: "x 64deg", backgroundImage: `linear-gradient(${theme.colors.line} 1px, transparent 1px), linear-gradient(90deg, ${theme.colors.line} 1px, transparent 1px)`, backgroundSize: "92px 92px", backgroundPosition: `0 ${frame % 92}px`, maskImage: "linear-gradient(to top, black, transparent 84%)"}} />
      </div>
    </AbsoluteFill>
  );
};

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const texture = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.78' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.52'/%3E%3C/svg%3E")`;
  return <AbsoluteFill style={{pointerEvents: "none", opacity: 0.035, mixBlendMode: "overlay", backgroundImage: texture, backgroundPosition: `${(frame * 7) % 180}px ${(frame * 11) % 180}px`}} />;
};

export const Chrome: React.FC = () => (
  <>
    <AbsoluteFill style={{pointerEvents: "none", backgroundColor: theme.colors.grade, mixBlendMode: "soft-light"}} />
    <Grain />
    <AbsoluteFill style={{pointerEvents: "none", background: `radial-gradient(ellipse at center, ${theme.colors.transparent} 52%, ${theme.colors.vignette} 100%)`}} />
  </>
);

// TISA: transparent = bỏ nền (lớp phủ trên video), padding = khung nội dung theo khổ, hideLabel = ẩn nhãn catalog
export const ShellCtx = createContext<{transparent?: boolean; padding?: string; hideLabel?: boolean; tren?: boolean}>({});
export const SceneShell: React.FC<{duration: number; label: string; children: ReactNode; style?: CSSProperties}> = ({duration, label, children, style}) => {
  const shell = useContext(ShellCtx);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const exit = interpolate(frame, [duration - Math.round(fps * 0.3), duration - 1], [1, 0], {easing: theme.ease.in, extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const exitY = interpolate(frame, [duration - Math.round(fps * 0.3), duration - 1], [0, -36], {easing: theme.ease.in, extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return (
    <AbsoluteFill style={{backgroundColor: shell.transparent ? undefined : theme.colors.bg}}>
      {!shell.transparent && <Background />}
      <AbsoluteFill style={{padding: shell.padding ?? "180px 78px 210px", justifyContent: shell.tren ? "flex-start" : "center", opacity: exit, translate: `0 ${exitY}px`, ...style}}>
        {!shell.hideLabel && <div style={{position: "absolute", top: 104, left: 78, fontFamily: theme.fonts.body, fontWeight: 600, fontSize: 27, letterSpacing: 3.2, textTransform: "uppercase", color: theme.colors.muted}}>{label}</div>}
        {children}
      </AbsoluteFill>
      {!shell.transparent && <Chrome />}
    </AbsoluteFill>
  );
};

export const LightSweep: React.FC<{delay?: number}> = ({delay = 0}) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [delay, delay + 16], [-700, 1500], {easing: theme.ease.inOut, extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const opacity = interpolate(frame, [delay, delay + 4, delay + 13, delay + 16], [0, 0.82, 0.46, 0], {easing: [theme.ease.out, theme.ease.inOut, theme.ease.in], extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return <div style={{position: "absolute", top: -240, bottom: -240, width: 250, left: 0, translate: `${x}px 0`, rotate: "12deg", opacity, filter: "blur(38px)", background: `linear-gradient(90deg, ${theme.colors.transparent}, ${theme.colors.amber}, ${theme.colors.cream}, ${theme.colors.transparent})`, mixBlendMode: "screen"}} />;
};

export const GlassPanel: React.FC<{children: ReactNode; style?: CSSProperties}> = ({children, style}) => (
  <div style={{backgroundColor: theme.colors.panel, border: `2px solid ${theme.colors.border}`, borderRadius: 38, boxShadow: `0 38px 90px ${theme.colors.shadow}, inset 0 0 70px ${theme.colors.goldFaint}`, ...style}}>{children}</div>
);
