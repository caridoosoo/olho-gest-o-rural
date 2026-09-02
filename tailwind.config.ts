import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        olho: {
          pine: { 950: 'var(--olho-pine-950)', 900: 'var(--olho-pine-900)', 700: 'var(--olho-pine-700)', 600: 'var(--olho-pine-600)' },
          paper: { 50: 'var(--olho-paper-50)', 100: 'var(--olho-paper-100)', 200: 'var(--olho-paper-200)' },
          sage: { 200: 'var(--olho-sage-200)', 500: 'var(--olho-sage-500)' },
          amber: { 500: 'var(--olho-amber-500)' },
          clay: { 600: 'var(--olho-clay-600)' },
          sky: { 600: 'var(--olho-sky-600)' },
          ink: { 900: 'var(--olho-ink-900)', 600: 'var(--olho-ink-600)' },
          line: 'var(--olho-line)',
          mist: 'var(--olho-mist)',
        },
      },
      fontFamily: {
        sans: ['var(--font-geist)', 'Arial', 'sans-serif'],
        display: ['var(--font-fraunces)', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        xs: 'var(--shadow-xs, 0 1px 3px rgba(26, 71, 49, 0.05))',
        sm: 'var(--shadow-sm, 0 4px 14px rgba(26, 71, 49, 0.08))',
        md: 'var(--shadow-md, 0 8px 24px rgba(26, 71, 49, 0.12))',
        lg: 'var(--shadow-lg, 0 18px 38px rgba(26, 71, 49, 0.18))',
        xl: 'var(--shadow-xl, 0 24px 54px rgba(26, 71, 49, 0.24))',
      },
      borderRadius: {
        xs: 'var(--radius-xs, 4px)',
        sm: 'var(--radius-sm, 8px)',
        md: 'var(--radius-md, 11px)',
        lg: 'var(--radius-lg, 14px)',
        xl: 'var(--radius-xl, 18px)',
        '2xl': 'var(--radius-2xl, 24px)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-down': 'slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-subtle': 'pulseSubtle 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.85' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
