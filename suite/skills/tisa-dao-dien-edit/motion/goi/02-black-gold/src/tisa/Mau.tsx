// Các mẫu TISA mới của bộ Black–Gold: đen tuyền, vàng kim #FFD400, kem, đỏ cho cảnh báo; chữ Be Vietnam Pro Black,
// thẻ kính viền vàng, ánh sáng quét, sàn lưới phối cảnh. Mỗi mẫu một hình dạng riêng, vào bằng chuyển động 3D.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Background, Chrome} from '../Layers';
import {theme} from '../theme';
import {Dat, doChu, hop, lo, moc, ngat, noi, ra, useBo, vua, vuaNhieu, type Bo} from './kit';

const C = theme.colors;
const FD = theme.fonts.display;
const FB = theme.fonts.body;
const HOA = (s: unknown) => String(s ?? '').toUpperCase();
const VANG = `linear-gradient(180deg, #FFE87A 0%, ${C.gold} 46%, ${C.amber} 100%)`;
const Dong: React.FC<{l: string[]}> = ({l}) => <>{l.map((x, i) => <div key={i}>{x}</div>)}</>;

// vệt sáng quét chéo trong một khối (khối cần overflow hidden)
const Quet: React.FC<{tu: number; dai?: number; manh?: number}> = ({tu, dai = 18, manh = 0.42}) => {
  const {f} = useBo();
  const x = noi(f, [tu, tu + dai], [-40, 140]);
  if (f < tu || f > tu + dai) return null;
  return <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen',
    background: `linear-gradient(105deg, transparent ${x - 22}%, rgba(255,236,170,${manh}) ${x}%, transparent ${x + 22}%)`}}/>;
};

// cảnh toàn màn hình (nền đen–vàng) hoặc lớp phủ trong suốt; tự mờ ra cuối đoạn
const Canh: React.FC<{trong?: boolean; children: React.ReactNode}> = ({trong, children}) => {
  const b = useBo(); const o = ra(b);
  return (
    <AbsoluteFill style={{background: 'transparent'}}>
      {!trong && <Background/>}
      <AbsoluteFill style={{opacity: o, transform: `translateY(${(1 - o) * -34 * b.u}px)`}}>{children}</AbsoluteFill>
      {!trong && <Chrome/>}
    </AbsoluteFill>
  );
};

const kinh = (u: number, r = 30): React.CSSProperties => ({
  background: C.panel, border: `${2 * u}px solid ${C.border}`, borderRadius: r * u,
  boxShadow: `0 ${30 * u}px ${80 * u}px ${C.shadow}, inset 0 0 ${60 * u}px ${C.goldFaint}`,
});

// ================= LỚP PHỦ =================

// tieu-de: tấm kính bản lề trái xoay vào (rotateY), thanh vàng đứng, dòng 2 vàng lớn
export const TitlePlate: React.FC<{d1?: string; d2?: string; nho?: boolean}> = ({d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.78 : 0.5) * W;
  const t2 = vua(HOA(d2 || d1), {maxW, max: 120 * u, min: 56 * u, font: FD, dong: 2, ls: -0.03});
  const t1 = d2 && d1 ? vua(HOA(d1), {maxW, max: 46 * u, min: 26 * u, font: FB, weight: 600, dong: 2, ls: 0.06}) : null;
  const p = lo(f, fps, 1, {damping: 15, stiffness: 110, mass: 0.9});
  const p2 = lo(f, fps, 9, theme.spring.heavy);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1800 * u}}>
        <div style={{...kinh(u, 24), position: 'relative', overflow: 'hidden', padding: `${32 * u}px ${58 * u}px ${36 * u}px ${74 * u}px`,
          transformOrigin: 'left center', transform: `rotateY(${(1 - p) * -82}deg) translateZ(${(1 - p) * -220 * u}px)`, opacity: noi(p, [0, 0.25], [0, 1])}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 14 * u, background: VANG, transform: `scaleY(${p2})`, transformOrigin: 'top'}}/>
          {t1 && <div style={{fontFamily: FB, fontWeight: 600, fontSize: t1.px, color: C.cream, letterSpacing: '0.06em', lineHeight: 1.18, marginBottom: 12 * u, opacity: p2}}><Dong l={t1.lines}/></div>}
          <div style={{fontFamily: FD, fontWeight: 900, fontSize: t2.px, lineHeight: 0.98, letterSpacing: '-0.03em', color: C.gold,
            textShadow: `0 0 ${40 * u}px ${C.goldGlow}`, transform: `translateX(${(1 - p2) * 70 * u}px)`, opacity: p2}}><Dong l={t2.lines}/></div>
          <Quet tu={16}/>
        </div>
      </div>
    </Dat></Canh>
  );
};

// tu-khoa: thỏi vàng vát góc, chữ đen, đổ xuống từ trên (rotateX quanh cạnh đáy)
export const KeywordIngot: React.FC<{chu?: string; icon?: string; nho?: boolean}> = ({chu = '', icon, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const ic = icon ? 104 * u : 0;
  const t = vua(HOA(chu), {maxW: (doc ? 0.74 : 0.46) * W - ic, max: 96 * u, min: 44 * u, font: FD, dong: 2, ls: -0.02});
  const p = lo(f, fps, 2, {damping: 11, stiffness: 150, mass: 0.85});
  const c = 26 * u;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1400 * u, filter: `drop-shadow(0 ${22 * u}px ${36 * u}px rgba(0,0,0,.65)) drop-shadow(0 0 ${30 * u}px ${C.goldGlow})`}}>
        <div style={{position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 24 * u, padding: `${26 * u}px ${54 * u}px`,
          background: VANG, clipPath: `polygon(${c}px 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, ${c}px 100%, 0 calc(100% - ${c}px), 0 ${c}px)`,
          transformOrigin: 'center bottom', transform: `rotateX(${(1 - p) * 96}deg)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
          <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 7 * u, background: 'rgba(255,255,255,.55)'}}/>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 9 * u, background: 'rgba(120,70,0,.45)'}}/>
          {icon && <div style={{width: 92 * u, height: 92 * u, borderRadius: '50%', background: C.bg, display: 'grid', placeItems: 'center', flexShrink: 0}}>
            <img src={icon} style={{width: 64 * u, height: 64 * u, objectFit: 'contain'}}/></div>}
          <div style={{fontFamily: FD, fontWeight: 900, fontSize: t.px, lineHeight: 1, letterSpacing: '-0.02em', color: C.bg, textAlign: 'center'}}><Dong l={t.lines}/></div>
          <Quet tu={14} manh={0.7}/>
        </div>
      </div>
    </Dat></Canh>
  );
};

// dau-moc: con dấu đỏ viền kép đập xuống (phóng từ 2.4 lần, nhòe chuyển động), sóng vàng tỏa
export const GoldSeal: React.FC<{chu?: string; xoay?: number; nho?: boolean}> = ({chu = '', xoay = -7, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(HOA(chu), {maxW: (doc ? 0.7 : 0.4) * W, max: 118 * u, min: 52 * u, font: FD, dong: 2, ls: -0.02});
  const p = lo(f, fps, 0, {damping: 13, stiffness: 280, mass: 0.9});
  const cham = 6;
  const rung = f > cham && f < cham + 10 ? Math.sin(f * 2.6) * (cham + 10 - f) * 1.3 * u : 0;
  const song = noi(f, [cham, cham + 16], [0, 1]);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', transform: `translate(${rung}px, ${rung * 0.6}px)`}}>
        {song > 0 && song < 1 && <div style={{position: 'absolute', left: '50%', top: '50%', width: 600 * u, height: 600 * u, marginLeft: -300 * u, marginTop: -300 * u,
          borderRadius: '50%', border: `${6 * u * (1 - song)}px solid ${C.gold}`, transform: `scale(${0.4 + song * 1.4})`, opacity: 1 - song}}/>}
        <div style={{transform: `rotate(${xoay}deg) scale(${2.4 - 1.4 * p})`, filter: `blur(${Math.max(0, 1 - p) * 10 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1]),
          padding: 12 * u, border: `${8 * u}px solid ${C.red}`, borderRadius: 14 * u, background: 'rgba(14,8,6,.84)', boxShadow: `0 ${20 * u}px ${60 * u}px rgba(0,0,0,.6)`}}>
          <div style={{border: `${3 * u}px solid ${C.red}`, borderRadius: 6 * u, padding: `${18 * u}px ${44 * u}px`, position: 'relative'}}>
            {[0, 1, 2, 3].map((i) => <div key={i} style={{position: 'absolute', width: 12 * u, height: 12 * u, background: C.gold, transform: 'rotate(45deg)',
              left: i % 2 ? undefined : -7 * u, right: i % 2 ? -7 * u : undefined, top: i < 2 ? -7 * u : undefined, bottom: i < 2 ? undefined : -7 * u}}/>)}
            <div style={{fontFamily: FD, fontWeight: 900, fontSize: t.px, lineHeight: 1, letterSpacing: '-0.02em', color: C.red, textAlign: 'center',
              textShadow: `0 0 ${24 * u}px ${C.redSoft}`}}><Dong l={t.lines}/></div>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// the-icon: đồng xu vàng lật quanh trục đứng (3 vòng) rồi chữ trượt ra bên phải
