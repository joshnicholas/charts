# charts

A personal repo for fetching sports data and turning it into charts, which get
embedded in posts on https://github.com/joshnicholas/lk-blog.

> [!IMPORTANT]
> **EVERY chart uses the `Open Sans` font. No exceptions.** This applies to
> every chart that exists now and every chart built in the future — see
> "Typography conventions" below for exactly how to wire it up. If you're
> building or editing a chart component and it isn't rendering in Open Sans,
> that's a bug to fix before anything else.

## How this repo is organized

- `data/` — scripts that fetch raw data, plus the downloaded data itself in
  `data/raw/`.
- `site/` — a SvelteKit static site. Each chart lives on its own route under
  `site/src/routes/`. The home page (`site/src/routes/+page.svelte`) is just a
  plain list of links to every chart route.
- `site/src/lib/components/` — one component per chart type (e.g.
  `ShotMap.svelte`). A route imports a component and passes it the data it
  needs.

## Planning a new chart

Before any code gets written for a new chart — script, data file, or
component — write a short planning doc first. Cover:

- Assumptions being made (about the data, the audience, how it'll be
  embedded, anything else being taken for granted)
- The approach: what the chart actually shows, and how
- Infrastructure: where the data comes from, how it's fetched/processed,
  what it depends on
- Pros and cons of the chosen approach
- Alternatives considered, and why they were passed over
- Style: the default/assumed styling and features the plan intends to
  implement — colours, marks, layout, any animation, anything else visual —
  stated up front so Josh can override any of it before a single line gets
  written, rather than after the chart's already built

Save it as `plans/<%Y%m%d>-<slug>.md` (same dated-prefix convention as the
chart's other files — see "File naming" below). Josh reviews and signs off
on the plan before any script, data file, or component gets written.

## File naming

- A chart's Python fetch script, its data file(s) in `data/raw/`, and its
  component in `site/src/lib/components/` all start with the same
  `%Y%m%d-` prefix — the date the chart was built — e.g.
  `20261224-fetch_melbourne_temp_vs_average.py`,
  `data/raw/20261224-melbourne-temp-vs-average.json`,
  `20261224-HourlyTempBars.svelte`. The shared prefix is what ties a
  chart's three pieces together, so Josh can tell at a glance which script
  and component go with which data file.
- The prefix is on the filename only — it never creates a dated subfolder.
- Don't retroactively rename existing undated files unless asked.

## Ground rules for code in this repo

The point of this repo is that Josh can read the code and understand exactly
what it does. So:

- Keep everything as simple and flat as possible.
- No functions calling other functions, no recursion, no clever abstractions.
  Prefer one script that runs top to bottom over a pile of small helper
  functions spread across files.
- Repeating a few lines of code is fine. Don't factor out a "helper" to avoid
  three lines of repetition.
- Each chart type is its own component file — there is no shared/generic
  "base chart" that others configure via props. If a new chart is a variant
  of an existing one, copy that component's file to a new name and edit the
  copy. Don't add a prop/if-branch to an existing component to make it cover
  a second case.
- Comments should explain *why*, not *what* — only when something isn't
  obvious just from reading the code.

## Chart colour conventions

- A chart's colours are never hardcoded inside the component. The route's
  `+page.svelte` declares them as plain variables at the top of the file and
  passes them down to the component as props (e.g. `backgroundColor`,
  `textColor`, `redColor`, `blueColor`) — so Josh can tweak a chart's
  palette from the page file without touching the component itself.
- Default background colour is `#4e6d4f`. Default text/line colour is
  white. Give the component props these defaults (e.g.
  `backgroundColor = '#4e6d4f'`), so a page only needs to pass a colour when
  it wants something different.
- Marks default to an outline with no fill — a bar is a stroke-only outline,
  not a filled shape — unless a chart specifically calls for a fill. Fill is
  the exception that gets added on purpose, never the default.
- Colour props don't change the "one component per chart type" rule above —
  every new chart still starts from copying an existing component file, not
  from branching an existing one on a colour prop.

## Typography conventions

- **Every chart uses `'Open Sans', sans-serif`. This is not optional, and it
  is not a per-chart style choice — it's a repo-wide requirement**, so charts
  look consistent with each other and with the blog they get embedded in
  (which also uses Open Sans). A new chart component is not finished until
  it's wired up to Open Sans, the same way it isn't finished without colours
  as props.
- Wiring it up takes two things in the chart's component file (not the
  route's `+page.svelte` — unlike colours, this isn't something a page should
  need to opt into):
  1. A `<svelte:head>` block that loads the font from Google Fonts
     (preconnect to `fonts.googleapis.com` and `fonts.gstatic.com`, then the
     `css2?family=Open+Sans:wght@400;500;600;700&display=swap` stylesheet
     link). Copy this straight from an existing chart component (e.g.
     `20261227-RainBars.svelte` or `ChartPage.svelte`) rather than retyping
     it.
  2. `font-family: 'Open Sans', sans-serif;` on the component's root CSS
     class. That's enough on its own — SVG `<text>` elements (svelteplot's
     `Text`/`AxisY`/etc. marks) inherit `font-family` from their ancestors via
     the normal CSS cascade exactly like HTML text does, confirmed by
     checking a mark's computed style with and without an explicit
     `fontFamily` prop. Don't add a per-mark `fontFamily` prop as well —
     it's redundant once the root class has it.
