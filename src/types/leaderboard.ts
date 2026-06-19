import type { LeaderboardVersion } from '../config'

export interface RawLeaderboardRow {
  agent: string
  model: string[]
  agentOrganization: string
  modelOrganization: string[]
  date: string
  accuracy: number
  stderr: number | null
  integrationMethod: string
  agentUrl: string
  verified: boolean
  agentName: string
  agentVersion: string
  modelNames: string[]
  modelProviders: string[]
  key: string
}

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
