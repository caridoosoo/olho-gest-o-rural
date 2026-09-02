export const typography = {
  fontFamilies: {
    display: 'var(--font-fraunces)',
    sans: 'var(--font-geist)',
    mono: 'var(--font-mono)',
  },
  scale: {
    hero: {
      desktop: 'clamp(2.75rem, 5vw, 5rem)',
      mobile: '2.5rem',
      lineHeight: 0.93,
      letterSpacing: '-0.04em',
      fontWeight: 400,
    },
    h1: {
      desktop: '2.25rem',
      mobile: '1.75rem',
      lineHeight: 1.1,
      letterSpacing: '-0.035em',
      fontWeight: 600,
    },
    h2: {
      desktop: '1.75rem',
      mobile: '1.4rem',
      lineHeight: 1.2,
      letterSpacing: '-0.02em',
      fontWeight: 600,
    },
    h3: {
      desktop: '1.375rem',
      mobile: '1.125rem',
      lineHeight: 1.3,
      letterSpacing: '-0.01em',
      fontWeight: 600,
    },
    body: {
      desktop: '1rem',
      mobile: '1rem',
      lineHeight: 1.6,
      letterSpacing: 0,
      fontWeight: 400,
    },
    bodySmall: {
      desktop: '0.875rem',
      mobile: '0.875rem',
      lineHeight: 1.55,
      letterSpacing: 0,
      fontWeight: 400,
    },
    label: {
      desktop: '0.75rem',
      mobile: '0.75rem',
      lineHeight: 1.4,
      letterSpacing: '0.08em',
      fontWeight: 700,
      textTransform: 'uppercase',
    },
    metric: {
      desktop: 'clamp(1.75rem, 3vw, 2.75rem)',
      mobile: 'clamp(1.5rem, 4vw, 2rem)',
      lineHeight: 1.1,
      letterSpacing: '-0.05em',
      fontWeight: 600,
      fontVariantNumeric: 'tabular-nums',
    },
    caption: {
      desktop: '0.75rem',
      mobile: '0.75rem',
      lineHeight: 1.5,
      letterSpacing: 0,
      fontWeight: 400,
    },
  },
  roles: {
    display: ['hero', 'marketing-h1', 'auth-title'],
    heading: ['h1', 'h2', 'h3', 'page-title', 'section-title'],
    body: ['p', 'li', 'td', 'card-text', 'form-help'],
    label: ['label', 'kicker', 'badge', 'tab', 'nav-group'],
    metric: ['kpi', 'signal-tile', 'financial-total', 'counter'],
    mono: ['nf-code', 'coordinates', 'timestamp', 'identifier', 'currency-code'],
    button: ['cta', 'button-text'],
    caption: ['meta', 'source', 'timestamp-label', 'footer-note'],
  },
  lineHeight: {
    tight: 1.1,
    snug: 1.35,
    normal: 1.5,
    relaxed: 1.65,
    loose: 1.8,
  },
  letterSpacing: {
    tighter: '-0.05em',
    tight: '-0.035em',
    normal: 0,
    wide: '0.04em',
    wider: '0.08em',
    widest: '0.12em',
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
};

export function getTypographyCSS(): string {
  return `
/* Typography tokens - generated from lib/design/typography.ts */
:root {
  --font-display: ${typography.fontFamilies.display};
  --font-sans: ${typography.fontFamilies.sans};
  --font-mono: ${typography.fontFamilies.mono};

  --text-hero: ${typography.scale.hero.desktop};
  --text-hero-mobile: ${typography.scale.hero.mobile};
  --text-h1: ${typography.scale.h1.desktop};
  --text-h1-mobile: ${typography.scale.h1.mobile};
  --text-h2: ${typography.scale.h2.desktop};
  --text-h2-mobile: ${typography.scale.h2.mobile};
  --text-h3: ${typography.scale.h3.desktop};
  --text-h3-mobile: ${typography.scale.h3.mobile};
  --text-body: ${typography.scale.body.desktop};
  --text-body-small: ${typography.scale.bodySmall.desktop};
  --text-label: ${typography.scale.label.desktop};
  --text-metric: ${typography.scale.metric.desktop};
  --text-metric-mobile: ${typography.scale.metric.mobile};
  --text-caption: ${typography.scale.caption.desktop};

  --leading-tight: ${typography.lineHeight.tight};
  --leading-snug: ${typography.lineHeight.snug};
  --leading-normal: ${typography.lineHeight.normal};
  --leading-relaxed: ${typography.lineHeight.relaxed};
  --leading-loose: ${typography.lineHeight.loose};

  --tracking-tighter: ${typography.letterSpacing.tighter};
  --tracking-tight: ${typography.letterSpacing.tight};
  --tracking-normal: ${typography.letterSpacing.normal};
  --tracking-wide: ${typography.letterSpacing.wide};
  --tracking-wider: ${typography.letterSpacing.wider};
  --tracking-widest: ${typography.letterSpacing.widest};

  --font-normal: ${typography.fontWeight.normal};
  --font-medium: ${typography.fontWeight.medium};
  --font-semibold: ${typography.fontWeight.semibold};
  --font-bold: ${typography.fontWeight.bold};
}
`;
}