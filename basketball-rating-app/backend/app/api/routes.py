from datetime import datetime, timezone
import logging

from fastapi import APIRouter, HTTPException

from ..models.schemas import (
    Ballot,
    BallotCreate,
    Player,
    PlayerCreate,
    ProgressResponse,
    Session,
)
from ..services import compute, storage, validation

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/players", response_model=list[Player])
def list_players() -> list[Player]:
    return storage.load_players()


@router.post("/players", response_model=Player)
def create_player(payload: PlayerCreate) -> Player:
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Name is required.")
    return storage.add_player(name)


@router.get("/sessions", response_model=list[Session])
def list_sessions() -> list[Session]:
    return storage.load_sessions()


@router.post("/sessions", response_model=Session)
def create_session() -> Session:
    return storage.create_session()


@router.get("/sessions/{session_id}/progress", response_model=ProgressResponse)
def session_progress(session_id: str) -> dict:
    session = storage.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    players = storage.load_players()
    return validation.build_progress(session_id, players)


@router.post("/sessions/{session_id}/ballots", response_model=dict)
def submit_ballot(session_id: str, payload: BallotCreate) -> dict:
    session = storage.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    players = storage.load_players()
    try:
        validation.validate_ballot_input(payload, players)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    name_map = {player.id: player.name for player in players}
    ballot = Ballot(
        session_id=session_id,
        voter_name=name_map.get(payload.voter_id, payload.voter_id),
        ranking_names=[
            name_map.get(player_id, player_id) for player_id in payload.ranking
        ],
        **payload.model_dump(),
    )
    storage.save_ballot(ballot)
    return {"status": "ok"}


@router.post("/sessions/{session_id}/compute", response_model=dict)
def compute_session(session_id: str) -> dict:
    session = storage.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    players = storage.load_players()
    progress = validation.build_progress(session_id, players)
    if progress["missing"]:
        raise HTTPException(
            status_code=400,
            detail={"message": "Missing ballots.", "missing": progress["missing"]},
        )

    ballots = storage.load_ballots(session_id)
    computed_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    logger.info(
        "Computing results for session %s with %s ballots", session_id, len(ballots)
    )
    results = compute.compute_results(session_id, players, ballots, computed_at)
    storage.save_results(session_id, results)
    return results


@router.get("/sessions/{session_id}/results", response_model=dict)
def get_results(session_id: str) -> dict:
    session = storage.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    results = storage.load_results(session_id)
    if results is None:
        raise HTTPException(status_code=404, detail="Results not found.")
    return results
