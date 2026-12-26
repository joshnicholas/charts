# Fetches today's rain for Melbourne (observed where it's available, forecast
# for the rest of the day) and the forecast chance of rain, for each hour from
# 6am to 6pm, and saves it as JSON — replaces the chart's old live fetch
# (site/src/routes/melbourne-rain-2026-12-27/+page.js) so the chart stops
# pulling fresh data every time the site rebuilds.
#
# Source data comes from the oz_weather_scraper repo
# (https://github.com/joshnicholas/oz_weather_scraper):
# - new_data/observations/Melbourne.json is a rolling window of real hourly
#   observations (rain in mm), keyed by a UTC epoch-ms "time".
# - new_data/forecasts/Melbourne.json is the latest forecast run, with rain
#   (mm) and precipitation_probability (%) for the next several days, keyed
#   by a "YYYY-MM-DD HH:MM:SS+00:00" UTC "time" string.
#
# Everything below is keyed by "YYYY-MM-DD HH" in Melbourne local time, so
# observed and forecast hours line up correctly across the UTC/local switch
# and the daylight-saving change.
#
# Run with: data/.venv/bin/python data/20261227-fetch_melbourne_rain.py

import json
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

MELBOURNE_TZ = ZoneInfo("Australia/Melbourne")
OBSERVATIONS_URL = "https://raw.githubusercontent.com/joshnicholas/oz_weather_scraper/main/new_data/observations/Melbourne.json"
FORECAST_URL = "https://raw.githubusercontent.com/joshnicholas/oz_weather_scraper/main/new_data/forecasts/Melbourne.json"

observations = requests.get(OBSERVATIONS_URL, timeout=30).json()
forecast = requests.get(FORECAST_URL, timeout=30).json()["hourly"]

rain_by_hour = {}
observed_hours = set()
for row in observations:
    local_time = datetime.fromtimestamp(row["time"] / 1000, tz=timezone.utc).astimezone(MELBOURNE_TZ)
    key = local_time.strftime("%Y-%m-%d %H")
    rain_by_hour[key] = row["rain"]
    observed_hours.add(key)

forecast_rain_by_hour = {}
probability_by_hour = {}
for row in forecast:
    utc_time = datetime.strptime(row["time"], "%Y-%m-%d %H:%M:%S%z")
    local_time = utc_time.astimezone(MELBOURNE_TZ)
    key = local_time.strftime("%Y-%m-%d %H")
    forecast_rain_by_hour[key] = row["rain"]
    probability_by_hour[key] = row["precipitation_probability"]

now = datetime.now(MELBOURNE_TZ)
today = now.strftime("%Y-%m-%d")

rows = []
for hours_from_start in range(6, 19):  # 6am to 6pm inclusive
    key = f"{today} {hours_from_start:02d}"
    observed = key in observed_hours
    rain = rain_by_hour.get(key) if observed else forecast_rain_by_hour.get(key)
    rows.append({
        "hoursFromStart": hours_from_start,
        "rain": round(rain, 1) if rain is not None else None,
        "probability": None if observed else probability_by_hour.get(key),
        "observed": observed,
    })

# e.g. "9am 27/12/26" — matches the chart's own hourly (not minute-level)
# resolution, and the "Last updated" line in melbourne-rain-2026-12-27's
# +page.svelte, so re-running this script is the only thing that ever needs
# to change that line.
fetched_at = f"{now.strftime('%-I%p').lower()} {now.strftime('%d/%m/%y')}"

out_dir = Path("data/raw")
out_dir.mkdir(parents=True, exist_ok=True)
out_path = out_dir / "20261227-melbourne-rain.json"
with open(out_path, "w") as f:
    json.dump({"fetchedAt": fetched_at, "rows": rows}, f, indent=2)
print(f"Saved {len(rows)} hourly rows to {out_path}, fetched at {fetched_at}")
