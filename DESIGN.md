# Jocari Alpha — design

An institutional report with an architect's model at its centre. Chosen by the owner in December 2026
from several proposals; it replaces the warm off-white dashboard look. Tokens live in
`site/src/layouts/Base.astro`.

## Colour
| Role | Light | Dark |
|---|---|---|
| Page | `#FFFFFF` | `#0A1626` |
| Surface / raised | `#F5F7FA` / `#E9EEF4` | `#101F33` / `#172A43` |
| Ink | `#0B1F3A` | `#EEF3F9` |
| Secondary / muted text | `#44546A` / `#5C6B80` | `#B4C1D1` / `#8FA0B5` |
| Hairline | `#D3DBE5` | `#22364F` |
| Accent (UI) | `#0A2A55` | `#9DC0EC` |
| Home side panel | `#0A2342`, text `#F3F7FC` | same |
| Series: portfolio / benchmark | `#0A3D7A` / `#7A8798` | `#7FB0EA` / `#9AA7B8` |
| Benchmark on the home chart | `#A87A1C` | `#E3B94F` |
| Gain / loss | `#14683A` / `#A8281F` | `#6CC897` / `#F0948A` |

- Navy always means equity and pale blue always means fixed income, everywhere on the site.
- Gold is only for the benchmark line on the home chart. Gain and loss carry a sign, never colour alone.
- Text reaches 4.5:1 in both modes.

## Type
- **Headings:** Source Serif 4, 400, tracking −0.015em. Also the large figures of the home page.
- **Everything else:** Public Sans 400/500/600, body 15.5px / 1.6.
- **No monospace.** Dates and codes use tabular figures; typographic minus (−).
- **Labels:** Public Sans, UPPERCASE, 11px, tracking +0.05em, muted.

## Home: the model
One pinned stage, eight scenes, one idea each. Navy panel with the words on the left (below the model on
phones), the model and the table of returns on the right.

1. Five towers of equal height: the share of navy is the share of equity.
2. One scene per portfolio: its tower opens into fixed income and equity, each labelled.
3. The model turns square on and becomes the growth of 100 against the benchmark.
4. It breaks into the funds; the area of each block is its target weight.

- Plain labels next to the thing they name; no metaphor that needs explaining.
- Only real data: lines stop at each portfolio's last valuation, and a portfolio valued on another date
  shows that date in its row.
- Motion explains a change of view. With reduced motion the scenes change at once.
- Without WebGL, or on screens under 480px high, the page is a plain stacked report.
- Code: `views/Home.astro` (markup and style), `lib/model.ts` (3D), `lib/stage.js` (pinning),
  `lib/voyage.js` (data and copy).

## Layout
- Inner pages: max width 1200px; gutters 16px (phone) / 40px (desktop). The home stage is full width.
- Sticky header with a 4px navy rule on top. Logo: `components/Logo.astro`, also the favicon.
- Portfolio pages: a small ladder of the five portfolios in the header, then figure, chart, composition.
- Lists, not cards: rows separated by 1px hairlines; name left, figure right.
- Chart: real time scale, estimated part dashed, recessive grid, period selector as a segmented control.

## Spacing and shape
- 8px base. Inside rows 12–16px; between blocks 48px; between page sections 64–80px.
- Radius: 2px for buttons, inputs and segmented controls; 0 for sections and lists.
- No shadows on the interface. The only shadows are those the model casts.
