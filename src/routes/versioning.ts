import {
  DEFAULT_LEADERBOARD_VERSION,
  getLeaderboardUrl,
  isLeaderboardVersion,
  type LeaderboardVersion,
  SUPPORTED_LEADERBOARD_VERSIONS
} from '../config'
import type { Meta } from '../types/leaderboard'

export type VersionResolution =
  | { ok: true; version: LeaderboardVersion }
  | {
      ok: false
      error: {
        error: string
        supportedVersions: LeaderboardVersion[]
      }
    }

export function resolveLeaderboardVersion(value: string | undefined): VersionResolution {
  const version = value ?? DEFAULT_LEADERBOARD_VERSION
  if (isLeaderboardVersion(version)) {
    return { ok: true, version }
  }

  return {
    ok: false,
    error: {
      error: `Unsupported leaderboard version "${version}"`,
      supportedVersions: [...SUPPORTED_LEADERBOARD_VERSIONS]
    }
  }
}

export function createMeta(total: number, cachedAt: Date, version: LeaderboardVersion): Meta {
  return {
    total,
    cachedAt: cachedAt.toISOString(),
    source: getLeaderboardUrl(version),
    version
  }
}
