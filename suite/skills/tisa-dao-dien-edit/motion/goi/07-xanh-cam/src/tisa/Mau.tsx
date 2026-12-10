// Các mẫu TISA mới của bộ Xanh–Cam (Mẫu 01): nền xanh đêm, kính mờ bo tròn viền mảnh, nhấn xanh ngọc #28C7F4 và cam #FF7047,
// chữ Be Vietnam Pro ExtraBold khít, chữ bật từng từ, chấm sáng phát quang. Ngôn ngữ "giao diện ứng dụng" hiện đại:
// ô tìm kiếm, ô soạn tin, thông báo đẩy, công tắc, vòng tiến độ… Mỗi kiểu một hình dạng riêng, vào bằng chuyển động 3D mượt.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {MeshBackground, PolishLayers} from '../components/Shared';
import {theme} from '../theme';
import {Dat, doChu, hop, lo, moc, ngat, noi, ra, useBo, vua, vuaNhieu} from './kit';

const C = theme.colors;
const F = "'Be Vietnam Pro', Arial, sans-serif";
const XANH = `linear-gradient(135deg, ${C.cyanSoft} 0%, ${C.cyan} 45%, #1590BD 100%)`;
const CAM = `linear-gradient(135deg, ${C.orangeSoft} 0%, ${C.orange} 50%, #E2502A 100%)`;
const HOA = (s: unknown) => String(s ?? '').toUpperCase();
const LS = -0.035; // khít chữ như WordLine gốc
const S = {damping: 22, stiffness: 95, mass: 1}; // spring.smooth
const N = {damping: 15, stiffness: 170, mass: 0.65}; // spring.snappy
const B = {damping: 12, stiffness: 165, mass: 0.7}; // spring.bouncy
const Dong: React.FC<{l: string[]}> = ({l}) => <>{l.map((x, i) => <div key={i}>{x}</div>)}</>;

// kính mờ của bộ: bo tròn lớn, viền trắng mảnh, ánh màu nhấn chéo góc
const kinh = (u: number, r = 34, mau: string = C.cyan): React.CSSProperties => ({
  position: 'relative', overflow: 'hidden', borderRadius: r * u, border: `${1.5 * u}px solid ${C.line}`, background: C.surface,
  boxShadow: `0 ${34 * u}px ${90 * u}px rgba(0,0,0,0.44), 0 0 ${70 * u}px ${mau}22`, backdropFilter: `blur(${28 * u}px)`,
});
const Anh: React.FC<{mau?: string}> = ({mau = C.cyan}) => <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: `linear-gradient(135deg, ${mau}1F, transparent 48%)`}}/>;
const Cham: React.FC<{u: number; mau?: string; co?: number}> = ({u, mau = C.cyan, co = 12}) =>
  <span style={{display: 'inline-block', flexShrink: 0, width: co * u, height: co * u, borderRadius: 99, background: mau, boxShadow: `0 0 ${22 * u}px ${mau}CC`}}/>;

// chữ bật từng từ (chữ ký của bộ): mỗi từ lò xo lên + phóng nhẹ; tô màu nhấn các từ trong `nhan`
const Tu: React.FC<{l: string[]; px: number; tre?: number; buoc?: number; mau?: string; nhan?: Set<number> | 'het'; mauNhan?: string; w?: number; giua?: boolean; lh?: number}> =
  ({l, px, tre = 0, buoc = 3, mau = C.white, nhan, mauNhan = C.cyan, w = 800, giua, lh = 1.08}) => {
    const {f, fps} = useBo(); let k = 0;
    return <div style={{fontFamily: F, fontWeight: w, fontSize: px, lineHeight: lh, letterSpacing: `${LS}em`, textAlign: giua ? 'center' : 'left'}}>
      {l.map((d, i) => <div key={i}>{d.split(' ').map((t, j) => {
        const idx = k++; const q = lo(f, fps, tre + idx * buoc, N);
        const hot = nhan === 'het' || (nhan instanceof Set && nhan.has(idx));
        return <span key={j} style={{display: 'inline-block', marginRight: '0.24em', color: hot ? mauNhan : mau, opacity: q,
          transform: `translateY(${(1 - q) * 0.4 * px}px) scale(${0.92 + 0.08 * q})`}}>{t}</span>;
      })}</div>)}
    </div>;
  };
// chỉ số các từ cuối (n từ) trong danh sách dòng
const cuoi = (l: string[], n = 2) => { const tong = l.join(' ').split(' ').length; return new Set(Array.from({length: Math.min(n, tong)}, (_, i) => tong - 1 - i)); };

const Canh: React.FC<{trong?: boolean; children: React.ReactNode}> = ({trong, children}) => {
  const b = useBo(); const o = ra(b);
  return (
    <AbsoluteFill style={{background: 'transparent', fontFamily: F, color: C.white}}>
      {!trong && <MeshBackground chapter={false}/>}
      <AbsoluteFill style={{opacity: o, transform: `translateY(${(1 - o) * -30 * b.u}px) scale(${1 + (1 - o) * 0.03})`}}>{children}</AbsoluteFill>
      {!trong && <PolishLayers/>}
    </AbsoluteFill>
  );
};

// ================= LỚP PHỦ =================

