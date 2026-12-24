import { chromium } from 'playwright';
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3 });
const page = await context.newPage();
await page.goto('http://localhost:5173/melbourne-temp-vs-average-2026-12-24', { waitUntil: 'commit' });

const results = [];
const start = Date.now();
while (Date.now() - start < 3000) {
	const rect = await page.evaluate(() => {
		const svg = document.querySelector('svg');
		const pageEl = document.querySelector('.page');
		const r1 = svg ? svg.getBoundingClientRect() : null;
		const r2 = pageEl ? pageEl.getBoundingClientRect() : null;
		return {
			svgWidth: r1 ? r1.width : null,
			svgAttr: svg ? svg.getAttribute('width') : null,
			pageWidth: r2 ? r2.width : null,
			docWidth: document.documentElement.clientWidth,
			scrollWidth: document.documentElement.scrollWidth
		};
	}).catch(() => null);
	results.push({ t: Date.now() - start, ...rect });
	await page.waitForTimeout(100);
}
for (const r of results) console.log(JSON.stringify(r));
await browser.close();
