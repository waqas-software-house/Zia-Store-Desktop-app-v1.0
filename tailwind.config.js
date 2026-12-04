/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        pos: {
          bg: '#F3F6FB',
          header: '#DCE3F7',
          primary: '#15803D',
          actionBlue: '#1D4ED8',
          actionTeal: '#0F766E',
          orange: '#F97316',
          danger: '#DC2626',
          currency: '#F59E0B',
          tableBorder: '#CBD5E1',
          tileHover: '#E2E8F0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
