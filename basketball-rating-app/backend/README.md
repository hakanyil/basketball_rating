# Basketball Rating App (Initial Rating v1)

## Setup

```bash
cd backend
python -m venv .venv
# activate the virtual environment
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend runs at `http://127.0.0.1:8000`.

## Data Files

Data is stored under `../data` as JSON:
- `players.json`
- `sessions.json`
- `ballots/<session_id>/<voter_id>__<skill>.json`
- `results/<session_id>.json`

## How to Add Players

```bash
curl -X POST http://127.0.0.1:8000/api/players \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice"}'
```

## How to Create a Session

```bash
curl -X POST http://127.0.0.1:8000/api/sessions
```

## How to Vote

Use the frontend `../frontend/vote.html` or submit a ballot:

```bash
curl -X POST http://127.0.0.1:8000/api/sessions/s001/ballots \
  -H "Content-Type: application/json" \
  -d '{
    "voter_id":"p01",
    "skill":"shot",
    "ranking":["p02","p03"],
    "gaps":["BAD"]
  }'
```

## How to Compute Results

```bash
curl -X POST http://127.0.0.1:8000/api/sessions/s001/compute
```

## How to View Results

```bash
curl http://127.0.0.1:8000/api/sessions/s001/results
```

Or open `../frontend/results.html`.

## TODO (Out of Scope)

- Weekly rating updates
- Match history
- Elo/Glicko systems
- Authentication
