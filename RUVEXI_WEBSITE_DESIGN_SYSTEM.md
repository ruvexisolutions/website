# RUVEXI Website — Obsidian & Champagne Design System

## 1. Colour Tokens

| Token | Hex | Tailwind / CSS Usage |
|---|---|---|
| App Background | `#09090B` | `bg-ruvexi-bg` / `--ruvexi-bg` |
| Main Surface | `#141418` | `bg-ruvexi-surface` / `--ruvexi-surface` |
| Elevated Surface | `#202026` | `bg-ruvexi-elevated` / `--ruvexi-elevated` |
| Hover Surface | `#27272F` | `hover:bg-ruvexi-hover` / `--ruvexi-hover` |
| Border | `#2B2B32` | `border-ruvexi-border` / `--ruvexi-border` |
| Brand Accent (Champagne) | `#D6B875` | `text-ruvexi-champagne` / `bg-ruvexi-champagne` |
| Primary Text | `#F5F1E8` | `text-ruvexi-text` |
| Secondary Text | `#A1A1AA` | `text-ruvexi-secondary` |
| Muted Text | `#71717A` | `text-ruvexi-muted` |
| Success / Warning / Error / Info | `#22C55E` / `#F59E0B` / `#EF4444` / `#60A5FA` | Semantic status badges & alerts |

## 2. Typography

- **Editorial Headings (`font-serif`):** `Cormorant Garamond` (page titles, hero headlines, brand headers)
- **Operational UI (`font-sans`):** `Plus Jakarta Sans` (navigation, tables, forms, KPIs, POS, receipts)

## 3. Reusable Primitives (`src/components/ui/ruvexi-primitives.tsx`)

- `RuvexiButton` (`primary` champagne `#D6B875`, `secondary`, `ghost`, `danger`)
- `RuvexiInput`, `RuvexiSelect` (40px touch target, `#141418` surface, `#2B2B32` border, `#D6B875` focus ring)
- `RuvexiBadge` (`champagne`, `success`, `warning`, `error`, `info`, `neutral`)
- `RuvexiCard`, `RuvexiSkeleton`, `RuvexiEmptyState`, `RuvexiConfirmDialog`
- Responsive breakpoints: `360px` (xs), `640px` (sm), `768px` (md), `1024px` (lg), `1280px` (xl), `1440px` (2xl).
- Accessibility: WCAG 2.2 AA contrast, `focus-visible` `#D6B875` rings, `prefers-reduced-motion` respected.
