# Terminal-Bench Leaderboard API

A Bun + Hono API that serves the [Terminal-Bench](https://www.tbench.ai/) leaderboard as JSON, using the same upstream JSON endpoint as the website. Terminal-Bench 4.0 is the default dataset; 2.0, 2.1, and 3.0 remain available via query parameter.

## Setup

```bash
bun install
bun run dev      # with --watch
bun run start    # production
bun test
```

The server runs on port 8080 by default. Override with the `PORT` environment variable.

## Interactive documentation

Open [Swagger UI](http://localhost:8080/docs) to browse endpoints and use **Try it out** against the running server. The [OpenAPI 3.0.3 schema](http://localhost:8080/openapi.json) can also be imported into other API tools.

Swagger UI loads pinned assets from a public CDN, so the browser needs internet access. Both documentation endpoints use the existing API rate limit. On a deployed server, use `/docs` and `/openapi.json` on that server's origin.

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /` | Health check + endpoint listing |
| `GET /api/leaderboard` | Full leaderboard for the selected version |
| `GET /api/leaderboard/:rank` | Single entry by rank for the selected version |
| `GET /api/agents` | Unique agents with entry counts and best scores |
| `GET /api/models` | Unique models with entry counts and best scores |

All leaderboard-derived endpoints accept `?version=2.0|2.1|3.0|4.0`, including lookup by rank. Omitting `version` uses `4.0`. Clients that need the previous default should explicitly request `?version=2.1`.

Unsupported versions return HTTP 400 with the supported version list. Each dataset has its own cache. Upstream HTTP errors, invalid JSON, mismatched datasets, and malformed rows fail the request without caching the response.

Scores (`accuracy`) and confidence interval half-widths (`errorMargin`) are percentages. `accuracyRaw` and `stderr` are fractions. Missing standard errors and confidence intervals are `null`; no uncertainty is inferred. `verified: false` means verification is false or not supplied by upstream.

Leaderboard entries also include `reasoningEffort`, `totalCostUsd`, and `totalTokens`, each `null` when unavailable. Costs and tokens are upstream totals. Agent and model summaries retain their existing fields.

### `GET /api/leaderboard`

```json
{
  "data": [
    {
      "rank": 1,
      "agent": "Codex",
      "model": ["GPT-6 Astra"],
      "date": "2026-09-03",
      "agentOrganization": "OpenAI",
      "modelOrganization": ["OpenAI"],
      "accuracy": 58.18,
      "accuracyRaw": 0.5818,
      "stderr": null,
      "errorMargin": 2.79,
      "verified": false,
      "agentUrl": "https://openai.com/codex/",
      "reasoningEffort": "max",
      "totalCostUsd": 3267.18,
      "totalTokens": 1529778322
    }
  ],
  "meta": {
    "total": 18,
    "cachedAt": "2026-09-05T00:00:00.000Z",
    "source": "https://www.tbench.ai/?version=4.0",
    "version": "4.0"
  }
}
```

### `GET /api/agents`

```json
{
  "data": [
    {
      "agent": "Codex",
      "organization": "OpenAI",
      "entries": 1,
      "bestRank": 1,
      "bestAccuracy": 58.18
    }
  ],
  "meta": { "total": 4, "cachedAt": "...", "source": "...", "version": "4.0" }
}
```

### `GET /api/models`

```json
{
  "data": [
    {
      "model": "GPT-6 Astra",
      "organizations": ["OpenAI"],
      "entries": 2,
      "bestRank": 1,
      "bestAccuracy": 58.18
    }
  ],
  "meta": { "total": 7, "cachedAt": "...", "source": "...", "version": "4.0" }
}
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | Server port |
| `CACHE_TTL_MS` | `300000` | Cache TTL in milliseconds (5 min) |
