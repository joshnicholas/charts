// This whole site is static: every route gets pre-rendered to a plain HTML
// file at build time, so it can be hosted on GitHub Pages with no server.
export const prerender = true;

// No client-side JS at all: svelteplot's <Plot> measures its real container
// width after hydration and snaps to it, which is the visible "chart loads
// then resizes" jump. With hydration off, the SSR-rendered width (each
// chart's own initialWidth) is permanent — nothing re-measures it. Charts
// instead fill their container with plain CSS (width:100%, height:auto on
// the svg) so they still fit whatever width they land in, with no resize.
// Side effect: ChartPage.svelte's postMessage height-reporting (used only by
// preview/blog-feed-preview.html for live auto-height during local dev)
// no longer fires — that preview just needs a manually-set iframe height
// now, same as the real blog embeds already use.
export const csr = false;
