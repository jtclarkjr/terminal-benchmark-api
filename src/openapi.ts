import { DEFAULT_LEADERBOARD_VERSION, SUPPORTED_LEADERBOARD_VERSIONS } from './config'

const string = { type: 'string' }
const number = { type: 'number' }
const integer = { type: 'integer', minimum: 0 }
const strings = { type: 'array', items: string }
const version = { type: 'string', enum: [...SUPPORTED_LEADERBOARD_VERSIONS] }
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` })
const object = (properties: Record<string, unknown>) => ({
  type: 'object',
  required: Object.keys(properties),
  properties
})
const json = (description: string, schema: unknown) => ({
  description,
  content: { 'application/json': { schema } }
})
const error = json('Request failed', ref('Error'))
const rateLimit = {
  ...json('Rate limit exceeded (60 requests per minute per IP)', ref('Error')),
  headers: { 'Retry-After': { schema: integer, description: 'Seconds until retry' } }
}
const parameters = [
  {
    name: 'version',
    in: 'query',
    required: false,
    description: 'Terminal-Bench dataset version',
    schema: { ...version, default: DEFAULT_LEADERBOARD_VERSION }
  }
]
const responses = (name: string, list: boolean) => ({
  200: json(
    'Success',
    object({
      data: list ? { type: 'array', items: ref(name) } : ref(name),
      meta: ref('Meta')
    })
  ),
  400: json('Invalid rank or unsupported version', {
    type: 'object',
    required: ['error'],
    properties: { error: string, supportedVersions: { type: 'array', items: version } }
  }),
  429: rateLimit,
  500: {
    description: 'Upstream request or data processing failed',
    content: { 'text/plain': { schema: string } }
  }
})

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Terminal-Bench Leaderboard API', version: '2.2.0' },
  servers: [{ url: '/' }],
  paths: {
    '/': {
      get: {
        operationId: 'getApiInfo',
        summary: 'API health and endpoint listing',
        responses: {
          200: json(
            'API information',
            object({
              name: string,
              version: string,
              defaultLeaderboardVersion: version,
              supportedLeaderboardVersions: { type: 'array', items: version },
              endpoints: strings,
              docs: string,
              openapi: string
            })
          ),
          429: rateLimit
        }
      }
    },
    '/api/leaderboard': {
      get: {
        operationId: 'getLeaderboard',
        summary: 'Get the full leaderboard',
        parameters,
        responses: responses('LeaderboardEntry', true)
      }
    },
    '/api/leaderboard/{rank}': {
      get: {
        operationId: 'getLeaderboardEntry',
        summary: 'Get an entry by rank',
        parameters: [
          ...parameters,
          {
            name: 'rank',
            in: 'path',
            required: true,
            schema: { type: 'integer', minimum: 1 },
            example: 1
          }
        ],
        responses: {
          ...responses('LeaderboardEntry', false),
          404: { ...error, description: 'Rank not found' }
        }
      }
    },
    '/api/agents': {
      get: {
        operationId: 'getAgents',
        summary: 'List unique agents and their best scores',
        parameters,
        responses: responses('AgentInfo', true)
      }
    },
    '/api/models': {
      get: {
        operationId: 'getModels',
        summary: 'List unique models and their best scores',
        parameters,
        responses: responses('ModelInfo', true)
      }
    }
  },
  components: {
    schemas: {
      Error: object({ error: string }),
      Meta: object({
        total: integer,
        cachedAt: { ...string, format: 'date-time' },
        source: { ...string, format: 'uri' },
        version
      }),
      LeaderboardEntry: object({
        rank: { type: 'integer', minimum: 1 },
        agent: string,
        model: strings,
        date: string,
        agentOrganization: string,
        modelOrganization: strings,
        accuracy: { ...number, description: 'Accuracy as a percentage' },
        accuracyRaw: { ...number, description: 'Accuracy as a fraction' },
        stderr: { ...number, nullable: true, description: 'Standard error as a fraction' },
        errorMargin: {
          ...number,
          nullable: true,
          description: '95% confidence interval half-width in percentage points'
        },
        verified: { type: 'boolean' },
        agentUrl: string,
        reasoningEffort: { ...string, nullable: true },
        totalCostUsd: { ...number, nullable: true, description: 'Upstream total cost in USD' },
        totalTokens: { ...number, nullable: true, description: 'Upstream total token count' }
      }),
      AgentInfo: object({
        agent: string,
        organization: string,
        entries: integer,
        bestRank: { type: 'integer', minimum: 1 },
        bestAccuracy: { ...number, description: 'Accuracy as a percentage' }
      }),
      ModelInfo: object({
        model: string,
        organizations: strings,
        entries: integer,
        bestRank: { type: 'integer', minimum: 1 },
        bestAccuracy: { ...number, description: 'Accuracy as a percentage' }
      })
    }
  }
}

export const swaggerHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Terminal-Bench API — Swagger UI</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui.css">
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui-bundle.js" crossorigin></script>
  <script>
    SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui', deepLinking: true, validatorUrl: null });
  </script>
</body>
</html>`
