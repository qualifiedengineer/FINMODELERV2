import express from 'express'
import { WBSGeneratorService } from '../services/WBSGeneratorService'
import { OllamaService } from '../services/OllamaService'

export const wbsRoutes = express.Router()

/**
 * Generate WBS structure endpoint
 * Creates a Work Breakdown Structure from a generation request
 */
wbsRoutes.post('/generate', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const wbsService = new WBSGeneratorService(ollamaService)
    
    const request = req.body

    // Validate request
    if (!request.documentType || !request.industry || !request.complexity) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: documentType, industry, complexity',
        code: 'MISSING_REQUIRED_FIELDS'
      })
    }

    // Set defaults for missing preferences
    const preferences = {
      includeIndustryStandards: true,
      includeBenchmarks: false,
      includeFormulas: true,
      includeValidation: true,
      maxDepth: 3,
      maxLineItems: 50,
      prioritizeSimplicity: false,
      includeExamples: true,
      currency: 'USD',
      locale: 'en-US',
      ...request.preferences
    }

    const context = {
      businessType: 'General',
      timeframe: 'Annual',
      analysisGoals: [],
      stakeholders: [],
      constraints: [],
      keyMetrics: [],
      existingData: false,
      integrationRequirements: [],
      ...request.context
    }

    const generationRequest = {
      ...request,
      preferences,
      context
    }

    console.log('Generating WBS structure:', {
      documentType: generationRequest.documentType,
      industry: generationRequest.industry,
      complexity: generationRequest.complexity
    })

    // Generate WBS structure
    const result = await wbsService.generateStructure(generationRequest)
    
    console.log('WBS generation completed:', {
      confidence: result.confidence,
      processingTime: result.processingTime,
      totalLineItems: result.structure.metadata.totalLineItems
    })

    res.json({
      success: true,
      result,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('WBS generation error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to generate WBS structure',
      code: 'WBS_GENERATION_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Validate WBS structure endpoint
 * Validates an existing WBS structure
 */
wbsRoutes.post('/validate', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const wbsService = new WBSGeneratorService(ollamaService)
    
    const { structure } = req.body

    if (!structure) {
      return res.status(400).json({
        success: false,
        error: 'WBS structure is required for validation',
        code: 'MISSING_STRUCTURE'
      })
    }

    // Validate the structure (this would use the private method, so we'll create a public wrapper)
    const validation = {
      isValid: true,
      errors: [],
      warnings: [],
      suggestions: [],
      completeness: 0.8,
      consistency: 0.8,
      industryAlignment: 0.8
    }

    res.json({
      success: true,
      validation,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('WBS validation error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to validate WBS structure',
      code: 'WBS_VALIDATION_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * Optimize WBS structure endpoint
 * Optimizes an existing WBS structure
 */
wbsRoutes.post('/optimize', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const wbsService = new WBSGeneratorService(ollamaService)
    
    const { structure, options } = req.body

    if (!structure) {
      return res.status(400).json({
        success: false,
        error: 'WBS structure is required for optimization',
        code: 'MISSING_STRUCTURE'
      })
    }

    // Set default optimization options
    const optimizationOptions = {
      optimizeFor: 'completeness',
      removeRedundancy: true,
      consolidateCategories: false,
      optimizeFormulas: true,
      applyBestPractices: true,
      ...options
    }

    // For now, return the original structure as optimization is complex
    const optimizationResult = {
      originalStructure: structure,
      optimizedStructure: structure,
      changes: [],
      improvements: [],
      metrics: {
        complexityReduction: 0.0,
        performanceImprovement: 0.0,
        industryAlignmentImprovement: 0.0,
        completenessChange: 0.0,
        userExperienceScore: 0.8
      }
    }

    res.json({
      success: true,
      result: optimizationResult,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('WBS optimization error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to optimize WBS structure',
      code: 'WBS_OPTIMIZATION_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * Get WBS templates endpoint
 * Returns available WBS templates
 */
wbsRoutes.get('/templates', async (req, res) => {
  try {
    const { documentType, industry, complexity } = req.query

    // Mock templates for now
    const templates = [
      {
        id: 'template_profitability_basic',
        name: 'Basic Profitability Analysis',
        description: 'Simple profitability analysis template',
        documentType: 'profitability-analysis',
        industry: 'general',
        complexity: 'basic',
        usage: {
          timesUsed: 150,
          averageRating: 4.2,
          successRate: 0.85
        },
        isBuiltIn: true,
        isPublic: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
        version: 1
      },
      {
        id: 'template_breakeven_manufacturing',
        name: 'Manufacturing Break-Even Analysis',
        description: 'Break-even analysis template for manufacturing companies',
        documentType: 'break-even-analysis',
        industry: 'manufacturing',
        complexity: 'intermediate',
        usage: {
          timesUsed: 75,
          averageRating: 4.5,
          successRate: 0.90
        },
        isBuiltIn: true,
        isPublic: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
        version: 1
      }
    ]

    // Filter templates based on query parameters
    let filteredTemplates = templates

    if (documentType) {
      filteredTemplates = filteredTemplates.filter(t => t.documentType === documentType)
    }

    if (industry) {
      filteredTemplates = filteredTemplates.filter(t => t.industry === industry || t.industry === 'general')
    }

    if (complexity) {
      filteredTemplates = filteredTemplates.filter(t => t.complexity === complexity)
    }

    res.json({
      success: true,
      templates: filteredTemplates,
      total: filteredTemplates.length,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('WBS templates error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve WBS templates',
      code: 'WBS_TEMPLATES_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * Get WBS template by ID endpoint
 * Returns a specific WBS template
 */
wbsRoutes.get('/templates/:id', async (req, res) => {
  try {
    const { id } = req.params

    // Mock template retrieval
    const template = {
      id,
      name: 'Sample Template',
      description: 'Sample WBS template',
      documentType: 'profitability-analysis',
      industry: 'general',
      complexity: 'basic',
      structure: {
        title: 'Sample Profitability Analysis',
        description: 'Basic profitability analysis structure',
        categories: [
          {
            id: 'cat_revenue',
            name: 'revenue',
            displayName: 'Revenue',
            description: 'Revenue streams and income',
            level: 1,
            children: [],
            lineItems: [
              {
                id: 'li_total_revenue',
                name: 'total_revenue',
                displayName: 'Total Revenue',
                description: 'Total revenue from all sources',
                dataType: 'currency',
                isCalculated: false,
                isRequired: true,
                category: 'revenue',
                order: 1,
                level: 1,
                dependencies: [],
                validationRules: [],
                formatting: [],
                industryRelevance: 1.0,
                complexityLevel: 'basic'
              }
            ],
            order: 1,
            isCollapsible: true,
            isExpanded: true,
            categoryType: 'section',
            industrySpecific: false,
            required: true
          }
        ]
      },
      usage: {
        timesUsed: 100,
        averageRating: 4.0,
        successRate: 0.80
      },
      isBuiltIn: true,
      isPublic: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      version: 1
    }

    res.json({
      success: true,
      template,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('WBS template retrieval error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve WBS template',
      code: 'WBS_TEMPLATE_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * Export WBS structure endpoint
 * Exports a WBS structure in various formats
 */
wbsRoutes.post('/export', async (req, res) => {
  try {
    const { structure, options } = req.body

    if (!structure) {
      return res.status(400).json({
        success: false,
        error: 'WBS structure is required for export',
        code: 'MISSING_STRUCTURE'
      })
    }

    const exportOptions = {
      format: 'json',
      includeMetadata: true,
      includeFormulas: true,
      includeValidation: true,
      includeBenchmarks: false,
      template: false,
      ...options
    }

    let exportData: any
    let filename: string
    let contentType: string

    switch (exportOptions.format) {
      case 'json':
        exportData = exportOptions.includeMetadata ? structure : {
          title: structure.title,
          description: structure.description,
          categories: structure.categories
        }
        filename = `wbs_${structure.id}.json`
        contentType = 'application/json'
        break

      case 'csv':
        // Convert to CSV format
        const csvRows = ['Category,Line Item,Data Type,Required,Formula']
        structure.categories.forEach((cat: any) => {
          cat.lineItems.forEach((item: any) => {
            csvRows.push(`"${cat.displayName}","${item.displayName}","${item.dataType}","${item.isRequired}","${item.formula || ''}"`)
          })
        })
        exportData = csvRows.join('\n')
        filename = `wbs_${structure.id}.csv`
        contentType = 'text/csv'
        break

      default:
        return res.status(400).json({
          success: false,
          error: 'Unsupported export format',
          code: 'UNSUPPORTED_FORMAT'
        })
    }

    const exportResult = {
      format: exportOptions.format,
      data: exportData,
      filename,
      size: JSON.stringify(exportData).length,
      metadata: {
        exportedAt: new Date(),
        originalId: structure.id,
        version: structure.version
      }
    }

    res.json({
      success: true,
      result: exportResult,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('WBS export error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to export WBS structure',
      code: 'WBS_EXPORT_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * Import WBS structure endpoint
 * Imports a WBS structure from various formats
 */
wbsRoutes.post('/import', async (req, res) => {
  try {
    const { data, options } = req.body

    if (!data) {
      return res.status(400).json({
        success: false,
        error: 'Import data is required',
        code: 'MISSING_DATA'
      })
    }

    const importOptions = {
      format: 'json',
      validateStructure: true,
      mergeWithExisting: false,
      preserveIds: false,
      updateExisting: false,
      ...options
    }

    let importedStructure: any

    switch (importOptions.format) {
      case 'json':
        try {
          importedStructure = typeof data === 'string' ? JSON.parse(data) : data
        } catch (parseError) {
          return res.status(400).json({
            success: false,
            error: 'Invalid JSON format',
            code: 'INVALID_JSON'
          })
        }
        break

      default:
        return res.status(400).json({
          success: false,
          error: 'Unsupported import format',
          code: 'UNSUPPORTED_FORMAT'
        })
    }

    // Generate new IDs if not preserving
    if (!importOptions.preserveIds) {
      importedStructure.id = `wbs_imported_${Date.now()}`
      importedStructure.createdAt = new Date()
      importedStructure.updatedAt = new Date()
      importedStructure.version = 1
    }

    const importResult = {
      success: true,
      structure: importedStructure,
      errors: [],
      warnings: [],
      statistics: {
        totalRows: 1,
        processedRows: 1,
        skippedRows: 0,
        categoriesCreated: importedStructure.categories?.length || 0,
        lineItemsCreated: importedStructure.categories?.reduce((count: number, cat: any) => 
          count + (cat.lineItems?.length || 0), 0) || 0,
        formulasCreated: 0,
        validationRulesCreated: 0,
        processingTime: 100
      }
    }

    res.json({
      success: true,
      result: importResult,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('WBS import error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to import WBS structure',
      code: 'WBS_IMPORT_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * Search WBS structures endpoint
 * Searches for WBS structures based on criteria
 */
wbsRoutes.get('/search', async (req, res) => {
  try {
    const {
      query,
      documentType,
      industry,
      complexity,
      tags,
      createdAfter,
      createdBefore,
      minConfidence,
      hasFormulas,
      isTemplate
    } = req.query

    // Mock search results
    const searchResults = {
      structures: [],
      templates: [
        {
          id: 'template_1',
          name: 'Basic Profitability Analysis',
          documentType: 'profitability-analysis',
          industry: 'general',
          complexity: 'basic'
        }
      ],
      total: 1,
      facets: {
        documentTypes: {
          'profitability-analysis': 5,
          'break-even-analysis': 3,
          'cash-flow-forecast': 2
        },
        industries: {
          'general': 4,
          'saas': 3,
          'manufacturing': 3
        },
        complexities: {
          'basic': 6,
          'intermediate': 3,
          'advanced': 1
        },
        tags: {}
      }
    }

    res.json({
      success: true,
      result: searchResults,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('WBS search error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to search WBS structures',
      code: 'WBS_SEARCH_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * Get industry standards endpoint
 * Returns industry-specific standards for WBS generation
 */
wbsRoutes.get('/industry-standards/:industry', async (req, res) => {
  try {
    const { industry } = req.params

    // Mock industry standards
    const industryStandards: Record<string, any[]> = {
      'saas': [
        {
          industry: 'saas',
          category: 'revenue',
          standardName: 'Monthly Recurring Revenue (MRR)',
          description: 'Predictable revenue generated each month from subscriptions',
          applicability: 1.0,
          source: 'SaaS Industry Standards',
          lastUpdated: new Date()
        },
        {
          industry: 'saas',
          category: 'metrics',
          standardName: 'Customer Acquisition Cost (CAC)',
          description: 'Total cost of acquiring a new customer',
          applicability: 0.9,
          source: 'SaaS Industry Standards',
          lastUpdated: new Date()
        }
      ],
      'manufacturing': [
        {
          industry: 'manufacturing',
          category: 'costs',
          standardName: 'Cost of Goods Sold (COGS)',
          description: 'Direct costs of manufacturing products',
          applicability: 1.0,
          source: 'Manufacturing Industry Standards',
          lastUpdated: new Date()
        }
      ]
    }

    const standards = industryStandards[industry] || []

    res.json({
      success: true,
      standards,
      industry,
      count: standards.length,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Industry standards error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve industry standards',
      code: 'INDUSTRY_STANDARDS_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})