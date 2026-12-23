<script>
	import HourlyTempBars from '#lib/components/20261224-HourlyTempBars.svelte';
	import points from '../../../../data/raw/20261224-melbourne-temp-vs-average.json';

	const redColor = '#F3AAAA';
	const blueColor = '#D1D1FF';
</script>

<div class="page">
	<HourlyTempBars {points} {redColor} {blueColor} />
</div>

<style>
	/* The background lives on body, not just the content column, so it
	   fills the whole iframe edge-to-edge — this chart carries its own
	   background rather than relying on whatever the embedding page's
	   background happens to be. */
	:global(body) {
		margin: 0;
		background: #4e6d4f;
	}

	.page {
		max-width: 420px;
		margin: 0 auto;
		padding: 0 16px;
	}
</style>