// trich-dan: thẻ kính chữ giữa, huy hiệu tròn cam chứa dấu ngoặc kép đè mép trên; thẻ dựng đứng từ mặt phẳng (rotateX)
export const QuoteGlass: React.FC<{d1?: string; d2?: string; nho?: boolean}> = ({d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.74 : 0.46) * W;
  const t1 = d1 && d2 ? vua(d1, {maxW, max: 58 * u, min: 30 * u, font: F, weight: 800, dong: 2, ls: LS}) : null;
  const t2 = vua(d2 || d1, {maxW, max: 86 * u, min: 40 * u, font: F, weight: 800, dong: 3, ls: LS});
  const p = lo(f, fps, 0, S);
  const hh = lo(f, fps, 8, B);
  const gach = noi(f, [20, 34], [0, 1], theme.ease.out);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1600 * u, paddingTop: 60 * u}}>
        <div style={{transformOrigin: 'center bottom', transform: `rotateX(${(1 - p) * 72}deg)`, opacity: noi(p, [0, 0.25], [0, 1]), position: 'relative'}}>
          <div style={{...kinh(u, 38, C.orange), padding: `${82 * u}px ${60 * u}px ${46 * u}px`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <Anh mau={C.orange}/>
            {t1 && <div style={{marginBottom: 10 * u}}><Tu l={t1.lines} px={t1.px} tre={10} giua mau={C.textDim}/></div>}
            <Tu l={t2.lines} px={t2.px} tre={t1 ? 16 : 10} giua nhan="het" mauNhan={C.white}/>
            <div style={{display: 'flex', alignItems: 'center', gap: 14 * u, marginTop: 30 * u}}>
              <div style={{width: 120 * u * gach, height: 6 * u, borderRadius: 99, background: C.orange, boxShadow: `0 0 ${24 * u}px ${C.orange}88`}}/>
            </div>
          </div>
          <div style={{position: 'absolute', left: '50%', top: -56 * u, width: 112 * u, height: 112 * u, marginLeft: -56 * u, borderRadius: '50%', background: CAM,
            boxShadow: `0 ${16 * u}px ${40 * u}px rgba(0,0,0,.45), 0 0 ${40 * u}px ${C.orange}77`, display: 'grid', placeItems: 'center',
            transform: `scale(${hh}) rotate(${(1 - hh) * -90}deg)`}}>
            <div style={{fontFamily: F, fontWeight: 800, fontSize: 120 * u, lineHeight: 1, color: C.white, marginTop: 52 * u}}>“</div>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// tu-khoa: ô tìm kiếm kính: kính lúp xanh, vệt quét xanh chạy qua làm hiện chữ rồi nằm lại như vùng chữ đang chọn
export const KeywordScan: React.FC<{chu?: string; icon?: string; nho?: boolean}> = ({chu = '', icon, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const o = 76 * u;
  const t = vua(chu, {maxW: (doc ? 0.66 : 0.42) * W, max: 84 * u, min: 38 * u, font: F, weight: 800, dong: 2, ls: LS});
  const tw = Math.max(...t.lines.map((l) => doChu(l, t.px, F, 800, LS)));
  const p = lo(f, fps, 0, S);
  const quet = noi(f, [8, 26], [0, 1], theme.ease.inOut);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1600 * u}}>
        <div style={{...kinh(u, 30), display: 'flex', alignItems: 'center', gap: 28 * u, padding: `${24 * u}px ${44 * u}px ${24 * u}px ${30 * u}px`,
          transformOrigin: 'left center', transform: `rotateY(${(1 - p) * -55}deg) scaleX(${0.7 + 0.3 * p})`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <Anh/>
          <div style={{width: o, height: o, borderRadius: 22 * u, background: `${C.cyan}1C`, border: `${1.5 * u}px solid ${C.cyan}55`, display: 'grid', placeItems: 'center', flexShrink: 0}}>
            {icon ? <img src={icon} style={{width: o * 0.66, height: o * 0.66, objectFit: 'contain'}}/>
              : <svg width={o * 0.56} height={o * 0.56} viewBox="0 0 40 40"><circle cx="17" cy="17" r="11" fill="none" stroke={C.cyan} strokeWidth="4.5"/><path d="M25 25 L35 35" stroke={C.cyan} strokeWidth="5" strokeLinecap="round"/></svg>}
          </div>
          <div style={{position: 'relative', width: tw}}>
            <div style={{position: 'absolute', left: -12 * u, top: -6 * u, bottom: -6 * u, width: `calc(${quet * 100}% + ${24 * u}px)`, borderRadius: 14 * u, background: `${C.cyan}26`}}/>
            {quet > 0 && quet < 1 && <div style={{position: 'absolute', top: -14 * u, bottom: -14 * u, left: `${quet * 100}%`, width: 5 * u, borderRadius: 9, background: C.cyan, boxShadow: `0 0 ${26 * u}px ${C.cyan}`}}/>}
            <div style={{position: 'relative', fontFamily: F, fontWeight: 800, fontSize: t.px, lineHeight: 1.1, letterSpacing: `${LS}em`, color: C.white, clipPath: `inset(-20% ${(1 - quet) * 100}% -20% 0)`}}><Dong l={t.lines}/></div>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// the-icon: ô ứng dụng bo cong xanh lật 180° (rotateX) rồi chữ hai tầng bật từng từ bên phải
export const IconTile: React.FC<{icon?: string; d1?: string; d2?: string; nho?: boolean}> = ({icon, d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const o = 176 * u;
  const maxW = (doc ? 0.84 : 0.52) * W - o - 40 * u;
  const t2 = vua(d2 || d1, {maxW: maxW - 72 * u, max: 84 * u, min: 38 * u, font: F, weight: 800, dong: 2, ls: LS});
  const t1 = d1 && d2 ? vua(HOA(d1), {maxW: maxW - 130 * u, max: 38 * u, min: 22 * u, font: F, weight: 700, dong: 2, ls: 0.12}) : null;
  const p = lo(f, fps, 0, {damping: 16, stiffness: 90, mass: 1});
  const chuCai = String(d2 || d1).trim().slice(0, 1).toUpperCase() || '•';
  const troi = Math.sin(f / 14) * 5 * u;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', alignItems: 'center', gap: 40 * u, perspective: 1400 * u}}>
        <div style={{width: o, height: o, borderRadius: 48 * u, background: XANH, flexShrink: 0, display: 'grid', placeItems: 'center', position: 'relative', overflow: 'hidden',
          boxShadow: `0 ${24 * u}px ${60 * u}px rgba(0,0,0,.45), 0 0 ${60 * u}px ${C.cyan}66, inset 0 ${4 * u}px 0 rgba(255,255,255,.35)`,
          transform: `translateY(${troi}px) rotateX(${(1 - p) * 180}deg) scale(${0.6 + 0.4 * p})`}}>
          <div style={{position: 'absolute', left: '-20%', top: '-55%', width: '140%', height: '90%', borderRadius: '50%', background: 'rgba(255,255,255,.18)'}}/>
          {icon ? <img src={icon} style={{width: o * 0.58, height: o * 0.58, objectFit: 'contain', position: 'relative'}}/>
            : <div style={{fontFamily: F, fontWeight: 800, fontSize: o * 0.5, color: C.ink, position: 'relative'}}>{chuCai}</div>}
        </div>
        <div style={{...kinh(u, 30), padding: `${24 * u}px ${36 * u}px`, clipPath: `inset(0 ${(1 - lo(f, fps, 6, S)) * 100}% 0 0 round ${30 * u}px)`}}>
          <Anh/>
          {t1 && <div style={{display: 'flex', alignItems: 'center', gap: 16 * u, marginBottom: 12 * u, position: 'relative'}}>
            <div style={{width: 40 * u, height: 5 * u, borderRadius: 99, background: C.orange, flexShrink: 0}}/>
            <div style={{fontFamily: F, fontWeight: 700, fontSize: t1.px, letterSpacing: '0.12em', color: C.white, opacity: 0.82, lineHeight: 1.2}}><Dong l={t1.lines}/></div>
          </div>}
          <div style={{position: 'relative'}}><Tu l={t2.lines} px={t2.px} tre={12} nhan={cuoi(t2.lines, 1)}/></div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// go-chu: ô soạn tin kính: chữ gõ từng ký tự với con trỏ xanh, nút gửi tròn cam bật sáng khi gõ xong
export const ChatComposer: React.FC<{chu?: string; nho?: boolean}> = ({chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.66 : 0.42) * W;
  const t = vua(chu, {maxW, max: 54 * u, min: 28 * u, font: F, weight: 600, dong: 4});
  const tong = t.lines.join(' ').length;
  const het = 10 + Math.max(12, Math.min(tong * 1.3, b.D * 0.55));
  const n = Math.floor(noi(f, [10, het], [0, tong]));
  const w = Math.max(...t.lines.map((l) => doChu(l, t.px, F, 600))) + 20 * u;
  const p = lo(f, fps, 0, S);
  const gui = lo(f, fps, het + 2, B);
  const song = noi(f, [het + 2, het + 20], [0, 1]);
  let con = n; let daDat = false;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1500 * u}}>
        <div style={{...kinh(u, 32), padding: 18 * u, display: 'flex', alignItems: 'flex-end', gap: 18 * u, transformOrigin: 'center bottom',
          transform: `rotateX(${(1 - p) * 40}deg) translateY(${(1 - p) * 60 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <Anh/>
          <div style={{borderRadius: 24 * u, background: 'rgba(255,255,255,.05)', border: `${1.5 * u}px solid ${C.line}`, padding: `${22 * u}px ${28 * u}px`, position: 'relative'}}>
            <div style={{width: w, fontFamily: F, fontWeight: 600, fontSize: t.px, lineHeight: 1.32, color: C.white}}>
              {t.lines.map((l, i) => {
                const k = Math.max(0, Math.min(l.length, con));
                const troDay = !daDat && (con <= l.length || i === t.lines.length - 1);
                if (troDay) daDat = true;
                con -= l.length + 1;
                return <div key={i} style={{minHeight: t.px * 1.32, whiteSpace: 'pre'}}>{l.slice(0, k)}
                  {troDay && (Math.floor(f / 8) % 2 === 0 || n < tong) && <span style={{display: 'inline-block', width: 4 * u, height: t.px * 1.05, background: C.cyan, verticalAlign: 'text-bottom', marginLeft: 3 * u, boxShadow: `0 0 ${12 * u}px ${C.cyan}`}}/>}</div>;
              })}
            </div>
          </div>
          <div style={{position: 'relative', width: 86 * u, height: 86 * u, flexShrink: 0}}>
            {song > 0 && song < 1 && <div style={{position: 'absolute', inset: 0, borderRadius: '50%', border: `${4 * u}px solid ${C.orange}`, transform: `scale(${1 + song})`, opacity: 1 - song}}/>}
            <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: n >= tong ? CAM : 'rgba(255,255,255,.08)', display: 'grid', placeItems: 'center',
              transform: `scale(${n >= tong ? 0.85 + 0.15 * gui : 0.85})`, boxShadow: n >= tong ? `0 0 ${34 * u}px ${C.orange}99` : 'none'}}>
              <svg width={40 * u} height={40 * u} viewBox="0 0 40 40"><path d="M20 33 L20 8 M9 18 L20 7 L31 18" fill="none" stroke={n >= tong ? C.white : C.textDim} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// ten-chuc-danh: thẻ hồ sơ kính ở góc dưới trái: vòng ảnh đại diện xanh–cam xoay, chữ cái đầu, dấu xác minh xanh
export const ProfileCard: React.FC<{ten?: string; cd?: string; nho?: boolean}> = ({ten = '', cd = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const av = 128 * u;
  const maxW = (doc ? 0.8 : 0.4) * W - av - 120 * u;
  const tt = vua(ten, {maxW, max: 66 * u, min: 34 * u, font: F, weight: 800, dong: 1, ls: LS});
  const tc = vua(cd, {maxW: maxW + 50 * u, max: 32 * u, min: 22 * u, font: F, weight: 600, dong: 2});
  const ky = ten.trim().split(/\s+/).filter(Boolean).map((x) => x[0]).join('').slice(-2).toUpperCase() || '•';
  const p = lo(f, fps, 0, S);
  const q = lo(f, fps, 6, B);
  const xm = lo(f, fps, 16, B);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'duoi-trai'}>
      <div style={{perspective: 1500 * u}}>
        <div style={{...kinh(u, 40), display: 'flex', alignItems: 'center', gap: 28 * u, padding: `${22 * u}px ${44 * u}px ${22 * u}px ${22 * u}px`,
          transformOrigin: 'left center', transform: `rotateY(${(1 - p) * 70}deg) translateX(${(1 - p) * -80 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <Anh/>
          <div style={{width: av, height: av, borderRadius: '50%', flexShrink: 0, position: 'relative', transform: `scale(${q})`}}>
            <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `conic-gradient(${C.cyan}, ${C.orange}, ${C.cyan})`, transform: `rotate(${f * 3}deg)`}}/>
            <div style={{position: 'absolute', inset: 7 * u, borderRadius: '50%', background: C.bgAlt, display: 'grid', placeItems: 'center', fontFamily: F, fontWeight: 800, fontSize: av * 0.36, color: C.white}}>{ky}</div>
          </div>
          <div>
            <div style={{display: 'flex', alignItems: 'center', gap: 14 * u}}>
              <div style={{fontFamily: F, fontWeight: 800, fontSize: tt.px, lineHeight: 1.1, letterSpacing: `${LS}em`, color: C.white, whiteSpace: 'nowrap'}}>{tt.lines[0]}</div>
              <svg width={40 * u} height={40 * u} viewBox="0 0 40 40" style={{transform: `scale(${xm})`, flexShrink: 0}}><circle cx="20" cy="20" r="18" fill={C.cyan}/><path d="M11 20 L17.5 26.5 L29 14" fill="none" stroke={C.ink} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            {cd && <div style={{fontFamily: F, fontWeight: 600, fontSize: tc.px, lineHeight: 1.25, color: C.textDim, marginTop: 6 * u, opacity: q}}><Dong l={tc.lines}/></div>}
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// dau-moc: khối cam bo tròn nghiêng đập vào màn (từ phía máy quay), viền vọng nở ra và tia xanh–trắng bắn tứ phía
export const ToastBurst: React.FC<{chu?: string; xoay?: number; nho?: boolean}> = ({chu = '', xoay = -7, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(HOA(chu), {maxW: (doc ? 0.68 : 0.4) * W, max: 104 * u, min: 46 * u, font: F, weight: 800, dong: 2, ls: LS});
  const p = lo(f, fps, 0, {damping: 13, stiffness: 240, mass: 0.85});
  const cham = 6;
  const no = noi(f, [cham, cham + 16], [0, 1], theme.ease.out);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', perspective: 1200 * u, transform: `rotate(${xoay}deg)`}}>
        {no > 0 && no < 1 && Array.from({length: 10}, (_, i) => {
          const a = (i / 10) * Math.PI * 2 + 0.3;
          return <div key={i} style={{position: 'absolute', left: '50%', top: '50%', width: (40 + 60 * no) * u, height: 9 * u, borderRadius: 99, background: i % 2 ? C.cyan : C.white,
            transform: `rotate(${a}rad) translateX(${(160 + 260 * no) * u}px)`, transformOrigin: '0 50%', opacity: 1 - no, boxShadow: `0 0 ${12 * u}px ${C.cyan}`}}/>;
        })}
        {no > 0 && no < 1 && <div style={{position: 'absolute', inset: 0, borderRadius: 34 * u, border: `${5 * u}px solid ${C.orange}`, transform: `scale(${1 + no * 0.45})`, opacity: 1 - no}}/>}
        <div style={{background: CAM, borderRadius: 34 * u, padding: `${28 * u}px ${54 * u}px`, transform: `scale(${1.9 - 0.9 * p}) rotateX(${(1 - p) * -40}deg)`, opacity: noi(p, [0, 0.15], [0, 1]),
          boxShadow: `0 ${26 * u}px ${70 * u}px rgba(0,0,0,.5), 0 0 ${60 * u}px ${C.orange}88, inset 0 ${4 * u}px 0 rgba(255,255,255,.35)`, border: `${3 * u}px solid rgba(255,255,255,.55)`}}>
          <div style={{fontFamily: F, fontWeight: 800, fontSize: t.px, lineHeight: 1.02, letterSpacing: `${LS}em`, color: C.white, textAlign: 'center', textShadow: `0 ${4 * u}px ${14 * u}px rgba(120,30,0,.45)`}}><Dong l={t.lines}/></div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// mui-ten: mũi tên cong xanh tự vẽ nét, đầu mũi có vòng ngắm gợn sóng; nhãn kính
export const PointerCallout: React.FC<{chu?: string; huong?: string; nho?: boolean}> = ({chu = '', huong = 'xuong', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(chu, {maxW: (doc ? 0.66 : 0.34) * W, max: 64 * u, min: 32 * u, font: F, weight: 800, dong: 2, ls: LS});
  const p = lo(f, fps, 0, S);
  const ve = noi(f, [6, 22], [0, 1], theme.ease.out);
  const goc = ({xuong: 0, len: 180, trai: 90, phai: -90} as Record<string, number>)[huong] ?? 0;
  const ngangH = huong === 'trai' || huong === 'phai';
  const vong = (cx: number, cy: number) => <>
    {[0, 1].map((i) => { const s = ((f / 22 + i * 0.5) % 1); return ve > 0.95 && <circle key={i} cx={cx} cy={cy} r={10 + s * 34} fill="none" stroke={C.orange} strokeWidth={4} opacity={1 - s}/>; })}
    {ve > 0.95 && <circle cx={cx} cy={cy} r="9" fill={C.orange}/>}</>;
  // trái/phải: vòng cung nằm ngang vồng lên rồi chúc xuống đích (trái = lật gương), không xoay mũi tên dọc
  const muiTen = ngangH ? (
    <div style={{width: 270 * u, height: 170 * u, display: 'grid', placeItems: 'center'}}>
      <svg width={270 * u} height={170 * u} viewBox="0 0 270 170" style={{transform: huong === 'trai' ? 'scaleX(-1)' : undefined, overflow: 'visible'}}>
        <path d="M10 104 C 70 22, 160 18, 212 84" fill="none" stroke={C.cyan} strokeWidth="11" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} style={{filter: `drop-shadow(0 0 10px ${C.cyan})`}}/>
        {ve > 0.95 && <path d="M186 74 L212 84 L208 57" fill="none" stroke={C.cyan} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"/>}
        {vong(232, 106)}
      </svg>
    </div>
  ) : (
    <div style={{width: 220 * u, height: 250 * u, display: 'grid', placeItems: 'center'}}>
      <svg width={220 * u} height={250 * u} viewBox="0 0 220 250" style={{transform: `rotate(${goc}deg)`, overflow: 'visible'}}>
        <path d="M70 8 C 170 50, 175 150, 112 205" fill="none" stroke={C.cyan} strokeWidth="11" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} style={{filter: `drop-shadow(0 0 10px ${C.cyan})`}}/>
        {ve > 0.95 && <path d="M88 190 L112 207 L122 180" fill="none" stroke={C.cyan} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"/>}
        {[0, 1].map((i) => { const s = ((f / 22 + i * 0.5) % 1); return ve > 0.95 && <circle key={i} cx="112" cy="222" r={10 + s * 34} fill="none" stroke={C.orange} strokeWidth={4} opacity={1 - s}/>; })}
        {ve > 0.95 && <circle cx="112" cy="222" r="9" fill={C.orange}/>}
      </svg>
    </div>
  );
  const nhan = (
    <div style={{...kinh(u, 28), padding: `${22 * u}px ${38 * u}px`, display: 'flex', alignItems: 'center', gap: 18 * u, transform: `perspective(${1200 * u}px) rotateY(${(1 - p) * 60}deg) scale(${0.8 + 0.2 * p})`, opacity: p}}>
      <Anh/><Cham u={u}/>
      <div style={{fontFamily: F, fontWeight: 800, fontSize: t.px, lineHeight: 1.08, letterSpacing: `${LS}em`, color: C.white}}><Dong l={t.lines}/></div>
    </div>
  );
  const truoc = huong === 'len' || huong === 'trai';
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: ngangH ? 'row' : 'column', alignItems: 'center', gap: 6 * u}}>
        {truoc ? <>{muiTen}{nhan}</> : <>{nhan}{muiTen}</>}
      </div>
    </Dat></Canh>
  );
};

// bong-thoai: bong bóng tin nhắn kiểu ứng dụng chat: ba chấm đang gõ rồi nở thành tin; phải = xanh (gửi), trái = kính (nhận)
export const ChatBubble: React.FC<{chu?: string; duoi?: string; nho?: boolean}> = ({chu = '', duoi = 'phai', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const phai = duoi !== 'trai';
  const t = vua(chu, {maxW: (doc ? 0.66 : 0.38) * W, max: 60 * u, min: 30 * u, font: F, weight: 600, dong: 3});
  const w = Math.max(...t.lines.map((l) => doChu(l, t.px, F, 600))) + 2;
  const go = lo(f, fps, 0, B);
  const mo = lo(f, fps, 12, {damping: 14, stiffness: 150, mass: 0.8});
  const r = 44 * u;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', display: 'flex', flexDirection: 'column', alignItems: phai ? 'flex-end' : 'flex-start', perspective: 1200 * u}}>
        {mo < 0.5 && <div style={{position: 'absolute', [phai ? 'right' : 'left']: 0, bottom: 40 * u, ...kinh(u, 30), padding: `${22 * u}px ${30 * u}px`, display: 'flex', gap: 12 * u,
          transform: `scale(${go * (1 - mo * 2)})`, transformOrigin: phai ? 'right bottom' : 'left bottom'} as React.CSSProperties}>
          {[0, 1, 2].map((i) => <div key={i} style={{width: 18 * u, height: 18 * u, borderRadius: 99, background: C.cyanSoft, transform: `translateY(${Math.sin(f / 2.4 - i) * 6 * u}px)`}}/>)}
        </div>}
        <div style={{...(phai ? {background: XANH, boxShadow: `0 ${24 * u}px ${60 * u}px rgba(0,0,0,.4), 0 0 ${50 * u}px ${C.cyan}55`, borderRadius: r, overflow: 'hidden', position: 'relative'} : kinh(u, 44)),
          [phai ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 10 * u, padding: `${28 * u}px ${42 * u}px`,
          transformOrigin: phai ? 'right bottom' : 'left bottom', transform: `scale(${mo}) rotateY(${(1 - mo) * (phai ? -40 : 40)}deg)`, opacity: noi(mo, [0, 0.2], [0, 1])} as React.CSSProperties}>
          {!phai && <Anh/>}
          <div style={{position: 'relative', width: w, fontFamily: F, fontWeight: 600, fontSize: t.px, lineHeight: 1.25, color: phai ? C.ink : C.white}}><Dong l={t.lines}/></div>
        </div>
        <div style={{fontFamily: F, fontWeight: 600, fontSize: 24 * u, color: C.textDim, marginTop: 10 * u, padding: `0 ${14 * u}px`, opacity: noi(f, [24, 32], [0, 1])}}>{phai ? 'Đã gửi' : 'Vừa xong'}</div>
      </div>
    </Dat></Canh>
  );
};

// thong-bao: chồng thẻ thông báo đẩy: thẻ chính trượt từ trên xuống (lật rotateX), hai thẻ mờ xòe ra phía sau tạo chiều sâu
export const PushStack: React.FC<{app?: string; td?: string; nd?: string; icon?: string; nho?: boolean}> = ({app = '', td = '', nd = '', icon, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.84 : 0.42) * W; const o = 92 * u;
  const tw = w - o - 90 * u;
  const tt = vua(td, {maxW: tw, max: 44 * u, min: 28 * u, font: F, weight: 800, dong: 1, ls: LS});
  const tn = vua(nd, {maxW: tw, max: 36 * u, min: 24 * u, font: F, weight: 400, dong: 3});
  const p = lo(f, fps, 0, {damping: 15, stiffness: 120, mass: 0.9});
  const x = lo(f, fps, 8, S);
  const ky = String(app).trim().slice(0, 1).toUpperCase() || '•';
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', width: w, perspective: 1400 * u, paddingBottom: 44 * u}}>
        {[2, 1].map((k) => <div key={k} style={{left: k * 26 * u, right: k * 26 * u, top: 0, bottom: 44 * u, ...kinh(u, 34), position: 'absolute',
          background: 'rgba(19,32,40,.62)', transform: `translateY(${x * k * 20 * u}px)`, opacity: x * (k === 1 ? 0.8 : 0.5)} as React.CSSProperties}/>)}
        <div style={{...kinh(u, 34, C.orange), padding: `${26 * u}px ${30 * u}px`, display: 'flex', gap: 24 * u, alignItems: 'flex-start',
          transformOrigin: 'center top', transform: `translateY(${(1 - p) * -170 * u}px) rotateX(${(1 - p) * 60}deg)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <Anh mau={C.orange}/>
          <div style={{width: o, height: o, borderRadius: 26 * u, background: CAM, display: 'grid', placeItems: 'center', flexShrink: 0, boxShadow: `0 0 ${30 * u}px ${C.orange}66`, position: 'relative'}}>
            {icon ? <img src={icon} style={{width: o * 0.62, height: o * 0.62, objectFit: 'contain'}}/>
              : <div style={{fontFamily: F, fontWeight: 800, fontSize: o * 0.5, color: C.white}}>{ky}</div>}
          </div>
          <div style={{flex: 1, minWidth: 0, position: 'relative'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: F, fontWeight: 700, fontSize: 24 * u, letterSpacing: '0.12em', color: C.textDim, marginBottom: 8 * u}}>
              <span>{HOA(app)}</span><span style={{letterSpacing: 0, fontWeight: 600}}>bây giờ</span></div>
            {td && <div style={{fontFamily: F, fontWeight: 800, fontSize: tt.px, color: C.white, lineHeight: 1.15, letterSpacing: `${LS}em`, marginBottom: 6 * u}}>{tt.lines[0]}</div>}
            <div style={{fontFamily: F, fontWeight: 400, fontSize: tn.px, color: C.white, opacity: 0.86, lineHeight: 1.3}}><Dong l={tn.lines}/></div>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// emoji-noi: quả cầu kính chứa biểu tượng, vành quỹ đạo nghiêng có hai chấm xanh/cam bay vòng; không có icon -> tia chớp
export const IconOrb: React.FC<{icon?: string; co?: number; nho?: boolean}> = ({icon, co = 260, nho}) => {
  const b = useBo(); const {u, f, fps} = b;
  const s = Math.max(170, Math.min(300, co)) * u * (nho ? 0.8 : 1);
  const R = s * 1.38;
  const p = lo(f, fps, 0, B);
  const v = lo(f, fps, 6, S);
  const troi = Math.sin(f / 10) * 9 * u;
  const chamQ = (lech: number, mau: string) => {
    const a = f / 9 + lech; const x = Math.cos(a) * R * 0.78, y = Math.sin(a) * R * 0.78 * 0.3; const z = Math.sin(a);
    return <div style={{position: 'absolute', left: '50%', top: '50%', width: 22 * u, height: 22 * u, marginLeft: -11 * u, marginTop: -11 * u, borderRadius: 99, background: mau,
      boxShadow: `0 0 ${20 * u}px ${mau}`, transform: `translate(${x}px, ${y}px) scale(${0.7 + 0.3 * (z + 1) / 2 * v})`, zIndex: z > 0 ? 3 : 0, opacity: v}}/>;
  };
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', width: R * 1.7, height: R * 1.25, display: 'grid', placeItems: 'center', transform: `translateY(${troi}px)`}}>
        <div style={{position: 'absolute', left: '50%', top: '50%', width: R * 1.56, height: R * 1.56, marginLeft: -R * 0.78, marginTop: -R * 0.78, borderRadius: '50%',
          border: `${3 * u}px solid ${C.cyan}99`, transform: `rotateX(72deg) scale(${v})`, zIndex: 1}}/>
        {chamQ(0, C.cyan)}{chamQ(Math.PI, C.orange)}
        <div style={{width: R, height: R, borderRadius: '50%', position: 'relative', zIndex: 2, display: 'grid', placeItems: 'center',
          background: `radial-gradient(circle at 32% 28%, rgba(131,226,250,.35), rgba(12,22,29,.78) 60%)`, border: `${1.5 * u}px solid rgba(255,255,255,.22)`,
          boxShadow: `0 ${30 * u}px ${70 * u}px rgba(0,0,0,.45), 0 0 ${70 * u}px ${C.cyan}44, inset 0 0 ${40 * u}px ${C.cyan}33`,
          transform: `scale(${p}) rotateY(${(1 - p) * 180}deg)`}}>
          <div style={{position: 'absolute', left: '16%', top: '10%', width: '38%', height: '22%', borderRadius: '50%', background: 'rgba(255,255,255,.22)', transform: 'rotate(-28deg)'}}/>
          {icon ? <img src={icon} style={{width: s * 0.78, height: s * 0.78, objectFit: 'contain', position: 'relative'}}/>
            : <svg width={s * 0.6} height={s * 0.6} viewBox="0 0 60 60"><defs><linearGradient id="seT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.orangeSoft}/><stop offset="1" stopColor={C.orange}/></linearGradient></defs>
              <path d="M34 3 L10 34 L27 34 L22 57 L50 22 L32 22 Z" fill="url(#seT)" stroke="rgba(255,255,255,.6)" strokeWidth="2" strokeLinejoin="round"/></svg>}
        </div>
      </div>
    </Dat></Canh>
  );
};

// the-anh: thẻ phương tiện kính: ảnh bo góc, dòng chú thích có chấm xanh, thanh phát chạy; thẻ xoay phối cảnh về thẳng
export const MediaCard: React.FC<{anh?: string; chu?: string; nho?: boolean}> = ({anh, chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.78 : 0.42) * W * (nho ? 0.8 : 1); const h = w * (doc ? 0.78 : 0.6);
  const t = chu ? vua(chu, {maxW: w - 80 * u, max: 40 * u, min: 24 * u, font: F, weight: 700, dong: 2}) : null;
  const p = lo(f, fps, 0, {damping: 18, stiffness: 85, mass: 1});
  const chay = noi(f, [10, b.D], [0.05, 0.85]);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1800 * u}}>
        <div style={{...kinh(u, 36), padding: 18 * u, transform: `rotateY(${(1 - p) * -38}deg) rotateX(${(1 - p) * 14}deg) translateZ(${(1 - p) * -240 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <Anh/>
          <div style={{width: w, height: h, borderRadius: 26 * u, overflow: 'hidden', position: 'relative', background: C.bgAlt}}>
            {anh ? <img src={anh} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.16 - 0.12 * noi(f, [0, b.D], [0, 1])})`}}/>
              : <>
                <div style={{position: 'absolute', width: '70%', height: '90%', left: '-15%', top: '-20%', borderRadius: '50%', filter: `blur(${30 * u}px)`, background: `${C.cyan}55`}}/>
                <div style={{position: 'absolute', width: '60%', height: '80%', right: '-12%', bottom: '-25%', borderRadius: '50%', filter: `blur(${30 * u}px)`, background: `${C.orange}55`}}/>
                <svg viewBox="0 0 120 90" style={{position: 'absolute', left: '36%', top: '30%', width: '28%', height: '40%'}}>
                  <rect x="4" y="4" width="112" height="82" rx="14" fill="none" stroke={C.white} strokeWidth="5" opacity=".8"/><circle cx="84" cy="28" r="9" fill={C.orange}/>
                  <path d="M14 76 L44 42 L66 64 L80 52 L106 76 Z" fill={C.cyan} opacity=".85"/></svg></>}
          </div>
          {t && <div style={{display: 'flex', alignItems: 'center', gap: 16 * u, padding: `${20 * u}px ${10 * u}px ${8 * u}px`, position: 'relative'}}>
            <Cham u={u} co={14}/>
            <div style={{fontFamily: F, fontWeight: 700, fontSize: t.px, color: C.white, lineHeight: 1.25}}><Dong l={t.lines}/></div>
          </div>}
          <div style={{margin: `${12 * u}px ${10 * u}px ${6 * u}px`, height: 6 * u, borderRadius: 99, background: 'rgba(255,255,255,.12)', position: 'relative', overflow: 'hidden'}}>
            <div style={{width: `${chay * 100}%`, height: '100%', borderRadius: 99, background: C.cyan, boxShadow: `0 0 ${16 * u}px ${C.cyan}`}}/></div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// chu-sau-nguoi: chữ khổng lồ, từng ký tự lật lên (rotateX) so le; dòng 1 trắng đặc, dòng 2 chuyển màu xanh -> cam
export const GiantRise: React.FC<{d1?: string; d2?: string}> = ({d1 = '', d2 = ''}) => {
  const b = useBo(); const {u, f, fps, doc, W, H} = b;
  const ls = (d2 ? [d1, d2] : [d1]).map(HOA).filter(Boolean);
  const maxW = W * (doc ? 0.94 : 0.9);
  const px = Math.min(...ls.map((l) => vua(l, {maxW, max: (doc ? 290 : 330) * u, min: 80 * u, font: F, weight: 800, dong: 1, ls: -0.05}).px));
  let k = 0;
  return (
    <Canh trong>
      <div style={{position: 'absolute', left: 0, width: W, top: H * (doc ? 0.15 : 0.07), display: 'flex', flexDirection: 'column', alignItems: 'center', perspective: 1400 * u}}>
        {ls.map((l, i) => (
          <div key={i} style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1, letterSpacing: '-0.05em', whiteSpace: 'nowrap', display: 'flex',
            filter: `drop-shadow(0 ${10 * u}px ${30 * u}px rgba(0,0,0,.5))`}}>
            {[...l].map((c, j) => {
              const q = lo(f, fps, (k++) * 1.2, {damping: 16, stiffness: 120, mass: 0.9});
              const mau = i === ls.length - 1 && ls.length > 1;
              return <span key={j} style={{display: 'inline-block', whiteSpace: 'pre', transformOrigin: 'center bottom', transform: `translateY(${(1 - q) * 0.5 * px}px) rotateX(${(1 - q) * -95}deg)`, opacity: noi(q, [0, 0.3], [0, 1]),
                ...(mau ? {backgroundImage: `linear-gradient(90deg, ${C.cyan}, ${C.cyanSoft} 45%, ${C.orange})`, backgroundSize: `${l.length * 0.6}em 100%`, backgroundPosition: `${-j * 0.6}em 0`,
                  WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'} : {color: C.white})}}>{c}</span>;
            })}
          </div>
        ))}
      </div>
    </Canh>
  );
};

// nut-cta: nút xanh lớn dựng lên, con trỏ chuột trắng trượt vào bấm: nút lún xuống, gợn sóng lan từ điểm bấm
export const CtaPress: React.FC<{chu?: string; phu?: string; nho?: boolean}> = ({chu = '', phu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(HOA(chu), {maxW: (doc ? 0.6 : 0.36) * W, max: 76 * u, min: 36 * u, font: F, weight: 800, dong: 2, ls: LS});
  const tp = phu ? vua(phu, {maxW: (doc ? 0.7 : 0.42) * W, max: 40 * u, min: 22 * u, font: F, weight: 600, dong: 2}) : null;
  const p = lo(f, fps, 0, S);
  const bam = 26;
  const tro = lo(f, fps, 8, S);
  const lun = f >= bam && f < bam + 8 ? noi(f, [bam, bam + 3, bam + 8], [1, 0.94, 1]) : 1;
  const song = noi(f, [bam, bam + 20], [0, 1]);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', perspective: 1400 * u}}>
        <div style={{position: 'relative', transformOrigin: 'center bottom', transform: `rotateX(${(1 - p) * 70}deg) scale(${lun})`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <div style={{background: XANH, borderRadius: 34 * u, padding: `${30 * u}px ${34 * u}px ${30 * u}px ${54 * u}px`, display: 'flex', alignItems: 'center', gap: 34 * u, position: 'relative', overflow: 'hidden',
            boxShadow: `0 ${f >= bam ? 14 : 26}px ${60 * u}px rgba(0,0,0,.45), 0 0 ${70 * u}px ${C.cyan}77, inset 0 ${4 * u}px 0 rgba(255,255,255,.4)`}}>
            {song > 0 && song < 1 && <div style={{position: 'absolute', right: 70 * u, top: '50%', width: 900 * u, height: 900 * u, marginTop: -450 * u, marginRight: -450 * u, borderRadius: '50%',
              background: 'rgba(255,255,255,.35)', transform: `scale(${song})`, opacity: 1 - song}}/>}
            <div style={{fontFamily: F, fontWeight: 800, fontSize: t.px, lineHeight: 1.04, letterSpacing: `${LS}em`, color: C.ink, position: 'relative'}}><Dong l={t.lines}/></div>
            <div style={{width: 92 * u, height: 92 * u, borderRadius: '50%', background: C.ink, display: 'grid', placeItems: 'center', flexShrink: 0, position: 'relative'}}>
              <svg width={44 * u} height={44 * u} viewBox="0 0 40 40" style={{transform: `translateX(${Math.sin(f / 5) * 3 * u}px)`}}><path d="M8 20 L31 20 M21 10 L32 20 L21 30" fill="none" stroke={C.cyan} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
          </div>
          <svg width={70 * u} height={84 * u} viewBox="0 0 70 84" style={{position: 'absolute', right: 30 * u, bottom: -50 * u, transform: `translate(${(1 - tro) * 160 * u}px, ${(1 - tro) * 140 * u}px) scale(${f >= bam && f < bam + 6 ? 0.88 : 1})`,
            opacity: tro, filter: `drop-shadow(0 ${8 * u}px ${14 * u}px rgba(0,0,0,.5))`}}>
            <path d="M6 4 L6 64 L22 50 L33 76 L45 71 L34 46 L56 46 Z" fill={C.white} stroke={C.ink} strokeWidth="4" strokeLinejoin="round"/></svg>
        </div>
        {tp && <div style={{display: 'flex', alignItems: 'center', gap: 14 * u, marginTop: 34 * u, opacity: lo(f, fps, 14, S)}}>
          <Cham u={u} mau={C.orange}/>
          <div style={{fontFamily: F, fontWeight: 600, fontSize: tp.px, color: C.white, lineHeight: 1.25, textShadow: `0 ${3 * u}px ${12 * u}px rgba(0,0,0,.7)`}}><Dong l={tp.lines}/></div>
        </div>}
      </div>
    </Dat></Canh>
  );
};

// ================= CẢNH BẢNG (toàn màn; nho = gọn phía trên khi đang chiếu cảnh quay màn hình) =================

// the-viec: bảng thẻ việc: mỗi thẻ kính rơi xuống như tấm lật (bản lề trên), số 01 màu nhấn, ô tròn được tích khi nói tới
export const TaskBoard: React.FC<{muc?: string[]; cot?: number; at?: number[]; nho?: boolean; transparent?: boolean}> = ({muc = [], cot, at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const cols = nho ? (n > 3 ? Math.ceil(n / 2) : n) : doc ? (n <= 3 ? 1 : 2) : Math.min(3, cot && cot > 1 ? Math.min(cot, n) : n <= 4 ? 2 : 3);
  const rows = Math.ceil(n / cols); const gap = (nho ? 16 : 30) * u;
  const tw = (bx.w - gap * (cols - 1)) / cols;
  const th = Math.min((bx.h - gap * (rows - 1)) / rows, tw * (doc && !nho ? 0.8 : 0.62));
  const pad = Math.min(th * 0.16, 40 * u);
  const px = vuaNhieu(muc, {maxW: tw - pad * 2, max: Math.min(th * 0.26, (th - pad * 2 - th * 0.17) / (nho ? 2.25 : 3.3), (nho ? 46 : doc ? 84 : 72) * u), min: 20 * u, font: F, weight: 800, dong: nho ? 2 : 3, ls: LS});
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, ${tw}px)`, gap, perspective: 2200 * u}}>
        {muc.map((m, i) => {
          const t0 = moc(i, at, 4, 7);
          const q = lo(f, fps, t0, {damping: 13, stiffness: 120, mass: 0.85});
          const tich = lo(f, fps, t0 + 10, B);
          const mau = i % 2 ? C.orange : C.cyan;
          return <div key={i} style={{...kinh(u, 30, mau), height: th, padding: pad, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            transformOrigin: 'center top', transform: `rotateX(${(1 - q) * -100}deg)`, opacity: noi(q, [0, 0.15], [0, 1])}}>
            <Anh mau={mau}/>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative'}}>
              <div style={{fontFamily: F, fontWeight: 800, fontSize: Math.min(th * 0.13, 40 * u), letterSpacing: '0.12em', color: mau}}>{String(i + 1).padStart(2, '0')}</div>
              <div style={{width: Math.min(th * 0.2, 62 * u), height: Math.min(th * 0.2, 62 * u), borderRadius: '50%', border: `${3 * u}px solid ${mau}`, background: tich > 0.5 ? mau : 'transparent', display: 'grid', placeItems: 'center',
                transform: `scale(${0.8 + 0.2 * tich})`}}>
                {tich > 0.5 && <svg width="60%" height="60%" viewBox="0 0 20 20"><path d="M4 10.5 L8.5 15 L16 6" fill="none" stroke={C.ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>}
              </div>
            </div>
            <div style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.08, letterSpacing: `${LS}em`, color: C.white, position: 'relative'}}><Dong l={ngat(m, px, tw - pad * 2, F, 800, LS)}/></div>
          </div>;
        })}
      </div>
    </Dat></Canh>
  );
};

// checklist: bảng tiến độ kính: tiêu đề + vòng tiến độ đếm "2/3"; mỗi hàng có công tắc vuông bật xanh khi nói tới
export const ProgressList: React.FC<{td?: string; muc?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({td = '', muc = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const w = nho ? bx.w : bx.w * (doc ? 1 : 0.74);
  const vr = (nho ? 64 : 150) * u;
  const hd = Math.max(vr, 0) + 30 * u;
  const c2 = nho && n > 2 ? 2 : 1; const rows = Math.ceil(n / c2); // bản gọn: 2 cột cho chữ to
  const iw = (w - 80 * u - 14 * u * (c2 - 1)) / c2;
  const hang = Math.min((bx.h - hd - 80 * u) / rows - 12 * u, (nho ? 84 : doc ? 190 : 150) * u);
  const tt = td ? vua(td, {maxW: w - vr - 140 * u, max: (nho ? 40 : 88) * u, min: 26 * u, font: F, weight: 800, dong: 2, ls: LS}) : null;
  const o = hang * 0.56;
  const px = vuaNhieu(muc, {maxW: iw - o - 76 * u, max: Math.min(hang * (nho ? 0.52 : 0.42), (nho ? 40 : doc ? 76 : 64) * u), min: 18 * u, font: F, weight: 700, dong: 2});
  const xong = muc.filter((_, i) => f >= moc(i, at, 12, 9)).length;
  const p = lo(f, fps, 0, S);
  const C2 = 2 * Math.PI * 42;
  const vong = muc.reduce((s, _, i) => s + noi(f, [moc(i, at, 12, 9), moc(i, at, 12, 9) + 8], [0, 1]), 0) / n;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1800 * u}}>
        <div style={{...kinh(u, 38), width: w, padding: `${30 * u}px ${40 * u}px ${34 * u}px`, transformOrigin: 'right center', transform: `rotateY(${(1 - p) * -45}deg) translateX(${(1 - p) * 80 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <Anh/>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 30 * u, marginBottom: 20 * u, position: 'relative'}}>
            <div>{tt && <Tu l={tt.lines} px={tt.px} tre={4} nhan={cuoi(tt.lines, 2)}/>}
              <div style={{width: 148 * u * noi(f, [10, 24], [0, 1]), height: 6 * u, borderRadius: 99, background: C.cyan, marginTop: 16 * u, boxShadow: `0 0 ${20 * u}px ${C.cyan}77`}}/></div>
            <div style={{width: vr, height: vr, position: 'relative', flexShrink: 0}}>
              <svg viewBox="0 0 100 100" width={vr} height={vr} style={{transform: 'rotate(-90deg)'}}>
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="9"/>
                <circle cx="50" cy="50" r="42" fill="none" stroke={C.cyan} strokeWidth="9" strokeLinecap="round" strokeDasharray={C2} strokeDashoffset={C2 * (1 - vong)} style={{filter: `drop-shadow(0 0 4px ${C.cyan})`}}/></svg>
              <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: F, fontWeight: 800, fontSize: vr * 0.28, color: C.white}}>{xong}/{n}</div>
            </div>
          </div>
          <div style={{display: 'grid', gridTemplateColumns: `repeat(${c2}, ${iw}px)`, gap: `${12 * u}px ${14 * u}px`, position: 'relative'}}>
            {muc.map((m, i) => {
              const t0 = moc(i, at, 12, 9);
              const vao = lo(f, fps, Math.max(0, t0 - 8), S);
              const bat = noi(f, [t0, t0 + 6], [0, 1]);
              return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 24 * u, minHeight: hang, padding: `${8 * u}px ${22 * u}px`, borderRadius: 22 * u,
                border: `${1.5 * u}px solid ${bat > 0.5 ? C.cyan + '66' : C.line}`, background: bat > 0.5 ? `${C.cyan}14` : 'rgba(255,255,255,0.035)',
                opacity: noi(vao, [0, 1], [0, 1]), transform: `perspective(${1000 * u}px) rotateY(${(1 - vao) * -40}deg) translateX(${(1 - vao) * 60 * u}px)`, transformOrigin: 'left center'}}>
                <div style={{width: o, height: o, borderRadius: o * 0.3, flexShrink: 0, border: `${2.5 * u}px solid ${bat > 0.5 ? C.cyan : C.line}`, background: bat > 0.5 ? C.cyan : 'transparent',
                  display: 'grid', placeItems: 'center', transform: `scale(${1 + Math.sin(bat * Math.PI) * 0.15})`}}>
                  <svg width="62%" height="62%" viewBox="0 0 20 20"><path d="M3.5 10.5 L8 15 L16.5 5.5" fill="none" stroke={C.ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - bat}/></svg>
                </div>
                <div style={{fontFamily: F, fontWeight: 700, fontSize: px, lineHeight: 1.18, color: bat > 0.5 ? C.white : C.textDim}}><Dong l={ngat(m, px, iw - o - 76 * u, F, 700)}/></div>
              </div>;
            })}
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// the-nhom: tấm thư mục kính có thẻ tab cam ghi nhãn, tiêu đề lớn; thành viên là các hàng có chấm tròn chữ cái; tấm mở gập (rotateX)
export const GroupFolder: React.FC<{nhan?: string; td?: string; muc?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({nhan = '', td = '', muc = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const w = nho ? bx.w : bx.w * (doc ? 1 : 0.86);
  const cols = nho ? (n <= 3 ? n : n === 4 ? 2 : 3) : !doc && n > 3 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const tt = vua(td, {maxW: w - 100 * u, max: (nho ? 40 : 104) * u, min: 28 * u, font: F, weight: 800, dong: 2, ls: LS});
  const tab = (nho ? 44 : 74) * u;
  const hTd = tt.lines.length * tt.px * 1.1 + 40 * u;
  const hang = Math.min((bx.h - tab - hTd - 90 * u) / rows - 14 * u, (nho ? 84 : doc ? 170 : 140) * u);
  const cw = (w - 80 * u - 20 * u * (cols - 1)) / cols;
  const av = hang * 0.62;
  const px = vuaNhieu(muc, {maxW: cw - av - 72 * u, max: Math.min(hang * (nho ? 0.48 : 0.42), (nho ? 40 : doc ? 72 : 62) * u), min: 18 * u, font: F, weight: 700, dong: 2});
  const p = lo(f, fps, 0, {damping: 18, stiffness: 100});
  const tp = lo(f, fps, 6, B);
  const tn = nhan ? vua(HOA(nhan), {maxW: w * 0.5, max: tab * 0.42, min: 16 * u, font: F, weight: 800, dong: 1, ls: 0.12}) : null;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1800 * u, width: w}}>
        <div style={{transformOrigin: 'center bottom', transform: `rotateX(${(1 - p) * 75}deg)`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          {tn && <div style={{display: 'inline-flex', alignItems: 'center', height: tab, padding: `0 ${34 * u}px`, marginLeft: 36 * u, borderRadius: `${22 * u}px ${22 * u}px 0 0`, background: CAM,
            transform: `translateY(${(1 - tp) * tab}px)`, fontFamily: F, fontWeight: 800, fontSize: tn.px, letterSpacing: '0.12em', color: C.white}}>{tn.lines[0]}</div>}
          <div style={{...kinh(u, 38, C.orange), padding: `${36 * u}px ${40 * u}px ${36 * u}px`}}>
            <Anh mau={C.orange}/>
            <div style={{position: 'relative', marginBottom: 24 * u}}><Tu l={tt.lines} px={tt.px} tre={6} nhan={cuoi(tt.lines, 1)} mauNhan={C.orange}/></div>
            <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, ${cw}px)`, gap: `${14 * u}px ${20 * u}px`, position: 'relative'}}>
              {muc.map((m, i) => {
                const q = lo(f, fps, moc(i, at, 12, 6), B);
                const mau = i % 2 ? C.orange : C.cyan;
                return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 20 * u, minHeight: hang, padding: `${6 * u}px ${18 * u}px`, borderRadius: 24 * u, background: 'rgba(255,255,255,.04)',
                  border: `${1.5 * u}px solid ${C.line}`, opacity: noi(q, [0, 0.3], [0, 1]), transform: `translateY(${(1 - q) * 30 * u}px)`}}>
                  <div style={{width: av, height: av, borderRadius: '50%', flexShrink: 0, background: mau === C.cyan ? XANH : CAM, display: 'grid', placeItems: 'center',
                    fontFamily: F, fontWeight: 800, fontSize: av * 0.46, color: mau === C.cyan ? C.ink : C.white, transform: `scale(${q})`, boxShadow: `0 0 ${20 * u}px ${mau}66`}}>{m.trim().slice(0, 1).toUpperCase()}</div>
                  <div style={{fontFamily: F, fontWeight: 700, fontSize: px, lineHeight: 1.15, color: C.white}}><Dong l={ngat(m, px, cw - av - 72 * u, F, 700)}/></div>
                </div>;
              })}
            </div>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// so-do-nhanh: sơ đồ tư duy: quả cầu kính giữa, đường cong chuyển màu xanh->cam chảy hạt sáng tới các thẻ nhánh (ngang: hai bên; dọc: lưới dưới)
export const MindMap: React.FC<{icon?: string; goc?: string; nhanh?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({icon, goc = '', nhanh = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc, W, H} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, nhanh.length);
  const R = (nho ? 130 : doc ? 330 : 320) * u;
  const p = lo(f, fps, 0, B);
  // vị trí thẻ (tâm) so với tâm hộp
  let vt: [number, number][] = []; let cw = 0; let ch = 0; let oc: [number, number] = [0, 0];
  if (nho) {
    const cols = n > 3 ? Math.ceil(n / 2) : n; const hai = n > 3; // bản gọn: >3 nhánh chia 2 hàng
    oc = [-bx.w / 2 + R / 2, 0]; cw = (bx.w - R - 40 * u - 18 * u * (cols - 1)) / cols; ch = hai ? bx.h * 0.4 - 10 * u : bx.h * 0.62;
    vt = nhanh.map((_, i) => [-bx.w / 2 + R + 40 * u + cw / 2 + (i % cols) * (cw + 18 * u), hai ? (Math.floor(i / cols) ? 1 : -1) * (ch / 2 + 8 * u) : 0]);
  } else if (doc) {
    oc = [0, -bx.h / 2 + R / 2 + 20 * u]; const cols = n > 3 ? 2 : 1; const rows = Math.ceil(n / cols);
    cw = (bx.w - 30 * u * (cols - 1)) / cols; const top = oc[1] + R / 2 + 110 * u; ch = Math.min((bx.h / 2 - top - 20 * u * (rows - 1)) / rows, 240 * u);
    vt = nhanh.map((_, i) => [cols === 1 ? 0 : (i % 2 ? 1 : -1) * (cw / 2 + 15 * u), top + ch / 2 + Math.floor(i / cols) * (ch + 20 * u)]);
  } else {
    const trai = Math.ceil(n / 2); cw = Math.min(bx.w * 0.32, 560 * u);
    vt = nhanh.map((_, i) => { const ben = i < trai ? -1 : 1; const k = i < trai ? i : i - trai; const m = i < trai ? trai : n - trai;
      ch = Math.min(bx.h / Math.max(trai, 1) - 30 * u, 200 * u); const y = (k - (m - 1) / 2) * (ch + 34 * u); return [ben * (bx.w / 2 - cw / 2), y]; });
  }
  const px = vuaNhieu(nhanh, {maxW: cw - 104 * u, max: Math.min(ch * 0.34, (nho ? 46 : doc ? 76 : 64) * u), min: 18 * u, font: F, weight: 800, dong: 2, ls: LS});
  const tgoc = goc ? vua(goc, {maxW: R * 0.78, max: R * 0.2, min: 14 * u, font: F, weight: 800, dong: 3, ls: LS}) : null;
  const cx = W / 2, cy = H * (nho ? 0 : 0.5);
  void cx; void cy;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', width: bx.w, height: nho ? bx.h * 0.8 : bx.h}}>
        <svg width={bx.w} height={nho ? bx.h * 0.8 : bx.h} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <defs><linearGradient id="dMM" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={C.cyan}/><stop offset="1" stopColor={C.orange}/></linearGradient></defs>
          {vt.map(([x, y], i) => {
            const ox = bx.w / 2 + oc[0], oy = (nho ? bx.h * 0.4 : bx.h / 2) + oc[1];
            const ex = bx.w / 2 + x - (nho || doc ? 0 : Math.sign(x) * cw / 2), ey = (nho ? bx.h * 0.4 : bx.h / 2) + y - (doc && !nho ? ch / 2 : 0) - (nho ? 0 : 0);
            const d = doc && !nho ? `M${ox} ${oy} C ${ox} ${(oy + ey) / 2}, ${ex} ${(oy + ey) / 2}, ${ex} ${ey}` : `M${ox} ${oy} C ${(ox + ex) / 2} ${oy}, ${(ox + ex) / 2} ${ey}, ${ex} ${ey}`;
            const t0 = moc(i, at, 6, 5);
            const ve = noi(f, [t0, t0 + 12], [0, 1]);
            return <g key={i}>
              <path d={d} fill="none" stroke="url(#dMM)" strokeWidth={5 * u} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} opacity={0.9}/>
              {ve >= 1 && <path d={d} fill="none" stroke={C.white} strokeWidth={5 * u} strokeLinecap="round" pathLength={100} strokeDasharray="4 22" strokeDashoffset={-f * 1.2} opacity={0.7}/>}
            </g>;
          })}
        </svg>
        <div style={{position: 'absolute', left: bx.w / 2 + oc[0] - R / 2, top: (nho ? bx.h * 0.4 : bx.h / 2) + oc[1] - R / 2, width: R, height: R, borderRadius: '50%', display: 'grid', placeItems: 'center',
          background: `radial-gradient(circle at 32% 28%, rgba(131,226,250,.4), rgba(12,22,29,.92) 62%)`, border: `${2 * u}px solid ${C.cyan}66`,
          boxShadow: `0 0 ${60 * u}px ${C.cyan}55, inset 0 0 ${40 * u}px ${C.cyan}33`, transform: `scale(${p})`}}>
          {icon ? <img src={icon} style={{width: R * 0.52, height: R * 0.52, objectFit: 'contain'}}/>
            : tgoc ? <div style={{fontFamily: F, fontWeight: 800, fontSize: tgoc.px, lineHeight: 1.05, color: C.white, textAlign: 'center'}}><Dong l={tgoc.lines}/></div>
            : <Cham u={u} co={R / u * 0.22}/>}
        </div>
        {vt.map(([x, y], i) => {
          const q = lo(f, fps, moc(i, at, 6, 5) + 8, {damping: 15, stiffness: 130});
          const mau = i % 2 ? C.orange : C.cyan;
          return <div key={i} style={{position: 'absolute', left: bx.w / 2 + x - cw / 2, top: (nho ? bx.h * 0.4 : bx.h / 2) + y - ch / 2, width: cw, height: ch,
            transform: `perspective(${1000 * u}px) rotateY(${(1 - q) * (x < 0 ? 50 : -50)}deg) scale(${0.6 + 0.4 * q})`, opacity: q}}>
            <div style={{...kinh(u, 28, mau), width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 16 * u, padding: `0 ${26 * u}px`}}>
              <Anh mau={mau}/><Cham u={u} mau={mau} co={nho ? 10 : 14}/>
              <div style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.08, letterSpacing: `${LS}em`, color: C.white, position: 'relative'}}><Dong l={ngat(nhanh[i], px, cw - 104 * u, F, 800, LS)}/></div>
            </div>
          </div>;
        })}
      </div>
    </Dat></Canh>
  );
};

// dong-thoi-gian: bậc thang đi lên: mỗi mốc là thẻ kính cao dần, nối bằng đường gấp khúc có mũi tên; thẻ lật vào (rotateY) đúng lúc nói
export const StairTimeline: React.FC<{moc?: {nhan: string; chu: string}[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({moc: ms = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, ms.length);
  const doc2 = doc && !nho;
  const gx = (nho ? 40 : 70) * u;
  // ngang: thẻ theo đường chéo đi lên; dọc: thẻ so le trái/phải đi xuống
  const luoi = doc && !!nho && n > 3; // dọc gọn: 2 hàng
  const BW = !doc && !nho && n >= 5 ? b.W * 0.9 : bx.w; // ngang nhiều mốc: nới rộng cho chữ to
  const cl = luoi ? Math.ceil(n / 2) : n;
  const cw = doc2 ? BW * 0.72 : (BW - gx * (cl - 1)) / cl;
  const rise = doc2 || luoi ? 0 : nho ? bx.h * 0.08 : Math.min(bx.h * 0.42 / Math.max(1, n - 1), 120 * u);
  const ch = doc2 ? Math.min((b.H * 0.7 - 40 * u * (n - 1)) / n, 290 * u) : luoi ? Math.min((bx.h - 40 * u) / 2, 200 * u) : Math.min(bx.h - rise * (n - 1), (nho ? 240 : 400) * u);
  const vt = ms.map((_, i) => doc2 ? [i % 2 ? BW - cw : 0, i * (ch + 40 * u)] : luoi ? [(i % cl) * (cw + gx), Math.floor(i / cl) * (ch + 40 * u)] : [i * (cw + gx), (n - 1 - i) * rise]);
  const H2 = doc2 ? n * ch + (n - 1) * 40 * u : luoi ? 2 * ch + 40 * u : ch + rise * (n - 1);
  const px = vuaNhieu(ms.map((m) => m.chu), {maxW: cw - 64 * u, max: Math.min(ch * 0.26, (ch - 84 * u) / 3.3, (nho ? 46 : 80) * u), min: 18 * u, font: F, weight: 800, dong: 3, ls: LS});
  const so = Math.min(ch * 0.2, (nho ? 30 : 56) * u);
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', width: BW, height: H2}}>
        <svg width={BW} height={H2} style={{position: 'absolute', overflow: 'visible'}}>
          {vt.slice(0, -1).map(([x, y], i) => {
            const [x2, y2] = vt[i + 1]; const t1 = moc(i + 1, at, 10, 12);
            const ve = noi(f, [t1 - 10, t1], [0, 1]);
            const d = doc2 || y2 > y + 1 ? `M${x + cw / 2} ${y + ch} L${x + cw / 2} ${y + ch + 20 * u} L${x2 + cw / 2} ${y + ch + 20 * u} L${x2 + cw / 2} ${y2 - 6 * u}`
              : `M${x + cw} ${y + ch * 0.3} L${x + cw + gx / 2} ${y + ch * 0.3} L${x + cw + gx / 2} ${y2 + ch * 0.3} L${x2 - 8 * u} ${y2 + ch * 0.3}`;
            return <path key={i} d={d} fill="none" stroke={C.cyan} strokeWidth={5 * u} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} style={{filter: `drop-shadow(0 0 6px ${C.cyan})`}}/>;
          })}
        </svg>
        {ms.map((m, i) => {
          const t0 = moc(i, at, 10, 12);
          const q = lo(f, fps, t0, {damping: 15, stiffness: 110, mass: 0.9});
          const mau = i === n - 1 ? C.orange : C.cyan;
          const [x, y] = vt[i];
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: cw, height: ch, transform: `perspective(${1200 * u}px) rotateY(${(1 - q) * -85}deg) translateY(${(1 - q) * 40 * u}px)`,
            transformOrigin: 'left center', opacity: noi(q, [0, 0.2], [0, 1])}}>
            <div style={{...kinh(u, 30, mau), width: '100%', height: '100%', padding: `${22 * u}px ${28 * u}px`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              border: `${1.5 * u}px solid ${mau}66`}}>
              <Anh mau={mau}/>
              <div style={{alignSelf: 'flex-start', position: 'relative', fontFamily: F, fontWeight: 800, fontSize: so * 0.78, letterSpacing: '0.1em', color: mau === C.cyan ? C.ink : C.white,
                background: mau === C.cyan ? XANH : CAM, borderRadius: 12 * u, padding: `${4 * u}px ${14 * u}px`}}>{HOA(m.nhan || String(i + 1).padStart(2, '0'))}</div>
              <div style={{fontFamily: F, fontWeight: 800, fontSize: px, lineHeight: 1.08, letterSpacing: `${LS}em`, color: C.white, position: 'relative'}}><Dong l={ngat(m.chu, px, cw - 64 * u, F, 800, LS)}/></div>
            </div>
          </div>;
        })}
      </div>
    </Dat></Canh>
  );
};

