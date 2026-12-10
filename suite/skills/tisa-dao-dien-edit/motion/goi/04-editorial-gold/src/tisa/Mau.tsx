// Các mẫu TISA mới của bộ Editorial Gold (kem–vàng biên tập, chất tạp chí): giấy kem/trắng, mực đen #171711,
// vàng #D6B63E, ô liu #79662D, chữ nghiêng Lora làm điểm nhấn, Be Vietnam Pro đậm cho nội dung, đường kẻ chỉ mảnh,
// số trang. Chuyển động như giấy: lật trang, gập/mở, thẻ thả xuống bàn, sách mở gáy, bảng treo đung đưa.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {T} from '../theme';
import {Dat, doChu, hop, lo, moc, ngat, noi, ra, useBo, vua, vuaNhieu} from './kit';

const SANS = "'Be Vietnam Pro', Arial, sans-serif";
const SERIF = 'Lora, Georgia, serif';
const NGHIENG = 'italic 700';
const HOA = (s: unknown) => String(s ?? '').toUpperCase();
const Dong: React.FC<{l: string[]}> = ({l}) => <>{l.map((x, i) => <div key={i}>{x}</div>)}</>;
const TOI = '#12120F';
const LA_MA = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];
const bong = (u: number, m = 1) => `0 ${18 * u * m}px ${42 * u * m}px rgba(34,30,16,${0.2 + 0.08 * m})`;
const LOGIAY = {damping: 17, stiffness: 95, mass: 0.95};

const HAT = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")`;
const NEN: Record<string, string> = {
  kem: 'radial-gradient(ellipse at 50% 45%, #ECE5BC 0%, #F6F1DC 42%, #FFFEFA 88%)',
  toi: 'radial-gradient(ellipse at 50% 45%, #55502B 0%, #26241A 48%, #12120F 88%)',
  vang: 'radial-gradient(ellipse at 50% 45%, #C2A43A 0%, #E2C760 45%, #F4DE80 88%)',
};

// cảnh toàn màn: nền giấy + hai đường kẻ chỉ đầu/cuối trang + số trang nghiêng; trong suốt khi là lớp phủ
const Canh: React.FC<{trong?: boolean; nen?: 'kem' | 'toi' | 'vang'; trang?: string; children: React.ReactNode}> = ({trong, nen = 'kem', trang, children}) => {
  const b = useBo(); const o = ra(b); const {u, W, H, f} = b;
  const sang = nen !== 'toi'; const ke = sang ? 'rgba(121,102,45,.35)' : 'rgba(242,220,122,.3)';
  const ve = noi(f, [0, 18], [0, 1]);
  return (
    <AbsoluteFill style={{background: 'transparent'}}>
      {!trong && <AbsoluteFill style={{background: NEN[nen]}}>
        <AbsoluteFill style={{backgroundImage: HAT, opacity: sang ? 0.09 : 0.07, mixBlendMode: sang ? 'multiply' : 'screen'}}/>
        <div style={{position: 'absolute', left: W * 0.05, width: W * 0.9 * ve, top: H * 0.045, height: 1.5 * u, background: ke}}/>
        <div style={{position: 'absolute', right: W * 0.05, width: W * 0.9 * ve, bottom: H * 0.045, height: 1.5 * u, background: ke}}/>
        {trang && <div style={{position: 'absolute', right: W * 0.05, bottom: H * 0.045 + 10 * u, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 26 * u,
          color: sang ? T.olive : T.goldLight, opacity: ve}}>— {trang}</div>}
      </AbsoluteFill>}
      <AbsoluteFill style={{opacity: o, transform: `translateY(${(1 - o) * -30 * u}px)`}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

// ================= LỚP PHỦ =================

// tu-khoa: dải giấy trắng bản lề phải lật vào như trang sách; chữ nghiêng Lora, nét gạch chân vàng vẽ tay
export const TuKhoaGach: React.FC<{chu?: string; icon?: string; nho?: boolean}> = ({chu = '', icon, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const ic = icon ? 110 * u : 0;
  const t = vua(chu, {maxW: (doc ? 0.72 : 0.44) * W - ic, max: 104 * u, min: 44 * u, font: SERIF, weight: NGHIENG, dong: 2});
  const rong = Math.max(...t.lines.map((l) => doChu(l, t.px, SERIF, NGHIENG)));
  const p = lo(f, fps, 0, LOGIAY);
  const ve = noi(f, [12, 30], [0, 1]);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1600 * u}}>
        <div style={{background: `linear-gradient(100deg, ${T.goldLight}, #F7E7A0)`, padding: `${24 * u}px ${54 * u}px ${44 * u}px`, display: 'flex', alignItems: 'center', gap: 26 * u, boxShadow: bong(u),
          transformOrigin: 'right center', transform: `rotateY(${(1 - p) * -100}deg) rotate(-1.5deg)`, opacity: noi(p, [0, 0.12], [0, 1])}}>
          {icon && <div style={{width: 86 * u, height: 86 * u, borderRadius: '50%', border: `${2 * u}px solid ${T.ink}`, background: T.white, display: 'grid', placeItems: 'center', flexShrink: 0}}>
            <img src={icon} style={{width: 54 * u, height: 54 * u, objectFit: 'contain'}}/></div>}
          <div style={{position: 'relative'}}>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: t.px, lineHeight: 1.12, color: T.ink, textAlign: 'center'}}><Dong l={t.lines}/></div>
            <svg viewBox="0 0 400 24" preserveAspectRatio="none" style={{position: 'absolute', left: (rong > 0 ? 0 : 0), bottom: -22 * u, width: '100%', height: 22 * u, overflow: 'visible'}}>
              <path d="M2 14 C 60 4, 110 22, 170 12 S 290 4, 398 12" fill="none" stroke={T.ink} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} vectorEffect="non-scaling-stroke"/>
            </svg>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// dau-moc: mẩu giấy xé hai mép, chữ in đậm, rơi đập xuống bàn rồi được khoanh tròn bằng nét bút vàng
export const GiayKhoanh: React.FC<{chu?: string; xoay?: number; nho?: boolean}> = ({chu = '', xoay = -7, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(HOA(chu), {maxW: (doc ? 0.64 : 0.36) * W, max: 100 * u, min: 44 * u, font: SANS, weight: 700, dong: 2, ls: -0.01});
  const p = lo(f, fps, 0, {damping: 12, stiffness: 230, mass: 0.85});
  const ve = noi(f, [10, 26], [0, 1]);
  const rang = 9;
  const mep = (phai: boolean) => Array.from({length: rang * 2 + 1}, (_, i) => {
    const y = (i / (rang * 2)) * 100; const x = i % 2 ? 2.4 : 0; return phai ? `${100 - x}% ${y}%` : `${x}% ${y}%`;
  });
  const clip = `polygon(${[...mep(false), ...mep(true).reverse()].join(', ')})`;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', transform: `rotate(${xoay}deg)`, perspective: 1200 * u}}>
        <div style={{filter: `drop-shadow(0 ${14 * u}px ${22 * u}px rgba(30,26,12,.35))`}}>
          <div style={{background: T.white, clipPath: clip, padding: `${26 * u}px ${70 * u}px`, transformOrigin: 'center top',
            transform: `rotateX(${(1 - p) * -75}deg) scale(${1 + (1 - p) * 0.35})`, opacity: noi(p, [0, 0.15], [0, 1])}}>
            <div style={{fontFamily: SANS, fontWeight: 700, fontSize: t.px, lineHeight: 1.08, color: T.ink, textAlign: 'center', letterSpacing: '-0.01em'}}><Dong l={t.lines}/></div>
          </div>
        </div>
        <svg viewBox="0 0 200 100" preserveAspectRatio="none" style={{position: 'absolute', left: -44 * u, right: -44 * u, top: -34 * u, bottom: -34 * u, width: `calc(100% + ${88 * u}px)`, height: `calc(100% + ${68 * u}px)`, overflow: 'visible'}}>
          <path d="M70 10 C 140 2, 198 22, 196 52 C 194 86, 60 98, 14 74 C -8 58, 8 24, 60 12 C 90 6, 130 8, 150 14" fill="none" stroke={T.gold} strokeWidth={7} strokeLinecap="round"
            pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve} vectorEffect="non-scaling-stroke"/>
        </svg>
      </div>
    </Dat></Canh>
  );
};

