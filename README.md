# Terminal-Bench Leaderboard API

A Bun + Hono API that scrapes the [terminal-bench](https://www.tbench.ai/leaderboard/terminal-bench/2.1) leaderboard and serves it as JSON. Terminal-Bench 2.1 is the default dataset, and 2.0 remains available via query parameter.

## Setup

```bash
bun install
bun run dev      # with --watch
bun run start    # production
bun test
```

The server runs on port 8080 by default. Override with the `PORT` environment variable.

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /` | Health check + endpoint listing |
| `GET /api/leaderboard` | Full leaderboard for the selected version |
| `GET /api/leaderboard/:rank` | Single entry by rank for the selected version |
| `GET /api/agents` | Unique agents with entry counts and best scores |
| `GET /api/models` | Unique models with entry counts and best scores |

All leaderboard-derived endpoints accept `?version=2.0|2.1`. Omitting `version` uses `2.1`.

### `GET /api/leaderboard`

```json
{
  "data": [
    {
      "rank": 1,
      "agent": "Codex CLI",
      "model": ["GPT-5.5"],
      "date": "2026-05-01",
      "agentOrganization": "OpenAI",
      "modelOrganization": ["OpenAI"],
      "accuracy": 83.37,
      "accuracyRaw": 0.8337,
      "stderr": 0.0112,
      "errorMargin": 2.2,
      "verified": true,
      "agentUrl": "https://openai.com/codex"
    }
  ],
  "meta": {
    "total": 13,
    "cachedAt": "2026-06-19T00:00:00.000Z",
    "source": "https://www.tbench.ai/leaderboard/terminal-bench/2.1",
    "version": "2.1"
  }
}
```

### `GET /api/agents`

```json
{
  "data": [
    {
      "agent": "Codex CLI",
      "organization": "OpenAI",
      "entries": 1,
      "bestRank": 1,
      "bestAccuracy": 83.37
    }
  ],
  "meta": { "total": 4, "cachedAt": "...", "source": "...", "version": "2.1" }
}
```

### `GET /api/models`

```json
{
  "data": [
    {
      "model": "GPT-5.5",
      "organizations": ["OpenAI"],
      "entries": 2,
      "bestRank": 1,
      "bestAccuracy": 83.37
    }
  ],
  "meta": { "total": 7, "cachedAt": "...", "source": "...", "version": "2.1" }
}
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | Server port |
| `CACHE_TTL_MS` | `300000` | Cache TTL in milliseconds (5 min) |
