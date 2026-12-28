<script>
	import { Plot, Line, AxisY, Text, setPlotDefaults } from 'svelteplot';

	let {
		points,
		backgroundColor = '#4e6d4f',
		redColor = '#F3AAAA',
		blueColor = '#D1D1FF',
		maxHeight = 800,
		barWidth = 0.3
	} = $props();

	// No client JS runs on this site (see +layout.ts), so this is the chart's
	// permanent, fixed pixel size — not something svelteplot measures and
	// re-snaps to after load, and not something CSS stretches to fit its
	// container either (that was tried and reverted: letting the svg's
	// width track its container, via CSS, also drags its height along with
	// it to preserve the viewBox's aspect ratio — but this chart's height is
	// supposed to stay exactly plotHeight regardless of device width, to
	// match the embedding iframe's own fixed height attribute in lk-blog.
	// PLOT_WIDTH is deliberately narrower than the real embed's full column
	// (which runs up to ~320-360px once the blog's own page padding and
	// ChartPage's padding are subtracted, measured on real phone widths) —
	// it's sized to fit even a narrow ~360px-wide Android screen, so .page
	// just centers whatever's left over on a wider one instead of this
	// overflowing it. MARGIN_LEFT below is likewise mobile-sized.
	const PLOT_WIDTH = 280;
	const MARGIN_LEFT = 50;

	// The width prop below pins the <svg>'s own width attribute, but
	// svelteplot's viewBox (the internal drawing coordinate system) is
	// driven separately by this initialWidth default — without setting it
	// too, everything drawn inside starts scaled for the library's own
	// default width (500) instead.
	setPlotDefaults({ initialWidth: PLOT_WIDTH });

	// svelteplot treats a plain color string as a data field to run through
	// its color scale, not a literal CSS color — see ShotMap.svelte for the
	// same trick.
	const white = { value: 'white', scale: null };
	const red = $derived({ value: redColor, scale: null });
	const blue = $derived({ value: blueColor, scale: null });

	// hoursFromStart is time, plotted on y (not a Date — keeps the scale a
	// plain linear number line, same as the hour-of-day axis in the
	// oz_weather_scraper dashboard this chart is based on). value is
	// temperature, plotted on x.
	let rows = $derived.by(() =>
		points.map((p, i) => ({ ...p, hoursFromStart: i, date: new Date(p.time) }))
	);

	let averageLine = $derived.by(() =>
		rows.map((r) => ({ hoursFromStart: r.hoursFromStart, value: r.average }))
	);

	// Each bar is an open-sided rectangle: out (left or right) the two
	// edges, across the near end, with no edge on the side touching the
	// average line — that side is already drawn by the line itself. The
	// edges are offset barWidth hours either side of the hour, so their base
	// has to sit on the average *line*'s interpolated value at that offset,
	// not the hour's own average value, or the outline would poke through
	// the line on sloped stretches.
	let bars = $derived.by(() =>
		rows.flatMap((r, i) => {
			if (r.actual === r.average) return [];
			const prev = rows[i - 1];
			const next = rows[i + 1];
			const nearValue = prev
				? prev.average * barWidth + r.average * (1 - barWidth)
				: r.average;
			const farValue = next
				? r.average * (1 - barWidth) + next.average * barWidth
				: r.average;
			return [
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart - barWidth, value: nearValue },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart - barWidth, value: r.actual },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart + barWidth, value: r.actual },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart + barWidth, value: farValue }
			];
		})
	);
	let highBars = $derived.by(() => bars.filter((b) => rows[b.barId].actual > rows[b.barId].average));
	let lowBars = $derived.by(() => bars.filter((b) => rows[b.barId].actual < rows[b.barId].average));

	// One tick per local midnight that falls within the data, labelled with
	// the weekday.
	let midnightRows = $derived.by(() => rows.filter((r) => r.date.getHours() === 0));
	let dayTicks = $derived.by(() => midnightRows.map((r) => r.hoursFromStart));
	let dayTickLabels = $derived.by(
		() => new Map(midnightRows.map((r) => [r.hoursFromStart, r.date.toLocaleDateString('en-AU', { weekday: 'short' })]))
	);
	const dayTickFormat = (h) => dayTickLabels.get(h) ?? '';

	// The single hottest hour gets its actual temperature written next to
	// the tip of the bar.
	let hottestRow = $derived.by(() => rows.reduce((a, b) => (b.actual > a.actual ? b : a), rows[0]));
	let hottestLabel = $derived.by(() =>
		hottestRow ? [{ ...hottestRow, label: `${hottestRow.actual.toFixed(1)}°c` }] : []
	);

	// Names the average line itself at both ends, same font/size as the
	// hottest label — above the line's top endpoint, below its bottom
	// endpoint.
	let lineStart = $derived.by(() =>
		rows.length
			? [{ hoursFromStart: rows[0].hoursFromStart, value: rows[0].average, label: 'Mean hourly temp' }]
			: []
	);
	let lineEnd = $derived.by(() =>
		rows.length
			? [
					{
						hoursFromStart: rows[rows.length - 1].hoursFromStart,
						value: rows[rows.length - 1].average,
						label: 'Mean hourly temp'
					}
				]
			: []
	);

	// Time runs top (Sunday) to bottom (now) — svelteplot's default for a
	// quantitative y scale puts the low domain value at the bottom, so this
	// needs the explicit reverse flag rather than a flipped domain array.
	//
	// Y_DOMAIN_PAD exists for the same reason the x domain needs special
	// handling above: the data's first and last hours sit exactly at the y
	// domain's own edges, which is exactly where svelteplot's "Mean hourly
	// temp" label at each end would otherwise get clipped off the top/bottom
	// of the chart (confirmed by testing — margin isn't a usable lever here
	// either, since marginTop/marginBottom shift the whole drawing together
	// rather than reserving independent room at each end). Padding the
	// domain a little past the real first/last hour on both ends gives both
	// labels room, without needing per-end asymmetry the way x's hot/cold
	// labels did (both ends need about the same amount of room here).
	const Y_DOMAIN_PAD = 16;
	let timeDomain = $derived.by(() => [-Y_DOMAIN_PAD, Math.max(1, rows.length - 1) + Y_DOMAIN_PAD]);

	// Centre the average line by building the temperature domain around the
	// average's own midpoint. The cold side is padded tightly (the coldest
	// actual value's own distance from center, plus 2 degrees of breathing
	// room) — that's all it needs.
	//
	// The hot side needs more than that, for a reason that has nothing to do
	// with this chart's own data: svelteplot's x scale maps a value to
	// MARGIN_LEFT + (value - domain[0]) / (domain[1] - domain[0]) * PLOT_WIDTH
	// — using the plot's *full* width there, not width-minus-margins, so
	// marginRight reserves no actual room on screen. A value sitting right at
	// the domain's own upper edge always lands at exactly
	// MARGIN_LEFT + PLOT_WIDTH, i.e. off the right edge of the chart by
	// MARGIN_LEFT pixels, no matter what marginRight is set to (confirmed by
	// reading svelteplot's own Plot.svelte: the margin-adjusted plotWidth it
	// computes is used for other things, like the auto-height calculation,
	// but never passed into the actual scale it hands to marks). So instead
	// of padding the domain by a fixed amount on the hot side, this solves
	// the same formula for domain[1]: given where the hottest actual value
	// needs to land on screen (HOTTEST_LABEL_RESERVE px of room for its own
	// label, working back from the right edge), what upper domain bound
	// produces that? That keeps the hot label on screen without also
	// stretching the cold side's bars smaller to compensate for a problem
	// that's only on the hot side.
	const HOTTEST_LABEL_RESERVE = 60;
	let temperatureDomain = $derived.by(() => {
		const averageValues = rows.map((r) => r.average);
		const center = (Math.min(...averageValues) + Math.max(...averageValues)) / 2;
		const coldestDistance = Math.max(0, ...rows.map((r) => center - r.actual));
		const domain0 = center - (coldestDistance + 2);
		const hottestActual = center + Math.max(0, ...rows.map((r) => r.actual - center));
		const targetPosition = PLOT_WIDTH - HOTTEST_LABEL_RESERVE;
		const domain1 = domain0 + ((hottestActual - domain0) * PLOT_WIDTH) / (targetPosition - MARGIN_LEFT);
		return [domain0, domain1];
	});

	// maxHeight caps only the plot itself (the <Plot> below), not the
	// heading/notes/sources text ChartPage wraps it in — those are the
	// route's own content, outside this component, sized by their own text.
	let plotHeight = $derived.by(() => Math.min(maxHeight, Math.max(500, rows.length * 7)));
