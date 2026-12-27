/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        royal: {
          wine: 'var(--royal-primary)',
          'wine-deep': 'var(--royal-primary-deep)',
          'wine-soft': 'var(--royal-primary-soft)',
          gold: 'var(--royal-gold)',
          'gold-light': 'var(--royal-gold-light)',
          'gold-dark': 'var(--royal-gold-dark)',
          ivory: 'var(--royal-bg)',
          cream: 'var(--royal-surface)',
          parchment: 'var(--royal-surface-alt)',
          ink: 'var(--royal-text)',
          muted: 'var(--royal-text-muted)',
          border: 'var(--royal-border)',
          emerald: '#34d399',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        brand: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        royal: '0 8px 24px -10px rgba(0, 0, 0, 0.5)',
        'royal-lg': '0 16px 40px -14px rgba(0, 0, 0, 0.65)',
        gold: '0 6px 20px -8px rgba(193, 171, 95, 0.4)',
      },
    },
  },
  plugins: [],
};
