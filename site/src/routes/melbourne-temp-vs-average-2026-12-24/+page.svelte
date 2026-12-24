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

	/* 360px to match the chart's fixed PLOT_WIDTH inside (see
	   20261224-HourlyTempBars.svelte): the chart measures this column once
	   and never again, so the column has to actually stay that width on
	   every screen rather than shrinking to fit — a viewport narrower than
	   360px scrolls horizontally to see the rest, same as it would for any
	   fixed-width content, instead of forcing a reflow that would bring the
	   resize jump back just on small screens. */
	.page {
		width: 360px;
		box-sizing: border-box;
		min-height: 100vh;
		margin: 0 auto;
		padding: 0 16px;
		/* Without this, the chart's own top margin collapses through .page
		   (which has no padding-top/border to stop it) and escapes into the
		   body above .page's box — adding height nothing else accounts for. */
		display: flow-root;
	}
</style>
