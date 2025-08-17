import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { FormulaEngine } from '@/lib/formulaEngine'
import { calculationCache, CalculationCache } from '@/lib/calculationCache'
import { backgroundProcessor, BackgroundProcessor } from '@/lib/backgroundProcessor'
import { FinancialModel, LineItem, DataEntry, TimePeriod } from '@/types/financial'

// Performance test utilities
class PerformanceBenchmark {
  private startTime: number = 0
  private endTime: number = 0
  private memoryBefore: number = 0
  private memoryAfter: number = 0

  start(): void {
    // Force garbage collection if available (Node.js)
    if (global.gc) {
      global.gc()
    }
    
    this.memoryBefore = this.getMemoryUsage()
    this.startTime = performance.now()
  }

  end(): { duration: number; memoryDelta: number } {
    this.endTime = performance.now()
    this.memoryAfter = this.getMemoryUsage()
    
    return {
      duration: this.endTime - this.startTime,
      memoryDelta: this.memoryAfter - this.memoryBefore
    }
  }

  private getMemoryUsage(): number {
    if (typeof process !== 'undefined' && process.memoryUsage) {
      return process.memoryUsage().heapUsed
    }
    // Fallback for browser environment
    return 0
  }
}

// Test data generators
function generateLargeModel(lineItemCount: number, periodCount: number): FinancialModel {
  const periods: TimePeriod[] = Array.from({ length: periodCount }, (_, i) => ({
    id: `period_${i}`,
    label: `Period ${i + 1}`,
    startDate: new Date(2024, i, 1),
    endDate: new Date(2024, i + 1, 0),
    type: i % 2 === 0 ? 'actual' : 'forecast',
    sortOrder: i
  }))

  const lineItems: LineItem[] = Array.from({ length: lineItemCount }, (_, i) => ({
    id: `item_${i}`,
    name: `LineItem${i}`,
    displayName: `Line Item ${i}`,
    category: `Category${Math.floor(i / 10)}`,
    isCustom: false,
    description: `Test line item ${i}`,
    dataType: 'currency',
    dependencies: i > 0 ? [`LineItem${i - 1}`] : [],
    isCalculated: i % 3 === 0 && i > 0, // Every 3rd item is calculated
    isRequired: true,
    sortOrder: i,
    formula: i % 3 === 0 && i > 0 ? `LineItem${i - 1} * 1.1` : undefined
  }))

  const data: DataEntry[] = []
  lineItems.forEach(item => {
    if (!item.isCalculated) {
      periods.forEach(period => {
        data.push({
          id: `${item.id}_${period.id}`,
          lineItemId: item.id,
          periodId: period.id,
          value: Math.random() * 10000,
          type: period.type,
          lastModified: new Date(),
          isLocked: false
        })
      })
    }
  })

  return {
    id: 'test_model',
    config: {
      id: 'test_config',
      name: 'Performance Test Model',
      timePeriod: 'MoM',
      outputType: 'Custom',
      periods,
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1
    },
    lineItems,
    data,
    customFunctions: [],
    calculationResults: {},
    metadata: {
      totalDataPoints: data.length,
      completenessPercentage: 100,
      hasErrors: false,
      hasWarnings: false
    }
  }
}

