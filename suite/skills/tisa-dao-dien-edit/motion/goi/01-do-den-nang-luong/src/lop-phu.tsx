// 16 mẫu LỚP PHỦ (nền trong suốt) của bộ Đỏ Đen Năng Lượng. Mỗi mẫu một hình dạng riêng.
import React from 'react';
import {Easing, interpolate} from 'remotion';
import {C, F, E, NGHIENG, ip, dap, rung, chop, quat, HOA, vua, doRong, Chu, Khoi, xien, catGoc, Icon, TiaSet, VetToc} from './kit';

export type X = {p: any; f: number; n: number; fps: number; W: number; H: number; doc: boolean; compact?: boolean};
const S = (x: unknown) => (x === undefined || x === null ? '' : String(x)).trim();
const ow = (doc: boolean) => (doc ? 920 : 1180);

// 1. tieu-de: hai khối xiên so le — dòng 1 khối đen quất vào, dòng 2 khối đỏ đập xuống, rung + lóe
export const TieuDe: React.FC<X> = ({p, f, doc}) => {
  const OW = ow(doc);
  const a = vua(HOA(S(p.d1)), {maxW: OW * 0.78, maxH: 200, maxSize: doc ? 88 : 92, lines: 2});
  const b = vua(HOA(S(p.d2)), {maxW: OW - 90, maxH: 300, maxSize: doc ? 124 : 132, lines: 2});
  const [sx, sy] = rung(f, 12, 12, 8);
  const vet = ip(f, 0, 7, 0, 1, E.io), vetRa = ip(f, 6, 12, 0, 1, E.in);
  return (
    <div style={{position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', transform: `translate(${sx}px,${sy}px)`, perspective: 1400}}>
      <div style={{position: 'absolute', left: -60, top: '48%', width: OW + 120, height: 12, background: C.red, transformOrigin: 'left center',
        transform: `rotate(-7deg) scaleX(${vet})`, clipPath: `inset(0 0 0 ${vetRa * 100}%)`}}/>
      {a.lines.length ? (
        <div style={{transform: `translateX(${quat(f, 1, 9, -160)}px) rotateY(${ip(f, 1, 10, -50, 0)}deg)`, transformOrigin: 'left center',
          clipPath: `inset(-20% ${100 - ip(f, 1, 7, 0, 100)}% -20% -5%)`}}>
          <Khoi bg={C.black} cat={a.size * 0.34} style={{padding: `${a.size * 0.2}px ${a.size * 0.6}px ${a.size * 0.12}px ${a.size * 0.5}px`}}>
            <Chu lines={a.lines} size={a.size}/>
          </Khoi>
        </div>) : null}
      {b.lines.length ? (
        <div style={{marginLeft: doc ? 36 : 70, marginTop: -4, opacity: f >= 6 ? 1 : 0, transform: `scale(${dap(f, 6, 6, 1.9)})`, transformOrigin: '35% 50%'}}>
          <Khoi bg={C.red} cat={b.size * 0.34} bong={C.black} bongXY={[14, 14]} loe={chop(f, 12, 6)}
            style={{padding: `${b.size * 0.18}px ${b.size * 0.62}px ${b.size * 0.1}px ${b.size * 0.52}px`}}>
            <Chu lines={b.lines} size={b.size}/>
          </Khoi>
        </div>) : null}
    </div>
  );
};

// 2. tu-khoa: chữ khổng lồ, từng chữ lật xuống, vệt đỏ dạ quang chéo phía sau, vệt tốc độ
export const TuKhoa: React.FC<X> = ({p, f, doc}) => {
  const OW = ow(doc);
  const t = vua(HOA(S(p.chu)), {maxW: OW, maxH: doc ? 360 : 300, maxSize: 150, lines: 3});
  let k = 0;
  return (
    <div style={{position: 'relative', padding: `${t.size * 0.25}px ${t.size * 0.3}px`, perspective: 1000}}>
      <div style={{position: 'absolute', left: '-2%', right: '-2%', top: '28%', bottom: '18%', background: C.red, transformOrigin: 'left center',
        transform: `skewX(-22deg) rotate(-3deg) scaleX(${ip(f, 1, 8, 0, 1, E.expo)})`}}/>
      <VetToc f={f} t0={0} w={OW * 0.5} h={t.size * t.lines.length * 1.2} so={5}/>
      <div style={{position: 'relative', fontFamily: `"${F.disp}"`, fontWeight: 900, fontSize: t.size, lineHeight: 1.1, color: C.white, whiteSpace: 'nowrap',
        textShadow: `0.05em 0.05em 0 ${C.black}`, transform: `skewX(${NGHIENG}deg)`}}>
        {t.lines.map((l, i) => (
          <div key={i}>{l.split(' ').map((w, j) => {
            const t0 = 3 + 2 * k++;
            return <span key={j} style={{display: 'inline-block', marginRight: '0.25em', opacity: f >= t0 ? 1 : 0, transformOrigin: '50% 0%',
              transform: `rotateX(${ip(f, t0, t0 + 7, -100, 0, E.back)}deg)`}}>{w}</span>;
          })}</div>
        ))}
      </div>
    </div>
  );
};

// 3. dau-moc: con dấu viền kép đỏ đập từ trên xuống, tia nổ quanh dấu, rung mạnh
export const DauMoc: React.FC<X> = ({p, f, doc}) => {
  const t = vua(HOA(S(p.chu)), {maxW: doc ? 720 : 860, maxH: 300, maxSize: 128, lines: 2, lh: 1.05});
  const xoay = Number(p.xoay ?? -7) || -7;
  const [sx, sy] = rung(f, 8, 20, 10);
  const no = ip(f, 8, 18, 0.5, 1.5), noO = ip(f, 8, 20, 1, 0);
  return (
    <div style={{position: 'relative', transform: `translate(${sx}px,${sy}px)`, padding: 40}}>
      {f >= 8 ? Array.from({length: 10}, (_, i) => (
        <div key={i} style={{position: 'absolute', left: '50%', top: '50%', width: 18, height: 120, marginLeft: -9, marginTop: -60, opacity: noO,
          background: i % 2 ? C.white : C.red, clipPath: 'polygon(50% 0, 100% 100%, 0 100%)',
          transform: `rotate(${i * 36 + 18}deg) translateY(${-(t.size * 1.6) * no}px)`}}/>)) : null}
      <div style={{opacity: f >= 2 ? 1 : 0, transform: `rotate(${xoay}deg) scale(${dap(f, 2, 6, 3.2)})`}}>
        <div style={{border: `${Math.max(8, t.size * 0.09)}px solid ${C.red}`, padding: t.size * 0.08, background: 'rgba(14,14,14,0.9)'}}>
          <div style={{border: `${Math.max(3, t.size * 0.035)}px solid ${C.red}`, padding: `${t.size * 0.16}px ${t.size * 0.32}px ${t.size * 0.06}px`}}>
            <Chu lines={t.lines} size={t.size} color={C.redHot} align="center" lh={1.05}/>
          </div>
        </div>
      </div>
    </div>
  );
};

// 4. the-icon: kim cương đỏ lật 3D chứa icon + khối chữ (dòng 2 khối trắng chữ đen, gạch đỏ)
export const TheIcon: React.FC<X> = ({p, f, doc}) => {
  const OW = ow(doc), D = doc ? 190 : 210;
  const a = vua(HOA(S(p.d1)), {maxW: OW - D - 140, maxH: 140, maxSize: 58, lines: 2});
  const b = vua(HOA(S(p.d2)), {maxW: OW - D - 150, maxH: 260, maxSize: 112, lines: 2});
  const lat = ip(f, 0, 13, 200, 0, E.out);
  const x = ip(f, 6, 14, -140, 0, E.out);
  return (
    <div style={{display: 'flex', alignItems: 'center', perspective: 1000}}>
      <div style={{width: D * 1.42, height: D * 1.42, position: 'relative', zIndex: 2, transform: `rotateY(${lat}deg) scale(${ip(f, 0, 8, 0.4, 1)})`}}>
        <div style={{position: 'absolute', left: D * 0.21 + 14, top: D * 0.21 + 14, width: D, height: D, background: C.black, transform: 'rotate(45deg)'}}/>
        <div style={{position: 'absolute', left: D * 0.21, top: D * 0.21, width: D, height: D, background: C.red, transform: 'rotate(45deg)', border: `6px solid ${C.white}`}}/>
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Icon ten={p.icon} size={D * 0.66} mau={C.white}/>
        </div>
      </div>
      <div style={{marginLeft: -D * 0.18, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', transform: `translateX(${x}px)`,
        clipPath: `inset(-30% ${100 - ip(f, 6, 13, 0, 100)}% -30% 0)`}}>
        {a.lines.length ? <Khoi bg={C.black} cat={a.size * 0.3} style={{padding: `${a.size * 0.2}px ${a.size * 0.55}px ${a.size * 0.1}px ${D * 0.3}px`}}>
          <Chu lines={a.lines} size={a.size}/></Khoi> : null}
        <Khoi bg={C.white} cat={b.size * 0.3} bong={C.red} bongXY={[10, 10]} style={{marginTop: 6, padding: `${b.size * 0.16}px ${b.size * 0.55}px ${b.size * 0.08}px ${D * 0.3}px`}}>
          <Chu lines={b.lines} size={b.size} color={C.black}/>
        </Khoi>
      </div>
    </div>
  );
};

// 5. trich-dan: phiến đen viền trái đỏ dày, gập xuống từ bản lề trên; dấu ngoặc đỏ khổng lồ đập vào
export const TrichDan: React.FC<X> = ({p, f, doc}) => {
  const OW = ow(doc);
  const a = vua(HOA(S(p.d1)), {maxW: OW - 160, maxH: 170, maxSize: 70, lines: 2});
  const b = vua(HOA(S(p.d2)), {maxW: OW - 160, maxH: 260, maxSize: 106, lines: 2});
  const Q = doc ? 250 : 270;
  const dong = [...a.lines.map((l) => ({l, s: a.size, c: C.white})), ...b.lines.map((l) => ({l, s: b.size, c: C.redHot}))];
  return (
    <div style={{position: 'relative', paddingTop: Q * 0.32, paddingLeft: 30, perspective: 1300}}>
      <div style={{transformOrigin: '50% 0%', transform: `rotateX(${ip(f, 0, 12, -95, 0, E.back)}deg)`, opacity: f >= 0 ? 1 : 0}}>
        <div style={{background: 'rgba(14,14,14,0.93)', borderLeft: `20px solid ${C.red}`, padding: `${Q * 0.22}px 60px 34px 56px`, clipPath: catGoc(36)}}>
          {dong.map((d, i) => (
            <div key={i} style={{clipPath: 'inset(-40% -10% 0 -10%)'}}>
              <div style={{transform: `translateY(${ip(f, 6 + i * 2, 14 + i * 2, 110, 0)}%)`}}>
                <Chu lines={[d.l]} size={d.s} color={d.c} lh={1.12}/>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{position: 'absolute', left: -10, top: -Q * 0.12, fontFamily: `"${F.disp}"`, fontWeight: 900, fontSize: Q, lineHeight: 1, color: C.red,
        textShadow: `8px 8px 0 ${C.black}`, opacity: f >= 9 ? 1 : 0, transform: `skewX(${NGHIENG}deg) scale(${dap(f, 9, 5, 2.6)})`}}>“</div>
    </div>
  );
};

// 6. ten-chuc-danh: ba vạch đỏ ›› lao vào + tên trong khối đen bung ngang + chức danh khối đỏ trượt ngược chiều
export const TenChucDanh: React.FC<X> = ({p, f, doc}) => {
  const OW = ow(doc);
  const a = vua(HOA(S(p.ten)), {maxW: OW - 260, maxH: 110, maxSize: doc ? 80 : 86});
  const b = vua(S(p.chuc_danh), {maxW: OW - 300, maxH: 110, maxSize: 46, lines: 2, fam: F.body, w: 700});
  const H1 = a.size * 1.5 + b.size * (0.5 + 1.2 * Math.max(1, b.lines.length));
  return (
    <div style={{display: 'flex', alignItems: 'stretch'}}>
      <div style={{display: 'flex', gap: 10, marginRight: 14}}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{width: 26, height: H1, background: i === 2 ? C.white : C.red, clipPath: xien(H1 * 0.2), opacity: f >= i * 2 ? 1 - i * 0.0 : 0,
            transform: `translateX(${ip(f, i * 2, i * 2 + 7, -200, 0, E.out)}px)`}}/>
        ))}
      </div>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
        <div style={{transformOrigin: 'left center', transform: `scaleX(${ip(f, 4, 11, 0, 1, E.expo)})`}}>
          <Khoi bg={C.black} cat={a.size * 0.3} style={{padding: `${a.size * 0.2}px ${a.size * 0.6}px ${a.size * 0.1}px ${a.size * 0.4}px`}}>
            <div style={{opacity: ip(f, 8, 12, 0, 1)}}><Chu lines={a.lines} size={a.size}/></div>
          </Khoi>
        </div>
        {b.lines.length ? (
          <div style={{marginLeft: 40, marginTop: -2, opacity: f >= 9 ? 1 : 0, transform: `translateX(${quat(f, 9, 10, 320)}px)`}}>
            <Khoi bg={C.red} cat={b.size * 0.4} style={{padding: `${b.size * 0.2}px ${b.size * 0.8}px ${b.size * 0.16}px ${b.size * 0.6}px`}}>
              <Chu lines={b.lines} size={b.size} fam={F.body} w={700} ls={0.02}/>
            </Khoi>
          </div>) : null}
      </div>
    </div>
  );
};

