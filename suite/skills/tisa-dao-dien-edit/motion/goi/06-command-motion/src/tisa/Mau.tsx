// Các mẫu TISA mới của bộ Command Motion (đen–cam "ra lệnh cho máy"): nền #0E141B lưới mảnh, cam #FFB000,
// đỏ cam #FF4D36, chữ nghiêng 900 viết hoa có bóng cứng, viên câu lệnh, cửa sổ ứng dụng, điện thoại, con trỏ chuột,
// phím bấm, sóng âm. Mỗi mẫu một hình dạng riêng; vẽ thẳng ở khổ thật (useBo), tự đo chữ (kit).
import React from 'react';
import {Stage} from '../components/Stage';
import {theme} from '../theme';
import {Dat, doChu, hop, lo, moc, ngat, noi, useBo, vua, vuaNhieu} from './kit';

const O = theme.colors;
const F = "'Be Vietnam Pro', Arial, sans-serif";
const HOA = (s: unknown) => String(s ?? '').toUpperCase();
const CAM = `linear-gradient(135deg, ${O.heroBright}, ${O.hero})`;
const Dong: React.FC<{l: string[]}> = ({l}) => <>{l.map((x, i) => <div key={i}>{x}</div>)}</>;
const bongCung = (u: number) => `${8 * u}px ${10 * u}px 0 rgba(0,0,0,.45)`;
const SN = theme.spring.snappy, SM = theme.spring.smooth;
const the = (u: number, r = 28): React.CSSProperties => ({backgroundColor: O.panel, border: `${2 * u}px solid rgba(255,255,255,.1)`, borderRadius: r * u, boxShadow: `0 ${26 * u}px ${60 * u}px rgba(0,0,0,.55)`});
// nhãn cam chữ đen (giống Label của bộ, cỡ theo khung)
const Nhan: React.FC<{u: number; px?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({u, px = 27, children, style}) =>
  <div style={{fontFamily: F, fontSize: px * u, lineHeight: 1, fontWeight: 800, letterSpacing: '0.09em', color: O.black, backgroundColor: O.hero, borderRadius: 10 * u, padding: `${11 * u}px ${18 * u}px`, display: 'inline-flex', ...style}}>{children}</div>;
// ba chấm thanh tiêu đề cửa sổ
const BaCham: React.FC<{u: number; s?: number}> = ({u, s = 16}) => <div style={{display: 'flex', gap: s * 0.9 * u}}>{[0, 1, 2].map((i) => <span key={i} style={{width: s * u, height: s * u, borderRadius: '50%', backgroundColor: i === 0 ? O.accent : O.muted, opacity: 0.65}}/>)}</div>;
const ViTri = (nho?: boolean) => (nho ? 'tren' : 'giua') as 'tren' | 'giua';

// ================= LỚP PHỦ =================

// the-icon: ô ứng dụng cam lật lên từ bản lề dưới, con trỏ chuột bay tới bấm (gợn sóng), chữ nghiêng trượt ra
export const AppIconTap: React.FC<{icon?: string; d1?: string; d2?: string; nho?: boolean}> = ({icon, d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const o = 170 * u; const maxW = (doc ? 0.8 : 0.5) * W - o - 40 * u;
  const t2 = vua(HOA(d2 || d1), {maxW, max: 100 * u, min: 44 * u, font: F, dong: 2, ls: -0.03});
  const t1 = d1 && d2 ? vua(HOA(d1), {maxW, max: 40 * u, min: 24 * u, font: F, weight: 800, dong: 2, ls: 0.03}) : null;
  const p = lo(f, fps, 0, SN);
  const bam = 20; const nhan = f >= bam ? noi(f, [bam, bam + 3, bam + 9], [1, 0.9, 1]) : 1;
  const tro = noi(f, [8, bam], [1, 0], theme.ease.out);
  const gon = noi(f, [bam, bam + 16], [0, 1]);
  const q = lo(f, fps, 10, SM);
  const ky = HOA(d2 || d1).replace(/[^A-ZÀ-Ỹ0-9]/g, '').slice(0, 1) || '▶';
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{display: 'flex', alignItems: 'center', gap: 40 * u, perspective: 1400 * u}}>
        <div style={{position: 'relative', width: o, height: o, flexShrink: 0}}>
          {gon > 0 && gon < 1 && <div style={{position: 'absolute', inset: -10 * u, borderRadius: 52 * u, border: `${5 * u}px solid ${O.hero}`, transform: `scale(${1 + gon * 0.5})`, opacity: 1 - gon}}/>}
          <div style={{position: 'absolute', inset: 0, borderRadius: 46 * u, background: CAM, border: `${5 * u}px solid rgba(255,255,255,.55)`, boxShadow: `0 0 ${38 * u}px ${O.hero}99, 0 ${24 * u}px ${55 * u}px rgba(0,0,0,.6)`,
            display: 'grid', placeItems: 'center', transformOrigin: 'center bottom', transform: `rotateX(${(1 - p) * -95}deg) scale(${nhan})`, opacity: noi(p, [0, 0.2], [0, 1])}}>
            {icon ? <img src={icon} style={{width: o * 0.58, height: o * 0.58, objectFit: 'contain'}}/>
              : <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: o * 0.5, color: O.black}}>{ky}</div>}
          </div>
          <svg viewBox="0 0 24 24" width={74 * u} height={74 * u} style={{position: 'absolute', left: o * 0.55 + tro * 160 * u, top: o * 0.55 + tro * 120 * u, opacity: noi(f, [8, 12, bam + 14, bam + 22], [0, 1, 1, 0]),
            filter: `drop-shadow(0 ${6 * u}px ${10 * u}px rgba(0,0,0,.6))`}}>
            <path d="M5 2 L5 20 L9.6 15.6 L12.6 22 L15.2 20.8 L12.3 14.6 L18.4 14.6 Z" fill={O.white} stroke={O.black} strokeWidth={1.4} strokeLinejoin="round"/></svg>
        </div>
        <div style={{opacity: q, transform: `translateX(${(1 - q) * -60 * u}px)`}}>
          {t1 && <div style={{fontFamily: F, fontWeight: 800, fontSize: t1.px, color: O.white, letterSpacing: '0.03em', lineHeight: 1.18, marginBottom: 10 * u, textShadow: `0 ${4 * u}px ${16 * u}px rgba(0,0,0,.8)`}}><Dong l={t1.lines}/></div>}
          <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: t2.px, lineHeight: 0.98, letterSpacing: '-0.03em', color: O.hero, WebkitTextStroke: `${3 * u}px ${O.black}`, paintOrder: 'stroke fill', textShadow: bongCung(u), paddingRight: 12 * u}}><Dong l={t2.lines}/></div>
        </div>
      </div>
    </Dat></Stage>
  );
};

