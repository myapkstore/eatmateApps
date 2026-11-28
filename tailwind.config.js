export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // status pills are built as `p-${status}` at runtime, so Tailwind can't see them: keep them
  safelist: [{ pattern: /^p-(pending|ongoing|preparing|packing|delivery|delivered|cancelled|gold|red|green)$/ }],
  theme: {
    extend: {
      // NOTE: token names are historical. `gold` is now the brand ORANGE and `ink` the warm dark chocolate.
      colors: { gold: { DEFAULT: '#F26B1D', 2: '#FFC27A', dark: '#C2410C' }, ink: { DEFAULT: '#2B1408', 2: '#3A1D0C', 3: '#4A2812' }, ember: '#FF4D1A' },
      fontFamily: { display: ['"Playfair Display"', 'Georgia', 'serif'], sans: ['"DM Sans"', 'system-ui', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
};
