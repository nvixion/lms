/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: {
            DEFAULT: '#6D28D9',
            light: '#7C3AED',
            hover: '#5B21B6',
          },
          neutral: {
            white: '#FFFFFF',
            light: '#F8FAFC',
            lightAlt: '#F3F4F6',
            dark: '#111827',
            charcoal: '#1E1E24',
          },
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
