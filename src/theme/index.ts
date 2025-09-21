export const Colors = {
  // Primary Dark Theme
  primary: '#0A0A0A',
  secondary: '#1A1A1A',
  tertiary: '#2A2A2A',

  // Accent Colors
  accent: '#8B5CF6',
  accentSecondary: '#06D6A0',
  accentTertiary: '#FF6B6B',

  // Text Colors
  text: '#FFFFFF',
  textSecondary: '#E5E5E5',
  textTertiary: '#B0B0B0',
  textMuted: '#808080',

  // Background Colors
  background: '#0A0A0A',
  backgroundCard: '#1A1A1A',
  backgroundModal: '#2A2A2A',

  // Glassmorphism
  glassBackground: 'rgba(26, 26, 26, 0.8)',
  glassBorder: 'rgba(255, 255, 255, 0.1)',

  // Status Colors
  success: '#06D6A0',
  warning: '#FFB800',
  error: '#FF6B6B',
  info: '#8B5CF6',

  // Gradient Colors
  gradients: {
    primary: ['#8B5CF6', '#06D6A0'] as const,
    secondary: ['#FF6B6B', '#FFB800'] as const,
    dark: ['#0A0A0A', '#1A1A1A'] as const,
    accent: ['#8B5CF6', '#A855F7', '#C084FC'] as const,
    neon: ['#06D6A0', '#34D399', '#6EE7B7'] as const,
    sunset: ['#FF6B6B', '#FF8E53', '#FFB800'] as const,
  },

  // Shadow Colors
  shadow: {
    primary: 'rgba(139, 92, 246, 0.3)',
    secondary: 'rgba(6, 214, 160, 0.3)',
    dark: 'rgba(0, 0, 0, 0.5)',
    light: 'rgba(255, 255, 255, 0.1)',
  }
};

export const Typography = {
  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
    '6xl': 60,
  },

  fontWeights: {
    light: '300' as const,
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },

  lineHeights: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },

  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
    wider: 1,
  }
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 40,
  '3xl': 48,
  '4xl': 64,
  '5xl': 80,
  '6xl': 96,
};

export const BorderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  '3xl': 24,
  full: 9999,
};

export const Shadows = {
  sm: {
    shadowColor: Colors.shadow.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: Colors.shadow.dark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: Colors.shadow.dark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: {
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  neon: {
    shadowColor: Colors.accentSecondary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 12,
  }
};

export const Animations = {
  spring: {
    tension: 100,
    friction: 8,
  },

  timing: {
    duration: 300,
  },

  bounce: {
    tension: 300,
    friction: 5,
  },

  gentle: {
    tension: 50,
    friction: 10,
  }
};

export const Layout = {
  window: {
    width: 0, // Will be set dynamically
    height: 0, // Will be set dynamically
  },

  cardDimensions: {
    width: 0.9, // 90% of screen width
    height: 0.7, // 70% of screen height
    aspectRatio: 0.75, // 3:4 aspect ratio
  },

  hitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },

  minTouchTarget: {
    width: 44,
    height: 44,
  }
};

export const Theme = {
  colors: Colors,
  typography: Typography,
  spacing: Spacing,
  borderRadius: BorderRadius,
  shadows: Shadows,
  animations: Animations,
  layout: Layout,
};

export default Theme;
