# Design System — ananthpreetham

This document captures the implicit design system for this portfolio site. All UI decisions should align with these tokens and conventions.

## Colors

| Role | Token | Hex |
|------|-------|-----|
| Page background | `page` | `#f2f4f7` |
| Tiles, cards, inputs | `tile` | `#ffffff` |
| Chips, code, picture backdrops | `sunken` | `#e8ebf0` |
| Borders and dividers | `line` | `#d5dae2` |
| Decoration: underlines, list markers, empty stars | `faint` | `#9aa3b0` |
| Secondary text, metadata, inactive nav | `muted` | `#566070` |
| Body text | `body` | `#333b47` |
| Headings, links, active nav | `ink` | `#12161d` |
| Star accent | `amber-600` | Tailwind default |
| Quotes and picture tiles, from the rail photo and the GPU glow | `meadow`, `sky`, `dusk` (with `ink` text), `forest` (with `tile` text) | `#f3dda0`, `#c9def5`, `#dccff5`, `#21402f` |

**Rules:**
- Light theme only. No toggle and no `dark:` variants.
- The palette lives in `tailwind.config.js`. Use the token (`text-muted`), or `theme("colors.muted")` in CSS files. No raw hex, except Pomelo's own mint.
- Text uses `ink`, `body` or `muted`, which all pass 4.5:1 on `page`, `tile` and `sunken` (checked in `__tests__/shared/palette.test.js`). Never use `faint` for text.
- Work blocks stay white so they scan fast. Color belongs to quotes (`components/Quote.jsx`, one per rail) and the tiles below the work.
- No new accent colors without a clear reason.
- Inline prose links (an `<a>` with no class) are styled globally: `ink`, 1px underline in `faint`, 3px offset.
- Disclosure toggles use `components/Chevron.jsx` (SVG), never Unicode glyphs like ▶ ▼.
- Inter is loaded with `next/font` in `pages/_app.js`.

## Typography

| Role | Font | Class |
|------|------|-------|
| Page headings (h1) | Libre Baskerville bold | set by `PageShell` |
| Block, year and card headings | Libre Baskerville bold | `styles.heading` |
| Body / paragraph | Inter (global) | default `text-base` |
| Secondary | Inter | `text-[15px] text-muted` |

`PageShell` loads Libre Baskerville and exposes it to `styles/mosaic.module.css` as `--serif`. Pages do not import it.

## Layout

| Token | Value |
|-------|-------|
| Max content width | 1760px grid, 42rem for note text |
| Section padding (horizontal) | `px-6 sm:px-20 lg:px-0` |
| Section padding (bottom) | `pb-16` |
| Top margin (content start) | `mt-[5rem]` |

**Section wrapper (all pages):**
```jsx
<PageShell title="Projects" aside={<p>Subtitle</p>}>
  ...
</PageShell>
```

## Page Layout Pattern

Every page follows this structure:
1. `<Head>` — unique `title`, `viewport`, `description`, `favicon`
2. `<PageShell title aside>` (`components/PageShell.jsx`): the home page's column grid. The first column is a sticky rail (photo of Ananth linking home, `Navbar`, `<h1>`, subtitle); content fills the rest. The rail moves to the top at 620px and is never narrower than 268px, so the nav fits on one line.
3. Page content. Individual notes pass no `title` and put their own `<h1>` above the article.

## Navigation

`components/Navbar.jsx` — add new pages to `navItems` object. Current items:
- `/` → home
- `/projects` → projects
- `/work` → work
- `/notes` → notes
- `/books` → books

## Cards

Shared surface: `components/Card.jsx`, `rounded-lg border border-line bg-tile p-4`. Pass `interactive` (and `as={Link}`) when the whole card is clickable. Notes and Books lay cards out with `styles.units`; Work and Projects rows use `styles.tile` with `styles.split` or `styles.picture`. Card and year titles use `styles.heading`.

## Home blocks

Seven blocks beside the rail, 3 across (2 at 1180px, 1 at 900px): six kinds of work plus "Where I've worked". Short cards share a column (`.pair`): Voice AI with Persevering, Agentic AI with Latest notes, Production ML with Hardware. Every row fits one 1440x900 screen, so a recruiter gets the whole picture without scrolling.

- A closed row is a name and a one-line result. It must make sense without being opened.
- A row is a native `<details name="home">`: it opens in place, one at a time.
- Category names live in `lib/categories.js`, shared with the Projects page. Each block heading links to the same group there (`/projects#voice`).
- Row text lives in `pages/index.js`; styles are `.block`, `.row` and `.more` in `styles/mosaic.module.css`.
- Images in the blocks appear only inside an open row, and show the real thing.
- Every rail starts with the same photo of Ananth (`public/ananth.webp`, 144px square), cropped to his face and the mountain. It appears once per page.

## Links

| Type | Treatment |
|------|-----------|
| External links | `target="_blank" rel="noopener noreferrer"` always |
| Internal links | Next.js `<Link>`, no target/rel |
| Minimum touch target | `min-h-[44px] min-w-[44px]` on interactive icons |

## Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `Navbar` | `components/Navbar.jsx` | Shared navigation |
| `StarRating` | `components/StarRating.jsx` | Filled/half/empty star display |

## Lists & Data Display

- Use `<ul className="list-none space-y-N">` with `<li>` for semantic lists
- Whitespace is the separator — no `border-b`, no `<hr>`, no dividers
- No cards (no border + background + padding containers)
- No hover states on non-interactive rows
- Stars lead the row (left of title), not trail

## Scroll Animations

Optional: `.project-card` pattern with IntersectionObserver (see `globals.css`):
```css
.project-card { opacity: 0; transform: translateY(10px); transition: ... }
.project-card.is-visible { opacity: 1; transform: translateY(0); }
```
Respects `prefers-reduced-motion`. Apply to new pages if scroll reveal is desired.
