<script>
	// @ts-nocheck -- resolve()/asset() want literal route/asset strings;
	// this page builds them from a plain array instead.
	import { resolve, asset } from '$app/paths';

	const charts = [
		{
			href: '/celtics-pistons-2026-10-20',
			title: 'Celtics at Pistons, 2026-10-20 (shot map)',
			image: 'screenshots/celtics-pistons-2026-10-20.png'
		},
		{
			href: '/melbourne-temp-vs-average-2026-12-24',
			title: 'Melbourne temperature vs average, 2026-12-24 (hourly bars)',
			image: 'screenshots/melbourne-temp-vs-average-2026-12-24.png'
		},
		{
			href: '/melbourne-rain-2026-12-27',
			title: 'Melbourne rain, 2026-12-27 (hourly bars)',
			image: 'screenshots/melbourne-rain-2026-12-27.png'
		}
	];
</script>

<div class="layout">
	<div class="gallery">
		{#each charts as chart}
			<a class="card" href={resolve(chart.href)}>
				<img src={asset(chart.image)} alt={chart.title} loading="lazy" />
				<p class="title">{chart.title}</p>
			</a>
		{/each}
	</div>

	<footer>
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
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 24px;
		padding: 24px;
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

	.title {
		margin: 8px 0 0;
		font-size: 14px;
	}

	footer {
		text-align: center;
		padding: 24px;
	}
</style>
