from typing import Dict, List

from ..models.schemas import BallotCreate, GAP_LABELS, SKILLS, Player
from ..services import storage


def validate_ballot_input(ballot: BallotCreate, players: List[Player]) -> None:
    player_ids = [player.id for player in players]
    player_set = set(player_ids)

    if ballot.voter_id not in player_set:
        raise ValueError("Voter does not exist.")

    expected_set = player_set - {ballot.voter_id}

    if len(ballot.ranking) != len(expected_set):
        raise ValueError("Ranking must include all other players.")

    if len(set(ballot.ranking)) != len(ballot.ranking):
        raise ValueError("Ranking contains duplicate players.")

    if ballot.voter_id in ballot.ranking:
        raise ValueError("Ranking must not include the voter.")

    if set(ballot.ranking) != expected_set:
        raise ValueError("Ranking must include every other player exactly once.")

    if len(ballot.gaps) != max(len(ballot.ranking) - 1, 0):
        raise ValueError("Gaps length must be ranking length minus one.")

    for gap in ballot.gaps:
        if gap not in GAP_LABELS:
            raise ValueError("Invalid gap label.")

    if ballot.skill not in SKILLS:
        raise ValueError("Invalid skill identifier.")


def build_progress(session_id: str, players: List[Player]) -> Dict:
    by_voter: Dict[str, Dict[str, bool]] = {
        player.id: {skill: False for skill in SKILLS} for player in players
    }
    keys = storage.list_ballot_keys(session_id)
    for voter_id, skill in keys:
        if voter_id in by_voter and skill in by_voter[voter_id]:
            by_voter[voter_id][skill] = True

    missing = []
    submitted = 0
    for voter_id, skill_map in by_voter.items():
        for skill, exists in skill_map.items():
            if exists:
                submitted += 1
            else:
                missing.append({"voter_id": voter_id, "skill": skill})

    total_required = len(players) * len(SKILLS)

    return {
        "session_id": session_id,
        "required_skills": SKILLS,
        "by_voter": by_voter,
        "missing": missing,
        "submitted": submitted,
        "total_required": total_required,
    }