// trich-dan: câu nghiêng khổng lồ có hai lớp "dư ảnh" đỏ cam/cam lệch phía sau, cả khối nghiêng mạnh rồi đứng lại
export const KineticQuote: React.FC<{d1?: string; d2?: string; nho?: boolean}> = ({d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.8 : 0.52) * W;
  const t1 = d1 && d2 ? vua(HOA(d1), {maxW, max: 50 * u, min: 26 * u, font: F, weight: 800, dong: 2, ls: 0.03}) : null;
  const t2 = vua(HOA(d2 || d1), {maxW, max: 112 * u, min: 48 * u, font: F, dong: 3, ls: -0.03});
  const p = lo(f, fps, 0, {damping: 15, stiffness: 140, mass: 0.8});
  const q = lo(f, fps, 6, SM);
  const lech = (1 - q) * 46;
  const chu = (mau: string, dx: number, dy: number, op: number, stroke = false) => <div style={{position: dx || dy ? 'absolute' : 'relative', left: dx * u, top: dy * u, opacity: op,
    fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: t2.px, lineHeight: 1, letterSpacing: '-0.03em', color: mau, textAlign: 'center', whiteSpace: 'nowrap',
    ...(stroke ? {WebkitTextStroke: `${3 * u}px ${O.black}`, paintOrder: 'stroke fill', textShadow: bongCung(u)} : {})}}><Dong l={t2.lines}/></div>;
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 * u, transform: `skewX(${(1 - p) * -24}deg) translateX(${(1 - p) * 140 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
        {t1 && <div style={{fontFamily: F, fontWeight: 800, fontStyle: 'italic', fontSize: t1.px, color: O.white, letterSpacing: '0.03em', lineHeight: 1.15, textAlign: 'center', textShadow: bongCung(u)}}><Dong l={t1.lines}/></div>}
        <div style={{position: 'relative', padding: `0 ${20 * u}px`}}>
          {chu(O.hero, -lech * 1.9, -lech * 1.2, 0.3 * (1 - q) + 0.02)}
          {chu(O.accent, 9 - lech, 9 - lech * 0.6, 0.85 * q)}
          {chu(O.hero, 0, 0, 1, true)}
        </div>
      </div>
    </Dat></Stage>
  );
};

// dau-moc: phím bấm cam khối 3D rơi xuống rồi bị ấn lõm (mặt phím tụt, lóe sáng), nghiêng theo xoay
export const KeycapStamp: React.FC<{chu?: string; xoay?: number; nho?: boolean}> = ({chu = '', xoay = -7, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(HOA(chu), {maxW: (doc ? 0.66 : 0.38) * W, max: 110 * u, min: 48 * u, font: F, dong: 2, ls: -0.02});
  const p = lo(f, fps, 0, {damping: 13, stiffness: 220, mass: 0.8});
  const an = 12; const sau = (f < an ? 26 : noi(f, [an, an + 3, an + 10], [26, 6, 14])) * u;
  const loe = noi(f, [an, an + 3, an + 14], [0, 1, 0]);
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{transform: `rotate(${xoay}deg) perspective(${1200 * u}px) rotateX(${(1 - p) * 50}deg) translateY(${(1 - p) * -200 * u}px) scale(${1.25 - 0.25 * p})`, opacity: noi(p, [0, 0.15], [0, 1])}}>
        <div style={{position: 'relative', borderRadius: 34 * u, background: '#8A5400', paddingBottom: sau, boxShadow: `0 ${30 * u}px ${60 * u}px rgba(0,0,0,.6), 0 0 ${60 * u * loe}px ${O.heroBright}`}}>
          <div style={{borderRadius: 32 * u, background: CAM, border: `${4 * u}px solid rgba(255,255,255,.5)`, padding: `${30 * u}px ${56 * u}px`, position: 'relative', overflow: 'hidden'}}>
            <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: '45%', background: 'linear-gradient(180deg, rgba(255,255,255,.35), transparent)'}}/>
            <div style={{position: 'relative', fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: t.px, lineHeight: 1, letterSpacing: '-0.02em', color: O.black, textAlign: 'center', paddingRight: 8 * u}}><Dong l={t.lines}/></div>
            <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: loe * 0.45}}/>
          </div>
        </div>
      </div>
    </Dat></Stage>
  );
};

// ten-chuc-danh: thẻ hồ sơ dạng viên thuốc ở một phần ba dưới: ảnh đại diện chữ cái xoay vào, dấu xác minh cam
export const ProfileChip: React.FC<{ten?: string; cd?: string; nho?: boolean}> = ({ten = '', cd = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const a = 118 * u; const maxW = (doc ? 0.78 : 0.42) * W - a - 120 * u;
  const tt = vua(HOA(ten), {maxW: maxW - 50 * u, max: 64 * u, min: 32 * u, font: F, dong: 1, ls: -0.02});
  const tc = vua(cd, {maxW, max: 32 * u, min: 20 * u, font: F, weight: 800, dong: 2});
  const p = lo(f, fps, 0, SN); const q = lo(f, fps, 6, SM); const r = lo(f, fps, 16, SN);
  const ky = HOA(ten).split(/\s+/).filter(Boolean).map((x) => x[0]).slice(-2).join('') || '•';
  return (
    <Stage><Dat vi={nho ? 'tren' : 'duoi-trai'}>
      <div style={{perspective: 1500 * u}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 26 * u, padding: `${16 * u}px ${54 * u}px ${16 * u}px ${16 * u}px`, borderRadius: 999, backgroundColor: 'rgba(23,32,42,.95)',
          border: `${3 * u}px solid ${O.hero}`, boxShadow: `0 0 ${34 * u}px ${O.hero}55, 0 ${24 * u}px ${55 * u}px rgba(0,0,0,.6)`,
          clipPath: `inset(0 ${(1 - q) * 100}% 0 0 round ${999}px)`, transformOrigin: 'left center', transform: `rotateY(${(1 - q) * 30}deg)`}}>
          <div style={{width: a, height: a, borderRadius: '50%', background: CAM, flexShrink: 0, display: 'grid', placeItems: 'center', transform: `scale(${p}) rotate(${(1 - p) * -200}deg)`}}>
            <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: a * 0.38, color: O.black}}>{ky}</div></div>
          <div>
            <div style={{display: 'flex', alignItems: 'center', gap: 14 * u}}>
              <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tt.px, lineHeight: 1.05, color: O.white, whiteSpace: 'nowrap', paddingRight: 6 * u}}>{tt.lines[0]}</div>
              <svg width={40 * u} height={40 * u} viewBox="0 0 40 40" style={{transform: `scale(${r})`, flexShrink: 0}}><circle cx="20" cy="20" r="19" fill={O.hero}/>
                <path d="M11 21 L17.5 27 L29 13" fill="none" stroke={O.black} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            {cd && <div style={{fontFamily: F, fontWeight: 800, fontSize: tc.px, lineHeight: 1.2, color: O.muted, marginTop: 6 * u}}><Dong l={tc.lines}/></div>}
          </div>
        </div>
      </div>
    </Dat></Stage>
  );
};

// mui-ten: con trỏ chuột trắng lướt tới theo hướng chỉ rồi bấm (vòng gợn cam lặp), nhãn viên đen viền cam
export const CursorPoint: React.FC<{chu?: string; huong?: string; nho?: boolean}> = ({chu = '', huong = 'xuong', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(HOA(chu), {maxW: (doc ? 0.7 : 0.36) * W, max: 64 * u, min: 32 * u, font: F, dong: 2});
  const p = lo(f, fps, 0, SN);
  const dir = ({xuong: [0, 1], len: [0, -1], trai: [-1, 0], phai: [1, 0]} as Record<string, number[]>)[huong] ?? [0, 1];
  const goc = ({len: 20, xuong: 200, trai: -70, phai: 110} as Record<string, number>)[huong] ?? 200;
  const toi = noi(f, [4, 18], [1, 0], theme.ease.out);
  const chuKy = (f - 18) % 20; const bam = f >= 18 ? noi(chuKy, [0, 3, 8], [1, 0.86, 1]) : 1;
  const c = 130 * u;
  const troChuot = (
    <div style={{position: 'relative', width: c * 1.3, height: c * 1.3, display: 'grid', placeItems: 'center',
      transform: `translate(${-dir[0] * toi * 220 * u}px, ${-dir[1] * toi * 220 * u}px)`, opacity: noi(f, [4, 8], [0, 1])}}>
      {f >= 18 && [0, 1].map((k) => { const g = ((f - 18 + k * 10) % 20) / 20; return <div key={k} style={{position: 'absolute', left: '50%', top: '50%', width: c * 0.9, height: c * 0.9, marginLeft: -c * 0.45 + dir[0] * c * 0.35, marginTop: -c * 0.45 + dir[1] * c * 0.35,
        borderRadius: '50%', border: `${5 * u}px solid ${O.hero}`, transform: `scale(${0.3 + g})`, opacity: 1 - g}}/>; })}
      <svg viewBox="0 0 24 24" width={c} height={c} style={{transform: `rotate(${goc}deg) scale(${bam})`, filter: `drop-shadow(0 0 ${18 * u}px ${O.hero}aa) drop-shadow(0 ${8 * u}px ${12 * u}px rgba(0,0,0,.6))`}}>
        <path d="M7 1.5 L7 19.5 L11.3 15.4 L14.2 21.8 L16.8 20.6 L14 14.3 L19.8 14.3 Z" fill={O.white} stroke={O.black} strokeWidth={1.3} strokeLinejoin="round"/></svg>
    </div>
  );
  const nhan = (
    <div style={{padding: `${20 * u}px ${40 * u}px`, borderRadius: 999, backgroundColor: O.black, border: `${4 * u}px solid ${O.hero}`, boxShadow: `0 0 ${30 * u}px ${O.hero}66`,
      transform: `scale(${0.85 + 0.15 * p}) translateY(${(1 - p) * 30 * u}px)`, opacity: p}}>
      <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: t.px, lineHeight: 1.02, color: O.hero, textAlign: 'center', paddingRight: 6 * u}}><Dong l={t.lines}/></div>
    </div>
  );
  const ngang = dir[0] !== 0; const truoc = huong === 'len' || huong === 'trai';
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center', gap: 6 * u}}>{truoc ? <>{troChuot}{nhan}</> : <>{nhan}{troChuot}</>}</div>
    </Dat></Stage>
  );
};

// bong-thoai: tin nhắn ứng dụng chat: hiện "đang gõ" rồi bật thành bong bóng (phải = tin gửi cam, trái = tin nhận xám), "Đã xem"
export const ChatBubble: React.FC<{chu?: string; duoi?: string; nho?: boolean}> = ({chu = '', duoi = 'phai', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const phai = duoi !== 'trai';
  const t = vua(chu, {maxW: (doc ? 0.68 : 0.38) * W, max: 60 * u, min: 30 * u, font: F, weight: 800, dong: 3});
  const p = lo(f, fps, 0, SN);
  const mo = lo(f, fps, 12, {damping: 13, stiffness: 190, mass: 0.7});
  const xem = noi(f, [30, 38], [0, 1]);
  const goc = `${44 * u}px ${44 * u}px ${phai ? 10 * u : 44 * u}px ${phai ? 44 * u : 10 * u}px`;
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: phai ? 'flex-end' : 'flex-start', gap: 10 * u, perspective: 1200 * u,
        transform: `translateY(${(1 - p) * 120 * u}px) rotateX(${(1 - p) * 35}deg)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
        {mo < 0.5 ? <div style={{borderRadius: goc, backgroundColor: O.panel2, padding: `${30 * u}px ${38 * u}px`, display: 'flex', gap: 14 * u, transform: `scale(${1 - mo})`}}>
          {[0, 1, 2].map((i) => <div key={i} style={{width: 20 * u, height: 20 * u, borderRadius: '50%', backgroundColor: O.muted, transform: `translateY(${Math.sin(f / 2.4 - i) * 6 * u}px)`}}/>)}</div>
          : <div style={{borderRadius: goc, background: phai ? CAM : O.panel2, padding: `${26 * u}px ${42 * u}px`, transform: `scale(${mo})`, transformOrigin: phai ? 'right bottom' : 'left bottom',
            boxShadow: phai ? `0 0 ${38 * u}px ${O.hero}77, 0 ${20 * u}px ${50 * u}px rgba(0,0,0,.55)` : `0 ${20 * u}px ${50 * u}px rgba(0,0,0,.55)`, border: phai ? `${4 * u}px solid rgba(255,255,255,.5)` : `${2 * u}px solid rgba(255,255,255,.12)`}}>
            <div style={{fontFamily: F, fontWeight: 800, fontSize: t.px, lineHeight: 1.22, color: phai ? O.black : O.white}}><Dong l={t.lines}/></div></div>}
        <div style={{fontFamily: F, fontWeight: 800, fontSize: 24 * u, color: O.muted, opacity: xem, letterSpacing: '0.04em', textShadow: '0 2px 8px rgba(0,0,0,.8)'}}>{phai ? 'Đã xem ✓✓' : 'Vừa xong'}</div>
      </div>
    </Dat></Stage>
  );
};