// the-icon: hộp chú thích kiểu tạp chí: kẻ đôi vàng trên đầu, biểu tượng trong vòng chỉ vàng, dòng nhỏ chữ in, dòng lớn nghiêng; mở gập từ trên xuống
export const HopChuThich: React.FC<{icon?: string; d1?: string; d2?: string; nho?: boolean}> = ({icon, d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.78 : 0.4) * W;
  const t2 = vua(d2 || d1, {maxW: w - 90 * u, max: 88 * u, min: 40 * u, font: SERIF, weight: NGHIENG, dong: 2});
  const t1 = d2 && d1 ? vua(HOA(d1), {maxW: w - 90 * u, max: 32 * u, min: 22 * u, font: SANS, weight: 700, dong: 2, ls: 0.14}) : null;
  const p = lo(f, fps, 0, LOGIAY);
  const q = lo(f, fps, 10, {damping: 12, stiffness: 120});
  const o = 130 * u;
  const chuCai = (d2 || d1).trim().slice(0, 1).toUpperCase() || '§';
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1500 * u}}>
        <div style={{width: w, background: T.cream, boxShadow: bong(u), padding: `${18 * u}px ${44 * u}px ${40 * u}px`, display: 'flex', flexDirection: 'column', alignItems: 'center',
          transformOrigin: 'center top', transform: `rotateX(${(1 - p) * -105}deg)`, opacity: noi(p, [0, 0.1], [0, 1])}}>
          <div style={{alignSelf: 'stretch', height: 4 * u, background: T.gold}}/>
          <div style={{alignSelf: 'stretch', height: 1.5 * u, background: T.gold, marginTop: 5 * u, marginBottom: 30 * u}}/>
          <div style={{width: o, height: o, borderRadius: '50%', border: `${2 * u}px solid ${T.gold}`, background: T.white, display: 'grid', placeItems: 'center', marginBottom: 22 * u,
            transform: `rotateY(${(1 - q) * 180}deg) scale(${0.5 + 0.5 * q})`}}>
            {icon ? <img src={icon} style={{width: o * 0.58, height: o * 0.58, objectFit: 'contain'}}/>
              : <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: o * 0.5, color: T.olive}}>{chuCai}</div>}
          </div>
          {t1 && <div style={{fontFamily: SANS, fontWeight: 700, fontSize: t1.px, letterSpacing: '0.14em', color: T.muted, textAlign: 'center', lineHeight: 1.3, marginBottom: 8 * u}}><Dong l={t1.lines}/></div>}
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: t2.px, color: T.olive, textAlign: 'center', lineHeight: 1.1}}><Dong l={t2.lines}/></div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// trich-dan: trích dẫn kéo ra (pull quote) trên tấm mực đen, ngoặc kép Lora lớn, kẻ dọc vàng mọc theo chữ; từng dòng hiện như mực thấm
export const TrichDanBien: React.FC<{d1?: string; d2?: string; nho?: boolean}> = ({d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.7 : 0.44) * W;
  const t1 = d1 && d2 ? vua(d1, {maxW, max: 42 * u, min: 24 * u, font: SANS, weight: 700, dong: 2}) : null;
  const t2 = vua(d2 || d1, {maxW, max: 92 * u, min: 42 * u, font: SERIF, weight: NGHIENG, dong: 3});
  const p = lo(f, fps, 0, LOGIAY);
  const dongs = [...(t1 ? t1.lines.map((l) => ({l, lon: false})) : []), ...t2.lines.map((l) => ({l, lon: true}))];
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1600 * u}}>
        <div style={{position: 'relative', background: 'rgba(18,18,15,.86)', padding: `${44 * u}px ${56 * u}px ${44 * u}px ${120 * u}px`, boxShadow: bong(u, 1.4),
          transformOrigin: 'left center', transform: `rotateY(${(1 - p) * 55}deg) translateX(${(1 - p) * -80 * u}px)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
          <div style={{position: 'absolute', left: 52 * u, top: 40 * u, bottom: 40 * u, width: 4 * u, background: T.gold, transform: `scaleY(${noi(f, [4, 24], [0, 1])})`, transformOrigin: 'top'}}/>
          <div style={{position: 'absolute', left: 20 * u, top: -70 * u, fontFamily: SERIF, fontWeight: 700, fontSize: 230 * u, lineHeight: 1, color: T.goldLight, opacity: p}}>“</div>
          {dongs.map((d, i) => {
            const q = noi(f, [8 + i * 5, 22 + i * 5], [0, 1]);
            return <div key={i} style={{fontFamily: d.lon ? SERIF : SANS, fontStyle: d.lon ? 'italic' : 'normal', fontWeight: 700, fontSize: d.lon ? t2.px : t1!.px, lineHeight: d.lon ? 1.12 : 1.3,
              color: d.lon ? T.goldLight : T.white, opacity: q, filter: `blur(${(1 - q) * 6 * u}px)`, transform: `translateY(${(1 - q) * 18 * u}px)`, marginBottom: !d.lon && dongs[i + 1]?.lon ? 10 * u : 0}}>{d.l}</div>;
          })}
          <div style={{width: 110 * u * noi(f, [20, 34], [0, 1]), height: 2 * u, background: T.gold, marginTop: 22 * u}}/>
        </div>
      </div>
    </Dat></Canh>
  );
};

// mui-ten: mũi tên cong vẽ tay bằng bút vàng + nhãn giấy chữ nghiêng lật ra
export const MuiTenBut: React.FC<{chu?: string; huong?: string; nho?: boolean}> = ({chu = '', huong = 'xuong', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const ngangH = huong === 'trai' || huong === 'phai';
  const t = vua(chu, {maxW: (doc ? 0.66 : 0.34) * W, max: 76 * u, min: 36 * u, font: SERIF, weight: NGHIENG, dong: 2});
  const p = lo(f, fps, 0, LOGIAY);
  const ve = noi(f, [8, 24], [0, 1]); const dau = noi(f, [22, 28], [0, 1]);
  const goc = {xuong: 0, len: 180, trai: 90, phai: -90}[huong as 'xuong'] ?? 0;
  const dir = {xuong: [0, 1], len: [0, -1], trai: [-1, 0], phai: [1, 0]}[huong as 'xuong'] ?? [0, 1];
  const nhun = f > 28 ? Math.sin((f - 28) / 5) * 12 * u : 0;
  const s = 210 * u;
  const muiTen = (
    <div style={{width: s, height: s, transform: `translate(${dir[0] * nhun}px, ${dir[1] * nhun}px) rotate(${goc}deg)`}}>
      <svg viewBox="0 0 200 200" width={s} height={s} style={{overflow: 'visible', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.35))'}}>
        {[[22, 'rgba(18,18,15,.55)'], [13, T.goldLight]].map(([w, c], k) => <g key={k}>
          <path d="M40 12 C 150 10, 170 90, 104 176" fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve}/>
          <path d="M70 146 L104 180 L130 138" fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" strokeLinejoin="round" opacity={dau}/></g>)}
      </svg>
    </div>
  );
  const nhan = (
    <div style={{background: TOI, padding: `${18 * u}px ${42 * u}px ${22 * u}px`, borderBottom: `${4 * u}px solid ${T.gold}`, boxShadow: bong(u),
      transform: `perspective(${1200 * u}px) rotateY(${(1 - p) * 90}deg) rotate(1.5deg)`, opacity: noi(p, [0, 0.1], [0, 1])}}>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: t.px, lineHeight: 1.12, color: T.goldLight, textAlign: 'center'}}><Dong l={t.lines}/></div>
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

// canh-bao: tấm biển mực đen treo bằng hai dây vàng, gập xuống rồi đung đưa tắt dần; dấu "!" nghiêng Lora
export const BienTreo: React.FC<{chu?: string; nho?: boolean}> = ({chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const dai = chu.length > 24; // câu dài: hộp rộng hơn, cho 3 dòng
  const t = vua(HOA(chu), {maxW: (doc ? (dai ? 0.72 : 0.6) : (dai ? 0.46 : 0.36)) * W, max: 80 * u, min: 40 * u, font: SANS, weight: 700, dong: dai ? 3 : 2});
  const p = lo(f, fps, 0, {damping: 14, stiffness: 120, mass: 0.9});
  const dua = Math.sin(f * 0.32) * 7 * Math.exp(-f / 16);
  const day = 90 * u;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', transformOrigin: 'center top', transform: `rotate(${dua}deg)`, perspective: 1400 * u}}>
        <svg width={300 * u} height={day} viewBox="0 0 300 90" style={{opacity: p}}>
          <path d="M150 4 L20 88 M150 4 L280 88" stroke={T.gold} strokeWidth={3} fill="none"/><circle cx="150" cy="6" r="6" fill={T.gold}/></svg>
        <div style={{background: TOI, border: `${2 * u}px solid ${T.gold}`, outline: `${1.5 * u}px solid rgba(242,220,122,.35)`, outlineOffset: -12 * u, boxShadow: bong(u, 1.5),
          padding: `${26 * u}px ${48 * u}px`, display: 'flex', alignItems: 'center', gap: 30 * u, marginTop: -4 * u,
          transformOrigin: 'center top', transform: `rotateX(${(1 - p) * -95}deg)`}}>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: Math.max(t.px * 1.7, 110 * u), lineHeight: 1, color: T.goldLight, paddingRight: 26 * u, borderRight: `${1.5 * u}px solid rgba(242,220,122,.5)`}}>!</div>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: t.px, lineHeight: 1.1, color: T.white}}><Dong l={t.lines}/></div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// bong-thoai: bóng thoại giấy trắng viền chỉ, ngoặc kép vàng ở góc, chữ nghiêng mực; bật ra từ đuôi và xoay nhẹ về chỗ
export const BongThoaiGiay: React.FC<{chu?: string; duoi?: string; nho?: boolean}> = ({chu = '', duoi = 'phai', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const t = vua(chu, {maxW: (doc ? 0.68 : 0.38) * W, max: 70 * u, min: 34 * u, font: SERIF, weight: 'italic 600', dong: 3});
  const p = lo(f, fps, 0, {damping: 11, stiffness: 150, mass: 0.8});
  const phai = duoi !== 'trai';
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', transformOrigin: phai ? '80% 115%' : '20% 115%',
        transform: `perspective(${1200 * u}px) scale(${noi(p, [0, 1], [0.25, 1])}) rotateY(${(1 - p) * (phai ? -35 : 35)}deg) rotate(${phai ? 1.5 : -1.5}deg)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
        <div style={{background: T.white, border: `${2 * u}px solid ${T.line}`, borderRadius: 26 * u, padding: `${38 * u}px ${58 * u}px`, boxShadow: bong(u), position: 'relative'}}>
          <div style={{position: 'absolute', left: 18 * u, top: -8 * u, fontFamily: SERIF, fontWeight: 700, fontSize: 96 * u, lineHeight: 1, color: T.gold}}>“</div>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: t.px, lineHeight: 1.2, color: T.ink, textAlign: 'center'}}><Dong l={t.lines}/></div>
        </div>
        <svg width={80 * u} height={64 * u} viewBox="0 0 80 64" style={{position: 'absolute', bottom: -58 * u, [phai ? 'right' : 'left']: 80 * u, transform: phai ? undefined : 'scaleX(-1)'} as React.CSSProperties}>
          <path d="M2 0 L60 0 L76 60 Z" fill={T.white}/><path d="M60 2 L76 60 L4 2" fill="none" stroke={T.line} strokeWidth={2.5}/></svg>
      </div>
    </Dat></Canh>
  );
};

