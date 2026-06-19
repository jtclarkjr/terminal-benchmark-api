import type { LeaderboardEntry, RawLeaderboardRow } from '../types/leaderboard'

export function extractRows(html: string): RawLeaderboardRow[] {
  // The page is a Next.js RSC app — the leaderboard data lives inside a
  // self.__next_f.push([1,"..."]) JS string literal, so all double-quotes
  // are escaped as \". We search for the escaped marker.
  const marker = '\\"rows\\":['
  const markerIndex = html.indexOf(marker)
  if (markerIndex === -1) {
    throw new Error('Could not find "rows": marker in HTML')
  }

  // The '[' immediately follows the marker
  const arrayStart = markerIndex + marker.length - 1 // points to '['

  // Bracket-depth counting to find the matching ']'.
  // Brackets [ ] { } are NOT escaped in the JS string, only quotes are,
  // so we can count them directly.
  let depth = 0
  let arrayEnd = -1
  for (let i = arrayStart; i < html.length; i++) {
    const ch = html[i]
    if (ch === '[') depth++
    else if (ch === ']') {
      depth--
      if (depth === 0) {
        arrayEnd = i
        break
      }
    }
  }

  if (arrayEnd === -1) {
    throw new Error('Could not find matching closing bracket for rows array')
  }

  // Extract the array and unescape the JS string encoding
  const escaped = html.slice(arrayStart, arrayEnd + 1)
  const jsonStr = escaped.replaceAll('\\"', '"')
  return JSON.parse(jsonStr) as RawLeaderboardRow[]
}

export function transformRows(rows: RawLeaderboardRow[]): LeaderboardEntry[] {
  return rows.map((row, i) => ({
    rank: i + 1,
    agent: row.agent,
    model: row.model,
    date: row.date,
    agentOrganization: row.agentOrganization,
    modelOrganization: row.modelOrganization,
    accuracy: Math.round(row.accuracy * 10000) / 100,
    accuracyRaw: row.accuracy,
    stderr: row.stderr,
    errorMargin: row.stderr != null ? Math.round(row.stderr * 1.96 * 10000) / 100 : null,
    verified: row.verified,
    agentUrl: row.agentUrl
  }))
}
