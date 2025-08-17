import express from 'express'
import { RuntimeGridGeneratorService } from '../services/RuntimeGridGeneratorService'
import { WBSGeneratorService } from '../services/WBSGeneratorService'
import { FormulaGeneratorService } from '../services/FormulaGeneratorService'
import { DatabaseService } from '../services/DatabaseService'
import { OllamaService } from '../services/OllamaService'
import { GridGenerationOptions, TimeConfiguration } from '../types/grid'
import { WBSStructure } from '../types/wbs'
import { FormulaSet } from '../types/formula'

const router = express.Router()

// Initialize services
const databaseService = new DatabaseService()
const ollamaService = new OllamaService()
const gridGeneratorService = new RuntimeGridGeneratorService(databaseService, ollamaService)
const wbsGeneratorService = new WBSGeneratorService(ollamaService)
const formulaGeneratorService = new FormulaGeneratorService()

/**
 * Generate financial grid from WBS structure and formulas
 * POST /api/grid/generate
 */
router.post('/generate', async (req, res) => {
  try {
    const { structure, formulas, options } = req.body

    // Validate required fields
    if (!structure || !formulas || !options) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: structure, formulas, options'
      })
    }

    // Validate time configuration
    if (!options.timeConfiguration || !options.timeConfiguration.labels) {
      return res.status(400).json({
        success: false,
        error: 'Invalid time configuration'
      })
    }

    console.log('Generating grid:', {
      structureId: structure.id,
      formulaCount: formulas.formulas?.length || 0,
      timeScale: options.timeConfiguration.scale,
      periods: options.timeConfiguration.periods
    })

    const result = await gridGeneratorService.createGrid(
      structure as WBSStructure,
      formulas as FormulaSet,
      options as GridGenerationOptions
    )

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Grid generation failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Grid generation failed',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Generate complete financial document (WBS + Formulas + Grid)
 * POST /api/grid/generate-complete
 */
