# Design System: modlist.org

Architectural dark registry system for rhythm-game mods (ADOFAI, Rhythm Doctor, Dancing Line).

## Visual Direction

- **Canvas**: Original dark violet-tinted ink (`--color-paper: oklch(18.2% 0.014 291)`) stepped across `--bg-elev`, `--surface`, `--surface-hover`, `--surface-2`, and `--surface-3`.
- **Ink**: Crisp cool-white primary (`--color-ink: oklch(97% 0.015 282)`), secondary (`--color-ink-2: oklch(77.1% 0.028 288)`), and muted ink (`--color-muted: oklch(64.8% 0.04 289)`).
- **Brand Accent**: Original periwinkle-violet (`--color-accent: oklch(72.2% 0.146 278)`, fill `oklch(63.3% 0.198 275)` paired with deep ink `--color-accent-ink: oklch(16% 0.02 280)`).
- **Semantic Status**: Reserved strictly for real workflow and account states (`--success`, `--warning`, `--danger`).

## Typography

- **Families**: One primary geometric sans family (`SUIT`, variable woff2) with `Noto Sans SC` for Simplified Chinese. Monospace (`--font-mono`) is strictly reserved for `/cli` commands, code blocks, and `<kbd>` hints.
- **Scale**: Strict 3-size body discipline:
  - `--text-heading`: `1.375rem` (22px) for `<h2>` section headings
  - `--text-body`: `1rem` (16px) for body paragraphs, lists, `<h3>` subheadings, and form inputs
  - `--text-sm`: `0.875rem` (14px) for navigation, controls, labels, and metadata
  - `--text-compact`: `0.8125rem` (13px) only for dense table headers/cells and compact semantic status pills (zero text below 13px above the fold)
  - Exempt display/brand sizes: `--text-page-head` (`<h1>`), `--text-brand` (navbar wordmark), `--text-mast` (footer wordmark)
- **Rules**: Sentence-case UI labels and table headers, `font-variant-numeric: tabular-nums` (`.num`) for counts, versions, dates, and IDs, prose capped at `65ch`.

## Composition & Controls

- **Opening Posture**: Directory, documentation, and workspace routes open directly into live content (search, filters, catalogue rows, forms, or command docs) without marketing hero banners or eyebrow kickers.
- **Structure**: Separate lists with `1px` hairlines (`.rule-list`, `.rule-row`) and subtle surface shifts. Use `.surface-panel` only for single-layer containers (sidebars, download counter, forms). Never nest cards inside cards.
- **Metadata**: Convey game, category, author, and version metadata through plain typographic hierarchy (`.meta-row`, `.meta-sep`) rather than decorative chips or tags.
- **Selection Controls**: Use `<UIDropdown>`, `<UIToggle>`, `.segmented`, `.tab-bar`, or `select.branded-select` for mode and filter choices rather than clusters of bordered buttons.
- **Header**: Single-line sticky navigation with elevated translucent backdrop separation once scrolled (`.site-header.is-scrolled`).

## Motion & Accessibility

- **Transitions**: Material 3 Expressive spring tokens in `tokens.css` (`linear()` with `cubic-bezier` fallback): **Spatial** springs (`fast` ζ=0.6/k=800, `default` ζ=0.8/k=380, `slow` ζ=0.8/k=200) for movement, scale, rotation, and size; critically damped **Effects** springs (ζ=1.0, zero overshoot) for color, background, border, and opacity. Explicit properties only; never `transition: all`.
- **Page Transitions**: Native View Transitions API (`experimental.viewTransition`) with persistent `site-header`, M3E Container Transform (`mod-card`/`mod-logo`/`mod-title`) between mod lists and `/mods/:slug`, directional Shared Axis X (`forward`/`backward`) on detail/edit drill-downs, and Fade-Through between sibling routes (`app/plugins/view-transitions.client.ts`).
- **Reduced Motion**: Honored globally via `@media (prefers-reduced-motion: reduce)` and in `app/utils/expandHooks.ts`.
- **Forced Colors**: `@media (forced-colors: active)` provides explicit system borders and highlights for controls, panels, and active indicators.
- **Local UI Primitives**: `UIDropdown.vue` (ARIA combobox/listbox with keyboard navigation and viewport flip), `UIToggle.vue` (radio-circle indicator over native `<input type="checkbox">`), `expandHooks.ts`, and `useOverlayerState.ts`.
