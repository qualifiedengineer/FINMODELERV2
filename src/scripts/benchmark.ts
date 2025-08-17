#!/usr/bin/env tsx

import { FormulaEngine } from '../lib/formulaEngine'
import { calculationCache, CalculationCache } from '../lib/calculationCache'
import { backgroundProcessor } from '../lib/backgroundProcessor'

// Simple benchmark runner
class SimpleBenchmark {
  private startTime: number = 0

  start(): void {
    this.startTime = performance.now()
  }

  end(): number {
    return performance.now() - this.startTime
  }
}

async function runBenchmarks() {
  console.log('🚀 Starting Performance Benchmarks\n')

  const benchmark = new SimpleBenchmark()
  const formulaEngine = new FormulaEngine()

  // Test 1: Basic Formula Performance
  console.log('📊 Test 1: Basic Formula Performance')
  benchmark.start()
  
  for (let i = 0; i < 1000; i++) {
    formulaEngine.setData('Revenue', 'Q1', 100000 + i)
    formulaEngine.setData('Expenses', 'Q1', 80000 + i)
    const result = formulaEngine.calculateFormula('Revenue - Expenses', 'Profit', 'Q1')
    if (!result.isValid) {
      console.error('Calculation failed:', result.errors)
    }
  }
  
  const basicDuration = benchmark.end()
  console.log(`✅ 1,000 basic calculations: ${basicDuration.toFixed(2)}ms`)
  console.log(`   Average: ${(basicDuration / 1000).toFixed(3)}ms per calculation\n`)

  // Test 2: Complex Formula Performance
  console.log('🧮 Test 2: Complex Formula Performance')
  benchmark.start()
  
  const complexFormula = 'Revenue * 0.8 - Expenses + ABS(Revenue - Expenses) / 2'
  for (let i = 0; i < 500; i++) {
    formulaEngine.setData('Revenue', 'Q1', 100000 + i)
    formulaEngine.setData('Expenses', 'Q1', 80000 + i)
    const result = formulaEngine.calculateFormula(complexFormula, 'ComplexMetric', 'Q1')
    if (!result.isValid) {
      console.error('Complex calculation failed:', result.errors)
    }
  }
  
  const complexDuration = benchmark.end()
  console.log(`✅ 500 complex calculations: ${complexDuration.toFixed(2)}ms`)
  console.log(`   Average: ${(complexDuration / 500).toFixed(3)}ms per calculation\n`)

  // Test 3: Cache Performance
  console.log('💾 Test 3: Cache Performance')
  const cache = new CalculationCache(100, 30)
  
  // Cold run
  benchmark.start()
  for (let i = 0; i < 1000; i++) {
    formulaEngine.calculateFormula('Revenue + Expenses', 'Total', 'Q1', { Revenue: 100, Expenses: 80 })
  }
  const coldDuration = benchmark.end()
  
  // Warm run with cache
  benchmark.start()
  for (let i = 0; i < 1000; i++) {
    const cached = cache.get('Revenue + Expenses', 'Total', 'Q1', { Revenue: 100, Expenses: 80 })
    if (!cached) {
      const result = formulaEngine.calculateFormula('Revenue + Expenses', 'Total', 'Q1', { Revenue: 100, Expenses: 80 })
      cache.set('Revenue + Expenses', 'Total', 'Q1', { Revenue: 100, Expenses: 80 }, result)
    }
  }
  const warmDuration = benchmark.end()
  
  const stats = cache.getStats()
  console.log(`✅ Cold run: ${coldDuration.toFixed(2)}ms`)
  console.log(`✅ Warm run: ${warmDuration.toFixed(2)}ms`)
  console.log(`🚀 Speedup: ${(coldDuration / warmDuration).toFixed(2)}x`)
  console.log(`📈 Cache hit rate: ${(stats.hitRate * 100).toFixed(1)}%\n`)

  // Test 4: Memory Usage
  console.log('🧠 Test 4: Memory Usage')
  const initialMemory = process.memoryUsage?.()?.heapUsed || 0
  
  // Create many calculations
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < 100; i++) {
      formulaEngine.setData(`Item${i}`, 'Q1', i * 1000)
      formulaEngine.calculateFormula(`Item${i} * 1.1`, `Calculated${i}`, 'Q1')
    }
  }
  
  const finalMemory = process.memoryUsage?.()?.heapUsed || 0
  const memoryIncrease = finalMemory - initialMemory
  
  console.log(`✅ Memory increase: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`)
  console.log(`📊 Final heap size: ${(finalMemory / 1024 / 1024).toFixed(2)}MB\n`)

  // Test 5: Formula Parsing Performance
  console.log('🔍 Test 5: Formula Parsing Performance')
  const formulas = [
    'A + B',
    'A * B / C',
    '(A + B) * (C - D)',
    'ABS(A - B) + MAX(C, D)',
    'Revenue * (1 - TaxRate) + Depreciation'
  ]
  
  benchmark.start()
  for (let i = 0; i < 200; i++) {
    formulas.forEach(formula => {
      const parseResult = formulaEngine.parseFormula(formula)
      if (!parseResult.isValid) {
        console.error('Parse failed:', parseResult.errors)
      }
    })
  }
  const parseDuration = benchmark.end()
  
  console.log(`✅ ${formulas.length * 200} formula parses: ${parseDuration.toFixed(2)}ms`)
  console.log(`   Average: ${(parseDuration / (formulas.length * 200)).toFixed(3)}ms per parse\n`)

  console.log('🎉 All benchmarks completed successfully!')
  console.log('\n📋 Summary:')
  console.log(`   Basic calculations: ${(basicDuration / 1000).toFixed(3)}ms avg`)
  console.log(`   Complex calculations: ${(complexDuration / 500).toFixed(3)}ms avg`)
  console.log(`   Cache speedup: ${(coldDuration / warmDuration).toFixed(2)}x`)
  console.log(`   Memory usage: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`)
  console.log(`   Parse performance: ${(parseDuration / (formulas.length * 200)).toFixed(3)}ms avg`)
}

// Run benchmarks if this file is executed directly
if (require.main === module) {
  runBenchmarks().catch(console.error)
}

export { runBenchmarks }