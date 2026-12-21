/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#F4F5F2',
        surface: '#FFFFFF',
        subtle: '#ECEEE9',
        line: {
          DEFAULT: '#D5DBE0',
          strong: '#B7C0C9',
        },
        ink: {
          DEFAULT: '#16202A',
          secondary: '#43515E',
          muted: '#5D6B78',
          inverse: '#F7F8F6',
        },
        wayfinding: {
          50: '#EDF3F8',
          100: '#D9E6F2',
          200: '#B5CDE3',
          600: '#1B4D7E',
          700: '#153E66',
          800: '#102F4E',
        },
        triage: {
          urgent: '#9A4A06',
          urgentBg: '#FEF6EB',
          urgentBorder: '#E9C48E',
          emergency: '#A61B1B',
          emergencyBg: '#FDF2F2',
          emergencyBorder: '#E5B4B4',
        },
        clear: {
          DEFAULT: '#1C634B',
          bg: '#EEF7F3',
          border: '#B8DCCE',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        control: '6px',
        panel: '12px',
        ticket: '14px',
      },
    },
  },
  plugins: [],
};
