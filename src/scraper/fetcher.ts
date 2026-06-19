import { getLeaderboardUrl, type LeaderboardVersion } from '../config'

export async function fetchLeaderboardHtml(version: LeaderboardVersion): Promise<string> {
  const res = await fetch(getLeaderboardUrl(version), {
    headers: {
      'User-Agent': `terminal-benchmark-api/${version}`
    }
  })
  if (!res.ok) {
    throw new Error(`Failed to fetch leaderboard: ${res.status} ${res.statusText}`)
  }
  return res.text()
}
