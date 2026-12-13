/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Paleta "Feria de Abril": clavel, albero, cal, azulejo, nazareno (ver docs/BRAND.md)
        clavel: { DEFAULT: '#D5213A', dark: '#A5132A', light: '#F25C6E' },
        albero: { DEFAULT: '#EDB84A', light: '#F7DC9C' },
        cal: { DEFAULT: '#FBF4E6', dark: '#F1E6CF' },
        tinta: { DEFAULT: '#17120F', soft: '#4A403A' },
        azulejo: { DEFAULT: '#1E48B8', dark: '#14327F' },
        nazareno: { DEFAULT: '#3A1D4D', light: '#5B3573' },
        oliva: { DEFAULT: '#2F7D4F', light: '#CFE7D7' },
      },
      fontFamily: {
        display: ['"Abril Fatface"', 'Georgia', 'serif'],
        sans: ['"Bricolage Grotesque Variable"', 'system-ui', 'sans-serif'],
        lyric: ['"Fraunces Variable"', 'Georgia', 'serif'],
      },
      boxShadow: {
        sticker: '4px 4px 0 0 #17120F',
        'sticker-sm': '2px 2px 0 0 #17120F',
        'sticker-lg': '7px 7px 0 0 #17120F',
      },
      keyframes: {
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        pop: { '0%': { transform: 'scale(.96)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } },
      },
      animation: { marquee: 'marquee 38s linear infinite', pop: 'pop .18s ease-out' },
    },
  },
  plugins: [],
}