// thong-bao: biểu ngữ đẩy ứng dụng rơi từ mép trên, nảy; thanh đếm lùi cam ở đáy và vạch kéo
export const PushBanner: React.FC<{app?: string; td?: string; nd?: string; icon?: string; nho?: boolean}> = ({app = '', td = '', nd = '', icon, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.86 : 0.44) * W; const tw = w - 70 * u;
  const tt = vua(td, {maxW: tw, max: 46 * u, min: 28 * u, font: F, weight: 800, dong: 1});
  const tn = vua(nd, {maxW: tw, max: 38 * u, min: 24 * u, font: F, weight: 400, dong: 3});
  const p = lo(f, fps, 0, {damping: 11, stiffness: 140, mass: 0.8});
  const ky = HOA(app).replace(/[^A-ZÀ-Ỹ0-9]/g, '').slice(0, 1) || '•';
  const con = noi(f, [12, b.D - 6], [1, 0]);
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{perspective: 1300 * u}}>
        <div style={{width: w, borderRadius: 38 * u, backgroundColor: 'rgba(23,32,42,.97)', border: `${2 * u}px solid rgba(255,255,255,.14)`, boxShadow: `0 ${30 * u}px ${70 * u}px rgba(0,0,0,.65)`, overflow: 'hidden',
          transformOrigin: 'center top', transform: `translateY(${(1 - p) * -220 * u}px) rotateX(${(1 - p) * -55}deg)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
          <div style={{padding: `${26 * u}px ${34 * u}px ${22 * u}px`}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 16 * u, marginBottom: 14 * u}}>
              <div style={{width: 58 * u, height: 58 * u, borderRadius: 16 * u, background: CAM, display: 'grid', placeItems: 'center', flexShrink: 0}}>
                {icon ? <img src={icon} style={{width: 40 * u, height: 40 * u, objectFit: 'contain'}}/> : <span style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: 32 * u, color: O.black}}>{ky}</span>}</div>
              <div style={{flex: 1, fontFamily: F, fontWeight: 800, fontSize: 26 * u, letterSpacing: '0.08em', color: O.muted}}>{HOA(app)}</div>
              <div style={{fontFamily: F, fontWeight: 800, fontSize: 24 * u, color: O.hero}}>BÂY GIỜ</div>
            </div>
            {td && <div style={{fontFamily: F, fontWeight: 800, fontSize: tt.px, color: O.white, lineHeight: 1.15, marginBottom: 6 * u}}>{tt.lines[0]}</div>}
            <div style={{fontFamily: F, fontWeight: 400, fontSize: tn.px, color: 'rgba(245,245,242,.86)', lineHeight: 1.28}}><Dong l={tn.lines}/></div>
            <div style={{width: 90 * u, height: 8 * u, borderRadius: 8 * u, backgroundColor: 'rgba(255,255,255,.22)', margin: `${18 * u}px auto 0`}}/>
          </div>
          <div style={{height: 7 * u, width: `${con * 100}%`, background: `linear-gradient(90deg, ${O.hero}, ${O.accent})`}}/>
        </div>
      </div>
    </Dat></Stage>
  );
};

// go-chu: ô nhập câu lệnh cho AI: chữ gõ dần, con trỏ cam; gõ xong viền sáng cam và nút gửi tròn được bấm
export const PromptBox: React.FC<{chu?: string; nho?: boolean}> = ({chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.86 : 0.5) * W; const nut = 86 * u; const tw = w - nut - 140 * u;
  const t = vua(chu, {maxW: tw, max: 52 * u, min: 28 * u, font: F, weight: 800, dong: 4});
  const p = lo(f, fps, 0, SM);
  const tong = t.lines.join(' ').length;
  const go1 = 8, go2 = 8 + Math.max(12, Math.min(tong * 1.3, b.D * 0.5));
  const n = Math.floor(noi(f, [go1, go2], [0, tong]));
  const xong = noi(f, [go2, go2 + 6], [0, 1]);
  const bam = f >= go2 + 6 ? noi(f, [go2 + 6, go2 + 9, go2 + 15], [1, 0.82, 1]) : 1;
  let con = n; let daDat = false;
  const nhay = Math.floor(f / 7) % 2 === 0 || n < tong;
  const motDong = t.lines.length === 1;
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{width: w, display: 'flex', alignItems: 'flex-end', gap: 22 * u, padding: `${22 * u}px ${22 * u}px ${22 * u}px ${44 * u}px`, borderRadius: motDong ? 999 : 44 * u,
        backgroundColor: '#11171E', border: `${3 * u}px solid ${xong > 0.5 ? O.hero : 'rgba(255,255,255,.16)'}`, boxShadow: `0 0 ${46 * u * xong}px ${O.hero}77, 0 ${26 * u}px ${60 * u}px rgba(0,0,0,.6)`,
        transform: `perspective(${1300 * u}px) rotateX(${(1 - p) * 60}deg) scaleX(${0.4 + 0.6 * p})`, opacity: noi(p, [0, 0.2], [0, 1])}}>
        <div style={{flex: 1, fontFamily: F, fontWeight: 800, fontSize: t.px, lineHeight: 1.3, color: O.white, alignSelf: 'center', paddingBottom: 4 * u}}>
          {t.lines.map((l, i) => {
            const k = Math.max(0, Math.min(l.length, con));
            const day = !daDat && (con <= l.length || i === t.lines.length - 1); if (day) daDat = true;
            con -= l.length + 1;
            return <div key={i} style={{minHeight: t.px * 1.3, whiteSpace: 'pre'}}>{l.slice(0, k)}{day && nhay && xong < 1 &&
              <span style={{display: 'inline-block', width: 5 * u, height: t.px * 1.05, background: O.hero, verticalAlign: 'text-bottom', marginLeft: 4 * u}}/>}</div>;
          })}
        </div>
        <div style={{width: nut, height: nut, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', background: xong > 0.5 ? CAM : 'rgba(255,255,255,.12)', transform: `scale(${bam})`}}>
          <svg width={nut * 0.5} height={nut * 0.5} viewBox="0 0 24 24"><path d="M12 20 L12 5 M5 11 L12 4 L19 11" fill="none" stroke={xong > 0.5 ? O.black : O.muted} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
      </div>
    </Dat></Stage>
  );
};

// emoji-noi: biểu tượng rơi xuống nảy co giãn, sóng xung kích cam và các vệt tốc độ nghiêng tỏa ra; không icon -> tia sét
export const IconPop: React.FC<{icon?: string; co?: number; nho?: boolean}> = ({icon, co = 260, nho}) => {
  const b = useBo(); const {u, f, fps} = b;
  const s = Math.max(180, Math.min(320, co)) * u * (nho ? 0.75 : 1);
  const p = lo(f, fps, 0, {damping: 8, stiffness: 160, mass: 0.7});
  const dap = noi(f, [6, 10, 16], [0, 1, 0]);
  const song = (k: number) => noi(f, [8 + k * 5, 26 + k * 5], [0, 1]);
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{position: 'relative', width: s * 2, height: s * 2, display: 'grid', placeItems: 'center'}}>
        {[0, 1].map((k) => song(k) > 0 && song(k) < 1 && <div key={k} style={{position: 'absolute', width: s * 1.1, height: s * 1.1, borderRadius: '50%', border: `${(8 - k * 3) * u}px solid ${k ? O.accent : O.hero}`, transform: `scale(${0.6 + song(k) * 1.1})`, opacity: 1 - song(k)}}/>)}
        {Array.from({length: 10}, (_, i) => {
          const a = i * 36 + 8; const v = noi(f, [8, 22], [0, 1]); const di = s * (0.62 + v * 0.3);
          return <div key={i} style={{position: 'absolute', left: '50%', top: '50%', width: s * 0.22, height: 10 * u, marginTop: -5 * u, borderRadius: 10 * u, background: i % 2 ? O.hero : O.heroBright,
            transform: `rotate(${a}deg) translateX(${di}px) skewX(-25deg)`, opacity: v > 0 ? noi(f, [8, 12, 30, 40], [0, 1, 1, 0.35]) : 0}}/>;
        })}
        <div style={{transform: `translateY(${(1 - p) * -260 * u + Math.sin(f / 8) * 8 * u}px) scale(${1 + dap * 0.18}, ${1 - dap * 0.16})`, transformOrigin: 'center bottom', opacity: noi(p, [0, 0.1], [0, 1]),
          filter: `drop-shadow(0 ${16 * u}px ${26 * u}px rgba(0,0,0,.6))`}}>
          {icon ? <img src={icon} style={{width: s, height: s, objectFit: 'contain'}}/>
            : <svg width={s} height={s} viewBox="0 0 100 100"><path d="M58 4 L18 56 L44 56 L36 96 L82 38 L54 38 Z" fill={O.hero} stroke={O.black} strokeWidth={5} strokeLinejoin="round"/></svg>}
        </div>
      </div>
    </Dat></Stage>
  );
};

// the-anh: cửa sổ ứng dụng (thanh tiêu đề ba chấm, ô địa chỉ) xoay phối cảnh vào; khung sáng cam khoanh vùng; nhãn cam dưới
export const AppWindowShot: React.FC<{anh?: string; chu?: string; nho?: boolean}> = ({anh, chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.84 : 0.46) * W * (nho ? 0.75 : 1); const h = w * (doc ? 0.72 : 0.58);
  const p = lo(f, fps, 0, {damping: 17, stiffness: 95, mass: 1});
  const k = lo(f, fps, 14, SM);
  const t = chu ? vua(HOA(chu), {maxW: w * 0.9, max: 34 * u, min: 20 * u, font: F, weight: 800, dong: 2}) : null;
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 * u, perspective: 1800 * u}}>
        <div style={{width: w, borderRadius: 28 * u, overflow: 'hidden', backgroundColor: '#11171E', border: `${2 * u}px solid rgba(255,255,255,.12)`, boxShadow: `0 ${40 * u}px ${90 * u}px rgba(0,0,0,.65)`,
          transform: `rotateY(${(1 - p) * -30}deg) rotateX(${(1 - p) * 14}deg) translateZ(${(1 - p) * -240 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <div style={{height: 58 * u, display: 'flex', alignItems: 'center', gap: 22 * u, padding: `0 ${24 * u}px`, backgroundColor: '#202934'}}>
            <BaCham u={u} s={15}/><div style={{flex: 1, height: 26 * u, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.08)'}}/></div>
          <div style={{height: h, position: 'relative', overflow: 'hidden'}}>
            {anh ? <img src={anh} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.12 - 0.08 * noi(f, [0, b.D], [0, 1])})`}}/>
              : <div style={{padding: `${36 * u}px ${40 * u}px`}}>{[0, 1, 2, 3, 4].map((i) => <div key={i} style={{height: 18 * u, width: `${78 - i * 9}%`, borderRadius: 10 * u, backgroundColor: 'rgba(255,255,255,.1)', marginBottom: 30 * u}}/>)}</div>}
            <div style={{position: 'absolute', left: '12%', right: '12%', top: '16%', bottom: '16%', borderRadius: 18 * u, border: `${4 * u}px solid ${O.hero}`, boxShadow: `0 0 ${36 * u}px ${O.hero}88, inset 0 0 ${30 * u}px ${O.hero}33`,
              opacity: k, transform: `scale(${1.15 - 0.15 * k})`}}/>
          </div>
        </div>
        {t && <Nhan u={u} px={t.px / u} style={{opacity: k, transform: `translateY(${(1 - k) * 24 * u}px)`, textAlign: 'center', lineHeight: 1.2, flexDirection: 'column'}}><Dong l={t.lines}/></Nhan>}
      </div>
    </Dat></Stage>
  );
};

// chu-sau-nguoi: chữ nghiêng khổng lồ lao ngang vào (nhòe chuyển động, xô nghiêng rồi đứng), dòng 2 cam
export const GiantItalic: React.FC<{d1?: string; d2?: string}> = ({d1 = '', d2 = ''}) => {
  const b = useBo(); const {u, f, fps, doc, W, H} = b;
  const ls = [d1, d2].map(HOA).filter(Boolean);
  const px = Math.min(...ls.map((l) => vua(l, {maxW: W * (doc ? 0.9 : 0.86), max: (doc ? 290 : 330) * u, min: 80 * u, font: F, dong: 1, ls: -0.04}).px));
  return (
    <Stage>
      <div style={{position: 'absolute', left: 0, width: W, top: H * (doc ? 0.16 : 0.08), display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        {ls.map((l, i) => {
          const q = lo(f, fps, i * 5, {damping: 17, stiffness: 120, mass: 0.9});
          const tu = i % 2 ? -1 : 1;
          return <div key={i} style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: px, lineHeight: 1, letterSpacing: '-0.04em', whiteSpace: 'nowrap', paddingRight: px * 0.12,
            color: i === ls.length - 1 && ls.length > 1 ? O.hero : O.white, textShadow: `${10 * u}px ${12 * u}px 0 rgba(0,0,0,.35)`,
            transform: `translateX(${(1 - q) * tu * W * 0.7}px) skewX(${(1 - q) * -28 * tu}deg)`, filter: `blur(${Math.abs(1 - q) * 14 * u}px)`, opacity: noi(q, [0, 0.15], [0, 1])}}>{l}</div>;
        })}
      </div>
    </Stage>
  );
};

// chu-khoa-2-tang: nhãn cam (dòng nhỏ) rơi xuống; dòng lớn nghiêng trắng lộ ra sau vệt chém cam rồi vệt nằm lại thành gạch chân
export const TwoTierSlash: React.FC<{nho2?: string; lon?: string; nho?: boolean}> = ({nho2 = '', lon = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.84 : 0.58) * W;
  const tl = vua(HOA(lon), {maxW, max: 118 * u, min: 52 * u, font: F, dong: 2, ls: -0.03});
  const tn = nho2 ? vua(HOA(nho2), {maxW: maxW * 0.9, max: 34 * u, min: 22 * u, font: F, weight: 800, dong: 1, ls: 0.09}) : null;
  const p = lo(f, fps, 0, SN);
  const chem = noi(f, [6, 16], [0, 1], theme.ease.out);
  const rong = Math.max(...tl.lines.map((l) => doChu(l, tl.px, F, 900)));
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 * u}}>
        {tn && <Nhan u={u} px={tn.px / u} style={{transform: `translateY(${(1 - p) * -60 * u}px) rotate(${(1 - p) * -8}deg)`, opacity: p}}>{tn.lines[0]}</Nhan>}
        <div style={{position: 'relative', paddingRight: 14 * u}}>
          <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tl.px, lineHeight: 1.02, letterSpacing: '-0.03em', color: O.white, textAlign: 'center',
            WebkitTextStroke: `${3 * u}px ${O.black}`, paintOrder: 'stroke fill', textShadow: bongCung(u), clipPath: `inset(-20% ${(1 - chem) * 100}% -20% 0)`}}><Dong l={tl.lines}/></div>
          <div style={{position: 'absolute', left: '50%', bottom: -22 * u, height: 16 * u, width: rong * 0.9, marginLeft: -rong * 0.45, borderRadius: 4 * u, transform: `skewX(-24deg) scaleX(${chem})`, transformOrigin: 'left',
            background: `linear-gradient(90deg, ${O.hero}, ${O.accent})`, boxShadow: `0 0 ${24 * u}px ${O.hero}88`}}/>
        </div>
      </div>
    </Dat></Stage>
  );
};

// ================= CẢNH BẢNG (toàn màn; nho = bản gọn dải trên khi đang chiếu cảnh quay màn hình) =================

// the-viec: hàng đợi công việc trong cửa sổ ứng dụng: vòng quay chờ -> vòng cam có dấu ✓, thanh tiến độ từng việc chạy 100%
export const TaskQueue: React.FC<{muc?: string[]; at?: number[]; nho?: boolean}> = ({muc = [], at, nho}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const cot = nho ? (n > 2 ? 2 : 1) : (!doc && n > 3 ? 2 : 1);
  const hang = Math.ceil(n / cot);
  const thanh = (nho ? 34 : 76) * u; const gap = (nho ? 10 : 22) * u;
  const rh = Math.min((bx.h - thanh - 40 * u - gap * (hang - 1)) / hang, (nho ? 100 : 230) * u);
  const cw = (bx.w - 40 * u - gap * (cot - 1)) / cot;
  const vong = rh * 0.5;
  const tw = cw - vong - 150 * u;
  const px = vuaNhieu(muc, {maxW: tw, max: Math.min(rh * 0.36, (nho ? 40 : 74) * u), min: 20 * u, font: F, weight: 800, dong: 2});
  const p = lo(f, fps, 0, SM);
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{...the(u, 30), width: bx.w, overflow: 'hidden', transform: `perspective(${1800 * u}px) rotateY(${(1 - p) * -24}deg) translateY(${(1 - p) * 80 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
        <div style={{height: thanh, display: 'flex', alignItems: 'center', gap: 18 * u, padding: `0 ${26 * u}px`, backgroundColor: '#202934'}}>
          <BaCham u={u} s={nho ? 12 : 16}/>
          <div style={{marginLeft: 'auto', fontFamily: F, fontWeight: 800, fontSize: thanh * 0.38, color: O.hero, letterSpacing: '0.06em'}}>
            {muc.filter((_, i) => f >= moc(i, at, 8, 9) + 14).length}/{muc.length}</div>
        </div>
        <div style={{padding: 20 * u, display: 'grid', gridTemplateColumns: `repeat(${cot}, ${cw}px)`, gap}}>
          {muc.map((m, i) => {
            const t0 = moc(i, at, 8, 9); const q = lo(f, fps, t0, SN);
            const tien = noi(f, [t0 + 2, t0 + 14], [0, 1]); const xong = tien >= 1;
            return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: 22 * u, padding: `0 ${20 * u}px`, borderRadius: 18 * u, backgroundColor: xong ? 'rgba(255,176,0,.08)' : O.panel2,
              border: `${2 * u}px solid ${xong ? O.hero + '88' : 'transparent'}`, transform: `translateX(${(1 - q) * 120 * u}px)`, opacity: noi(q, [0, 0.3], [0.15, 1])}}>
              <div style={{width: vong, height: vong, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center',
                ...(xong ? {background: CAM} : {border: `${5 * u}px solid rgba(255,255,255,.16)`, borderTopColor: O.hero, transform: `rotate(${f * 14}deg)`})}}>
                {xong && <svg width={vong * 0.6} height={vong * 0.6} viewBox="0 0 24 24"><path d="M5 12.5 L10 17.5 L19 7" fill="none" stroke={O.black} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"/></svg>}
              </div>
              <div style={{flex: 1, minWidth: 0}}>
                <div style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.12, color: O.white}}><Dong l={ngat(m, px, tw, F, 800)}/></div>
                <div style={{height: 7 * u, borderRadius: 7 * u, backgroundColor: 'rgba(255,255,255,.08)', marginTop: 10 * u, overflow: 'hidden'}}>
                  <div style={{height: '100%', width: `${tien * 100}%`, background: `linear-gradient(90deg, ${O.hero}, ${O.accent})`}}/></div>
              </div>
              <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: Math.min(px * 0.8, 34 * u), color: xong ? O.hero : O.muted, width: 90 * u, textAlign: 'right'}}>{Math.round(tien * 100)}%</div>
            </div>;
          })}
        </div>
      </div>
    </Dat></Stage>
  );
};

