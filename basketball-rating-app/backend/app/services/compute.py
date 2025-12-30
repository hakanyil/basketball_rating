from collections import defaultdict
from statistics import mean
from typing import Dict, List

from ..models.schemas import Ballot, Player, SKILLS

GAP_WEIGHTS = {
    "EQUAL": 0,
    "BAD": 1,
    "VERY_BAD": 3,
}


def ballot_to_score01(ranking: List[str], gaps: List[str]) -> Dict[str, float]:
    if not ranking:
        return {}

    distances: Dict[str, float] = {ranking[0]: 0.0}
    for index in range(1, len(ranking)):
        gap = gaps[index - 1]
        distances[ranking[index]] = distances[ranking[index - 1]] + GAP_WEIGHTS[gap]

    d_max = max(distances.values())
    if d_max == 0:
        return {player_id: 1.0 for player_id in distances}

    return {
        player_id: (d_max - distance) / d_max
        for player_id, distance in distances.items()
    }


def compute_results(
    session_id: str,
    players: List[Player],
    ballots: List[Ballot],
    computed_at: str,
) -> Dict:
    ballots_by_skill: Dict[str, List[Ballot]] = {skill: [] for skill in SKILLS}
    for ballot in ballots:
        ballots_by_skill[ballot.skill].append(ballot)

    skill_results: Dict[str, Dict[str, Dict[str, float]]] = {}
    skill_ratings: Dict[str, Dict[str, float]] = {}

    for skill, skill_ballots in ballots_by_skill.items():
        scores_by_player: Dict[str, List[float]] = defaultdict(list)
        for ballot in skill_ballots:
            score_map = ballot_to_score01(ballot.ranking, ballot.gaps)
            for player_id, score in score_map.items():
                scores_by_player[player_id].append(score)

        avg_scores = {
            player.id: mean(scores_by_player[player.id])
            if scores_by_player[player.id]
            else 0.0
            for player in players
        }

        values = list(avg_scores.values())
        min_x = min(values) if values else 0.0
        max_x = max(values) if values else 0.0

        skill_results[skill] = {}
        skill_ratings[skill] = {}

        for player in players:
            avg_score = avg_scores[player.id]
            if max_x == min_x:
                rating_mm = 65.0
            else:
                rating_mm = 40.0 + 50.0 * (avg_score - min_x) / (max_x - min_x)

            rating = 65.0 + 0.7 * (rating_mm - 65.0)
            rating = round(rating, 1)
            skill_results[skill][player.id] = {
                "avg_score01": round(avg_score, 4),
                "rating": rating,
            }
            skill_ratings[skill][player.id] = rating

    overall = {}
    for player in players:
        ratings = [skill_ratings[skill][player.id] for skill in SKILLS]
        overall[player.id] = round(mean(ratings), 1)

    return {
        "session_id": session_id,
        "computed_at": computed_at,
        "skills": skill_results,
        "overall": overall,
    }
