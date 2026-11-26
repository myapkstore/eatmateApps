export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { gold: { DEFAULT: '#e8b82f', 2: '#f7d66d', dark: '#b8860b' }, ink: { DEFAULT: '#090909', 2: '#131313', 3: '#1c1c1c' }, ember: '#ff6a1a' },
      fontFamily: { display: ['"Playfair Display"', 'Georgia', 'serif'], sans: ['"DM Sans"', 'system-ui', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
};
