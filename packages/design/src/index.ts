// Off Grid AI design tokens: the one source for desktop, mobile and sync UIs. Desktop reads the
// CSS variables in ./tokens.css (and the Tailwind mapping in ../tailwind-preset.js); mobile reads
// these objects. Change a value here and both apps follow; never keep a copy in an app.

export const COLORS_LIGHT = {
  // Primary accent
  primary: '#059669',
  primaryDark: '#047857',
  primaryLight: '#34D399',
  /** Text and icons on a filled emerald surface: near-black keeps AA contrast in both themes. */
  onPrimary: '#0A0A0A',
  // The main action: a deeper emerald, so white text passes 4.5:1.
  heroFill: '#047857',
  heroBorder: '#065F46',
  onHero: '#FFFFFF',

  // Backgrounds
  background: '#FFFFFF',
  surface: '#F5F5F5',
  // A surface the living field shows through; on the white background it reads as `surface` (#F5F5F5).
  surfaceGlass: 'rgba(0,0,0,0.04)',
  // A chosen chip or row: a faint emerald fill under its emerald edge (desktop's selected chip).
  selectedFill: 'rgba(5,150,105,0.08)',
  surfaceLight: '#EBEBEB',
  surfaceHover: '#E0E0E0',

  // Text hierarchy
  text: '#0A0A0A',
  textSecondary: '#525252',
  // #8A8A8A was 3.4:1 on white; #737373 passes 4.5:1 for small text.
  textMuted: '#737373',
  textDisabled: '#BFBFBF',

  // Borders
  border: '#E5E5E5',
  borderLight: '#D4D4D4',
  borderFocus: '#059669',

  // Semantic colors
  success: '#525252',
  warning: '#0A0A0A',
  error: '#DC2626',
  trending: '#D97706',
  errorBackground: 'rgba(220, 38, 38, 0.10)',
  info: '#525252',

  // Special
  overlay: 'rgba(0, 0, 0, 0.4)',
  divider: '#EBEBEB',
};

export type ThemeColors = typeof COLORS_LIGHT;
export type ColorToken = keyof ThemeColors;

export const COLORS_DARK: ThemeColors = {
  // Primary accent
  primary: '#34D399',
  primaryDark: '#10B981',
  primaryLight: '#6EE7B7',
  onPrimary: '#0A0A0A',
  // The main action, as desktop's candy accent button: emerald blended into the page, light text.
  heroFill: '#217B5A',
  heroBorder: 'rgba(52,211,153,0.55)',
  onHero: '#F2FFF8',

  // Backgrounds
  background: '#0A0A0A',
  surface: '#141414',
  // A surface the living field shows through; on a plain background it reads as `surface`.
  surfaceGlass: 'rgba(255,255,255,0.04)',
  selectedFill: 'rgba(52,211,153,0.10)',
  surfaceLight: '#1E1E1E',
  surfaceHover: '#252525',

  // Text hierarchy
  text: '#FFFFFF',
  textSecondary: '#B0B0B0',
  textMuted: '#808080',
  textDisabled: '#4A4A4A',

  // Borders
  border: '#1E1E1E',
  borderLight: '#2A2A2A',
  borderFocus: '#34D399',

  // Semantic colors
  success: '#B0B0B0',
  warning: '#FFFFFF',
  error: '#C75050',
  trending: '#F59E0B',
  errorBackground: 'rgba(239, 68, 68, 0.15)',
  info: '#B0B0B0',

  // Special
  overlay: 'rgba(0, 0, 0, 0.7)',
  divider: '#1A1A1A',
};

// Brand faces (brand/DESIGN_PHILOSOPHY.md): Geist for reading text, controls
// and titles; Geist Mono for labels, numbers, timestamps and code. The stacks are for the web.
export const FONTS = {
  sans: 'Geist',
  mono: 'Geist Mono',
} as const;

export const FONT_SANS = "'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
export const FONT_MONO =
  "'Geist Mono', ui-monospace, SFMono-Regular, 'SF Mono', Consolas, 'Liberation Mono', monospace";

// The living background (ui-library living-field.tsx and alive.css): a dot lattice, and an emerald
// light with an echo that breathe against each other.
// How the alive layer answers a person (ui-library orchestra.ts and living-field.tsx): the light
// around a pointer or finger, the ring a press sends through the lattice, and the trail it leaves.
export const ALIVE = {
  lightRadius: 300,
  litAlphaDark: 0.75,
  litAlphaLight: 0.5,
  lightInMs: 120,
  trailMs: 900,
  // A cancelled touch (a scroll view or button took it) may still be held: the light stays this long.
  holdAfterCancelMs: 1500,
  ringReach: 520,
  ringBand: 46,
  waveSpeed: 1.1,
  scrollDrift: 0.18,
} as const;

export const LIVING_FIELD = {
  spacing: 26,
  dotRadius: 1.25,
  dotAlphaDark: 0.11,
  dotAlphaLight: 0.16,
  breathMs: 3500,
} as const;

// Spacing scale in pixels.
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export type SpacingToken = keyof typeof SPACING;

// Single accent radius. The design guide favours crisp, sharp edges; 8px is
// the standard control radius, 2px for inline code and chips.
export const RADIUS = {
  sm: 2,
  md: 8,
} as const;

// Typography scale. Sizes in px, weights as numeric strings (React Native's form).
export const TYPOGRAPHY = {
  display: { fontSize: 22, fontFamily: FONTS.mono, fontWeight: '200', letterSpacing: -0.5 },
  h1: { fontSize: 24, fontFamily: FONTS.sans, fontWeight: '300', letterSpacing: -0.5 },
  h2: { fontSize: 16, fontFamily: FONTS.sans, fontWeight: '400', letterSpacing: -0.2 },
  h3: { fontSize: 13, fontFamily: FONTS.sans, fontWeight: '400', letterSpacing: -0.2 },
  body: { fontSize: 14, fontFamily: FONTS.sans, fontWeight: '400' },
  bodySmall: { fontSize: 13, fontFamily: FONTS.sans, fontWeight: '400' },
  label: { fontSize: 10, fontFamily: FONTS.mono, fontWeight: '400', letterSpacing: 0.3 },
  labelSmall: { fontSize: 9, fontFamily: FONTS.mono, fontWeight: '400', letterSpacing: 0.3 },
  meta: { fontSize: 10, fontFamily: FONTS.mono, fontWeight: '300' },
  metaSmall: { fontSize: 9, fontFamily: FONTS.mono, fontWeight: '300' },
} as const;

export type TypographyToken = keyof typeof TYPOGRAPHY;

// Build a CSS variable reference from a color token, e.g.
// cssVar('primary') -> 'var(--og-primary)'.
export function cssVar(token: ColorToken): string {
  return `var(--og-${kebab(token)})`;
}

function kebab(s: string): string {
  return s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}
