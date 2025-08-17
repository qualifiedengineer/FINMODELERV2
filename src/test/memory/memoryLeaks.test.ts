import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { generateFinancialData } from '../../utils/financialDataGenerator'
import { timeScaleEngine } from '../../utils/timeScaleEngine'
import { generateCellExplanation } from '../../utils/cellExplanationGenerator'
import { AppConfig } from '../../types/financial'

describe('Memory Leak Tests', () => {
  let initialMemory: NodeJS.MemoryUsage
  
  beforeEach(() => {
    // Force garbage collection if available
    if (global.gc) {
      global.gc()
    }
    initialMemory = process.memoryUsage()
  })

  afterEach(() => {
    // Force garbage collection after each test
    if (global.gc) {
      global.gc()
    }
  })

  const baseConfig: AppConfig = {
    statementType: 'income-statement',
    industry: 'Technology',
    timeScale: 'Quarterly',
    companySize: 'Medium'
  }

  it('should not leak memory during repeated data generation', () => {
    const iterations = 100
    
    for (let i = 0; i < iterations; i++) {
      const data = generateFinancialData(baseConfig)
      
      // Use the data to ensure it's not optimized away
      expect(data.rows.length).toBeGreaterThan(0)
      
      // Clear reference
      data.rows.length = 0
      data.columns.length = 0
    }

    // Force garbage collection
    if (global.gc) {
      global.gc()
    }

    const finalMemory = process.memoryUsage()
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed

    // Memory increase should be minimal (less than 10MB)
    expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024)
  })

  it('should not leak memory during time scale conversions', () => {
    const data = generateFinancialData(baseConfig)
    const iterations = 50

    for (let i = 0; i < iterations; i++) {
      const converted = timeScaleEngine.convertTimeScale(
        data,
        'Quarterly',
        'Monthly',
        'income-statement',
        '5-Year Projection'
      )
      
      // Use the converted data
      expect(converted.columns.length).toBeGreaterThan(data.columns.length)
      
      // Clear references
      converted.rows.length = 0
      converted.columns.length = 0
    }

    if (global.gc) {
      global.gc()
    }

    const finalMemory = process.memoryUsage()
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed

    // Memory increase should be minimal
    expect(memoryIncrease).toBeLessThan(15 * 1024 * 1024)
  })

  it('should not leak memory during cell explanation generation', async () => {
    const data = generateFinancialData(baseConfig)
    const selectedCell = {
      rowIndex: 0,
      colIndex: 1,
      rowData: data.rows[0],
      columnName: data.columns[1],
      value: data.rows[0].values[1]
    }

    const iterations = 30

    for (let i = 0; i < iterations; i++) {
      try {
        const explanation = await generateCellExplanation(selectedCell, null, baseConfig)
        
        // Use the explanation
        expect(explanation.explanation).toBeDefined()
        
        // Clear reference
        explanation.explanation = ''
        explanation.insights = []
      } catch (error) {
        // Handle API errors gracefully in memory tests
        expect(error).toBeDefined()
      }
    }

    if (global.gc) {
      global.gc()
    }

    const finalMemory = process.memoryUsage()
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed

    // Memory increase should be minimal
    expect(memoryIncrease).toBeLessThan(5 * 1024 * 1024)
  })

  it('should handle large object creation and cleanup', () => {
    const largeObjects: any[] = []
    const iterations = 20

    for (let i = 0; i < iterations; i++) {
      // Create large financial datasets
      const largeConfig = {
        ...baseConfig,
        timeScale: 'Monthly' as const
      }
      
      const largeData = generateFinancialData(largeConfig)
      
      // Create additional large objects
      const largeObject = {
        data: largeData,
        metadata: {
          created: new Date(),
          id: `test-${i}`,
          calculations: new Array(1000).fill(0).map((_, idx) => ({
            id: idx,
            formula: `SUM(A${idx}:B${idx})`,
            result: Math.random() * 1000
          }))
        }
      }
      
      largeObjects.push(largeObject)
      
      // Periodically clean up
      if (i % 5 === 0) {
        largeObjects.splice(0, largeObjects.length / 2)
        if (global.gc) {
          global.gc()
        }
      }
    }

    // Clear all objects
    largeObjects.length = 0

    if (global.gc) {
      global.gc()
    }

    const finalMemory = process.memoryUsage()
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed

    // Memory increase should be reasonable
    expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024)
  })

  it('should not leak memory with circular references', () => {
    const objects: any[] = []
    const iterations = 50

    for (let i = 0; i < iterations; i++) {
      const data = generateFinancialData(baseConfig)
      
      // Create circular references
      const obj1 = { id: i, data, ref: null as any }
      const obj2 = { id: i + 1000, data, ref: obj1 }
      obj1.ref = obj2

      objects.push(obj1, obj2)
      
      // Break circular references periodically
      if (i % 10 === 0) {
        objects.forEach(obj => {
          if (obj.ref) {
            obj.ref = null
          }
        })
        objects.length = 0
      }
    }

    // Clean up remaining objects
    objects.forEach(obj => {
      if (obj.ref) {
        obj.ref = null
      }
    })
    objects.length = 0

    if (global.gc) {
      global.gc()
    }

    const finalMemory = process.memoryUsage()
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed

    // Memory increase should be minimal
    expect(memoryIncrease).toBeLessThan(20 * 1024 * 1024)
  })

  it('should handle event listener cleanup', () => {
    const eventTargets: any[] = []
    const iterations = 100

    for (let i = 0; i < iterations; i++) {
      // Simulate DOM-like event targets
      const target = {
        listeners: new Map(),
        addEventListener: function(event: string, handler: Function) {
          if (!this.listeners.has(event)) {
            this.listeners.set(event, [])
          }
          this.listeners.get(event).push(handler)
        },
        removeEventListener: function(event: string, handler: Function) {
          if (this.listeners.has(event)) {
            const handlers = this.listeners.get(event)
            const index = handlers.indexOf(handler)
            if (index > -1) {
              handlers.splice(index, 1)
            }
          }
        },
        cleanup: function() {
          this.listeners.clear()
        }
      }

      // Add event listeners
      const handler1 = () => generateFinancialData(baseConfig)
      const handler2 = () => timeScaleEngine.convertTimeScale({} as any, 'Monthly', 'Quarterly', 'income-statement', '5-Year')
      
      target.addEventListener('test1', handler1)
      target.addEventListener('test2', handler2)
      
      eventTargets.push(target)
      
      // Periodically clean up
      if (i % 20 === 0) {
        eventTargets.forEach(t => t.cleanup())
        eventTargets.length = 0
      }
    }

    // Final cleanup
    eventTargets.forEach(target => target.cleanup())
    eventTargets.length = 0

    if (global.gc) {
      global.gc()
    }

    const finalMemory = process.memoryUsage()
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsage

    // Memory increase should be minimal
    expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024)
  })

  it('should handle promise cleanup properly', async () => {
    const promises: Promise<any>[] = []
    const iterations = 50

    for (let i = 0; i < iterations; i++) {
      const promise = new Promise((resolve, reject) => {
        setTimeout(() => {
          try {
            const data = generateFinancialData(baseConfig)
            resolve(data)
          } catch (error) {
            reject(error)
          }
        }, Math.random() * 10)
      })

      promises.push(promise)
      
      // Resolve some promises
      if (i % 10 === 0) {
        await Promise.allSettled(promises.splice(0, promises.length / 2))
      }
    }

    // Wait for all remaining promises
    await Promise.allSettled(promises)
    promises.length = 0

    if (global.gc) {
      global.gc()
    }

    const finalMemory = process.memoryUsage()
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed

    // Memory increase should be minimal
    expect(memoryIncrease).toBeLessThan(15 * 1024 * 1024)
  })

  it('should monitor memory usage over time', async () => {
    const memorySnapshots: number[] = []
    const iterations = 20

    for (let i = 0; i < iterations; i++) {
      // Perform memory-intensive operations
      const data = generateFinancialData(baseConfig)
      const converted = timeScaleEngine.convertTimeScale(
        data,
        'Quarterly',
        'Monthly',
        'income-statement',
        '5-Year Projection'
      )
      
      // Take memory snapshot
      const currentMemory = process.memoryUsage().heapUsed
      memorySnapshots.push(currentMemory)
      
      // Clean up
      data.rows.length = 0
      converted.rows.length = 0
      
      if (i % 5 === 0 && global.gc) {
        global.gc()
      }
      
      // Small delay to allow cleanup
      await new Promise(resolve => setTimeout(resolve, 10))
    }

    // Analyze memory trend
    const firstHalf = memorySnapshots.slice(0, iterations / 2)
    const secondHalf = memorySnapshots.slice(iterations / 2)
    
    const firstHalfAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length
    const secondHalfAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length
    
    // Memory usage should not continuously increase
    const memoryGrowthRate = (secondHalfAvg - firstHalfAvg) / firstHalfAvg
    expect(memoryGrowthRate).toBeLessThan(0.5) // Less than 50% growth
  })
})