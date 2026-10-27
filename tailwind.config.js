/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#000000',
        panel: '#141414',
        cyan: {
          DEFAULT: '#00e5ff',
          dim: 'rgba(0, 229, 255, 0.45)',
        },
        grey: '#c8ccd2',
        ink: '#f2f4f6',
        mute: '#c8ccd2',
        danger: '#ff8a94',
      },
      fontFamily: {
        display: ['"Orbitron"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Share Tech Mono"', 'ui-monospace', 'monospace'],
        body: ['"Rajdhani"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        hud: '0 0 0 1px rgba(0, 229, 255, 0.45), 0 0 24px rgba(0, 229, 255, 0.28)',
      },
      backgroundImage: {
        grid: 'linear-gradient(rgba(0, 229, 255, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 229, 255, 0.08) 1px, transparent 1px)',
      },
      backgroundSize: {
        grid: '48px 48px',
      },
    },
  },
  plugins: [],
}
