<script>
	import { Plot, Line, AxisY, Text, setPlotDefaults } from 'svelteplot';

	let {
		points,
		backgroundColor = '#4e6d4f',
		redColor = '#F3AAAA',
		blueColor = '#D1D1FF'
	} = $props();

	// svelteplot normally measures its container after mount and resizes
	// to fit — on mobile that's a visible resize right after load (and on
	// browsers where the measurement doesn't fire reliably, the plot is
	// left at its oversized default, causing a horizontal scrollbar). 328 =
	// +page.svelte's .page column (360px) minus its 16px padding per side.
	const PLOT_WIDTH = 328;

	// The width prop below pins the <svg>'s own width attribute, but
	// svelteplot's viewBox (the internal drawing coordinate system) is
	// driven separately by this initialWidth default — without setting it
	// too, everything drawn inside starts scaled for the library's own
	// default width (500) and visibly snaps to the right scale once
	// svelteplot measures the container after mount.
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
	// edges are offset 0.3 hours either side of the hour, so their base has
	// to sit on the average *line*'s interpolated value at that offset,
	// not the hour's own average value, or the outline would poke through
	// the line on sloped stretches.
	const BAR_HALF_WIDTH = 0.3;
	let bars = $derived.by(() =>
		rows.flatMap((r, i) => {
			if (r.actual === r.average) return [];
			const prev = rows[i - 1];
			const next = rows[i + 1];
			const nearValue = prev
				? prev.average * BAR_HALF_WIDTH + r.average * (1 - BAR_HALF_WIDTH)
				: r.average;
			const farValue = next
				? r.average * (1 - BAR_HALF_WIDTH) + next.average * BAR_HALF_WIDTH
				: r.average;
			return [
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart - BAR_HALF_WIDTH, value: nearValue },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart - BAR_HALF_WIDTH, value: r.actual },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart + BAR_HALF_WIDTH, value: r.actual },
				{ barId: r.hoursFromStart, hoursFromStart: r.hoursFromStart + BAR_HALF_WIDTH, value: farValue }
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

	// The single hottest and coldest hours get their actual temperature
	// written next to the tip of the bar.
	let hottestRow = $derived.by(() => rows.reduce((a, b) => (b.actual > a.actual ? b : a), rows[0]));
	let coldestRow = $derived.by(() => rows.reduce((a, b) => (b.actual < a.actual ? b : a), rows[0]));
	let hottestLabel = $derived.by(() =>
		hottestRow ? [{ ...hottestRow, label: `${hottestRow.actual.toFixed(1)}°c` }] : []
	);
	let coldestLabel = $derived.by(() =>
		coldestRow ? [{ ...coldestRow, label: `${coldestRow.actual.toFixed(1)}°c` }] : []
	);

	// Time runs top (Sunday) to bottom (now) — svelteplot's default for a
	// quantitative y scale puts the low domain value at the bottom, so this
	// needs the explicit reverse flag rather than a flipped domain array.
	let timeDomain = $derived.by(() => [0, Math.max(1, rows.length - 1)]);

	// Centre the average line by building the temperature domain around the
	// average's own midpoint, padded out symmetrically by the largest
	// actual-vs-average deviation (so hot and cold bars get equal room).
	let temperatureDomain = $derived.by(() => {
		const averageValues = rows.map((r) => r.average);
		const center = (Math.min(...averageValues) + Math.max(...averageValues)) / 2;
		const maxDeviation = Math.max(...rows.map((r) => Math.abs(r.actual - r.average)));
		const half = maxDeviation + 2;
		return [center - half, center + half];
	});

	let plotHeight = $derived.by(() => Math.max(500, rows.length * 7));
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
		marginLeft={50}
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
			tickFontSize={16}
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
			fontSize={16}
		/>
		<Text
			data={coldestLabel}
			x="actual"
			y="hoursFromStart"
			text="label"
			dx={-6}
			textAnchor="end"
			fill={white}
			fontSize={16}
		/>
	</Plot>
</div>

<style>
	.hourly-temp-bars {
		font-family: 'Open Sans', sans-serif;
		margin-top: 10px;
		margin-bottom: 10px;
	}
</style>
