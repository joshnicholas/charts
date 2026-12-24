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

	/* 360px wide, and however tall the chart (a fixed, data-driven height —
	   see plotHeight in 20261224-HourlyTempBars.svelte) plus its margins
	   turns out to be. No viewport units: the embedding iframe has a fixed
	   height of its own (see the blog embed), and 100vh inside a real
	   iframe on mobile Safari has a long history of resolving against the
	   outer page's viewport rather than the iframe's own box, which is a
	   likely source of a stray scrollbar that no desktop browser (including
	   WebKit) reproduces. A screen smaller than this column scrolls to see
	   the rest, same as any other fixed-size content. */
	.page {
		width: 360px;
		box-sizing: border-box;
		margin: 0 auto;
		padding: 0 16px;
		/* Without this, the chart's own top margin collapses through .page
		   (which has no padding-top/border to stop it) and escapes into the
		   body above .page's box — adding height nothing else accounts for. */
		display: flow-root;
	}
</style>
