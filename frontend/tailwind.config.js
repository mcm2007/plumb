/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F6F3EB',
        paperDark: '#ECE6D8',
        ink: '#18181B',
        inkMuted: '#52525B',
        plumbTeal: '#0E7490',
        plumbGold: '#D97706',
        plumbCoral: '#E05A47',
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        editorial: '3px 3px 0px #18181B',
        editorialSm: '2px 2px 0px #18181B',
        editorialLg: '5px 5px 0px #18181B',
      },
      transitionTimingFunction: {
        elastic: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [],
};
