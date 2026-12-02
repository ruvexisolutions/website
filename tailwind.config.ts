import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          50: "#eff6ff",
          100: "#dbeafe",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
        },
        navy: {
          800: "#1e293b",
          900: "#0f172a",
          950: "#020617",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        ruvexi: {
          bg: "#F2E7D5",
          surface: "#FBF8F2",
          elevated: "#FFFDF9",
          "secondary-surface": "#E8D8C4",
          secondarySurface: "#E8D8C4",
          border: "#D9C8B3",
          highlight: "#E4CFB7",
          hover: "#E4CFB7",
          espresso: "#36251D",
          "espresso-deep": "#241710",
          espressoDeep: "#241710",
          text: "#36251D",
          secondary: "#756257",
          muted: "#9A8678",
          success: "#526B55",
          warning: "#A97843",
          error: "#A64D42",
          info: "#526D7A",
          champagne: "#36251D",
          champagneHover: "#241710",
          champagneSubtle: "rgba(54, 37, 29, 0.08)",
        },
        billcare: {
          bg: "#F2E7D5",
          secondary: "#FBF8F2",
          card: "#FFFDF9",
          surface: "#E8D8C4",
          hover: "#E4CFB7",
          border: "#D9C8B3",
          borderSubtle: "#E8D8C4",
          text: "#36251D",
          textMuted: "#756257",
          textDim: "#9A8678",
          gold: "#36251D",
          goldHover: "#241710",
          goldSubtle: "rgba(54, 37, 29, 0.08)",
          success: "#526B55",
          warning: "#A97843",
          error: "#A64D42",
          info: "#526D7A",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        display: ["var(--font-serif)", "Georgia", "serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "pulse-subtle": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.85" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "pulse-subtle": "pulse-subtle 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
