module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          main: '#30A9FF',
          dark: '#122346',
          light: '#36A9E1',
        },
        background: {
          default: '#08263A',
          paper: '#FFFFFF',
        },
        text: {
          primary: '#1F2937',
          secondary: '#9CA3AF',
        },
        grey: {
          50: '#FAFAFA',
        },
      },
      fontFamily: {
        inter: ['var(--font-inter)', 'Inter', 'sans-serif'],
        roboto: ['var(--font-roboto)', 'Roboto', 'sans-serif'],
        poppins: ['var(--font-poppins)', 'Poppins', 'sans-serif'],
      },
      borderRadius: {
        '16': '16px',
      },
    },
  },
  plugins: [],
}

