// BloomApp/src/theme/index.ts
// Central design tokens for the Bloom app

export const THEME = {
  colors: {
    // Emerald brand palette
    primary: '#10b981',
    primaryDark: '#059669',
    primaryLight: '#d1fae5',
    primaryMid: '#34d399',

    // Stone grays
    gray900: '#1c1917',
    gray800: '#292524',
    gray700: '#44403c',
    gray600: '#57534e',
    gray500: '#78716c',
    gray400: '#a8a29e',
    gray300: '#d6d3d1',
    gray200: '#e7e5e4',
    gray100: '#f5f5f4',
    gray50:  '#fafaf9',

    // Semantic
    danger:  '#ef4444',
    dangerLight: '#fee2e2',
    warning: '#f59e0b',
    warningLight: '#fef3c7',
    info:    '#3b82f6',
    infoLight: '#dbeafe',
    success: '#10b981',
    successLight: '#d1fae5',

    // Surface
    white: '#ffffff',
    background: '#fafaf9',
    surface: '#ffffff',
    border: '#e7e5e4',
    borderLight: '#f5f5f4',

    // Accent
    violet: '#8b5cf6',
    violetLight: '#ede9fe',
    amber: '#f59e0b',
    amberLight: '#fef3c7',
    rose: '#f43f5e',
    roseLight: '#ffe4e6',
  },

  spacing: {
    xs:  4,
    sm:  8,
    md:  12,
    lg:  16,
    xl:  20,
    xxl: 24,
    '3xl': 32,
    '4xl': 40,
    '5xl': 48,
    '6xl': 64,
  },

  borderRadius: {
    sm:   8,
    md:   12,
    lg:   16,
    xl:   20,
    xxl:  24,
    '3xl': 28,
    '4xl': 32,
    pill: 999,
  },

  typography: {
    fontSizes: {
      xs:   10,
      sm:   12,
      base: 14,
      md:   16,
      lg:   18,
      xl:   20,
      '2xl': 24,
      '3xl': 28,
      '4xl': 32,
    },
    fontWeights: {
      regular:   '400' as const,
      medium:    '500' as const,
      semibold:  '600' as const,
      bold:      '700' as const,
      extrabold: '800' as const,
    },
    lineHeights: {
      tight:   1.25,
      normal:  1.5,
      relaxed: 1.75,
    },
  },

  shadows: {
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 10,
      elevation: 5,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 20,
      elevation: 10,
    },
    emerald: {
      shadowColor: '#10b981',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 6,
    },
    red: {
      shadowColor: '#ef4444',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
      elevation: 5,
    },
    blue: {
      shadowColor: '#3b82f6',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
      elevation: 5,
    },
  },
} as const;