// thong-bao: phiếu báo giấy trắng: dải đầu kem (tên ứng dụng chữ in + giờ nghiêng), chữ lồng ô mực đen; trượt xuống gập lại
export const PhieuBao: React.FC<{app?: string; td?: string; nd?: string; icon?: string; nho?: boolean}> = ({app = '', td = '', nd = '', icon, nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.84 : 0.42) * W; const o = 96 * u;
  const tw = w - o - 100 * u;
  const tt = vua(td, {maxW: tw, max: 44 * u, min: 28 * u, font: SANS, weight: 700, dong: 1});
  const tn = vua(nd, {maxW: tw, max: 38 * u, min: 24 * u, font: SERIF, weight: 'italic 500', dong: 3});
  const p = lo(f, fps, 0, {damping: 14, stiffness: 120, mass: 0.9});
  const ke = noi(f, [10, 30], [0, 1]);
  const ky = (app.trim()[0] || '·').toUpperCase();
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1400 * u}}>
        <div style={{width: w, background: T.white, borderRadius: 10 * u, boxShadow: bong(u, 1.3), overflow: 'hidden',
          transformOrigin: 'center top', transform: `translateY(${(1 - p) * -140 * u}px) rotateX(${(1 - p) * 80}deg)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
          <div style={{background: T.cream, padding: `${14 * u}px ${32 * u}px`, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', position: 'relative'}}>
            <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 24 * u, letterSpacing: '0.16em', color: T.olive}}>{HOA(app)}</span>
            <span style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 24 * u, color: T.muted}}>vừa xong</span>
            <div style={{position: 'absolute', left: 0, bottom: 0, height: 2 * u, width: `${ke * 100}%`, background: T.gold}}/>
          </div>
          <div style={{display: 'flex', gap: 28 * u, padding: `${26 * u}px ${32 * u}px ${30 * u}px`, alignItems: 'flex-start'}}>
            <div style={{width: o, height: o, flexShrink: 0, background: T.ink, display: 'grid', placeItems: 'center'}}>
              {icon ? <img src={icon} style={{width: o * 0.6, height: o * 0.6, objectFit: 'contain'}}/>
                : <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: o * 0.56, color: T.goldLight}}>{ky}</div>}
            </div>
            <div style={{flex: 1, minWidth: 0}}>
              {td && <div style={{fontFamily: SANS, fontWeight: 700, fontSize: tt.px, color: T.ink, lineHeight: 1.2, marginBottom: 6 * u}}>{tt.lines[0]}</div>}
              <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: tn.px, color: '#3B382C', lineHeight: 1.3}}><Dong l={tn.lines}/></div>
            </div>
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// go-chu: tờ giấy kẻ dòng (lề vàng) nhô lên như từ máy đánh chữ, chữ Lora hiện từng ký tự, con trỏ mảnh vàng
export const GiayDanhMay: React.FC<{chu?: string; nho?: boolean}> = ({chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.7 : 0.42) * W;
  const t = vua(chu, {maxW, max: 60 * u, min: 30 * u, font: SERIF, weight: 500, dong: 4});
  const lh = t.px * 1.45;
  const p = lo(f, fps, 0, {damping: 20, stiffness: 90});
  const tong = t.lines.join(' ').length;
  const n = Math.floor(noi(f, [10, 10 + Math.max(12, Math.min(tong * 1.4, b.D * 0.55))], [0, tong]));
  const w = Math.max(...t.lines.map((l) => doChu(l, t.px, SERIF, 500))) + 20 * u;
  const nhay = Math.floor(f / 8) % 2 === 0 || n < tong;
  let con = n; let daDat = false;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1300 * u}}>
        <div style={{position: 'relative', background: T.white, boxShadow: bong(u), padding: `${lh * 0.55}px ${48 * u}px ${lh * 0.55}px ${96 * u}px`,
          backgroundImage: `repeating-linear-gradient(180deg, transparent 0 ${lh - 2 * u}px, #E9DFBA ${lh - 2 * u}px ${lh}px)`, backgroundPosition: `0 ${lh * 0.55 + t.px * 0.12}px`,
          clipPath: `inset(${(1 - p) * 100}% 0 0 0)`, transformOrigin: 'center bottom', transform: `rotateX(${(1 - p) * 30}deg) translateY(${(1 - p) * 60 * u}px) rotate(-0.8deg)`}}>
          <div style={{position: 'absolute', left: 66 * u, top: 0, bottom: 0, width: 2 * u, background: T.gold}}/>
          <div style={{width: w, fontFamily: SERIF, fontWeight: 500, fontSize: t.px, lineHeight: `${lh}px`, color: T.ink}}>
            {t.lines.map((l, i) => {
              const k = Math.max(0, Math.min(l.length, con));
              const troDay = !daDat && (con <= l.length || i === t.lines.length - 1);
              if (troDay) daDat = true;
              con -= l.length + 1;
              return <div key={i} style={{height: lh, whiteSpace: 'pre'}}>{l.slice(0, k)}
                {troDay && nhay && <span style={{display: 'inline-block', width: 4 * u, height: t.px * 1.05, background: T.gold, verticalAlign: 'text-bottom', marginLeft: 3 * u}}/>}</div>;
            })}
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// emoji-noi: biểu tượng lật nảy giữa các vòng chỉ vàng lan ra như gợn mực, tia nét ngắn tỏa quanh
export const GonMuc: React.FC<{icon?: string; co?: number; nho?: boolean}> = ({icon, co = 260, nho}) => {
  const b = useBo(); const {u, f, fps} = b;
  const s = Math.max(170, Math.min(320, co)) * u * (nho ? 0.8 : 1);
  const p = lo(f, fps, 0, {damping: 9, stiffness: 140, mass: 0.8});
  const tia = lo(f, fps, 5, {damping: 14, stiffness: 160});
  const troi = Math.sin(f / 10) * 9 * u;
  const R = s * 0.95;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', width: s * 2.2, height: s * 2.2, display: 'grid', placeItems: 'center'}}>
        {[0, 1, 2].map((i) => {
          const k = ((f + i * 16) % 48) / 48;
          return <div key={i} style={{position: 'absolute', width: s * 1.1, height: s * 1.1, borderRadius: '50%', border: `${2.5 * u}px solid ${T.gold}`,
            transform: `scale(${0.7 + k * 1.2})`, opacity: (1 - k) * 0.85 * noi(f, [0, 8], [0, 1])}}/>;
        })}
        <svg width={s * 2.2} height={s * 2.2} viewBox={`${-s * 1.1} ${-s * 1.1} ${s * 2.2} ${s * 2.2}`} style={{position: 'absolute', inset: 0}}>
          {Array.from({length: 10}, (_, i) => {
            const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r0 = R * (0.72 + 0.28 * tia), r1 = r0 + 38 * u * tia;
            return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke={T.gold} strokeWidth={6 * u} strokeLinecap="round" opacity={tia}/>;
          })}
        </svg>
        <div style={{transform: `translateY(${troi}px) scale(${p}) rotateY(${(1 - p) * -200}deg)`, filter: 'drop-shadow(0 14px 18px rgba(30,26,12,.35))'}}>
          {icon ? <img src={icon} style={{width: s, height: s, objectFit: 'contain'}}/>
            : <svg width={s} height={s} viewBox="0 0 100 100"><g stroke={T.gold} strokeWidth={9} strokeLinecap="round">
              <line x1="50" y1="8" x2="50" y2="92"/><line x1="14" y1="29" x2="86" y2="71"/><line x1="14" y1="71" x2="86" y2="29"/></g></svg>}
        </div>
      </div>
    </Dat></Canh>
  );
};

// the-anh: ảnh dán kiểu sổ tay: viền trắng, lề dưới dày ghi chú nghiêng, hai mẩu băng dính vàng; được thả xuống, xoay rồi nằm yên
export const AnhDan: React.FC<{anh?: string; chu?: string; nho?: boolean}> = ({anh, chu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const w = (doc ? 0.76 : 0.38) * W * (nho ? 0.75 : 1); const h = w * (doc ? 0.78 : 0.66);
  const p = lo(f, fps, 0, {damping: 15, stiffness: 85, mass: 1});
  const t = chu ? vua(chu, {maxW: w - 40 * u, max: 44 * u, min: 24 * u, font: SERIF, weight: NGHIENG, dong: 2}) : null;
  const bang = (trai: boolean) => <div style={{position: 'absolute', top: -22 * u, [trai ? 'left' : 'right']: -30 * u, width: 150 * u, height: 46 * u, background: 'rgba(242,220,122,.78)',
    transform: `rotate(${trai ? -32 : 32}deg)`, boxShadow: '0 2px 4px rgba(0,0,0,.12)', opacity: noi(f, [14, 20], [0, 1])} as React.CSSProperties}/>;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 1700 * u}}>
        <div style={{position: 'relative', background: T.white, padding: `${18 * u}px ${18 * u}px ${t ? 16 * u : 18 * u}px`, boxShadow: bong(u, 1.4),
          transform: `translateY(${(1 - p) * -260 * u}px) rotate(${-3 - (1 - p) * 14}deg) rotateX(${(1 - p) * 40}deg) scale(${1 + (1 - p) * 0.2})`, opacity: noi(p, [0, 0.12], [0, 1])}}>
          {bang(true)}{bang(false)}
          <div style={{width: w, height: h, overflow: 'hidden', position: 'relative', background: T.cream}}>
            {anh ? <img src={anh} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.12 - 0.08 * noi(f, [0, b.D], [0, 1])})`}}/>
              : <svg viewBox="0 0 160 100" style={{position: 'absolute', left: '28%', top: '22%', width: '44%', height: '56%'}}>
                <circle cx="118" cy="26" r="11" fill="none" stroke={T.gold} strokeWidth="3"/><path d="M6 92 L52 38 L80 70 L100 52 L154 92 Z" fill="none" stroke={T.olive} strokeWidth="3" strokeLinejoin="round"/></svg>}
          </div>
          {t && <div style={{width: w, paddingTop: 16 * u, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: t.px, color: T.ink, textAlign: 'center', lineHeight: 1.2}}><Dong l={t.lines}/></div>}
        </div>
      </div>
    </Dat></Canh>
  );
};

// chu-sau-nguoi: tít bìa tạp chí khổng lồ: dòng 1 chữ in trắng trượt từ trái, dòng 2 nghiêng Lora vàng trượt từ phải (xoay trục đứng)
export const TitBia: React.FC<{d1?: string; d2?: string}> = ({d1 = '', d2 = ''}) => {
  const b = useBo(); const {u, f, fps, doc, W, H} = b;
  const ls = [d1, d2].map((x) => String(x || '').trim()).filter(Boolean);
  const maxW = W * (doc ? 0.92 : 0.86);
  const kieu = (i: number) => (i === ls.length - 1 && ls.length > 1 ? {font: SERIF, weight: NGHIENG} : {font: SANS, weight: 700});
  const pxs = ls.map((l, i) => vua(i === ls.length - 1 && ls.length > 1 ? l : HOA(l), {maxW, max: (doc ? 280 : 320) * u, min: 80 * u, ...kieu(i), dong: 1, ls: -0.03}).px);
  return (
    <Canh trong>
      <div style={{position: 'absolute', left: 0, width: W, top: H * (doc ? 0.15 : 0.07), display: 'flex', flexDirection: 'column', alignItems: 'center', perspective: 2000 * u}}>
        {ls.map((l, i) => {
          const q = lo(f, fps, i * 7, {damping: 18, stiffness: 85, mass: 1});
          const nghieng = i === ls.length - 1 && ls.length > 1;
          const trai = i % 2 === 0;
          return <div key={i} style={{fontFamily: nghieng ? SERIF : SANS, fontStyle: nghieng ? 'italic' : 'normal', fontWeight: 700, fontSize: pxs[i], lineHeight: 1.02, whiteSpace: 'nowrap',
            letterSpacing: '-0.03em', color: nghieng ? T.goldLight : T.white, opacity: noi(q, [0, 0.25], [0, 1]), marginTop: i ? -pxs[i] * 0.06 : 0,
            transformOrigin: trai ? 'left center' : 'right center', transform: `translateX(${(1 - q) * (trai ? -1 : 1) * 260 * u}px) rotateY(${(1 - q) * (trai ? 70 : -70)}deg)`,
            textShadow: `0 ${6 * u}px ${26 * u}px rgba(0,0,0,.45)`}}>{nghieng ? l : HOA(l)}</div>;
        })}
      </div>
    </Canh>
  );
};

// ================= CẢNH BẢNG (toàn màn; nho = bản gọn dải trên khi đang chiếu cảnh quay màn hình) =================

// the-viec: phiếu thư viện (index card) kẻ dòng, số nghiêng vàng ở góc, lần lượt được thả xuống bàn, mỗi phiếu lệch một góc
export const PhieuThe: React.FC<{muc?: string[]; cot?: number; at?: number[]; nho?: boolean; transparent?: boolean}> = ({muc = [], cot, at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const cols = nho ? (doc && n > 3 ? Math.ceil(n / 2) : n) : doc ? (n <= 4 ? 1 : 2) : Math.min(3, cot && cot > 1 ? cot : n <= 4 ? 2 : 3);
  const rows = Math.ceil(n / cols); const gap = (nho ? 18 : 40) * u;
  const tw = (bx.w - gap * (cols - 1)) / cols;
  const th = Math.min((bx.h - gap * (rows - 1)) / rows, tw * (doc && !nho ? (cols === 1 ? 0.34 : 0.8) : nho ? 0.8 : 0.62));
  const pad = Math.min(th * 0.14, 40 * u);
  const so = Math.min(th * 0.3, 96 * u);
  const px = vuaNhieu(muc, {maxW: tw - pad * 2, max: Math.min(th * 0.26, (nho ? 46 : 70) * u), min: 20 * u, font: SANS, weight: 700, dong: 3});
  const lh = px * 1.3;
  return (
    <Canh trong={transparent} nen="kem" trang="01"><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, ${tw}px)`, gap, perspective: 2200 * u}}>
        {muc.map((m, i) => {
          const t0 = moc(i, at, 4, 7);
          const q = lo(f, fps, t0, {damping: 13, stiffness: 110, mass: 0.9});
          const lech = [-2.2, 1.6, -1, 2.4, -1.8, 1.2][i % 6];
          return <div key={i} style={{height: th, position: 'relative', background: T.white, boxShadow: bong(u, nho ? 0.7 : 1), padding: pad, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            borderTop: `${5 * u}px solid ${T.gold}`, backgroundImage: `repeating-linear-gradient(180deg, transparent 0 ${lh - 1.5 * u}px, #EFE6C6 ${lh - 1.5 * u}px ${lh}px)`,
            transform: `translateY(${(1 - q) * -180 * u}px) rotate(${lech + (1 - q) * lech * 5}deg) rotateX(${(1 - q) * 50}deg) scale(${1 + (1 - q) * 0.25})`, opacity: noi(q, [0, 0.12], [0, 1])}}>
            <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: so, lineHeight: 0.9, color: T.gold}}>{String(i + 1).padStart(2, '0')}</div>
            <div style={{fontFamily: SANS, fontWeight: 700, fontSize: px, lineHeight: 1.15, color: T.ink}}><Dong l={ngat(m, px, tw - pad * 2, SANS, 700)}/></div>
          </div>;
        })}
      </div>
    </Dat></Canh>
  );
};

