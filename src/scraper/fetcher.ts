import { LEADERBOARD_API_URL, LEADERBOARD_DATASETS, type LeaderboardVersion } from '../config'
import { extractRows } from './parser'

export async function fetchLeaderboardRows(version: LeaderboardVersion): Promise<unknown[]> {
  const dataset = LEADERBOARD_DATASETS[version]
  const res = await fetch(LEADERBOARD_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': `terminal-benchmark-api/${version}`
    },
    body: JSON.stringify(dataset),
    signal: AbortSignal.timeout(15_000)
  })
  if (!res.ok) {
    throw new Error(`Failed to fetch leaderboard: ${res.status} ${res.statusText}`)
  }
  return extractRows(await res.json(), dataset)
}
