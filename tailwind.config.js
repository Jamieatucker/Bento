/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#120C0A',
        panel: '#241812',
        wood: {
          DEFAULT: '#C4A484',
          deep: '#8B5A3C',
        },
        shu: {
          DEFAULT: '#FF8A7A',
          solid: '#C44536',
        },
        cyan: {
          DEFAULT: '#FF8A7A',
          dim: 'rgba(255, 138, 122, 0.45)',
        },
        grey: '#CDBFB0',
        ink: '#F7F0E8',
        mute: '#D8CBBE',
        danger: '#FF9A8C',
      },
      fontFamily: {
        display: ['"Shippori Mincho"', 'ui-serif', 'Georgia', 'serif'],
        body: ['"Zen Kaku Gothic New"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Zen Kaku Gothic New"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        hud: '0 10px 30px rgba(0, 0, 0, 0.35)',
        bento: '0 10px 30px rgba(0, 0, 0, 0.35)',
      },
      minHeight: {
        touch: 'var(--touch-min)',
      },
      minWidth: {
        touch: 'var(--touch-min)',
      },
    },
  },
  plugins: [],
}
