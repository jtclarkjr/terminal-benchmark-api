import { afterEach, describe, expect, it, mock } from 'bun:test'
import { getLeaderboardUrl } from './config'
import { clearLeaderboardCacheForTests, getLeaderboard } from './leaderboard'
import { createMeta, resolveLeaderboardVersion } from './routes/versioning'
import { extractRows, transformRows } from './scraper/parser'
import type { RawLeaderboardRow } from './types/leaderboard'

const originalFetch = globalThis.fetch

afterEach(() => {
  clearLeaderboardCacheForTests()
  globalThis.fetch = originalFetch
})

function rawRow(overrides: Partial<RawLeaderboardRow> = {}): RawLeaderboardRow {
  return {
    agent: 'Codex CLI',
    model: ['GPT-5.5'],
    agentOrganization: 'OpenAI',
    modelOrganization: ['OpenAI'],
    date: '2026-05-01',
    accuracy: 0.8337,
    stderr: 0.0112,
    integrationMethod: 'custom',
    agentUrl: 'https://openai.com/codex',
    verified: true,
    agentName: 'codex',
    agentVersion: '1.0.0',
    modelNames: ['GPT-5.5'],
    modelProviders: ['OpenAI'],
    key: 'codex-cli-gpt-5-5',
    ...overrides
  }
}

function htmlWithRows(rows: RawLeaderboardRow[]): string {
  const escaped = JSON.stringify({ rows }).replaceAll('"', '\\"')
  return `<script>self.__next_f.push([1,"${escaped}"])</script>`
}

describe('leaderboard versioning', () => {
  it('defaults to Terminal-Bench 2.1', () => {
    expect(resolveLeaderboardVersion(undefined)).toEqual({
      ok: true,
      version: '2.1'
    })
  })

  it('accepts supported versions', () => {
    expect(resolveLeaderboardVersion('2.0')).toEqual({
      ok: true,
      version: '2.0'
    })
    expect(resolveLeaderboardVersion('2.1')).toEqual({
      ok: true,
      version: '2.1'
    })
  })

  it('rejects unsupported versions', () => {
    expect(resolveLeaderboardVersion('3.0')).toEqual({
      ok: false,
      error: {
        error: 'Unsupported leaderboard version "3.0"',
        supportedVersions: ['2.0', '2.1']
      }
    })
  })

  it('creates version-aware response metadata', () => {
    const cachedAt = new Date('2026-06-19T00:00:00.000Z')

    expect(createMeta(13, cachedAt, '2.1')).toEqual({
      total: 13,
      cachedAt: '2026-06-19T00:00:00.000Z',
      source: 'https://www.tbench.ai/leaderboard/terminal-bench/2.1',
      version: '2.1'
    })
  })
})

describe('leaderboard parser', () => {
  it('extracts and transforms escaped Next.js rows', () => {
    const rows = extractRows(htmlWithRows([rawRow()]))
    const entries = transformRows(rows)

    expect(rows).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      rank: 1,
      agent: 'Codex CLI',
      model: ['GPT-5.5'],
      accuracy: 83.37,
      accuracyRaw: 0.8337,
      errorMargin: 2.2,
      verified: true
    })
  })
})

describe('leaderboard cache', () => {
  it('caches each Terminal-Bench version independently', async () => {
    const calls: string[] = []
    globalThis.fetch = mock(async (input: RequestInfo | URL) => {
      const url = String(input)
      calls.push(url)

      const version = url.endsWith('/2.0') ? '2.0' : '2.1'
      const agent = version === '2.0' ? 'Legacy Agent' : 'Codex CLI'
      const accuracy = version === '2.0' ? 0.5 : 0.8337

      return new Response(htmlWithRows([rawRow({ agent, accuracy })]))
    }) as unknown as typeof fetch

    const firstTwoZero = await getLeaderboard('2.0')
    const firstTwoOne = await getLeaderboard('2.1')
    const secondTwoZero = await getLeaderboard('2.0')

    expect(firstTwoZero.entries[0]?.agent).toBe('Legacy Agent')
    expect(firstTwoOne.entries[0]?.agent).toBe('Codex CLI')
    expect(secondTwoZero.entries[0]?.agent).toBe('Legacy Agent')
    expect(calls).toEqual([getLeaderboardUrl('2.0'), getLeaderboardUrl('2.1')])
  })
})
