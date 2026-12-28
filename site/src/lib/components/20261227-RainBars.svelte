<script>
	import { Plot, Line, Text, AxisY, setPlotDefaults } from 'svelteplot';

	let { rows, blueColor = '#D1D1FF', whiteColor = 'white' } = $props();

	// No client JS runs on this site (see +layout.ts), so this is the chart's
	// permanent, fixed pixel size — svelteplot never re-measures its real
	// container and snaps to it after load, which used to be the visible
	// "chart loads then resizes" jump. It's deliberately narrower than the
	// real embed's full column (which runs up to ~320-360px once the blog's
	// own page padding and ChartPage's padding are subtracted, measured on
	// real phone widths) — sized to fit even a narrow ~360px-wide Android
	// screen, so .rain-bars just centers whatever's left over on a wider one
	// instead of this overflowing it.
	const PLOT_WIDTH = 280;
	setPlotDefaults({ initialWidth: PLOT_WIDTH });

	// svelteplot treats a plain color string as a data field to run through
	// its color scale, not a literal CSS color — see ShotMap.svelte for the
	// same trick.
	const blue = $derived({ value: blueColor, scale: null });
	const white = $derived({ value: whiteColor, scale: null });

	// Rain (mm) and chance of rain (%) are different units sharing one x
	// scale, so each is plotted as its own fraction of the plot's half-width
	// (domain -1..1) rather than a real unit — the actual mm/% value is
	// written next to each bar's tip instead of on an axis.
	let rainMax = $derived(Math.max(1, ...rows.map((r) => r.rain ?? 0)));

	const BAR_HALF_HEIGHT = 0.35;

	// Each bar is a closed rectangle: out from the centre line (value 0) to
	// the bar's tip, across, and back — four corners, one per z-grouped
	// line, filled rather than stroked. Hours with no rain, or a forecast
	// probability of 0%, or an observed hour (no probability at all) are
	// skipped rather than drawn as a zero-width bar.
	let rainBars = $derived.by(() =>
		rows.flatMap((r) => {
			if (!r.rain) return [];
			const tip = -(r.rain / rainMax);
			return [
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart - BAR_HALF_HEIGHT, value: 0 },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart - BAR_HALF_HEIGHT, value: tip },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart + BAR_HALF_HEIGHT, value: tip },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart + BAR_HALF_HEIGHT, value: 0 }
			];
		})
	);
	let probabilityBars = $derived.by(() =>
		rows.flatMap((r) => {
			if (r.observed || !r.probability) return [];
			const tip = r.probability / 100;
			return [
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart - BAR_HALF_HEIGHT, value: 0 },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart - BAR_HALF_HEIGHT, value: tip },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart + BAR_HALF_HEIGHT, value: tip },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart + BAR_HALF_HEIGHT, value: 0 }
			];
		})
	);

	let rainLabels = $derived.by(() =>
		rows
			.filter((r) => r.rain)
			.map((r) => ({ ...r, tip: -(r.rain / rainMax), label: `${r.rain.toFixed(1)}mm` }))
	);
	let probabilityLabels = $derived.by(() =>
		rows
			.filter((r) => !r.observed && r.probability)
			.map((r) => ({ ...r, tip: r.probability / 100, label: `${Math.round(r.probability)}%` }))
	);

	// Time runs top (6am) to bottom (6pm) — reverse flips svelteplot's
	// default (low domain value at the bottom) rather than a flipped domain
	// array, same as 20261224-HourlyTempBars.svelte.
	const hourDomain = [5.5, 18.5];
	const MARGIN_TOP = 24;
	const MARGIN_BOTTOM = 24;

	// Scaled down from the old midnight-to-midnight version's 548px (over a
	// 24-hour domain) to keep the same ~21px-per-hour row spacing over this
	// chart's narrower 13-hour (6am-6pm) domain, rather than stretching the
	// same bars out over the old, now-too-tall plot height.
	const plotHeight = 320;

	// The centre line used to break for a small gap with a "now" marker at
	// the observed/forecast boundary, but that only makes sense for a chart
	// that's actually live — this one now renders from a static data
	// snapshot (see data/20261227-fetch_melbourne_rain.py), so a "now" dot
	// would just show whatever hour the data happened to be fetched at,
	// not the real current time. Worth bringing back if this chart goes
	// back to fetching live.
	const centerLine = [
		{ hoursFromStart: 5.5, value: 0 },
		{ hoursFromStart: 18.5, value: 0 }
	];

	const topLabel = [{ hoursFromStart: 5.5, value: 0, label: '6am' }];
	const bottomLabel = [{ hoursFromStart: 18.5, value: 0, label: '6pm' }];

	// A few hour-of-day landmarks down the left edge, same spot a regular
	// axis would use — separate from the per-bar mm labels, which sit next
	// to each bar's own tip instead of at a fixed x position. 6am/6pm aren't
	// repeated here since they're already the top/bottom labels above.
	const hourTicks = [9, 12, 15];
	const hourTickLabels = new Map([
		[9, '9am'],
		[12, 'noon'],
		[15, '3pm']
	]);
	const hourTickFormat = (h) => hourTickLabels.get(h) ?? '';
</script>

<div class="rain-bars">
	<Plot
		width={PLOT_WIDTH}
		height={plotHeight}
		axes={false}
		marginLeft={40}
		marginRight={8}
		marginTop={MARGIN_TOP}
		marginBottom={MARGIN_BOTTOM}
		x={{ domain: [-1, 1] }}
		y={{ domain: hourDomain, reverse: true }}
	>
		<AxisY
			ticks={hourTicks}
			tickFormat={hourTickFormat}
			title={false}
			stroke={white}
			fill={white}
			tickFontSize="0.6875em"
		/>

		<Line data={centerLine} x="value" y="hoursFromStart" stroke={white} strokeWidth={2} />

		<Line data={rainBars} x="value" y="hoursFromStart" z="barId" fill={blue} stroke={blue} />
		<Line data={probabilityBars} x="value" y="hoursFromStart" z="barId" fill={white} stroke={white} />

		<Text
			data={rainLabels}
			x="tip"
			y="hoursFromStart"
			text="label"
			dx={-6}
			textAnchor="end"
			fill={white}
			fontSize="0.6875em"
		/>
		<Text
			data={probabilityLabels}
			x="tip"
			y="hoursFromStart"
			text="label"
			dx={6}
			textAnchor="start"
			fill={white}
			fontSize="0.6875em"
		/>

		<Text
			data={topLabel}
			x="value"
			y="hoursFromStart"
			text="label"
			dy={-10}
			textAnchor="middle"
			fill={white}
			fontSize="0.875em"
		/>
		<Text
			data={bottomLabel}
			x="value"
			y="hoursFromStart"
			text="label"
			dy={10}
			textAnchor="middle"
			fill={white}
			fontSize="0.875em"
		/>
	</Plot>
</div>

<style>
	.rain-bars {
		margin-top: 10px;
		margin-bottom: 10px;
	}

	/* Fixed pixel size (see PLOT_WIDTH/plotHeight above), centered in
	   whatever width ChartPage's padding actually leaves — not scaled to
	   fill it. Scaling via CSS (width:100%, height:auto) was tried and
	   reverted: it drags the svg's height along with its width to keep the
	   viewBox's aspect ratio, but this chart's height needs to stay fixed
	   regardless of device width, to match the embedding iframe's own fixed
	   height attribute in lk-blog. */
	.rain-bars :global(svg) {
		margin: 0 auto;
		display: block;
	}
</style>