// checklist: điện thoại có ứng dụng việc cần làm: điện thoại trồi lên nghiêng, ô tròn từng mục tô cam có ✓ đúng lúc nói
export const PhoneChecklist: React.FC<{td?: string; muc?: string[]; at?: number[]; nho?: boolean}> = ({td = '', muc = [], at, nho}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  // khổ ngang toàn màn: tiêu đề nghiêng lớn bên trái, điện thoại bên phải
  const ben = !nho && !doc && !!td;
  const pw = nho ? bx.w : doc ? bx.w * 0.92 : bx.w * (ben ? 0.5 : 0.56);
  const ph = nho ? undefined : bx.h;
  const vien = nho ? 0 : 16 * u;
  const cot = nho && n > 3 ? 2 : 1;
  const hd = td && !ben ? (nho ? 56 : 150) * u : 0;
  const rh = Math.min(((nho ? bx.h : bx.h - 2 * vien - 90 * u) - hd - 30 * u) / Math.ceil(n / cot) - 14 * u, (nho ? 90 : 190) * u);
  const iw = (pw - 2 * vien - 60 * u - (cot - 1) * 14 * u) / cot;
  const o = rh * 0.5; const tw = iw - o - 70 * u;
  const tt = td ? vua(HOA(td), ben ? {maxW: bx.w * 0.42, max: 150 * u, min: 40 * u, font: F, dong: 3, ls: -0.03} : {maxW: pw - 2 * vien - 80 * u, max: (nho ? 34 : 64) * u, min: 22 * u, font: F, dong: 2, ls: -0.02}) : null;
  const px = vuaNhieu(muc, {maxW: tw, max: Math.min(rh * 0.4, (nho ? 38 : 64) * u), min: 18 * u, font: F, weight: 800, dong: 2});
  const p = lo(f, fps, 0, {damping: 16, stiffness: 100, mass: 0.9});
  const q0 = lo(f, fps, 4, SM);
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{display: 'flex', alignItems: 'center', gap: bx.w * 0.06}}>
      {ben && tt && <div style={{width: bx.w * 0.42, fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tt.px, lineHeight: 1, letterSpacing: '-0.03em', color: O.hero,
        WebkitTextStroke: `${3 * u}px ${O.black}`, paintOrder: 'stroke fill', textShadow: bongCung(u), opacity: q0, transform: `translateX(${(1 - q0) * -120 * u}px) skewX(${(1 - q0) * -15}deg)`}}><Dong l={tt.lines}/></div>}
      <div style={{width: pw, height: ph, borderRadius: (nho ? 30 : 70) * u, padding: vien, background: nho ? O.panel : '#2A3440', boxShadow: `0 ${40 * u}px ${90 * u}px rgba(0,0,0,.6), 0 0 ${50 * u}px ${O.hero}22`,
        border: nho ? `${2 * u}px solid rgba(255,255,255,.1)` : undefined,
        transform: `perspective(${1800 * u}px) translateY(${(1 - p) * 300 * u}px) rotateX(${(1 - p) * 30}deg) rotateY(${(1 - p) * -16}deg)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
        <div style={{height: '100%', borderRadius: (nho ? 28 : 56) * u, background: 'linear-gradient(170deg, #1B2530, #0E141B)', padding: `${nho ? 18 * u : 70 * u}px ${30 * u}px ${24 * u}px`, position: 'relative'}}>
          {!nho && <div style={{position: 'absolute', top: 22 * u, left: '50%', width: 150 * u, height: 32 * u, marginLeft: -75 * u, borderRadius: 999, backgroundColor: O.black}}/>}
          {tt && !ben && <div style={{height: hd, display: 'flex', alignItems: 'center', fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tt.px, lineHeight: 1, color: O.hero, letterSpacing: '-0.02em'}}><div><Dong l={tt.lines}/></div></div>}
          <div style={{display: 'grid', gridTemplateColumns: `repeat(${cot}, ${iw}px)`, gap: 14 * u, marginTop: 10 * u}}>
            {muc.map((m, i) => {
              const t0 = moc(i, at, 12, 9); const on = noi(f, [t0, t0 + 5], [0, 1]); const q = lo(f, fps, t0 - 8, SM);
              return <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: 22 * u, padding: `0 ${22 * u}px`, borderRadius: 20 * u, backgroundColor: O.panel2,
                opacity: noi(q, [0, 1], [0.3, 1]), transform: `translateY(${(1 - q) * 30 * u}px)`}}>
                <div style={{width: o, height: o, flexShrink: 0, borderRadius: '50%', border: `${4 * u}px solid ${O.hero}`, display: 'grid', placeItems: 'center', background: on > 0.5 ? CAM : 'transparent', transform: `scale(${1 + noi(f, [t0, t0 + 3, t0 + 8], [0, 0.25, 0])})`}}>
                  <svg width={o * 0.62} height={o * 0.62} viewBox="0 0 24 24"><path d="M5 12.5 L10 17.5 L19 7" fill="none" stroke={O.black} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - on}/></svg>
                </div>
                <div style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.14, color: on > 0.5 ? O.white : O.muted}}><Dong l={ngat(m, px, tw, F, 800)}/></div>
              </div>;
            })}
          </div>
        </div>
      </div>
      </div>
    </Dat></Stage>
  );
};

// the-nhom: thư mục có tai nhãn cam: thân mở ra từ bản lề dưới, tiêu đề nghiêng lớn, các mục là thẻ tag viên thuốc bật lên
export const FolderTags: React.FC<{nhan?: string; td?: string; muc?: string[]; at?: number[]; nho?: boolean}> = ({nhan = '', td = '', muc = [], at, nho}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const w = bx.w; const pad = (nho ? 24 : 70) * u;
  const tt = vua(HOA(td), {maxW: w - 2 * pad, max: (nho ? 50 : 130) * u, min: 30 * u, font: F, dong: 2, ls: -0.03});
  const tag = vuaNhieu(muc, {maxW: (doc && !nho ? w - 2 * pad : (w - 2 * pad) * 0.48) - 90 * u, max: (nho ? 32 : muc.length > 4 ? 58 : 72) * u, min: 18 * u, font: F, weight: 800, dong: 1});
  const tai = nhan ? vua(HOA(nhan), {maxW: w * 0.5, max: (nho ? 24 : 40) * u, min: 18 * u, font: F, weight: 800, dong: 1, ls: 0.1}) : null;
  const p = lo(f, fps, 0, {damping: 15, stiffness: 110, mass: 0.9});
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{width: w, perspective: 1800 * u}}>
        <div style={{display: 'inline-flex', padding: `${(nho ? 10 : 16) * u}px ${40 * u}px ${(nho ? 8 : 12) * u}px ${30 * u}px`, background: CAM, clipPath: `polygon(0 0, calc(100% - ${30 * u}px) 0, 100% 100%, 0 100%)`,
          borderRadius: `${16 * u}px 0 0 0`, transform: `translateY(${(1 - p) * 40 * u}px)`, opacity: p}}>
          <div style={{fontFamily: F, fontWeight: 800, fontSize: tai ? tai.px : 20 * u, letterSpacing: '0.1em', color: O.black, minWidth: 80 * u}}>{tai ? tai.lines[0] : '•••'}</div></div>
        <div style={{...the(u, 30), borderTopLeftRadius: 0, borderTop: `${6 * u}px solid ${O.hero}`, padding: pad, minHeight: nho ? undefined : bx.h * 0.62, display: 'flex', flexDirection: 'column', justifyContent: 'center', transformOrigin: 'center bottom', transform: `rotateX(${(1 - p) * -70}deg)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tt.px, lineHeight: 1, letterSpacing: '-0.03em', color: O.white, textShadow: bongCung(u), marginBottom: (nho ? 16 : 36) * u, paddingRight: 10 * u}}><Dong l={tt.lines}/></div>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: (nho ? 12 : 28) * u}}>
            {muc.map((m, i) => {
              const q = lo(f, fps, moc(i, at, 12, 6), {damping: 11, stiffness: 200, mass: 0.6});
              return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 14 * u, padding: `${(nho ? 10 : 22) * u}px ${(nho ? 22 : 40) * u}px`, borderRadius: 999, backgroundColor: O.panel2,
                border: `${3 * u}px solid ${O.hero}99`, transform: `scale(${q}) translateY(${(1 - q) * 30 * u}px)`, opacity: noi(q, [0, 0.2], [0, 1])}}>
                <span style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tag * 0.9, color: O.hero}}>#</span>
                <span style={{fontFamily: F, fontWeight: 800, fontSize: tag, color: O.white, whiteSpace: 'nowrap'}}>{m}</span></div>;
            })}
          </div>
        </div>
      </div>
    </Dat></Stage>
  );
};