// so-sanh: hai cột kính (trái cam "−", phải xanh "+"); công tắc giữa gạt sang phải lúc so sánh: cột trái lùi mờ, cột phải tiến lên phát sáng
export const SwitchCompare: React.FC<{lt?: string; lm?: string[]; rt?: string; rm?: string[]; hienTu?: number; nho?: boolean; transparent?: boolean}> = ({lt = '', lm = [], rt = '', rm = [], hienTu, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const chong = doc && !nho;
  const sw = (nho ? 90 : 130) * u, sh = sw * 0.52;
  const g = chong ? sh + 50 * u : sw + 50 * u;
  const pw = chong ? bx.w : (bx.w - g) / 2;
  const ph = chong ? (b.H * 0.7 - g) / 2 : bx.h * (nho ? 1 : 0.9);
  const nmax = Math.max(1, lm.length, rm.length);
  const tpx = vuaNhieu([lt, rt], {maxW: pw - 80 * u, max: (nho ? 40 : 84) * u, min: 22 * u, font: F, weight: 800, dong: 2, ls: LS});
  const tl = Math.max(ngat(lt, tpx, pw - 80 * u, F, 800, LS).length, ngat(rt, tpx, pw - 80 * u, F, 800, LS).length);
  const hm = (ph - tl * tpx * 1.05 - 56 * u - 28 * u - 10 * u * nmax) / nmax;
  const px = vuaNhieu([...lm, ...rm], {maxW: pw - 140 * u, max: Math.min(hm * (nho ? 0.55 : 0.4), (nho ? 40 : 52) * u), min: 18 * u, font: F, weight: 700, dong: nho ? 1 : 2});
  const tR = hienTu != null ? Math.round(hienTu * fps / 1000) : 20;
  const pL = lo(f, fps, 0, S);
  const gat = lo(f, fps, tR - 4, B);
  const pR = lo(f, fps, tR, S);
  const ben = (phai: boolean) => {
    const mau = phai ? C.cyan : C.orange; const pp = phai ? pR : pL; const ms = phai ? rm : lm;
    const lui = phai ? 0 : gat;
    return <div style={{...kinh(u, 34, mau), width: pw, height: ph, padding: `${28 * u}px ${34 * u}px`, display: 'flex', flexDirection: 'column', gap: 10 * u,
      border: `${1.5 * u}px solid ${mau}${phai ? '88' : '66'}`, boxShadow: phai ? `0 ${30 * u}px ${80 * u}px rgba(0,0,0,.45), 0 0 ${80 * u}px ${C.cyan}${Math.round(0x55 * pR).toString(16).padStart(2, '0')}` : undefined,
      transform: `translateZ(${(phai ? pR * 40 : -lui * 90) * u}px) ${chong ? `rotateX(${(1 - pp) * (phai ? -50 : 50)}deg)` : `rotateY(${(1 - pp) * (phai ? -50 : 50) + lui * 10}deg)`}`,
      transformOrigin: chong ? (phai ? 'center top' : 'center bottom') : (phai ? 'right center' : 'left center'), opacity: noi(pp, [0, 0.2], [0, 1]) * (1 - lui * 0.22)}}>
      <Anh mau={mau}/>
      <div style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 14 * u, paddingBottom: 14 * u, borderBottom: `${1.5 * u}px solid ${C.line}`}}>
        <Cham u={u} mau={mau} co={14}/>
        <div style={{fontFamily: F, fontWeight: 800, fontSize: tpx, lineHeight: 1.05, letterSpacing: `${LS}em`, color: phai ? C.cyan : C.orangeSoft}}><Dong l={ngat(phai ? rt : lt, tpx, pw - 80 * u, F, 800, LS)}/></div>
      </div>
      {ms.map((m, i) => {
        const q = lo(f, fps, (phai ? tR : 0) + 8 + i * 5, S);
        return <div key={i} style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 18 * u, minHeight: hm * 0.8, opacity: q, transform: `translateX(${(1 - q) * (phai ? 30 : -30) * u}px)`}}>
          <div style={{width: px * 1.05, height: px * 1.05, borderRadius: px * 0.32, flexShrink: 0, background: `${mau}22`, border: `${2 * u}px solid ${mau}77`, display: 'grid', placeItems: 'center',
            fontFamily: F, fontWeight: 800, fontSize: px * 0.9, lineHeight: 1, color: mau}}>{phai ? '+' : '−'}</div>
          <div style={{fontFamily: F, fontWeight: 700, fontSize: px, lineHeight: 1.2, color: C.white, opacity: phai ? 1 : 0.8}}><Dong l={ngat(m, px, pw - 140 * u, F, 700)}/></div>
        </div>;
      })}
    </div>;
  };
  const kw = chong ? sh : sw, kh = chong ? sw : sh;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: chong ? 'column' : 'row', alignItems: 'center', gap: 25 * u, perspective: 2200 * u, transformStyle: 'preserve-3d'}}>
        {ben(false)}
        <div style={{width: kw, height: kh, borderRadius: 999, flexShrink: 0, position: 'relative', background: gat > 0.5 ? `${C.cyan}44` : `${C.orange}44`, border: `${2 * u}px solid ${gat > 0.5 ? C.cyan : C.orange}`,
          boxShadow: `0 0 ${30 * u}px ${gat > 0.5 ? C.cyan : C.orange}66`, opacity: pL}}>
          <div style={{position: 'absolute', width: Math.min(kw, kh) - 12 * u, height: Math.min(kw, kh) - 12 * u, borderRadius: '50%', background: C.white,
            left: chong ? 6 * u : 6 * u + gat * (kw - kh), top: chong ? 6 * u + gat * (kh - kw) : 6 * u, boxShadow: `0 ${6 * u}px ${16 * u}px rgba(0,0,0,.4)`}}/>
        </div>
        {ben(true)}
      </div>
    </Dat></Canh>
  );
};

