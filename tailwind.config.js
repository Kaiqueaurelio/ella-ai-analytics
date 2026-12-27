/** @type {import('tailwindcss').Config} */
// Identidade Ella/Decode: grafite quente + acento assinatura "menta Ella"
// (#2dd4bf). Sem o laranja da Drael e sem o violeta da SKYNET.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        },
        slate: {
          850: '#151c2c',
          950: '#0b0f19',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        // Display editorial só com fontes do sistema (sem custo, sem download).
        display: ['Georgia', 'Iowan Old Style', 'Charter', 'Times New Roman', 'serif'],
      }
    },
  },
  plugins: [],
}
