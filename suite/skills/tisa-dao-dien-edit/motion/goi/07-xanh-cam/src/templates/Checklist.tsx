import {AbsoluteFill} from 'remotion';
import {Entrance, GlassCard, Kicker, Stage, Underline, WordLine} from '../components/Shared';
import {TemplateSound} from '../components/Sound';
import {theme} from '../theme';
import type {BaseTemplateProps} from '../types';

export const Checklist: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  highlight,
  caption,
  accent,
  overlayOnly,
  items = ['LỜI THOẠI MƯỢT', 'PHỤ ĐỀ RÕ', 'B-ROLL ĐÚNG Ý'],
}) => (
  <Stage overlayOnly={overlayOnly}>
    <AbsoluteFill style={{padding: '180px 76px 250px'}}>
      <Entrance delay={4}>
        <GlassCard accent={accent} style={{padding: '44px 48px 46px'}}>
          <Kicker>{kicker}</Kicker>
          <div style={{height: 22}} />
          <WordLine text={title} highlight={highlight} accent={accent} delay={10} fontSize={68} />
          <Underline accent={accent} delay={24} />
          <div style={{display: 'grid', gap: 14, marginTop: 34}}>
            {items.map((item, index) => (
              <Entrance key={item} delay={28 + index * 14} distance={24}>
                <div style={{display: 'flex', alignItems: 'center', gap: 18, minHeight: 78, padding: '0 22px', borderRadius: 20, border: `1px solid ${theme.colors.line}`, background: 'rgba(255,255,255,0.035)'}}>
                  <div style={{display: 'grid', placeItems: 'center', width: 38, height: 38, borderRadius: 12, background: index === 1 ? theme.colors.orange : theme.colors.cyan, color: theme.colors.ink, fontSize: 24, fontWeight: 800}}>✓</div>
                  <div style={{color: theme.colors.white, fontSize: 27, fontWeight: 800, letterSpacing: 0.8}}>{item}</div>
                </div>
              </Entrance>
            ))}
          </div>
          <Entrance delay={76} distance={18}>
            <div style={{marginTop: 24, color: theme.colors.textDim, fontSize: 26, fontWeight: 600}}>{caption}</div>
          </Entrance>
        </GlassCard>
      </Entrance>
    </AbsoluteFill>
    <TemplateSound sound="checklist-proof" />
  </Stage>
);
