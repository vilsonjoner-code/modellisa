/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ivory: '#FAF8F5',
        linen: '#F2ECE4',
        espresso: '#171513',
        champagne: '#C6A477',
        terracotta: '#9E6240',
        sage: '#72806E',
      },
    },
  },
  plugins: [],
};
