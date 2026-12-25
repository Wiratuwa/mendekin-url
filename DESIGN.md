# Mendekin Design System

Vintage enamel sign & postal ephemera identity for the open-source URL shortener Mendekin.

## Palette & Surfaces

| Token | Light | Dark | Role |
|---|---|---|---|
| `--pri` / `--ground-1` | `#23409A` | `#23409A` | Primary enamel blue ground, form slab, buttons |
| `--deep` | `#14245C` | `#14245C` | Deep navy tabs, dark sheet, dev preview band |
| `--page` | `#23409A` | `#0C1740` | Outer frame & footer ground |
| `--sheet` / `--ground-2` | `#E3E8F4` | `#14245C` | Rounded content sheet surface |
| `--acc` / `--ground-3` | `#FFC94D` | `#FFC94D` | Mustard yellow accent, CTAs, marquee, highlights |
| `--ink` | `#0A0A0A` | `#E3E8F4` | Body ink |
| `--head` | `#23409A` | `#FFC94D` | Display & section heading ink |
| `--bad` | `#9D2015` | `#FFB4A9` | Error stamp & destructive actions |

Alternating vintage dot-textured grounds keep vertical pacing dense and lively (no plain flat voids): sheet (`radial-gradient` fine dots) → single-line caveman marquee lights (deep navy + gold dots) → check clicks (yellow + blue dots) → compact interactive `#how` workbench (sheet, no scroll trap) → 2-col stickers & aside (blue + gold dots) → 2-col safe/private `.dash-list.m-rows` (sheet) → 2-col developer preview (deep navy + gold dots) → open source (yellow + blue dots) → scalloped footer (blue).

## Typography

All fonts are self-hosted in `public/fonts/` (SIL OFL 1.1):
- **Londrina Solid (`LS`)**: display headings, tabs, labels, buttons, ticker, brand wordmark.
- **Damion (`DM`)**: tilted script section headings (`h2`, `.script`).
- **Hanken Grotesk (`HG`)**: body text (`1.125rem/1.55`), inputs, forms, documentation.

Numbers in counters use `font-variant-numeric: tabular-nums`.

## Shapes & Signature Components

- **3px solid `#000` structural borders**, pill buttons (`99px`), dotted offset button shadows, `32px` rounded sheets.
- **`.slab`**: blue enamel form card with inner `2px solid #FFC94D` pinstripe and raised tab pill on the top edge.
- **`.postcard`**: result card with perforated top border, rubber postmark (`#postmark`), locked-width copy button, and lookup-only destructive report row (`#report-row`).
- **`.marquee-lights`**: statement band framed by alternating dotted bulb borders.
- **`.sticker-sheet`**: varied vintage sticker shapes (starburst, pill, ticket stub) with slight `-3deg` to `+3deg` tilts.
- **`.dash-list`**: cardless rows separated by `2px dashed` rules (trust points & developer endpoints).
- **Ticket-stub badges**: alias prefix (`#prefix`), GitHub star tag, and HTTP method badges (`GET`, `POST`, `DELETE`).

## Motion Grammar (No React)

- Engine: CSS + `public/vendor/motion.js` (Motion mini / WAAPI) + `public/motion-kit.js`.
- Easing: `--m-out: cubic-bezier(.16, 1, .3, 1)` for entrances/reveals; `--e: cubic-bezier(.4, 0, .2, 1)` for controls.
- Properties: `transform`, `opacity`, `clip-path` only. No bounce/overshoot on entrances. Zero scroll-triggered section fade-ins (`opacity: 0`).
- Craft rules (`avoid-ai-slop-design`): pulse-to-confirm on copy/report/beat switches, crossfade icons with blur on copy buttons, `clip-path` mask wipes on `#how` beats & QR code, and `.m-rows` focus staging on `.dash-list`.
- Interactive **"Perjalanan sebuah link"** compact workbench in `#how` (3 beats: snip → stamp → deliver & count; zero empty vertical scroll space).
- Lighter circular `clip-path` theme transition (`520ms`) and CSS cross-document `@view-transition { navigation: auto }`.
- Every ambient loop pauses off-screen and in background tabs.
- `prefers-reduced-motion: reduce`, no-JS, and print always show the final settled layout immediately.

## Hard Rules

- Strict CSP (`default-src 'self'; script-src 'self'`): zero inline `<script>` or `style="..."` attributes in HTML or Worker-rendered pages.
- Touch targets `>= 44px`, contrast `>= 4.5:1` across light and dark modes.
- Avoid arrows on buttons, dot-separated UI metadata, cream backgrounds, and hiding stopped-on text behind scroll fades.
