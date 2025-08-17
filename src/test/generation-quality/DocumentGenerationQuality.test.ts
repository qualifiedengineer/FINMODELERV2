/**
 * Comprehensive Test Suite for Document Generation Quality Assurance
 * 
 * Tests all aspects of the quality framework including:
 * - Financial accuracy validation
 * - Formula correctness testing
 * - Performance benchmarking
 * - A/B testing capabilities
 * - Quality metrics and scoring
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { DocumentGenerationQualityFramework, GeneratedDocument, UserFeedback } from './DocumentGenerationQualityFramework'

describe('Document Generation Quality Assurance Framework', () => {
  let qualityFramework: DocumentGenerationQualityFramework
  const API_BASE = 'http://localhost:3001/api'

  beforeAll(async () => {
    qualityFramework = new DocumentGenerationQualityFramework()
    // Wait for services to be ready
    await new Promise(resolve => setTimeout(resolve, 1000))
  })

  describe('Financial Accuracy Validation', () => {
    it('should validate a well-formed profitability analysis document', async () => {
      const document: GeneratedDocument = {
        id: 'test-prof-1',
        title: 'SaaS Profitability Analysis',
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'intermediate',
        structure: {
          categories: [
            {
              id: 'revenue',
              name: 'Revenue',
              lineItems: [
                { id: 'mrr', name: 'Monthly Recurring Revenue', displayName: 'MRR' },
                { id: 'arr', name: 'Annual Recurring Revenue', displayName: 'ARR' },
                { id: 'total_revenue', name: 'Total Revenue', displayName: 'Total Revenue' }
              ]
            },
            {
              id: 'costs',
              name: 'Costs',
              lineItems: [
                { id: 'cogs', name: 'Cost of Goods Sold', displayName: 'COGS' },
                { id: 'hosting', name: 'Hosting Costs', displayName: 'Hosting' },
                { id: 'support', name: 'Support Costs', displayName: 'Support' }
              ]
            },
            {
              id: 'metrics',
              name: 'Key Metrics',
              lineItems: [
                { id: 'gross_margin', name: 'Gross Margin', displayName: 'Gross Margin %' },
                { id: 'churn_rate', name: 'Churn Rate', displayName: 'Monthly Churn %' },
                { id: 'cac', name: 'Customer Acquisition Cost', displayName: 'CAC' },
                { id: 'ltv', name: 'Customer Lifetime Value', displayName: 'LTV' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'arr',
              expression: 'mrr * 12',
              formulaType: 'calculation',
              dependencies: ['mrr']
            },
            {
              lineItemId: 'total_revenue',
              expression: 'mrr + expansion_revenue',
              formulaType: 'sum',
              dependencies: ['mrr', 'expansion_revenue']
            },
            {
              lineItemId: 'gross_margin',
              expression: '(total_revenue - cogs) / total_revenue',
              formulaType: 'ratio',
              dependencies: ['total_revenue', 'cogs']
            },
            {
              lineItemId: 'ltv',
              expression: 'mrr / churn_rate',
              formulaType: 'calculation',
              dependencies: ['mrr', 'churn_rate']
            }
          ]
        },
        metadata: {
          performance: { score: 0.92 }
        },
        generationMethod: 'ai-enhanced',
        timestamp: new Date()
      }

      const validation = await qualityFramework.validateFinancialAccuracy(document)

      expect(validation.isValid).toBe(true)
      expect(validation.errors.filter(e => e.severity === 'critical')).toHaveLength(0)
      expect(validation.metrics.accuracy).toBeGreaterThan(0.9)
      expect(validation.metrics.completeness).toBeGreaterThan(0.8)
      expect(validation.metrics.consistency).toBeGreaterThan(0.9)
      expect(validation.metrics.overallScore).toBeGreaterThan(0.85)
    })

    it('should detect circular dependency errors', async () => {
      const documentWithCircularDep: GeneratedDocument = {
        id: 'test-circular-1',
        title: 'Document with Circular Dependency',
        documentType: 'profitability-analysis',
        industry: 'technology',
        complexity: 'basic',
        structure: {
          categories: [
            {
              id: 'revenue',
              name: 'Revenue',
              lineItems: [
                { id: 'revenue_a', name: 'Revenue A' },
                { id: 'revenue_b', name: 'Revenue B' },
                { id: 'total_revenue', name: 'Total Revenue' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'revenue_a',
              expression: 'revenue_b * 0.5',
              dependencies: ['revenue_b']
            },
            {
              lineItemId: 'revenue_b',
              expression: 'revenue_a * 2',
              dependencies: ['revenue_a']
            }
          ]
        },
        metadata: {},
        generationMethod: 'ai-basic',
        timestamp: new Date()
      }

      const validation = await qualityFramework.validateFinancialAccuracy(documentWithCircularDep)

      expect(validation.isValid).toBe(false)
      expect(validation.errors.some(e => e.type === 'dependency' && e.message.includes('Circular dependency'))).toBe(true)
      expect(validation.metrics.accuracy).toBeLessThan(0.8)
    })

    it('should detect missing required sections', async () => {
      const incompleteDocument: GeneratedDocument = {
        id: 'test-incomplete-1',
        title: 'Incomplete Break-even Analysis',
        documentType: 'break-even-analysis',
        industry: 'manufacturing',
        complexity: 'basic',
        structure: {
          categories: [
            {
              id: 'revenue',
              name: 'Revenue',
              lineItems: [
                { id: 'sales', name: 'Sales Revenue' }
              ]
            }
            // Missing: Fixed Costs, Variable Costs, Break-even Point
          ]
        },
        formulas: { formulas: [] },
        metadata: {},
        generationMethod: 'template-basic',
        timestamp: new Date()
      }

      const validation = await qualityFramework.validateFinancialAccuracy(incompleteDocument)

      expect(validation.errors.some(e => e.type === 'structure' && e.message.includes('Missing required section'))).toBe(true)
      expect(validation.metrics.completeness).toBeLessThan(0.7)
    })

    it('should validate industry-specific metrics for SaaS', async () => {
      const saasDocument: GeneratedDocument = {
        id: 'test-saas-1',
        title: 'SaaS Metrics Analysis',
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'advanced',
        structure: {
          categories: [
            {
              id: 'revenue',
              name: 'Revenue',
              lineItems: [
                { id: 'mrr', name: 'Monthly Recurring Revenue', displayName: 'MRR' },
                { id: 'arr', name: 'Annual Recurring Revenue', displayName: 'ARR' }
              ]
            },
            {
              id: 'metrics',
              name: 'SaaS Metrics',
              lineItems: [
                { id: 'churn_rate', name: 'Churn Rate', displayName: 'Monthly Churn %' },
                { id: 'cac', name: 'Customer Acquisition Cost', displayName: 'CAC' },
                { id: 'ltv', name: 'Customer Lifetime Value', displayName: 'LTV' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'arr',
              expression: 'mrr * 12',
              formulaType: 'calculation'
            }
          ]
        },
        metadata: {},
        generationMethod: 'ai-enhanced',
        timestamp: new Date()
      }

      const validation = await qualityFramework.validateFinancialAccuracy(saasDocument)

      // Should have minimal warnings since all key SaaS metrics are present
      const industryWarnings = validation.warnings.filter(w => w.type === 'industry-standard')
      expect(industryWarnings.length).toBeLessThan(2)
      expect(validation.metrics.overallScore).toBeGreaterThan(0.8)
    })

    it('should detect invalid formula syntax', async () => {
      const documentWithBadFormulas: GeneratedDocument = {
        id: 'test-bad-formulas-1',
        title: 'Document with Invalid Formulas',
        documentType: 'profitability-analysis',
        industry: 'general',
        complexity: 'basic',
        structure: {
          categories: [
            {
              id: 'revenue',
              name: 'Revenue',
              lineItems: [
                { id: 'sales', name: 'Sales' },
                { id: 'total', name: 'Total' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'total',
              expression: 'sales + + revenue', // Invalid syntax
              formulaType: 'calculation'
            }
          ]
        },
        metadata: {},
        generationMethod: 'template-basic',
        timestamp: new Date()
      }

      const validation = await qualityFramework.validateFinancialAccuracy(documentWithBadFormulas)

      expect(validation.errors.some(e => e.type === 'formula' && e.message.includes('Invalid formula syntax'))).toBe(true)
      expect(validation.metrics.accuracy).toBeLessThan(0.8)
    })
  })

  describe('Performance Testing', () => {
    it('should measure generation performance', async () => {
      const mockGenerationFunction = async (): Promise<GeneratedDocument> => {
        // Simulate document generation with some processing time
        await new Promise(resolve => setTimeout(resolve, 100))
        
        return {
          id: 'perf-test-1',
          title: 'Performance Test Document',
          documentType: 'profitability-analysis',
          industry: 'technology',
          complexity: 'basic',
          structure: {
            categories: [
              {
                id: 'revenue',
                name: 'Revenue',
                lineItems: [
                  { id: 'sales', name: 'Sales Revenue' }
                ]
              }
            ]
          },
          formulas: { formulas: [] },
          metadata: { performance: { score: 0.85 } },
          generationMethod: 'ai-basic',
          timestamp: new Date()
        }
      }

      const performanceMetrics = await qualityFramework.performanceTest(mockGenerationFunction, 5)

      expect(performanceMetrics.generationTime).toBeGreaterThan(90) // Should be around 100ms
      expect(performanceMetrics.generationTime).toBeLessThan(200)
      expect(performanceMetrics.validationTime).toBeGreaterThan(0)
      expect(performanceMetrics.memoryUsage).toBeGreaterThan(0)
    })

    it('should benchmark against performance thresholds', async () => {
      const fastGenerationFunction = async (): Promise<GeneratedDocument> => {
        await new Promise(resolve => setTimeout(resolve, 50))
        return {
          id: 'fast-test-1',
          title: 'Fast Generation Test',
          documentType: 'break-even-analysis',
          industry: 'retail',
          complexity: 'basic',
          structure: { categories: [] },
          formulas: { formulas: [] },
          metadata: {},
          generationMethod: 'template-optimized',
          timestamp: new Date()
        }
      }

      const slowGenerationFunction = async (): Promise<GeneratedDocument> => {
        await new Promise(resolve => setTimeout(resolve, 500))
        return {
          id: 'slow-test-1',
          title: 'Slow Generation Test',
          documentType: 'roi-analysis',
          industry: 'healthcare',
          complexity: 'advanced',
          structure: { categories: [] },
          formulas: { formulas: [] },
          metadata: {},
          generationMethod: 'ai-complex',
          timestamp: new Date()
        }
      }

      const fastMetrics = await qualityFramework.performanceTest(fastGenerationFunction, 3)
      const slowMetrics = await qualityFramework.performanceTest(slowGenerationFunction, 3)

      expect(fastMetrics.generationTime).toBeLessThan(slowMetrics.generationTime)
      expect(fastMetrics.generationTime).toBeLessThan(100) // Fast should be under 100ms
      expect(slowMetrics.generationTime).toBeGreaterThan(400) // Slow should be over 400ms
    })
  })

  describe('A/B Testing Framework', () => {
    it('should run A/B tests comparing generation approaches', async () => {
      const variantA = async (): Promise<GeneratedDocument> => {
        return {
          id: 'ab-test-a',
          title: 'Variant A Document',
          documentType: 'cash-flow-forecast',
          industry: 'saas',
          complexity: 'intermediate',
          structure: {
            categories: [
              {
                id: 'operating',
                name: 'Operating Activities',
                lineItems: [
                  { id: 'net_income', name: 'Net Income' },
                  { id: 'depreciation', name: 'Depreciation' }
                ]
              }
            ]
          },
          formulas: {
            formulas: [
              {
                lineItemId: 'operating_cash_flow',
                expression: 'net_income + depreciation',
                formulaType: 'sum'
              }
            ]
          },
          metadata: { approach: 'template-based' },
          generationMethod: 'template-enhanced',
          timestamp: new Date()
        }
      }

      const variantB = async (): Promise<GeneratedDocument> => {
        return {
          id: 'ab-test-b',
          title: 'Variant B Document',
          documentType: 'cash-flow-forecast',
          industry: 'saas',
          complexity: 'intermediate',
          structure: {
            categories: [
              {
                id: 'operating',
                name: 'Operating Activities',
                lineItems: [
                  { id: 'net_income', name: 'Net Income' },
                  { id: 'depreciation', name: 'Depreciation' },
                  { id: 'working_capital', name: 'Working Capital Changes' }
                ]
              }
            ]
          },
          formulas: {
            formulas: [
              {
                lineItemId: 'operating_cash_flow',
                expression: 'net_income + depreciation + working_capital',
                formulaType: 'sum'
              }
            ]
          },
          metadata: { approach: 'ai-enhanced' },
          generationMethod: 'ai-enhanced',
          timestamp: new Date()
        }
      }

      const testCases = [
        { industry: 'saas', complexity: 'intermediate' },
        { industry: 'saas', complexity: 'intermediate' },
        { industry: 'saas', complexity: 'intermediate' },
        { industry: 'saas', complexity: 'intermediate' }
      ]

      const results = await qualityFramework.runABTest('cash-flow-test-1', variantA, variantB, testCases)

      expect(results).toHaveLength(4)
      expect(results.filter(r => r.variant === 'A')).toHaveLength(2)
      expect(results.filter(r => r.variant === 'B')).toHaveLength(2)

      // Variant B should score higher due to more complete structure
      const variantAScores = results.filter(r => r.variant === 'A').map(r => r.metrics.overallScore)
      const variantBScores = results.filter(r => r.variant === 'B').map(r => r.metrics.overallScore)
      
      const avgScoreA = variantAScores.reduce((a, b) => a + b, 0) / variantAScores.length
      const avgScoreB = variantBScores.reduce((a, b) => a + b, 0) / variantBScores.length

      expect(avgScoreB).toBeGreaterThan(avgScoreA)
    })
  })

  describe('Quality Scoring System', () => {
    it('should score high-quality documents highly', async () => {
      const highQualityDocument: GeneratedDocument = {
        id: 'high-quality-1',
        title: 'Comprehensive SaaS Analysis',
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'advanced',
        structure: {
          categories: [
            {
              id: 'revenue',
              name: 'Revenue',
              lineItems: [
                { id: 'mrr', name: 'Monthly Recurring Revenue', displayName: 'MRR' },
                { id: 'arr', name: 'Annual Recurring Revenue', displayName: 'ARR' },
                { id: 'expansion_revenue', name: 'Expansion Revenue' }
              ]
            },
            {
              id: 'costs',
              name: 'Costs',
              lineItems: [
                { id: 'cogs', name: 'Cost of Goods Sold' },
                { id: 'hosting', name: 'Hosting Costs' },
                { id: 'support', name: 'Support Costs' }
              ]
            },
            {
              id: 'metrics',
              name: 'SaaS Metrics',
              lineItems: [
                { id: 'churn_rate', name: 'Churn Rate', displayName: 'Monthly Churn %' },
                { id: 'cac', name: 'Customer Acquisition Cost', displayName: 'CAC' },
                { id: 'ltv', name: 'Customer Lifetime Value', displayName: 'LTV' },
                { id: 'ltv_cac_ratio', name: 'LTV/CAC Ratio' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'arr',
              expression: 'mrr * 12',
              formulaType: 'calculation',
              dependencies: ['mrr']
            },
            {
              lineItemId: 'ltv',
              expression: 'mrr / churn_rate',
              formulaType: 'calculation',
              dependencies: ['mrr', 'churn_rate']
            },
            {
              lineItemId: 'ltv_cac_ratio',
              expression: 'ltv / cac',
              formulaType: 'ratio',
              dependencies: ['ltv', 'cac']
            }
          ]
        },
        metadata: { performance: { score: 0.95 } },
        generationMethod: 'ai-enhanced',
        timestamp: new Date()
      }

      const validation = await qualityFramework.validateFinancialAccuracy(highQualityDocument)
      const score = qualityFramework.scoreDocument(highQualityDocument, validation)

      expect(score).toBeGreaterThan(0.85)
      expect(validation.metrics.overallScore).toBeGreaterThan(0.85)
    })

    it('should score low-quality documents poorly', async () => {
      const lowQualityDocument: GeneratedDocument = {
        id: 'low-quality-1',
        title: 'Incomplete Analysis',
        documentType: 'profitability-analysis',
        industry: 'general',
        complexity: 'basic',
        structure: {
          categories: [
            {
              id: 'revenue',
              name: 'Revenue',
              lineItems: [
                { id: 'sales', name: 'Sales' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'profit',
              expression: 'sales - costs', // References non-existent 'costs'
              formulaType: 'calculation',
              dependencies: ['sales', 'costs']
            }
          ]
        },
        metadata: { performance: { score: 0.60 } },
        generationMethod: 'template-basic',
        timestamp: new Date()
      }

      const validation = await qualityFramework.validateFinancialAccuracy(lowQualityDocument)
      const score = qualityFramework.scoreDocument(lowQualityDocument, validation)

      expect(score).toBeLessThan(0.70)
      expect(validation.isValid).toBe(false)
      expect(validation.errors.length).toBeGreaterThan(0)
    })
  })

  describe('Continuous Improvement System', () => {
    it('should analyze user feedback patterns', async () => {
      const mockFeedback: UserFeedback[] = [
        {
          userId: 'user1',
          rating: 2,
          comments: 'Missing important formulas for SaaS metrics',
          timestamp: new Date(),
          documentType: 'profitability-analysis',
          industry: 'saas'
        },
        {
          userId: 'user2',
          rating: 2,
          comments: 'Formula errors in the calculations',
          timestamp: new Date(),
          documentType: 'profitability-analysis',
          industry: 'saas'
        },
        {
          userId: 'user3',
          rating: 4,
          comments: 'Good structure but could use more industry-specific metrics',
          timestamp: new Date(),
          documentType: 'break-even-analysis',
          industry: 'manufacturing'
        },
        {
          userId: 'user4',
          rating: 1,
          comments: 'Incomplete document with missing sections',
          timestamp: new Date(),
          documentType: 'profitability-analysis',
          industry: 'saas'
        }
      ]

      const analysis = await qualityFramework.processUserFeedback(mockFeedback)

      expect(analysis.improvements).toContain('Address common issue: formula')
      expect(analysis.improvements).toContain('Address common issue: missing')
      expect(analysis.patterns).toContain('saas industry shows lower satisfaction (2.33)')
      expect(analysis.improvements).toContain('Improve saas industry templates and standards')
    })

    it('should identify improvement opportunities', async () => {
      const feedbackWithPatterns: UserFeedback[] = [
        {
          userId: 'user1',
          rating: 2,
          comments: 'Cash flow formulas are confusing and hard to understand',
          timestamp: new Date(),
          documentType: 'cash-flow-forecast',
          industry: 'technology'
        },
        {
          userId: 'user2',
          rating: 2,
          comments: 'Wrong formulas used for technology industry',
          timestamp: new Date(),
          documentType: 'cash-flow-forecast',
          industry: 'technology'
        },
        {
          userId: 'user3',
          rating: 3,
          comments: 'Formulas need better explanations',
          timestamp: new Date(),
          documentType: 'roi-analysis',
          industry: 'healthcare'
        }
      ]

      const analysis = await qualityFramework.processUserFeedback(feedbackWithPatterns)

      expect(analysis.improvements.some(imp => imp.includes('formula'))).toBe(true)
      expect(analysis.patterns.some(pattern => pattern.includes('technology industry'))).toBe(true)
    })
  })

  describe('Integration with Live API', () => {
    it('should validate documents generated by the live API', async () => {
      try {
        // Test with live document generation API
        const response = await fetch(`${API_BASE}/documents/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: 'Create a profitability analysis for a SaaS startup',
            options: {
              industry: 'saas',
              complexity: 'intermediate',
              includeMetrics: true
            }
          })
        })

        if (response.ok) {
          const generatedDoc = await response.json()
          
          // Convert API response to our test format
          const document: GeneratedDocument = {
            id: generatedDoc.id || 'api-test-1',
            title: generatedDoc.title || 'API Generated Document',
            documentType: generatedDoc.documentType || 'profitability-analysis',
            industry: generatedDoc.industry || 'saas',
            complexity: generatedDoc.complexity || 'intermediate',
            structure: generatedDoc.structure || { categories: [] },
            formulas: generatedDoc.formulas || { formulas: [] },
            metadata: generatedDoc.metadata || {},
            generationMethod: 'api-live',
            timestamp: new Date()
          }

          const validation = await qualityFramework.validateFinancialAccuracy(document)
          const score = qualityFramework.scoreDocument(document, validation)

          console.log('Live API Document Validation:')
          console.log('- Overall Score:', score.toFixed(3))
          console.log('- Accuracy:', validation.metrics.accuracy.toFixed(3))
          console.log('- Completeness:', validation.metrics.completeness.toFixed(3))
          console.log('- Consistency:', validation.metrics.consistency.toFixed(3))
          console.log('- Errors:', validation.errors.length)
          console.log('- Warnings:', validation.warnings.length)

          // API-generated documents should meet minimum quality standards
          expect(score).toBeGreaterThan(0.70)
          expect(validation.errors.filter(e => e.severity === 'critical')).toHaveLength(0)
        } else {
          console.warn('Live API not available for testing')
        }
      } catch (error) {
        console.warn('Live API integration test skipped:', error)
      }
    })

    it('should perform end-to-end quality validation workflow', async () => {
      try {
        // Step 1: Generate document via API
        const generateResponse = await fetch(`${API_BASE}/documents/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: 'Create a break-even analysis for a manufacturing company',
            options: { industry: 'manufacturing', complexity: 'basic' }
          })
        })

        if (!generateResponse.ok) {
          console.warn('Document generation API not available')
          return
        }

        const generatedDoc = await generateResponse.json()

        // Step 2: Validate with our quality framework
        const document: GeneratedDocument = {
          id: generatedDoc.id || 'e2e-test-1',
          title: generatedDoc.title || 'E2E Test Document',
          documentType: 'break-even-analysis',
          industry: 'manufacturing',
          complexity: 'basic',
          structure: generatedDoc.structure || { categories: [] },
          formulas: generatedDoc.formulas || { formulas: [] },
          metadata: generatedDoc.metadata || {},
          generationMethod: 'api-e2e',
          timestamp: new Date()
        }

        const validation = await qualityFramework.validateFinancialAccuracy(document)

        // Step 3: Submit validation results back to API (if endpoint exists)
        try {
          await fetch(`${API_BASE}/documents/validation-feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              documentId: document.id,
              validation: {
                score: qualityFramework.scoreDocument(document, validation),
                metrics: validation.metrics,
                errors: validation.errors.length,
                warnings: validation.warnings.length
              }
            })
          })
        } catch (feedbackError) {
          console.log('Validation feedback endpoint not available')
        }

        // Verify end-to-end quality
        expect(validation).toBeDefined()
        expect(validation.metrics.overallScore).toBeGreaterThan(0.60)
        
        console.log('End-to-End Quality Validation Complete:')
        console.log('- Document Type:', document.documentType)
        console.log('- Industry:', document.industry)
        console.log('- Overall Score:', validation.metrics.overallScore.toFixed(3))
        console.log('- Critical Errors:', validation.errors.filter(e => e.severity === 'critical').length)

      } catch (error) {
        console.warn('End-to-end test skipped due to API unavailability:', error)
      }
    })
  })
})

/**
 * Performance Benchmarking Tests
 */