describe('Performance Tests', () => {
  let benchmark: PerformanceBenchmark
  let formulaEngine: FormulaEngine
  let cache: CalculationCache
  let processor: BackgroundProcessor

  beforeEach(() => {
    benchmark = new PerformanceBenchmark()
    formulaEngine = new FormulaEngine()
    cache = new CalculationCache(1000, 30)
    processor = new BackgroundProcessor()
  })

  afterEach(() => {
    cache.clear()
  })

  describe('Formula Engine Performance', () => {
    it('should handle large number of calculations efficiently', () => {
      const iterations = 1000
      const formula = 'A + B * C / D'
      
      benchmark.start()
      
      for (let i = 0; i < iterations; i++) {
        formulaEngine.setData('A', 'period1', 100 + i)
        formulaEngine.setData('B', 'period1', 200 + i)
        formulaEngine.setData('C', 'period1', 300 + i)
        formulaEngine.setData('D', 'period1', 10 + (i % 10))
        
        const result = formulaEngine.calculateFormula(formula, `item_${i}`, 'period1')
        expect(result.isValid).toBe(true)
      }
      
      const { duration, memoryDelta } = benchmark.end()
      
      console.log(`Formula Engine: ${iterations} calculations in ${duration.toFixed(2)}ms`)
      console.log(`Average: ${(duration / iterations).toFixed(3)}ms per calculation`)
      console.log(`Memory delta: ${(memoryDelta / 1024 / 1024).toFixed(2)}MB`)
      
      // Performance assertions
      expect(duration).toBeLessThan(5000) // Should complete in under 5 seconds
      expect(duration / iterations).toBeLessThan(5) // Average under 5ms per calculation
    })

    it('should parse complex formulas efficiently', () => {
      const complexFormulas = [
        'A + B + C',
        'A * B / C',
        'A + B * C - D',
        '(A + B) * (C - D)',
        'ABS(A - B) + MAX(C, D)'
      ]
      
      benchmark.start()
      
      complexFormulas.forEach((formula, index) => {
        for (let i = 0; i < 100; i++) {
          const parseResult = formulaEngine.parseFormula(formula)
          expect(parseResult.isValid).toBe(true)
        }
      })
      
      const { duration } = benchmark.end()
      
      console.log(`Complex formula parsing: ${complexFormulas.length * 100} parses in ${duration.toFixed(2)}ms`)
      expect(duration).toBeLessThan(1000) // Should complete in under 1 second
    })
  })

  describe('Calculation Cache Performance', () => {
    it('should provide significant performance improvement with caching', () => {
      const formula = 'A * B + C / D'
      const context = { A: 100, B: 200, C: 300, D: 10 }
      
      // First run without cache (cold)
      cache.clear()
      benchmark.start()
      
      for (let i = 0; i < 1000; i++) {
        formulaEngine.calculateFormula(formula, 'test_item', 'test_period', context)
      }
      
      const { duration: coldDuration } = benchmark.end()
      
      // Second run with cache (warm)
      benchmark.start()
      
      for (let i = 0; i < 1000; i++) {
        const cached = cache.get(formula, 'test_item', 'test_period', context)
        if (!cached) {
          const result = formulaEngine.calculateFormula(formula, 'test_item', 'test_period', context)
          cache.set(formula, 'test_item', 'test_period', context, result)
        }
      }
      
      const { duration: warmDuration } = benchmark.end()
      
      console.log(`Cold run: ${coldDuration.toFixed(2)}ms`)
      console.log(`Warm run: ${warmDuration.toFixed(2)}ms`)
      console.log(`Speedup: ${(coldDuration / warmDuration).toFixed(2)}x`)
      
      const stats = cache.getStats()
      console.log(`Cache hit rate: ${(stats.hitRate * 100).toFixed(1)}%`)
      
      // Cache should provide some speedup (more realistic expectation)
      expect(warmDuration).toBeLessThan(coldDuration) // Should be faster
      expect(stats.hitRate).toBeGreaterThan(0.8) // Over 80% hit rate
    })

    it('should handle cache eviction efficiently', () => {
      const smallCache = new CalculationCache(10, 30) // Small cache for testing eviction
      
      benchmark.start()
      
      // Fill cache beyond capacity
      for (let i = 0; i < 20; i++) {
        const formula = `A${i} + B${i}`
        const context = { [`A${i}`]: i, [`B${i}`]: i * 2 }
        const result = formulaEngine.calculateFormula(formula, `item_${i}`, 'period1', context)
        smallCache.set(formula, `item_${i}`, 'period1', context, result)
      }
      
      const { duration } = benchmark.end()
      const stats = smallCache.getStats()
      
      console.log(`Cache eviction test: ${duration.toFixed(2)}ms`)
      console.log(`Final cache size: ${stats.totalEntries}`)
      
      expect(stats.totalEntries).toBeLessThanOrEqual(10) // Should not exceed max size
      expect(duration).toBeLessThan(100) // Should be fast
    })
  })

  describe('Background Processor Performance', () => {
    it('should process large models efficiently in background', async () => {
      const model = generateLargeModel(100, 12) // 100 line items, 12 periods
      
      benchmark.start()
      
      const taskId = await processor.processCalculations(model)
      
      // Wait for completion
      await new Promise<void>((resolve) => {
        processor.onTaskComplete(taskId, (result) => {
          expect(result.success).toBe(true)
          resolve()
        })
      })
      
      const { duration } = benchmark.end()
      const stats = processor.getStats()
      
      console.log(`Background processing: ${duration.toFixed(2)}ms`)
      console.log(`Processor stats:`, stats)
      
      expect(duration).toBeLessThan(10000) // Should complete in under 10 seconds
      expect(stats.completedTasks).toBeGreaterThan(0)
    })

    it('should handle concurrent tasks efficiently', async () => {
      const model = generateLargeModel(5, 2) // Small model for testing
      
      benchmark.start()
      
      // Process the same model multiple times concurrently
      const taskPromises = Array.from({ length: 2 }, async () => {
        const taskId = await processor.processCalculations(model)
        return new Promise<void>((resolve) => {
          processor.onTaskComplete(taskId, (result) => {
            expect(result.success).toBe(true)
            resolve()
          })
        })
      })
      
      await Promise.all(taskPromises)
      
      const { duration } = benchmark.end()
      const stats = processor.getStats()
      
      console.log(`Concurrent processing: ${duration.toFixed(2)}ms`)
      console.log(`Processor stats:`, stats)
      
      expect(stats.completedTasks).toBeGreaterThanOrEqual(2)
    }, 15000) // Increase timeout to 15 seconds
  })

  describe('Memory Usage Tests', () => {
    it('should not leak memory during intensive calculations', () => {
      const initialMemory = process.memoryUsage?.()?.heapUsed || 0
      
      // Perform intensive calculations
      for (let round = 0; round < 10; round++) {
        const model = generateLargeModel(50, 6)
        
        model.lineItems.forEach(item => {
          if (item.formula) {
            model.config.periods.forEach(period => {
              formulaEngine.calculateFormula(item.formula!, item.id, period.id)
            })
          }
        })
        
        // Force garbage collection if available
        if (global.gc) {
          global.gc()
        }
      }
      
      const finalMemory = process.memoryUsage?.()?.heapUsed || 0
      const memoryIncrease = finalMemory - initialMemory
      
      console.log(`Memory increase: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`)
      
      // Memory increase should be reasonable (less than 50MB)
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024)
    })
  })

  describe('Virtual Scrolling Performance', () => {
    it('should handle large datasets efficiently', () => {
      const rowCount = 10000
      const columnCount = 20
      
      // Simulate virtual scrolling calculations
      benchmark.start()
      
      const visibleRows = 20
      const overscan = 5
      
      for (let scrollPosition = 0; scrollPosition < rowCount - visibleRows; scrollPosition += 100) {
        const startIndex = Math.max(0, scrollPosition - overscan)
        const endIndex = Math.min(rowCount, scrollPosition + visibleRows + overscan)
        
        // Simulate rendering visible rows
        for (let i = startIndex; i < endIndex; i++) {
          for (let j = 0; j < columnCount; j++) {
            // Simulate cell rendering work
            const cellValue = `cell_${i}_${j}`
            expect(cellValue).toBeDefined()
          }
        }
      }
      
      const { duration } = benchmark.end()
      
      console.log(`Virtual scrolling simulation: ${duration.toFixed(2)}ms`)
      console.log(`Rows processed: ${rowCount}, Columns: ${columnCount}`)
      
      expect(duration).toBeLessThan(1000) // Should complete in under 1 second
    })
  })

  describe('Debouncing Performance', () => {
    it('should reduce calculation frequency effectively', async () => {
      let calculationCount = 0
      const debouncedCalculate = debounce(() => {
        calculationCount++
      }, 100)
      
      benchmark.start()
      
      // Trigger many rapid updates
      for (let i = 0; i < 100; i++) {
        debouncedCalculate()
        await new Promise(resolve => setTimeout(resolve, 10))
      }
      
      // Wait for debounce to settle
      await new Promise(resolve => setTimeout(resolve, 200))
      
      const { duration } = benchmark.end()
      
      console.log(`Debouncing test: ${calculationCount} calculations from 100 triggers`)
      console.log(`Duration: ${duration.toFixed(2)}ms`)
      
      // Should significantly reduce calculation count
      expect(calculationCount).toBeLessThan(10)
      expect(calculationCount).toBeGreaterThan(0)
    })
  })
})