// checklist: trang danh mục: tít nghiêng ô liu, kẻ chỉ, ô vuông mực mảnh, dấu tích vàng vẽ tay vượt khỏi ô đúng lúc nói; hàng gấp lên từ mép dưới
export const DanhMucTich: React.FC<{td?: string; muc?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({td = '', muc = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const hai = !doc && (nho ? n > 3 : n > 4);
  const w = nho ? bx.w : bx.w * (doc ? 1 : hai ? 1 : 0.72);
  const cw = hai ? (w - 60 * u) / 2 : w;
  const tt = td ? vua(td, {maxW: w - 40 * u, max: (nho ? 52 : 92) * u, min: 28 * u, font: SERIF, weight: NGHIENG, dong: 2}) : null;
  const tH = tt ? tt.lines.length * tt.px * 1.15 + (nho ? 26 : 50) * u : 0;
  const soHang = hai ? Math.ceil(n / 2) : n;
  const hang = Math.min((bx.h - tH - (nho ? 50 : 30) * u) / soHang, (nho ? 86 : 175) * u);
  const o = Math.min(hang * 0.5, 72 * u);
  const px = vuaNhieu(muc, {maxW: cw - o - 50 * u, max: Math.min(hang * 0.46, (nho ? 44 : 74) * u), min: 20 * u, font: SANS, weight: 700, dong: 2});
  return (
    <Canh trong={transparent} nen="kem" trang="02"><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{width: w, ...(nho ? {background: T.white, boxShadow: bong(u), padding: `${22 * u}px ${32 * u}px`, width: w + 64 * u} : {})}}>
        {tt && <div style={{marginBottom: (nho ? 14 : 30) * u, opacity: noi(f, [0, 10], [0, 1]), transform: `translateY(${noi(f, [0, 14], [20, 0]) * u}px)`}}>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: tt.px, lineHeight: 1.12, color: T.olive}}><Dong l={tt.lines}/></div>
          <div style={{height: 2 * u, background: T.gold, width: `${noi(f, [4, 22], [0, 100])}%`, marginTop: 12 * u}}/>
        </div>}
        <div style={{display: 'grid', gridTemplateColumns: hai ? `${cw}px ${cw}px` : `${cw}px`, columnGap: 60 * u, perspective: 1600 * u}}>
          {muc.map((m, i) => {
            const t0 = moc(i, at, 10, 8);
            const q = lo(f, fps, Math.max(0, t0 - 8), LOGIAY);
            const ve = noi(f, [t0, t0 + 10], [0, 1]);
            return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 32 * u, minHeight: hang, borderBottom: `${1.5 * u}px solid ${T.line}`,
              transformOrigin: 'center bottom', transform: `rotateX(${(1 - q) * -90}deg)`, opacity: noi(q, [0, 0.2], [0, 1])}}>
              <div style={{width: o, height: o, flexShrink: 0, border: `${2.5 * u}px solid ${T.ink}`, position: 'relative'}}>
                <svg viewBox="0 0 40 40" style={{position: 'absolute', left: -o * 0.05, top: -o * 0.42, width: o * 1.45, height: o * 1.45, overflow: 'visible'}}>
                  <path d="M6 22 C 10 26, 14 31, 17 35 C 22 24, 30 12, 42 2" fill="none" stroke={T.gold} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve}/></svg>
              </div>
              <div style={{fontFamily: SANS, fontWeight: 700, fontSize: px, lineHeight: 1.18, color: ve > 0.3 ? T.ink : T.muted}}><Dong l={ngat(m, px, cw - o - 50 * u, SANS, 700)}/></div>
            </div>;
          })}
        </div>
      </div>
    </Dat></Canh>
  );
};

// the-nhom: trang mở chuyên mục: tấm bìa mực đen có khung chỉ vàng lồng trong, nhãn chữ in giữa hai vạch, tít nghiêng vàng, mục đánh số La Mã; mở ra như bìa sách
export const ChuyenMuc: React.FC<{nhan?: string; td?: string; muc?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({nhan = '', td = '', muc = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, muc.length);
  const hai = !nho && !doc ? n > 3 : nho ? n > 2 : n > 5;
  const w = bx.w * (nho ? 1 : doc ? 1 : 0.86); const h = bx.h * (nho ? 1 : 0.98);
  const pad = (nho ? 26 : 60) * u;
  const tt = vua(td, {maxW: w - pad * 2, max: (nho ? 56 : 110) * u, min: 28 * u, font: SERIF, weight: NGHIENG, dong: 2});
  const nh = (nho ? 22 : 30) * u;
  const tH = tt.lines.length * tt.px * 1.12 + (nhan ? nh * 2 : 0) + (nho ? 30 : 70) * u;
  const cw = hai ? (w - pad * 2 - 50 * u) / 2 : w - pad * 2;
  const soHang = hai ? Math.ceil(n / 2) : n;
  const hm = (h - tH - pad * 2) / soHang;
  const px = vuaNhieu(muc, {maxW: cw - 80 * u, max: Math.min(hm * 0.5, (nho ? 40 : 74) * u), min: 18 * u, font: SANS, weight: 700, dong: 2});
  const p = lo(f, fps, 0, LOGIAY);
  return (
    <Canh trong={transparent} nen="kem" trang="03"><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{perspective: 2400 * u}}>
        <div style={{width: w, background: TOI, boxShadow: bong(u, 1.6), padding: pad, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center',
          transformOrigin: 'left center', transform: `rotateY(${(1 - p) * -110}deg)`, opacity: noi(p, [0, 0.1], [0, 1])}}>
          <div style={{position: 'absolute', inset: 14 * u, border: `${1.5 * u}px solid rgba(214,182,62,.6)`, pointerEvents: 'none'}}/>
          {nhan && <div style={{display: 'flex', alignItems: 'center', gap: 18 * u, marginBottom: 10 * u}}>
            <div style={{width: 70 * u, height: 1.5 * u, background: T.gold}}/><div style={{fontFamily: SANS, fontWeight: 700, fontSize: nh, letterSpacing: '0.24em', color: T.goldLight}}>{HOA(nhan)}</div>
            <div style={{width: 70 * u, height: 1.5 * u, background: T.gold}}/></div>}
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: tt.px, lineHeight: 1.1, color: T.goldLight, textAlign: 'center'}}><Dong l={tt.lines}/></div>
          <div style={{width: 160 * u * noi(f, [8, 22], [0, 1]), height: 2 * u, background: T.gold, margin: `${(nho ? 14 : 30) * u}px 0`}}/>
          <div style={{display: 'grid', gridTemplateColumns: hai ? `${cw}px ${cw}px` : `${cw}px`, columnGap: 50 * u, rowGap: (nho ? 8 : 26) * u}}>
            {muc.map((m, i) => {
              const q = lo(f, fps, moc(i, at, 12, 6), {damping: 16, stiffness: 120});
              return <div key={i} style={{display: 'flex', alignItems: 'baseline', gap: 22 * u, opacity: q, transform: `translateY(${(1 - q) * 26 * u}px)`}}>
                <div style={{width: px * 1.7, flexShrink: 0, textAlign: 'right', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: px * 0.95, color: T.gold}}>{LA_MA[i] ?? i + 1}.</div>
                <div style={{fontFamily: SANS, fontWeight: 700, fontSize: px, lineHeight: 1.15, color: T.white}}><Dong l={ngat(m, px, cw - 80 * u, SANS, 700)}/></div>
              </div>;
            })}
          </div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// so-do-nhanh: bản đồ ý: thẻ mực đen giữa (chữ nghiêng vàng hoặc biểu tượng), nét cong chỉ vàng, các ghi chú giấy lệch góc bay từ tâm ra
