const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Lexend Variable"', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      // Values live in index.css, once for light and once for dark
      colors: {
        // The raised surface: inputs and popovers. Dark in dark mode; use paper for true white.
        white: token('white'),
        // Brand colour is mint-200 (#D1EEEA). Every other step is a tone of the same hue.
        mint: Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700].map(step => [step, token(`mint-${step}`)])),
        ink: Object.fromEntries([600, 800, 900].map(step => [step, token(`ink-${step}`)])),
        // The same in both themes
        deep: '#06292B',
        paper: '#FFFFFF',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.09)' },
        },
        ripple: {
          from: { transform: 'scale(1)', opacity: '0.6' },
          to: { transform: 'scale(1.9)', opacity: '0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s cubic-bezier(0.2, 0.7, 0.2, 1) both',
        breathe: 'breathe 1.6s ease-in-out infinite',
        ripple: 'ripple 1.6s ease-out infinite',
      },
    },
  },
  plugins: [],
}
