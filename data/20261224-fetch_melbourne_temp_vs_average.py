# Fetches Melbourne's actual hourly temperature from midnight Sunday through
# now, plus the historic average temperature for each hour of the day (for
# this time of year), and saves the combined series as JSON.
#
# Source data comes from the oz_weather_scraper repo
# (https://github.com/joshnicholas/oz_weather_scraper):
# - new_data/observations/archive/<month>.parquet has real observed hourly
#   temperatures, but only up to "yesterday" (UTC).
# - new_data/forecasts/archive/<month>.parquet has forecast hourly
#   temperatures, refreshed hourly, so its rows for the recent past are
#   effectively the most up to date readings available for the gap between
#   "yesterday" and right now.
# - dash/static/cities/Melbourne.json has temperature_2m_avg: the mean
#   temperature for each hour of the day (0-23), computed from all historic
#   observations in the current month, across all years.
#
# Run with: data/.venv/bin/python data/20261224-fetch_melbourne_temp_vs_average.py

import io
import json
from pathlib import Path

import pandas as pd
import requests

CITY = "Melbourne"
REPO_RAW = "https://raw.githubusercontent.com/joshnicholas/oz_weather_scraper/main"
START = pd.Timestamp("2026-12-20 00:00:00", tz="Australia/Melbourne")  # midnight Sunday

obs = pd.read_parquet(io.BytesIO(
    requests.get(f"{REPO_RAW}/new_data/observations/archive/2026-12.parquet", timeout=30).content
))
forecast = pd.read_parquet(io.BytesIO(
    requests.get(f"{REPO_RAW}/new_data/forecasts/archive/2026-12.parquet", timeout=30).content
))

obs = obs[obs["city"] == CITY].copy()
forecast = forecast[forecast["city"] == CITY].copy()
obs["time"] = obs["time"].dt.tz_convert("Australia/Melbourne")
forecast["time"] = forecast["time"].dt.tz_convert("Australia/Melbourne")

now = pd.Timestamp.now(tz="Australia/Melbourne").floor("h")

# Prefer real observations where we have them; fall back to the forecast
# archive's rows (priority 0 beats priority 1) to cover the gap up to now.
obs_window = obs[(obs["time"] >= START) & (obs["time"] <= now)][["time", "temperature_2m"]]
obs_window = obs_window.assign(priority=0)
forecast_window = forecast[(forecast["time"] >= START) & (forecast["time"] <= now)][["time", "temperature_2m"]]
forecast_window = forecast_window.assign(priority=1)

combined = pd.concat([obs_window, forecast_window])
combined = combined.sort_values(["time", "priority"]).drop_duplicates(subset="time", keep="first")
combined = combined.sort_values("time").reset_index(drop=True)

city_json = requests.get(f"{REPO_RAW}/dash/static/cities/{CITY}.json", timeout=30).json()
average_by_hour = {row["hour"]: row["value"] for row in city_json["temperature_2m_avg"]}

records = []
for _, row in combined.iterrows():
    records.append({
        "time": row["time"].isoformat(),
        "actual": round(float(row["temperature_2m"]), 1),
        "average": average_by_hour[row["time"].hour],
    })

out_dir = Path("data/raw")
out_dir.mkdir(parents=True, exist_ok=True)
out_path = out_dir / "20261224-melbourne-temp-vs-average.json"
with open(out_path, "w") as f:
    json.dump(records, f, indent=2)
print(f"Saved {len(records)} hourly points to {out_path}")
