import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        dg: {
          blue: "#003da5",
          blueDark: "#001f5c",
          green: "#009e49",
          greenLight: "#10b981",
          yellow: "#f59e0b",
          pink: "#ec4899",
        },
      },
      fontFamily: {
        sans: ['"Noto Sans Malayalam"', '"Plus Jakarta Sans"', "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