// so-do-nhanh: viên câu lệnh cam ở giữa phát lệnh theo đường gấp khúc (gói dữ liệu chạy) tới các cửa sổ ứng dụng nhỏ
export const CommandRouter: React.FC<{icon?: string; goc?: string; nhanh?: string[]; at?: number[]; nho?: boolean}> = ({icon, goc = '', nhanh = [], at, nho}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, nhanh.length);
  const p = lo(f, fps, 0, SN);
  const pillW = (nho ? 170 : 360) * u, pillH = (nho ? 78 : 150) * u;
  const nhanGoc = goc ? vua(HOA(goc), {maxW: pillW - 60 * u, max: pillH * 0.34, min: 14 * u, font: F, dong: 2}) : null;
  const vienPill = (
    <div style={{width: pillW, height: pillH, borderRadius: 999, background: CAM, border: `${5 * u}px solid rgba(255,255,255,.55)`, boxShadow: `0 0 ${40 * u}px ${O.hero}99, 0 ${20 * u}px ${50 * u}px rgba(0,0,0,.6)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 * u, transform: `scale(${0.5 + 0.5 * p})`, opacity: p}}>
      {icon ? <img src={icon} style={{height: pillH * 0.62, objectFit: 'contain'}}/>
        : nhanGoc ? <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: nhanGoc.px, color: O.black, textAlign: 'center', lineHeight: 1}}><Dong l={nhanGoc.lines}/></div>
        : [0.5, 0.9, 0.6, 1, 0.7, 0.45].map((h, i) => <div key={i} style={{width: 9 * u, borderRadius: 6 * u, backgroundColor: O.black, height: pillH * 0.5 * h * (0.8 + Math.sin(f / 3 + i) * 0.2)}}/>)}
    </div>
  );
  // vị trí các cửa sổ (tâm) và chỗ đặt viên lệnh
  let cx: number, cy: number, cw: number, chh: number; const vt: number[][] = [];
  if (nho) {
    cx = pillW / 2; cy = bx.h / 2; cw = (bx.w - pillW - 60 * u - (n - 1) * 16 * u) / n; chh = bx.h * 0.6;
    nhanh.forEach((_, i) => vt.push([pillW + 60 * u + cw / 2 + i * (cw + 16 * u), cy]));
  } else if (doc) {
    cx = bx.w / 2; cy = pillH / 2; const cot = n > 3 ? 2 : 1; const hang = Math.ceil(n / cot);
    cw = cot === 2 ? bx.w * 0.47 : bx.w * 0.8; chh = Math.min((bx.h - pillH - 160 * u) / hang - 30 * u, 300 * u);
    nhanh.forEach((_, i) => vt.push([cot === 2 ? (i % 2 ? bx.w * 0.75 : bx.w * 0.25) : bx.w / 2, pillH + 160 * u + (Math.floor(i / cot) + 0.5) * (chh + 30 * u)]));
  } else {
    cx = bx.w / 2; cy = bx.h / 2; const trai = Math.ceil(n / 2); const phai = n - trai;
    cw = bx.w * 0.31; chh = Math.min(bx.h / Math.max(trai, 1) - 30 * u, 300 * u);
    nhanh.forEach((_, i) => { const ben = i < trai ? 0 : 1; const k = ben ? i - trai : i; const m = ben ? phai : trai;
      vt.push([ben ? bx.w - cw / 2 : cw / 2, bx.h / 2 + (k - (m - 1) / 2) * (chh + 30 * u)]); });
  }
  const px = vuaNhieu(nhanh, {maxW: cw - 50 * u, max: Math.min(chh * 0.3, (nho ? 36 : 66) * u), min: 16 * u, font: F, weight: 800, dong: 2});
  const duong = (x: number, y: number) => {
    if (nho) return `M${cx + pillW / 2} ${cy} L${x - cw / 2} ${y}`;
    if (doc) { const yb = pillH + 80 * u; return `M${cx} ${cy + pillH / 2} L${cx} ${yb} L${x} ${yb} L${x} ${y - chh / 2}`; }
    const x0 = x < cx ? cx - pillW / 2 : cx + pillW / 2; const xg = (x0 + (x < cx ? x + cw / 2 : x - cw / 2)) / 2;
    return `M${x0} ${cy} L${xg} ${cy} L${xg} ${y} L${x < cx ? x + cw / 2 : x - cw / 2} ${y}`;
  };
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{position: 'relative', width: bx.w, height: bx.h}}>
        <svg width={bx.w} height={bx.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {vt.map(([x, y], i) => {
            const t0 = moc(i, at, 8, 6); const ve = noi(f, [t0, t0 + 12], [0, 1]);
            return <g key={i}><path id={`d${i}`} d={duong(x, y)} fill="none" stroke={O.hero} strokeWidth={4 * u} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} opacity={0.85}/>
              {ve >= 1 && <rect width={14 * u} height={14 * u} x={-7 * u} y={-7 * u} fill={O.heroBright} style={{offsetPath: `path('${duong(x, y)}')`, offsetDistance: `${((f - t0) * 4) % 100}%`, filter: `drop-shadow(0 0 6px ${O.hero})`} as React.CSSProperties}/>}</g>;
          })}
        </svg>
        <div style={{position: 'absolute', left: cx - pillW / 2, top: cy - pillH / 2}}>{vienPill}</div>
        {vt.map(([x, y], i) => {
          const q = lo(f, fps, moc(i, at, 8, 6) + 8, SN);
          return <div key={i} style={{position: 'absolute', left: x - cw / 2, top: y - chh / 2, width: cw, height: chh, ...the(u, 20), overflow: 'hidden', display: 'flex', flexDirection: 'column',
            border: `${2 * u}px solid ${O.hero}66`, transform: `perspective(${1000 * u}px) rotateY(${(1 - q) * (x < cx ? 60 : -60)}deg) scale(${0.7 + 0.3 * q})`, opacity: q}}>
            <div style={{height: Math.max(22 * u, chh * 0.18), display: 'flex', alignItems: 'center', padding: `0 ${14 * u}px`, backgroundColor: '#202934'}}><BaCham u={u} s={nho ? 8 : 11}/></div>
            <div style={{flex: 1, display: 'grid', placeItems: 'center', padding: `0 ${20 * u}px`}}>
              <div style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.1, color: O.white, textAlign: 'center'}}><Dong l={ngat(nhanh[i], px, cw - 50 * u, F, 800)}/></div></div>
          </div>;
        })}
      </div>
    </Dat></Stage>
  );
};

// dong-thoi-gian: thanh thời gian kiểu trình dựng video: đầu phát cam chạy tới từng mốc (vạch đứng có nhãn), thẻ chữ hiện dưới
export const ScrubberTimeline: React.FC<{moc?: {nhan: string; chu: string}[]; at?: number[]; nho?: boolean}> = ({moc: ms = [], at, nho}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, ms.length);
  const t0 = (i: number) => moc(i, at, 10, 10);
  let tien = 0;
  for (let i = 0; i < n; i++) if (f >= t0(i) - 8) tien = i + noi(f, [t0(i) - 8, t0(i)], [-1, 0], theme.ease.out) + (i === 0 ? 0 : 0);
  tien = Math.max(0, tien);
  const dung = doc && !nho;
  const ray = (nho ? 16 : 34) * u;
  const nhanVach = (i: number, on: boolean) => <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: (nho ? 26 : 40) * u, padding: `${8 * u}px ${16 * u}px`, borderRadius: 8 * u,
    color: on ? O.black : O.muted, backgroundColor: on ? O.hero : O.panel2, whiteSpace: 'nowrap'}}>{HOA(ms[i].nhan || String(i + 1))}</div>;
  if (dung) {
    const hang = Math.min(bx.h / n, 300 * u); const tw = bx.w - 230 * u;
    const px = vuaNhieu(ms.map((m) => m.chu), {maxW: tw - 60 * u, max: Math.min(hang * 0.3, 72 * u), min: 22 * u, font: F, weight: 800, dong: 3});
    const x0 = 120 * u;
    return (
      <Stage><Dat vi="giua">
        <div style={{position: 'relative', width: bx.w, height: hang * n}}>
          <div style={{position: 'absolute', left: x0 - ray / 2, top: hang / 2, height: hang * (n - 1), width: ray, borderRadius: ray, backgroundColor: O.panel2}}/>
          <div style={{position: 'absolute', left: x0 - ray / 2, top: hang / 2, height: hang * tien, width: ray, borderRadius: ray, background: `linear-gradient(180deg, ${O.hero}, ${O.accent})`}}/>
          <div style={{position: 'absolute', left: x0 - 50 * u, top: hang / 2 + hang * tien - 5 * u, width: 100 * u, height: 10 * u, borderRadius: 5 * u, backgroundColor: O.white, boxShadow: `0 0 ${20 * u}px ${O.hero}`}}/>
          {ms.map((m, i) => {
            const on = f >= t0(i); const q = lo(f, fps, t0(i), SN);
            return <div key={i} style={{position: 'absolute', top: i * hang, height: hang, left: 0, right: 0, display: 'flex', alignItems: 'center'}}>
              <div style={{width: x0 * 2, display: 'flex', justifyContent: 'flex-start'}}><div style={{marginLeft: x0 + 30 * u}}>{nhanVach(i, on)}</div></div>
              <div style={{...the(u, 22), marginLeft: 50 * u, width: tw - 60 * u, padding: `${18 * u}px ${26 * u}px`, borderLeft: `${6 * u}px solid ${on ? O.hero : 'transparent'}`,
                opacity: noi(q, [0, 1], [0.15, 1]), transform: `translateX(${(1 - q) * 60 * u}px)`}}>
                <div style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.12, color: O.white}}><Dong l={ngat(m.chu, px, tw - 120 * u, F, 800)}/></div></div>
            </div>;
          })}
        </div>
      </Dat></Stage>
    );
  }
  const slot = bx.w / n; const cw = slot * 0.92;
  const px = vuaNhieu(ms.map((m) => m.chu), {maxW: cw - 40 * u, max: (nho ? 34 : 66) * u, min: 16 * u, font: F, weight: 800, dong: nho ? 3 : 4});
  const yR = (nho ? 70 : 130) * u;
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{position: 'relative', width: bx.w, height: yR + ray + 40 * u + px * (nho ? 3.6 : 4.8) + 40 * u, ...(nho ? {...the(u, 24), padding: 0, width: bx.w + 30 * u} : {})}}>
        <div style={{position: 'absolute', left: slot / 2, width: slot * (n - 1), top: yR, height: ray, borderRadius: ray, backgroundColor: O.panel2, transform: `scaleX(${noi(f, [0, 10], [0, 1])})`, transformOrigin: 'left'}}/>
        <div style={{position: 'absolute', left: slot / 2, width: slot * tien, top: yR, height: ray, borderRadius: ray, background: `linear-gradient(90deg, ${O.hero}, ${O.accent})`, boxShadow: `0 0 ${24 * u}px ${O.hero}77`}}/>
        <div style={{position: 'absolute', left: slot / 2 + slot * tien - 5 * u, top: yR - 34 * u, width: 10 * u, height: ray + 60 * u, borderRadius: 5 * u, backgroundColor: O.white, boxShadow: `0 0 ${20 * u}px ${O.hero}`}}>
          <div style={{position: 'absolute', left: -12 * u, top: -16 * u, width: 0, height: 0, borderLeft: `${17 * u}px solid transparent`, borderRight: `${17 * u}px solid transparent`, borderTop: `${20 * u}px solid ${O.white}`}}/></div>
        {ms.map((m, i) => {
          const on = f >= t0(i); const q = lo(f, fps, t0(i), SN);
          return <React.Fragment key={i}>
            <div style={{position: 'absolute', left: slot * (i + 0.5), top: yR - (nho ? 56 : 96) * u, transform: 'translateX(-50%)'}}>{nhanVach(i, on)}</div>
            <div style={{position: 'absolute', left: slot * (i + 0.5) - 3 * u, top: yR - 12 * u, width: 6 * u, height: ray + 24 * u, backgroundColor: on ? O.hero : 'rgba(255,255,255,.25)'}}/>
            <div style={{position: 'absolute', left: slot * i + (slot - cw) / 2, width: cw, top: yR + ray + 30 * u, display: 'flex', justifyContent: 'center',
              opacity: noi(q, [0, 1], [0, 1]), transform: `perspective(${900 * u}px) rotateX(${(1 - q) * 70}deg)`, transformOrigin: 'center top'}}>
              <div style={{...(nho ? {} : the(u, 20)), padding: nho ? 0 : `${16 * u}px ${18 * u}px`, borderTop: nho ? undefined : `${5 * u}px solid ${O.hero}`, fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.12, color: O.white, textAlign: 'center'}}>
                <Dong l={ngat(m.chu, px, cw - 40 * u, F, 800)}/></div>
            </div>
          </React.Fragment>;
        })}
      </div>
    </Dat></Stage>
  );
};

// bieu-do-cot: cột đèn LED từng nấc như đồng hồ mức âm, sáng dần từ đáy; nấc trên cùng cột cao nhất đỏ cam; số nghiêng chạy
export const MeterBars: React.FC<{td?: string; dv?: string; cot?: {nhan: string; v: number}[]; nho?: boolean}> = ({td = '', dv = '', cot = [], nho}) => {
  const b = useBo(); const {u, f, fps} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, cot.length);
  const tt = td ? vua(HOA(td), {maxW: bx.w, max: (nho ? 40 : 84) * u, min: 24 * u, font: F, dong: 2, ls: -0.03}) : null;
  const tH = tt ? tt.lines.length * tt.px * 1.04 + 28 * u : 0;
  const nhPx = vuaNhieu(cot.map((c) => HOA(c.nhan)), {maxW: (bx.w / n) * 0.9, max: (nho ? 24 : 38) * u, min: 14 * u, font: F, weight: 800, dong: 2});
  const fmt0 = (x: number) => (Number.isInteger(x) ? x.toLocaleString('vi-VN') : x.toFixed(1).replace('.', ','));
  // cỡ số trên cột vừa bề rộng mỗi cột (nhiều cột thì nhỏ lại, không chồng nhau)
  const vPx = vuaNhieu(cot.map((c) => fmt0(c.v) + dv), {maxW: (bx.w / n) * 0.92, max: (nho ? 36 : 66) * u, min: 16 * u, font: F, dong: 1});
  const gH = bx.h - tH - vPx * 1.4 - nhPx * 2.6 - 30 * u;
  const NAC = nho ? 10 : 16; const nacH = gH / NAC;
  const vmax = Math.max(...cot.map((c) => c.v), 1e-9);
  const slot = bx.w / n; const bw = Math.min(slot * 0.5, 200 * u);
  const fmt = (x: number, ref: number) => (Number.isInteger(ref) ? Math.round(x).toLocaleString('vi-VN') : x.toFixed(1).replace('.', ','));
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{width: bx.w, display: 'flex', flexDirection: 'column', alignItems: 'center', ...(nho ? {...the(u, 24), padding: 22 * u, width: bx.w + 44 * u} : {})}}>
        {tt && <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tt.px, lineHeight: 1.02, color: O.white, textAlign: 'center', textShadow: bongCung(u), marginBottom: 28 * u}}><Dong l={tt.lines}/></div>}
        <div style={{display: 'flex', width: bx.w, alignItems: 'flex-end'}}>
          {cot.map((c, i) => {
            const q = lo(f, fps, 6 + i * 6, {damping: 20, stiffness: 60, mass: 1});
            const can = Math.max(1, Math.round((c.v / vmax) * NAC)); const sang = can * q;
            const cao = c.v === vmax;
            return <div key={i} style={{width: slot, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
              <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: vPx, lineHeight: 1, color: cao ? O.hero : O.white, marginBottom: 12 * u, opacity: q, textShadow: bongCung(u), whiteSpace: 'nowrap'}}>{fmt(c.v * q, c.v)}{dv}</div>
              <div style={{display: 'flex', flexDirection: 'column-reverse', gap: nacH * 0.22, height: gH}}>
                {Array.from({length: NAC}, (_, k) => {
                  const on = k < sang; const dinh = cao && k >= can - 2 && k < can;
                  return <div key={k} style={{width: bw, height: nacH * 0.78, borderRadius: 6 * u, backgroundColor: on ? (dinh ? O.accent : k % 2 ? O.hero : O.heroBright) : 'rgba(255,255,255,.06)',
                    boxShadow: on ? `0 0 ${16 * u}px ${dinh ? O.accent : O.hero}88` : 'none', opacity: k < can ? 1 : 0.6}}/>;
                })}
              </div>
              <div style={{fontFamily: F, fontWeight: 800, fontSize: nhPx, lineHeight: 1.15, color: O.white, textAlign: 'center', marginTop: 16 * u}}><Dong l={ngat(HOA(c.nhan), nhPx, slot * 0.9, F, 800)}/></div>
            </div>;
          })}
        </div>
      </div>
    </Dat></Stage>
  );
};

// buoc: tấm cam hình bình hành chứa số bước khổng lồ trượt vào có quán tính; tiêu đề nghiêng + dòng phụ có gạch chạy
export const StepSlab: React.FC<{so?: string; td?: string; phu?: string; nho?: boolean}> = ({so = '1', td = '', phu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const cot = doc && !nho;
  const sh = (nho ? 170 : cot ? 360 : 400) * u;
  const so2 = vua(HOA(so), {maxW: sh * 1.3, max: sh * 0.72, min: 60 * u, font: F, dong: 1}).px;
  const tW = nho ? (doc ? 0.5 : 0.36) * W : cot ? 0.84 * W : 0.44 * W;
  const tt = vua(HOA(td), {maxW: tW, max: (nho ? 54 : 104) * u, min: 30 * u, font: F, dong: 3, ls: -0.03});
  const tp = phu ? vua(HOA(phu), {maxW: tW, max: (nho ? 26 : 40) * u, min: 18 * u, font: F, weight: 800, dong: 2, ls: 0.05}) : null;
  const p = lo(f, fps, 0, {damping: 14, stiffness: 110, mass: 1});
  const q = lo(f, fps, 8, SM);
  return (
    <Stage><Dat vi={ViTri(nho)}>
      <div style={{display: 'flex', flexDirection: cot ? 'column' : 'row', alignItems: 'center', gap: (nho ? 30 : 60) * u, ...(nho ? {...the(u, 26), padding: `${18 * u}px ${36 * u}px`} : {})}}>
        <div style={{height: sh, padding: `0 ${sh * 0.22}px`, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: CAM, border: `${5 * u}px solid rgba(255,255,255,.55)`,
          boxShadow: `0 0 ${50 * u}px ${O.hero}88, 0 ${30 * u}px ${60 * u}px rgba(0,0,0,.6)`, transform: `translateX(${(1 - p) * -500 * u}px) skewX(${-12 - (1 - p) * 20}deg)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
          <div style={{fontFamily: F, fontWeight: 800, fontSize: sh * 0.11, letterSpacing: '0.2em', color: O.black, opacity: 0.75}}>BƯỚC</div>
          <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: so2, lineHeight: 0.9, color: O.black, letterSpacing: '-0.04em', paddingRight: so2 * 0.06}}>{HOA(so)}</div>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: cot ? 'center' : 'flex-start', opacity: q, transform: `translateX(${(1 - q) * 80 * u}px)`}}>
          <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tt.px, lineHeight: 1, letterSpacing: '-0.03em', color: O.white, textShadow: bongCung(u), textAlign: cot ? 'center' : 'left', paddingRight: 12 * u}}><Dong l={tt.lines}/></div>
          {tp && <div style={{marginTop: 18 * u, fontFamily: F, fontWeight: 800, fontSize: tp.px, letterSpacing: '0.05em', color: O.hero, lineHeight: 1.2, textAlign: cot ? 'center' : 'left'}}><Dong l={tp.lines}/></div>}
          <div style={{marginTop: 18 * u, width: (nho ? 120 : 260) * u * q, height: 10 * u, borderRadius: 10 * u, background: `linear-gradient(90deg, ${O.hero}, ${O.accent})`}}/>
        </div>
      </div>
    </Dat></Stage>
  );
};

