import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0a0b',
        panel: '#121214',
        border: '#242428',
        text: '#e8e8ea',
        muted: '#8a8a94',
        accent: '#22c55e',
        danger: '#ef4444',
        warn: '#f59e0b'
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'Menlo', 'Consolas', 'monospace']
      }
    }
  },
  plugins: []
};
export default config;
