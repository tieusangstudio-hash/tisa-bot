export type Accent = 'cyan' | 'orange';

export type BaseTemplateProps = {
  kicker: string;
  title: string;
  highlight: string;
  caption: string;
  accent: Accent;
  overlayOnly?: boolean;
  items?: [string, string, string];
  leftLabel?: string;
  leftValue?: string;
  leftNote?: string;
  rightLabel?: string;
  rightValue?: string;
  rightNote?: string;
};
