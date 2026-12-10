// Cổng TISA của bộ "Đỏ Đen Năng Lượng" (phong cách 01): vẽ một graphic ở khổ bất kỳ.
// props: templateId + nội dung mẫu + w,h,fps,giay; zoom (tùy, <1 thu nhỏ), transparent (true = lớp phủ, nền trong suốt),
//        compact (true = bản gọn trong khung nhỏ khi đang chiếu cảnh quay màn hình).
// Thiết kế theo cạnh ngắn 1080px: khổ ngang là 1920×1080, khổ dọc 1080×1920.
import React from 'react';
import {AbsoluteFill, Composition, cancelRender, continueRender, delayRender, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import {C, E, ip, Nen, ChemVao, xien} from './src/kit';
import * as L from './src/lop-phu';
import * as T from './src/toan-man';

const PHONG: [string, string, string][] = [
  ['TMont', 'Montserrat-Black.ttf', '900'], ['TMont', 'Montserrat-ExtraBold.ttf', '800'],
  ['TBVP', 'BeVietnamPro-Bold.ttf', '700'], ['TBVP', 'BeVietnamPro-Black.ttf', '900'],
];
let napPhong: Promise<void> | null = null;
const nap = () => (napPhong ??= Promise.all(PHONG.map(async ([fam, tep, w]) => {
  const ff = new FontFace(fam, `url("${staticFile('fonts/' + tep)}")`, {weight: w});
  await ff.load(); (document.fonts as any).add(ff);
})).then(() => undefined));

const MAU: Record<string, React.FC<L.X>> = {
  'slash-title': L.TieuDe, 'strike-word': L.TuKhoa, 'impact-stamp': L.DauMoc, 'icon-blade': L.TheIcon, 'quote-slab': L.TrichDan,
  'name-strike': L.TenChucDanh, 'chevron-arrow': L.MuiTen, 'hazard-tape': L.CanhBao, 'shout-bubble': L.BongThoai, 'alert-panel': L.ThongBao,
  'type-bar': L.GoChu, 'icon-burst': L.EmojiNoi, 'cta-blade': L.NutCta, 'frame-cut': L.TheAnh, 'stack-punch': L.ChuKhoa2Tang, 'giant-type': L.ChuSauNguoi,
  'task-tiles': T.TheViec, 'check-rail': T.Checklist, 'bolt-branch': T.SoDoNhanh, 'stair-team': T.TheNhom, 'count-slam': T.DemSo,
  'versus-split': T.SoSanh, 'slash-bars': T.BieuDoCot, 'track-run': T.DongThoiGian, 'step-giant': T.Buoc, 'mega-slash': T.SoLonNhan,
};
const BANG = new Set(['task-tiles', 'check-rail', 'bolt-branch', 'stair-team', 'count-slam', 'versus-split', 'slash-bars', 'track-run', 'step-giant', 'mega-slash']);

const V: React.FC<any> = (p) => {
  const [h] = React.useState(() => delayRender('phông chữ'));
  const [san, setSan] = React.useState(false);
  React.useEffect(() => { nap().then(() => { setSan(true); continueRender(h); }).catch(cancelRender); }, [h]);
  const f = useCurrentFrame(), fps = p.fps || 30, n = Math.max(2, Math.round(p.giay * fps));
  const k = (Math.min(p.w, p.h) / 1080) * (Number(p.zoom) || 1);
  const W = p.w / k, H = p.h / k, doc = p.h > p.w;
  const full = !p.transparent, gon = !!p.compact, Mau = MAU[p.templateId];
  // rời cảnh: 7 khung cuối quất sang phải + nghiêng + mờ
  const r = ip(f, n - 7, n - 1, 0, 1, E.in);
  const ra: React.CSSProperties = {transform: `translateX(${r * W * 0.08}px) skewX(${-r * 18}deg)`, opacity: 1 - r};
  if (!san || !Mau) return <AbsoluteFill style={{backgroundColor: full ? C.black : 'transparent'}}/>;
  const x = {p, f, n, fps, W, H, doc};
  let noi: React.ReactNode;
  if (gon && BANG.has(p.templateId)) {
    // khung gọn: bảng đen xiên viền đỏ, giữ nguyên bố cục mẫu nhưng trong khung nhỏ
    const PW = doc ? 980 : 1440, PH = doc ? 760 : 540, vao = ip(f, 0, 8, 0, 1, E.expo);
    noi = (
      <div style={{position: 'absolute', left: (W - PW) / 2, top: (H - PH) / 2, width: PW, height: PH, transformOrigin: 'left center', transform: `scaleX(${vao})`}}>
        <div style={{position: 'absolute', inset: 0, background: C.red, clipPath: xien(46), transform: 'translate(12px, 12px)'}}/>
        <div style={{position: 'absolute', inset: 0, background: 'rgba(14,14,14,0.94)', clipPath: xien(46), overflow: 'hidden'}}>
          <Mau {...x} W={PW} H={PH} compact/>
        </div>
      </div>
    );
  } else if (BANG.has(p.templateId)) {
    noi = <Mau {...x}/>;
  } else {
    noi = <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Mau {...x} compact={gon}/></div>;
  }
  return (
    <AbsoluteFill style={{backgroundColor: full ? C.black : 'transparent'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${k})`, transformOrigin: '0 0', overflow: 'hidden'}}>
        {full ? <Nen f={f} n={n} W={W} H={H}/> : null}
        <div style={{position: 'absolute', inset: 0, ...ra}}>{noi}</div>
        {full ? <ChemVao f={f} W={W} H={H}/> : null}
      </div>
    </AbsoluteFill>
  );
};

const R = () => <Composition id="TISA" component={V} width={1920} height={1080} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'slash-title', d1: 'ĐỎ ĐEN', d2: 'NĂNG LƯỢNG', w: 1920, h: 1080, fps: 30, giay: 3, transparent: true}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps)), props})}/>;
registerRoot(R);
