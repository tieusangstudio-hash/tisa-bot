import {AbsoluteFill} from 'remotion';
import {Entrance, GlassCard, Kicker, Stage, Underline, WordLine} from '../components/Shared';
import {TemplateSound} from '../components/Sound';
import {theme} from '../theme';
import type {BaseTemplateProps} from '../types';

export const ProcessFlow: React.FC<BaseTemplateProps> = ({
  kicker,
  title,
  highlight,
  caption,
  accent,
  overlayOnly,
  items = ['NẠP CLIP', 'GIAO AI', 'NHẬN VIDEO'],
}) => (
  <Stage overlayOnly={overlayOnly}>
    <AbsoluteFill style={{padding: '184px 76px 250px'}}>
      <Entrance delay={4}>
        <GlassCard accent={accent} style={{padding: '44px 46px 46px'}}>
          <Kicker>{kicker}</Kicker>
          <div style={{height: 22}} />
          <WordLine text={title} highlight={highlight} accent={accent} delay={10} fontSize={70} />
          <Underline accent={accent} delay={24} />
          <div style={{display: 'flex', alignItems: 'stretch', gap: 14, marginTop: 38}}>
            {items.map((item, index) => (
              <Entrance key={item} delay={30 + index * 12} distance={28} style={{flex: 1}}>
                <div style={{height: 178, padding: '22px 18px', borderRadius: 22, border: `1px solid ${index === 1 ? theme.colors.orange : theme.colors.cyan}55`, background: index === 1 ? 'rgba(255,112,71,0.08)' : 'rgba(40,199,244,0.07)'}}>
                  <div style={{color: index === 1 ? theme.colors.orange : theme.colors.cyan, fontSize: 22, fontWeight: 800, letterSpacing: 2}}>0{index + 1}</div>
                  <div style={{marginTop: 28, color: theme.colors.white, fontSize: 27, fontWeight: 800, lineHeight: 1.2}}>{item}</div>
                </div>
              </Entrance>
            ))}
          </div>
          <Entrance delay={68} distance={20}>
            <div style={{marginTop: 26, color: theme.colors.textDim, fontSize: 27, fontWeight: 600}}>{caption}</div>
          </Entrance>
        </GlassCard>
      </Entrance>
    </AbsoluteFill>
    <TemplateSound sound="process-flow" />
  </Stage>
);