router.post('/generate-complete', async (req, res) => {
  try {
    const { 
      documentType, 
      industry, 
      complexity = 'intermediate',
      timeConfiguration,
      context = {},
      preferences = {}
    } = req.body

    // Validate required fields
    if (!documentType || !industry || !timeConfiguration) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: documentType, industry, timeConfiguration'
      })
    }

    console.log('Generating complete financial document:', {
      documentType,
      industry,
      complexity,
      timeScale: timeConfiguration.scale
    })

    const startTime = Date.now()

    // Step 1: Generate WBS structure
    console.log('Step 1: Generating WBS structure...')
    const wbsRequest = {
      documentType,
      industry,
      complexity,
      context: {
        businessType: context.businessType || 'General',
        timeframe: timeConfiguration.scale || 'Annual',
        analysisGoals: context.analysisGoals || [],
        stakeholders: context.stakeholders || [],
        constraints: context.constraints || [],
        keyMetrics: context.keyMetrics || [],
        existingData: context.existingData || false,
        integrationRequirements: context.integrationRequirements || []
      },
      preferences: {
        includeIndustryStandards: preferences.includeIndustryStandards !== false,
        includeBenchmarks: preferences.includeBenchmarks !== false,
        includeFormulas: preferences.includeFormulas !== false,
        includeValidation: preferences.includeValidation !== false,
        maxDepth: preferences.maxDepth || 3,
        maxLineItems: preferences.maxLineItems || 50,
        prioritizeSimplicity: preferences.prioritizeSimplicity || false,
        includeExamples: preferences.includeExamples !== false,
        currency: preferences.currency || 'USD',
        locale: preferences.locale || 'en-US'
      }
    }

    const wbsResult = await wbsGeneratorService.generateStructure(wbsRequest)
    const structure = wbsResult.structure

    // Step 2: Generate formulas
    console.log('Step 2: Generating formulas...')
    const formulaRequest = {
      wbsStructure: structure,
      industry,
      complexity,
      context: {
        documentType,
        businessType: context.businessType,
        timeframe: timeConfiguration.scale,
        analysisGoals: context.analysisGoals
      },
      preferences: {
        includeIndustryStandards: preferences.includeIndustryStandards !== false,
        includeAlternatives: preferences.includeAlternatives || false,
        optimizeForAccuracy: preferences.optimizeForAccuracy !== false,
        optimizeForSimplicity: preferences.optimizeForSimplicity || false,
        allowComplexFormulas: complexity !== 'basic',
        requireExplanations: preferences.requireExplanations !== false
      }
    }

    const formulaResult = await formulaGeneratorService.generateFormulas(formulaRequest)
    const formulas = formulaResult.formulaSet

    // Step 3: Generate grid
    console.log('Step 3: Generating financial grid...')
    const gridOptions: GridGenerationOptions = {
      timeConfiguration: timeConfiguration as TimeConfiguration,
      includeMetadata: preferences.includeMetadata !== false,
      enableRealTimeCalculation: preferences.enableRealTimeCalculation !== false,
      enableValidation: preferences.enableValidation !== false,
      applyIndustryStandards: preferences.includeIndustryStandards !== false,
      optimizeForPerformance: preferences.optimizeForPerformance || false,
      includeExampleData: preferences.includeExampleData !== false,
      customizations: preferences.customizations || []
    }

    const gridResult = await gridGeneratorService.createGrid(structure, formulas, gridOptions)

    const totalTime = Date.now() - startTime

    console.log('Complete document generation finished:', {
      totalTime,
      structureCategories: structure.categories.length,
      formulaCount: formulas.formulas.length,
      gridRows: gridResult.grid.rows.length,
      gridColumns: gridResult.grid.columns.length
    })

    res.json({
      success: true,
      data: {
        structure,
        formulas,
        grid: gridResult.grid,
        metadata: {
          processingTime: totalTime,
          wbsConfidence: wbsResult.confidence,
          formulaConfidence: formulaResult.confidence,
          gridPerformance: gridResult.performance,
          warnings: [
            ...wbsResult.warnings,
            ...formulaResult.warnings,
            ...gridResult.warnings
          ],
          suggestions: [
            ...wbsResult.suggestions,
            ...formulaResult.suggestions,
            ...gridResult.suggestions
          ]
        }
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Complete document generation failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Complete document generation failed',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Update cell value and recalculate dependencies
 * PUT /api/grid/:gridId/cell/:cellId
 */
router.put('/:gridId/cell/:cellId', async (req, res) => {
  try {
    const { gridId, cellId } = req.params
    const { value, userId } = req.body

    const result = await gridGeneratorService.updateCellValue(gridId, cellId, value, userId)

    res.json({
      success: result.success,
      data: {
        updatedCells: result.updatedCells,
        errors: result.errors
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Cell update failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Cell update failed',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Export grid to various formats
 * POST /api/grid/:gridId/export
 */
router.post('/:gridId/export', async (req, res) => {
  try {
    const { gridId } = req.params
    const { format = 'excel', options = {} } = req.body

    // Load grid from database (placeholder)
    const grid = await gridGeneratorService.loadGrid(gridId)
    if (!grid) {
      return res.status(404).json({
        success: false,
        error: 'Grid not found'
      })
    }

    const result = await gridGeneratorService.exportGrid(grid, format, options)

    res.json({
      success: result.success,
      data: {
        filename: result.filename,
        downloadUrl: result.data ? '/api/grid/download/' + result.filename : null
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Grid export failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Grid export failed',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Save grid to database
 * POST /api/grid/save
 */
router.post('/save', async (req, res) => {
  try {
    const { grid } = req.body

    if (!grid) {
      return res.status(400).json({
        success: false,
        error: 'Missing grid data'
      })
    }

    const gridId = await gridGeneratorService.saveGrid(grid)

    res.json({
      success: true,
      data: { gridId },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Grid save failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Grid save failed',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Load grid from database
 * GET /api/grid/:gridId
 */
router.get('/:gridId', async (req, res) => {
  try {
    const { gridId } = req.params

    const grid = await gridGeneratorService.loadGrid(gridId)
    
    if (!grid) {
      return res.status(404).json({
        success: false,
        error: 'Grid not found'
      })
    }

    res.json({
      success: true,
      data: grid,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Grid load failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Grid load failed',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Generate time configuration for different scales
 * POST /api/grid/time-config
 */
router.post('/time-config', async (req, res) => {
  try {
    const { 
      scale = 'annual', 
      periods = 5, 
      startDate, 
      fiscalYearStart = 1 
    } = req.body

    const timeConfig = generateTimeConfiguration(scale, periods, startDate, fiscalYearStart)

    res.json({
      success: true,
      data: timeConfig,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Time configuration generation failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Time configuration generation failed',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Validate grid structure and formulas
 * POST /api/grid/validate
 */
router.post('/validate', async (req, res) => {
  try {
    const { grid } = req.body

    if (!grid) {
      return res.status(400).json({
        success: false,
        error: 'Missing grid data'
      })
    }

    // Perform validation (placeholder implementation)
    const validation = {
      isValid: true,
      errors: [],
      warnings: [],
      suggestions: [],
      performance: {
        validationTime: Date.now(),
        checksPerformed: 10,
        issuesFound: 0
      }
    }

    res.json({
      success: true,
      data: validation,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Grid validation failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Grid validation failed',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Get grid templates
 * GET /api/grid/templates
 */
router.get('/templates', async (req, res) => {
  try {
    const { industry, documentType, complexity } = req.query

    // Placeholder implementation - would load from database
    const templates = []

    res.json({
      success: true,
      data: {
        templates,
        total: templates.length
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Template loading failed:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Template loading failed',
      timestamp: new Date().toISOString()
    })
  }
})

// Helper function to generate time configuration
function generateTimeConfiguration(
  scale: string, 
  periods: number, 
  startDate?: string, 
  fiscalYearStart: number = 1
): TimeConfiguration {
  const start = startDate ? new Date(startDate) : new Date()
  const labels: string[] = []
  
  // Add TTM (Trailing Twelve Months) as first period
  labels.push('TTM')
  
  switch (scale) {
    case 'monthly':
      for (let i = 0; i < periods; i++) {
        const date = new Date(start.getFullYear(), start.getMonth() + i)
        const month = date.toLocaleDateString('en-US', { month: 'short' })
        const year = date.getFullYear()
        labels.push(`${month} ${year}`)
      }
      break
      
    case 'quarterly':
      for (let i = 0; i < periods; i++) {
        const yearOffset = Math.floor(i / 4)
        const quarter = (i % 4) + 1
        labels.push(`Q${quarter} ${start.getFullYear() + yearOffset}`)
      }
      break
      
    case 'annual':
    default:
      for (let i = 0; i < periods; i++) {
        labels.push(`${start.getFullYear() + i}`)
      }
      break
  }
  
  const endDate = new Date(start)
  switch (scale) {
    case 'monthly':
      endDate.setMonth(endDate.getMonth() + periods)
      break
    case 'quarterly':
      endDate.setMonth(endDate.getMonth() + (periods * 3))
      break
    case 'annual':
      endDate.setFullYear(endDate.getFullYear() + periods)
      break
  }
  
  return {
    scale: scale as 'monthly' | 'quarterly' | 'annual',
    periods,
    startDate: start,
    endDate,
    labels,
    fiscalYearStart
  }
}

export default router