<script>
	import { Plot, Line, setPlotDefaults } from 'svelteplot';

	let {
		dismissals,
		whiteColor = 'white',
		oldColor = '#ffe263',
		redColor = '#F3AAAA',
		opacity = 0.45
	} = $props();

	// No client JS runs on this site (see +layout.ts), so this is the chart's
	// permanent internal drawing width — svelteplot never re-measures its
	// real container and snaps to it after load. 330 is just a representative
	// mobile width for the internal proportions (text/stroke sizing); the
	// actual on-screen size comes from the CSS below (width:100% on the svg),
	// which fits whatever the real embed gives it on any device.
	const PLOT_WIDTH = 330;
	setPlotDefaults({ initialWidth: PLOT_WIDTH });

	// svelteplot treats a plain color string as a data field to run through
	// its color scale, not a literal CSS color — see ShotMap.svelte for the
	// same trick. Only the boundary/pitch lines go through svelteplot's Plot
	// marks, so this is the only color that still needs it — see the catch
	// markers below for why those are hand-drawn SVG instead.
	const white = $derived({ value: whiteColor, scale: null });

	// This chart's own coordinate system: wagon_x/wagon_y in the source data
	// are ESPNcricinfo's wagon wheel grid, with the batsman standing at the
	// centre and each shot's distance from them normalised to wagon_distance
	// (0-1 of the boundary). Fitting wagon_x/y against wagon_angle/distance
	// (least squares, done once while building this chart) gives this grid's
	// centre and boundary radius in its own units.
	const CENTER_X = 183;
	const CENTER_Y = 175;
	const BOUNDARY_RADIUS = 175;
	const DOMAIN_PADDING = 20;

	const fieldDomain = (center) => [
		center - BOUNDARY_RADIUS - DOMAIN_PADDING,
		center + BOUNDARY_RADIUS + DOMAIN_PADDING
	];

	// The boundary rope, drawn as a circle of line segments (same approach
	// as the free throw/three point arcs in ShotMap.svelte).
	const boundary = [];
	for (let deg = 0; deg <= 360; deg += 4) {
		const rad = (deg * Math.PI) / 180;
		boundary.push({
			x: CENTER_X + Math.sin(rad) * BOUNDARY_RADIUS,
			y: CENTER_Y - Math.cos(rad) * BOUNDARY_RADIUS
		});
	}

	// The pitch: a 22-yard strip running from the batsman, at the circle's
	// centre, up toward the bowler's end — "up" because wagon_angle's zero
	// point (straight back past the bowler) fits to smaller wagon_y, and the
	// y scale below is reversed so smaller values draw higher on the chart.
	const PITCH_LENGTH = 45;
	const PITCH_HALF_WIDTH = 4;
	const pitch = [
		{ x: CENTER_X - PITCH_HALF_WIDTH, y: CENTER_Y },
		{ x: CENTER_X - PITCH_HALF_WIDTH, y: CENTER_Y - PITCH_LENGTH },
		{ x: CENTER_X + PITCH_HALF_WIDTH, y: CENTER_Y - PITCH_LENGTH },
		{ x: CENTER_X + PITCH_HALF_WIDTH, y: CENTER_Y },
		{ x: CENTER_X - PITCH_HALF_WIDTH, y: CENTER_Y }
	];

	// The catch markers are plain hand-drawn SVG, not svelteplot's <Dot>,
	// because this animation needs a distinct, per-catch animation-delay —
	// svelteplot has no way to pass through an arbitrary per-point CSS
	// value like that. Converting data coordinates to pixels ourselves is
	// the same linear map the Plot below uses for its own x/y scales (same
	// domain, same width, no margin), so the two layers line up exactly.
	const FIELD_SPAN = 2 * (BOUNDARY_RADIUS + DOMAIN_PADDING);
	function toPixelX(dataX) {
		return ((dataX - fieldDomain(CENTER_X)[0]) / FIELD_SPAN) * PLOT_WIDTH;
	}
	function toPixelY(dataY) {
		return ((dataY - fieldDomain(CENTER_Y)[0]) / FIELD_SPAN) * PLOT_WIDTH;
	}

	// Linear interpolation between two "#rrggbb" colors, t from 0 (a) to 1 (b).
	function lerpColor(a, b, t) {
		const ar = parseInt(a.slice(1, 3), 16);
		const ag = parseInt(a.slice(3, 5), 16);
		const ab = parseInt(a.slice(5, 7), 16);
		const br = parseInt(b.slice(1, 3), 16);
		const bg = parseInt(b.slice(3, 5), 16);
		const bb = parseInt(b.slice(5, 7), 16);
		const r = Math.round(ar + (br - ar) * t);
		const g = Math.round(ag + (bg - ag) * t);
		const bch = Math.round(ab + (bb - ab) * t);
		return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bch.toString(16).padStart(2, '0')}`;
	}

	const MARK_SIZE = 7.5;
	const MARK_STROKE_WIDTH = 1.6;
	const MARK_BORDER_WIDTH = 2;

	// How long it takes to reveal every catch in order, how long the full
	// wheel then holds before the next loop, and the × mark's own quick
	// fade-in — all in seconds, all one place to retune the pacing.
	const BUILD_SECONDS = 8;
	const HOLD_SECONDS = 5;
	const FADE_SECONDS = 0.3;
	const CYCLE_SECONDS = BUILD_SECONDS + HOLD_SECONDS;

	// Dismissals without ball-tracking data have no wagon_x/wagon_y to plot.
	// Sorting chronologically (oldest first) drives both the reveal order
	// and the colour scale below.
	let sortedCatches = $derived(
		dismissals
			.filter((d) => d.wagon_x !== null && d.wagon_y !== null)
			.sort((a, b) => a.start_date.localeCompare(b.start_date))
	);

	let marks = $derived(
		sortedCatches.map((d, i) => {
			const t = sortedCatches.length > 1 ? i / (sortedCatches.length - 1) : 0;
			return {
				x: toPixelX(d.wagon_x),
				y: toPixelY(d.wagon_y),
				color: lerpColor(oldColor, redColor, t),
				revealPercent: (t * BUILD_SECONDS * 100) / CYCLE_SECONDS
			};
		})
	);

	// One @keyframes per catch, since each needs its own reveal point in the
	// cycle — a single shared keyframe can't do that (CSS keyframe
	// percentages can't be driven by a custom property). Built here, once
	// per render, as plain CSS text and injected via {@html} below: Svelte's
	// own <style> block only accepts static CSS, not values from props/data.
	// Every mark completes the same cycle at the same instant (rather than
	// looping on its own schedule from whenever it first appeared), so the
	// whole wheel clears back to empty together at the start of each loop.
	let revealCss = $derived(
		marks
			.map(
				(mark, i) => `
