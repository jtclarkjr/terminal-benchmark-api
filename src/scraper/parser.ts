import type { LeaderboardEntry } from '../types/leaderboard'

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Invalid leaderboard object')
  }
  return value as Record<string, unknown>
}

function text(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('Invalid leaderboard text')
  }
  return value
}

function label(value: unknown): string {
  return text(typeof value === 'string' ? value : record(value).label)
}

function optionalNumber(value: unknown): number | null {
  if (value == null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error('Invalid leaderboard metric')
  }
  return value
}

export function extractRows(
  value: unknown,
  expected: { package: string; name: string }
): unknown[] {
  const payload = record(value)
  const leaderboard = record(payload.leaderboard)
  if (leaderboard.package !== expected.package || leaderboard.name !== expected.name) {
    throw new Error('Leaderboard dataset does not match requested version')
  }
  if (!Array.isArray(payload.rows)) throw new Error('Invalid leaderboard rows')
  return payload.rows
}

export function transformRows(rows: unknown[]): LeaderboardEntry[] {
  return rows
    .map(record)
    .filter((row) => {
      text(row.status)
      return row.status === 'display'
    })
    .map((row): LeaderboardEntry => {
      const metadata = record(row.metadata)
      const metrics = record(row.metrics)
      const rank = optionalNumber(row.rank)
      const accuracy = optionalNumber(metrics.accuracy)
      if (
        rank === null ||
        !Number.isSafeInteger(rank) ||
        rank < 1 ||
        accuracy === null ||
        accuracy > 100
      ) {
        throw new Error('Invalid leaderboard rank or accuracy')
      }
      if (metadata.verified != null && typeof metadata.verified !== 'boolean') {
        throw new Error('Invalid leaderboard verification')
      }
      const stderr = optionalNumber(metrics.accuracy_stderr)
      return {
        rank,
        agent: label(metadata.agent_display),
        model: [label(metadata.model_display)],
        date: text(metadata.date),
        agentOrganization: label(metadata.agent_org),
        modelOrganization: [label(metadata.model_org)],
        accuracy: Math.round(accuracy * 100) / 100,
        accuracyRaw: accuracy / 100,
        stderr: stderr === null ? null : stderr / 100,
        errorMargin: optionalNumber(metrics.accuracy_ci95_half_width),
        verified: metadata.verified === true,
        agentUrl:
          typeof metadata.agent_display === 'string'
            ? ''
            : text(record(metadata.agent_display).url),
        reasoningEffort: metadata.reasoning_effort == null ? null : text(metadata.reasoning_effort),
        totalCostUsd: optionalNumber(metrics.total_cost_usd),
        totalTokens: optionalNumber(metrics.total_tokens)
      }
    })
    .toSorted((a, b) => a.rank - b.rank)
}
