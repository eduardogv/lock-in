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
        background: "var(--background, #121216)",
        surface: "var(--surface, #18181f)",
        "surface-raised": "var(--surface-raised, #1f1f28)",
        "surface-sunken": "var(--surface-sunken, #0e0e12)",
        card: "var(--surface-raised, #1f1f28)",
        "card-hover": "#262632",
        foreground: "var(--foreground, #f5f5f7)",
        "muted-foreground": "var(--muted-foreground, #a1a1aa)",
        "subtle-foreground": "var(--subtle-foreground, #71717a)",
        border: "var(--border, rgba(255, 255, 255, 0.07))",
        "border-strong": "var(--border-strong, rgba(255, 255, 255, 0.13))",
        primary: {
          DEFAULT: "var(--primary, #8b87ff)",
          hover: "var(--primary-hover, #9d99ff)",
          subtle: "rgba(139, 135, 255, 0.15)",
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
        dock: "0 10px 30px -5px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08)",
        glass: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
      },
    },
  },
  plugins: [],
};