// 7. mui-ten: chuỗi ba chữ V đỏ nhấp nháy dồn về hướng chỉ + nhãn khối đỏ đập
const ChuV: React.FC<{s: number; o: number}> = ({s, o}) => (
  <svg width={s} height={s * 0.62} viewBox="0 0 100 62" style={{opacity: o, display: 'block'}}>
    <polygon points="0,0 50,34 100,0 100,28 50,62 0,28" fill={C.red} stroke={C.black} strokeWidth={4}/>
  </svg>
);
export const MuiTen: React.FC<X> = ({p, f, doc}) => {
  const h = S(p.huong) || 'xuong';
  const t = vua(HOA(S(p.chu)), {maxW: doc ? 760 : 820, maxH: 180, maxSize: 82, lines: 2});
  const s = doc ? 150 : 140, nhun = Math.sin(f / 3.2) * 14;
  const goc = {xuong: 0, len: 180, phai: -90, trai: 90}[h as 'xuong'] ?? 0;
  const ngang = h === 'trai' || h === 'phai';
  const v = (
    <div style={{transform: `rotate(${goc}deg) translateY(${f >= 4 ? nhun : -80}px)`, opacity: f >= 4 ? 1 : 0, display: 'flex', flexDirection: 'column', alignItems: 'center', margin: 10}}>
      {[0, 1, 2].map((i) => <div key={i} style={{marginTop: i ? -s * 0.2 : 0}}><ChuV s={s} o={0.3 + 0.7 * ((((f - i * 3) % 12) + 12) % 12 < 6 ? 1 : 0.25)}/></div>)}
    </div>
  );
  const nhan = (
    <div style={{transform: `scale(${dap(f, 0, 6, 1.8)})`}}>
      <Khoi bg={C.red} cat={t.size * 0.32} bong={C.black} bongXY={[10, 10]} style={{padding: `${t.size * 0.2}px ${t.size * 0.6}px ${t.size * 0.1}px`}}>
        <Chu lines={t.lines} size={t.size} align="center"/>
      </Khoi>
    </div>
  );
  const truoc = h === 'len' || h === 'trai';
  return <div style={{display: 'flex', flexDirection: ngang ? 'row' : 'column', alignItems: 'center'}}>{truoc ? <>{v}{nhan}</> : <>{nhan}{v}</>}</div>;
};

