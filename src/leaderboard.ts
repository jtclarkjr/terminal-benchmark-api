import { Cache } from './cache/cache'
import { CACHE_TTL_MS, DEFAULT_LEADERBOARD_VERSION, type LeaderboardVersion } from './config'
import { fetchLeaderboardHtml } from './scraper/fetcher'
import { extractRows, transformRows } from './scraper/parser'
import type { LeaderboardEntry } from './types/leaderboard'

const caches = new Map<LeaderboardVersion, Cache<LeaderboardEntry[]>>()

function getCache(version: LeaderboardVersion): Cache<LeaderboardEntry[]> {
  let cache = caches.get(version)
  if (!cache) {
    cache = new Cache<LeaderboardEntry[]>(CACHE_TTL_MS)
    caches.set(version, cache)
  }
  return cache
}

export async function getLeaderboard(
  version: LeaderboardVersion = DEFAULT_LEADERBOARD_VERSION
): Promise<{
  entries: LeaderboardEntry[]
  cachedAt: Date
  version: LeaderboardVersion
}> {
  const cache = getCache(version)
  const cached = cache.get()
  if (cached) {
    return { entries: cached.data, cachedAt: cached.cachedAt, version }
  }

  const html = await fetchLeaderboardHtml(version)
  const rows = extractRows(html)
  const entries = transformRows(rows)
  const cachedAt = cache.set(entries)
  return { entries, cachedAt, version }
}

export function clearLeaderboardCacheForTests(): void {
  caches.clear()
}