export const IconMedallion: React.FC<{icon?: string; d1?: string; d2?: string; nho?: boolean}> = ({icon, d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const xu = 190 * u;
  const maxW = (doc ? 0.82 : 0.5) * W - xu - 34 * u;
  const t2 = vua(HOA(d2 || d1), {maxW, max: 96 * u, min: 44 * u, font: FD, dong: 2, ls: -0.02});
  const t1 = d2 && d1 ? vua(HOA(d1), {maxW, max: 40 * u, min: 24 * u, font: FB, weight: 600, dong: 2, ls: 0.05}) : null;
  const p = lo(f, fps, 0, {damping: 18, stiffness: 70, mass: 1});
  const q = lo(f, fps, 12, theme.spring.smooth);
  const chuCai = HOA(d2 || d1).replace(/[^A-ZÀ-Ỹ0-9]/g, '').slice(0, 1) || '★';
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', alignItems: 'center', gap: 34 * u, perspective: 1600 * u}}>
        <div style={{width: xu, height: xu, borderRadius: '50%', flexShrink: 0, background: `radial-gradient(circle at 35% 30%, #FFF2A8, ${C.gold} 40%, ${C.amber} 70%, #7A4A00)`,
          boxShadow: `0 0 ${50 * u}px ${C.goldGlow}, 0 ${20 * u}px ${40 * u}px rgba(0,0,0,.6)`, display: 'grid', placeItems: 'center',
          transform: `rotateY(${(1 - p) * 1080}deg) scale(${noi(p, [0, 0.4], [0.3, 1])})`}}>
          <div style={{width: xu * 0.78, height: xu * 0.78, borderRadius: '50%', background: C.bg, border: `${3 * u}px solid rgba(255,240,170,.7)`, display: 'grid', placeItems: 'center'}}>
            {icon ? <img src={icon} style={{width: xu * 0.5, height: xu * 0.5, objectFit: 'contain'}}/>
              : <div style={{fontFamily: FD, fontWeight: 900, fontSize: xu * 0.42, color: C.gold}}>{chuCai}</div>}
          </div>
        </div>
        <div style={{opacity: q, transform: `translateX(${(1 - q) * -50 * u}px)`, clipPath: `inset(-20% ${(1 - q) * 100}% -20% 0)`}}>
          {t1 && <div style={{fontFamily: FB, fontWeight: 600, fontSize: t1.px, color: C.cream, letterSpacing: '0.05em', lineHeight: 1.2, marginBottom: 8 * u}}><Dong l={t1.lines}/></div>}
          <div style={{fontFamily: FD, fontWeight: 900, fontSize: t2.px, lineHeight: 0.98, letterSpacing: '-0.02em', color: C.gold, textShadow: `0 ${4 * u}px ${18 * u}px rgba(0,0,0,.8)`}}><Dong l={t2.lines}/></div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// trich-dan: dấu ngoặc kép vàng khổng lồ, hai vạch kẻ vàng mở từ giữa, từng dòng lật lên (rotateX)
export const QuoteSlab: React.FC<{d1?: string; d2?: string; nho?: boolean}> = ({d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.8 : 0.5) * W;
  const t1 = d1 && d2 ? vua(HOA(d1), {maxW, max: 54 * u, min: 28 * u, font: FB, weight: 600, dong: 2, ls: 0.04}) : null;
  const t2 = vua(HOA(d2 || d1), {maxW, max: 104 * u, min: 48 * u, font: FD, dong: 3, ls: -0.02});
  const vach = lo(f, fps, 2, theme.spring.smooth);
  const n = lo(f, fps, 0, {damping: 14, stiffness: 120});
  const dongs = [...(t1 ? t1.lines.map((l) => ({l, lon: false})) : []), ...t2.lines.map((l) => ({l, lon: true}))];
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', padding: `${70 * u}px ${40 * u}px ${30 * u}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', perspective: 1200 * u}}>
        <div style={{position: 'absolute', left: -20 * u, top: -70 * u, fontFamily: FD, fontWeight: 900, fontSize: 300 * u, lineHeight: 1, color: C.gold, opacity: 0.9 * n,
          transform: `scale(${0.4 + 0.6 * n}) rotate(${(1 - n) * -30}deg)`, textShadow: `0 0 ${40 * u}px ${C.goldGlow}`}}>“</div>
        <div style={{width: maxW * 0.9 * vach, height: 4 * u, background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)`, marginBottom: 26 * u}}/>
        {dongs.map((d, i) => {
          const q = lo(f, fps, 6 + i * 5, theme.spring.smooth);
          return <div key={i} style={{fontFamily: d.lon ? FD : FB, fontWeight: d.lon ? 900 : 600, fontSize: d.lon ? t2.px : t1!.px, lineHeight: d.lon ? 1.02 : 1.3,
            letterSpacing: d.lon ? '-0.02em' : '0.04em', color: d.lon ? C.gold : C.cream, textAlign: 'center', opacity: q,
            transformOrigin: 'center bottom', transform: `rotateX(${(1 - q) * -88}deg)`, textShadow: `0 ${4 * u}px ${20 * u}px rgba(0,0,0,.85)`}}>{d.l}</div>;
        })}
        <div style={{width: maxW * 0.9 * vach, height: 4 * u, background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)`, marginTop: 26 * u}}/>
      </div>
    </Dat></Canh>
  );
};

// ten-chuc-danh: thanh tên một phần ba dưới: vạch vàng đứng, khối tên kính đen mở theo chiều ngang, dải vàng chức danh
export const NamePlate: React.FC<{ten?: string; cd?: string; nho?: boolean}> = ({ten = '', cd = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.74 : 0.4) * W;
  const tt = vua(HOA(ten), {maxW, max: 78 * u, min: 40 * u, font: FD, dong: 1, ls: -0.01});
  const tc = vua(cd, {maxW: maxW - 20 * u, max: 34 * u, min: 22 * u, font: FB, weight: 600, dong: 2});
  const p = lo(f, fps, 0, theme.spring.smooth);
  const q = lo(f, fps, 6, theme.spring.smooth);
  const r = lo(f, fps, 11, theme.spring.smooth);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'duoi-trai'}>
      <div style={{display: 'flex', alignItems: 'stretch', perspective: 1600 * u, transform: `rotateY(${(1 - p) * 40}deg)`, transformOrigin: 'left center'}}>
        <div style={{width: 12 * u, background: VANG, transform: `scaleY(${p})`, transformOrigin: 'bottom', boxShadow: `0 0 ${24 * u}px ${C.goldGlow}`}}/>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
          <div style={{background: 'rgba(9,8,6,.9)', padding: `${18 * u}px ${36 * u}px ${16 * u}px`, clipPath: `inset(0 ${(1 - q) * 100}% 0 0)`, position: 'relative', overflow: 'hidden'}}>
            <div style={{fontFamily: FD, fontWeight: 900, fontSize: tt.px, lineHeight: 1.05, letterSpacing: '-0.01em', color: C.white, whiteSpace: 'nowrap'}}>{tt.lines[0]}</div>
            <Quet tu={16}/>
          </div>
          {cd && <div style={{background: VANG, padding: `${10 * u}px ${36 * u}px`, clipPath: `inset(0 ${(1 - r) * 100}% 0 0)`}}>
            <div style={{fontFamily: FB, fontWeight: 600, fontSize: tc.px, lineHeight: 1.2, color: C.bg}}><Dong l={tc.lines}/></div></div>}
        </div>
      </div>
    </Dat></Canh>
  );
};

// mui-ten: ba mũi chữ V vàng sáng nối tiếp theo hướng chỉ + nhãn kính đen
export const GoldArrow: React.FC<{chu?: string; huong?: string; nho?: boolean}> = ({chu = '', huong = 'xuong', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const ngangH = huong === 'trai' || huong === 'phai';
  const t = vua(HOA(chu), {maxW: (doc ? 0.7 : 0.36) * W, max: 70 * u, min: 34 * u, font: FD, dong: 2});
  const p = lo(f, fps, 0, theme.spring.snappy);
  const q = lo(f, fps, 6, theme.spring.smooth);
  const goc = {xuong: 0, len: 180, trai: 90, phai: -90}[huong as 'xuong'] ?? 0;
  const nhun = Math.sin(f / 4.5) * 14 * u;
  const dir = {xuong: [0, 1], len: [0, -1], trai: [-1, 0], phai: [1, 0]}[huong as 'xuong'] ?? [0, 1];
  const muiTen = (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `translate(${dir[0] * nhun}px, ${dir[1] * nhun}px) rotate(${goc}deg)`, opacity: q}}>
      {[0, 1, 2].map((i) => {
        const sang = 0.3 + 0.7 * Math.max(0, Math.sin(f / 4 - i * 1.1));
        return <svg key={i} width={130 * u} height={62 * u} viewBox="0 0 130 62" style={{marginTop: i ? -16 * u : 0, opacity: sang, filter: `drop-shadow(0 0 ${14 * u}px ${C.goldGlow})`}}>
          <path d="M10 8 L65 52 L120 8" fill="none" stroke={C.gold} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round"/></svg>;
      })}
    </div>
  );
  const nhan = (
    <div style={{...kinh(u, 22), padding: `${20 * u}px ${40 * u}px`, transform: `perspective(${1200 * u}px) rotateX(${(1 - p) * 80}deg)`, opacity: p, position: 'relative', overflow: 'hidden'}}>
      <div style={{fontFamily: FD, fontWeight: 900, fontSize: t.px, lineHeight: 1, color: C.gold, textAlign: 'center'}}><Dong l={t.lines}/></div>
      <Quet tu={12}/>
    </div>
  );
  const truoc = huong === 'len' || huong === 'trai';
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: ngangH ? 'row' : 'column', alignItems: 'center', gap: 22 * u}}>
        {truoc ? <>{muiTen}{nhan}</> : <>{nhan}{muiTen}</>}
      </div>
    </Dat></Canh>
  );
};

