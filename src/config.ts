export const SUPPORTED_LEADERBOARD_VERSIONS = ['2.0', '2.1', '3.0', '4.0'] as const

export type LeaderboardVersion = (typeof SUPPORTED_LEADERBOARD_VERSIONS)[number]

export const DEFAULT_LEADERBOARD_VERSION: LeaderboardVersion = '4.0'

export const LEADERBOARD_DATASETS = {
  '2.0': { package: 'terminal-bench/terminal-bench-2', name: '2-0' },
  '2.1': { package: 'terminal-bench/terminal-bench-2-1', name: 'main' },
  '3.0': { package: 'terminal-bench/terminal-bench', name: '3-0-0' },
  '4.0': { package: 'terminal-bench/terminal-bench', name: '4-0-0' }
} satisfies Record<LeaderboardVersion, { package: string; name: string }>

export const LEADERBOARD_API_URL =
  'https://ofhuhcpkvzjlejydnvyd.supabase.co/functions/v1/leaderboard-read'

export function getLeaderboardUrl(version: LeaderboardVersion): string {
  return `https://www.tbench.ai/?version=${version}`
}

export function isLeaderboardVersion(value: string): value is LeaderboardVersion {
  return SUPPORTED_LEADERBOARD_VERSIONS.includes(value as LeaderboardVersion)
}

export const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS) || 5 * 60 * 1000

export const PORT = Number(process.env.PORT) || 8080