// bieu-do-cot: thanh ngang bo tròn chạy dài theo số thật; thanh lớn nhất xanh phát sáng, còn lại cam; số chạy ở đầu thanh
export const GlowBars: React.FC<{td?: string; dv?: string; cot?: {nhan: string; v: number}[]; nho?: boolean; transparent?: boolean}> = ({td = '', dv = '', cot = [], nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, cot.length);
  const w = nho ? bx.w : bx.w * (doc ? 1 : 0.8);
  const tt = td ? vua(td, {maxW: w, max: (nho ? 40 : 84) * u, min: 26 * u, font: F, weight: 800, dong: nho ? 1 : 2, ls: LS}) : null;
  const tH = tt ? tt.lines.length * tt.px * 1.1 + (nho ? 70 : 50) * u : 0; // bản gọn: tính cả lề hộp kính
  const tren = doc && !nho; // dọc: nhãn nằm trên thanh
  const hang = Math.min((bx.h - tH) / n, (nho ? 84 : tren ? 300 : 220) * u);
  const bh = hang * (tren ? 0.4 : nho ? 0.44 : 0.5);
  const nw = tren ? w : w * 0.26;
  const npx = vuaNhieu(cot.map((c) => c.nhan), {maxW: nw - 20 * u, max: Math.min(hang * (tren ? 0.26 : nho ? 0.58 : 0.34), (nho ? 40 : 52) * u), min: 16 * u, font: F, weight: 700, dong: tren ? 1 : 2});
  const tw = tren ? w : w - nw - 20 * u;
  const vmax = Math.max(...cot.map((c) => c.v), 1e-9);
  const vpx = nho ? Math.min(hang * 0.58, 40 * u) : Math.min(bh * 0.74, 64 * u);
  const fmt = (x: number, ref: number) => (Number.isInteger(ref) ? Math.round(x).toLocaleString('vi-VN') : x.toFixed(1).replace('.', ','));
  const chuW = Math.max(...cot.map((c) => doChu(fmt(c.v, c.v) + dv, vpx, F, 800))) + 30 * u;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{width: w, ...(nho ? {...kinh(u, 30), padding: 26 * u, width: w + 52 * u} : {})}}>
        {tt && <div style={{marginBottom: (nho ? 16 : 40) * u, position: 'relative'}}><Tu l={tt.lines} px={tt.px} tre={2} nhan={cuoi(tt.lines, 2)}/></div>}
        {cot.map((c, i) => {
          const q = lo(f, fps, 8 + i * 6, {damping: 18, stiffness: 60, mass: 1});
          const vao = lo(f, fps, 2 + i * 4, S);
          const lon = c.v === vmax; const mau = lon ? C.cyan : C.orange;
          const dai = Math.max(bh, (c.v / vmax) * (tw - chuW) * q);
          return <div key={i} style={{display: 'flex', flexDirection: tren ? 'column' : 'row', alignItems: tren ? 'flex-start' : 'center', gap: (tren ? 10 : 20) * u, height: hang,
            justifyContent: 'center', opacity: vao, transform: `perspective(${1000 * u}px) rotateX(${(1 - vao) * 70}deg)`}}>
            <div style={{width: nw, fontFamily: F, fontWeight: 700, fontSize: npx, lineHeight: 1.15, color: C.white, opacity: 0.85, textAlign: tren ? 'left' : 'right'}}><Dong l={ngat(c.nhan, npx, nw - 20 * u, F, 700)}/></div>
            <div style={{width: tw, height: bh, borderRadius: 999, background: 'rgba(255,255,255,.07)', position: 'relative', display: 'flex', alignItems: 'center'}}>
              <div style={{width: dai, height: '100%', borderRadius: 999, background: lon ? XANH : CAM, boxShadow: `0 0 ${(lon ? 40 : 16) * u}px ${mau}${lon ? '99' : '55'}`, position: 'relative', overflow: 'hidden'}}>
                <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: '40%', background: 'rgba(255,255,255,.25)', borderRadius: 999}}/></div>
              <div style={{marginLeft: 16 * u, fontFamily: F, fontWeight: 800, fontSize: vpx, color: lon ? C.cyan : C.white, whiteSpace: 'nowrap'}}>{fmt(c.v * q, c.v)}{dv}</div>
            </div>
          </div>;
        })}
      </div>
    </Dat></Canh>
  );
};

