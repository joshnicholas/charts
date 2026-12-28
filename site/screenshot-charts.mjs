// Screenshots each chart route and saves it to static/screenshots/, for use
// as thumbnails on the gallery home page. Run with `node screenshot-charts.mjs`
// after `npm install` (needs `npx playwright install chromium` once too).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 4322;
const BASE_URL = `http://localhost:${PORT}`;

// Keep this list in sync with the chart list in src/routes/+page.svelte.
const charts = [
	{ slug: 'steve-smith-wagon-wheel-2026-12-28', selector: '.chart-page' },
	{ slug: 'celtics-pistons-2026-10-20', selector: '.shot-map' },
	{ slug: 'melbourne-temp-vs-average-2026-12-24', selector: '.hourly-temp-bars' },
	{ slug: 'melbourne-rain-2026-12-27', selector: '.chart-page' }
];

mkdirSync('static/screenshots', { recursive: true });

console.log('Starting dev server...');
const devServer = spawn('npx', ['vite', 'dev', '--port', String(PORT), '--strictPort'], {
	stdio: 'inherit'
});

for (let i = 0; i < 40; i++) {
	try {
		await fetch(BASE_URL);
		break;
	} catch {
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
}

const browser = await chromium.launch();
for (const { slug, selector } of charts) {
	const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
	await page.goto(`${BASE_URL}/${slug}`);
	await page.waitForSelector(selector);
	await page.locator(selector).screenshot({ path: `static/screenshots/${slug}.png` });
	await page.close();
	console.log(`Screenshotted ${slug}`);
}
await browser.close();
devServer.kill();
