/**
 * Design tokens for places that need raw values (charts, canvas, inline styles).
 * Keep in sync with `theme.extend.colors` in tailwind.config.js.
 * In className strings, always use the Tailwind names instead (bg-brand, text-ink…).
 */
export const colors = {
  brand: '#2998d6',
  brandHover: '#1f85be',
  brandStrong: '#186f9f',
  brandSoft: '#eaf5fb',
  ink: '#0f172a',
  body: '#475569',
  muted: '#94a3b8',
  axis: '#64748b',     // chart axis labels
  line: '#e2e8f0',
  surface: '#f8fafc',
  header: '#1a2332',
  headerRaised: '#243346',
  headerLine: '#2d3b4e',
  headerDeep: '#0b1c24',
  success: '#059669',
  successSoft: '#ecfdf5',
  warning: '#d97706',
  danger: '#e11d48',
  info: '#0284c7',
} as const;

/** Ordered series palette for charts only (not for UI decoration). */
export const chartSeries = ['#2998d6', '#059669', '#d97706', '#6366f1', '#e11d48', '#0d9488', '#64748b'] as const;