- Default base font size is `1em`. Other text in the chart is sized relative
  to that base (em units), not hardcoded pixel values, so everything scales
  together if the base ever changes.

## Chart architecture

- **The site ships zero client-side JavaScript. No exceptions.** `csr =
  false` is set site-wide in `site/src/routes/+layout.ts` — every route is
  pre-rendered to plain static HTML with no hydration at all. This is what
  fixed the "chart loads then resizes" bug (svelteplot measuring its real
  container after mount and snapping to it). Any interactivity or
  animation a chart needs — a build-up sequence, a hover state, anything —
  has to be done with plain CSS (`@keyframes`, `:hover`, etc.), never
  JavaScript. A fixed-viewBox SVG that needs to scale to its container does
  so with CSS (`width: 100%; height: auto` on the `<svg>`), the same way
  every existing chart component already does it — never by re-measuring
  the container in JS.
- Every chart component needs a `maxHeight` prop that bounds only the
  chart's own drawing area — not `ChartPage`'s surrounding furniture
  (heading, subheading, legend, notes, sources). A real blog embed is an
  iframe with a hardcoded height (see "no JavaScript" above — there's no
  script to report the real height back, so it can't auto-size), and the
  furniture's own height varies by chart and by copy, so the chart itself
  needs to be constrainable to whatever's left of that fixed budget.

## Git

Claude should never run `git add` / `git commit` / `git push` in this repo
unless Josh explicitly asks for it in that message.

## CSS rules

- No `text-align: justify`. Leave text at the browser's default (left-aligned)
  unless specifically asked for justified text.
- No `border-radius`. Leave it unset rather than `0` unless a browser default
  would otherwise round something (e.g. a native `<input type="range">`
  thumb needs an explicit reset).
- No focus/selection outline at all, unless specifically requested. Don't add
  `outline`, a focus-ring `box-shadow`, or any other focus-visible styling to
  CSS by default — leave focus indication at the browser's own default. If
  specifically asked for a focus style, use
  `outline: 2px solid currentColor;` (with `outline-offset`) rather than a
  hardcoded blue/saturated accent hex value — it adapts to whatever text
  colour is already in play and never introduces a new colour into the
  palette just to mark focus.
- No `box-shadow` used decoratively (a dropdown popup, a raised card, a focus
  glow). Separate a layered element from what's behind it with an opaque
  background + a solid 1px border instead of a blurred shadow.

## Data fetching

- NBA data is fetched using the `nba_api` Python package (wraps the
  stats.nba.com endpoints), run from a local virtualenv at `data/.venv`.
- Each data script is a single flat Python file: look up the game, pull the
  data, save it as JSON. No argument parsing, no config files, no classes.
