<script>
	// Shared chart page layout: header, subhead, legend, the chart itself,
	// notes, then sources — in that order, top to bottom. Every field
	// except the chart is optional and only renders when the page passes it.
	// Edit this file to change the look of every chart page at once.
	let {
		backgroundColor = '#4e6d4f',
		textColor = 'white',
		paddingTop = 16,
		paddingBottom = 16,
		paddingHorizontal = 16,
		heading,
		subheading,
		legend,
		xAxisLabel,
		yAxisLabel,
		notes,
		sources,
		children
	} = $props();

	// .chart-page is only as tall as its content, so on mobile — where the
	// browser viewport is usually taller than that — the body shows through
	// below it as plain white. Painting the real <body> the same color
	// closes that gap. svelte:body can't take a style attribute, and a
	// <style> tag written in markup isn't parsed for Svelte expressions
	// (same as <script>), so this sets it directly on mount instead.
	$effect(() => {
		document.body.style.background = backgroundColor;
	});

	// Reports this page's real rendered height to whatever's embedding it,
	// whenever it changes — preview/blog-feed-preview.html listens for this
	// so its iframe can always match the chart's actual height instead of a
	// hardcoded guess. postMessage (rather than reading the parent's DOM, or
	// vice versa) is the standard way to do this across origins — it's a
	// no-op with no listener, so this is harmless in the real blog embed too.
	let chartPageEl;
	$effect(() => {
		if (!chartPageEl || typeof ResizeObserver === 'undefined') return;
		const report = () =>
			window.parent.postMessage({ type: 'chart-page-height', height: chartPageEl.offsetHeight }, '*');
		const observer = new ResizeObserver(report);
		observer.observe(chartPageEl);
		report();
		return () => observer.disconnect();
	});
</script>

<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div
	class="chart-page"
	bind:this={chartPageEl}
	style:background={backgroundColor}
	style:color={textColor}
	style:padding="{paddingTop}px {paddingHorizontal}px {paddingBottom}px"
>
	{#if heading}
		<h1>{@render heading()}</h1>
	{/if}
	{#if subheading}
		<p class="subhead">{@render subheading()}</p>
	{/if}
	{#if legend}
		<div class="legend">{@render legend()}</div>
	{/if}

	{@render children()}

	{#if xAxisLabel}
		<p class="x-axis-label">{@render xAxisLabel()}</p>
	{/if}
	{#if yAxisLabel}
		<p class="y-axis-label">{@render yAxisLabel()}</p>
	{/if}

	{#if notes}
		<p class="notes">{@render notes()}</p>
	{/if}
	{#if sources}
		<p class="sources">{@render sources()}</p>
	{/if}
</div>

<style>
	.chart-page {
		font-family: 'Open Sans', sans-serif;
		font-size: 1em;
	}

	h1 {
		margin: 0 0 0.25em;
		font-size: 1.25em;
		font-weight: 700;
	}

	.subhead {
		margin: 0 0 0.75em;
		font-size: 0.875em;
		opacity: 0.85;
	}

	.legend {
		margin: 0 0 0.25em;
		font-size: 0.75em;
		display: flex;
		gap: 0.75em;
		flex-wrap: wrap;
	}

	/* Plain placeholder styling, same scale as .notes — positioning (e.g.
	   rotating .y-axis-label to sit alongside the chart) is left for Josh to
	   set per-chart, since it depends on each chart's own layout. */
	.x-axis-label,
	.y-axis-label {
		margin: 0.5em 0 0;
		font-size: 0.75em;
		opacity: 0.85;
		text-align: center;
	}

	.notes {
		margin: 1em 0 0;
		font-size: 0.75em;
		opacity: 0.85;
	}

	.sources {
		margin: 0.25em 0 0;
		font-size: 0.6875em;
		opacity: 0.7;
	}

	.sources :global(a),
	.notes :global(a) {
		color: inherit;
	}
</style>
