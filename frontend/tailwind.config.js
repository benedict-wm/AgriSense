/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          950: '#0b1915',
          900: '#10261f',
          800: '#17382d',
          700: '#1f4d3d',
          600: '#2b6b54',
          500: '#3d8b6f',
          400: '#64ad91',
          300: '#98cab6',
          200: '#c7e3d7',
          100: '#e5f2ec',
        },
        mist: {
          950: '#0f1b24',
          900: '#162733',
          800: '#213847',
          700: '#314f63',
          600: '#496c82',
          500: '#688ba0',
          400: '#90adbe',
          300: '#baccd7',
          200: '#dce6ec',
          100: '#eff4f7',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '"Noto Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(11, 25, 21, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
        'glass-lg': '0 20px 60px rgba(9, 21, 18, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
      },
    },
  },
  plugins: [],
};
