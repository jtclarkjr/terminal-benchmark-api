import type { LeaderboardVersion } from '../config'

export interface LeaderboardEntry {
  rank: number
  agent: string
  model: string[]
  date: string
  agentOrganization: string
  modelOrganization: string[]
  accuracy: number
  accuracyRaw: number
  stderr: number | null
  errorMargin: number | null
  verified: boolean
  agentUrl: string
  reasoningEffort: string | null
  totalCostUsd: number | null
  totalTokens: number | null
}

export interface AgentInfo {
  agent: string
  organization: string
  entries: number
  bestRank: number
  bestAccuracy: number
}

export interface ModelInfo {
  model: string
  organizations: string[]
  entries: number
  bestRank: number
  bestAccuracy: number
}

export interface Meta {
  total: number
  cachedAt: string
  source: string
  version: LeaderboardVersion
}
