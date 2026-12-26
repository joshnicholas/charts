// Fetches today's rain for Melbourne (observed where it's available, forecast
// for the rest of the day) and the forecast chance of rain for each hour,
// straight from the oz_weather_scraper repo (no local data file — this chart
// fetches live, at build time, instead of from a committed data/raw/ file).
//
// - new_data/observations/Melbourne.json is a rolling window of real hourly
//   observations (rain in mm), keyed by a UTC epoch-ms "time".
// - new_data/forecasts/Melbourne.json is the latest forecast run, with rain
//   (mm) and precipitation_probability (%) for the next several days, keyed
//   by a "YYYY-MM-DD HH:MM:SS+00:00" UTC "time" string.
//
// Note: BOM's own fwo/ station feeds (e.g. IDV60901.95936 for Melbourne
// Olympic Park) were tried as a fresher observations source, but BOM's own
// site explicitly blocks automated requests to them ("The Bureau of
// Meteorology website does not support web scraping") — so this sticks with
// oz_weather_scraper, which re-publishes BOM/Open-Meteo data for exactly
// this kind of use.
//
// Everything below is keyed by "YYYY-MM-DD HH" in Melbourne local time, so
// observed and forecast hours line up correctly across the UTC/local switch
// and the daylight-saving change, using Intl's own tz conversion rather than
// a date library.

const MELBOURNE_TZ = 'Australia/Melbourne';
const OBSERVATIONS_URL =
	'https://raw.githubusercontent.com/joshnicholas/oz_weather_scraper/main/new_data/observations/Melbourne.json';
const FORECAST_URL =
	'https://raw.githubusercontent.com/joshnicholas/oz_weather_scraper/main/new_data/forecasts/Melbourne.json';

export async function load({ fetch }) {
	const observations = await (await fetch(OBSERVATIONS_URL)).json();
	const forecast = (await (await fetch(FORECAST_URL)).json()).hourly;

	const keyFormat = new Intl.DateTimeFormat('en-CA', {
		timeZone: MELBOURNE_TZ,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		hourCycle: 'h23'
	});

	const rainByHour = new Map();
	const observedHours = new Set();
	for (const row of observations) {
		const parts = keyFormat.formatToParts(new Date(row.time));
		const key = `${parts.find((p) => p.type === 'year').value}-${parts.find((p) => p.type === 'month').value}-${parts.find((p) => p.type === 'day').value} ${parts.find((p) => p.type === 'hour').value}`;
		rainByHour.set(key, row.rain);
		observedHours.add(key);
	}

	const probabilityByHour = new Map();
	for (const row of forecast) {
		const parts = keyFormat.formatToParts(new Date(row.time.replace(' ', 'T')));
		const key = `${parts.find((p) => p.type === 'year').value}-${parts.find((p) => p.type === 'month').value}-${parts.find((p) => p.type === 'day').value} ${parts.find((p) => p.type === 'hour').value}`;
		if (!rainByHour.has(key)) rainByHour.set(key, row.rain);
		probabilityByHour.set(key, row.precipitation_probability);
	}

	const today = new Intl.DateTimeFormat('en-CA', { timeZone: MELBOURNE_TZ }).format(new Date());

	const rows = [];
	for (let hoursFromStart = 0; hoursFromStart < 24; hoursFromStart++) {
		const key = `${today} ${String(hoursFromStart).padStart(2, '0')}`;
		const observed = observedHours.has(key);
		rows.push({
			hoursFromStart,
			rain: rainByHour.get(key) ?? null,
			probability: observed ? null : (probabilityByHour.get(key) ?? null),
			observed
		});
	}

	return { rows };
}
