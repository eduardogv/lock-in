/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "rgb(var(--color-background) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        "surface-raised": "rgb(var(--color-surface-raised) / <alpha-value>)",
        "surface-sunken": "rgb(var(--color-surface-sunken) / <alpha-value>)",
        card: "rgb(var(--color-card) / <alpha-value>)",
        "card-hover": "rgb(var(--color-card-hover) / <alpha-value>)",
        foreground: "rgb(var(--color-foreground) / <alpha-value>)",
        "muted-foreground": "rgb(var(--color-muted-foreground) / <alpha-value>)",
        "subtle-foreground": "rgb(var(--color-subtle-foreground) / <alpha-value>)",
        border: ({ opacityValue }) =>
          opacityValue !== undefined
            ? `rgb(var(--color-border-rgb) / calc(var(--border-alpha) * ${opacityValue}))`
            : "rgb(var(--color-border-rgb) / var(--border-alpha))",
        "border-strong": ({ opacityValue }) =>
          opacityValue !== undefined
            ? `rgb(var(--color-border-rgb) / calc(var(--border-strong-alpha) * ${opacityValue}))`
            : "rgb(var(--color-border-rgb) / var(--border-strong-alpha))",
        primary: {
          DEFAULT: "rgb(var(--color-primary) / <alpha-value>)",
          hover: "rgb(var(--color-primary-hover) / <alpha-value>)",
          foreground: "rgb(var(--color-primary-foreground) / <alpha-value>)",
          subtle: "rgb(var(--color-primary) / 0.15)",
        },
        success: "#10b981",
        warning: "#f59e0b",
        danger: "#ef4444",
        info: "#06b6d4",
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      fontFamily: {
        sans: ["Geist", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        dock: "var(--shadow-dock)",
        glass: "var(--shadow-glass)",
      },
    },
  },
  plugins: [],
};
