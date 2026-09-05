import { afterEach, describe, expect, it, mock } from 'bun:test'
import {
  getLeaderboardUrl,
  LEADERBOARD_API_URL,
  LEADERBOARD_DATASETS,
  SUPPORTED_LEADERBOARD_VERSIONS
} from './config'
import server from './index'
import { clearLeaderboardCacheForTests, getLeaderboard } from './leaderboard'
import { createMeta, resolveLeaderboardVersion } from './routes/versioning'
import { extractRows, transformRows } from './scraper/parser'

const originalFetch = globalThis.fetch

afterEach(() => {
  clearLeaderboardCacheForTests()
  globalThis.fetch = originalFetch
})

function rawRow(rank = 1) {
  return {
    rank,
    status: 'display',
    metadata: {
      agent_display: { label: 'Codex', url: 'https://openai.com/codex/' },
      model_display: { label: 'GPT-6 Astra', url: 'https://openai.com/' },
      agent_org: { label: 'OpenAI', url: 'https://openai.com/' },
      model_org: { label: 'OpenAI', url: 'https://openai.com/' },
      date: '2026-09-03',
      reasoning_effort: 'max'
    },
    metrics: {
      accuracy: 58.18,
      accuracy_ci95_half_width: 2.79,
      total_cost_usd: 3267.18,
      total_tokens: 1529778322
    }
  }
}

function payload(rows: unknown[] = [rawRow()], leaderboard = LEADERBOARD_DATASETS['4.0']) {
  return { leaderboard, rows }
}

function request(path: string) {
  return server.fetch(new Request('http://localhost' + path))
}

describe('leaderboard versioning', () => {
  it('defaults to 4.0 and accepts all supported versions', () => {
    expect(resolveLeaderboardVersion(undefined)).toEqual({ ok: true, version: '4.0' })
    for (const version of SUPPORTED_LEADERBOARD_VERSIONS) {
      expect(resolveLeaderboardVersion(version)).toEqual({ ok: true, version })
      expect(createMeta(1, new Date('2026-09-05'), version)).toEqual({
        total: 1,
        cachedAt: '2026-09-05T00:00:00.000Z',
        source: getLeaderboardUrl(version),
        version
      })
    }
    expect(resolveLeaderboardVersion('5.0')).toEqual({
      ok: false,
      error: {
        error: 'Unsupported leaderboard version "5.0"',
        supportedVersions: ['2.0', '2.1', '3.0', '4.0']
      }
    })
  })
})

describe('leaderboard parser', () => {
  it('normalizes current JSON, preserves ranks, and excludes hidden rows', () => {
    const rows = extractRows(
      payload([rawRow(3), rawRow(), { status: 'hidden' }]),
      LEADERBOARD_DATASETS['4.0']
    )
    const entries = transformRows(rows)
    expect(entries.map((row) => row.rank)).toEqual([1, 3])
    expect(entries[0]).toEqual({
      rank: 1,
      agent: 'Codex',
      model: ['GPT-6 Astra'],
      date: '2026-09-03',
      agentOrganization: 'OpenAI',
      modelOrganization: ['OpenAI'],
      accuracy: 58.18,
      accuracyRaw: 0.5818,
      stderr: null,
      errorMargin: 2.79,
      verified: false,
      agentUrl: 'https://openai.com/codex/',
      reasoningEffort: 'max',
      totalCostUsd: 3267.18,
      totalTokens: 1529778322
    })
  })

  it('accepts legacy strings, preserves verification, and handles absent metrics', () => {
    const row = rawRow()
    const entry = transformRows([
      {
        ...row,
        metadata: {
          ...row.metadata,
          model_display: 'GPT-5.5',
          agent_org: 'OpenAI',
          model_org: 'OpenAI',
          verified: true,
          reasoning_effort: null
        },
        metrics: { accuracy: 84.7191011236, accuracy_stderr: 1.12 }
      }
    ])[0]!
    expect(entry).toMatchObject({
      model: ['GPT-5.5'],
      modelOrganization: ['OpenAI'],
      accuracy: 84.72,
      errorMargin: null,
      verified: true,
      reasoningEffort: null,
      totalCostUsd: null,
      totalTokens: null
    })
    expect(entry.accuracyRaw).toBeCloseTo(0.847191011236)
    expect(entry.stderr).toBeCloseTo(0.0112)
    expect(
      transformRows([{ ...row, metrics: { accuracy: 0, total_cost_usd: 0, total_tokens: 0 } }])[0]
    ).toMatchObject({ accuracy: 0, accuracyRaw: 0, totalCostUsd: 0, totalTokens: 0 })
  })

  it('rejects malformed payloads, mismatched datasets, and invalid rows', () => {
    for (const value of [
      null,
      {},
      { ...payload(), rows: {} },
      payload([], LEADERBOARD_DATASETS['3.0'])
    ]) {
      expect(() => extractRows(value, LEADERBOARD_DATASETS['4.0'])).toThrow()
    }
    const row = rawRow()
    for (const value of [
      null,
      { ...row, rank: 0 },
      { ...row, rank: 1.5 },
      { ...row, status: null },
      { ...row, metadata: {} },
      { ...row, metadata: { ...row.metadata, verified: 'yes' } },
      ...[undefined, '58', -1, 101, NaN, Infinity].map((accuracy) => ({
        ...row,
        metrics: { accuracy }
      })),
      { ...row, metrics: { ...row.metrics, total_cost_usd: '100' } }
    ]) {
      expect(() => transformRows([value])).toThrow()
    }
    expect(transformRows(extractRows(payload([]), LEADERBOARD_DATASETS['4.0']))).toEqual([])
  })
})