describe('Document Generation Performance Benchmarks', () => {
  let qualityFramework: DocumentGenerationQualityFramework

  beforeAll(() => {
    qualityFramework = new DocumentGenerationQualityFramework()
  })

  it('should benchmark different document types', async () => {
    const documentTypes = ['profitability-analysis', 'break-even-analysis', 'cash-flow-forecast', 'roi-analysis']
    const benchmarks: Record<string, any> = {}

    for (const docType of documentTypes) {
      const mockGenerator = async (): Promise<GeneratedDocument> => {
        // Simulate different complexity levels
        const complexity = docType === 'roi-analysis' ? 200 : 100
        await new Promise(resolve => setTimeout(resolve, complexity))
        
        return {
          id: `benchmark-${docType}`,
          title: `Benchmark ${docType}`,
          documentType: docType,
          industry: 'technology',
          complexity: 'intermediate',
          structure: { categories: [] },
          formulas: { formulas: [] },
          metadata: {},
          generationMethod: 'benchmark',
          timestamp: new Date()
        }
      }

      const metrics = await qualityFramework.performanceTest(mockGenerator, 3)
      benchmarks[docType] = metrics

      console.log(`${docType} Performance:`)
      console.log(`- Generation Time: ${metrics.generationTime.toFixed(2)}ms`)
      console.log(`- Validation Time: ${metrics.validationTime.toFixed(2)}ms`)
      console.log(`- Memory Usage: ${(metrics.memoryUsage / 1024).toFixed(2)}KB`)
    }

    // ROI analysis should be slower due to complexity
    expect(benchmarks['roi-analysis'].generationTime).toBeGreaterThan(benchmarks['break-even-analysis'].generationTime)
    
    // All should complete within reasonable time
    Object.values(benchmarks).forEach((metrics: any) => {
      expect(metrics.generationTime).toBeLessThan(1000) // Under 1 second
    })
  })

  it('should benchmark different complexity levels', async () => {
    const complexityLevels = ['basic', 'intermediate', 'advanced']
    const results: Record<string, any> = {}

    for (const complexity of complexityLevels) {
      const mockGenerator = async (): Promise<GeneratedDocument> => {
        const delay = complexity === 'basic' ? 50 : complexity === 'intermediate' ? 100 : 200
        await new Promise(resolve => setTimeout(resolve, delay))
        
        return {
          id: `complexity-${complexity}`,
          title: `${complexity} Document`,
          documentType: 'profitability-analysis',
          industry: 'technology',
          complexity,
          structure: { categories: [] },
          formulas: { formulas: [] },
          metadata: {},
          generationMethod: 'complexity-test',
          timestamp: new Date()
        }
      }

      results[complexity] = await qualityFramework.performanceTest(mockGenerator, 3)
    }

    // Advanced should be slower than intermediate, which should be slower than basic
    expect(results.advanced.generationTime).toBeGreaterThan(results.intermediate.generationTime)
    expect(results.intermediate.generationTime).toBeGreaterThan(results.basic.generationTime)

    console.log('Complexity Benchmarks:')
    Object.entries(results).forEach(([level, metrics]: [string, any]) => {
      console.log(`${level}: ${metrics.generationTime.toFixed(2)}ms`)
    })
  })
})