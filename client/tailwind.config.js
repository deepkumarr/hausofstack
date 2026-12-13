/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: 'var(--ink)',
        'ink-2': 'var(--ink-2)',
        ivory: 'var(--ivory)',
        lime: 'var(--lime)',
        'lime-2': 'var(--lime-2)',
        violet: 'var(--violet)',
        'violet-soft': 'var(--violet-soft)',
        line: 'var(--line)',
        'line-dark': 'var(--line-dark)',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '8px',
        md: '14px',
        lg: '22px',
      },
    },
  },
  plugins: [],
};