export const BanDoY: React.FC<{icon?: string; goc?: string; nhanh?: string[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({icon, goc = '', nhanh = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, nhanh.length);
  const p = lo(f, fps, 0, {damping: 14, stiffness: 120});
  const cw0 = (nho ? 170 : 300) * u;
  const tg = goc ? vua(goc, {maxW: cw0 - 40 * u, max: (nho ? 34 : 56) * u, min: 18 * u, font: SERIF, weight: NGHIENG, dong: 3}) : null;
  const tam = (
    <div style={{width: cw0, minHeight: cw0 * 0.62, background: TOI, borderRadius: 10 * u, boxShadow: bong(u, 1.3), display: 'grid', placeItems: 'center', padding: 18 * u,
      border: `${2 * u}px solid ${T.gold}`, transform: `perspective(${1000 * u}px) rotateX(${(1 - p) * 80}deg) scale(${0.6 + 0.4 * p})`, opacity: noi(p, [0, 0.15], [0, 1])}}>
      {icon ? <img src={icon} style={{width: cw0 * 0.42, height: cw0 * 0.42, objectFit: 'contain'}}/>
        : tg ? <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: tg.px, lineHeight: 1.1, color: T.goldLight, textAlign: 'center'}}><Dong l={tg.lines}/></div>
          : <svg width={cw0 * 0.36} height={cw0 * 0.36} viewBox="0 0 100 100"><g stroke={T.goldLight} strokeWidth={9} strokeLinecap="round"><line x1="50" y1="8" x2="50" y2="92"/><line x1="14" y1="29" x2="86" y2="71"/><line x1="14" y1="71" x2="86" y2="29"/></g></svg>}
    </div>
  );
  const the = (m: string, i: number, cw: number, px: number, q: number, x = 0, y = 0) => (
    <div key={i} style={{position: nho ? 'relative' : 'absolute', left: nho ? undefined : x, top: nho ? undefined : y,
      transform: `${nho ? '' : 'translate(-50%, -50%) '}translate(${nho ? (1 - q) * -100 * u : 0}px, 0) rotate(${[-2, 1.6, -1.2, 2.2, -1.6, 1][i % 6] * q + (1 - q) * 25}deg) scale(${0.4 + 0.6 * q})`, opacity: noi(q, [0, 0.15], [0, 1])}}>
      <div style={{width: cw, background: T.white, boxShadow: bong(u, 0.8), padding: `${(nho ? 14 : 24) * u}px ${(nho ? 16 : 26) * u}px`, borderLeft: `${6 * u}px solid ${T.gold}`}}>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: px, lineHeight: 1.15, color: T.ink, textAlign: 'center'}}><Dong l={ngat(m, px, cw - (nho ? 38 : 58) * u, SANS, 700)}/></div>
      </div>
    </div>
  );
  if (nho) {
    const cw = (bx.w - cw0 - 24 * u * n) / n;
    const px = vuaNhieu(nhanh, {maxW: cw - 38 * u, max: 34 * u, min: 16 * u, font: SANS, weight: 700, dong: 3});
    return (
      <Canh trong={transparent}><Dat vi="tren">
        <div style={{display: 'flex', alignItems: 'center', gap: 24 * u, position: 'relative'}}>
          {tam}
          <svg style={{position: 'absolute', left: cw0, top: 0, overflow: 'visible'}} width={bx.w - cw0} height={10}>
            <path d={`M0 0 C ${60 * u} ${-30 * u}, ${120 * u} ${30 * u}, ${bx.w - cw0} 0`} stroke={T.gold} strokeWidth={2.5 * u} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - noi(f, [4, 18], [0, 1])}/></svg>
          {nhanh.map((m, i) => the(m, i, cw, px, lo(f, fps, moc(i, at, 8, 5), {damping: 13, stiffness: 120})))}
        </div>
      </Dat></Canh>
    );
  }
  const rx = bx.w * (doc ? 0.27 : 0.36), ry = bx.h * (doc ? 0.43 : 0.36);
  const cw = doc ? bx.w * 0.47 : Math.min(bx.w * 0.29, 440 * u);
  const px = vuaNhieu(nhanh, {maxW: cw - 58 * u, max: (doc ? 58 : 56) * u, min: 20 * u, font: SANS, weight: 700, dong: 3});
  const goc0 = n % 2 === 0 ? 180 / n : 0;
  // dọc: cây ý — thẻ lõi ở trên, các ghi chú xếp 2 cột bên dưới; ngang: tỏa quanh lõi
  const cotD = n >= 3 ? 2 : 1, hangD = Math.ceil(n / cotD);
  const yTam = doc ? -bx.h * 0.38 : 0;
  const vt = nhanh.map((_, i) => {
    if (doc) {
      const c = cotD === 2 ? (i % 2 ? 1 : -1) : 0; const rr = Math.floor(i / cotD); const le = cotD === 2 && n % 2 === 1 && i === n - 1;
      return [le ? 0 : c * bx.w * 0.255, -bx.h * 0.16 + (rr + 0.5) * (bx.h * 0.66 / hangD)];
    }
    const a = ((i * 360) / n - 90 + goc0) * Math.PI / 180; return [Math.cos(a) * rx, Math.sin(a) * ry];
  });
  return (
    <Canh trong={transparent} nen="kem" trang="04">
      <div style={{position: 'absolute', left: b.W / 2, top: b.H / 2}}>
        <svg style={{position: 'absolute', left: -bx.w / 2, top: -bx.h / 2, overflow: 'visible'}} width={bx.w} height={bx.h}>
          {vt.map(([x, y], i) => {
            const t0 = moc(i, at, 6, 5); const ve = noi(f, [t0, t0 + 14], [0, 1]);
            const cx = bx.w / 2, cy = bx.h / 2 + yTam; const dx = x, dy = y - yTam;
            const mx = doc ? cx + dx : cx + dx * 0.5 - dy * 0.18, my = doc ? cy : cy + dy * 0.5 + dx * 0.18;
            return <path key={i} d={`M${cx} ${cy} Q ${mx} ${my} ${cx + x} ${bx.h / 2 + y}`} fill="none" stroke={T.gold} strokeWidth={3 * u} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ve}/>;
          })}
        </svg>
        <div style={{position: 'absolute', top: yTam, transform: 'translate(-50%, -50%)', zIndex: 2}}>{tam}</div>
        {vt.map(([x, y], i) => { const q = lo(f, fps, moc(i, at, 6, 5) + 6, {damping: 13, stiffness: 110}); return the(nhanh[i], i, cw, px, q, x * q, yTam + (y - yTam) * q); })}
      </div>
    </Canh>
  );
};

// so-sanh: hai trang sách mở từ gáy: trang trái kem nhạt (gạch ngang mảnh), trang phải trắng có tích vàng; gáy giữa có bóng nếp gấp (dọc: hai trang chồng, gáy nằm ngang)
export const TrangDoi: React.FC<{lt?: string; lm?: string[]; rt?: string; rm?: string[]; hienTu?: number; nho?: boolean; transparent?: boolean}> = ({lt = '', lm = [], rt = '', rm = [], hienTu, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const chong = doc && !nho;
  const pw = chong ? bx.w : bx.w / 2; const ph = chong ? b.H * 0.39 : bx.h * (nho ? 1 : 0.9); // dọc: hai trang chồng, mỗi trang ~39% chiều cao
  const pad = (nho ? 22 : 50) * u;
  const nmax = Math.max(1, lm.length, rm.length);
  const tpx = vuaNhieu([lt, rt], {maxW: pw - pad * 2, max: (nho ? 40 : 76) * u, min: 22 * u, font: SERIF, weight: NGHIENG, dong: 2});
  const hm = (ph - tpx * 2.5 - pad * 2) / nmax;
  const px = vuaNhieu([...lm, ...rm], {maxW: pw - pad * 2 - 70 * u, max: Math.min(hm * 0.5, (nho ? 30 : 56) * u), min: 16 * u, font: SANS, weight: 700, dong: 2});
  const tR = hienTu != null ? Math.round(hienTu * fps / 1000) : 16;
  const pL = lo(f, fps, 0, LOGIAY); const pR = lo(f, fps, tR, LOGIAY);
  const trang = (phai: boolean) => {
    const pp = phai ? pR : pL; const ms = phai ? rm : lm;
    const xoay = chong ? `rotateX(${(1 - pp) * (phai ? 100 : -100)}deg)` : `rotateY(${(1 - pp) * (phai ? -100 : 100)}deg)`;
    const nep = chong ? `linear-gradient(${phai ? 180 : 0}deg, rgba(60,50,20,.22), transparent 14%)` : `linear-gradient(${phai ? 90 : 270}deg, rgba(60,50,20,.22), transparent 14%)`;
    return <div style={{width: pw, height: ph, background: phai ? T.white : '#F1EBD6', backgroundImage: nep, padding: pad, display: 'flex', flexDirection: 'column', gap: 10 * u,
      transformOrigin: chong ? (phai ? 'center top' : 'center bottom') : (phai ? 'left center' : 'right center'), transform: xoay, opacity: noi(pp, [0, 0.1], [0, 1]), boxShadow: bong(u, 0.8)}}>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: tpx, lineHeight: 1.1, color: phai ? T.olive : T.muted, paddingBottom: 12 * u, borderBottom: `${2 * u}px solid ${phai ? T.gold : T.line}`}}>
        <Dong l={ngat(phai ? rt : lt, tpx, pw - pad * 2, SERIF, NGHIENG)}/></div>
      {ms.map((m, i) => {
        const q = noi(f, [(phai ? tR : 0) + 10 + i * 5, (phai ? tR : 0) + 22 + i * 5], [0, 1]);
        return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22 * u, minHeight: hm * 0.85, opacity: q, transform: `translateX(${(1 - q) * (phai ? 30 : -30) * u}px)`}}>
          <svg width={px * 1.1} height={px * 1.1} viewBox="0 0 40 40" style={{flexShrink: 0}}>
            {phai ? <path d="M5 22 C 9 26, 13 31, 16 35 C 21 24, 28 13, 38 4" fill="none" stroke={T.gold} strokeWidth={6} strokeLinecap="round"/>
              : <path d="M6 20 L34 20" stroke={T.muted} strokeWidth={5} strokeLinecap="round"/>}</svg>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: px, lineHeight: 1.18, color: phai ? T.ink : T.muted, textDecoration: phai ? undefined : `line-through ${T.line}`}}>
            <Dong l={ngat(m, px, pw - pad * 2 - 70 * u, SANS, 700)}/></div>
        </div>;
      })}
    </div>;
  };
  return (
    <Canh trong={transparent} nen="kem" trang="05"><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{display: 'flex', flexDirection: chong ? 'column' : 'row', perspective: 2600 * u, position: 'relative'}}>
        {trang(false)}{trang(true)}
        <div style={{position: 'absolute', [chong ? 'top' : 'left']: '50%', [chong ? 'left' : 'top']: 0, [chong ? 'width' : 'height']: '100%', [chong ? 'height' : 'width']: 2 * u, background: 'rgba(121,102,45,.35)'} as React.CSSProperties}/>
      </div>
    </Dat></Canh>
  );
};

