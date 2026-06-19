export const SUPPORTED_LEADERBOARD_VERSIONS = ['2.0', '2.1'] as const

export type LeaderboardVersion = (typeof SUPPORTED_LEADERBOARD_VERSIONS)[number]

export const DEFAULT_LEADERBOARD_VERSION: LeaderboardVersion = '2.1'

const LEADERBOARD_BASE_URL = 'https://www.tbench.ai/leaderboard/terminal-bench'

export function getLeaderboardUrl(version: LeaderboardVersion): string {
  return `${LEADERBOARD_BASE_URL}/${version}`
}

export function isLeaderboardVersion(value: string): value is LeaderboardVersion {
  return SUPPORTED_LEADERBOARD_VERSIONS.includes(value as LeaderboardVersion)
}

export const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS) || 5 * 60 * 1000

export const PORT = Number(process.env.PORT) || 8080
