# Elevata Design System

One look across every page. When building or editing UI, use these tokens and
components — not raw hex colours, `gray-*`, or one-off button styles.

## Colours (Tailwind names, defined in `tailwind.config.js`)

| Purpose | Class examples | Use for |
|---|---|---|
| Brand | `bg-brand` `hover:bg-brand-hover` `bg-brand-soft` `text-brand` | Primary actions, links, selected state |
| Text | `text-ink` (headings, figures) · `text-body` (text) · `text-muted` (hints) | All text |
| Lines & fills | `border-line` · `bg-surface` · `bg-white` | Borders, dividers, subtle sections |
| Dark chrome | `bg-header` · `bg-header-raised` · `border-header-line` · `bg-header-deep` | Top bar, sidebar, modal headers, auth buttons only |
| Success | `bg-success` `bg-success-soft` `text-success` `border-success-line` | Paid, approved, completed |
| Warning | `…-warning…` | Pending, partial, interest |
| Danger | `…-danger…` | Errors, rejected, overdue |
| Info | `…-info…` | Neutral information |

Rules
- Neutrals are **slate only** — no `gray-*`, no `#181818` / `#5e5e5e` / `#e0e0e0`.
- Errors are `danger` (rose) — no `red-*`.
- Indigo / purple / teal are for **charts only** (`chartSeries` in `src/lib/tokens.ts`).
- Raw values for charts/inline styles: `import { colors } from 'src/lib/tokens'`.

## Type
| Role | Class |
|---|---|
| Page title | `text-xl sm:text-2xl font-semibold text-ink` (use `PageHeader`) |
| Section / card title | `text-base font-semibold text-ink` |
| Body, tables | `text-sm text-body` |
| Labels, hints, badges | `text-xs` (12px) — **nothing smaller** |
| Key figures | `font-mono font-bold text-ink` (`text-lg`–`text-2xl`) |

No `text-[8px]`…`text-[10.5px]`. Weights: normal · `font-medium` (labels) · `font-semibold` (titles, buttons) · `font-bold` (numbers only).

## Shape, depth, spacing
- Radius: `rounded-lg` inputs & buttons · `rounded-xl` cards · `rounded-2xl` modals · `rounded-full` pills/avatars.
- Shadow: `shadow-card` cards · `shadow-modal` dialogs. Nothing else.
- Spacing: page sections `space-y-6` · card padding `p-5` · modal body `p-6` · form fields `gap-4`.

## Components (`src/assets/components/ui`)

```tsx
import { Button, Card, CardHeader, CardContent, Field, Input, Select,
         Textarea, StatCard, StatusBadge, Modal, PageHeader } from '../assets/components/ui';
```

| Component | Notes |
|---|---|
| `Button` | `variant="primary|secondary|success|danger|ghost"`, `size="sm|md|lg"`, `loading`, `fullWidth`, `leftIcon`, `rightIcon`. Don't recolour via `className`. |
| `Input` / `Select` / `Textarea` | One control style. Pass `aria-invalid` for the error state. |
| `Field` | Label + control + `hint` / `error`, with `required` star. |
| `Card` + `CardHeader` / `CardContent` / `CardFooter` | Standard container. |
| `StatCard` | KPI tile: `label`, `value`, `hint`, `icon`, `tone`, `progress`. |
| `StatusBadge` | `status="Approved"` / `"under review"` / `"paid"` / `"partial"` / `"overdue"`… one look per status everywhere. Add new statuses in `status-badge.tsx`. |
| `Modal` | `open`, `onClose`, `title`, `description`, `icon`, `footer`, `size`. Dark header, Esc/backdrop to close. |
| `PageHeader` | `title`, `description`, `icon`, `actions` — top of every page. |

Shared controls carry the `ui-control` class, which opts them out of the legacy
global `input/select/textarea` rules in `App.css`. The legacy `.accounting-*`
classes still exist for unmigrated pages; replace them as pages are migrated.

## Lint guard

`npm run lint` runs the local rule `elevata/no-off-system-classes`
(`eslint-rules/design-system.js`). It warns on:
- hard-coded colours in classes (`bg-[#…]`, `text-[#…]`, `border-[#…]` …)
- ad-hoc text sizes (`text-[10px]`) and radii (`rounded-[6px]`)
- `gray-*`, `red-*`, `blue-*` (use slate / danger / brand)
- `font-black`, `font-extrabold`

If a hard-coded value is genuinely needed, add a token to `tailwind.config.js`
instead. The dark "live classroom" training modals are excluded on purpose.
