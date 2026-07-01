import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        neuro: {
          950: '#050D1A',
          900: '#0A1628',
          800: '#0D1F3C',
          700: '#132848',
          600: '#1A3560',
        },
        accent: '#00C2FF',
        success: '#00E676',
        warning: '#FFB300',
        subtext: '#8BA3C7',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