.wagon-reveal-${i} {
	animation: wagon-reveal-${i} ${CYCLE_SECONDS}s linear infinite;
}
@keyframes wagon-reveal-${i} {
	0% { opacity: 0; }
	${mark.revealPercent}% { opacity: 0; }
	${mark.revealPercent + (FADE_SECONDS * 100) / CYCLE_SECONDS}% { opacity: ${opacity}; }
	100% { opacity: ${opacity}; }
}`
			)
			.join('\n')
	);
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

<div class="wagon-wheel">
	<Plot
		width={PLOT_WIDTH}
		height={PLOT_WIDTH}
		aspectRatio={1}
		axes={false}
		grid={false}
		frame={false}
		margin={0}
		x={{ domain: fieldDomain(CENTER_X) }}
		y={{ domain: fieldDomain(CENTER_Y), reverse: true }}
	>
		<Line data={boundary} x="x" y="y" stroke={white} />
		<Line data={pitch} x="x" y="y" stroke={white} />
	</Plot>

	<!-- The × symbol is two crossing strokes with no fillable area (checked
	     its rendered path data), so a "border" round it isn't a stroke round
	     a fill — it's a second, slightly wider black × drawn underneath,
	     showing as a thin black edge around the coloured one on top. -->
	<svg class="catches" viewBox="0 0 {PLOT_WIDTH} {PLOT_WIDTH}">
		{#each marks as mark, i}
			<g class="wagon-reveal-{i}">
				<path
					d="M{mark.x - MARK_SIZE},{mark.y - MARK_SIZE}L{mark.x + MARK_SIZE},{mark.y +
						MARK_SIZE}M{mark.x - MARK_SIZE},{mark.y + MARK_SIZE}L{mark.x +
						MARK_SIZE},{mark.y - MARK_SIZE}"
					fill="none"
					stroke="black"
					stroke-width={MARK_BORDER_WIDTH}
				/>
				<path
					d="M{mark.x - MARK_SIZE},{mark.y - MARK_SIZE}L{mark.x + MARK_SIZE},{mark.y +
						MARK_SIZE}M{mark.x - MARK_SIZE},{mark.y + MARK_SIZE}L{mark.x +
						MARK_SIZE},{mark.y - MARK_SIZE}"
					fill="none"
					stroke={mark.color}
					stroke-width={MARK_STROKE_WIDTH}
				/>
			</g>
		{/each}
	</svg>
</div>

{@html `<style>${revealCss}</style>`}

<style>
	.wagon-wheel {
		position: relative;
		font-family: 'Open Sans', sans-serif;
		margin-top: 10px;
		margin-bottom: 10px;
	}

	/* Scales the fixed-viewBox SVGs (see PLOT_WIDTH above) to fill whatever
	   width the real embed gives it, on any device, with no JS. height:auto
	   keeps the drawing's proportions, since both SVGs still have a viewBox. */
	.wagon-wheel :global(svg) {
		width: 100%;
		height: auto;
		display: block;
	}

	/* Stacked exactly on top of the Plot's own SVG — both share the same
	   viewBox and the same width:100%/height:auto sizing above, so they
	   scale together at any embed width. */
	.catches {
		position: absolute;
		inset: 0;
	}

	.catches g {
		opacity: 0;
	}
</style>
