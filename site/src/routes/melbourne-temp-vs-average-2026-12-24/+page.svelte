<script>
	import HourlyTempBars from '#lib/components/20261224-HourlyTempBars.svelte';
	import points from '../../../../data/raw/20261224-melbourne-temp-vs-average.json';

	const backgroundColor = '#4e6d4f';
	const redColor = '#F3AAAA';
	const blueColor = '#D1D1FF';
</script>

<div class="page" style:background={backgroundColor}>
	<HourlyTempBars {points} {backgroundColor} {redColor} {blueColor} />
</div>

<style>
	:global(body) {
		margin: 0;
	}

	.page {
		max-width: 420px;
		min-height: 100vh;
		margin: 0 auto;
		padding: 0 16px;
	}
</style>