// dem-so: số chạy giữa vòng cung tiến độ chuyển màu xanh->cam; vòng quay vào phối cảnh; nhãn bật từng từ
export const CountRing: React.FC<{tu?: number; den?: number; dv?: string; nhan?: string; nho?: boolean; transparent?: boolean}> = ({tu = 0, den = 0, dv = '', nhan = '', nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc, H, W} = b;
  const ngangBo = !doc || nho;
  const D = nho ? (doc ? 260 : 300) * u : doc ? Math.min(W * 0.72, 760 * u) : H * 0.64;
  const p = lo(f, fps, 0, S);
  const dem = lo(f, fps, 6, {damping: 26, stiffness: 45, mass: 1});
  const v = tu + (den - tu) * dem;
  const nguyen = Number.isInteger(den) && Number.isInteger(tu);
  const so = nguyen ? Math.round(v).toLocaleString('vi-VN') : v.toFixed(1).replace('.', ',');
  const mau = nguyen ? Math.round(den).toLocaleString('vi-VN') : den.toFixed(1).replace('.', ',');
  const ngan = dv.length <= 2;
  const spx = vua(mau + (ngan ? dv : ''), {maxW: D * 0.68, max: D * 0.3, min: 30 * u, font: F, weight: 800, dong: 1, ls: -0.04}).px;
  const dpx = ngan ? spx * 0.45 : vua(dv, {maxW: D * 0.62, max: D * 0.1, min: 16 * u, font: F, weight: 700, dong: 1}).px;
  const tile = dv === '%' ? Math.max(0, Math.min(1, v / 100)) : dem;
  const C2 = 2 * Math.PI * 44;
  const tn = nhan ? vua(nhan, {maxW: ngangBo ? (nho ? (doc ? 0.48 : 0.3) : 0.38) * W : 0.84 * W, max: (nho ? 42 : 80) * u, min: 24 * u, font: F, weight: 800, dong: 3, ls: LS}) : null;
  return (
    <Canh trong={transparent}><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: ngangBo ? 'row' : 'column', alignItems: 'center', gap: (nho ? 30 : 70) * u, perspective: 1600 * u, ...(nho ? {...kinh(u, 34), padding: `${20 * u}px ${40 * u}px`} : {})}}>
        <div style={{width: D, height: D, position: 'relative', flexShrink: 0, transform: `rotateY(${(1 - p) * -70}deg) scale(${0.7 + 0.3 * p})`, opacity: noi(p, [0, 0.2], [0, 1])}}>
          <svg viewBox="0 0 100 100" width={D} height={D} style={{position: 'absolute', transform: 'rotate(-90deg)'}}>
            <defs><linearGradient id="vCR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.cyan}/><stop offset="1" stopColor={C.orange}/></linearGradient></defs>
            <circle cx="50" cy="50" r="44" fill="rgba(12,22,29,.6)" stroke="rgba(255,255,255,.08)" strokeWidth="7"/>
            <circle cx="50" cy="50" r="44" fill="none" stroke="url(#vCR)" strokeWidth="7" strokeLinecap="round" strokeDasharray={C2} strokeDashoffset={C2 * (1 - tile)} style={{filter: `drop-shadow(0 0 2px ${C.cyan})`}}/>
          </svg>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
            <div style={{fontFamily: F, fontWeight: 800, fontSize: spx, lineHeight: 1, letterSpacing: '-0.04em', color: C.white, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
              {so}{ngan && <span style={{fontSize: dpx, color: C.cyan, marginLeft: 4 * u}}>{dv}</span>}</div>
            {!ngan && dv && <div style={{fontFamily: F, fontWeight: 700, fontSize: dpx, color: C.cyan, marginTop: 8 * u, letterSpacing: '0.06em'}}>{HOA(dv)}</div>}
          </div>
        </div>
        {tn && <div><Tu l={tn.lines} px={tn.px} tre={14} giua={!ngangBo} nhan={cuoi(tn.lines, 2)}/></div>}
      </div>
    </Dat></Canh>
  );
};

