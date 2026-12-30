// Measures a chart page's "furniture" height — everything ChartPage.svelte
// wraps the chart in (heading, subheading, legend, notes, sources) — at the
// real blog embed's width, with the Open Sans webfont actually loaded
// first. See "Measuring a chart's embed height" in CLAUDE.md for why this
// is the one way to do this, and how to turn the printed number into an
// iframe height. Usage: node measure-furniture.mjs <route-slug>
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const PORT = 4331;
const BASE_URL = `http://localhost:${PORT}`;
const route = process.argv[2];
if (!route) {
	console.error('Usage: node measure-furniture.mjs <route-slug>');
	process.exit(1);
}

const devServer = spawn('npx', ['vite', 'dev', '--port', String(PORT), '--strictPort'], {
	stdio: 'inherit'
});
for (let i = 0; i < 40; i++) {
	try {
		await fetch(BASE_URL);
		break;
	} catch {
		await new Promise((r) => setTimeout(r, 500));
	}
}

const browser = await chromium.launch();
// 420px matches lk-blog's real embed column (width:100% up to max-width:420px).
const page = await browser.newPage({ viewport: { width: 420, height: 1200 } });
await page.goto(`${BASE_URL}/${route}`);
// Open Sans loads with &display=swap, so text is first laid out in a
// fallback font and then reflows once the real font arrives — measuring
// before that happens is exactly how the last embed height ended up a few
// pixels short. document.fonts.ready resolves only once every requested
// font (Open Sans included) has actually finished loading.
await page.evaluate(() => document.fonts.ready);

const furniture = await page.evaluate(() => {
	const chartPage = document.querySelector('.chart-page');
	if (!chartPage) return { top: 0, bottom: 0, total: 0, hasChartPage: false };

	// ChartPage.svelte's own fixed template order: heading, subheading,
	// legend, THE CHART, x/y-axis labels, notes, sources. Furniture is
	// whichever of these elements the page actually used, before and after
	// the chart itself — the chart's own root element is never selected
	// directly, so this works for any chart without per-chart changes.
	const topSelectors = ['h1', '.subhead', '.legend'];
	const bottomSelectors = ['.x-axis-label', '.y-axis-label', '.notes', '.sources'];

	const pageRect = chartPage.getBoundingClientRect();

	let topFurnitureBottom = pageRect.top;
	for (const sel of topSelectors) {
		const el = chartPage.querySelector(sel);
		if (el) topFurnitureBottom = Math.max(topFurnitureBottom, el.getBoundingClientRect().bottom);
	}

	let bottomFurnitureTop = pageRect.bottom;
	for (const sel of bottomSelectors) {
		const el = chartPage.querySelector(sel);
		if (el) bottomFurnitureTop = Math.min(bottomFurnitureTop, el.getBoundingClientRect().top);
	}

	const top = topFurnitureBottom - pageRect.top;
	const bottom = pageRect.bottom - bottomFurnitureTop;
	return { top, bottom, total: top + bottom, hasChartPage: true };
});

if (!furniture.hasChartPage) {
	console.log(`/${route} doesn't use ChartPage.svelte — furniture height is 0.`);
} else {
	console.log(`Furniture above the chart: ${furniture.top.toFixed(1)}px`);
	console.log(`Furniture below the chart: ${furniture.bottom.toFixed(1)}px`);
	console.log(`Total furniture: ${furniture.total.toFixed(1)}px`);
}
console.log('Embed height = furniture total + this chart\'s maxHeight prop + an 8px buffer.');

await browser.close();
devServer.kill();
