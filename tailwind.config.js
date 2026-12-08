/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f4f6f9',
          100: '#e8ecf2',
          200: '#cdd6e1',
          300: '#a6b5c8',
          400: '#788da8',
          500: '#58708d',
          600: '#445974',
          700: '#38485e',
          800: '#2f3d4f',
          900: '#1b2737',
          950: '#0f1a28',
        },
        brand: {
          50: '#effcf9',
          100: '#d7f7f0',
          200: '#b0ede2',
          300: '#7adfd0',
          400: '#3ec9b7',
          500: '#1aada0',
          600: '#0d8b83',
          700: '#0e6f6a',
          800: '#105856',
          900: '#114947',
          950: '#032b2b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 26 40 / 0.04), 0 4px 16px -4px rgb(15 26 40 / 0.08)',
      },
    },
  },
  plugins: [],
};