</script>

<!-- Every chart in this repo uses Open Sans — see CLAUDE.md. -->
<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<div class="hourly-temp-bars" style:background={backgroundColor}>
	<Plot
		width={PLOT_WIDTH}
		height={plotHeight}
		axes={false}
		marginLeft={MARGIN_LEFT}
		marginRight={60}
		marginTop={10}
		marginBottom={10}
		x={{ domain: temperatureDomain }}
		y={{ domain: timeDomain, reverse: true }}
	>
		<AxisY
			ticks={dayTicks}
			tickFormat={dayTickFormat}
			title={false}
			stroke={white}
			fill={white}
			tickFontSize="0.75em"
		/>

		<Line data={highBars} x="value" y="hoursFromStart" z="barId" stroke={red} fill={red} strokeWidth={1.5} />
		<Line data={lowBars} x="value" y="hoursFromStart" z="barId" stroke={blue} fill={blue} strokeWidth={1.5} />
		<Line data={averageLine} x="value" y="hoursFromStart" stroke={white} strokeWidth={2} opacity={0.8} />

		<Text
			data={hottestLabel}
			x="actual"
			y="hoursFromStart"
			text="label"
			dx={6}
			textAnchor="start"
			fill={white}
			fontSize="0.75em"
		/>

		<Text
			data={lineStart}
			x="value"
			y="hoursFromStart"
			text="label"
			dy={-20}
			textAnchor="middle"
			fill={white}
			fontSize="0.75em"
		/>
		<Text
			data={lineEnd}
			x="value"
			y="hoursFromStart"
			text="label"
			dy={20}
			textAnchor="middle"
			fill={white}
			fontSize="0.75em"
		/>
	</Plot>
</div>

<style>
	.hourly-temp-bars {
		font-family: 'Open Sans', sans-serif;
		margin-top: 10px;
		margin-bottom: 10px;
	}

	/* Fixed pixel size (see PLOT_WIDTH/plotHeight above), centered in
	   whatever width +page.svelte's .page column actually is — not scaled
	   to fill it. Scaling via CSS (width:100%, height:auto) was tried and
	   reverted: it drags the svg's height along with its width to keep the
	   viewBox's aspect ratio, but this chart's height needs to stay fixed
	   regardless of device width, to match the embedding iframe's own fixed
	   height attribute in lk-blog. */
	.hourly-temp-bars :global(svg) {
		display: block;
		margin: 0 auto;
	}
</style>