describe('leaderboard routes and cache', () => {
  it('uses the selected JSON dataset on every route and caches each version independently', async () => {
    const calls: unknown[] = []
    globalThis.fetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe(LEADERBOARD_API_URL)
      expect(init?.method).toBe('POST')
      expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json')
      const dataset = JSON.parse(String(init?.body))
      calls.push(dataset)
      const version = SUPPORTED_LEADERBOARD_VERSIONS.find(
        (v) => JSON.stringify(LEADERBOARD_DATASETS[v]) === JSON.stringify(dataset)
      )
      expect(version).toBeDefined()
      const row = rawRow()
      row.metadata.agent_display.label = 'Agent ' + version
      row.metadata.model_display.label = 'Model ' + version
      return Response.json(payload([{ ...row, rank: 3 }, row], dataset))
    }) as unknown as typeof fetch

    const health = await (await request('/')).json()
    expect(health.defaultLeaderboardVersion).toBe('4.0')
    expect(health.supportedLeaderboardVersions).toEqual(SUPPORTED_LEADERBOARD_VERSIONS)
    expect(health.endpoints).toHaveLength(4)
    for (const endpoint of health.endpoints) expect(endpoint).toContain('version=2.0|2.1|3.0|4.0')

    for (const version of SUPPORTED_LEADERBOARD_VERSIONS) {
      for (const path of ['/api/leaderboard', '/api/leaderboard/3', '/api/agents', '/api/models']) {
        const response = await request(path + '?version=' + version)
        expect(response.status).toBe(200)
        const body = await response.json()
        expect(body.meta).toMatchObject({ version, source: getLeaderboardUrl(version) })
        if (path === '/api/leaderboard')
          expect(body.data.map((r: { rank: number }) => r.rank)).toEqual([1, 3])
        if (path === '/api/leaderboard/3')
          expect(body.data).toMatchObject({ rank: 3, agent: 'Agent ' + version })
        if (path === '/api/agents')
          expect(body.data).toEqual([
            {
              agent: 'Agent ' + version,
              organization: 'OpenAI',
              entries: 2,
              bestRank: 1,
              bestAccuracy: 58.18
            }
          ])
        if (path === '/api/models')
          expect(body.data).toEqual([
            {
              model: 'Model ' + version,
              organizations: ['OpenAI'],
              entries: 2,
              bestRank: 1,
              bestAccuracy: 58.18
            }
          ])
      }
    }
    for (const path of ['/api/leaderboard', '/api/leaderboard/3', '/api/agents', '/api/models']) {
      expect((await (await request(path)).json()).meta.version).toBe('4.0')
      const invalid = await request(path + '?version=5.0')
      expect(invalid.status).toBe(400)
      expect((await invalid.json()).supportedVersions).toEqual(SUPPORTED_LEADERBOARD_VERSIONS)
    }
    expect((await request('/api/leaderboard/0')).status).toBe(400)
    expect((await request('/api/leaderboard/2')).status).toBe(404)
    expect(calls).toEqual(SUPPORTED_LEADERBOARD_VERSIONS.map((v) => LEADERBOARD_DATASETS[v]))
  })

  it('does not cache HTTP, JSON, dataset, or row errors', async () => {
    const responses = [
      new Response('Unavailable', { status: 503 }),
      new Response('not JSON'),
      Response.json(payload([], LEADERBOARD_DATASETS['3.0'])),
      Response.json(payload([{ ...rawRow(), metrics: { accuracy: 'bad' } }])),
      Response.json(payload())
    ]
    const fetchMock = mock(async () => responses.shift()!)
    globalThis.fetch = fetchMock as unknown as typeof fetch
    for (let i = 0; i < 4; i++) {
      await expect(getLeaderboard()).rejects.toThrow()
    }
    expect((await getLeaderboard()).entries[0]?.accuracy).toBe(58.18)
    await getLeaderboard()
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })
})