// 8. canh-bao: băng cảnh báo sọc đỏ–đen chạy, nghiêng, quất vào từ phải; tam giác ! nhịp đập
export const CanhBao: React.FC<X> = ({p, f, doc}) => {
  const BW = doc ? 960 : 1260;
  const t = vua(HOA(S(p.chu)), {maxW: BW - 300, maxH: 270, maxSize: 100, lines: 3});
  const soc = (y: number) => <div style={{height: 26, background: `repeating-linear-gradient(-45deg, ${C.red} 0 26px, ${C.black} 26px 52px)`,
    backgroundPosition: `${f * 5 * y}px 0`}}/>;
  const nhip = 1 + 0.12 * Math.max(0, Math.sin(f / 2.2));
  return (
    <div style={{transform: `rotate(-3deg) translateX(${quat(f, 0, 9, 1000)}px) skewX(${ip(f, 0, 9, -28, 0)}deg)`}}>
      <div style={{width: BW, boxShadow: `14px 14px 0 rgba(0,0,0,0.6)`}}>
        {soc(1)}
        <div style={{background: C.black, display: 'flex', alignItems: 'center', padding: `${t.size * 0.22}px 40px ${t.size * 0.14}px`, gap: 34, position: 'relative'}}>
          <svg width={150} height={132} viewBox="0 0 100 88" style={{transform: `scale(${nhip})`, flex: 'none'}}>
            <polygon points="50,0 100,88 0,88" fill={C.red}/><rect x={45} y={26} width={10} height={34} fill={C.white}/><rect x={45} y={66} width={10} height={10} fill={C.white}/>
          </svg>
          <Chu lines={t.lines} size={t.size} color={f >= 9 && f < 15 && f % 4 < 2 ? C.redHot : C.white}/>
        </div>
        {soc(-1)}
      </div>
    </div>
  );
};

