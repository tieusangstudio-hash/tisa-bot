import type {ReactNode} from 'react';
import {AbsoluteFill, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {theme, TEMPLATE_FRAMES} from './theme';
import {HookGlass} from './templates/HookGlass';
import {KeywordCaption} from './templates/KeywordCaption';
import {Comparison} from './templates/Comparison';
import {Warning} from './templates/Warning';
import {ChapterTransition} from './templates/ChapterTransition';
import {Conclusion} from './templates/Conclusion';
import {StatHighlight} from './templates/StatHighlight';
import {ProcessFlow} from './templates/ProcessFlow';
import {Checklist} from './templates/Checklist';
import {SocialProof} from './templates/SocialProof';

const STEP = 142;

const SceneWindow: React.FC<{children: ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, 7, TEMPLATE_FRAMES - 10, TEMPLATE_FRAMES - 2],
    [0, 1, 1, 0],
    {
      easing: [theme.ease.out, theme.ease.inOut, theme.ease.in],
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  return <AbsoluteFill style={{opacity}}>{children}</AbsoluteFill>;
};

export const Showcase: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: theme.colors.bg}}>
    <Sequence durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <HookGlass
          kicker="MỞ ĐẦU TRONG 3 GIÂY"
          title="Đừng vội làm thật"
          highlight="làm thật"
          caption="Thử ý tưởng trước"
          accent="cyan"
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <KeywordCaption
          kicker="CAPTION THEO CỤM Ý"
          title="Tập trung vào điều đáng nhớ nhất"
          highlight="đáng nhớ"
          caption="Một nhịp nói, một cụm chữ"
          accent="cyan"
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP * 2} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <Comparison
          kicker="SO SÁNH NHANH"
          title="Nhanh hơn hay chắc hơn?"
          highlight="Nhanh hơn"
          caption="Ưu tiên tín hiệu thị trường trước khi đầu tư lớn."
          accent="cyan"
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP * 3} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <Warning
          kicker="ĐIỂM MÙ THƯỜNG GẶP"
          title="Đừng tối ưu quá sớm"
          highlight="quá sớm"
          caption="Chôn vốn"
          accent="orange"
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP * 4} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <ChapterTransition
          kicker="CHƯƠNG TIẾP THEO"
          title="Từ thử nhanh đến tăng trưởng"
          highlight="tăng trưởng"
          caption="Biến một tín hiệu nhỏ thành hệ thống có thể lặp lại."
          accent="cyan"
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP * 5} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <Conclusion
          kicker="GÓC NHÌN CUỐI"
          title="Dùng AI như một đòn bẩy"
          highlight="đòn bẩy"
          caption="Lưu lại để áp dụng"
          accent="cyan"
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP * 6} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <StatHighlight
          kicker="KẾT QUẢ ĐO ĐƯỢC"
          title="TIẾT KIỆM THỜI GIAN"
          highlight="80%"
          caption="Tập trung vào nội dung quan trọng"
          accent="cyan"
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP * 7} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <ProcessFlow
          kicker="QUY TRÌNH TỰ ĐỘNG"
          title="3 BƯỚC RA VIDEO"
          highlight="3 BƯỚC"
          caption="Từ clip thô đến bản dựng hoàn chỉnh"
          accent="cyan"
          items={['NẠP CLIP', 'GIAO AI', 'NHẬN VIDEO']}
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP * 8} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <Checklist
          kicker="KIỂM TRA TRƯỚC KHI ĐĂNG"
          title="VIDEO ĐÃ SẴN SÀNG?"
          highlight="SẴN SÀNG"
          caption="Đủ rõ để người xem hành động"
          accent="cyan"
          items={['LỜI THOẠI MƯỢT', 'PHỤ ĐỀ RÕ', 'B-ROLL ĐÚNG Ý']}
        />
      </SceneWindow>
    </Sequence>
    <Sequence from={STEP * 9} durationInFrames={TEMPLATE_FRAMES}>
      <SceneWindow>
        <SocialProof
          kicker="HỌC VIÊN NÓI GÌ"
          title="Dựng nhanh hơn mà vẫn đúng chất riêng"
          highlight="HỌC VIÊN TISA"
          caption="Đã áp dụng AI Editor Agent"
          accent="cyan"
        />
      </SceneWindow>
    </Sequence>
  </AbsoluteFill>
);

export const SHOWCASE_FRAMES = STEP * 9 + TEMPLATE_FRAMES;
