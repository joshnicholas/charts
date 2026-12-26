<script>
	import { Plot, Line, Dot, Text } from 'svelteplot';

	let { shots } = $props();

	// All the coordinates below are in the same units as the shot data:
	// tenths of a foot, with the hoop at x=0, y=0, and the baseline at
	// y=-47.5. These are the standard numbers used to draw an NBA
	// half-court diagram (see e.g. Savvas Tjortjoglou's widely-used
	// draw_court() function, which this is based on).

	const halfCourtBoundary = [
		{ x: -250, y: -47.5 },
		{ x: 250, y: -47.5 },
		{ x: 250, y: 422.5 },
		{ x: -250, y: 422.5 },
		{ x: -250, y: -47.5 }
	];

	const lane = [
		{ x: -80, y: -47.5 },
		{ x: 80, y: -47.5 },
		{ x: 80, y: 142.5 },
		{ x: -80, y: 142.5 },
		{ x: -80, y: -47.5 }
	];

	const backboard = [
		{ x: -30, y: -7.5 },
		{ x: 30, y: -7.5 }
	];

	const threePointSidelineLeft = [
		{ x: -220, y: -47.5 },
		{ x: -220, y: 92.5 }
	];

	const threePointSidelineRight = [
		{ x: 220, y: -47.5 },
		{ x: 220, y: 92.5 }
	];

	// The hoop itself, drawn as a small circle (radius 7.5, centered on
	// the origin).
	const rim = [];
	for (let deg = 0; deg <= 360; deg += 10) {
		const rad = (deg * Math.PI) / 180;
		rim.push({ x: Math.cos(rad) * 7.5, y: Math.sin(rad) * 7.5 });
	}

	// The semicircle marking the restricted area in front of the hoop
	// (radius 40, centered on the origin, top half only).
	const restrictedArea = [];
	for (let deg = 0; deg <= 180; deg += 6) {
		const rad = (deg * Math.PI) / 180;
		restrictedArea.push({ x: Math.cos(rad) * 40, y: Math.sin(rad) * 40 });
	}

	// The free throw circle (radius 60, centered 142.5 up from the hoop).
	const freeThrowCircle = [];
	for (let deg = 0; deg <= 360; deg += 6) {
		const rad = (deg * Math.PI) / 180;
		freeThrowCircle.push({ x: Math.sin(rad) * 60, y: 142.5 + Math.cos(rad) * 60 });
	}

	// The three point arc (radius 237.5, centered on the origin, running
	// from one sideline to the other).
	const threePointArc = [];
	for (let deg = 22; deg <= 158; deg += 2) {
		const rad = (deg * Math.PI) / 180;
		threePointArc.push({ x: Math.cos(rad) * 237.5, y: Math.sin(rad) * 237.5 });
	}

	// The half-court circle, centered on the half-court line (radius 60),
	// bottom half only so it doesn't spill into the other half of the
	// court.
	const centerCircle = [];
	for (let deg = 180; deg <= 360; deg += 6) {
		const rad = (deg * Math.PI) / 180;
		centerCircle.push({ x: Math.cos(rad) * 60, y: 422.5 + Math.sin(rad) * 60 });
	}

	// svelteplot treats a plain "black" string as a data field/category to
	// run through its color scale, not as a literal CSS color. Passing
	// { value: ..., scale: null } is svelteplot's documented way to bypass
	// that and force the literal color.
	const black = { value: 'black', scale: null };
	const noFill = { value: 'none', scale: null };

	let selectedPlayer = $state('All');

	// Only the fourth quarter.
	const fourthQuarterShots = shots.filter((shot) => shot.PERIOD === 4);

	let players = $derived([...new Set(fourthQuarterShots.map((shot) => shot.PLAYER_NAME))].sort());

	let filteredShots = $derived(
		fourthQuarterShots.filter(
			(shot) => selectedPlayer === 'All' || shot.PLAYER_NAME === selectedPlayer
		)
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

<div class="filters">
	<label>
		Player
		<select bind:value={selectedPlayer}>
			<option value="All">All</option>
			{#each players as player}
				<option value={player}>{player}</option>
			{/each}
		</select>
	</label>
</div>

<div class="shot-map" style="--svelteplot-bg: transparent">
	<Plot
		x={{ domain: [-250, 250] }}
		y={{ domain: [-47.5, 422.5] }}
		aspectRatio={1}
		axes={false}
		grid={false}
		frame={false}
		margin={0}
	>
		<Line data={halfCourtBoundary} x="x" y="y" stroke={black} />
		<Line data={lane} x="x" y="y" stroke={black} />
		<Line data={backboard} x="x" y="y" stroke={black} />
		<Line data={threePointSidelineLeft} x="x" y="y" stroke={black} />
		<Line data={threePointSidelineRight} x="x" y="y" stroke={black} />
		<Line data={rim} x="x" y="y" stroke={black} />
		<Line data={restrictedArea} x="x" y="y" stroke={black} />
		<Line data={freeThrowCircle} x="x" y="y" stroke={black} />
		<Line data={threePointArc} x="x" y="y" stroke={black} />
		<Line data={centerCircle} x="x" y="y" stroke={black} />

		<Dot data={filteredShots} x="LOC_X" y="LOC_Y" r={5} stroke={black} fill={noFill} strokeWidth={1.5} />
		<Text
			data={filteredShots}
			x="LOC_X"
			y="LOC_Y"
			dy={-10}
			text={(shot) => `${shot.MINUTES_REMAINING}:${String(shot.SECONDS_REMAINING).padStart(2, '0')}`}
			fontSize={7}
			fill={black}
		/>
	</Plot>
</div>

<style>
	.shot-map {
		background: transparent;
		font-family: 'Open Sans', sans-serif;
	}

	.filters {
		font-family: 'Open Sans', sans-serif;
		display: flex;
		gap: 1rem;
		margin-bottom: 1rem;
	}
</style>
