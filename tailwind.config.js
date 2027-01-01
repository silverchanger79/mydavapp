/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sky: { top: '#BAE6FD', mid: '#E0F2FE', base: '#F0F9FF' },
        brand: { DEFAULT: '#0284C7', deep: '#0369A1' },
        accent: { DEFAULT: '#06B6D4', light: '#38BDF8' },
        success: '#10B981',
        warning: '#F59E0B',
        alert: '#EF4444',
      },
      fontFamily: {
        display: ['"Baloo 2"', 'system-ui', 'sans-serif'],
        sans: ['"Nunito Sans"', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'sky-gradient': 'linear-gradient(180deg, #BAE6FD 0%, #E0F2FE 45%, #F0F9FF 100%)',
        blueprint:
          'linear-gradient(rgba(2,132,199,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(2,132,199,0.07) 1px, transparent 1px)',
      },
      boxShadow: { cloud: '0 10px 30px -12px rgba(3,105,161,0.25)' },
      keyframes: {
        drift: {
          from: { transform: 'translateX(-40vw)' },
          to: { transform: 'translateX(120vw)' },
        },
      },
      animation: {
        'drift-slow': 'drift 110s linear infinite',
        'drift-medium': 'drift 75s linear infinite',
        'drift-fast': 'drift 50s linear infinite',
      },
    },
  },
  plugins: [],
};
