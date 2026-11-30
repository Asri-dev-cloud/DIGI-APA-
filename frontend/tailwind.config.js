/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#F97316',
          orangeHover: '#EA580C',
          orangeSoft: '#FFF7ED',
          ivory: '#FBF8F1',
          canvas: '#F7F4EC',
          cream: '#F3EEE3',
          charcoal: '#151719',
          marigold: '#F2B705',
          terracotta: '#E04F25',
          surface: '#FFFFFF',
          border: '#E6E0D4',
          ink: '#151719',
        },
      },
      fontFamily: {
        editorial: ['"Syne"', '"Plus Jakarta Sans"', 'sans-serif'],
        serifItalic: ['"Instrument Serif"', 'Georgia', 'serif'],
        display: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(21, 23, 25, 0.04), 0 1px 3px 0 rgba(21, 23, 25, 0.03)',
        elevated: '0 12px 30px -6px rgba(21, 23, 25, 0.1), 0 4px 12px -6px rgba(21, 23, 25, 0.05)',
      },
    },
  },
  plugins: [],
};
