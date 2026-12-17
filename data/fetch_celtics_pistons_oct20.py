# Fetches Boston Celtics shot chart data for their 2026-27 season opener
# (away at Detroit, 2026-10-20) and saves it as JSON.
#
# Run with: data/.venv/bin/python data/fetch_celtics_pistons_oct20.py

import json
from nba_api.stats.endpoints import leaguegamefinder
from nba_api.stats.endpoints import shotchartdetail

CELTICS_TEAM_ID = 1610612738
SEASON = "2026-27"
GAME_DATE = "2026-10-20"

# Step 1: find the game id for the Celtics game on this date.
game_finder = leaguegamefinder.LeagueGameFinder(
    team_id_nullable=CELTICS_TEAM_ID,
    season_nullable=SEASON,
    season_type_nullable="Regular Season",
)
games = game_finder.get_data_frames()[0]
game_row = games[games["GAME_DATE"] == GAME_DATE].iloc[0]
game_id = game_row["GAME_ID"]
matchup = game_row["MATCHUP"]
print(f"Found game {game_id}: {matchup} on {GAME_DATE}")

# Step 2: fetch every shot the Celtics took in that game.
shot_chart = shotchartdetail.ShotChartDetail(
    team_id=CELTICS_TEAM_ID,
    player_id=0,
    game_id_nullable=game_id,
    context_measure_simple="FGA",
    season_nullable=SEASON,
    season_type_all_star="Regular Season",
)
shots = shot_chart.get_data_frames()[0]
print(f"Got {len(shots)} shots")

# Step 3: save as JSON in a month-stamped folder.
out_path = "data/2026-10/celtics-at-pistons-2026-10-20-shot-chart.json"
shots.to_json(out_path, orient="records", indent=2)
print(f"Saved to {out_path}")
