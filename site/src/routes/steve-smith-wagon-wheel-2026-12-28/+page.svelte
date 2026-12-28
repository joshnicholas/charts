<script>
	import ChartPage from '#lib/components/ChartPage.svelte';
	import WagonWheel from '#lib/components/20261228-WagonWheel.svelte';
	import dismissals from '../../../../data/261228-steve-smith-catch-dismissals.json';

	const backgroundColor = '#4e6d4f';
	const whiteColor = 'white';
	const oldColor = '#30fbff';
	const redColor = '#F3AAAA';
	const paddingTop = 0;

	// How solid each × mark is once revealed — see 20261228-WagonWheel.svelte
	// for why overlapping marks at less than full opacity read as a rough
	// heatmap of where catches cluster.
	const markOpacity = 0.45;

	// Same filter + chronological sort as 20261228-WagonWheel.svelte's own
	// colour scale, so the years in the legend match what the gradient bar
	// actually spans (only catches with ball-tracking data are plotted/coloured).
	const plottedDates = dismissals
		.filter((d) => d.wagon_x !== null && d.wagon_y !== null)
		.map((d) => d.start_date)
		.sort();
	const oldestYear = plottedDates[0].slice(0, 4);
	const newestYear = plottedDates[plottedDates.length - 1].slice(0, 4);
</script>

<div class="page">
	<ChartPage {backgroundColor} textColor={whiteColor} {paddingTop}>
		{#snippet heading()}Steve Smith catching dismissals{/snippet}
		{#snippet subheading()}Where he's been caught in Test cricket{/snippet}
		{#snippet legend()}
			<div class="time-legend">
				<span style:color={oldColor}>{oldestYear}</span>
				<span class="gradient-bar" style:background="linear-gradient(to right, {oldColor}, {redColor})"
				></span>
				<span style:color={redColor}>{newestYear}</span>
			</div>
		{/snippet}

		<WagonWheel {dismissals} {whiteColor} {oldColor} {redColor} opacity={markOpacity} />

		{#snippet notes()}
			Some catches have no ball-tracking data and aren't included
		{/snippet}
		{#snippet sources()}
			Source: <a href="https://cricsheet.org/" target="_blank" rel="noopener noreferrer"
				>Cricsheet</a
			>
			and
			<a href="https://www.espncricinfo.com/" target="_blank" rel="noopener noreferrer"
				>ESPNcricinfo</a
			> ball tracking data
		{/snippet}
	</ChartPage>
</div>

<style>
	:global(body) {
		margin: 0;
	}

	.page {
		width: 100%;
		max-width: 420px;
		box-sizing: border-box;
		margin: 0 auto;
		display: flow-root;
	}

	/* width:100% because ChartPage's .legend row (the parent) doesn't stretch
	   its children — without it, this row only claims as much width as its
	   two text labels need, leaving the flex:1 bar below nothing to grow into. */
	.time-legend {
		display: flex;
		align-items: center;
		gap: 0.5em;
		font-size: 0.75em;
		width: 100%;
	}

	.gradient-bar {
		flex: 1;
		height: 3px;
	}
</style>
