from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data"

PLAYERS_PATH = DATA_DIR / "players.json"
SESSIONS_PATH = DATA_DIR / "sessions.json"
BALLOTS_DIR = DATA_DIR / "ballots"
RESULTS_DIR = DATA_DIR / "results"
