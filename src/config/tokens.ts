/**
 * Warm, premium hospitality design tokens for Light and Night themes.
 * Mirrors CSS custom properties declared in src/index.css so TypeScript
 * components and SVG/chart helpers share the exact same design system.
 */
export const DESIGN_TOKENS = {
  colors: {
    light: {
      canvas: '#FAF8F5',
      surface: '#F3EFE9',
      surfaceElevated: '#FFFFFF',
      textPrimary: '#1C1917',
      textSecondary: '#57534E',
      textMuted: '#78716C',
      borderSubtle: 'rgba(28, 25, 23, 0.09)',
      borderStrong: 'rgba(28, 25, 23, 0.18)',
      accentPrimary: '#9A5B13',
      accentHover: '#7C470D',
      accentForeground: '#FFFFFF',
      accentSoft: 'rgba(154, 91, 19, 0.10)',
      success: '#2E6F40',
      warning: '#B45309',
      danger: '#B91C1C',
    },
    dark: {
      canvas: '#12100E',
      surface: '#1B1815',
      surfaceElevated: '#24201C',
      textPrimary: '#F5F2EC',
      textSecondary: '#C4BEB5',
      textMuted: '#948D84',
      borderSubtle: 'rgba(245, 242, 236, 0.10)',
      borderStrong: 'rgba(245, 242, 236, 0.20)',
      accentPrimary: '#D99B43',
      accentHover: '#E5AF5F',
      accentForeground: '#12100E',
      accentSoft: 'rgba(217, 155, 67, 0.14)',
      success: '#5CB874',
      warning: '#F59E0B',
      danger: '#EF4444',
    },
  },
  typography: {
    fontDisplay: "'Fraunces', Georgia, serif",
    fontSans: "'Plus Jakarta Sans', 'Noto Sans Ethiopic', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    scale: {
      hero: 'clamp(2.25rem, 4vw, 3.75rem)',
      h1: 'clamp(1.75rem, 3vw, 2.5rem)',
      h2: '1.5rem',
      h3: '1.25rem',
      body: '1rem',
      caption: '0.8125rem',
    },
  },
  radii: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.5rem',
  },
  shadows: {
    lightCard: '0 1px 2px rgba(28, 25, 23, 0.05), 0 8px 24px rgba(28, 25, 23, 0.05)',
    darkCard: '0 1px 2px rgba(0, 0, 0, 0.35), 0 10px 28px rgba(0, 0, 0, 0.40)',
  },
  spacing: {
    pagePaddingX: '1.25rem',
    sectionGap: '2rem',
    cardPadding: '1.5rem',
  },
} as const;
