// 10 mẫu DẠNG BẢNG (toàn màn; khi đang chiếu cảnh quay màn hình thì vẽ gọn trong khung nhỏ — compact).
// Mọi bố cục tính theo khung W×H được giao nên dùng được cho cả toàn màn lẫn khung gọn.
import React from 'react';
import {Easing, interpolate} from 'remotion';
import {C, F, E, NGHIENG, ip, dap, rung, chop, quat, HOA, vua, Chu, Khoi, xien, Icon, mocHien} from './kit';
import type {X} from './lop-phu';

const S = (x: unknown) => (x === undefined || x === null ? '' : String(x)).trim();
const ds = (a: unknown): string[] => (Array.isArray(a) ? a.map((m: any) => S(typeof m === 'object' && m ? m.chu ?? m.nhan : m)).filter(Boolean) : []);
const soDep = (v: number, le: number) => v.toLocaleString('vi-VN', {minimumFractionDigits: le, maximumFractionDigits: le});
const leCua = (x: number) => (Number.isInteger(x) ? 0 : Math.min(2, (String(x).split('.')[1] || '').length));

// 17. the-viec: lưới ô xiên, số thứ tự đỏ; mỗi ô lật xuống từ cạnh trên, ô mới nhất đỏ rực
export const TheViec: React.FC<X> = ({p, f, n, fps, W, H, doc, compact}) => {
  const m = ds(p.items).slice(0, 6), so = m.length;
  let cot = Number(p.cot) > 0 ? Math.min(3, Math.round(Number(p.cot))) : 0;
  if (!cot) cot = doc ? (so <= 3 ? 1 : 2) : so <= 3 ? so : so === 4 ? 2 : 3;
  if (doc && cot > 2) cot = 2;
  if (doc && !compact && so <= 4) cot = 1; // khổ dọc: ít mục thì một cột, ô to
  if (compact) cot = doc ? Math.min(so, 2) : so <= 3 ? so : so === 4 ? 2 : 3;
  const hang = Math.ceil(so / cot), gap = compact ? 18 : 30;
  const mx = W * (compact ? 0.04 : 0.07), my = H * (compact ? 0.06 : 0.12);
  const tw = (W - 2 * mx - (cot - 1) * gap) / cot;
  const th = Math.min((H - 2 * my - (hang - 1) * gap) / hang, tw * (doc ? 0.62 : 0.5));
  const tg = m.map((_, i) => mocHien(i, so, p.at, fps, n, 4, 6));
  const top = (H - (hang * th + (hang - 1) * gap)) / 2;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {m.map((t, i) => {
        const r = Math.floor(i / cot), c = i % cot, t0 = tg[i];
        const conLai = so - r * cot, lech = r === hang - 1 && conLai < cot ? ((cot - conLai) * (tw + gap)) / 2 : 0;
        const moi = f >= t0 && (i === so - 1 || f < tg[i + 1]);
        const so2 = String(i + 1).padStart(2, '0');
        const v = vua(t, {maxW: tw * 0.84, maxH: th * 0.5, maxSize: compact ? 60 : 88, lines: 2, fam: F.body, w: 900});
        return (
          <div key={i} style={{position: 'absolute', left: mx + lech + c * (tw + gap), top: top + r * (th + gap), width: tw, height: th, perspective: 1100,
            opacity: f >= t0 ? 1 : 0}}>
            <div style={{width: '100%', height: '100%', transformOrigin: '50% 0%', transform: `rotateX(${ip(f, t0, t0 + 9, -105, 0, E.back)}deg)`}}>
              <Khoi bg={moi ? C.red : C.ink2} cat={th * 0.18} bong={moi ? C.black : C.red} bongXY={[10, 10]} loe={chop(f, t0 + 6, 5)} style={{width: '100%', height: '100%'}}>
                <div style={{height: th, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: `0 ${th * 0.28}px 0 ${th * 0.3}px`}}>
                  <Chu lines={[so2]} size={th * 0.26} color={moi ? C.black : C.red}/>
                  <Chu lines={v.lines} size={v.size} fam={F.body} w={900}/>
                </div>
              </Khoi>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// 18. checklist: băng tiêu đề đỏ + hàng có ô vuông; đến lượt thì ô đỏ bật, dấu tích vẽ nhanh, vạch trắng quét
export const Checklist: React.FC<X> = ({p, f, n, fps, W, H, compact}) => {
  const m = ds(p.items).slice(0, 6), so = m.length;
  const doiF = p.doiMs !== undefined && p.doiMs !== null ? Math.round((p.doiMs / 1000) * fps) : 1e9;
  const td = HOA(f >= doiF && S(p.tieu_de_sau) ? S(p.tieu_de_sau) : S(p.tieu_de));
  const mx = W * (compact ? 0.05 : 0.08), rw = W - 2 * mx;
  const t = vua(td, {maxW: rw - 120, maxH: H * (compact ? 0.2 : 0.16), maxSize: compact ? 64 : 96, lines: 2});
  const hh = td ? t.size * t.lines.length * 1.12 + t.size * 0.5 : 0;
  const rh = Math.min(compact ? 110 : H > W ? 170 : 150, (H * (compact ? 0.9 : 0.8) - hh - 30) / Math.max(1, so));
  const tong = hh + 30 + so * rh, y0 = (H - tong) / 2;
  const tg = m.map((_, i) => mocHien(i, so, p.at, fps, n, 8, 7));
  const doi = f >= doiF ? ip(f, doiF, doiF + 8, 90, 0, E.back) : 0;
  const cs = m.map((x) => vua(x, {maxW: rw - rh * 1.3, maxH: rh * 0.74, maxSize: compact ? 54 : H > W ? 84 : 76, lines: 2, fam: F.body, w: 900, lh: 1.15}));
  const co = Math.min(...cs.map((c) => c.size));
  return (
    <div style={{position: 'absolute', left: mx, top: y0, width: rw}}>
      {td ? (
        <div style={{perspective: 900, transform: `translateX(${quat(f, 0, 9, -W)}px)`}}>
          <div style={{transform: `rotateX(${doi}deg)`}}>
            <Khoi bg={C.red} cat={t.size * 0.35} bong={C.white} bongXY={[0, 10]} loe={chop(f, doiF, 6)} style={{padding: `${t.size * 0.25}px ${t.size * 0.6}px ${t.size * 0.15}px`}}>
              <Chu lines={t.lines} size={t.size}/>
            </Khoi>
          </div>
        </div>) : null}
      <div style={{marginTop: 30}}>
        {m.map((x, i) => {
          const t0 = tg[i], on = f >= t0, b = rh * 0.56;
          const ve = ip(f, t0 + 2, t0 + 7, 0, 1, E.io);
          return (
            <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', position: 'relative', borderBottom: '2px solid rgba(255,255,255,0.12)',
              opacity: ip(f, 2 + i * 1.5, 7 + i * 1.5, 0, 1), transform: `translateX(${ip(f, 2 + i * 1.5, 9 + i * 1.5, 80, 0)}px)`}}>
              <div style={{width: b, height: b, flex: 'none', border: `${Math.max(4, b * 0.09)}px solid ${on ? C.red : C.white}`, background: on ? C.red : 'transparent',
                transform: `skewX(${NGHIENG}deg) scale(${on ? dap(f, t0, 3, 1.5) : 1})`, position: 'relative'}}>
                <svg viewBox="0 0 100 100" style={{position: 'absolute', inset: -b * 0.15, width: b * 1.3, height: b * 1.3, overflow: 'visible'}}>
                  <polyline points="14,52 40,78 92,16" fill="none" stroke={C.white} strokeWidth={16} strokeLinecap="square" strokeDasharray={130} strokeDashoffset={130 * (1 - ve)}/>
                </svg>
              </div>
              <div style={{marginLeft: rh * 0.36}}>
                <Chu lines={cs[i].lines} size={co} fam={F.body} w={900} lh={1.15} color={on ? C.white : 'rgba(255,255,255,0.4)'}/>
              </div>
              <div style={{position: 'absolute', left: 0, right: 0, bottom: -2, height: 6, background: C.white, transformOrigin: 'left center',
                transform: `scaleX(${ip(f, t0, t0 + 8, 0, 1, E.expo)})`, opacity: ip(f, t0 + 8, t0 + 16, 1, 0)}}/>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 19. so-do-nhanh: lục giác đỏ trung tâm (viền xoay), nhánh tia sét gấp khúc vẽ dần, nhãn trắng đập vào cuối nhánh
const LUC = 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)';
export const SoDoNhanh: React.FC<X> = ({p, f, n, fps, W, H, doc, compact}) => {
  const m = ds(p.items).slice(0, 6), so = m.length;
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) * (compact ? 0.3 : 0.24);
  const ben1 = Math.ceil(so / 2);
  const pos = m.map((_, i) => {
    const a = i < ben1, k = a ? i : i - ben1, tong = a ? ben1 : so - ben1;
    const t = tong === 1 ? 0.5 : k / (tong - 1);
    return doc && !compact
      ? {x: W * (0.22 + 0.56 * t), y: (a ? H * 0.15 : H * 0.85) + (tong === 3 && k === 1 ? (a ? 1 : -1) * H * 0.1 : 0)} // hàng 3 nhãn: nhãn giữa so le
      : {x: a ? W * 0.17 : W * 0.83, y: H * ((compact ? 0.18 : 0.2) + (compact ? 0.64 : 0.6) * t)};
  });
  const lw = doc && !compact ? W * 0.5 : W * 0.28;
  const tg = m.map((_, i) => mocHien(i, so, p.at, fps, n, 8, 6));
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {pos.map((q, i) => {
          const mxp = (cx + q.x) / 2, myp = (cy + q.y) / 2, dx = q.x - cx, dy = q.y - cy, L = Math.hypot(dx, dy) || 1;
          const k1 = {x: mxp + (-dy / L) * 34, y: myp + (dx / L) * 34}, k2 = {x: mxp - (-dy / L) * 34, y: myp - (dx / L) * 34};
          const d = `M${cx},${cy} L${(cx + k1.x) / 2 + (k1.x - cx) * 0.1},${(cy + k1.y) / 2} L${k1.x},${k1.y} L${k2.x},${k2.y} L${q.x},${q.y}`;
          const tong = L * 1.5, v = ip(f, tg[i] - 6, tg[i], 0, 1, E.io);
          return <path key={i} d={d} fill="none" stroke={C.red} strokeWidth={compact ? 8 : 11} strokeLinejoin="miter" strokeDasharray={tong} strokeDashoffset={tong * (1 - v)}/>;
        })}
      </svg>
      <div style={{position: 'absolute', left: cx - R / 2, top: cy - R / 2, width: R, height: R, transform: `scale(${dap(f, 0, 6, 2.2)})`}}>
        <div style={{position: 'absolute', inset: -R * 0.12, border: `6px solid ${C.white}`, clipPath: LUC, transform: `rotate(${f * 1.5}deg)`, background: 'transparent'}}>
          <div style={{position: 'absolute', inset: 0, background: C.white, clipPath: LUC}}/>
          <div style={{position: 'absolute', inset: 8, background: C.black, clipPath: LUC}}/>
        </div>
        <div style={{position: 'absolute', inset: 0, background: C.red, clipPath: LUC, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Icon ten={p.icon} size={R * 0.56} mau={C.white}/>
        </div>
      </div>
      {m.map((x, i) => {
        const v = vua(HOA(x), {maxW: lw * 0.8, maxH: compact ? 90 : 130, maxSize: compact ? 48 : 70, lines: 2}), t0 = tg[i];
        return (
          <div key={i} style={{position: 'absolute', left: pos[i].x, top: pos[i].y, transform: `translate(-50%,-50%) scale(${dap(f, t0, 4, 1.8)})`, opacity: f >= t0 ? 1 : 0}}>
            <Khoi bg={C.white} cat={v.size * 0.35} bong={C.red} bongXY={[8, 8]} style={{padding: `${v.size * 0.24}px ${v.size * 0.6}px ${v.size * 0.14}px`}}>
              <Chu lines={v.lines} size={v.size} color={C.black} align="center"/>
            </Khoi>
          </div>
        );
      })}
    </div>
  );
};

// 20. the-nhom: tiêu đề nhóm khổng lồ + nhãn đỏ, chữ nền viền mờ; các mục là thanh xiên xếp bậc thang, quất vào có quán tính
export const TheNhom: React.FC<X> = ({p, f, n, fps, W, H, doc, compact}) => {
  const m = ds(p.items).slice(0, 6), so = m.length;
  const doc2 = doc && !compact;
  const hx = W * (compact ? 0.04 : 0.07), hw = doc2 ? W * 0.86 : W * 0.36;
  const nh = vua(HOA(S(p.nhan)), {maxW: hw, maxH: 80, maxSize: compact ? 40 : 48});
  const td = vua(HOA(S(p.tieu_de)), {maxW: hw, maxH: doc2 ? H * 0.2 : H * 0.5, maxSize: 150, lines: 3, lh: 1.05});
  const cx0 = doc2 ? W * 0.07 : W * 0.47, cw = doc2 ? W * 0.86 : W * (compact ? 0.49 : 0.46);
  const bac = Math.min(46, cw * 0.06), y0 = doc2 ? H * 0.42 : H * 0.12, ah = doc2 ? H * 0.5 : H * 0.76;
  const ch = Math.min(compact ? 100 : doc2 ? 190 : 150, (ah - (so - 1) * 18) / Math.max(1, so));
  const yb = y0 + (ah - (so * ch + (so - 1) * 18)) / 2;
  const tg = m.map((_, i) => mocHien(i, so, p.at, fps, n, 7, 6));
  const cs = m.map((x) => vua(x, {maxW: cw - (so - 1) * bac - ch * 1.6, maxH: ch * 0.7, maxSize: compact ? 50 : doc2 ? 84 : 74, lines: 2, fam: F.body, w: 900, lh: 1.1}));
  const co = Math.min(...cs.map((c) => c.size));
  return (
    <div style={{position: 'absolute', inset: 0}}>
      {!compact && S(p.nhan) ? <div style={{position: 'absolute', left: -W * 0.02, bottom: -H * 0.04, fontFamily: `"${F.disp}"`, fontWeight: 900, fontSize: H * 0.3,
        color: 'transparent', WebkitTextStroke: '3px rgba(255,255,255,0.08)', whiteSpace: 'nowrap', transform: `skewX(${NGHIENG}deg) translateX(${-f * 1.2}px)`}}>{HOA(S(p.nhan))}</div> : null}
      <div style={{position: 'absolute', left: hx, top: doc2 ? H * 0.1 : 0, height: doc2 ? H * 0.3 : H, display: 'flex', flexDirection: 'column', justifyContent: 'center',
        transform: `translateX(${quat(f, 0, 10, -W * 0.4)}px)`}}>
        {nh.lines.length ? <div style={{alignSelf: 'flex-start', marginBottom: 14}}>
          <Khoi bg={C.red} cat={nh.size * 0.35} style={{padding: `${nh.size * 0.2}px ${nh.size * 0.55}px ${nh.size * 0.1}px`}}><Chu lines={nh.lines} size={nh.size} ls={0.06}/></Khoi></div> : null}
        {td.lines.map((l, i) => (
          <div key={i} style={{clipPath: 'inset(-40% -10% 0 -10%)'}}>
            <div style={{transform: `translateY(${ip(f, 3 + i * 2, 11 + i * 2, 110, 0)}%)`}}><Chu lines={[l]} size={td.size} lh={1.05}/></div>
          </div>
        ))}
        <div style={{width: td.size * 1.6, height: 12, background: C.red, marginTop: 16, transform: `skewX(-30deg) scaleX(${ip(f, 8, 14, 0, 1)})`, transformOrigin: 'left'}}/>
      </div>
      {m.map((x, i) => {
        const t0 = tg[i], lech = i * bac;
        return (
          <div key={i} style={{position: 'absolute', left: cx0 + lech, top: yb + i * (ch + 18), width: cw - (so - 1) * bac, height: ch, opacity: f >= t0 ? 1 : 0,
            transform: `translateX(${quat(f, t0, 10, W * 0.5)}px) skewX(${ip(f, t0, t0 + 8, -30, 0)}deg)`}}>
            <Khoi bg={C.ink2} cat={ch * 0.3} bong={C.red} bongXY={[8, 8]} style={{width: '100%', height: '100%'}}>
              <div style={{height: ch, display: 'flex', alignItems: 'center', padding: `0 ${ch * 0.4}px`}}>
                <Chu lines={[`/${String(i + 1).padStart(2, '0')}`]} size={ch * 0.36} color={C.red} style={{marginRight: ch * 0.25, flex: 'none'}}/>
                <Chu lines={cs[i].lines} size={co} fam={F.body} w={900} lh={1.1}/>
              </div>
            </Khoi>
          </div>
        );
      })}
    </div>
  );
};

// 21. dem-so: số khổng lồ chạy, dải chém đỏ sau số; về đích thì đập + rung + lóe; nhãn trồi lên
export const DemSo: React.FC<X> = ({p, f, n, W, H, compact}) => {
  const tu = Number(p.tu) || 0, den = Number(p.den) || 0, le = Math.max(leCua(tu), leCua(den));
  const dv = S(p.don_vi), xong = Math.max(16, Math.round(n * 0.55));
  const v = interpolate(f, [3, xong], [tu, den], {easing: Easing.out(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cuoi = soDep(den, le), dvDai = dv.length > 2;
  const t = vua(cuoi + (dvDai ? '' : dv), {maxW: W * (dvDai ? 0.8 : 0.86), maxH: H * (compact ? 0.5 : 0.44), maxSize: 420, nghieng: true});
  const dvC = dvDai ? vua(HOA(dv), {maxW: W * 0.7, maxH: H * 0.12, maxSize: 110}) : null;
  const nh = vua(HOA(S(p.nhan)), {maxW: W * 0.8, maxH: H * (compact ? 0.18 : 0.16), maxSize: compact ? 56 : H > W ? 80 : 66, lines: 2});
  const [sx, sy] = rung(f, xong, 16, 9);
  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `translate(${sx}px,${sy}px)`}}>
      <div style={{position: 'relative'}}>
        <div style={{position: 'absolute', left: '-8%', right: '-8%', top: '30%', height: '42%', background: C.red, transformOrigin: 'left center',
          transform: `skewX(-30deg) scaleX(${ip(f, 1, 9, 0, 1, E.expo)})`}}/>
        <div style={{position: 'relative', display: 'flex', alignItems: 'baseline', transform: `scale(${f >= xong ? dap(f, xong, 3, 1.18) : 1})`,
          textShadow: f >= xong ? `0 0 ${40 * chop(f, xong, 10)}px rgba(255,255,255,0.9)` : undefined}}>
          <Chu lines={[soDep(v, le)]} size={t.size} lh={1.05} style={{fontVariantNumeric: 'tabular-nums', textShadow: `0.04em 0.04em 0 ${C.black}`}}/>
          {dv && !dvDai ? <Chu lines={[dv]} size={t.size * 0.5} color={C.white} style={{marginLeft: t.size * 0.06, textShadow: `0.05em 0.05em 0 ${C.black}`}}/> : null}
        </div>
      </div>
      {dvC ? <div style={{marginTop: 6, opacity: ip(f, xong - 8, xong - 2, 0, 1)}}><Chu lines={dvC.lines} size={dvC.size} color={C.red}/></div> : null}
      {nh.lines.length ? (
        <div style={{marginTop: compact ? 14 : 34, clipPath: 'inset(-30% -10% 0 -10%)'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 22, transform: `translateY(${ip(f, xong - 8, xong, 120, 0)}%)`}}>
            <div style={{width: 16, height: nh.size * nh.lines.length * 1.05, background: C.red, transform: `skewX(${NGHIENG}deg)`}}/>
            <Chu lines={nh.lines} size={nh.size} lh={1.08}/>
          </div>
        </div>) : null}
    </div>
  );
};

// 22. so-sanh: màn tách chéo — nửa xám (✕) và nửa đỏ (✓) quất vào từ hai phía, va nhau ở đường chém, VS đập giữa
export const SoSanh: React.FC<X> = ({p, f, n, fps, W, H, doc, compact}) => {
  const tr = p.trai || {}, ph = p.phai || {};
  const lm = ds(tr.muc).slice(0, 5), rm = ds(ph.muc).slice(0, 5);
  const dd = doc && !compact;
  const hienF = p.hienMs !== undefined && p.hienMs !== null ? Math.max(12, Math.min(Math.round((p.hienMs / 1000) * fps), n - 22)) : 14;
  const cw = dd ? W * 0.84 : W * 0.39, chh = dd ? H * 0.36 : H * 0.8;
  const so = Math.max(lm.length, rm.length, 1);
  const tieuH = chh * 0.26, rh = Math.min(dd ? 110 : 135, (chh - tieuH) / so);
  const lt = vua(HOA(S(tr.tieu_de)), {maxW: cw, maxH: tieuH * 0.9, maxSize: compact ? 60 : 100, lines: 2});
  const rt = vua(HOA(S(ph.tieu_de)), {maxW: cw, maxH: tieuH * 0.9, maxSize: compact ? 60 : 100, lines: 2});
  const mc = [...lm, ...rm].map((x) => vua(x, {maxW: cw - rh * 0.9, maxH: rh * 0.78, maxSize: compact ? 44 : 64, lines: 2, fam: F.body, w: 900, lh: 1.12}));
  const co = Math.min(...mc.map((c) => c.size));
  const [sx, sy] = rung(f, 9, 16, 9);
  const vungT = dd ? 'polygon(0 0, 100% 0, 100% 44%, 0 54%)' : 'polygon(0 0, 55% 0, 45% 100%, 0 100%)';
  const vungP = dd ? 'polygon(0 54%, 100% 44%, 100% 100%, 0 100%)' : 'polygon(55% 0, 100% 0, 100% 100%, 45% 100%)';
  const cot = (title: typeof lt, items: string[], dung: boolean, t0: number, off: number) => (
    <div style={{width: cw}}>
      <Chu lines={title.lines} size={title.size} color={dung ? C.white : '#CFCFCF'} lh={1.05}/>
      <div style={{width: title.size * 1.4, height: 10, background: dung ? C.white : C.red, margin: `${title.size * 0.15}px 0 ${title.size * 0.25}px`, transform: 'skewX(-30deg)'}}/>
      {items.map((x, i) => {
        const tt = t0 + i * 3;
        return (
          <div key={i} style={{height: rh, display: 'flex', alignItems: 'center', gap: rh * 0.22, opacity: f >= tt ? 1 : 0, transform: `translateX(${ip(f, tt, tt + 7, dung ? 60 : -60, 0)}px)`}}>
            <div style={{width: rh * 0.5, height: rh * 0.5, flex: 'none', position: 'relative', background: dung ? C.white : 'transparent', transform: `skewX(${NGHIENG}deg)`,
              border: dung ? 'none' : `4px solid #777`}}>
              <svg viewBox="0 0 100 100" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
                {dung ? <polyline points="18,52 42,76 86,22" fill="none" stroke={C.red} strokeWidth={16}/> :
                  <><line x1={22} y1={22} x2={78} y2={78} stroke="#9A9A9A" strokeWidth={14}/><line x1={78} y1={22} x2={22} y2={78} stroke="#9A9A9A" strokeWidth={14}/></>}
              </svg>
            </div>
            <Chu lines={mc[off + i].lines} size={co} fam={F.body} w={900} lh={1.12} color={dung ? C.white : '#B4B4B4'}/>
          </div>
        );
      })}
    </div>
  );
  return (
    <div style={{position: 'absolute', inset: 0, transform: `translate(${sx}px,${sy}px)`, perspective: 1800}}>
      <div style={{position: 'absolute', inset: 0, transform: dd ? `translateY(${quat(f, 0, 10, -H * 0.6)}px)` : `translateX(${quat(f, 0, 10, -W * 0.6)}px) rotateY(${ip(f, 0, 10, 25, 0)}deg)`}}>
        <div style={{position: 'absolute', inset: 0, background: '#1E1E1E', clipPath: vungT}}/>
        <div style={{position: 'absolute', left: dd ? W * 0.08 : W * 0.05, top: dd ? H * 0.06 : H * 0.1}}>{cot(lt, lm, false, 9, 0)}</div>
      </div>
      <div style={{position: 'absolute', inset: 0, transform: dd ? `translateY(${quat(f, 2, 10, H * 0.6)}px)` : `translateX(${quat(f, 2, 10, W * 0.6)}px) rotateY(${ip(f, 2, 12, -25, 0)}deg)`}}>
        <div style={{position: 'absolute', inset: 0, background: C.red, clipPath: vungP}}/>
        <div style={{position: 'absolute', left: dd ? W * 0.08 : W * 0.58, top: dd ? H * 0.56 : H * 0.1}}>{cot(rt, rm, true, hienF, lm.length)}</div>
      </div>
      <div style={{position: 'absolute', inset: 0, background: C.white, opacity: chop(f, 9, 5) * 0.55}}/>
      <div style={{position: 'absolute', left: W / 2, top: H / 2, transform: `translate(-50%,-50%) scale(${dap(f, 8, 5, 2.6)})`, opacity: f >= 8 ? 1 : 0}}>
        <Khoi bg={C.black} cat={40} bong={C.white} bongXY={[8, 8]} style={{padding: compact ? '10px 40px 4px' : '16px 56px 8px'}}>
          <Chu lines={['VS']} size={compact ? 80 : 120}/>
        </Khoi>
      </div>
    </div>
  );
};

// 23. bieu-do-cot: cột hình bình hành mọc từ đường đáy (vượt nhẹ), số chạy trên đỉnh, cột cao nhất đỏ
export const BieuDoCot: React.FC<X> = ({p, f, n, W, H, doc, compact}) => {
  const cot = (Array.isArray(p.cot) ? p.cot : []).slice(0, 6).map((c: any) => ({nhan: S(c.nhan), v: Math.max(0, Number(c.gia_tri) || 0)}));
  const so = cot.length, max = Math.max(1e-9, ...cot.map((c: any) => c.v)), dv = S(p.don_vi);
  const td = vua(HOA(S(p.tieu_de)), {maxW: W * 0.84, maxH: H * (compact ? 0.16 : 0.14), maxSize: compact ? 60 : 78, lines: 2});
  const x0 = W * 0.1, x1 = W * 0.9, base = H * (compact ? 0.78 : doc ? 0.8 : 0.8), top = H * (compact ? 0.32 : doc ? 0.3 : 0.34);
  const slot = (x1 - x0) / so, bw = Math.min(slot * 0.58, 260);
  const nhs = cot.map((c: any) => vua(HOA(c.nhan), {maxW: slot * 0.92, maxH: H * 0.1, maxSize: compact ? 36 : 54, lines: 2}));
  const nco = Math.min(...nhs.map((x: any) => x.size));
  const gs = cot.map((c: any) => vua(soDep(c.v, leCua(c.v)) + dv, {maxW: slot * 0.95, maxH: 100, maxSize: compact ? 54 : 84}));
  const gco = Math.min(...gs.map((x: any) => x.size));
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', left: x0, top: H * (compact ? 0.06 : 0.1), transform: `translateX(${quat(f, 0, 9, -W * 0.4)}px)`}}>
        <Chu lines={td.lines} size={td.size}/>
        <div style={{width: td.size * 2, height: 10, marginTop: 10, background: C.red, transform: 'skewX(-30deg)'}}/>
      </div>
      <div style={{position: 'absolute', left: x0 - 20, width: x1 - x0 + 40, top: base, height: 8, background: C.white, transformOrigin: 'left', transform: `scaleX(${ip(f, 0, 8, 0, 1, E.expo)})`}}/>
      {cot.map((c: any, i: number) => {
        const t0 = 5 + i * 4, g = ip(f, t0, t0 + 14, 0, 1, E.back), h = (base - top) * (c.v / max), cao = c.v === max;
        const cx = x0 + slot * (i + 0.5);
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: cx - bw / 2, top: base - h, width: bw, height: h, transformOrigin: '50% 100%', transform: `scaleY(${g}) skewX(${NGHIENG}deg)`,
              background: cao ? C.red : '#EDEDED', boxShadow: `10px 0 0 ${cao ? C.redD : '#8A8A8A'}`}}/>
            <div style={{position: 'absolute', left: cx, top: base - h * Math.min(1, g) - gco * 1.25, transform: 'translateX(-50%)', opacity: ip(f, t0 + 2, t0 + 6, 0, 1)}}>
              <Chu lines={[soDep(c.v * Math.min(1, g), leCua(c.v)) + dv]} size={gco} color={cao ? C.redHot : C.white} style={{fontVariantNumeric: 'tabular-nums'}}/>
            </div>
            <div style={{position: 'absolute', left: cx, top: base + 22, transform: 'translateX(-50%)', opacity: ip(f, t0, t0 + 6, 0, 1)}}>
              <Chu lines={nhs[i].lines} size={nco} color={cao ? C.white : '#BDBDBD'} align="center" w={800}/>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

// 24. dong-thoi-gian: đường ray sọc, vệt đỏ chạy tới từng mốc; mốc là cờ xiên đập sáng khi tới, nhãn so le trên/dưới
export const DongThoiGian: React.FC<X> = ({p, f, n, fps, W, H, doc, compact}) => {
  const moc = (Array.isArray(p.moc) ? p.moc : []).slice(0, 6).map((m: any, i: number) => ({nhan: S(m.nhan) || String(i + 1), chu: S(m.chu)}));
  const so = moc.length, dd = doc && !compact;
  const tg = moc.map((_: any, i: number) => mocHien(i, so, p.at, fps, n, 6, 7));
  const a0 = dd ? H * 0.12 : W * 0.1, a1 = dd ? H * 0.88 : W * 0.9;
  const vt = (i: number) => (so === 1 ? (a0 + a1) / 2 : a0 + ((a1 - a0) * i) / (so - 1));
  const truc = dd ? W * 0.2 : H * 0.5;
  let tien = a0 - 30;
  for (let i = 0; i < so; i++) tien = f >= tg[i] - 6 ? ip(f, tg[i] - 6, tg[i], i ? vt(i - 1) : a0 - 30, vt(i), E.io) : tien;
  const khe = (a1 - a0) / Math.max(1, so - 1);
  const cs = moc.map((m: any) => vua(m.chu, dd ? {maxW: W * 0.58, maxH: khe * 0.7, maxSize: 80, lines: 3, fam: F.body, w: 900, lh: 1.12}
    : {maxW: Math.min(khe * 0.95, W * 0.3), maxH: H * (compact ? 0.3 : 0.24), maxSize: compact ? 46 : 66, lines: 3, fam: F.body, w: 900, lh: 1.12}));
  const co = Math.min(...cs.map((c: any) => c.size));
  const fl = dd ? 140 : compact ? 100 : 150;
  const ray = 22;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', ...(dd ? {left: truc - ray / 2, top: a0 - 30, width: ray, height: a1 - a0 + 60} : {left: a0 - 30, top: truc - ray / 2, width: a1 - a0 + 60, height: ray}),
        background: 'repeating-linear-gradient(-45deg, #2E2E2E 0 12px, #1A1A1A 12px 24px)', transformOrigin: dd ? '50% 0' : '0 50%', transform: dd ? `scaleY(${ip(f, 0, 8, 0, 1)})` : `scaleX(${ip(f, 0, 8, 0, 1)})`}}/>
      <div style={{position: 'absolute', ...(dd ? {left: truc - ray / 2, top: a0 - 30, width: ray, height: Math.max(0, tien - a0 + 30)} : {left: a0 - 30, top: truc - ray / 2, width: Math.max(0, tien - a0 + 30), height: ray}),
        background: C.red, boxShadow: `0 0 24px ${C.red}`}}/>
      <div style={{position: 'absolute', left: dd ? truc : tien, top: dd ? tien : truc, width: 0, height: 0}}>
        <svg width={60} height={60} viewBox="0 0 60 60" style={{position: 'absolute', left: -30, top: -30, transform: `rotate(${dd ? 90 : 0}deg)`}}>
          <polygon points="8,8 36,30 8,52 22,30" fill={C.white}/><polygon points="26,8 54,30 26,52 40,30" fill={C.white}/>
        </svg>
      </div>
      {moc.map((m: any, i: number) => {
        const t0 = tg[i], toi = f >= t0, x = dd ? truc : vt(i), y = dd ? vt(i) : truc, tren = !dd && i % 2 === 0;
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: x, top: y, width: fl, height: fl * 0.78, marginLeft: -fl / 2, marginTop: -fl * 0.39,
              transform: `scale(${toi ? dap(f, t0, 4, 1.7) : ip(f, 2 + i * 2, 8 + i * 2, 0, 0.8)})`}}>
              <Khoi bg={toi ? C.red : C.ink} cat={fl * 0.2} bong={toi ? C.white : '#3A3A3A'} bongXY={[6, 6]} loe={chop(f, t0, 5)} style={{width: '100%', height: '100%'}}>
                <div style={{height: fl * 0.78, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <Chu lines={[HOA(m.nhan)]} size={fl * (m.nhan.length > 2 ? 0.3 : 0.46)} color={toi ? C.white : '#8A8A8A'}/>
                </div>
              </Khoi>
            </div>
            <div style={{position: 'absolute', ...(dd ? {left: truc + fl * 0.8, top: y, transform: `translateY(-50%) translateX(${ip(f, t0, t0 + 8, 60, 0)}px)`}
              : {left: x, top: tren ? y - fl * 0.6 : y + fl * 0.6, transform: `translate(-50%, ${tren ? -100 : 0}%) translateY(${ip(f, t0, t0 + 8, tren ? -40 : 40, 0)}px)`}),
              opacity: ip(f, t0, t0 + 5, 0, 1)}}>
              <Chu lines={cs[i].lines} size={co} fam={F.body} w={900} lh={1.12} align={dd ? 'left' : 'center'}/>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

// 25. buoc: số bước khổng lồ viền rỗng, ruột đỏ dâng lên; tiêu đề quất vào; thanh tiến trình đoạn xiên chạy
export const Buoc: React.FC<X> = ({p, f, n, W, H, doc, compact}) => {
  const so0 = S(p.so) || '1', so = /^\d$/.test(so0) ? '0' + so0 : HOA(so0);
  const dd = doc && !compact;
  const nW = dd ? W * 0.8 : W * 0.4, nH = dd ? H * 0.3 : H * 0.72;
  const nu = vua(so, {maxW: nW, maxH: nH, maxSize: 640, lh: 1});
  const cw = dd ? W * 0.84 : W * 0.44;
  const td = vua(HOA(S(p.tieu_de)), {maxW: cw, maxH: dd ? H * 0.2 : H * 0.36, maxSize: compact ? 84 : 118, lines: 3, lh: 1.05});
  const ph = vua(HOA(S(p.phu)), {maxW: cw, maxH: H * 0.1, maxSize: compact ? 34 : 44, lines: 2, w: 800, ls: 0.08});
  const day = ip(f, 4, Math.max(16, n * 0.5), 0, 100, E.io), seg = 10, chay = ip(f, 8, Math.max(20, n * 0.7), 0, seg, Easing.linear);
  const lop = (fill: boolean) => (
    <div style={{position: fill ? 'absolute' : 'relative', inset: 0, fontFamily: `"${F.disp}"`, fontWeight: 900, fontSize: nu.size, lineHeight: 1, whiteSpace: 'nowrap',
      color: fill ? C.red : 'transparent', WebkitTextStroke: fill ? undefined : `${Math.max(4, nu.size * 0.014)}px ${C.white}`, transform: `skewX(${NGHIENG}deg)`,
      clipPath: fill ? `inset(${100 - day}% -10% 0 -10%)` : undefined}}>{so}</div>
  );
  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: dd ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: dd ? H * 0.03 : W * 0.04}}>
      <div style={{position: 'relative', transform: `translateX(${quat(f, 0, 10, dd ? 0 : -W * 0.4)}px) translateY(${dd ? quat(f, 0, 10, -H * 0.3) : 0}px)`}}>
        {lop(false)}{lop(true)}
      </div>
      <div style={{width: cw, transform: `translateX(${quat(f, 4, 10, W * 0.5)}px)`, opacity: f >= 4 ? 1 : 0}}>
        <Khoi bg={C.red} cat={18} style={{display: 'inline-block', padding: '8px 26px 2px', marginBottom: 14}}><Chu lines={[`BƯỚC ${so}`]} size={compact ? 32 : 40} ls={0.06}/></Khoi>
        <Chu lines={td.lines} size={td.size} lh={1.05}/>
        {ph.lines.length ? <div style={{marginTop: 14}}><Chu lines={ph.lines} size={ph.size} w={800} ls={0.08} color="#BDBDBD"/></div> : null}
        <div style={{display: 'flex', gap: 8, marginTop: compact ? 18 : 34}}>
          {Array.from({length: seg}, (_, i) => (
            <div key={i} style={{flex: 1, height: compact ? 14 : 20, background: chay > i ? C.red : '#333', transform: 'skewX(-30deg)',
              opacity: chay > i ? 1 : 0.8, boxShadow: chay > i && chay < i + 1.5 ? `0 0 18px ${C.redHot}` : undefined}}/>
          ))}
        </div>
      </div>
    </div>
  );
};

// 26. so-lon-nhan: con số khổng lồ bị chém đôi — nửa trên từ trái, nửa dưới từ phải, ghép lại lóe vết chém; băng đen nghiêng chở dòng chữ
export const SoLonNhan: React.FC<X> = ({p, f, W, H, doc, compact}) => {
  const so = HOA(S(p.so)), dd = doc && !compact;
  const t = vua(so, {maxW: W * 0.86, maxH: H * (dd ? 0.36 : compact ? 0.55 : 0.6), maxSize: 720, lines: so.length > 8 ? 2 : 1, lh: 1});
  const d = vua(HOA(S(p.dong)), {maxW: W * 0.78, maxH: H * (compact ? 0.22 : 0.18), maxSize: compact ? 70 : 92, lines: 2});
  const [sx, sy] = rung(f, 9, 22, 10);
  const top = 'polygon(-10% -10%, 110% -10%, 110% 44%, -10% 60%)', bot = 'polygon(-10% 60%, 110% 44%, 110% 110%, -10% 110%)';
  const lop = (cp: string, dx: number) => (
    <div style={{position: 'absolute', inset: 0, clipPath: cp, transform: `translateX(${dx}px)`}}>
      <Chu lines={t.lines} size={t.size} lh={1} align="center"/>
    </div>
  );
  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', transform: `translate(${sx}px,${sy}px)`}}>
      <div style={{position: 'absolute', left: '50%', top: '50%', width: W * 0.36, height: H * 1.6, marginLeft: -W * 0.18, marginTop: -H * 0.8, background: C.red, opacity: 0.9,
        transform: `rotate(28deg) scaleY(${ip(f, 0, 8, 0, 1, E.expo)})`}}/>
      <div style={{position: 'relative'}}>
        <div style={{visibility: 'hidden'}}><Chu lines={t.lines} size={t.size} lh={1} align="center"/></div>
        {lop(top, quat(f, 0, 9, -W))}
        {lop(bot, quat(f, 0, 9, W))}
        {f >= 8 && f < 16 ? <div style={{position: 'absolute', left: '-15%', right: '-15%', top: '50%', height: 10, background: C.white, opacity: chop(f, 8, 8),
          transform: 'rotate(-7deg)', boxShadow: `0 0 30px ${C.white}`}}/> : null}
      </div>
      {d.lines.length ? (
        <div style={{marginTop: dd ? 30 : -t.size * 0.08, transform: `rotate(-4deg) translateX(${quat(f, 11, 10, W)}px)`, opacity: f >= 11 ? 1 : 0, zIndex: 2}}>
          <Khoi bg={C.black} cat={d.size * 0.4} bong={C.white} bongXY={[0, -8]} style={{padding: `${d.size * 0.26}px ${d.size * 0.9}px ${d.size * 0.14}px`}}>
            <Chu lines={d.lines} size={d.size} align="center"/>
          </Khoi>
        </div>) : null}
    </div>
  );
};
