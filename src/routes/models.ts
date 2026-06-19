import { Hono } from 'hono'
import { getLeaderboard } from '../leaderboard'
import type { ModelInfo } from '../types/leaderboard'
import { createMeta, resolveLeaderboardVersion } from './versioning'

const app = new Hono()

app.get('/', async (c) => {
  const version = resolveLeaderboardVersion(c.req.query('version'))
  if (!version.ok) return c.json(version.error, 400)

  const { entries, cachedAt } = await getLeaderboard(version.version)

  const modelMap = new Map<string, ModelInfo>()
  for (const entry of entries) {
    const modelKey = entry.model.join(', ')
    const existing = modelMap.get(modelKey)
    if (existing) {
      existing.entries++
      if (entry.rank < existing.bestRank) {
        existing.bestRank = entry.rank
        existing.bestAccuracy = entry.accuracy
      }
      // Merge organizations
      for (const org of entry.modelOrganization) {
        if (!existing.organizations.includes(org)) {
          existing.organizations.push(org)
        }
      }
    } else {
      modelMap.set(modelKey, {
        model: modelKey,
        organizations: [...entry.modelOrganization],
        entries: 1,
        bestRank: entry.rank,
        bestAccuracy: entry.accuracy
      })
    }
  }

  const data = Array.from(modelMap.values()).toSorted((a, b) => a.bestRank - b.bestRank)
  const meta = createMeta(data.length, cachedAt, version.version)
  return c.json({ data, meta })
})

export default app