// bieu-do-cot: biểu đồ thanh ngang kiểu báo: nhãn chữ in bên trái, thanh phẳng mọc sang phải, số nghiêng Lora ở đầu thanh; thanh lớn nhất vàng
export const BieuDoBao: React.FC<{td?: string; dv?: string; cot?: {nhan: string; v: number}[]; nho?: boolean; transparent?: boolean}> = ({td = '', dv = '', cot = [], nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, cot.length);
  const tt = td ? vua(td, {maxW: bx.w, max: (nho ? 44 : 88) * u, min: 26 * u, font: SERIF, weight: NGHIENG, dong: 2}) : null;
  const tH = tt ? tt.lines.length * tt.px * 1.15 + (nho ? 20 : 44) * u : 0;
  const hang = Math.min((bx.h - tH) / n, (nho ? 90 : 210) * u);
  const nw = bx.w * (doc ? 0.3 : 0.26);
  const npx = vuaNhieu(cot.map((c) => HOA(c.nhan)), {maxW: nw - 20 * u, max: Math.min(hang * 0.32, (nho ? 30 : 46) * u), min: 14 * u, font: SANS, weight: 700, dong: 2, ls: 0.06});
  const vmax = Math.max(...cot.map((c) => c.v), 1e-9);
  const vpx = Math.min(hang * 0.5, (nho ? 48 : 92) * u);
  const fmt = (x: number, ref: number) => (Number.isInteger(ref) ? Math.round(x).toLocaleString('vi-VN') : x.toFixed(1).replace('.', ','));
  const vW = Math.max(...cot.map((c) => doChu(fmt(c.v, c.v) + dv, vpx, SERIF, NGHIENG))) + 30 * u;
  const bw = bx.w - nw - vW;
  return (
    <Canh trong={transparent} nen="kem" trang="06"><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{width: bx.w, ...(nho ? {background: T.white, boxShadow: bong(u), padding: 22 * u, width: bx.w + 44 * u} : {})}}>
        {tt && <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: tt.px, lineHeight: 1.12, color: T.olive, marginBottom: (nho ? 16 : 36) * u}}><Dong l={tt.lines}/></div>}
        <div style={{position: 'relative', borderLeft: `${2 * u}px solid ${T.ink}`, marginLeft: nw}}>
          {[0.25, 0.5, 0.75, 1].map((k) => <div key={k} style={{position: 'absolute', top: 0, bottom: 0, left: bw * k, width: 1 * u, background: T.line, opacity: noi(f, [0, 12], [0, 1])}}/>)}
          {cot.map((c, i) => {
            const q = lo(f, fps, 6 + i * 6, {damping: 18, stiffness: 60, mass: 1});
            const cao = c.v === vmax;
            return <div key={i} style={{height: hang, display: 'flex', alignItems: 'center', position: 'relative'}}>
              <div style={{position: 'absolute', right: '100%', width: nw - 20 * u, marginRight: 20 * u, fontFamily: SANS, fontWeight: 700, fontSize: npx, letterSpacing: '0.06em', lineHeight: 1.15, color: T.ink, textAlign: 'right'}}>
                <Dong l={ngat(HOA(c.nhan), npx, nw - 20 * u, SANS, 700, 0.06)}/></div>
              <div style={{height: hang * 0.52, width: Math.max(4 * u, (c.v / vmax) * bw * q), background: cao ? `linear-gradient(90deg, ${T.gold}, ${T.goldLight})` : '#CFC29A', boxShadow: cao ? bong(u, 0.5) : undefined}}/>
              <div style={{marginLeft: 18 * u, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: vpx, color: cao ? T.olive : T.muted, opacity: noi(q, [0, 0.4], [0, 1]), whiteSpace: 'nowrap'}}>{fmt(c.v * q, c.v)}{dv}</div>
            </div>;
          })}
        </div>
      </div>
    </Dat></Canh>
  );
};

// dong-thoi-gian: các chương trên một đường kẻ chỉ: số chương nghiêng Lora lớn, vạch khắc đứng, đoạn vàng chạy dọc đường tới chương đang nói; chữ chương dưới vạch (dọc: đường kẻ đứng)
export const ChuongSach: React.FC<{moc?: {nhan: string; chu: string}[]; at?: number[]; nho?: boolean; transparent?: boolean}> = ({moc: ms = [], at, nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc} = b; const bx = hop(b, !!nho);
  const n = Math.max(1, ms.length);
  const t0 = (i: number) => moc(i, at, 10, 10);
  let tien = 0;
  for (let i = 0; i < n; i++) tien = Math.max(tien, i * noi(f, [t0(i) - 8, t0(i)], [0, 1]));
  const nhan = (i: number) => (ms[i].nhan && ms[i].nhan.length <= 3 ? ms[i].nhan : String(i + 1).padStart(2, '0'));
  if (doc && !nho) {
    const hang = Math.min(bx.h / n, 300 * u); const sw = 170 * u; const lw = bx.w - sw - 60 * u;
    const px = vuaNhieu(ms.map((m) => m.chu), {maxW: lw, max: Math.min(hang * 0.3, 66 * u), min: 24 * u, font: SANS, weight: 700, dong: 3});
    return (
      <Canh trong={transparent} nen="kem" trang="07"><Dat vi="giua">
        <div style={{position: 'relative', width: bx.w}}>
          <div style={{position: 'absolute', left: sw + 20 * u, top: hang / 2, height: hang * (n - 1) * noi(f, [0, 14], [0, 1]), width: 2 * u, background: T.line}}/>
          <div style={{position: 'absolute', left: sw + 19 * u, top: hang / 2, height: hang * tien, width: 5 * u, background: T.gold}}/>
          {ms.map((m, i) => {
            const on = noi(f, [t0(i) - 2, t0(i) + 6], [0, 1]); const q = lo(f, fps, t0(i), LOGIAY);
            return <div key={i} style={{height: hang, display: 'flex', alignItems: 'center'}}>
              <div style={{width: sw, textAlign: 'right', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: Math.min(hang * 0.5, 130 * u), color: on > 0.5 ? T.gold : T.line, transform: `perspective(${800 * u}px) rotateX(${(1 - q) * 70}deg)`}}>{nhan(i)}</div>
              <div style={{width: 40 * u, height: 2 * u, background: on > 0.5 ? T.gold : T.line, marginLeft: 20 * u}}/>
              <div style={{marginLeft: 20 * u, width: lw, fontFamily: SANS, fontWeight: 700, fontSize: px, lineHeight: 1.15, color: T.ink, opacity: noi(q, [0, 1], [0.12, 1]), transform: `translateX(${(1 - q) * 40 * u}px)`}}>
                <Dong l={ngat(m.chu, px, lw, SANS, 700)}/></div>
            </div>;
          })}
        </div>
      </Dat></Canh>
    );
  }
  const slot = bx.w / n; const lw = slot * 0.9;
  const spx = Math.min(slot * 0.45, (nho ? 72 : 190) * u);
  const px = vuaNhieu(ms.map((m) => m.chu), {maxW: lw, max: (nho ? 36 : 64) * u, min: 16 * u, font: SANS, weight: 700, dong: 3});
  const yLine = spx * 1.15 + 20 * u;
  return (
    <Canh trong={transparent} nen="kem" trang="07"><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{position: 'relative', width: bx.w, height: yLine + 40 * u + px * 3.6, ...(nho ? {background: T.white, boxShadow: bong(u), width: bx.w + 40 * u, padding: `${14 * u}px ${20 * u}px`, boxSizing: 'content-box'} : {})}}>
        <div style={{position: 'absolute', left: 0, top: yLine, width: bx.w * noi(f, [0, 14], [0, 1]), height: 2 * u, background: T.line}}/>
        <div style={{position: 'absolute', left: slot / 2, top: yLine - 2 * u, width: slot * tien, height: 6 * u, background: T.gold}}/>
        {ms.map((m, i) => {
          const on = noi(f, [t0(i) - 2, t0(i) + 6], [0, 1]); const q = lo(f, fps, t0(i), LOGIAY);
          const x = slot * (i + 0.5);
          return <React.Fragment key={i}>
            <div style={{position: 'absolute', left: x - slot / 2, width: slot, top: 0, height: yLine - 14 * u, display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
              fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: spx, lineHeight: 1, color: on > 0.5 ? T.gold : T.line, transformOrigin: 'center bottom', transform: `perspective(${800 * u}px) rotateX(${(1 - q) * -80}deg)`}}>{nhan(i)}</div>
            <div style={{position: 'absolute', left: x - 1.5 * u, top: yLine - 22 * u, width: 3 * u, height: 44 * u, background: on > 0.5 ? T.gold : T.ink}}/>
            <div style={{position: 'absolute', left: x - lw / 2, width: lw, top: yLine + 36 * u, fontFamily: SANS, fontWeight: 700, fontSize: px, lineHeight: 1.15, color: T.ink, textAlign: 'center',
              opacity: noi(q, [0, 1], [0.12, 1]), transform: `translateY(${(1 - q) * 20 * u}px)`}}><Dong l={ngat(m.chu, px, lw, SANS, 700)}/></div>
          </React.Fragment>;
        })}
      </div>
    </Dat></Canh>
  );
};