// 9. bong-thoai: bóng thoại góc cạnh kiểu truyện tranh (đa giác gãy) + bóng đỏ cứng, bật xoay vào
export const BongThoai: React.FC<X> = ({p, f, doc}) => {
  const t = vua(S(p.chu), {maxW: doc ? 700 : 780, maxH: 280, maxSize: 84, lines: 3, fam: F.body, w: 900, lh: 1.2});
  const tw = Math.max(...t.lines.map((l) => doRong(l, 900, F.body))) * t.size + t.size * 0.3;
  const th = t.lines.length * t.size * 1.2;
  const w = tw + 130, h = th + 110, phai = S(p.duoi) !== 'trai';
  const P = (x: number, y: number) => `${(phai ? x : 1 - x) * w},${y * h}`;
  const pts = [P(0.03, 0.1), P(0.45, 0), P(0.97, 0.07), P(1, 0.55), P(0.94, 0.96), P(0.84, 0.98), P(0.93, 1.32), P(0.66, 0.99), P(0.38, 1), P(0.02, 0.9), P(0, 0.4)].join(' ');
  return (
    <div style={{position: 'relative', width: w + 30, height: h * 1.34 + 30, transformOrigin: phai ? '85% 100%' : '15% 100%',
      transform: `scale(${ip(f, 0, 9, 0.15, 1, E.back)}) rotate(${ip(f, 0, 10, phai ? -12 : 12, 0)}deg)`}}>
      <svg width={w + 30} height={h * 1.34 + 30} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <polygon points={pts} fill={C.red} transform="translate(16,16)"/>
        <polygon points={pts} fill={C.white} stroke={C.black} strokeWidth={7} strokeLinejoin="miter"/>
      </svg>
      <div style={{position: 'absolute', left: 0, top: 0, width: w, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: ip(f, 4, 8, 0, 1)}}>
        <Chu lines={t.lines} size={t.size} color={C.black} fam={F.body} w={900} lh={1.2} align="center"/>
      </div>
    </div>
  );
};

