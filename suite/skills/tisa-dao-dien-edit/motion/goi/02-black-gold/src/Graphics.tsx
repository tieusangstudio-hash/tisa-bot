import type {ReactNode} from "react";
import {interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {GlassPanel, LightSweep, SceneShell} from "./Layers";
import {SfxCue} from "./Sfx";
import {theme} from "./theme";

const enterStyle = (progress: number, distance = 50) => ({
  opacity: progress,
  translate: `0 ${interpolate(progress, [0, 1], [distance, 0], {easing: theme.ease.out, extrapolateLeft: "clamp", extrapolateRight: "clamp"})}px`,
  scale: interpolate(progress, [0, 1], [0.91, 1], {easing: theme.ease.out, extrapolateLeft: "clamp", extrapolateRight: "clamp", output: "perceptual-scale" as const}),
});

const Kicker: React.FC<{children: ReactNode}> = ({children}) => <div style={{fontFamily: theme.fonts.body, color: theme.colors.cream, fontSize: 34, fontWeight: 600, letterSpacing: 1.2, textAlign: "center"}}>{children}</div>;

export const HeroNumber: React.FC<{duration: number; eyebrow?: string; from?: number; to?: number; suffix?: string; caption?: string; decimals?: number}> = ({duration, eyebrow = "DOANH THU MỖI NGÀY", from = 7, to = 20, suffix = " TRIỆU", caption = "CÚ LỘI NGƯỢC DÒNG", decimals = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - 4, fps, config: theme.spring.heavy});
  const countP = spring({frame: frame - 14, fps, config: {damping: 26, stiffness: 58, mass: 1}});
  const value = interpolate(countP, [0, 1], [from, to], {easing: theme.ease.out, extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  // TISA: chiều rộng ước lượng (số ~130px/ký tự, đơn vị ~44px/ký tự) phải vừa 900px
  const kSo = Math.min(1, 900 / (to.toFixed(decimals).length * 130 + suffix.length * 44));
  return <SceneShell duration={duration} label="01 • BIG NUMBER"><div style={{display: "flex", flexDirection: "column", alignItems: "center", gap: 22, ...enterStyle(p)}}><Kicker>{eyebrow}</Kicker><div style={{fontFamily: theme.fonts.display, fontSize: 228 * kSo, lineHeight: 0.9, letterSpacing: -13 * kSo, fontWeight: 900, color: theme.colors.gold, textShadow: `0 0 56px ${theme.colors.goldGlow}`, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap"}}>{value.toFixed(decimals).replace(".", ",")}<span style={{fontSize: 68 * kSo, letterSpacing: -2}}>{suffix}</span></div><div style={{height: 4, width: 560, borderRadius: 99, background: `linear-gradient(90deg, ${theme.colors.transparent}, ${theme.colors.gold}, ${theme.colors.transparent})`}} /><div style={{fontFamily: theme.fonts.display, color: theme.colors.white, fontSize: 72, textAlign: "center", lineHeight: 1, letterSpacing: -2}}>{caption}</div></div><LightSweep delay={5}/><SfxCue type="boom"/><SfxCue type="tick" from={13}/><SfxCue type="success" from={28}/></SceneShell>;
};

export const RevenueChart: React.FC<{duration: number; title?: string; startLabel?: string; endLabel?: string}> = ({duration, title = "DOANH THU TĂNG ĐỀU", startLabel = "7 TRIỆU", endLabel = "20 TRIỆU"}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const titleP = spring({frame: frame - 5, fps, config: theme.spring.snappy});
  const bars = [0.24, 0.34, 0.48, 0.58, 0.72, 0.9];
  return <SceneShell duration={duration} label="02 • REVENUE CHART"><div style={{display: "flex", flexDirection: "column", gap: 50}}><div style={{...enterStyle(titleP), fontFamily: theme.fonts.display, fontSize: 78, lineHeight: 1, color: theme.colors.white, textAlign: "center"}}>{title}</div><GlassPanel style={{height: 720, padding: "70px 58px 56px", display: "flex", flexDirection: "column", justifyContent: "space-between"}}><div style={{height: 510, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 22, borderBottom: `2px solid ${theme.colors.line}`}}>{bars.map((height, index) => {const bp = spring({frame: frame - 12 - index * 4, fps, config: theme.spring.smooth}); return <div key={height} style={{width: 104, height: `${height * bp * 100}%`, minHeight: 8, borderRadius: "20px 20px 2px 2px", background: `linear-gradient(180deg, ${theme.colors.gold}, ${theme.colors.amber})`, boxShadow: index === bars.length - 1 ? `0 0 48px ${theme.colors.goldGlow}` : "none"}} />;})}</div><div style={{display: "flex", justifyContent: "space-between", fontFamily: theme.fonts.display, fontSize: 42}}><span style={{color: theme.colors.muted}}>{startLabel}</span><span style={{color: theme.colors.gold}}>{endLabel}</span></div></GlassPanel></div><SfxCue type="riser"/><SfxCue type="success" from={31}/></SceneShell>;
};

export const FormulaCard: React.FC<{duration: number; number?: number | string; title?: string; subtitle?: string}> = ({duration, number = 5, title = "FORM KỊCH BẢN", subtitle = "Dành riêng cho ngành F&B"}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cardP = spring({frame: frame - 5, fps, config: theme.spring.heavy});
  return <SceneShell duration={duration} label="03 • FORMULA CARD"><GlassPanel style={{padding: "80px 54px", display: "grid", gridTemplateColumns: "310px 1fr", alignItems: "center", gap: 45, ...enterStyle(cardP, 70)}}><div style={{fontFamily: theme.fonts.display, color: theme.colors.gold, fontSize: Math.min(290, 480 / Math.max(1, String(number).length)), lineHeight: 0.8, textAlign: "center", textShadow: `0 0 52px ${theme.colors.goldGlow}`}}>{number}</div><div><div style={{display: "flex", gap: 12, marginBottom: 30}}>{Array.from({length: typeof number === "number" ? Math.max(0, Math.min(9, Math.round(number))) : 0}).map((_, i) => {const p = spring({frame: frame - 12 - i * 4, fps, config: theme.spring.snappy}); return <span key={i} style={{width: 42, height: 28, rotate: `${-7 + i * 3}deg`, borderRadius: 5, backgroundColor: theme.colors.gold, opacity: p, scale: p}}/>;})}</div><div style={{fontFamily: theme.fonts.display, color: theme.colors.white, fontSize: 72, lineHeight: 1, letterSpacing: -2}}>{title}</div><div style={{fontFamily: theme.fonts.body, color: theme.colors.muted, fontWeight: 600, fontSize: 32, marginTop: 24}}>{subtitle}</div></div></GlassPanel><SfxCue type="whoosh"/><SfxCue type="light" from={8}/></SceneShell>;
};

export const SocialProof: React.FC<{duration: number; metric?: string; label?: string; account?: string}> = ({duration, metric = "245,5K", label = "LƯỢT XEM", account = "KÊNH HỌC VIÊN"}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const phoneP = spring({frame: frame - 5, fps, config: theme.spring.smooth});
  const metricP = spring({frame: frame - 20, fps, config: theme.spring.heavy});
  const breathe = 1 + Math.sin(frame / 22) * 0.012;
  return <SceneShell duration={duration} label="04 • SOCIAL PROOF"><div style={{display: "flex", flexDirection: "column", alignItems: "center", gap: 42}}><GlassPanel style={{width: 650, height: 870, padding: 24, ...enterStyle(phoneP), scale: phoneP * breathe}}><div style={{height: "100%", borderRadius: 26, overflow: "hidden", position: "relative", background: `linear-gradient(145deg, ${theme.colors.bgWarm}, ${theme.colors.bg})`}}><div style={{position: "absolute", inset: 0, opacity: 0.45, backgroundImage: `radial-gradient(${theme.colors.line} 2px, transparent 2px)`, backgroundSize: "36px 36px"}}/><div style={{position: "absolute", left: 38, top: 38, fontFamily: theme.fonts.body, color: theme.colors.cream, fontSize: 26, fontWeight: 600}}>{account}</div><div style={{position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"}}><div style={{fontFamily: theme.fonts.display, fontSize: 154, color: theme.colors.gold, lineHeight: 1, scale: metricP, textShadow: `0 0 44px ${theme.colors.goldGlow}`}}>{metric}</div><div style={{fontFamily: theme.fonts.display, fontSize: 48, color: theme.colors.white, marginTop: 14}}>{label}</div></div><svg viewBox="0 0 500 180" style={{position: "absolute", width: 500, left: 50, bottom: 50, overflow: "visible"}}><path d="M20 145 C 120 165, 205 35, 300 100 S 420 20, 480 28" fill="none" stroke={theme.colors.red} strokeWidth="10" strokeLinecap="round"/><circle cx="480" cy="28" r="14" fill={theme.colors.red}/></svg></div></GlassPanel></div><SfxCue type="pop"/><SfxCue type="tick" from={18}/><SfxCue type="success" from={30}/></SceneShell>;
};

export const PainAlert: React.FC<{duration: number; title?: string; words?: string[]; at?: number[]}> = ({duration, title = "HẬU QUẢ", words = ["MẤT ĐỀ XUẤT", "LẸT ĐẸT VIEW", "KHÔNG CHUYỂN ĐỔI"], at}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const titleP = spring({frame: frame - 3, fps, config: theme.spring.heavy});
  return <SceneShell duration={duration} label="05 • PAIN ALERT"><div style={{display: "flex", flexDirection: "column", gap: 30, alignItems: "center"}}><div style={{fontFamily: theme.fonts.display, fontSize: 118, color: theme.colors.red, letterSpacing: -4, textShadow: `0 0 52px ${theme.colors.redSoft}`, ...enterStyle(titleP)}}>{title}</div>{words.map((word, i) => {const p = spring({frame: frame - (at?.[i] ?? 14 + i * 6), fps, config: theme.spring.snappy}); return <div key={word} style={{width: "100%", padding: "34px 40px", borderRadius: 24, border: `2px solid ${theme.colors.red}`, backgroundColor: theme.colors.redSoft, fontFamily: theme.fonts.display, color: theme.colors.white, textAlign: "center", fontSize: 54, letterSpacing: -1, ...enterStyle(p, 42)}}>{word}</div>;})}</div><LightSweep delay={4}/><SfxCue type="transition"/><SfxCue type="heavy" from={10}/><SfxCue type="boom" from={14}/></SceneShell>;
};

export const StepStack: React.FC<{duration: number; title?: string; steps?: string[]; at?: number[]}> = ({duration, title = "3 BƯỚC CHUYỂN ĐỔI", steps = ["GỌI ĐÚNG KHÁCH", "ĐẶC TẢ SẢN PHẨM", "CHỐT HẠ CTA"], at}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <SceneShell duration={duration} label="06 • STEP STACK"><div style={{display: "flex", flexDirection: "column", gap: 28}}><div style={{fontFamily: theme.fonts.display, color: theme.colors.white, fontSize: 76, lineHeight: 1, textAlign: "center", marginBottom: 28}}>{title}</div>{steps.map((step, i) => {const p = spring({frame: frame - (at?.[i] ?? 7 + i * 7), fps, config: theme.spring.smooth}); return <GlassPanel key={step} style={{padding: "34px 38px", display: "grid", gridTemplateColumns: "100px 1fr", alignItems: "center", gap: 20, ...enterStyle(p, 55)}}><div style={{width: 84, height: 84, borderRadius: 22, display: "grid", placeItems: "center", backgroundColor: theme.colors.gold, fontFamily: theme.fonts.display, color: theme.colors.bg, fontSize: 46}}>{i + 1}</div><div style={{fontFamily: theme.fonts.display, color: theme.colors.cream, fontSize: 50, lineHeight: 1}}>{step}</div></GlassPanel>;})}</div><SfxCue type="whoosh"/>{steps.map((_, i) => <SfxCue key={i} type="light" from={7 + i * 7}/>)}</SceneShell>;
};

export const CtaOrbit: React.FC<{duration: number; title?: string; subtitle?: string; hero?: string}> = ({duration, title = "CHỐT HẠ 1 CTA", subtitle = "Không thử • Không đặt hàng", hero}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - 6, fps, config: theme.spring.heavy});
  const orbit = frame * 0.65;
  const breathe = 1 + Math.sin(frame / 20) * 0.018;
  return <SceneShell duration={duration} label="07 • CTA ORBIT"><div style={{height: 880, display: "grid", placeItems: "center", position: "relative"}}><div style={{position: "absolute", width: 700, height: 700, borderRadius: "50%", border: `2px solid ${theme.colors.line}`, rotate: `${orbit}deg`, scale: p}}><span style={{position: "absolute", width: 28, height: 28, borderRadius: "50%", top: -14, left: "50%", backgroundColor: theme.colors.gold, boxShadow: `0 0 34px ${theme.colors.goldGlow}`}} /></div><div style={{position: "absolute", width: 540, height: 540, borderRadius: "50%", border: `3px solid ${theme.colors.gold}`, backgroundColor: "rgba(9,8,6,.78)", boxShadow: `0 0 70px ${theme.colors.goldGlow}, inset 0 0 80px ${theme.colors.goldFaint}`, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", padding: 50, ...enterStyle(p), scale: p * breathe}}><div style={{fontFamily: theme.fonts.display, color: theme.colors.white, fontSize: 48, lineHeight: 1.1}}>{hero ? title : title.split("1")[0]}</div><div style={{fontFamily: theme.fonts.display, color: theme.colors.gold, fontSize: hero ? Math.min(180, 430 / (Math.max(...hero.split("\n").map((x) => x.length)) * 0.62)) : 180, lineHeight: 0.9, whiteSpace: "pre-line"}}>{hero ?? "1 CTA"}</div><div style={{fontFamily: theme.fonts.body, color: theme.colors.muted, fontSize: 30, marginTop: 30}}>{subtitle}</div></div></div><SfxCue type="riser"/><SfxCue type="boom" from={10}/><SfxCue type="shimmer" from={24}/></SceneShell>;
};

export const KeywordBurst: React.FC<{duration: number; lead?: string; keyword?: string; color?: "gold" | "red"}> = ({duration, lead = "LÀM VIDEO", keyword = "ĐÚNG FORMAT", color = "gold"}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p1 = spring({frame: frame - 5, fps, config: theme.spring.smooth});
  const p2 = spring({frame: frame - 13, fps, config: theme.spring.heavy});
  const hero = color === "red" ? theme.colors.red : theme.colors.gold;
  return <SceneShell duration={duration} label="08 • KEYWORD BURST"><div style={{display: "flex", flexDirection: "column", alignItems: "center", gap: 30}}><div style={{fontFamily: theme.fonts.body, color: theme.colors.cream, fontSize: 42, fontWeight: 600, ...enterStyle(p1)}}>{lead}</div><div style={{fontFamily: theme.fonts.display, color: hero, fontSize: 132, lineHeight: 0.92, letterSpacing: -6, textAlign: "center", textShadow: `0 0 54px ${color === "red" ? theme.colors.redSoft : theme.colors.goldGlow}`, ...enterStyle(p2, 80)}}>{keyword}</div><div style={{width: interpolate(p2, [0, 1], [0, 720], {easing: theme.ease.out, extrapolateLeft: "clamp", extrapolateRight: "clamp"}), height: 10, borderRadius: 99, backgroundColor: hero, boxShadow: `0 0 30px ${hero}`}} /></div><LightSweep delay={9}/><SfxCue type="whoosh"/><SfxCue type="pop" from={11}/><SfxCue type="light" from={15}/></SceneShell>;
};
