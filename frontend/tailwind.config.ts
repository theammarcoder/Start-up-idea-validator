import type { Config } from 'tailwindcss'

export default {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#3b82f6', // Blue
          foreground: '#ffffff'
        },
        secondary: {
          DEFAULT: '#1e40af', // Darker Blue
          foreground: '#ffffff'
        },
        accent: {
          DEFAULT: '#60a5fa', // Lighter Blue
          foreground: '#000000'
        },
        surface: {
          DEFAULT: '#000000', // Black
          dark: '#000000',
          light: '#ffffff'
        },
        background: '#000000',
        muted: {
          DEFAULT: '#374151', // Dark Gray
          foreground: '#9ca3af'
        }
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
      },
    }
  },
  darkMode: 'class',
  plugins: []
} satisfies Config