// canh-bao: dải băng đỏ, hai đầu sọc vàng–đen chạy, tam giác cảnh báo; bung từ giữa và gập xuống (rotateX)
export const AlertBand: React.FC<{chu?: string; nho?: boolean}> = ({chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(HOA(chu), {maxW: (doc ? 0.7 : 0.46) * W, max: 84 * u, min: 38 * u, font: FD, dong: 3, ls: -0.01});
  const p = lo(f, fps, 0, {damping: 14, stiffness: 160, mass: 0.8});
  const q = lo(f, fps, 7, theme.spring.snappy);
  const soc = (trai: boolean) => <div style={{width: 64 * u, alignSelf: 'stretch', flexShrink: 0,
    background: `repeating-linear-gradient(-45deg, ${C.gold} 0 ${16 * u}px, ${C.bg} ${16 * u}px ${32 * u}px)`, backgroundPosition: `${(trai ? 1 : -1) * f * 2 * u}px 0`}}/>;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1400 * u}}>
        <div style={{display: 'flex', alignItems: 'center', background: C.red, borderRadius: 10 * u, overflow: 'hidden', boxShadow: `0 ${20 * u}px ${60 * u}px rgba(0,0,0,.6), 0 0 ${50 * u}px ${C.redSoft}`,
          transform: `scaleX(${noi(p, [0, 1], [0.05, 1])}) rotateX(${(1 - p) * -70}deg)`, transformOrigin: 'center top'}}>
          {soc(true)}
          <div style={{display: 'flex', alignItems: 'center', gap: 26 * u, padding: `${22 * u}px ${38 * u}px`, opacity: q}}>
            <svg width={92 * u} height={82 * u} viewBox="0 0 92 82" style={{flexShrink: 0, transform: `scale(${0.6 + 0.4 * q})`}}>
              <path d="M46 5 L87 77 L5 77 Z" fill={C.gold} stroke={C.bg} strokeWidth={5} strokeLinejoin="round"/>
              <rect x="41" y="27" width="10" height="28" rx="4" fill={C.bg}/><circle cx="46" cy="65" r="6" fill={C.bg}/></svg>
            <div style={{fontFamily: FD, fontWeight: 900, fontSize: t.px, lineHeight: 1.02, color: C.white, letterSpacing: '-0.01em'}}><Dong l={t.lines}/></div>
          </div>
          {soc(false)}
        </div>
      </div>
    </Dat></Canh>
  );
};

// bong-thoai: bóng thoại kính đen viền vàng, đuôi trái/phải; ba chấm "đang gõ" rồi mới hiện chữ
export const GoldBubble: React.FC<{chu?: string; duoi?: string; nho?: boolean}> = ({chu = '', duoi = 'phai', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(chu, {maxW: (doc ? 0.7 : 0.4) * W, max: 64 * u, min: 32 * u, font: FB, weight: 600, dong: 3});
  const p = lo(f, fps, 0, {damping: 12, stiffness: 170, mass: 0.8});
  const hienChu = noi(f, [12, 18], [0, 1]);
  const phai = duoi !== 'trai';
  const w = Math.max(...t.lines.map((l) => doChu(l, t.px, FB, 600))) + 96 * u;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', transformOrigin: phai ? '85% 110%' : '15% 110%', perspective: 1200 * u,
        transform: `scale(${noi(p, [0, 1], [0.2, 1])}) rotate(${(1 - p) * (phai ? 10 : -10)}deg) rotateX(${(1 - p) * 30}deg)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
        <div style={{...kinh(u, 46), border: `${3 * u}px solid ${C.gold}`, width: w, padding: `${30 * u}px ${46 * u}px`, minHeight: 120 * u, position: 'relative', display: 'grid', placeItems: 'center'}}>
          <div style={{fontFamily: FB, fontWeight: 600, fontSize: t.px, lineHeight: 1.22, color: C.cream, textAlign: 'center', opacity: hienChu}}><Dong l={t.lines}/></div>
          {hienChu < 1 && <div style={{position: 'absolute', display: 'flex', gap: 16 * u, opacity: 1 - hienChu}}>
            {[0, 1, 2].map((i) => <div key={i} style={{width: 20 * u, height: 20 * u, borderRadius: '50%', background: C.gold, transform: `translateY(${Math.sin(f / 2.5 - i) * 7 * u}px)`}}/>)}</div>}
        </div>
        <svg width={70 * u} height={56 * u} viewBox="0 0 70 56" style={{position: 'absolute', bottom: -50 * u, [phai ? 'right' : 'left']: 70 * u, transform: phai ? undefined : 'scaleX(-1)'} as React.CSSProperties}>
          <path d="M4 0 L66 0 L58 52 Z" fill="rgba(18,13,8,.95)"/><path d="M4 2 L58 52 L66 2" fill="none" stroke={C.gold} strokeWidth={4.5}/></svg>
      </div>
    </Dat></Canh>
  );
};

// thong-bao: thẻ thông báo kính đen rơi từ trên (rotateX), ô ứng dụng vàng có chữ cái đầu, vòng sáng nhịp
export const LuxNotify: React.FC<{app?: string; td?: string; nd?: string; icon?: string; nho?: boolean}> = ({app = '', td = '', nd = '', icon, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.84 : 0.42) * W; const o = 100 * u;
  const tw = w - o - 90 * u;
  const tt = vua(td, {maxW: tw, max: 46 * u, min: 30 * u, font: FD, weight: 800, dong: 1});
  const tn = vua(nd, {maxW: tw, max: 38 * u, min: 26 * u, font: FB, weight: 400, dong: 3});
  const p = lo(f, fps, 0, {damping: 13, stiffness: 130, mass: 0.9});
  const vong = noi(f, [14, 34], [0, 1]);
  const ky = HOA(app).replace(/[^A-ZÀ-Ỹ0-9 ]/g, '').split(' ').filter(Boolean).map((x) => x[0]).join('').slice(0, 2) || '•';
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1400 * u}}>
        <div style={{...kinh(u, 30), width: w, padding: `${28 * u}px ${32 * u}px`, display: 'flex', gap: 26 * u, alignItems: 'flex-start',
          transformOrigin: 'center top', transform: `translateY(${(1 - p) * -160 * u}px) rotateX(${(1 - p) * 75}deg)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <div style={{position: 'relative', width: o, height: o, flexShrink: 0}}>
            {vong > 0 && vong < 1 && <div style={{position: 'absolute', inset: 0, borderRadius: 26 * u, border: `${4 * u}px solid ${C.gold}`, transform: `scale(${1 + vong * 0.6})`, opacity: 1 - vong}}/>}
            <div style={{position: 'absolute', inset: 0, borderRadius: 26 * u, background: VANG, display: 'grid', placeItems: 'center', boxShadow: `0 0 ${30 * u}px ${C.goldGlow}`}}>
              {icon ? <img src={icon} style={{width: o * 0.62, height: o * 0.62, objectFit: 'contain'}}/>
                : <div style={{fontFamily: FD, fontWeight: 900, fontSize: o * 0.42, color: C.bg}}>{ky}</div>}
            </div>
          </div>
          <div style={{flex: 1, minWidth: 0}}>
            <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FB, fontWeight: 600, fontSize: 26 * u, letterSpacing: '0.08em', color: C.gold, marginBottom: 8 * u}}>
              <span>{HOA(app)}</span><span style={{color: C.muted, letterSpacing: 0}}>vừa xong</span></div>
            {td && <div style={{fontFamily: FD, fontWeight: 800, fontSize: tt.px, color: C.white, lineHeight: 1.15, marginBottom: 6 * u}}>{tt.lines[0]}</div>}
            <div style={{fontFamily: FB, fontWeight: 400, fontSize: tn.px, color: C.cream, lineHeight: 1.3}}><Dong l={tn.lines}/></div>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// go-chu: bàn phím lệnh đen: tấm dựng đứng từ mặt bàn (rotateX), dấu nhắc › vàng, chữ hiện từng ký tự, con trỏ khối vàng
