export class Cache<T> {
  private data: T | null = null
  private cachedAt: Date | null = null

  constructor(private ttlMs: number) {}

  get(): { data: T; cachedAt: Date } | null {
    if (!this.data || !this.cachedAt) return null
    if (Date.now() - this.cachedAt.getTime() > this.ttlMs) {
      this.data = null
      this.cachedAt = null
      return null
    }
    return { data: this.data, cachedAt: this.cachedAt }
  }

  set(data: T): Date {
    this.data = data
    this.cachedAt = new Date()
    return this.cachedAt
  }
}
