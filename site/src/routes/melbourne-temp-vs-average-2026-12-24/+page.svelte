<script>
	import ChartPage from '#lib/components/ChartPage.svelte';
	import HourlyTempBars from '#lib/components/20261224-HourlyTempBars.svelte';
	import points from '../../../../data/raw/20261224-melbourne-temp-vs-average.json';

	const backgroundColor = '#4e6d4f';
	const redColor = '#F3AAAA';
	const blueColor = '#D1D1FF';
	const whiteColor = 'white';

	// Caps only the <Plot> inside HourlyTempBars (the bars/lines/axis) —
	// not ChartPage's heading/legend/notes/sources text below, which is
	// sized by its own content regardless of this.
	const maxHeight = 450;

	// Half-width, in hours, of each bar's flat top/bottom edge (see the
	// comment on `bars` in HourlyTempBars.svelte for what this controls).
	const barWidth = 0.1;
</script>

<div class="page">
	<ChartPage {backgroundColor} textColor={whiteColor}>
		{#snippet heading()}Melbourne temperature, today{/snippet}
		{#snippet legend()}
			<span><span class="swatch" style:background={redColor}></span> Above average</span>
			<span><span class="swatch" style:background={blueColor}></span> Below average</span>
		{/snippet}

		<HourlyTempBars {points} {backgroundColor} {redColor} {blueColor} {maxHeight} {barWidth} />

		{#snippet sources()}
			Source: <a href="http://www.bom.gov.au/" target="_blank" rel="noopener noreferrer"
				>Bureau of Meteorology</a
			>
			and
			<a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
		{/snippet}
	</ChartPage>
</div>

<style>
	:global(body) {
		margin: 0;
	}

	/* Fluid up to 420px, matching the blog's real embed (width:100% up to
	   max-width:420px — see src/posts/24122026091739.html in lk-blog) and
	   the same .page pattern melbourne-rain-2026-12-27 uses. Padding comes
	   from ChartPage itself, not from here, same as that route. */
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