// so-sanh (bản gọn khi đang chiếu cảnh quay màn hình): hai hàng viên — trái xám ✕, phải cam ✓, mũi tên giữa
export const VersusStrip: React.FC<{lt?: string; lm?: string[]; rt?: string; rm?: string[]}> = ({lt = '', lm = [], rt = '', rm = []}) => {
  const b = useBo(); const {u, f, fps} = b; const bx = hop(b, true);
  const cw = (bx.w - 90 * u) / 2;
  const px = vuaNhieu([...lm, ...rm], {maxW: cw - 110 * u, max: 36 * u, min: 16 * u, font: F, weight: 800, dong: 2});
  const tpx = vuaNhieu([lt, rt].map(HOA), {maxW: cw - 40 * u, max: 46 * u, min: 18 * u, font: F, dong: 1});
  const ben = (phai: boolean) => {
    const q = lo(f, fps, phai ? 10 : 0, SN); const ms = phai ? rm : lm;
    return <div style={{width: cw, borderRadius: 26 * u, padding: `${16 * u}px ${20 * u}px`, background: phai ? 'rgba(30,26,18,.96)' : 'rgba(23,32,42,.94)', border: `${3 * u}px solid ${phai ? O.hero : 'rgba(255,255,255,.15)'}`,
      boxShadow: phai ? `0 0 ${30 * u}px ${O.hero}55` : `0 ${20 * u}px ${40 * u}px rgba(0,0,0,.5)`, backdropFilter: 'blur(6px)', transform: `perspective(${900 * u}px) rotateY(${(1 - q) * (phai ? -70 : 70)}deg)`, opacity: q}}>
      <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: tpx, color: phai ? O.hero : O.muted, marginBottom: 8 * u}}>{HOA(phai ? rt : lt)}</div>
      {ms.map((m, i) => <div key={i} style={{display: 'flex', alignItems: 'center', gap: 12 * u, marginTop: 6 * u}}>
        <span style={{fontFamily: F, fontWeight: 900, fontSize: px, color: phai ? O.hero : O.accent, width: px}}>{phai ? '✓' : '✕'}</span>
        <span style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.15, color: phai ? O.white : 'rgba(245,245,242,.7)'}}><Dong l={ngat(m, px, cw - 110 * u, F, 800)}/></span></div>)}
    </div>;
  };
  return (
    <Stage><Dat vi="tren">
      <div style={{display: 'flex', alignItems: 'center', gap: 20 * u}}>
        {ben(false)}
        <div style={{fontFamily: F, fontWeight: 900, fontSize: 50 * u, color: O.hero, opacity: noi(f, [6, 12], [0, 1])}}>→</div>
        {ben(true)}
      </div>
    </Dat></Stage>
  );
};

