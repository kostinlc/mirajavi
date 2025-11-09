import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cloud: '#F0EEE9',
        nordic: '#D3DDE7',
        duranta: '#D8E63C',
        violet: '#D6B4FC',
        intergalactic: '#273287',
        tetsu: '#17184B',
        // New palette
        columbia: '#C7DDDC',
        richblack: '#004638',
        paleviolet: '#D199F9',
        magicmint: '#B7FCBF',
        maxgreenyellow: '#DCED59',
        portlandorange: '#FC5A31',
      },
    },
  },
  plugins: [],
} satisfies Config
