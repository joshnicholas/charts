# charts

A personal repo for fetching sports data and turning it into charts, which get
embedded in posts on https://github.com/joshnicholas/lk-blog.

## How this repo is organized

- `data/` — scripts that fetch raw data and save it as JSON files, plus the
  downloaded data itself. Each script's output goes in a folder named for the
  month it covers, e.g. `data/2025-10/`.
- `site/` — a SvelteKit static site. Each chart lives on its own route under
  `site/src/routes/`. The home page (`site/src/routes/+page.svelte`) is just a
  plain list of links to every chart route.
- `site/src/lib/components/` — one component per chart type (e.g.
  `ShotMap.svelte`). A route imports a component and passes it the data it
  needs.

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

## Git

Claude should never run `git add` / `git commit` / `git push` in this repo
unless Josh explicitly asks for it in that message.

## CSS rules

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
