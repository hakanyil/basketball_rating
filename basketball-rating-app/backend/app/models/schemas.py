from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field

SKILLS = ["shot", "pass", "ball_control", "defense", "rebound"]
GAP_LABELS = ["EQUAL", "BAD", "VERY_BAD"]

SkillId = Literal["shot", "pass", "ball_control", "defense", "rebound"]
GapLabel = Literal["EQUAL", "BAD", "VERY_BAD"]


class Player(BaseModel):
    id: str
    name: str


class PlayerCreate(BaseModel):
    name: str = Field(min_length=1)


class Session(BaseModel):
    id: str
    type: Literal["initial"]
    status: Literal["open"]
    created_at: str


class BallotCreate(BaseModel):
    voter_id: str
    skill: SkillId
    ranking: List[str]
    gaps: List[GapLabel]


class Ballot(BaseModel):
    session_id: str
    voter_id: str
    skill: SkillId
    ranking: List[str]
    gaps: List[GapLabel]
    voter_name: Optional[str] = None
    ranking_names: Optional[List[str]] = None


class MissingBallot(BaseModel):
    voter_id: str
    skill: SkillId


class ProgressResponse(BaseModel):
    session_id: str
    required_skills: List[str]
    by_voter: Dict[str, Dict[str, bool]]
    missing: List[MissingBallot]
    submitted: int
    total_required: int