// 10. thong-bao: bảng báo đen thanh đầu đỏ, vào bằng nhiễu (glitch tách lát + bóng đỏ lệch)
export const ThongBao: React.FC<X> = ({p, f, doc}) => {
  const PW = doc ? 900 : 840;
  const app = HOA(S(p.ung_dung) || 'TIN MỚI');
  const a = vua(S(p.tieu_de), {maxW: PW - 90, maxH: 130, maxSize: 54, lines: 2, fam: F.body, w: 900});
  const b = vua(S(p.noi_dung), {maxW: PW - 90, maxH: 170, maxSize: 42, lines: 3, fam: F.body, w: 700, lh: 1.25, nghieng: false});
  const nhieu = f < 8;
  const r = (i: number) => {
    const x = Math.sin((f + i) * 91.7) * 43758.5;
    return x - Math.floor(x);
  };
  const bang = (mau?: string) => (
    <div style={{width: PW, clipPath: catGoc(30), background: C.black, borderLeft: `12px solid ${C.red}`, filter: mau ? 'none' : undefined}}>
      <div style={{background: mau ?? C.red, display: 'flex', alignItems: 'center', gap: 18, padding: '14px 28px'}}>
        <div style={{width: 46, height: 46, background: C.white, color: C.red, fontFamily: `"${F.disp}"`, fontWeight: 900, fontSize: 32,
          display: 'flex', alignItems: 'center', justifyContent: 'center', clipPath: xien(8)}}>{app.slice(0, 1)}</div>
        <Chu lines={[app]} size={34} ls={0.04}/>
        <div style={{flex: 1}}/>
        <Chu lines={['VỪA XONG']} size={24} color="rgba(255,255,255,0.8)" w={800}/>
      </div>
      <div style={{padding: '22px 40px 30px 34px'}}>
        <Chu lines={a.lines} size={a.size} fam={F.body} w={900}/>
        {b.lines.length ? <div style={{marginTop: 8}}><Chu lines={b.lines} size={b.size} fam={F.body} w={700} color="#D6D6D6" lh={1.25} nghieng={false}/></div> : null}
      </div>
    </div>
  );
  const y = ip(f, 0, 9, -70, 0, E.out);
  return (
    <div style={{position: 'relative', transform: `translateY(${y}px)`, opacity: f >= 1 ? 1 : 0}}>
      {nhieu ? <div style={{position: 'absolute', left: 18, top: 0, opacity: 0.7, clipPath: `inset(${r(1) * 60}% 0 ${r(2) * 30}% 0)`}}>{bang(C.redD)}</div> : null}
      <div style={{transform: nhieu ? `translateX(${(r(3) - 0.5) * 60}px)` : undefined, clipPath: nhieu && f % 3 === 0 ? `inset(0 0 ${r(4) * 50}% 0)` : undefined}}>{bang()}</div>
      <div style={{position: 'absolute', right: -10, top: -10, width: 30, height: 30, background: C.redHot, borderRadius: 15,
        transform: `scale(${f >= 8 ? 1 + 0.25 * Math.abs(Math.sin(f / 4)) : 0})`, border: `4px solid ${C.white}`}}/>
    </div>
  );
};

