<script>
	import ChartPage from '#lib/components/ChartPage.svelte';
	import RainBars from '#lib/components/20261227-RainBars.svelte';
	import { rows, fetchedAt } from '../../../../data/raw/20261227-melbourne-rain.json';

	const backgroundColor = '#4e6d4f';
	const blueColor = '#D1D1FF';
	const whiteColor = 'white';

	// Extra padding on top vs. the sides, so the card has breathing room
	// against the blog's sticky top bar — see preview/blog-feed-preview.html
	// to check how this looks embedded. No equivalent paddingBottom bump:
	// clearance from the fixed bottom nav comes out of the chart's own
	// height instead (plotHeight in 20261227-RainBars.svelte), not extra
	// padding here, so the page's total height doesn't also grow.
	const paddingTop = 0;
	const paddingBottom = 65;
	const paddingHorizontal = 16;
</script>

<div class="page">
	<ChartPage {backgroundColor} textColor={whiteColor} {paddingTop} {paddingBottom} {paddingHorizontal}>
		{#snippet heading()}Melbourne rain, today{/snippet}
		<!-- {#snippet subheading()}Hourly rainfall and chance of rain, midnight to midnight{/snippet} -->
		{#snippet legend()}
			<span><span class="swatch" style:background={blueColor}></span> Rain (mm)</span>
			<span><span class="swatch" style:background={whiteColor}></span> Chance of rain (%)</span>
		{/snippet}

		<RainBars {rows} {blueColor} {whiteColor} />

		{#snippet notes()}
			Past hours show rain actually recorded; later hours are forecast, with no
			chance-of-rain bar shown once it's already happened. Precipitation and prepicipation
			probability come from two different models and may not always agree.
		{/snippet}
		{#snippet sources()}
			Source: <a href="http://www.bom.gov.au/" target="_blank" rel="noopener noreferrer"
				>Bureau of Meteorology</a
			>
			and
			<a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
			<br />Last updated {fetchedAt}
		{/snippet}
	</ChartPage>
</div>

<style>
	:global(body) {
		margin: 0;
	}

	/* Unlike melbourne-temp-vs-average-2026-12-24's fixed 360px column, this
	   chart's real embed (see src/posts/24122026091739.html in lk-blog) is
	   width:100% up to max-width:420px — so this has to actually be fluid,
	   not just a bigger fixed number, to avoid overflowing a narrower iframe. */
	.page {
		width: 100%;
		max-width: 420px;
		box-sizing: border-box;
		margin: 0 auto;
		display: flow-root;
	}

	.swatch {
		display: inline-block;
		width: 10px;
		height: 10px;
		margin-right: 4px;
	}
</style>