// buoc: trang vàng mở chương: lật vào như sang trang (bản lề phải, có bóng cong), "BƯỚC" chữ in + số nghiêng khổng lồ mực đen, tít chữ đậm, dòng phụ chữ in
export const TrangBuoc: React.FC<{so?: string; td?: string; phu?: string; nho?: boolean; transparent?: boolean}> = ({so = '', td = '', phu = '', nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc, W, H} = b;
  const p = lo(f, fps, 0, {damping: 18, stiffness: 80, mass: 1});
  const q = lo(f, fps, 10, LOGIAY);
  const soS = /^\d$/.test(so) ? '0' + so : so;
  const ngangBo = !doc || nho;
  const sMax = nho ? 150 * u : doc ? 460 * u : 420 * u;
  const s = vua(soS, {maxW: (nho ? 0.24 : doc ? 0.8 : 0.36) * W, max: sMax, min: 60 * u, font: SERIF, weight: NGHIENG, dong: 1}).px;
  const tw = (nho ? (doc ? 0.5 : 0.3) : doc ? 0.84 : 0.4) * W;
  const tt = vua(td, {maxW: tw, max: (nho ? 44 : 92) * u, min: 26 * u, font: SANS, weight: 700, dong: 3});
  const tp = phu ? vua(HOA(phu), {maxW: tw, max: (nho ? 22 : 34) * u, min: 16 * u, font: SANS, weight: 700, dong: 2, ls: 0.16}) : null;
  const noiDung = (
    <div style={{display: 'flex', flexDirection: ngangBo ? 'row' : 'column', alignItems: 'center', gap: (nho ? 26 : 60) * u}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: ngangBo ? 'flex-end' : 'center'}}>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: (nho ? 20 : 34) * u, letterSpacing: '0.3em', color: T.ink, opacity: 0.75}}>BƯỚC</div>
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: s, lineHeight: 0.95, color: T.ink, whiteSpace: 'nowrap'}}>{soS}</div>
      </div>
      <div style={{width: ngangBo ? 2 * u : 220 * u, height: ngangBo ? s * 0.9 : 2 * u, background: T.ink, opacity: 0.6, transform: ngangBo ? `scaleY(${q})` : `scaleX(${q})`}}/>
      <div style={{width: ngangBo ? tw : undefined, textAlign: ngangBo ? 'left' : 'center', opacity: q, transform: `translateX(${ngangBo ? (1 - q) * 50 * u : 0}px)`}}>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: tt.px, lineHeight: 1.08, color: T.ink}}><Dong l={tt.lines}/></div>
        {tp && <div style={{fontFamily: SANS, fontWeight: 700, fontSize: tp.px, letterSpacing: '0.16em', lineHeight: 1.35, color: T.olive, marginTop: 16 * u}}><Dong l={tp.lines}/></div>}
      </div>
    </div>
  );
  if (nho || transparent) return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}>
      <div style={{background: 'linear-gradient(135deg, #F4DE80, #E2C760)', boxShadow: bong(u), padding: `${22 * u}px ${40 * u}px`, transformOrigin: 'right center', transform: `perspective(${1400 * u}px) rotateY(${(1 - p) * 100}deg)`}}>{noiDung}</div>
    </Dat></Canh>
  );
  // toàn màn: trang vàng lật từ mép phải sang, bóng cong ở mép đang lật
  return (
    <Canh trong nen="vang">
      <AbsoluteFill style={{background: NEN.kem}}/>
      <AbsoluteFill style={{perspective: 2400 * u}}>
        <AbsoluteFill style={{background: NEN.vang, transformOrigin: 'right center', transform: `rotateY(${(1 - p) * 120}deg)`, boxShadow: `${-30 * u}px 0 ${60 * u}px rgba(0,0,0,${0.25 * (1 - p)})`}}>
          <AbsoluteFill style={{backgroundImage: HAT, opacity: 0.08, mixBlendMode: 'multiply'}}/>
          <AbsoluteFill style={{background: `linear-gradient(90deg, rgba(0,0,0,${0.18 * (1 - p)}), transparent 30%)`}}/>
          <div style={{position: 'absolute', left: W * 0.05, right: W * 0.05, top: H * 0.045, height: 1.5 * u, background: 'rgba(23,23,17,.3)'}}/>
          <div style={{position: 'absolute', left: W * 0.05, right: W * 0.05, bottom: H * 0.045, height: 1.5 * u, background: 'rgba(23,23,17,.3)'}}/>
          <AbsoluteFill style={{display: 'grid', placeItems: 'center'}}>{noiDung}</AbsoluteFill>
        </AbsoluteFill>
      </AbsoluteFill>
    </Canh>
  );
};

