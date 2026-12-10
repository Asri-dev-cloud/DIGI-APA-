/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          aegean: '#1664B0',
          aegeanHover: '#114F8C',
          aegeanSoft: '#E4EEF8',
          linen: '#EFE8DE',
          linenDark: '#E4DACB',
          scarlet: '#D21624',
          scarletHover: '#B0111D',
          scarletSoft: '#FCE8EA',
          black: '#111111',
          // Remapped legacy tokens for consistent theme across all views
          orange: '#1664B0',
          orangeHover: '#114F8C',
          orangeSoft: '#E4EEF8',
          ivory: '#EFE8DE',
          canvas: '#EFE8DE',
          cream: '#E4DACB',
          charcoal: '#111111',
          marigold: '#D21624',
          terracotta: '#D21624',
          surface: '#FFFFFF',
          border: '#D7CEC0',
          ink: '#111111',
        },
      },
      fontFamily: {
        editorial: ['"Syne"', '"Plus Jakarta Sans"', 'sans-serif'],
        serifItalic: ['"Instrument Serif"', 'Georgia', 'serif'],
        signature: ['"Yellowtail"', 'cursive'],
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
