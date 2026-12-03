declare const COLORS_LIGHT: {
    primary: string;
    primaryDark: string;
    primaryLight: string;
    /** Text and icons on a filled emerald surface: near-black keeps AA contrast in both themes. */
    onPrimary: string;
    heroFill: string;
    heroBorder: string;
    onHero: string;
    background: string;
    surface: string;
    surfaceGlass: string;
    selectedFill: string;
    surfaceLight: string;
    surfaceHover: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    textDisabled: string;
    border: string;
    borderLight: string;
    borderFocus: string;
    success: string;
    warning: string;
    error: string;
    trending: string;
    errorBackground: string;
    info: string;
    overlay: string;
    divider: string;
};
type ThemeColors = typeof COLORS_LIGHT;
type ColorToken = keyof ThemeColors;
declare const COLORS_DARK: ThemeColors;
declare const FONTS: {
    readonly sans: "Geist";
    readonly mono: "Geist Mono";
};
declare const FONT_SANS = "'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
declare const FONT_MONO = "'Geist Mono', ui-monospace, SFMono-Regular, 'SF Mono', Consolas, 'Liberation Mono', monospace";
declare const ALIVE: {
    readonly lightRadius: 300;
    readonly litAlphaDark: 0.75;
    readonly litAlphaLight: 0.5;
    readonly lightInMs: 120;
    readonly trailMs: 900;
    readonly holdAfterCancelMs: 1500;
    readonly ringReach: 520;
    readonly ringBand: 46;
    readonly waveSpeed: 1.1;
    readonly scrollDrift: 0.18;
};
declare const LIVING_FIELD: {
    readonly spacing: 26;
    readonly dotRadius: 1.25;
    readonly dotAlphaDark: 0.11;
    readonly dotAlphaLight: 0.16;
    readonly breathMs: 3500;
};
declare const SPACING: {
    readonly xs: 4;
    readonly sm: 8;
    readonly md: 12;
    readonly lg: 16;
    readonly xl: 24;
    readonly xxl: 32;
};
type SpacingToken = keyof typeof SPACING;
declare const RADIUS: {
    readonly sm: 2;
    readonly md: 8;
};
declare const TYPOGRAPHY: {
    readonly display: {
        readonly fontSize: 22;
        readonly fontFamily: "Geist Mono";
        readonly fontWeight: "200";
        readonly letterSpacing: -0.5;
    };
    readonly h1: {
        readonly fontSize: 24;
        readonly fontFamily: "Geist";
        readonly fontWeight: "300";
        readonly letterSpacing: -0.5;
    };
    readonly h2: {
        readonly fontSize: 16;
        readonly fontFamily: "Geist";
        readonly fontWeight: "400";
        readonly letterSpacing: -0.2;
    };
    readonly h3: {
        readonly fontSize: 13;
        readonly fontFamily: "Geist";
        readonly fontWeight: "400";
        readonly letterSpacing: -0.2;
    };
    readonly body: {
        readonly fontSize: 14;
        readonly fontFamily: "Geist";
        readonly fontWeight: "400";
    };
    readonly bodySmall: {
        readonly fontSize: 13;
        readonly fontFamily: "Geist";
        readonly fontWeight: "400";
    };
    readonly label: {
        readonly fontSize: 10;
        readonly fontFamily: "Geist Mono";
        readonly fontWeight: "400";
        readonly letterSpacing: 0.3;
    };
    readonly labelSmall: {
        readonly fontSize: 9;
        readonly fontFamily: "Geist Mono";
        readonly fontWeight: "400";
        readonly letterSpacing: 0.3;
    };
    readonly meta: {
        readonly fontSize: 10;
        readonly fontFamily: "Geist Mono";
        readonly fontWeight: "300";
    };
    readonly metaSmall: {
        readonly fontSize: 9;
        readonly fontFamily: "Geist Mono";
        readonly fontWeight: "300";
    };
};
type TypographyToken = keyof typeof TYPOGRAPHY;
declare function cssVar(token: ColorToken): string;

export { ALIVE, COLORS_DARK, COLORS_LIGHT, type ColorToken, FONTS, FONT_MONO, FONT_SANS, LIVING_FIELD, RADIUS, SPACING, type SpacingToken, TYPOGRAPHY, type ThemeColors, type TypographyToken, cssVar };
