import type { Config } from "tailwindcss";

const config = {
  theme: {
    extend: {
      colors: {
        page: "#FBFAF7",
        card: "#FFFFFF",
        ink: {
          DEFAULT: "#1E1B16",
          soft: "#3A352C",
          900: "#1C1C1A",
          500: "#6B6B66",
        },
        muted: {
          DEFAULT: "#5C564B",
          2: "#6B6458",
        },
        gold: {
          DEFAULT: "#C9A227",
          text: "#A9851C",
          label: "#8A6A12",
          line: "#DCC88A",
          soft: "#E3C97E",
          "on-dark": "#E5C766",
          500: "#B8945A",
          300: "#D9C29A",
        },
        hairline: {
          DEFAULT: "#EDE7DA",
          2: "#E8E0CC",
        },
        "deal-border": "#EFE7D2",
        "deal-page": "#F6F3EC",
        "deal-card": "#F1EBDC",
        savings: "#9A3F1E",
        rera: {
          DEFAULT: "#2F6B3A",
          bg: "#E8F3EA",
          line: "#BFDCC4",
        },
        night: "#17140E",
        pine: {
          900: "#0F2A2E",
          700: "#1E4A4F",
        },
        ivory: {
          50: "#F7F4EE",
        },
        sand: {
          100: "#EFE8DC",
        },
        sage: {
          400: "#8FA89B",
        },
        terracotta: {
          500: "#C2643F",
          700: "#8C3F2A",
        },
      },
      fontFamily: {
        display: ["var(--font-cormorant)", "Times New Roman", "serif"],
        sans: ["var(--font-manrope)", "Segoe UI", "sans-serif"],
        devanagari: ["var(--font-noto)", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
        showcase: "24px",
        button: "12px",
      },
      boxShadow: {
        card: "0 18px 40px -32px rgba(23,20,14,.4)",
        lift: "0 28px 50px -30px rgba(23,20,14,.35)",
        soft: "0 10px 30px rgba(15, 42, 46, 0.08)",
      },
      maxWidth: {
        site: "1320px",
      },
    },
  },
} satisfies Config;

export default config;