// dem-so: trang số liệu nền kem: số nghiêng Lora khổng lồ chạy lên (nghiêng phối cảnh rồi thẳng), đơn vị nghiêng nhỏ, nhãn chữ in giữa hai vạch chỉ
export const SoLieuTrang: React.FC<{tu?: number; den?: number; dv?: string; nhan?: string; nho?: boolean; transparent?: boolean}> = ({tu = 0, den = 0, dv = '', nhan = '', nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const p = lo(f, fps, 0, LOGIAY);
  const dem = lo(f, fps, 6, {damping: 26, stiffness: 45, mass: 1});
  const nguyen = Number.isInteger(den) && Number.isInteger(tu);
  const fmt = (x: number) => (nguyen ? Math.round(x).toLocaleString('vi-VN') : x.toFixed(1).replace('.', ','));
  const mau = fmt(den);
  const dvNgan = dv.length <= 2;
  const maxW = (nho ? (doc ? 0.5 : 0.3) : doc ? 0.84 : 0.6) * W;
  const s = vua(mau + (dvNgan ? dv : ''), {maxW, max: (nho ? 150 : doc ? 400 : 380) * u, min: 60 * u, font: SERIF, weight: NGHIENG, dong: 1}).px;
  const tn = nhan ? vua(HOA(nhan), {maxW: (nho ? (doc ? 0.4 : 0.26) : doc ? 0.8 : 0.6) * W, max: (nho ? 26 : 44) * u, min: 18 * u, font: SANS, weight: 700, dong: 2, ls: 0.1}) : null;
  const tdv = !dvNgan ? vua(dv, {maxW, max: s * 0.32, min: 24 * u, font: SERIF, weight: NGHIENG, dong: 1}) : null;
  const so = (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `perspective(${1400 * u}px) rotateX(${(1 - p) * 45}deg) rotateZ(${(1 - p) * -6}deg)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: s, lineHeight: 1, color: T.olive, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
        {fmt(tu + (den - tu) * dem)}{dvNgan && <span style={{color: T.gold}}>{dv}</span>}</div>
      {tdv && <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: tdv.px, color: T.gold, marginTop: -s * 0.05}}>{tdv.lines[0]}</div>}
    </div>
  );
  const nhanEl = tn && (
    <div style={{display: 'flex', alignItems: 'center', gap: 20 * u, opacity: noi(f, [12, 24], [0, 1])}}>
      {!nho && <div style={{width: 60 * u, height: 1.5 * u, background: T.gold}}/>}
      <div style={{fontFamily: SANS, fontWeight: 700, fontSize: tn.px, letterSpacing: '0.1em', lineHeight: 1.3, color: T.ink, textAlign: nho ? 'left' : 'center'}}><Dong l={tn.lines}/></div>
      {!nho && <div style={{width: 60 * u, height: 1.5 * u, background: T.gold}}/>}
    </div>
  );
  if (nho) return (
    <Canh trong><Dat vi="tren">
      <div style={{display: 'flex', alignItems: 'center', gap: 30 * u, background: T.white, boxShadow: bong(u), padding: `${14 * u}px ${36 * u}px`, borderLeft: `${6 * u}px solid ${T.gold}`}}>{so}{nhanEl}</div>
    </Dat></Canh>
  );
  return (
    <Canh trong={transparent} nen="kem" trang="08"><Dat vi="giua">
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 * u}}>{so}
        <div style={{width: maxW * noi(f, [8, 26], [0, 0.6]), height: 3 * u, background: T.gold}}/>{nhanEl}</div>
    </Dat></Canh>
  );
};

// so-lon-nhan: bìa tối: khung chỉ vàng tự vẽ quanh trang, con số chữ in vàng khổng lồ phóng từ sâu ra (mờ -> nét), dòng chữ nghiêng trắng
export const BiaSoLon: React.FC<{so?: string; dong?: string; nho?: boolean; transparent?: boolean}> = ({so = '', dong = '', nho, transparent}) => {
  const b = useBo(); const {u, f, fps, doc, W, H} = b;
  const p = lo(f, fps, 2, {damping: 20, stiffness: 80, mass: 1.1});
  const q = lo(f, fps, 12, LOGIAY);
  const ngangBo = !doc || nho;
  const s = vua(so, {maxW: (nho ? 0.24 : doc ? 0.84 : 0.42) * W, max: (nho ? 160 : doc ? 520 : 500) * u, min: 60 * u, font: SANS, weight: 700, dong: 1, ls: -0.04}).px;
  const tw = (nho ? (doc ? 0.5 : 0.32) : doc ? 0.82 : 0.38) * W;
  const t = vua(dong, {maxW: tw, max: (nho ? 40 : 84) * u, min: 22 * u, font: SERIF, weight: NGHIENG, dong: 3});
  const khung = noi(f, [0, 26], [0, 1]);
  const noiDung = (
    <div style={{display: 'flex', flexDirection: ngangBo ? 'row' : 'column', alignItems: 'center', gap: (nho ? 30 : 60) * u}}>
      <div style={{fontFamily: SANS, fontWeight: 700, fontSize: s, lineHeight: 0.92, letterSpacing: '-0.04em', color: T.goldLight, whiteSpace: 'nowrap',
        transform: `perspective(${1200 * u}px) translateZ(${(1 - p) * 500 * u}px)`, filter: `blur(${(1 - p) * 14 * u}px)`, opacity: noi(p, [0, 0.2], [0, 1])}}>{so}</div>
      <div style={{width: tw, opacity: q, transform: `translateY(${(1 - q) * 30 * u}px)`, textAlign: ngangBo ? 'left' : 'center'}}>
        <div style={{width: (nho ? 60 : 120) * u, height: 2 * u, background: T.gold, marginBottom: 18 * u, marginLeft: ngangBo ? 0 : 'auto', marginRight: ngangBo ? 0 : 'auto'}}/>
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: t.px, lineHeight: 1.12, color: T.white}}><Dong l={t.lines}/></div>
      </div>
    </div>
  );
  if (nho || transparent) return (
    <Canh trong><Dat vi={nho ? 'tren' : 'giua'}><div style={{background: 'rgba(18,18,15,.92)', boxShadow: bong(u, 1.3), padding: `${18 * u}px ${40 * u}px`, outline: `${1.5 * u}px solid ${T.gold}`, outlineOffset: -10 * u}}>{noiDung}</div></Dat></Canh>
  );
  const m = W * 0.05;
  return (
    <Canh trong={false} nen="toi">
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <rect x={m} y={m} width={W - 2 * m} height={H - 2 * m} fill="none" stroke={T.gold} strokeWidth={2 * u} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - khung}/>
        <rect x={m + 14 * u} y={m + 14 * u} width={W - 2 * m - 28 * u} height={H - 2 * m - 28 * u} fill="none" stroke="rgba(242,220,122,.35)" strokeWidth={1 * u} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - khung}/>
      </svg>
      <AbsoluteFill style={{display: 'grid', placeItems: 'center'}}>{noiDung}</AbsoluteFill>
    </Canh>
  );
};

// 2 dòng thì chia lại cho cân (tránh dòng 2 chỉ còn một chữ mồ côi)
const can2 = <X extends {lines: string[]; px: number}>(t: X, font: string, weight: string | number): X => {
  if (t.lines.length !== 2) return t;
  const w = t.lines.join(' ').split(' '); let tot = t.lines, tw = Infinity;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' '), b2 = w.slice(i).join(' ');
    const m = Math.max(doChu(a, t.px, font, weight as any), doChu(b2, t.px, font, weight as any));
    if (m < tw) { tw = m; tot = [a, b2]; }
  }
  return {...t, lines: tot};
};

// ================= 4 LỚP PHỦ THAY MẪU EG CŨ (EG01/EG02/EG12/EG20 mảnh, khó đọc trên video thật) =================

// tieu-de: tít báo — dải giấy trắng, kẻ mực dày trên + kẻ đôi vàng dưới (kiểu đầu trang báo), dòng dẫn nghiêng ô liu, tít mực đậm;
// trượt lên trong khe cắt và nghiêng 3D về phẳng
export const TitBao: React.FC<{d1?: string; d2?: string; nho?: boolean}> = ({d1 = '', d2 = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.8 : 0.58) * W;
  const t = can2(vua(HOA(d2 || d1), {maxW, max: 112 * u, min: 48 * u, font: SANS, weight: 700, dong: 2}), SANS, 700);
  const k = d2 && d1 ? vua(d1, {maxW, max: 50 * u, min: 34 * u, font: SERIF, weight: NGHIENG, dong: 1}) : null;
  const rong = Math.max(...t.lines.map((l) => doChu(l, t.px, SANS, 700)), k ? doChu(k.lines[0], k.px, SERIF, NGHIENG) : 0);
  const p = lo(f, fps, 0, LOGIAY);
  const q = lo(f, fps, 6, {damping: 16, stiffness: 110});
  const ke = noi(f, [4, 22], [0, 1]);
  return (
    <Canh trong><Dat vi="tren">
      <div style={{perspective: 1800 * u}}>
        <div style={{background: T.white, boxShadow: bong(u), padding: `${22 * u}px ${48 * u}px ${26 * u}px`, width: rong + 96 * u,
          borderTop: `${10 * u}px solid ${T.ink}`, transformOrigin: 'center bottom',
          transform: `rotateX(${(1 - p) * 70}deg) translateY(${(1 - p) * 60 * u}px)`, opacity: noi(p, [0, 0.15], [0, 1])}}>
          {k && <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: k.px, lineHeight: 1.2, color: T.olive, marginBottom: 6 * u,
            opacity: q, transform: `translateX(${(1 - q) * -30 * u}px)`}}>{k.lines[0]}</div>}
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: t.px, lineHeight: 1.06, color: T.ink, letterSpacing: -0.01 * t.px,
            clipPath: `inset(${(1 - q) * 100}% 0 0 0)`}}><Dong l={t.lines}/></div>
          <div style={{marginTop: 16 * u, width: `${ke * 100}%`, borderTop: `${3 * u}px solid ${T.gold}`, borderBottom: `${1.5 * u}px solid ${T.gold}`, height: 5 * u}}/>
        </div>
      </div>
    </Dat></Canh>
  );
};

// chu-khoa-2-tang: tab mục lục mực đen (dòng nhỏ, chữ vàng) cắm trên một băng vàng đậm (dòng lớn, chữ mực hoa);
// tab rơi xuống trước, băng vàng bật lên từ mép dưới
export const NhanMucLuc: React.FC<{nho2?: string; lon?: string; nho?: boolean}> = ({nho2 = '', lon = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.82 : 0.6) * W;
  const L = can2(vua(HOA(lon), {maxW, max: 104 * u, min: 46 * u, font: SANS, weight: 700, dong: 2}), SANS, 700);
  const S = nho2 ? vua(nho2, {maxW: maxW * 0.9, max: 46 * u, min: 34 * u, font: SANS, weight: 700, dong: 1}) : null;
  const p = lo(f, fps, 0, {damping: 15, stiffness: 120});
  const q = lo(f, fps, 7, LOGIAY);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'duoi'}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start', perspective: 1600 * u}}>
        {S && <div style={{background: TOI, color: T.goldLight, fontFamily: SANS, fontWeight: 700, fontSize: S.px, lineHeight: 1.15,
          padding: `${12 * u}px ${30 * u}px ${14 * u}px`, marginLeft: 34 * u, borderTop: `${4 * u}px solid ${T.gold}`,
          transform: `translateY(${(1 - p) * -50 * u}px)`, opacity: p}}>{S.lines[0]}</div>}
        <div style={{background: `linear-gradient(180deg, ${T.goldLight}, ${T.gold})`, padding: `${20 * u}px ${44 * u}px ${24 * u}px`, boxShadow: bong(u, 1.2),
          borderLeft: `${12 * u}px solid ${T.ink}`, transformOrigin: 'center bottom', transform: `rotateX(${(1 - q) * -88}deg)`, opacity: noi(q, [0, 0.1], [0, 1])}}>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: L.px, lineHeight: 1.05, color: T.ink}}><Dong l={L.lines}/></div>
        </div>
      </div>
    </Dat></Canh>
  );
};

// nut-cta: nút chữ nhật mực đen viền vàng trong, khối mũi tên vàng vuông bên phải, dòng phụ nghiêng vàng nhạt;
// lật vào từ cạnh (rotateY), rồi "bấm" một nhịp
export const NutMuc: React.FC<{chu?: string; phu?: string; nho?: boolean}> = ({chu = '', phu = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.66 : 0.46) * W;
  const t = can2(vua(HOA(chu), {maxW, max: 76 * u, min: 40 * u, font: SANS, weight: 700, dong: 2}), SANS, 700);
  const s = phu ? vua(phu, {maxW: maxW + 120 * u, max: 44 * u, min: 34 * u, font: SERIF, weight: NGHIENG, dong: 1}) : null;
  const p = lo(f, fps, 0, {damping: 14, stiffness: 110});
  const bam = 1 - 0.06 * Math.sin(Math.PI * noi(f, [32, 40], [0, 1]));
  const o = Math.max(t.lines.length * t.px * 1.1, 70 * u) + 44 * u;
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'duoi'}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 * u, perspective: 1600 * u}}>
        <div style={{display: 'flex', alignItems: 'stretch', background: TOI, boxShadow: bong(u, 1.4), outline: `${2 * u}px solid ${T.gold}`, outlineOffset: -10 * u,
          transform: `rotateY(${(1 - p) * 90}deg) scale(${bam})`, opacity: noi(p, [0, 0.1], [0, 1])}}>
          <div style={{padding: `${22 * u}px ${40 * u}px`, fontFamily: SANS, fontWeight: 700, fontSize: t.px, lineHeight: 1.1, color: T.white, display: 'flex', alignItems: 'center'}}>
            <div><Dong l={t.lines}/></div></div>
          <div style={{width: o, background: T.gold, display: 'grid', placeItems: 'center'}}>
            <svg width={o * 0.5} height={o * 0.5} viewBox="0 0 40 40" style={{transform: `translateX(${Math.sin(f * 0.25) * 3}px)`}}>
              <path d="M6 20 H32 M22 9 L33 20 L22 31" fill="none" stroke={T.ink} strokeWidth={5} strokeLinecap="square"/></svg>
          </div>
        </div>
        {s && <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: s.px, color: T.goldLight, background: 'rgba(18,18,15,.82)',
          padding: `${6 * u}px ${20 * u}px`, opacity: noi(f, [14, 26], [0, 1])}}>{s.lines[0]}</div>}
      </div>
    </Dat></Canh>
  );
};

// ten-chuc-danh: danh thiếp — thẻ kem, thanh vàng dọc dày bên trái mọc lên trước, tên mực hoa đậm, chức danh nghiêng ô liu;
// thẻ xoay từ thanh vàng ra như mở cửa
export const DanhThiep: React.FC<{ten?: string; cd?: string; nho?: boolean}> = ({ten = '', cd = '', nho}) => {
  const b = useBo(); const {u, f, fps, doc, W} = b;
  const maxW = (doc ? 0.72 : 0.4) * W;
  const n = can2(vua(HOA(ten), {maxW, max: 72 * u, min: 40 * u, font: SANS, weight: 700, dong: 2}), SANS, 700);
  const c = cd ? vua(cd, {maxW, max: 44 * u, min: 34 * u, font: SERIF, weight: NGHIENG, dong: 2}) : null;
  const thanh = noi(f, [0, 10], [0, 1]);
  const p = lo(f, fps, 6, LOGIAY);
  return (
    <Canh trong><Dat vi={nho ? 'tren' : 'duoi-trai'}>
      <div style={{display: 'flex', alignItems: 'stretch', perspective: 1600 * u}}>
        <div style={{width: 14 * u, background: T.gold, transformOrigin: 'center bottom', transform: `scaleY(${thanh})`}}/>
        <div style={{background: '#FBF8EE', boxShadow: bong(u), padding: `${20 * u}px ${40 * u}px ${22 * u}px ${32 * u}px`,
          transformOrigin: 'left center', transform: `rotateY(${(1 - p) * -95}deg)`, opacity: noi(p, [0, 0.1], [0, 1])}}>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: n.px, lineHeight: 1.08, color: T.ink}}><Dong l={n.lines}/></div>
          {c && <div style={{marginTop: 10 * u, paddingTop: 10 * u, borderTop: `${1.5 * u}px solid ${T.line}`, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700,
            fontSize: c.px, lineHeight: 1.2, color: T.olive}}><Dong l={c.lines}/></div>}
        </div>
      </div>
    </Dat></Canh>
  );
};

export const MOI: Record<string, React.FC<any>> = {
  TitBao, NhanMucLuc, NutMuc, DanhThiep,
  TuKhoaGach, GiayKhoanh, HopChuThich, TrichDanBien, MuiTenBut, BienTreo, BongThoaiGiay, PhieuBao, GiayDanhMay, GonMuc, AnhDan, TitBia,
  PhieuThe, DanhMucTich, ChuyenMuc, BanDoY, TrangDoi, BieuDoBao, ChuongSach, TrangBuoc, SoLieuTrang, BiaSoLon,
};
