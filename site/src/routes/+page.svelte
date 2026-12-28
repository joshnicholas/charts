<script>
	// @ts-nocheck -- resolve()/asset() want literal route/asset strings;
	// this page builds them from a plain array instead.
	import { resolve, asset } from '$app/paths';

	// Same defaults as every chart — see CLAUDE.md's colour conventions.
	const backgroundColor = '#4e6d4f';
	const accentColor = '#ffbb95';

	// Newest first.
	const charts = [
		{
			href: '/steve-smith-wagon-wheel-2026-12-28',
			title: "Steve Smith's catches, 2026-12-28 (wagon wheel)",
			image: 'screenshots/steve-smith-wagon-wheel-2026-12-28.png'
		},
		{
			href: '/melbourne-rain-2026-12-27',
			title: 'Melbourne rain, 2026-12-27 (hourly bars)',
			image: 'screenshots/melbourne-rain-2026-12-27.png'
		},
		{
			href: '/melbourne-temp-vs-average-2026-12-24',
			title: 'Melbourne temperature vs average, 2026-12-24 (hourly bars)',
			image: 'screenshots/melbourne-temp-vs-average-2026-12-24.png'
		},
		{
			href: '/celtics-pistons-2026-10-20',
			title: 'Celtics at Pistons, 2026-10-20 (shot map)',
			image: 'screenshots/celtics-pistons-2026-10-20.png'
		}
	];
</script>

<div class="layout" style:background={backgroundColor}>
	<div class="gallery" style:--accent-color={accentColor}>
		{#each charts as chart}
			<a class="card" href={resolve(chart.href)}>
				<img src={asset(chart.image)} alt={chart.title} loading="lazy" />
			</a>
		{/each}
	</div>

	<footer style:color={accentColor}>
		<p>By <a href="https://joshnicholas.com" target="_blank" rel="noopener noreferrer">Josh</a></p>
	</footer>
</div>

<style>
	:global(html, body) {
		height: 100%;
		margin: 0;
	}

	.layout {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	.gallery {
		flex: 1;
		max-width: 800px;
		margin: 0 auto;
		box-sizing: border-box;
		display: grid;
		/* minmax(220px, 1fr) inside an 800px-wide container (752px once the
		   24px padding on each side is subtracted) naturally tops out at 3
		   columns on desktop, and drops to 2 or 1 on narrower screens, rather
		   than a flat `repeat(3, 1fr)` that wouldn't shrink. */
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 24px;
		padding: 24px;
	}

	/* Explicit single column on mobile, rather than relying on auto-fit to
	   happen to collapse that far on its own at any given phone width. gap
	   is cut to 11px (5px buffer either side of the 1px divider line below)
	   instead of the desktop 24px, since the line supplies its own spacing. */
	@media (max-width: 600px) {
		.gallery {
			grid-template-columns: 1fr;
			gap: 11px;
		}

		.card {
			position: relative;
		}

		/* Centred in the 11px gap: 5px below this card, then the 1px line,
		   then 5px before the next card starts. Not shown after the last
		   card, or on desktop, where charts sit side by side instead. */
		.card:not(:last-child)::after {
			content: '';
			position: absolute;
			left: 0;
			right: 0;
			bottom: -5px;
			height: 1px;
			background: var(--accent-color);
		}
	}

	.card {
		display: block;
		color: inherit;
		text-decoration: none;
	}

	.card img {
		width: 100%;
		aspect-ratio: 3 / 4;
		object-fit: cover;
		object-position: top;
		display: block;
	}

	footer {
		text-align: center;
		padding: 24px;
	}

	footer a,
	footer a:visited {
		color: inherit;
	}
</style>