// ---- NumberChip (so-lon-nhan, dem-so khi trên B-roll): thẻ tối gọn, số lớn nghiêng cam bên trái, nhãn cam + dòng phụ bên phải
export const NumberChip: React.FC<{so?: string; tu?: number; den?: number; le?: number; dv?: string; nhan?: string; phu?: string}> = ({so, tu = 0, den, le = 0, dv = '', nhan = '', phu = ''}) => {
  const b = useBo(); const {u, f, fps} = b; const bx = hop(b, true);
  const q = lo(f, fps, 0, SN);
  // số: đếm lên nếu có den, không thì hiện chuỗi so
  const p = lo(f, fps, 4, {damping: 28, stiffness: 70, mass: 0.8});
  const giaTri = den != null ? (tu + (den - tu) * p).toFixed(le).replace('.', ',') + dv : String(so ?? '');
  const chuSo = den != null ? den.toFixed(le).replace('.', ',') + dv : String(so ?? '');
  const soPx = vua(chuSo, {maxW: bx.w * 0.42, max: 128 * u, min: 60 * u, font: F, dong: 1}).px;
  const wSo = doChu(chuSo, soPx, F, 900) + 20 * u;
  const phaiW = Math.max(240 * u, bx.w - wSo - 110 * u);
  const nhanFit = nhan ? vua(HOA(nhan), {maxW: phaiW - 40 * u, max: 38 * u, min: 34 * u, font: F, weight: 800, dong: 2}) : null;
  const phuFit = phu ? vua(HOA(phu), {maxW: phaiW, max: 44 * u, min: 34 * u, font: F, weight: 800, dong: 2}) : null;
  return (
    <Stage><Dat vi="tren">
      <div style={{...the(u, 26), background: 'rgba(14,20,27,.94)', display: 'flex', alignItems: 'center', gap: 34 * u, padding: `${22 * u}px ${36 * u}px ${22 * u}px ${30 * u}px`, borderLeft: `${12 * u}px solid ${O.hero}`,
        transform: `perspective(${1000 * u}px) rotateX(${(1 - q) * 60}deg) translateY(${(1 - q) * -40 * u}px)`, transformOrigin: '50% 0', opacity: q}}>
        <div style={{fontFamily: F, fontWeight: 900, fontStyle: 'italic', fontSize: soPx, lineHeight: 1, color: O.hero, whiteSpace: 'nowrap', minWidth: wSo, fontVariantNumeric: 'tabular-nums', textShadow: `${5 * u}px ${6 * u}px 0 rgba(0,0,0,.5)`}}>{giaTri}</div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 12 * u, maxWidth: phaiW}}>
          {nhanFit ? <Nhan u={u} px={nhanFit.px / u} style={{lineHeight: 1.1, flexDirection: 'column', opacity: noi(f, [6, 12], [0, 1])}}><Dong l={nhanFit.lines}/></Nhan> : null}
          {phuFit ? <div style={{fontFamily: F, fontWeight: 800, fontSize: phuFit.px, lineHeight: 1.12, color: O.white, opacity: noi(f, [9, 16], [0, 1]), transform: `translateX(${noi(f, [9, 16], [30, 0]) * u}px)`}}><Dong l={phuFit.lines}/></div> : null}
          <div style={{height: 8 * u, borderRadius: 8 * u, width: `${noi(f, [8, 22], [0, 100])}%`, background: `linear-gradient(90deg, ${O.hero}, ${O.accent})`}}/>
        </div>
      </div>
    </Dat></Stage>
  );
};

export const MOI: Record<string, React.FC<any>> = {
  AppIconTap, KineticQuote, KeycapStamp, ProfileChip, CursorPoint, ChatBubble, PushBanner, PromptBox, IconPop, AppWindowShot, GiantItalic, TwoTierSlash,
  TaskQueue, PhoneChecklist, FolderTags, CommandRouter, ScrubberTimeline, MeterBars, StepSlab, VersusStrip, NumberChip,
};
