/**
 * Elevata design tokens.
 * Use these names (bg-brand, text-ink, border-line, bg-success-soft …) instead of
 * raw hex values or ad-hoc Tailwind palettes. See DESIGN_SYSTEM.md.
 */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        // Brand — primary actions, links, active/selected states
        brand: {
          DEFAULT: '#2998d6',
          hover: '#1f85be',
          strong: '#186f9f',
          soft: '#eaf5fb',
          line: '#b9dcf0',
        },
        // Neutrals (slate scale only)
        ink: '#0f172a',      // headings, key figures
        body: '#475569',     // paragraph / table text
        muted: '#94a3b8',    // helper text, placeholders
        line: '#e2e8f0',     // borders, dividers
        surface: '#f8fafc',  // page sections, subtle fills
        // Dark chrome (top bar, sidebar, modal headers, auth buttons)
        header: {
          DEFAULT: '#1a2332',
          raised: '#243346',  // hovered / elevated items on dark
          line: '#2d3b4e',    // borders on dark
          deep: '#0b1c24',    // deepest dark (gradients, pressed)
        },
        // Semantic status colours
        success: { DEFAULT: '#059669', hover: '#047857', soft: '#ecfdf5', line: '#a7f3d0', ink: '#065f46' },
        warning: { DEFAULT: '#d97706', hover: '#b45309', soft: '#fffbeb', line: '#fde68a', ink: '#92400e' },
        danger:  { DEFAULT: '#e11d48', hover: '#be123c', soft: '#fff1f2', line: '#fecdd3', ink: '#9f1239' },
        info:    { DEFAULT: '#0284c7', hover: '#0369a1', soft: '#f0f9ff', line: '#bae6fd', ink: '#075985' },
      },
      boxShadow: {
        card: '0 1px 2px rgb(15 23 42 / 0.04), 0 1px 3px rgb(15 23 42 / 0.06)',
        modal: '0 24px 48px -12px rgb(15 23 42 / 0.25)',
      },
    },
  },
  plugins: [],
}
