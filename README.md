# Terminal-Bench Leaderboard API

A Bun + Hono API that scrapes the [terminal-bench](https://www.tbench.ai/leaderboard/terminal-bench/2.0) leaderboard and serves it as JSON.

## Setup

```bash
bun install
bun run dev      # with --watch
bun run start    # production
```

The server runs on port 8080 by default. Override with the `PORT` environment variable.

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /` | Health check + endpoint listing |
| `GET /api/leaderboard` | Full leaderboard (103 entries) |
| `GET /api/leaderboard/:rank` | Single entry by rank |
| `GET /api/agents` | Unique agents with entry counts and best scores |
| `GET /api/models` | Unique models with entry counts and best scores |

### `GET /api/leaderboard`

```json
{
  "data": [
    {
      "rank": 1,
      "agent": "Simple Codex",
      "model": ["GPT-5.3-Codex"],
      "date": "2026-02-06",
      "agentOrganization": "OpenAI",
      "modelOrganization": ["OpenAI"],
      "accuracy": 75.06,
      "accuracyRaw": 0.750561797752809,
      "stderr": 0.01220537133842721,
      "errorMargin": 2.39,
      "verified": true,
      "agentUrl": "https://openai.com/codex"
    }
  ],
  "meta": {
    "total": 103,
    "cachedAt": "2026-02-14T13:17:30.230Z",
    "source": "https://www.tbench.ai/leaderboard/terminal-bench/2.0"
  }
}
```

### `GET /api/agents`

```json
{
  "data": [
    {
      "agent": "Simple Codex",
      "organization": "OpenAI",
      "entries": 1,
      "bestRank": 1,
      "bestAccuracy": 75.06
    }
  ],
  "meta": { "total": 30, "cachedAt": "...", "source": "..." }
}
```

### `GET /api/models`

```json
{
  "data": [
    {
      "model": "GPT-5.3-Codex",
      "organizations": ["OpenAI"],
      "entries": 4,
      "bestRank": 1,
      "bestAccuracy": 75.06
    }
  ],
  "meta": { "total": 35, "cachedAt": "...", "source": "..." }
}
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | Server port |
| `CACHE_TTL_MS` | `300000` | Cache TTL in milliseconds (5 min) |
