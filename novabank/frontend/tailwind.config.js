/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070D19',
          900: '#0B1230',
          800: '#121D42',
          700: '#1B2A5A',
        },
        offwhite: '#F7F7FB',
        indigo: {
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
        gold: {
          300: '#F5E096',
          400: '#E5C65C',
          500: '#D4AF37',
          600: '#B89428',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(11, 18, 33, 0.16)',
        card: '0 20px 50px -20px rgba(11, 18, 33, 0.35)',
        gold: '0 8px 24px -8px rgba(212, 175, 55, 0.45)',
      },
      keyframes: {
        revealFlip: {
          '0%': { opacity: '0', transform: 'perspective(900px) rotateY(16deg) scale(0.96)' },
          '100%': { opacity: '1', transform: 'perspective(900px) rotateY(0deg) scale(1)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'reveal-flip': 'revealFlip 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'fade-up': 'fadeUp 0.4s ease-out forwards',
      },
    },
  },
  plugins: [],
};
