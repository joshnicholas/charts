<script>
	import { Plot, Line, Dot, Text, AxisY, setPlotDefaults } from 'svelteplot';

	let { rows, blueColor = '#D1D1FF', whiteColor = 'white' } = $props();

	// Unlike 20261224-HourlyTempBars.svelte, this chart's embed isn't a fixed
	// width — the blog's iframe is `width:100%` up to `max-width:420px` (see
	// src/posts/24122026091739.html in lk-blog) — so the <Plot> below is
	// deliberately left without its own `width` prop, letting svelteplot
	// measure the real container and resize to fit it (its normal default
	// behaviour). initialWidth is just the pre-measurement SSR guess.
	setPlotDefaults({ initialWidth: 388 });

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

	// Time runs top (midnight) to bottom (midnight) — reverse flips
	// svelteplot's default (low domain value at the bottom) rather than a
	// flipped domain array, same as 20261224-HourlyTempBars.svelte.
	const hourDomain = [-0.5, 23.5];
	const MARGIN_TOP = 24;
	const MARGIN_BOTTOM = 24;

	// Was 580 — shortened by 32px so the extra clearance from the blog's
	// fixed bottom nav comes out of the chart's own height instead of
	// ChartPage adding a matching bottom padding (which would grow the
	// page's total height instead of just reshuffling it). See
	// paddingBottom in melbourne-rain-2026-12-27/+page.svelte.
	const plotHeight = 548;

	// The centre line breaks for a small gap exactly between the last
	// observed hour and the first forecast hour — computed from the rows
	// themselves (not hardcoded), so the gap moves forward on its own as
	// more of the day becomes observed between rebuilds. No gap at all if
	// every hour (or no hour) is observed, since there's no boundary to mark.
	let firstForecastIndex = $derived(rows.findIndex((r) => !r.observed));
	let hasBoundary = $derived(firstForecastIndex > 0 && firstForecastIndex < rows.length);
	let boundary = $derived(firstForecastIndex - 0.5);

	// This plot's own y scale, worked out the same way svelteplot works out
	// its internal linear scale (range span ÷ domain span): drawable height
	// (plotHeight minus the margins) over the domain's span. reverse:true on
	// the Plot's y scale flips *direction*, not this magnitude, and the gap
	// below is a symmetric offset either side of the boundary, so the
	// reversal doesn't need special-casing here. Both inputs are constant
	// for this component, so this only has to be worked out once, not
	// measured live — but it has to go through this, not a guessed domain
	// offset, or the gap/marker size would drift if plotHeight, the margins,
	// or hourDomain ever change.
	const PX_PER_HOUR = (plotHeight - MARGIN_TOP - MARGIN_BOTTOM) / (hourDomain[1] - hourDomain[0]);

	const GAP_PX = 10;
	const halfGap = GAP_PX / PX_PER_HOUR / 2;

	let centerLineBefore = $derived.by(() => [
		{ hoursFromStart: -0.5, value: 0 },
		{ hoursFromStart: hasBoundary ? boundary - halfGap : 23.5, value: 0 }
	]);
	let centerLineAfter = $derived.by(() =>
		hasBoundary
			? [
					{ hoursFromStart: boundary + halfGap, value: 0 },
					{ hoursFromStart: 23.5, value: 0 }
				]
			: []
	);

	// Marks "now" in the gap between the two line segments above — a
	// stroke-only circle (no fill) the same width as the centre line, sized
	// (radius = half the gap, in the same pixels the gap itself is measured
	// in) so its border exactly touches both line ends rather than
	// overlapping or leaving a visible seam.
	const noFill = { value: 'none', scale: null };
	let currentHourMarker = $derived.by(() => (hasBoundary ? [{ hoursFromStart: boundary, value: 0 }] : []));

	const topLabel = [{ hoursFromStart: -0.5, value: 0, label: 'Midnight' }];
	const bottomLabel = [{ hoursFromStart: 23.5, value: 0, label: 'Midnight' }];

	// A few hour-of-day landmarks down the left edge, same spot a regular
	// axis would use — separate from the per-bar mm labels, which sit next
	// to each bar's own tip instead of at a fixed x position.
	const hourTicks = [6, 9, 12, 15, 18];
	const hourTickLabels = new Map([
		[6, '6am'],
		[9, '9am'],
		[12, 'noon'],
		[15, '3pm'],
		[18, '6pm']
	]);
	const hourTickFormat = (h) => hourTickLabels.get(h) ?? '';
</script>

<div class="rain-bars">
	<Plot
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
			fontFamily="Open Sans, sans-serif"
			tickFontSize="0.6875em"
		/>

		<Line data={centerLineBefore} x="value" y="hoursFromStart" stroke={white} strokeWidth={2} />
		{#if centerLineAfter.length}
			<Line data={centerLineAfter} x="value" y="hoursFromStart" stroke={white} strokeWidth={2} />
		{/if}
		{#if currentHourMarker.length}
			<Dot
				data={currentHourMarker}
				x="value"
				y="hoursFromStart"
				r={GAP_PX / 2}
				stroke={white}
				fill={noFill}
				strokeWidth={2}
			/>
		{/if}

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
			fontFamily="Open Sans, sans-serif"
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
			fontFamily="Open Sans, sans-serif"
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
			fontFamily="Open Sans, sans-serif"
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
			fontFamily="Open Sans, sans-serif"
			fontSize="0.875em"
		/>
	</Plot>
</div>

<style>
	.rain-bars {
		margin-top: 10px;
		margin-bottom: 10px;
	}
</style>