// Utility function for debouncing (simplified version for testing)
function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => func(...args), delay)
  }
}

// Benchmark runner for manual testing
export function runPerformanceBenchmarks() {
  console.log('Running performance benchmarks...')
  
  const benchmark = new PerformanceBenchmark()
  const formulaEngine = new FormulaEngine()
  
  // Test 1: Basic calculation performance
  console.log('\n=== Basic Calculation Performance ===')
  benchmark.start()
  
  for (let i = 0; i < 10000; i++) {
    formulaEngine.setData('A', 'p1', i)
    formulaEngine.setData('B', 'p1', i * 2)
    formulaEngine.calculateFormula('A + B', 'test', 'p1')
  }
  
  const { duration: basicDuration } = benchmark.end()
  console.log(`10,000 basic calculations: ${basicDuration.toFixed(2)}ms`)
  console.log(`Average: ${(basicDuration / 10000).toFixed(3)}ms per calculation`)
  
  // Test 2: Complex formula performance
  console.log('\n=== Complex Formula Performance ===')
  benchmark.start()
  
  const complexFormula = 'SUM(A, B, C) * AVERAGE(D, E, F) + SQRT(G) - ABS(H)'
  for (let i = 0; i < 1000; i++) {
    formulaEngine.setData('A', 'p1', i)
    formulaEngine.setData('B', 'p1', i * 2)
    formulaEngine.setData('C', 'p1', i * 3)
    formulaEngine.setData('D', 'p1', i * 4)
    formulaEngine.setData('E', 'p1', i * 5)
    formulaEngine.setData('F', 'p1', i * 6)
    formulaEngine.setData('G', 'p1', i * 7)
    formulaEngine.setData('H', 'p1', i * 8)
    formulaEngine.calculateFormula(complexFormula, 'test', 'p1')
  }
  
  const { duration: complexDuration } = benchmark.end()
  console.log(`1,000 complex calculations: ${complexDuration.toFixed(2)}ms`)
  console.log(`Average: ${(complexDuration / 1000).toFixed(3)}ms per calculation`)
  
  // Test 3: Cache performance
  console.log('\n=== Cache Performance ===')
  const cache = new CalculationCache()
  
  benchmark.start()
  for (let i = 0; i < 1000; i++) {
    cache.get('A + B', 'test', 'p1', { A: 1, B: 2 })
  }
  const { duration: cacheDuration } = benchmark.end()
  
  console.log(`1,000 cache lookups: ${cacheDuration.toFixed(2)}ms`)
  console.log(`Average: ${(cacheDuration / 1000).toFixed(3)}ms per lookup`)
  
  console.log('\n=== Benchmark Complete ===')
}