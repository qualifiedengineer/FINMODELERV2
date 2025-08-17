import { describe, it, expect } from 'vitest'
import { generateFinancialData } from '../../utils/financialDataGenerator'
import { timeScaleEngine } from '../../utils/timeScaleEngine'
import { AppConfig } from '../../types/financial'

describe('Performance Tests - Data Generation', () => {
  const baseConfig: AppConfig = {
    statementType: 'income-statement',
    industry: 'Technology',
    timeScale: 'Monthly',
    companySize: 'Enterprise'
  }

  it('should generate large datasets within performance limits', () => {
    const startTime = performance.now()
    
    const data = generateFinancialData(baseConfig)
    
    const endTime = performance.now()
    const executionTime = endTime - startTime

    // Should complete within 500ms
    expect(executionTime).toBeLessThan(500)
    
    // Should generate substantial data
    expect(data.columns.length).toBeGreaterThan(60) // 5 years monthly
    expect(data.rows.length).toBeGreaterThan(20) // Multiple line items
    
    // Verify data integrity
    expect(data.rows.every(row => row.values.length === data.columns.length)).toBe(true)
  })

  it('should handle multiple concurrent data generations efficiently', async () => {
    const configs = [
      { ...baseConfig, industry: 'Technology' },
      { ...baseConfig, industry: 'Healthcare' },
      { ...baseConfig, industry: 'Manufacturing' },
      { ...baseConfig, industry: 'Financial Services' },
      { ...baseConfig, industry: 'Retail' }
    ]

    const startTime = performance.now()
    
    const results = await Promise.all(
      configs.map(config => 
        new Promise(resolve => {
          const data = generateFinancialData(config)
          resolve(data)
        })
      )
    )
    
    const endTime = performance.now()
    const executionTime = endTime - startTime

    // Should complete all generations within 1 second
    expect(executionTime).toBeLessThan(1000)
    expect(results).toHaveLength(5)
    
    // All results should be valid
    results.forEach(result => {
      expect(result).toBeDefined()
      expect((result as any).rows.length).toBeGreaterThan(0)
    })
  })

  it('should scale time conversion operations efficiently', () => {
    const largeData = generateFinancialData(baseConfig)
    
    const startTime = performance.now()
    
    // Convert from monthly to quarterly
    const quarterlyData = timeScaleEngine.convertTimeScale(
      largeData,
      'Monthly',
      'Quarterly',
      'income-statement',
      '5-Year Projection'
    )
    
    const endTime = performance.now()
    const executionTime = endTime - startTime

    // Should complete conversion within 200ms
    expect(executionTime).toBeLessThan(200)
    
    // Verify conversion accuracy
    expect(quarterlyData.columns.length).toBeLessThan(largeData.columns.length)
    expect(quarterlyData.rows.length).toBe(largeData.rows.length)
  })

  it('should handle memory efficiently with large datasets', () => {
    const initialMemory = process.memoryUsage().heapUsed

    // Generate multiple large datasets
    const datasets = []
    for (let i = 0; i < 10; i++) {
      const config = {
        ...baseConfig,
        industry: ['Technology', 'Healthcare', 'Manufacturing'][i % 3]
      }
      datasets.push(generateFinancialData(config))
    }

    const peakMemory = process.memoryUsage().heapUsed
    const memoryIncrease = peakMemory - initialMemory

    // Memory increase should be reasonable (less than 100MB)
    expect(memoryIncrease).toBeLessThan(100 * 1024 * 1024)
    
    // Verify all datasets are valid
    expect(datasets).toHaveLength(10)
    datasets.forEach(dataset => {
      expect(dataset.rows.length).toBeGreaterThan(0)
      expect(dataset.columns.length).toBeGreaterThan(0)
    })
  })

  it('should optimize repeated calculations', () => {
    const data = generateFinancialData(baseConfig)
    
    // Measure time for first calculation
    const startTime1 = performance.now()
    const result1 = timeScaleEngine.convertTimeScale(
      data,
      'Monthly',
      'Quarterly',
      'income-statement',
      '5-Year Projection'
    )
    const endTime1 = performance.now()
    const firstCalculation = endTime1 - startTime1

    // Measure time for second identical calculation
    const startTime2 = performance.now()
    const result2 = timeScaleEngine.convertTimeScale(
      data,
      'Monthly',
      'Quarterly',
      'income-statement',
      '5-Year Projection'
    )
    const endTime2 = performance.now()
    const secondCalculation = endTime2 - startTime2

    // Second calculation should be faster (caching effect)
    expect(secondCalculation).toBeLessThanOrEqual(firstCalculation)
    
    // Results should be identical
    expect(result1.columns).toEqual(result2.columns)
    expect(result1.rows.length).toBe(result2.rows.length)
  })

  it('should handle edge cases without performance degradation', () => {
    const edgeCases = [
      { ...baseConfig, companySize: 'Startup', timeScale: 'Monthly' },
      { ...baseConfig, companySize: 'Enterprise', timeScale: 'Annual' },
      { ...baseConfig, industry: 'Other', statementType: 'balance-sheet' as const },
      { ...baseConfig, industry: 'Energy', statementType: 'cash-flow-statement' as const }
    ]

    const startTime = performance.now()
    
    const results = edgeCases.map(config => generateFinancialData(config))
    
    const endTime = performance.now()
    const executionTime = endTime - startTime

    // Should handle all edge cases within 1 second
    expect(executionTime).toBeLessThan(1000)
    
    // All results should be valid
    results.forEach(result => {
      expect(result.rows.length).toBeGreaterThan(0)
      expect(result.columns.length).toBeGreaterThan(0)
      
      // Check data integrity
      result.rows.forEach(row => {
        expect(row.values.length).toBe(result.columns.length)
        expect(row.values.every(val => Number.isFinite(val))).toBe(true)
      })
    })
  })

  it('should maintain performance with complex calculations', () => {
    const data = generateFinancialData(baseConfig)
    
    const startTime = performance.now()
    
    // Perform multiple complex operations
    const operations = [
      () => timeScaleEngine.convertTimeScale(data, 'Monthly', 'Quarterly', 'income-statement', '5-Year Projection'),
      () => timeScaleEngine.convertTimeScale(data, 'Monthly', 'Annual', 'income-statement', '5-Year Projection'),
      () => timeScaleEngine.validateConversion(data, data, 'Monthly', 'Monthly'),
      () => data.rows.filter(row => row.isCalculated).map(row => row.formula),
      () => data.rows.reduce((sum, row) => sum + row.values.reduce((a, b) => a + b, 0), 0)
    ]
    
    operations.forEach(operation => operation())
    
    const endTime = performance.now()
    const executionTime = endTime - startTime

    // Complex operations should complete within 300ms
    expect(executionTime).toBeLessThan(300)
  })

  it('should handle stress testing with rapid successive calls', () => {
    const startTime = performance.now()
    
    // Rapid successive calls
    for (let i = 0; i < 50; i++) {
      const config = {
        ...baseConfig,
        companySize: ['Startup', 'Small', 'Medium', 'Large', 'Enterprise'][i % 5] as any
      }
      const data = generateFinancialData(config)
      expect(data.rows.length).toBeGreaterThan(0)
    }
    
    const endTime = performance.now()
    const executionTime = endTime - startTime

    // 50 rapid calls should complete within 2 seconds
    expect(executionTime).toBeLessThan(2000)
  })
})