export const TypeConsole: React.FC<{chu?: string; nho?: boolean}> = ({chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.74 : 0.46) * W;
  const t = vua(chu, {maxW, max: 58 * u, min: 30 * u, font: FB, weight: 600, dong: 4});
  const p = lo(f, fps, 0, {damping: 16, stiffness: 140});
  const tong = t.lines.join(' ').length;
  const n = Math.floor(noi(f, [10, 10 + Math.max(12, Math.min(tong * 1.4, b.D * 0.55))], [0, tong]));
  let con = n; let daDat = false;
  const w = Math.max(...t.lines.map((l) => doChu(l, t.px, FB, 600))) + 30 * u;
  const nhay = Math.floor(f / 8) % 2 === 0 || n < tong;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1500 * u}}>
        <div style={{background: 'rgba(8,7,5,.94)', borderRadius: 18 * u, borderLeft: `${8 * u}px solid ${C.gold}`, boxShadow: `0 ${26 * u}px ${70 * u}px rgba(0,0,0,.65), 0 0 0 ${2 * u}px ${C.line}`,
          padding: `${30 * u}px ${40 * u}px`, display: 'flex', gap: 22 * u, transformOrigin: 'center bottom', transform: `rotateX(${(1 - p) * 84}deg)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <div style={{fontFamily: FD, fontWeight: 900, fontSize: t.px * 1.1, lineHeight: 1.25, color: C.gold}}>›</div>
          <div style={{width: w, fontFamily: FB, fontWeight: 600, fontSize: t.px, lineHeight: 1.3, color: C.cream}}>
            {t.lines.map((l, i) => {
              const k = Math.max(0, Math.min(l.length, con));
              const troDay = !daDat && (con <= l.length || i === t.lines.length - 1);
              if (troDay) daDat = true;
              con -= l.length + 1;
              return <div key={i} style={{minHeight: t.px * 1.3, whiteSpace: 'pre'}}>{l.slice(0, k)}
                {troDay && nhay && <span style={{display: 'inline-block', width: t.px * 0.5, height: t.px * 1.02, background: C.gold, verticalAlign: 'text-bottom', marginLeft: 4 * u}}/>}</div>;
            })}
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// emoji-noi: biểu tượng nảy trên vầng tia vàng xoay và vòng nhẫn vàng; không có icon thì ngôi sao 4 cánh
export const IconBurst: React.FC<{icon?: string; co?: number; nho?: boolean}> = ({icon, co = 260, nho}) => {
  const b = useBo(); const {u, f, fps} = b;
  const s = Math.max(180, Math.min(320, co)) * u * (nho ? 0.8 : 1);
  const p = lo(f, fps, 0, {damping: 9, stiffness: 150, mass: 0.8});
  const tia = lo(f, fps, 4, theme.spring.smooth);
  const troi = Math.sin(f / 9) * 10 * u;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', width: s * 1.9, height: s * 1.9, display: 'grid', placeItems: 'center', perspective: 1200 * u}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: '50%', transform: `rotate(${f * 1.4}deg) scale(${tia})`, opacity: 0.75,
          background: `repeating-conic-gradient(rgba(255,212,0,.55) 0deg 6deg, transparent 6deg 24deg)`,
          WebkitMaskImage: 'radial-gradient(circle, black 30%, transparent 70%)', maskImage: 'radial-gradient(circle, black 30%, transparent 70%)'}}/>
        <div style={{position: 'absolute', width: s * 1.22, height: s * 1.22, borderRadius: '50%', border: `${5 * u}px solid ${C.gold}`, boxShadow: `0 0 ${40 * u}px ${C.goldGlow}, inset 0 0 ${30 * u}px ${C.goldGlow}`,
          transform: `scale(${tia}) rotateX(${62}deg) rotateZ(${f * 2}deg)`}}/>
        <div style={{transform: `translateY(${troi}px) scale(${p}) rotateY(${(1 - p) * 360}deg)`, filter: `drop-shadow(0 ${18 * u}px ${30 * u}px rgba(0,0,0,.6))`}}>
          {icon ? <img src={icon} style={{width: s, height: s, objectFit: 'contain'}}/>
            : <svg width={s} height={s} viewBox="0 0 100 100"><defs><linearGradient id="vs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF0A0"/><stop offset=".5" stopColor={C.gold}/><stop offset="1" stopColor={C.amber}/></linearGradient></defs>
              <path d="M50 2 C54 38 62 46 98 50 C62 54 54 62 50 98 C46 62 38 54 2 50 C38 46 46 38 50 2 Z" fill="url(#vs)"/></svg>}
        </div>
      </div>
    </Dat></Canh>
  );
};

// the-anh: khung ảnh viền vàng có góc ngắm, nghiêng phối cảnh rồi đứng thẳng, ảnh đẩy chậm; nhãn đen chữ vàng
export const GoldFrame: React.FC<{anh?: string; chu?: string; nho?: boolean}> = ({anh, chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.8 : 0.44) * W * (nho ? 0.8 : 1); const h = w * (doc ? 0.75 : 0.62);
  const p = lo(f, fps, 0, {damping: 18, stiffness: 90, mass: 1});
  const q = lo(f, fps, 10, theme.spring.smooth);
  const t = chu ? vua(HOA(chu), {maxW: w * 0.86, max: 40 * u, min: 24 * u, font: FB, weight: 600, dong: 2, ls: 0.05}) : null;
  const goc = (i: number) => {
    const L = 54 * u, d = 7 * u, o = -20 * u;
    return <div key={i} style={{position: 'absolute', width: L, height: L, [i % 2 ? 'right' : 'left']: o, [i < 2 ? 'top' : 'bottom']: o,
      [`border${i < 2 ? 'Top' : 'Bottom'}`]: `${d}px solid ${C.gold}`, [`border${i % 2 ? 'Right' : 'Left'}`]: `${d}px solid ${C.gold}`, opacity: q} as React.CSSProperties}/>;
  };
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', perspective: 1800 * u}}>
        <div style={{position: 'relative', transform: `rotateY(${(1 - p) * 34}deg) rotateX(${(1 - p) * 10}deg) translateZ(${(1 - p) * -260 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          {[0, 1, 2, 3].map(goc)}
          <div style={{width: w, height: h, padding: 12 * u, background: C.bg, border: `${3 * u}px solid ${C.gold}`, boxShadow: `0 ${30 * u}px ${80 * u}px rgba(0,0,0,.7), 0 0 ${40 * u}px ${C.goldSoft}`}}>
            <div style={{width: '100%', height: '100%', overflow: 'hidden', position: 'relative', background: `repeating-linear-gradient(135deg, #15100A 0 ${22 * u}px, #1D160D ${22 * u}px ${44 * u}px)`}}>
              {anh ? <img src={anh} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.14 - 0.1 * noi(f, [0, b.D], [0, 1])})`}}/>
                : <svg viewBox="0 0 160 100" style={{position: 'absolute', left: '30%', top: '25%', width: '40%', height: '50%'}}>
                  <circle cx="118" cy="26" r="12" fill="none" stroke={C.gold} strokeWidth="4"/><path d="M6 92 L52 38 L80 70 L100 52 L154 92 Z" fill="none" stroke={C.gold} strokeWidth="4" strokeLinejoin="round"/></svg>}
              <Quet tu={14} manh={0.3}/>
            </div>
          </div>
        </div>
        {t && <div style={{marginTop: 26 * u, background: 'rgba(9,8,6,.92)', borderTop: `${3 * u}px solid ${C.gold}`, padding: `${12 * u}px ${30 * u}px`, opacity: q, transform: `translateY(${(1 - q) * 30 * u}px)`,
          fontFamily: FB, fontWeight: 600, fontSize: t.px, letterSpacing: '0.05em', color: C.gold, textAlign: 'center', lineHeight: 1.25}}><Dong l={t.lines}/></div>}
      </div>
    </Dat></Canh>
  );
};

// chu-sau-nguoi: chữ khổng lồ vàng kim đặt sau người: từng dòng trồi lên sau mép cắt, giãn chữ thu lại
export const GiantBack: React.FC<{d1?: string; d2?: string}> = ({d1 = '', d2 = ''}) => {
  const b = useBo(); const {u, f, fps, doc, W, H} = b;
  const ls = ((d2 ? [d1, d2] : [d1]).map(HOA).filter(Boolean));
  const maxW = W * (doc ? 0.94 : 0.9);
  const px = Math.min(...ls.map((l) => vua(l, {maxW, max: (doc ? 300 : 340) * u, min: 80 * u, font: FD, dong: 1, ls: -0.04}).px));
  return (
    <Canh trong>
      <div style={{position: 'absolute', left: 0, width: W, top: H * (doc ? 0.16 : 0.08), display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        {ls.map((l, i) => {
          const q = lo(f, fps, i * 6, {damping: 18, stiffness: 90, mass: 1});
          return <div key={i} style={{overflow: 'hidden', paddingTop: px * 0.08}}>
            <div style={{fontFamily: FD, fontWeight: 900, fontSize: px, lineHeight: 0.98, whiteSpace: 'nowrap', letterSpacing: `${noi(q, [0, 1], [0.06, -0.04])}em`,
              transform: `translateY(${(1 - q) * 105}%) scaleY(${1 + (1 - q) * 0.35})`, transformOrigin: 'bottom',
              ...(i === ls.length - 1 ? {background: VANG, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'} : {color: C.cream}),
              filter: `drop-shadow(0 ${10 * u}px ${30 * u}px rgba(0,0,0,.55))`}}>{l}</div>
          </div>;
        })}
      </div>
    </Canh>
  );
};

// ================= CẢNH BẢNG (toàn màn; nho = dải gọn phía trên khi đang chiếu cảnh quay màn hình) =================

// the-viec: lưới ô kính, số thứ tự viền rỗng cỡ lớn, từng ô lật vào quanh mép trái (rotateY) đúng lúc nói
export const TaskGrid: React.FC<{muc?: string[]; cot?: number; at?: number[]; nho?: boolean; transparent?: boolean}> = ({muc = [], cot, at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const cols = nho ? (doc && n > 3 ? Math.ceil(n / 2) : n) : doc ? (n <= 4 ? 1 : 2) : Math.min(3, cot && cot > 1 ? cot : n <= 4 ? 2 : 3);
  const rows = Math.ceil(n / cols); const gap = (nho ? 16 : 28) * u;
  const tw = (bx.w - gap * (cols - 1)) / cols;
  const th = Math.min((bx.h - gap * (rows - 1)) / rows, tw * (nho ? 0.8 : doc ? (cols === 1 ? 0.34 : 0.8) : 0.72));
  const pad = th * 0.14;
  const px = vuaNhieu(muc, {maxW: tw - pad * 2, max: Math.min(th * 0.24, (nho ? 48 : 84) * u), min: 22 * u, font: FD, weight: 800, dong: 3});
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, ${tw}px)`, gap, perspective: 2000 * u}}>
        {muc.map((m, i) => {
          const q = lo(f, fps, moc(i, at, 4, 7), {damping: 15, stiffness: 120, mass: 0.9});
          const l = ngat(m, px, tw - pad * 2, FD, 800);
          return <div key={i} style={{...kinh(u, 26), height: th, position: 'relative', overflow: 'hidden', padding: pad, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            transformOrigin: 'left center', transform: `rotateY(${(1 - q) * -100}deg)`, opacity: noi(q, [0, 0.15], [0, 1])}}>
            <div style={{position: 'absolute', left: 0, top: 0, height: 6 * u, width: `${q * 100}%`, background: VANG}}/>
            <div style={{fontFamily: FD, fontWeight: 900, fontSize: th * 0.34, lineHeight: 0.9, color: 'transparent', WebkitTextStroke: `${2.5 * u}px ${C.gold}`}}>{String(i + 1).padStart(2, '0')}</div>
            <div style={{fontFamily: FD, fontWeight: 800, fontSize: px, lineHeight: 1.08, color: C.cream}}><Dong l={l}/></div>
            <Quet tu={moc(i, at, 4, 7) + 8} manh={0.25}/>
          </div>;
        })}
      </div>
    </Dat></Canh>
  );
};

