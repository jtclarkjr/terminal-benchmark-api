import { Hono } from 'hono'
import { getLeaderboard } from '../leaderboard'
import type { AgentInfo } from '../types/leaderboard'
import { createMeta, resolveLeaderboardVersion } from './versioning'

const app = new Hono()

app.get('/', async (c) => {
  const version = resolveLeaderboardVersion(c.req.query('version'))
  if (!version.ok) return c.json(version.error, 400)

  const { entries, cachedAt } = await getLeaderboard(version.version)

  const agentMap = new Map<string, AgentInfo>()
  for (const entry of entries) {
    const existing = agentMap.get(entry.agent)
    if (existing) {
      existing.entries++
      if (entry.rank < existing.bestRank) {
        existing.bestRank = entry.rank
        existing.bestAccuracy = entry.accuracy
      }
    } else {
      agentMap.set(entry.agent, {
        agent: entry.agent,
        organization: entry.agentOrganization,
        entries: 1,
        bestRank: entry.rank,
        bestAccuracy: entry.accuracy
      })
    }
  }

  const data = Array.from(agentMap.values()).toSorted((a, b) => a.bestRank - b.bestRank)
  const meta = createMeta(data.length, cachedAt, version.version)
  return c.json({ data, meta })
})

export default app