// chu-khoa-2-tang: chữ khóa hai tầng không nền: tầng nhỏ trong chip xanh mờ trượt vào, tầng lớn chuyển màu xanh phát sáng rơi từng từ (rotateX)
export const GlowStack: React.FC<{nho2?: string; lon?: string; nho?: boolean}> = ({nho2 = '', lon = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.84 : 0.56) * W;
  const t2 = vua(HOA(lon), {maxW, max: 112 * u, min: 48 * u, font: F, weight: 800, dong: 2, ls: LS});
  const t1 = nho2 ? vua(nho2, {maxW: maxW * 0.9, max: 46 * u, min: 26 * u, font: F, weight: 700, dong: 1}) : null;
  const p = lo(f, fps, 0, S);
  let k = 0;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', perspective: 1300 * u}}>
        {t1 && <div style={{display: 'flex', alignItems: 'center', gap: 14 * u, padding: `${10 * u}px ${24 * u}px`, borderRadius: 16 * u, background: 'rgba(7,16,24,.62)', border: `${1.5 * u}px solid ${C.cyan}55`,
          marginBottom: 16 * u, opacity: p, transform: `translateX(${(1 - p) * -90 * u}px)`}}>
          <Cham u={u}/><div style={{fontFamily: F, fontWeight: 700, fontSize: t1.px, color: C.white, lineHeight: 1.2}}>{t1.lines[0]}</div></div>}
        <div style={{fontFamily: F, fontWeight: 800, fontSize: t2.px, lineHeight: 1.04, letterSpacing: `${LS}em`, textAlign: 'center'}}>
          {t2.lines.map((d, i) => <div key={i}>{d.split(' ').map((w, j) => {
            const q = lo(f, fps, 6 + (k++) * 3, {damping: 14, stiffness: 140, mass: 0.8});
            return <span key={j} style={{display: 'inline-block', marginRight: '0.22em', transformOrigin: 'center top', transform: `rotateX(${(1 - q) * 90}deg) translateY(${(1 - q) * -30 * u}px)`, opacity: noi(q, [0, 0.3], [0, 1]),
              backgroundImage: `linear-gradient(180deg, #FFFFFF 0%, ${C.cyanSoft} 35%, ${C.cyan} 100%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
              filter: `drop-shadow(0 0 ${18 * u}px ${C.cyan}99) drop-shadow(0 ${4 * u}px ${10 * u}px rgba(0,0,0,.6))`}}>{w}</span>;
          })}</div>)}
        </div>
      </div>
    </Dat></Canh>
  );
};

export const MOI: Record<string, React.FC<any>> = {
  GlowStack,
  QuoteGlass, KeywordScan, IconTile, ChatComposer, ProfileCard, ToastBurst, PointerCallout, ChatBubble, PushStack, IconOrb, MediaCard, GiantRise, CtaPress,
  TaskBoard, ProgressList, GroupFolder, MindMap, StairTimeline, SwitchCompare, GlowBars, CountRing,
};
