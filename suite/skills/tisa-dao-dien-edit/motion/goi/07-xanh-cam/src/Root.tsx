import {Composition, Folder} from 'remotion';
import {Showcase, SHOWCASE_FRAMES} from './Showcase';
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
import {TEMPLATE_FRAMES} from './theme';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Showcase" component={Showcase} durationInFrames={SHOWCASE_FRAMES} fps={30} width={1080} height={1920} />
    <Folder name="TISA-EDIT-AI-XANH-CAM">
      <Composition id="01-Hook-Glass" component={HookGlass} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'MỞ ĐẦU TRONG 3 GIÂY', title: 'Đừng vội làm thật', highlight: 'làm thật', caption: 'Thử ý tưởng trước', accent: 'cyan'}} />
      <Composition id="02-Keyword-Caption" component={KeywordCaption} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'CAPTION THEO CỤM Ý', title: 'Tập trung vào điều đáng nhớ nhất', highlight: 'đáng nhớ', caption: 'Một nhịp nói, một cụm chữ', accent: 'cyan'}} />
      <Composition id="03-Comparison" component={Comparison} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'SO SÁNH NHANH', title: 'Nhanh hơn hay chắc hơn?', highlight: 'Nhanh hơn', caption: 'Ưu tiên tín hiệu trước khi đầu tư lớn.', accent: 'cyan'}} />
      <Composition id="04-Warning" component={Warning} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'ĐIỂM MÙ THƯỜNG GẶP', title: 'Đừng tối ưu quá sớm', highlight: 'quá sớm', caption: 'Tốn thời gian và nguồn lực', accent: 'orange'}} />
      <Composition id="05-Chapter-Transition" component={ChapterTransition} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'CHƯƠNG TIẾP THEO', title: 'Từ thử nhanh đến tăng trưởng', highlight: 'tăng trưởng', caption: 'Biến tín hiệu nhỏ thành hệ thống có thể lặp lại.', accent: 'cyan'}} />
      <Composition id="06-Conclusion" component={Conclusion} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'GÓC NHÌN CUỐI', title: 'Dùng AI như một đòn bẩy', highlight: 'đòn bẩy', caption: 'Lưu lại để áp dụng', accent: 'cyan'}} />
      <Composition id="07-Stat-Highlight" component={StatHighlight} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'KẾT QUẢ ĐO ĐƯỢC', title: 'TIẾT KIỆM THỜI GIAN', highlight: '80%', caption: 'Tập trung vào nội dung quan trọng', accent: 'cyan'}} />
      <Composition id="08-Process-Flow" component={ProcessFlow} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'QUY TRÌNH TỰ ĐỘNG', title: '3 BƯỚC RA VIDEO', highlight: '3 BƯỚC', caption: 'Từ clip thô đến bản dựng hoàn chỉnh', accent: 'cyan', items: ['NẠP CLIP', 'GIAO AI', 'NHẬN VIDEO']}} />
      <Composition id="09-Checklist" component={Checklist} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'KIỂM TRA TRƯỚC KHI ĐĂNG', title: 'VIDEO ĐÃ SẴN SÀNG?', highlight: 'SẴN SÀNG', caption: 'Đủ rõ để người xem hành động', accent: 'cyan', items: ['LỜI THOẠI MƯỢT', 'PHỤ ĐỀ RÕ', 'B-ROLL ĐÚNG Ý']}} />
      <Composition id="10-Social-Proof" component={SocialProof} durationInFrames={TEMPLATE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{kicker: 'HỌC VIÊN NÓI GÌ', title: 'Dựng nhanh hơn mà vẫn đúng chất riêng', highlight: 'HỌC VIÊN TISA', caption: 'Đã áp dụng AI Editor Agent', accent: 'cyan'}} />
    </Folder>
  </>
);
