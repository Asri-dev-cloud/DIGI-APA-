/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF6B00',
          orangeHover: '#E85D00',
          cream: '#FDFBF7',
          creamWarm: '#F9F6F0',
          ink: '#1A1A1A',
        },
      },
      fontFamily: {
        display: ['"Fredoka"', '"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
