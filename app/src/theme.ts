// Voya theme — derived from the reference UI boards.
// Cream canvas, forest green primary, editorial serif headings.

import { Platform } from 'react-native';

export const colors = {
  bg: '#F7F3EC',
  surface: '#FFFDF8',
  surfaceAlt: '#EFE7D9',
  primary: '#123F2D',
  primaryDim: '#315948',
  text: '#16231D',
  textMuted: '#6F716C',
  textFaint: '#A09D95',
  border: '#E4DBCD',
  borderStrong: '#CEC2AF',
  accent: '#C17A4F',
  voteWant: '#3F7A4F',
  voteNeutral: '#9A9A9A',
  voteSkip: '#A04545',
  divider: '#E8E1D4',
  greenSoft: '#EAF2EB',
  amberSoft: '#F7EDE2',
  redSoft: '#FBEAE4',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radii = {
  sm: 6,
  md: 10,
  lg: 18,
  pill: 999,
};

export const fonts = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia',
  })!,
  body: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  })!,
};

export const type = {
  display: { fontFamily: fonts.serif, fontSize: 52, lineHeight: 58, color: colors.primary, letterSpacing: 0 },
  h1: { fontFamily: fonts.serif, fontSize: 32, lineHeight: 38, color: colors.text, letterSpacing: 0 },
  h2: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 30, color: colors.text },
  h3: { fontFamily: fonts.serif, fontSize: 18, lineHeight: 24, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
  bodySm: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  label: { fontFamily: fonts.body, fontSize: 11, lineHeight: 14, color: colors.textMuted, letterSpacing: 1.5, textTransform: 'uppercase' as const, fontWeight: '600' as const },
  button: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.surface, fontWeight: '600' as const, letterSpacing: 0.3 },
};