// 11. go-chu: thanh lệnh đen bung ngang, khối đỏ ›››, chữ gõ từng ký tự, con trỏ khối đỏ
export const GoChu: React.FC<X> = ({p, f, n, doc}) => {
  const BW = doc ? 940 : 1220;
  const txt = S(p.chu);
  const t = vua(txt, {maxW: BW - 230, maxH: doc ? 380 : 270, maxSize: 62, lines: 4, fam: F.body, w: 700, lh: 1.28, nghieng: false});
  const tong = t.lines.reduce((s, l) => s + l.length, 0);
  const da = Math.floor(interpolate(f, [7, Math.max(16, n * 0.62)], [0, tong], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  let cum = 0, cl = t.lines.length - 1;
  const bd: number[] = [];
  t.lines.forEach((l) => { bd.push(cum); cum += l.length; });
  for (let i = 0; i < t.lines.length; i++) if (da <= bd[i] + t.lines[i].length) { cl = i; break; }
  const nhay = da < tong || f % 14 < 8;
  return (
    <div style={{transformOrigin: 'left center', transform: `scaleX(${ip(f, 0, 7, 0, 1, E.expo)}) translateX(${quat(f, 0, 9, -90)}px)`}}>
      <Khoi bg="rgba(14,14,14,0.94)" cat={26} bong={C.red} bongXY={[10, 10]} style={{display: 'flex', alignItems: 'stretch', width: BW}}>
        <div style={{display: 'flex', alignItems: 'stretch', width: BW}}>
          <div style={{width: 130, flex: 'none', background: C.red, clipPath: xien(26), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <Chu lines={['›››']} size={64}/>
          </div>
          <div style={{padding: `${t.size * 0.4}px 40px ${t.size * 0.34}px 30px`, fontFamily: `"${F.body}"`, fontWeight: 700, fontSize: t.size, lineHeight: 1.28, color: C.white}}>
            {t.lines.map((l, i) => {
              const k = Math.max(0, Math.min(l.length, da - bd[i]));
              const tro = nhay && i === cl;
              return (
                <div key={i} style={{whiteSpace: 'nowrap'}}>
                  <span>{l.slice(0, k)}</span>
                  {tro ? <span style={{display: 'inline-block', width: '0.5em', height: '1em', verticalAlign: '-0.12em', background: C.red, marginLeft: 4}}/> : null}
                  <span style={{opacity: 0}}>{l.slice(k)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </Khoi>
    </div>
  );
};

// 12. emoji-noi: sao nổ đỏ–đen xoay ngược chiều, icon nảy giữa, tia trắng bung ra
export const EmojiNoi: React.FC<X> = ({p, f}) => {
  const S0 = Math.max(200, Math.min(340, Number(p.co) || 260));
  const sao = (r1: number, r2: number, k: number) => Array.from({length: k * 2}, (_, i) => {
    const r = i % 2 ? r2 : r1, a = (i / (k * 2)) * Math.PI * 2;
    return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
  }).join(' ');
  const B = S0 * 1.75, vao = ip(f, 0, 9, 0, 1, E.back);
  return (
    <div style={{position: 'relative', width: B, height: B}}>
      <svg width={B} height={B} viewBox="0 0 100 100" style={{position: 'absolute', inset: 0, transform: `rotate(${f * 1.4}deg) scale(${vao})`}}>
        <polygon points={sao(50, 34, 14)} fill={C.red}/>
      </svg>
      <svg width={B} height={B} viewBox="0 0 100 100" style={{position: 'absolute', inset: 0, transform: `rotate(${-f * 2}deg) scale(${vao * 0.78})`}}>
        <polygon points={sao(50, 38, 10)} fill={C.black}/>
      </svg>
      {Array.from({length: 12}, (_, i) => (
        <div key={i} style={{position: 'absolute', left: '50%', top: '50%', width: 10, height: S0 * 0.4, marginLeft: -5, background: C.white,
          opacity: ip(f, 5, 15, 1, 0), transform: `rotate(${i * 30}deg) translateY(${-S0 * ip(f, 4, 14, 0.5, 1.05)}px)`}}/>
      ))}
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        transform: `scale(${ip(f, 2, 11, 0, 1, E.back) * (1 + 0.05 * Math.sin(f / 4))}) rotate(${Math.sin(f / 6) * 6}deg)`}}>
        <Icon ten={p.icon} size={S0} mau={C.white}/>
      </div>
    </div>
  );
};

// 13. nut-cta: phím đỏ nổi khối (có cạnh sâu), mũi tên chạy trong nút, vệt bóng quét, con trỏ bấm lún
export const NutCta: React.FC<X> = ({p, f, doc}) => {
  const t = vua(HOA(S(p.chu)), {maxW: doc ? 700 : 820, maxH: 210, maxSize: 96, lines: 2});
  const ph = vua(S(p.phu), {maxW: doc ? 760 : 820, maxH: 60, maxSize: 40, fam: F.body, w: 700});
  const fc = 17, lun = ip(f, fc, fc + 3, 0, 1) - ip(f, fc + 3, fc + 9, 0, 1);
  const sau = 18, cat = t.size * 0.4;
  const quet = ((f - 6) % 40) / 40;
  const tro = [ip(f, 4, fc, 260, 0, E.io), ip(f, 4, fc, 200, 0, E.io)];
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', perspective: 1200}}>
      <div style={{position: 'relative', transformOrigin: '50% 100%', transform: `rotateX(${ip(f, 0, 11, 85, 0, E.back)}deg)`}}>
        <div style={{position: 'absolute', inset: 0, top: sau, background: C.redD, clipPath: xien(cat)}}/>
        <div style={{position: 'relative', transform: `translateY(${lun * (sau - 4)}px) scale(${1 + 0.025 * Math.sin(f / 5)})`}}>
          <Khoi bg={C.red} cat={cat} style={{padding: `${t.size * 0.26}px ${t.size * 0.7}px ${t.size * 0.16}px`, overflow: 'hidden'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: t.size * 0.35}}>
              <Chu lines={t.lines} size={t.size} align="center"/>
              <div style={{width: t.size * 1.1, overflow: 'hidden'}}>
                <div style={{transform: `translateX(${((f * 4) % (t.size * 0.55)) - t.size * 0.2}px)`}}><Chu lines={['»']} size={t.size * 1.1}/></div>
              </div>
            </div>
          </Khoi>
          <div style={{position: 'absolute', inset: 0, clipPath: xien(cat), overflow: 'hidden', pointerEvents: 'none'}}>
            <div style={{position: 'absolute', top: '-20%', bottom: '-20%', width: 70, left: `${-20 + quet * 140}%`, background: 'rgba(255,255,255,0.45)', transform: 'skewX(-24deg)'}}/>
          </div>
        </div>
        <svg width={86} height={104} viewBox="0 0 30 36" style={{position: 'absolute', right: '8%', bottom: -60, transform: `translate(${tro[0]}px, ${tro[1]}px) scale(${1 - lun * 0.15})`}}>
          <polygon points="2,2 2,30 9,24 14,34 19,32 14,22 24,22" fill={C.white} stroke={C.black} strokeWidth={2.5} strokeLinejoin="round"/>
        </svg>
        {f >= fc ? <div style={{position: 'absolute', right: 'calc(8% + 20px)', bottom: -20, width: 80, height: 80, borderRadius: 40, border: `6px solid ${C.white}`,
          transform: `scale(${ip(f, fc, fc + 10, 0.3, 2.2)})`, opacity: ip(f, fc, fc + 10, 1, 0)}}/> : null}
      </div>
      {ph.lines.length ? (
        <div style={{marginTop: sau + 22, opacity: f >= 10 ? 1 : 0, transform: `translateX(${quat(f, 10, 9, -260)}px)`}}>
          <Khoi bg={C.black} cat={ph.size * 0.4} style={{padding: `${ph.size * 0.24}px ${ph.size * 0.8}px ${ph.size * 0.16}px`}}>
            <Chu lines={ph.lines} size={ph.size} fam={F.body} w={700}/>
          </Khoi>
        </div>) : null}
    </div>
  );
};

// 14. the-anh: ảnh trong khung cắt hai góc, khối đỏ lệch phía sau, đung đưa 3D từ trái, chú thích khối đen
export const TheAnh: React.FC<X> = ({p, f, n, doc}) => {
  const w = doc ? 860 : 900, h = doc ? 620 : 560, cg = 56;
  const cap = vua(S(p.chu), {maxW: w * 0.8, maxH: 110, maxSize: 46, lines: 2, fam: F.body, w: 900});
  return (
    <div style={{position: 'relative', paddingBottom: cap.lines.length ? 50 : 0, perspective: 1600}}>
      <div style={{position: 'relative', width: w, height: h, transformOrigin: 'left center', transform: `rotateY(${ip(f, 0, 14, -78, 0, E.out)}deg)`}}>
        <div style={{position: 'absolute', inset: 0, background: C.red, clipPath: catGoc(cg), transform: 'translate(22px, 22px)'}}/>
        <div style={{position: 'absolute', inset: 0, background: '#1B1B1B', clipPath: catGoc(cg), overflow: 'hidden'}}>
          {p.anh ? <img src={p.anh} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, n], [1.14, 1])})`}}/> : (
            <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(-45deg, #222 0 18px, #191919 18px 36px)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <Icon ten="anh" size={200}/>
            </div>)}
          <div style={{position: 'absolute', inset: 0, background: C.white, opacity: chop(f, 11, 6)}}/>
        </div>
        <div style={{position: 'absolute', left: 0, top: 0, width: cg * 1.6, height: 12, background: C.red, transform: `translate(${cg * 0.1}px, ${cg * 0.35}px) rotate(-45deg)`}}/>
      </div>
      {cap.lines.length ? (
        <div style={{position: 'absolute', left: -26, bottom: 0, opacity: f >= 9 ? 1 : 0, transform: `translateX(${quat(f, 9, 9, -200)}px)`}}>
          <Khoi bg={C.black} cat={cap.size * 0.4} style={{padding: `${cap.size * 0.26}px ${cap.size * 0.8}px ${cap.size * 0.18}px`, borderLeft: `10px solid ${C.red}`}}>
            <Chu lines={cap.lines} size={cap.size} fam={F.body} w={900}/>
          </Khoi>
        </div>) : null}
    </div>
  );
};

// 15. chu-khoa-2-tang: nhãn đỏ nhỏ trượt vào, chữ lớn đập từng từ với bóng đỏ cứng, gạch đỏ chạy dưới
export const ChuKhoa2Tang: React.FC<X> = ({p, f, doc}) => {
  const OW = ow(doc);
  const a = vua(HOA(S(p.nho)), {maxW: OW * 0.8, maxH: 110, maxSize: 54, lines: 2});
  const b = vua(HOA(S(p.lon)), {maxW: OW, maxH: doc ? 380 : 300, maxSize: 150, lines: 2, lh: 1.08});
  let k = 0;
  const soTu = b.lines.join(' ').split(' ').length, het = 5 + soTu * 3 + 4;
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
      {a.lines.length ? (
        <div style={{transform: `translateX(${ip(f, 0, 8, -200, 0, E.out)}px)`, opacity: ip(f, 0, 4, 0, 1), marginLeft: b.size * 0.12, marginBottom: b.size * 0.08}}>
          <Khoi bg={C.red} cat={a.size * 0.35} style={{padding: `${a.size * 0.2}px ${a.size * 0.55}px ${a.size * 0.1}px`}}>
            <Chu lines={a.lines} size={a.size}/>
          </Khoi>
        </div>) : null}
      <div style={{fontFamily: `"${F.disp}"`, fontWeight: 900, fontSize: b.size, lineHeight: 1.08, color: C.white, whiteSpace: 'nowrap',
        textShadow: `0.06em 0.06em 0 ${C.red}, 0.09em 0.09em 0 ${C.black}`, transform: `skewX(${NGHIENG}deg)`}}>
        {b.lines.map((l, i) => (
          <div key={i}>{l.split(' ').map((w, j) => {
            const t0 = 5 + 3 * k++;
            return <span key={j} style={{display: 'inline-block', marginRight: '0.24em', opacity: f >= t0 ? 1 : 0, transform: `scale(${dap(f, t0, 4, 2.1)})`}}>{w}</span>;
          })}</div>
        ))}
      </div>
      <div style={{height: Math.max(10, b.size * 0.09), width: '100%', marginTop: b.size * 0.06, background: C.red, transformOrigin: 'left center',
        transform: `skewX(-30deg) scaleX(${ip(f, het, het + 7, 0, 1, E.expo)})`}}/>
    </div>
  );
};

// 16. chu-sau-nguoi: chữ khổng lồ trần, từng ký tự trồi lên từ mép dưới, dòng 2 đỏ
export const ChuSauNguoi: React.FC<X> = ({p, f, W, H, doc, compact}) => {
  const dong = [S(p.d1), S(p.d2)].filter(Boolean).map(HOA);
  // compact: đang chiếu màn hình -> chữ lớn vừa phải, không phủ kín
  const maxH = (doc ? H * 0.44 : H * 0.7) * (compact ? 0.5 : 1) / Math.max(1, dong.length);
  const co = dong.map((d) => vua(d, {maxW: W * (compact ? 0.55 : 0.92), maxH, maxSize: 560, lines: doc && d.split(' ').length > 1 && d.length > 9 ? 2 : 1, lh: 1.0}));
  let k = 0;
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {co.map((c, i) => c.lines.map((l, j) => (
        <div key={`${i}-${j}`} style={{clipPath: 'inset(-45% -12% 0 -12%)', marginTop: i || j ? -c.size * 0.04 : 0}}>
          <div style={{fontFamily: `"${F.disp}"`, fontWeight: 900, fontSize: c.size, lineHeight: 1.04, whiteSpace: 'nowrap', color: i === 1 ? C.red : C.white,
            transform: `skewX(${NGHIENG}deg)`, letterSpacing: `${ip(f, 0, 18, 0.06, 0)}em`}}>
            {Array.from(l).map((ch, m) => {
              const t0 = 1 + k++ * 0.9;
              return <span key={m} style={{display: 'inline-block', transform: `translateY(${ip(f, t0, t0 + 8, 105, 0, E.out)}%)`}}>{ch === ' ' ? ' ' : ch}</span>;
            })}
          </div>
        </div>
      )))}
    </div>
  );
};
