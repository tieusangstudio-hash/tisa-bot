// Cổng TISA: vẽ một graphic gốc EG01–EG20 (bộ Editorial Gold) ở khổ bất kỳ, nền trong suốt khi transparent=true.
// Bộ gốc bố cục tuyệt đối cho 1080×1920. Dọc: vẽ đúng khổ thiết kế, phóng theo chiều ngang.
// Ngang: vẽ khung thiết kế 1080×1920 thu nhỏ, đặt vùng nội dung (theo từng mẫu) vào giữa khung;
// mẫu toàn màn thì phủ cả khung bằng màu rìa của nền gốc (nền gốc là gradient tròn nên nối liền).
import React from 'react';
import {Composition, AbsoluteFill, registerRoot} from 'remotion';
import {Graphic} from './src/Graphics';
import {Fonts} from './src/primitives';
import {MOI} from './src/tisa/Mau';

const PHU = ['EG01', 'EG02', 'EG12', 'EG20'];
// vùng nội dung theo chiều dọc (toạ độ thiết kế) của từng mẫu
const VUNG: Record<string, [number, number]> = {
  EG01: [60, 560], EG02: [1060, 1420], EG12: [1200, 1560], EG20: [1350, 1580],
  EG04: [470, 1190], EG05: [470, 1190], EG06: [460, 1180], EG07: [240, 1380], EG13: [400, 1100],
  EG14: [240, 1380], EG15: [330, 1100], EG16: [250, 1540], EG18: [240, 1440], EG19: [500, 1060],
};
const RIA: Record<string, string> = {cream: '#FFFEFA', dark: '#12120F', gold: '#F4DE80'};

const V: React.FC<any> = (p) => {
  const {w, h, fps, giay, atMs, tren, ...props} = p;
  const id = props.templateId;
  // mẫu TISA mới: vẽ thẳng ở khổ thật, tự đo chữ
  const M = MOI[id];
  if (M) {
    if (Array.isArray(atMs)) props.at = atMs.map((x: number) => Math.round(x * fps / 1000));
    return <AbsoluteFill style={{background: 'transparent'}}><Fonts/><M {...props} transparent={!!props.transparent}/></AbsoluteFill>;
  }
  const nen = ['EG06', 'EG11'].includes(id) ? 'gold' : (props.dark ?? ['EG05', 'EG07', 'EG15', 'EG16', 'EG19'].includes(id)) ? 'dark' : 'cream';
  const doc = h / w >= 1.6;
  const phu = PHU.includes(id);
  // lớp phủ: cỡ chữ gốc cố định -> nới bề ngang khung thiết kế (vw) để chữ không vỡ dòng lẻ
  let vw = 1080;
  if (phu) {
    // bề rộng ước tính một dòng: cỡ chữ × hệ số (chữ hoa rộng hơn, Lora nghiêng hẹp hơn Be Vietnam)
    const dong = (t: any, co: number, serif = false) => Math.max(0, ...String(t ?? '').split('\n').map((x) => {
      const hoa = x.length > 0 && x === x.toUpperCase();
      return x.length * co * (serif ? (hoa ? .7 : .5) : (hoa ? .74 : .56));
    }));
    const can = id === 'EG01' ? Math.max(dong(props.title, 132), dong(props.keyword, 64, true))
      : id === 'EG02' ? Math.max(dong(props.keyword, 78, true), dong(props.title, 48), dong(props.subtitle, 44))
      : id === 'EG12' ? Math.max(dong(props.keyword, 100, true), dong(props.title, 44), dong(props.subtitle, 38))
      : Math.max(dong(props.name, 58, true), dong(props.role, 30)) + 70;
    const le = id === 'EG20' ? 246 : 228, coSan = 1080 - le;
    // câu dài (> 24 ký tự) cho xuống 2 dòng cân nhau; cụm ngắn giữ 1 dòng
    const chinh = String((id === 'EG01' ? props.title : id === 'EG20' ? props.name : props.keyword) ?? '');
    vw = Math.round(Math.max(1080, (can > 1.3 * coSan && chinh.length > 24 ? can / 1.85 : can) + le));
  }
  const [a, b] = VUNG[id] ?? [220, 1580];
  let s: number, x: number, y: number;
  if (doc) {
    s = w / vw; x = 0;
    y = phu ? h * ((a + b) / 2 / 1920) - s * (a + b) / 2 : (h - 1920 * s) / 2;
    if (tren) y = h * .07 - s * a;  // đang chiếu cảnh quay màn hình: đặt dải trên
  } else {
    s = phu ? Math.min(h / 1080 * .75, (w * .9) / vw, (h * .9) / (b - a)) : Math.min(h / 1080, (h * .94) / (b - a));
    x = (w - vw * s) / 2; y = h / 2 - s * (a + b) / 2;
    if (tren) y = h * .05 - s * a;
  }
  return (
    <AbsoluteFill style={{background: props.transparent || PHU.includes(id) ? 'transparent' : RIA[nen]}}>
      <Fonts/>
      <div style={{position: 'absolute', left: x, top: y, width: vw, height: 1920, transform: `scale(${s})`, transformOrigin: '0 0'}}>
        <Graphic {...props} brand={props.brand ?? ''} sound={false} durationFrames={Math.max(1, Math.round(giay * fps))}/>
      </div>
    </AbsoluteFill>
  );
};

const R = () => <Composition id="TISA" component={V} width={1080} height={1920} fps={30} durationInFrames={90}
  defaultProps={{templateId: 'EG02', w: 1080, h: 1920, fps: 30, giay: 3}}
  calculateMetadata={({props}: any) => ({width: props.w, height: props.h, fps: props.fps, durationInFrames: Math.max(1, Math.round(props.giay * props.fps))})}/>;
registerRoot(R);
