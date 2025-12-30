from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional, Tuple

from ..models.schemas import Ballot, Player, Session
from ..settings import BALLOTS_DIR, PLAYERS_PATH, RESULTS_DIR, SESSIONS_PATH
from ..utils.fileio import read_json, write_json

DEFAULT_PLAYERS = [
    {"id": "p01", "name": "Hakan"},
    {"id": "p02", "name": "BatuG"},
    {"id": "p03", "name": "BatuD"},
    {"id": "p04", "name": "Deniz"},
    {"id": "p05", "name": "MertE"},
    {"id": "p06", "name": "MertT"},
    {"id": "p07", "name": "Ufuk"},
    {"id": "p08", "name": "O\u011fuzhan"},
    {"id": "p09", "name": "\u00d6merT"},
    {"id": "p10", "name": "\u00d6mer\u00c7"},
    {"id": "p11", "name": "Burak"},
    {"id": "p12", "name": "Serdar"},
    {"id": "p13", "name": "Kaan"},
    {"id": "p14", "name": "Salih"},
    {"id": "p15", "name": "Sarp"},
    {"id": "p16", "name": "Harun"},
    {"id": "p17", "name": "Taylan"},
]


def ensure_storage() -> None:
    for directory in [BALLOTS_DIR, RESULTS_DIR]:
        directory.mkdir(parents=True, exist_ok=True)
    if not PLAYERS_PATH.exists():
        write_json(PLAYERS_PATH, DEFAULT_PLAYERS)
    else:
        data = read_json(PLAYERS_PATH, default=[])
        if not data:
            write_json(PLAYERS_PATH, DEFAULT_PLAYERS)
    if not SESSIONS_PATH.exists():
        write_json(SESSIONS_PATH, [])


def load_players() -> List[Player]:
    data = read_json(PLAYERS_PATH, default=[])
    return [Player(**item) for item in data]


def save_players(players: List[Player]) -> None:
    write_json(PLAYERS_PATH, [player.model_dump() for player in players])


def add_player(name: str) -> Player:
    players = load_players()
    new_id = _next_id([player.id for player in players], prefix="p", width=2)
    player = Player(id=new_id, name=name)
    players.append(player)
    save_players(players)
    return player


def load_sessions() -> List[Session]:
    data = read_json(SESSIONS_PATH, default=[])
    return [Session(**item) for item in data]


def save_sessions(sessions: List[Session]) -> None:
    write_json(SESSIONS_PATH, [session.model_dump() for session in sessions])


def create_session() -> Session:
    sessions = load_sessions()
    new_id = _next_id([session.id for session in sessions], prefix="s", width=3)
    created_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    session = Session(id=new_id, type="initial", status="open", created_at=created_at)
    sessions.append(session)
    save_sessions(sessions)
    return session


def get_session(session_id: str) -> Optional[Session]:
    for session in load_sessions():
        if session.id == session_id:
            return session
    return None


def save_ballot(ballot: Ballot) -> None:
    session_dir = BALLOTS_DIR / ballot.session_id
    session_dir.mkdir(parents=True, exist_ok=True)
    ballot_path = session_dir / f"{ballot.voter_id}__{ballot.skill}.json"
    write_json(ballot_path, ballot.model_dump())


def list_ballot_keys(session_id: str) -> List[Tuple[str, str]]:
    session_dir = BALLOTS_DIR / session_id
    if not session_dir.exists():
        return []
    keys: List[Tuple[str, str]] = []
    for path in session_dir.glob("*.json"):
        stem = path.stem
        if "__" not in stem:
            continue
        voter_id, skill = stem.split("__", 1)
        keys.append((voter_id, skill))
    return keys


def load_ballots(session_id: str) -> List[Ballot]:
    session_dir = BALLOTS_DIR / session_id
    if not session_dir.exists():
        return []
    ballots: List[Ballot] = []
    for path in session_dir.glob("*.json"):
        data = read_json(path, default=None)
        if data is None:
            continue
        ballots.append(Ballot(**data))
    return ballots


def load_results(session_id: str) -> Optional[dict]:
    result_path = RESULTS_DIR / f"{session_id}.json"
    if not result_path.exists():
        return None
    return read_json(result_path, default=None)


def save_results(session_id: str, results: dict) -> None:
    result_path = RESULTS_DIR / f"{session_id}.json"
    write_json(result_path, results)


def _next_id(existing_ids: List[str], prefix: str, width: int) -> str:
    max_num = 0
    for item_id in existing_ids:
        if not item_id.startswith(prefix):
            continue
        suffix = item_id[len(prefix) :]
        if suffix.isdigit():
            max_num = max(max_num, int(suffix))
    return f"{prefix}{str(max_num + 1).zfill(width)}"
