import { expect, it } from 'bun:test'
import { DEFAULT_LEADERBOARD_VERSION, SUPPORTED_LEADERBOARD_VERSIONS } from './config'
import server from './index'

const request = (path: string) =>
  server.fetch(
    new Request('http://localhost' + path, {
      headers: { 'x-real-ip': 'openapi-test' }
    })
  )

it('serves a complete schema and a Swagger page pointing to it', async () => {
  const response = await request('/openapi.json')
  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toContain('application/json')
  const spec = await response.json()
  expect(spec.openapi).toBe('3.0.3')
  expect(spec.servers).toEqual([{ url: '/' }])
  expect(Object.keys(spec.paths).toSorted()).toEqual([
    '/',
    '/api/agents',
    '/api/leaderboard',
    '/api/leaderboard/{rank}',
    '/api/models'
  ])
  for (const path of [
    '/api/agents',
    '/api/leaderboard',
    '/api/leaderboard/{rank}',
    '/api/models'
  ]) {
    const operation = spec.paths[path].get
    expect(operation.parameters[0]).toMatchObject({
      name: 'version',
      in: 'query',
      required: false,
      schema: { enum: [...SUPPORTED_LEADERBOARD_VERSIONS], default: DEFAULT_LEADERBOARD_VERSION }
    })
    for (const code of [200, 400, 429, 500]) expect(operation.responses[code]).toBeDefined()
    expect(operation.responses[200].content['application/json'].schema.properties.meta).toEqual({
      $ref: '#/components/schemas/Meta'
    })
  }
  const ranked = spec.paths['/api/leaderboard/{rank}'].get
  expect(ranked.parameters[1]).toMatchObject({
    name: 'rank',
    in: 'path',
    required: true,
    schema: { type: 'integer', minimum: 1 }
  })
  expect(ranked.responses[404]).toBeDefined()
  const entry = spec.components.schemas.LeaderboardEntry
  expect(entry.required.toSorted()).toEqual(
    [
      'rank',
      'agent',
      'model',
      'date',
      'agentOrganization',
      'modelOrganization',
      'accuracy',
      'accuracyRaw',
      'stderr',
      'errorMargin',
      'verified',
      'agentUrl',
      'reasoningEffort',
      'totalCostUsd',
      'totalTokens'
    ].toSorted()
  )
  for (const field of ['stderr', 'errorMargin', 'reasoningEffort', 'totalCostUsd', 'totalTokens']) {
    expect(entry.properties[field].nullable).toBe(true)
  }
  // Every local schema reference must resolve.
  const refs = JSON.stringify(spec).matchAll(/"#\/components\/schemas\/([^"]+)"/g)
  for (const [, name] of refs) expect(spec.components.schemas[name!]).toBeDefined()

  const docs = await request('/docs')
  expect(docs.status).toBe(200)
  expect(docs.headers.get('content-type')).toContain('text/html')
  const html = await docs.text()
  expect(html).toContain("url: '/openapi.json'")
  expect(html).toContain('swagger-ui-dist@5.11.0/swagger-ui-bundle.js')
  expect(html).toContain('swagger-ui-dist@5.11.0/swagger-ui.css')
  expect(html).toContain('validatorUrl: null')
  expect(await (await request('/')).json()).toMatchObject({
    docs: '/docs',
    openapi: '/openapi.json'
  })
})