// checklist: sổ cái kính: đầu vàng chữ đen, hàng kẻ chỉ vàng, ô vuông vàng được ĐÁNH DẤU bằng nét vẽ khi nói tới
export const CheckLedger: React.FC<{td?: string; muc?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({td = '', muc = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const w = nho ? bx.w : bx.w * (doc ? 1 : 0.74);
  const hd = td ? (nho ? 0.2 : 0.17) * bx.h : 0;
  const hang = Math.min((bx.h - hd - 40 * u) / n, (nho ? 84 : 150) * u);
  const o = hang * 0.52;
  const tt = td ? vua(HOA(td), {maxW: w - 80 * u, max: Math.min(hd * 0.42, (nho ? 44 : 76) * u), min: 26 * u, font: FD, dong: 2}) : null;
  const px = vuaNhieu(muc, {maxW: w - o - 110 * u, max: Math.min(hang * 0.46, (nho ? 40 : 64) * u), min: 20 * u, font: FB, weight: 600, dong: 2});
  const p = lo(f, fps, 0, {damping: 18, stiffness: 110});
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1800 * u}}>
        <div style={{...kinh(u, 30), width: w, overflow: 'hidden', transformOrigin: 'center top', transform: `rotateX(${(1 - p) * 42}deg) translateY(${(1 - p) * 60 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          {tt && <div style={{background: VANG, padding: `${hd * 0.16}px ${40 * u}px`, minHeight: hd, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden'}}>
            <div style={{fontFamily: FD, fontWeight: 900, fontSize: tt.px, lineHeight: 1, color: C.bg, textAlign: 'center'}}><Dong l={tt.lines}/></div><Quet tu={10} manh={0.6}/></div>}
          <div style={{padding: `${16 * u}px ${40 * u}px ${20 * u}px`}}>
            {muc.map((m, i) => {
              const t0 = moc(i, at, 10, 8);
              const ve = noi(f, [t0, t0 + 9], [0, 1]);
              const on = f >= t0;
              return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 30 * u, minHeight: hang, borderTop: i ? `${1.5 * u}px solid ${C.line}` : undefined,
                opacity: noi(f, [t0 - 10, t0], [0.38, 1]), transform: `translateX(${noi(f, [t0 - 10, t0 + 4], [12, 0]) * u}px)`}}>
                <div style={{width: o, height: o, flexShrink: 0, borderRadius: 8 * u, border: `${3 * u}px solid ${C.gold}`, background: on ? C.goldSoft : 'transparent', position: 'relative'}}>
                  <svg viewBox="0 0 40 40" style={{position: 'absolute', inset: -o * 0.12, width: o * 1.24, height: o * 1.24, overflow: 'visible'}}>
                    <path d="M7 21 L17 31 L36 6" fill="none" stroke={C.gold} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve}
                      style={{filter: `drop-shadow(0 0 6px ${C.goldGlow})`}}/></svg>
                </div>
                <div style={{fontFamily: FB, fontWeight: 600, fontSize: px, lineHeight: 1.18, color: on ? C.white : C.muted}}><Dong l={ngat(m, px, w - o - 110 * u, FB, 600)}/></div>
              </div>;
            })}
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// the-nhom: khối nhãn + tiêu đề lớn bên trái, dấu ngoặc nhọn vàng vẽ dần, các mục trượt ra bên phải (dọc: ngoặc nằm ngang)
export const GroupBracket: React.FC<{nhan?: string; td?: string; muc?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({nhan = '', td = '', muc = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const doc2 = doc && !nho;
  const lw = doc2 ? bx.w : bx.w * 0.38; const rw = doc2 ? bx.w * 0.92 : bx.w * 0.54;
  const tt = vua(HOA(td), {maxW: lw - 10 * u, max: (nho ? 64 : 140) * u, min: 32 * u, font: FD, dong: 3, ls: -0.02});
  const hm = (doc2 ? bx.h * 0.58 : bx.h) / Math.max(1, muc.length);
  const px = vuaNhieu(muc, {maxW: rw - 60 * u, max: Math.min(hm * 0.42, (nho ? 40 : doc ? 92 : 78) * u), min: 20 * u, font: FD, weight: 800, dong: 2});
  const p = lo(f, fps, 0, theme.spring.smooth);
  const ve = noi(f, [6, 22], [0, 1]);
  const ngoac = doc2
    ? <svg width={bx.w * 0.9} height={60 * u} viewBox="0 0 900 60" preserveAspectRatio="none" style={{margin: `${18 * u}px 0`}}>
      <path d="M10 6 Q10 30 60 30 L400 30 Q450 30 450 56 Q450 30 500 30 L840 30 Q890 30 890 6" fill="none" stroke={C.gold} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} vectorEffect="non-scaling-stroke"/></svg>
    : <svg width={70 * u} height={Math.min(bx.h, muc.length * hm)} viewBox="0 0 60 600" preserveAspectRatio="none" style={{flexShrink: 0}}>
      <path d="M54 6 Q30 6 30 60 L30 250 Q30 300 6 300 Q30 300 30 350 L30 540 Q30 594 54 594" fill="none" stroke={C.gold} strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} vectorEffect="non-scaling-stroke"/></svg>;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: doc2 ? 'column' : 'row', alignItems: 'center', gap: 26 * u, ...(nho ? {...kinh(u, 26), padding: 26 * u} : {})}}>
        <div style={{width: lw, display: 'flex', flexDirection: 'column', alignItems: doc2 ? 'center' : 'flex-start', opacity: p, transform: `perspective(${1400 * u}px) rotateY(${(1 - p) * 50}deg)`, transformOrigin: 'left center'}}>
          {nhan && <div style={{background: VANG, color: C.bg, fontFamily: FB, fontWeight: 600, fontSize: (nho ? 22 : 30) * u, letterSpacing: '0.12em', padding: `${8 * u}px ${18 * u}px`, borderRadius: 8 * u, marginBottom: 16 * u}}>{HOA(nhan)}</div>}
          <div style={{fontFamily: FD, fontWeight: 900, fontSize: tt.px, lineHeight: 0.98, letterSpacing: '-0.02em', color: C.white, textAlign: doc2 ? 'center' : 'left'}}><Dong l={tt.lines}/></div>
        </div>
        {ngoac}
        <div style={{width: rw, display: 'flex', flexDirection: 'column', gap: 14 * u, perspective: 1400 * u}}>
          {muc.map((m, i) => {
            const q = lo(f, fps, moc(i, at, 12, 6), theme.spring.smooth);
            return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 20 * u, opacity: q, transform: `translateX(${(1 - q) * -80 * u}px) rotateY(${(1 - q) * -40}deg)`, transformOrigin: 'left center'}}>
              <div style={{width: 18 * u, height: 18 * u, background: C.gold, transform: 'rotate(45deg)', flexShrink: 0, boxShadow: `0 0 ${14 * u}px ${C.goldGlow}`}}/>
              <div style={{fontFamily: FD, fontWeight: 800, fontSize: px, lineHeight: 1.08, color: C.cream}}><Dong l={ngat(m, px, rw - 60 * u, FD, 800)}/></div>
            </div>;
          })}
        </div>
      </div>
    </Dat></Canh>
  );
};

// so-do-nhanh: lõi lục giác vàng giữa, đường dẫn vàng vẽ ra, thẻ nhánh bay từ lõi ra vị trí (nho: lõi trái + thẻ hàng ngang)
export const HubOrbit: React.FC<{icon?: string; goc?: string; nhanh?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({icon, goc = '', nhanh = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, nhanh.length);
  const R = (nho ? 0.62 : 1) * (doc ? 220 : 210) * u;
  const p = lo(f, fps, 0, {damping: 12, stiffness: 120});
  const hex = 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)';
  const loi = (
    <div style={{width: R * 1.25, height: R * 1.1, flexShrink: 0, clipPath: hex, background: VANG, display: 'grid', placeItems: 'center', transform: `scale(${p}) rotate(${(1 - p) * -120}deg)`, zIndex: 2,
      filter: `drop-shadow(0 0 ${30 * u}px ${C.goldGlow})`}}>
      <div style={{width: R * 1.1, height: R * 0.96, clipPath: hex, background: C.bg, display: 'grid', placeItems: 'center'}}>
        {icon ? <img src={icon} style={{width: R * 0.55, height: R * 0.55, objectFit: 'contain'}}/>
          : goc ? <div style={{fontFamily: FD, fontWeight: 900, fontSize: vua(HOA(goc), {maxW: R * 0.85, max: R * 0.3, min: 16 * u, font: FD, dong: 2}).px, color: C.gold, textAlign: 'center', lineHeight: 1}}>
            <Dong l={vua(HOA(goc), {maxW: R * 0.85, max: R * 0.3, min: 16 * u, font: FD, dong: 2}).lines}/></div>
          : <svg width={R * 0.5} height={R * 0.5} viewBox="0 0 100 100"><path d="M50 4 C54 38 62 46 96 50 C62 54 54 62 50 96 C46 62 38 54 4 50 C38 46 46 38 50 4 Z" fill={C.gold}/></svg>}
      </div>
    </div>
  );
  if (nho) {
    const cw = (bx.w - R * 1.4 - 20 * u * n) / n;
    const px = vuaNhieu(nhanh, {maxW: cw - 30 * u, max: 46 * u, min: 18 * u, font: FD, weight: 800, dong: 2});
    return (
      <Canh trong={transparent}><Dat vi="tren">
        <div style={{display: 'flex', alignItems: 'center', gap: 20 * u, position: 'relative'}}>
          {loi}
          <div style={{position: 'absolute', left: R * 1.2, right: 0, top: '50%', height: 4 * u, background: C.gold, transform: `scaleX(${noi(f, [4, 18], [0, 1])})`, transformOrigin: 'left', opacity: 0.7}}/>
          {nhanh.map((m, i) => {
            const q = lo(f, fps, moc(i, at, 8, 5), theme.spring.snappy);
            return <div key={i} style={{...kinh(u, 18), width: cw, padding: `${16 * u}px ${15 * u}px`, borderTop: `${5 * u}px solid ${C.gold}`, transform: `translateX(${(1 - q) * -120 * u}px) scale(${0.6 + 0.4 * q})`, opacity: q, zIndex: 1}}>
              <div style={{fontFamily: FD, fontWeight: 800, fontSize: px, lineHeight: 1.08, color: C.cream, textAlign: 'center'}}><Dong l={ngat(m, px, cw - 30 * u, FD, 800)}/></div></div>;
          })}
        </div>
      </Dat></Canh>
    );
  }
  const rx = bx.w * (doc ? 0.3 : 0.34), ry = bx.h * (doc ? 0.36 : 0.34);
  const cw = doc ? bx.w * 0.47 : Math.min(bx.w * 0.3, 540 * u);
  const px = vuaNhieu(nhanh, {maxW: cw - 50 * u, max: (doc ? 72 : 62) * u, min: 22 * u, font: FD, weight: 800, dong: 2});
  const goc0 = n % 2 === 0 ? 180 / n : 0;
  let vt = nhanh.map((_, i) => { const a = ((i * 360) / n - 90 + goc0) * Math.PI / 180; return [Math.cos(a) * rx, Math.sin(a) * ry]; });
  if (doc) {  // dọc: thẻ xếp 2 cột, nửa trên / nửa dưới lõi (số lẻ: thẻ cuối nằm giữa hàng dưới cùng)
    const ch = px * 2.3 + 60 * u, buoc = ch + 70 * u, hang = Math.ceil(n / 2), tren = Math.ceil(hang / 2);
    const x0 = (bx.w - cw) / 2, y0 = R * 0.62 + 110 * u + ch / 2;
    vt = nhanh.map((_, i) => {
      const h = Math.floor(i / 2), le = n % 2 === 1 && i === n - 1;
      const y = h < tren ? -(y0 + (tren - 1 - h) * buoc) : y0 + (h - tren) * buoc;
      return [le ? 0 : (i % 2 ? x0 : -x0), y];
    });
  }
  return (
    <Canh trong={transparent}>
      <div style={{position: 'absolute', left: b.W / 2, top: b.H / 2}}>
        <svg style={{position: 'absolute', left: -bx.w / 2, top: -bx.h / 2, overflow: 'visible'}} width={bx.w} height={bx.h}>
          {vt.map(([x, y], i) => {
            const ve = noi(f, [moc(i, at, 6, 5), moc(i, at, 6, 5) + 12], [0, 1]);
            return <g key={i}><line x1={bx.w / 2} y1={bx.h / 2} x2={bx.w / 2 + x} y2={bx.h / 2 + y} stroke={C.gold} strokeWidth={4 * u} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} opacity={0.8}/>
              {ve >= 1 && <circle cx={bx.w / 2 + x * ((f / 24 + i * 0.3) % 1)} cy={bx.h / 2 + y * ((f / 24 + i * 0.3) % 1)} r={7 * u} fill={C.cream} style={{filter: `drop-shadow(0 0 8px ${C.gold})`}}/>}</g>;
          })}
        </svg>
        <div style={{position: 'absolute', transform: 'translate(-50%, -50%)'}}>{loi}</div>
        {vt.map(([x, y], i) => {
          const q = lo(f, fps, moc(i, at, 6, 5) + 6, {damping: 14, stiffness: 120});
          return <div key={i} style={{position: 'absolute', left: x * q, top: y * q, transform: `translate(-50%, -50%) scale(${0.3 + 0.7 * q}) perspective(${1000 * u}px) rotateX(${(1 - q) * 60}deg)`, opacity: q}}>
            <div style={{...kinh(u, 22), width: cw, padding: `${22 * u}px ${25 * u}px`, borderLeft: `${8 * u}px solid ${C.gold}`}}>
              <div style={{fontFamily: FD, fontWeight: 800, fontSize: px, lineHeight: 1.08, color: C.cream, textAlign: 'center'}}><Dong l={ngat(nhanh[i], px, cw - 50 * u, FD, 800)}/></div>
            </div></div>;
        })}
      </div>
    </Canh>
  );
};

// so-sanh: bên trái mờ xám chìm ra sau (✕ đỏ), lưỡi kiếm vàng xẻ giữa, bên phải viền vàng phát sáng tiến lên (✓ vàng)
export const VersusBlade: React.FC<{lt?: string; lm?: string[]; rt?: string; rm?: string[]; hienTu?: number; nho?: boolean; transparent?: boolean}> = ({lt = '', lm = [], rt = '', rm = [], hienTu, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const chong = doc && !nho;
  const g = (nho ? 40 : 70) * u;
  const pw = chong ? bx.w : (bx.w - g) / 2;
  const ph = chong ? (bx.h - 2 * g) / 2 : bx.h * (nho ? 1 : 0.86);
  const nmax = Math.max(1, lm.length, rm.length);
  const tpx = vuaNhieu([lt, rt].map(HOA), {maxW: pw - 70 * u, max: (nho ? 50 : chong ? 72 : 84) * u, min: 22 * u, font: FD, dong: 2});
  // chiều cao còn lại cho các mục = khung trừ phần tiêu đề thật (1–2 dòng)
  const tDong = Math.max(...[lt, rt].map((t) => ngat(HOA(t), tpx, pw - 70 * u, FD).length));
  // dọc (xếp chồng): hai thẻ cao theo nội dung, chia chung chiều cao cho tổng số mục -> chữ to hơn
  const hm = chong ? (bx.h - 2 * g - 2 * (tDong * tpx * 1.05 + 90 * u)) / Math.max(1, lm.length + rm.length) / 0.8 : (ph - tDong * tpx * 1.05 - 90 * u) / nmax;
  const px = vuaNhieu([...lm, ...rm], {maxW: pw - 140 * u, max: Math.min(hm * (chong ? 0.56 : 0.5), (nho ? 38 : doc ? 60 : 58) * u), min: 18 * u, font: FB, weight: 600, dong: 2});
  const tR = hienTu != null ? Math.round(hienTu * fps / 1000) : 18;
  const pL = lo(f, fps, 0, {damping: 16, stiffness: 110});
  const pR = lo(f, fps, tR, {damping: 14, stiffness: 120});
  const blade = noi(f, [Math.max(4, tR - 8), tR + 4], [0, 1]);
  const ben = (phai: boolean) => {
    const pp = phai ? pR : pL; const t = HOA(phai ? rt : lt); const ms = phai ? rm : lm;
    const xoay = chong ? `rotateX(${(1 - pp) * (phai ? -60 : 60)}deg)` : `rotateY(${(1 - pp) * (phai ? -70 : 70) + (phai ? 0 : 8)}deg)`;
    return <div style={{width: pw, height: chong ? undefined : ph, minHeight: chong ? ph * 0.5 : undefined, borderRadius: 30 * u, padding: `${30 * u}px ${34 * u}px`, display: 'flex', flexDirection: 'column', gap: 12 * u, position: 'relative', overflow: 'hidden',
      background: phai ? C.panel : 'rgba(26,22,18,.86)', border: `${phai ? 3 : 2}px solid ${phai ? C.gold : 'rgba(201,190,167,.28)'}`,
      boxShadow: phai ? `0 0 ${60 * u}px ${C.goldGlow}, 0 ${30 * u}px ${80 * u}px ${C.shadow}` : `0 ${30 * u}px ${70 * u}px ${C.shadow}`,
      transformOrigin: chong ? (phai ? 'center top' : 'center bottom') : (phai ? 'right center' : 'left center'), transform: `${xoay} scale(${phai ? 1 + 0.03 * pp : 0.97})`,
      opacity: noi(pp, [0, 0.2], [0, phai ? 1 : 0.9]), filter: phai ? undefined : 'saturate(.5)'}}>
      <div style={{fontFamily: FD, fontWeight: 900, fontSize: tpx, lineHeight: 1, color: phai ? C.gold : C.muted, textAlign: 'center', paddingBottom: 14 * u, borderBottom: `${2 * u}px solid ${phai ? C.border : 'rgba(201,190,167,.2)'}`}}>
        <Dong l={ngat(t, tpx, pw - 70 * u, FD)}/></div>
      {ms.map((m, i) => {
        const q = lo(f, fps, (phai ? tR : 0) + 8 + i * 5, theme.spring.smooth);
        return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 20 * u, opacity: q, transform: `translateY(${(1 - q) * 20 * u}px)`, minHeight: hm * 0.8}}>
          <svg width={px * 1.1} height={px * 1.1} viewBox="0 0 40 40" style={{flexShrink: 0}}>
            {phai ? <path d="M6 21 L16 31 L35 8" fill="none" stroke={C.gold} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"/>
              : <path d="M9 9 L31 31 M31 9 L9 31" stroke={C.red} strokeWidth={7} strokeLinecap="round"/>}</svg>
          <div style={{fontFamily: FB, fontWeight: 600, fontSize: px, lineHeight: 1.2, color: phai ? C.white : C.muted}}><Dong l={ngat(m, px, pw - 140 * u, FB, 600)}/></div>
        </div>;
      })}
      {phai && <Quet tu={tR + 10} manh={0.3}/>}
    </div>;
  };
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: chong ? 'column' : 'row', alignItems: 'center', gap: g, position: 'relative', perspective: 2200 * u}}>
        {ben(false)}
        {/* lưỡi vàng: dọc thì nằm đúng khe giữa hai thẻ (thẻ cao theo nội dung nên không lấy tâm khung) */}
        <div style={chong ? {position: 'relative', width: bx.w, height: 0, zIndex: 3} : {position: 'absolute', left: '50%', top: '50%', zIndex: 3}}>
          <div style={{position: 'absolute', left: chong ? '50%' : 0, top: 0, width: chong ? bx.w * 1.04 : 10 * u, height: chong ? 10 * u : ph * 1.12, background: VANG,
            transform: `translate(-50%, -50%) skew${chong ? 'Y' : 'X'}(${chong ? -4 : -8}deg) scale${chong ? 'X' : 'Y'}(${blade})`, boxShadow: `0 0 ${36 * u}px ${C.goldGlow}`, borderRadius: 6 * u}}/>
        </div>
        {ben(true)}
      </div>
    </Dat></Canh>
  );
};

// bieu-do-cot: cột khối 3D (mặt trước, nóc, hông) mọc lên theo số thật; cột cao nhất vàng, còn lại đồng sẫm; số chạy
export const GoldBars: React.FC<{td?: string; dv?: string; cot?: {nhan: string; v: number}[]; nho?: boolean; transparent?: boolean}> = ({td = '', dv = '', cot = [], nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, cot.length);
  const tt = td ? vua(HOA(td), {maxW: bx.w, max: (nho ? 44 : 76) * u, min: 26 * u, font: FD, dong: 2}) : null;
  const tH = tt ? tt.lines.length * tt.px * 1.05 + 24 * u : 0;
  const nhPx = vuaNhieu(cot.map((c) => c.nhan), {maxW: (bx.w / n) * 0.9, max: (nho ? 28 : 48) * u, min: 16 * u, font: FB, weight: 600, dong: 2});
  const gW = bx.w, gH = bx.h - tH - nhPx * 2.6 - (nho ? 60 : 100) * u;
  const vmax = Math.max(...cot.map((c) => c.v), 1e-9);
  const slot = gW / n; const bw = Math.min(slot * 0.52, 220 * u); const d = bw * 0.28;
  const vPx = Math.min(bw * 0.46, (nho ? 40 : 80) * u);
  const fmt = (x: number, ref: number) => (Number.isInteger(ref) ? Math.round(x).toLocaleString('vi-VN') : x.toFixed(1).replace('.', ','));
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{width: bx.w, display: 'flex', flexDirection: 'column', alignItems: 'center', ...(nho ? {...kinh(u, 24), padding: 24 * u, width: bx.w + 48 * u} : {})}}>
        {tt && <div style={{fontFamily: FD, fontWeight: 900, fontSize: tt.px, lineHeight: 1.02, color: C.white, textAlign: 'center', marginBottom: 24 * u}}><Dong l={tt.lines}/></div>}
        <svg width={gW} height={gH + vPx * 1.6} style={{overflow: 'visible'}}>
          <defs><linearGradient id="gF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE45C"/><stop offset="1" stopColor={C.amber}/></linearGradient>
            <linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8C6A2A"/><stop offset="1" stopColor="#4A3712"/></linearGradient></defs>
          <line x1={0} y1={gH + vPx * 1.6} x2={gW} y2={gH + vPx * 1.6} stroke={C.line} strokeWidth={3 * u}/>
          {cot.map((c, i) => {
            const q = lo(f, fps, 6 + i * 6, {damping: 15, stiffness: 70, mass: 1});
            const h = Math.max(4 * u, (c.v / vmax) * gH * q); const x = slot * i + (slot - bw) / 2 - d / 2; const y0 = gH + vPx * 1.6; const top = y0 - h;
            const cao = c.v === vmax;
            return <g key={i}>
              <polygon points={`${x + bw},${top} ${x + bw + d},${top - d} ${x + bw + d},${y0 - d} ${x + bw},${y0}`} fill={cao ? '#A86A00' : '#33260C'}/>
              <polygon points={`${x},${top} ${x + d},${top - d} ${x + bw + d},${top - d} ${x + bw},${top}`} fill={cao ? '#FFF0A0' : '#A88A4A'}/>
              <rect x={x} y={top} width={bw} height={h} fill={cao ? 'url(#gF)' : 'url(#gB)'} style={cao ? {filter: `drop-shadow(0 0 ${20 * u}px ${C.goldGlow})`} : undefined}/>
              <text x={x + bw / 2 + d / 2} y={top - d - vPx * 0.35} textAnchor="middle" fontFamily={FD} fontWeight={900} fontSize={vPx} fill={cao ? C.gold : C.cream} opacity={q}>{fmt(c.v * q, c.v)}{dv}</text>
            </g>;
          })}
        </svg>
        <div style={{display: 'flex', width: gW, marginTop: 18 * u}}>
          {cot.map((c, i) => <div key={i} style={{width: slot, fontFamily: FB, fontWeight: 600, fontSize: nhPx, lineHeight: 1.15, color: C.cream, textAlign: 'center'}}><Dong l={ngat(c.nhan, nhPx, slot * 0.9, FB, 600)}/></div>)}
        </div>
      </div>
    </Dat></Canh>
  );
};

// dong-thoi-gian: ray vàng có các mốc hình thoi; chùm sáng chạy dọc ray tới mốc đang nói; nhãn so le trên/dưới (dọc: ray đứng)
export const GoldTimeline: React.FC<{moc?: {nhan: string; chu: string}[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({moc: ms = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, ms.length);
  const t0 = (i: number) => moc(i, at, 10, 10);
  const dung = doc && !nho;
  const kc = (nho ? 72 : 124) * u;
  // vị trí mốc đang sáng (có phần lẻ) để chùm sáng chạy mượt
  let tien = 0;
  for (let i = 0; i < n; i++) tien = Math.max(tien, i * noi(f, [t0(i) - 8, t0(i)], [0, 1]) + (i ? 0 : 0));
  const thoi = (i: number) => {
    const on = noi(f, [t0(i) - 2, t0(i) + 6], [0, 1]);
    const tx = vua(HOA(ms[i].nhan || String(i + 1)), {maxW: kc * 0.6, max: kc * 0.36, min: 12 * u, font: FD, dong: 1});
    return <div style={{width: kc, height: kc, display: 'grid', placeItems: 'center', position: 'relative'}}>
      <div style={{position: 'absolute', inset: kc * 0.12, transform: `rotate(45deg) scale(${0.8 + 0.2 * on})`, border: `${4 * u}px solid ${C.gold}`, background: on > 0.5 ? VANG : C.bg,
        boxShadow: on > 0.5 ? `0 0 ${30 * u}px ${C.goldGlow}` : 'none'}}/>
      <div style={{position: 'relative', fontFamily: FD, fontWeight: 900, fontSize: tx.px, color: on > 0.5 ? C.bg : C.gold}}>{tx.lines[0]}</div>
    </div>;
  };
  if (dung) {
    const hang = Math.min(bx.h / n, 260 * u); const lw = bx.w - kc - 50 * u;
    const px = vuaNhieu(ms.map((m) => m.chu), {maxW: lw, max: Math.min(hang * 0.34, 80 * u), min: 24 * u, font: FD, weight: 800, dong: 2});
    return (
      <Canh trong={transparent}><Dat vi="giua">
        <div style={{position: 'relative', width: bx.w}}>
          <div style={{position: 'absolute', left: kc / 2 - 3 * u, top: hang / 2, height: hang * (n - 1), width: 6 * u, background: 'rgba(255,212,0,.18)'}}/>
          <div style={{position: 'absolute', left: kc / 2 - 3 * u, top: hang / 2, height: hang * tien, width: 6 * u, background: C.gold, boxShadow: `0 0 ${20 * u}px ${C.gold}`}}/>
          {ms.map((m, i) => {
            const q = lo(f, fps, t0(i), theme.spring.smooth);
            return <div key={i} style={{height: hang, display: 'flex', alignItems: 'center', gap: 50 * u}}>
              {thoi(i)}
              <div style={{fontFamily: FD, fontWeight: 800, fontSize: px, lineHeight: 1.06, color: C.cream, opacity: noi(q, [0, 1], [0.15, 1]), transform: `perspective(${900 * u}px) rotateY(${(1 - q) * -55}deg)`, transformOrigin: 'left center'}}>
                <Dong l={ngat(m.chu, px, lw, FD, 800)}/></div>
            </div>;
          })}
        </div>
      </Dat></Canh>
    );
  }
  const slot = bx.w / n; const lw = Math.min(slot * (nho ? 0.94 : 1.7), (nho ? 300 : 580) * u);
  const px = vuaNhieu(ms.map((m) => m.chu), {maxW: lw, max: (nho ? 38 : 64) * u, min: 18 * u, font: FD, weight: 800, dong: 2});
  const lh = px * 2.3; const so_le = !nho && n > 2;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', width: bx.w, height: kc + 2 * (lh + 30 * u), ...(nho ? {...kinh(u, 24), height: kc + lh + 70 * u, width: bx.w + 40 * u} : {})}}>
        <div style={{position: 'absolute', left: slot / 2, top: (so_le ? lh + 30 * u : 20 * u) + kc / 2 - 3 * u, width: slot * (n - 1), height: 6 * u, background: 'rgba(255,212,0,.18)', transform: `scaleX(${noi(f, [0, 12], [0, 1])})`, transformOrigin: 'left'}}/>
        <div style={{position: 'absolute', left: slot / 2, top: (so_le ? lh + 30 * u : 20 * u) + kc / 2 - 3 * u, width: slot * tien, height: 6 * u, background: C.gold, boxShadow: `0 0 ${20 * u}px ${C.gold}`}}/>
        {ms.map((m, i) => {
          const q = lo(f, fps, t0(i), theme.spring.smooth);
          const tren = so_le && i % 2 === 1;
          const y = so_le ? lh + 30 * u : 20 * u;
          return <React.Fragment key={i}>
            <div style={{position: 'absolute', left: slot * (i + 0.5) - kc / 2, top: y}}>{thoi(i)}</div>
            <div style={{position: 'absolute', left: slot * (i + 0.5) - lw / 2, width: lw, top: tren ? y - 20 * u - lh : y + kc + 20 * u, height: lh, display: 'flex', alignItems: tren ? 'flex-end' : 'flex-start', justifyContent: 'center',
              fontFamily: FD, fontWeight: 800, fontSize: px, lineHeight: 1.08, color: C.cream, textAlign: 'center', opacity: q,
              transform: `perspective(${900 * u}px) rotateX(${(1 - q) * (tren ? -80 : 80)}deg)`, transformOrigin: tren ? 'center bottom' : 'center top'}}>
              <div><Dong l={ngat(m.chu, px, lw, FD, 800)}/></div></div>
          </React.Fragment>;
        })}
      </div>
    </Dat></Canh>
  );
};

// so-lon-nhan: con số khổng lồ đúc khối (đùn sâu bằng nhiều lớp bóng), xoay phối cảnh về gần thẳng; dòng chữ bên cạnh có gạch vàng
export const MonumentNumber: React.FC<{so?: string; dong?: string; tu?: number; den?: number; dv?: string; nho?: boolean; transparent?: boolean}> = ({so = '', dong = '', tu, den, dv = '', nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc, W, H} = b;
  const p = lo(f, fps, 0, {damping: 16, stiffness: 80, mass: 1.1});
  const dem = den != null ? lo(f, fps, 6, {damping: 26, stiffness: 50, mass: 1}) : 1;
  const so2 = den != null ? (Number.isInteger(den) ? Math.round((tu ?? 0) + (den - (tu ?? 0)) * dem).toLocaleString('vi-VN') : ((tu ?? 0) + (den - (tu ?? 0)) * dem).toFixed(1).replace('.', ',')) + dv : so;
  const mau = den != null ? (Number.isInteger(den) ? den.toLocaleString('vi-VN') : String(den).replace('.', ',')) + dv : so;
  const ngangBo = !doc || nho;
  const sMax = nho ? (doc ? 200 : 220) * u : doc ? 560 * u : 520 * u;
  const nW = nho ? (doc ? 0.4 : 0.26) * W : (doc ? 0.84 : 0.46) * W;
  const s = vua(mau, {maxW: nW, max: sMax, min: 60 * u, font: FD, dong: 1, ls: -0.04}).px;
  const dW = nho ? (doc ? 0.46 : 0.3) * W : (doc ? 0.84 : 0.36) * W;
  const t = vua(HOA(dong), {maxW: dW, max: (nho ? 44 : 84) * u, min: 24 * u, font: FD, dong: 3, ls: -0.01});
  const sau = Math.round(s / 26);
  const bong = Array.from({length: sau}, (_, k) => `${(k + 1) * 1.1}px ${(k + 1) * 1.3}px 0 rgb(${180 - k * (120 / sau)}, ${110 - k * (80 / sau)}, 0)`).join(', ');
  const q = lo(f, fps, 10, theme.spring.smooth);
  void H;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: ngangBo ? 'row' : 'column', alignItems: 'center', gap: (nho ? 30 : 56) * u, perspective: 1600 * u, ...(nho ? {...kinh(u, 26), padding: `${20 * u}px ${40 * u}px`} : {})}}>
        <div style={{fontFamily: FD, fontWeight: 900, fontSize: s, lineHeight: 0.9, letterSpacing: '-0.04em', color: C.gold, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums',
          textShadow: `${bong}, 0 0 ${60 * u}px ${C.goldGlow}`, transform: `rotateY(${(1 - p) * -60 - (nho ? 0 : 10)}deg) rotateX(${(1 - p) * 20 + 4}deg) translateZ(${(1 - p) * -300 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>{so2}</div>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: ngangBo ? 'flex-start' : 'center', opacity: q, transform: `translate${ngangBo ? 'X' : 'Y'}(${(1 - q) * 50 * u}px)`}}>
          <div style={{width: (nho ? 80 : 160) * u * q, height: 8 * u, background: VANG, marginBottom: 18 * u}}/>
          <div style={{fontFamily: FD, fontWeight: 900, fontSize: t.px, lineHeight: 1.02, color: C.white, textAlign: ngangBo ? 'left' : 'center'}}><Dong l={t.lines}/></div>
        </div>
      </div>
    </Dat></Canh>
  );
};

export const MOI: Record<string, React.FC<any>> = {
  TitlePlate, KeywordIngot, GoldSeal, IconMedallion, QuoteSlab, NamePlate, GoldArrow, AlertBand, GoldBubble, LuxNotify, TypeConsole, IconBurst,
  GoldFrame, GiantBack, TaskGrid, CheckLedger, GroupBracket, HubOrbit, VersusBlade, GoldBars, GoldTimeline, MonumentNumber,
};
export type {Bo};
