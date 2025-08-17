import { FormulaResult } from '@/types/financial'

export interface CacheEntry {
  result: FormulaResult
  timestamp: number
  accessCount: number
  lastAccessed: number
}

export interface CacheStats {
  totalEntries: number
  hitRate: number
  totalHits: number
  totalMisses: number
  memoryUsage: number
  oldestEntry: number
  newestEntry: number
}

export class CalculationCache {
  private cache = new Map<string, CacheEntry>()
  private maxSize: number
  private ttl: number // Time to live in milliseconds
  private hits = 0
  private misses = 0

  constructor(maxSize = 1000, ttlMinutes = 30) {
    this.maxSize = maxSize
    this.ttl = ttlMinutes * 60 * 1000
  }

  /**
   * Generate cache key from formula and context
   */
  private generateKey(
    formula: string, 
    lineItemId: string, 
    periodId: string, 
    context: Record<string, number>
  ): string {
    const contextStr = Object.keys(context)
      .sort()
      .map(key => `${key}:${context[key]}`)
      .join('|')
    
    return `${lineItemId}:${periodId}:${formula}:${contextStr}`
  }

  /**
   * Get cached result if available and valid
   */
  get(
    formula: string, 
    lineItemId: string, 
    periodId: string, 
    context: Record<string, number>
  ): FormulaResult | null {
    const key = this.generateKey(formula, lineItemId, periodId, context)
    const entry = this.cache.get(key)

    if (!entry) {
      this.misses++
      return null
    }

    // Check if entry has expired
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key)
      this.misses++
      return null
    }

    // Update access statistics
    entry.accessCount++
    entry.lastAccessed = Date.now()
    this.hits++

    return entry.result
  }

  /**
   * Store calculation result in cache
   */
  set(
    formula: string, 
    lineItemId: string, 
    periodId: string, 
    context: Record<string, number>,
    result: FormulaResult
  ): void {
    const key = this.generateKey(formula, lineItemId, periodId, context)
    
    // If cache is full, remove least recently used entry
    if (this.cache.size >= this.maxSize) {
      this.evictLRU()
    }

    const entry: CacheEntry = {
      result,
      timestamp: Date.now(),
      accessCount: 1,
      lastAccessed: Date.now()
    }

    this.cache.set(key, entry)
  }

  /**
   * Invalidate cache entries that depend on a specific line item
   */
  invalidateDependencies(lineItemId: string): number {
    let invalidatedCount = 0
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.result.dependencies.includes(lineItemId)) {
        this.cache.delete(key)
        invalidatedCount++
      }
    }

    return invalidatedCount
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear()
    this.hits = 0
    this.misses = 0
  }

  /**
   * Remove expired entries
   */
  cleanup(): number {
    const now = Date.now()
    let removedCount = 0

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.ttl) {
        this.cache.delete(key)
        removedCount++
      }
    }

    return removedCount
  }

  /**
   * Evict least recently used entry
   */
  private evictLRU(): void {
    let oldestKey: string | null = null
    let oldestTime = Date.now()

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed
        oldestKey = key
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey)
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const entries = Array.from(this.cache.values())
    const totalRequests = this.hits + this.misses
    
    return {
      totalEntries: this.cache.size,
      hitRate: totalRequests > 0 ? this.hits / totalRequests : 0,
      totalHits: this.hits,
      totalMisses: this.misses,
      memoryUsage: this.estimateMemoryUsage(),
      oldestEntry: entries.length > 0 ? Math.min(...entries.map(e => e.timestamp)) : 0,
      newestEntry: entries.length > 0 ? Math.max(...entries.map(e => e.timestamp)) : 0
    }
  }

  /**
   * Estimate memory usage in bytes
   */
  private estimateMemoryUsage(): number {
    let totalSize = 0
    
    for (const [key, entry] of this.cache.entries()) {
      // Rough estimation of memory usage
      totalSize += key.length * 2 // String characters (UTF-16)
      totalSize += JSON.stringify(entry.result).length * 2
      totalSize += 32 // Overhead for entry metadata
    }

    return totalSize
  }

  /**
   * Get cache entries for debugging
   */
  getEntries(): Array<{ key: string; entry: CacheEntry }> {
    return Array.from(this.cache.entries()).map(([key, entry]) => ({ key, entry }))
  }

  /**
   * Warm up cache with common calculations
   */
  warmUp(commonCalculations: Array<{
    formula: string
    lineItemId: string
    periodId: string
    context: Record<string, number>
    result: FormulaResult
  }>): void {
    commonCalculations.forEach(calc => {
      this.set(calc.formula, calc.lineItemId, calc.periodId, calc.context, calc.result)
    })
  }
}

// Global cache instance
export const calculationCache = new CalculationCache()

// Cache cleanup interval (run every 5 minutes)
if (typeof window !== 'undefined') {
  setInterval(() => {
    calculationCache.cleanup()
  }, 5 * 60 * 1000)
}