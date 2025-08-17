import express from 'express'
import { FormulaGeneratorService } from '../services/FormulaGeneratorService'
import { OllamaService } from '../services/OllamaService'

const router = express.Router()

/**
 * Generate formulas for a WBS structure
 * POST /api/formulas/generate
 */
router.post('/generate', async (req, res) => {
  try {
    console.log('Formula generation request received')
    
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const formulaService = new FormulaGeneratorService(ollamaService)
    
    const request = req.body
    
    // Validate request
    if (!request.wbsStructure) {
      return res.status(400).json({
        success: false,
        error: 'WBS structure is required'
      })
    }

    if (!request.industry) {
      return res.status(400).json({
        success: false,
        error: 'Industry is required'
      })
    }

    // Generate formulas
    const result = await formulaService.generateFormulas(request)
    
    console.log(`Formula generation completed: ${result.formulaSet.formulas.length} formulas generated`)
    
    res.json({
      success: true,
      result
    })

  } catch (error) {
    console.error('Formula generation error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Formula generation failed'
    })
  }
})

/**
 * Validate a formula set
 * POST /api/formulas/validate
 */
router.post('/validate', async (req, res) => {
  try {
    console.log('Formula validation request received')
    
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const formulaService = new FormulaGeneratorService(ollamaService)
    
    const { formulaSet } = req.body
    
    if (!formulaSet) {
      return res.status(400).json({
        success: false,
        error: 'Formula set is required'
      })
    }

    // Validate formula set
    const validationReport = await formulaService.validateFormulaSet(formulaSet)
    
    res.json({
      success: true,
      validationReport
    })

  } catch (error) {
    console.error('Formula validation error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Formula validation failed'
    })
  }
})

/**
 * Optimize a formula set
 * POST /api/formulas/optimize
 */
router.post('/optimize', async (req, res) => {
  try {
    console.log('Formula optimization request received')
    
    const { formulaSet } = req.body
    
    if (!formulaSet) {
      return res.status(400).json({
        success: false,
        error: 'Formula set is required'
      })
    }

    // Optimize formulas
    const optimizedSet = await formulaService.optimizeFormulas(formulaSet)
    
    res.json({
      success: true,
      optimizedSet
    })

  } catch (error) {
    console.error('Formula optimization error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Formula optimization failed'
    })
  }
})

/**
 * Get formula library
 * GET /api/formulas/library
 */
router.get('/library', async (req, res) => {
  try {
    const { industry } = req.query
    
    // Get formula library for industry
    const library = await formulaService.getFormulaLibrary(industry as string)
    
    res.json({
      success: true,
      library
    })

  } catch (error) {
    console.error('Formula library error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get formula library'
    })
  }
})

/**
 * Get industry standards
 * GET /api/formulas/standards/:industry
 */
router.get('/standards/:industry', async (req, res) => {
  try {
    const { industry } = req.params
    
    // Get industry standards
    const standards = await formulaService.getIndustryStandards(industry)
    
    res.json({
      success: true,
      standards
    })

  } catch (error) {
    console.error('Industry standards error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get industry standards'
    })
  }
})

/**
 * Explain a formula
 * POST /api/formulas/explain
 */
router.post('/explain', async (req, res) => {
  try {
    console.log('Formula explanation request received')
    
    const { formula } = req.body
    
    if (!formula) {
      return res.status(400).json({
        success: false,
        error: 'Formula is required'
      })
    }

    // Generate explanation
    const explanation = await formulaService.explainFormula(formula)
    
    res.json({
      success: true,
      explanation
    })

  } catch (error) {
    console.error('Formula explanation error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Formula explanation failed'
    })
  }
})

/**
 * Calculate formula result
 * POST /api/formulas/calculate
 */
router.post('/calculate', async (req, res) => {
  try {
    console.log('Formula calculation request received')
    
    const { expression, values } = req.body
    
    if (!expression) {
      return res.status(400).json({
        success: false,
        error: 'Expression is required'
      })
    }

    // Calculate formula
    const result = await formulaService.calculateFormula(expression, values || {})
    
    res.json({
      success: true,
      result
    })

  } catch (error) {
    console.error('Formula calculation error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Formula calculation failed'
    })
  }
})

/**
 * Export formula set
 * POST /api/formulas/export
 */
router.post('/export', async (req, res) => {
  try {
    console.log('Formula export request received')
    
    const { formulaSet, options } = req.body
    
    if (!formulaSet) {
      return res.status(400).json({
        success: false,
        error: 'Formula set is required'
      })
    }

    // Export formula set
    const exportResult = await formulaService.exportFormulas(formulaSet, options || {})
    
    if (exportResult.success) {
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`)
      res.send(exportResult.data)
    } else {
      res.status(500).json({
        success: false,
        error: exportResult.error
      })
    }

  } catch (error) {
    console.error('Formula export error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Formula export failed'
    })
  }
})

/**
 * Import formula set
 * POST /api/formulas/import
 */
router.post('/import', async (req, res) => {
  try {
    console.log('Formula import request received')
    
    const { data, options } = req.body
    
    if (!data) {
      return res.status(400).json({
        success: false,
        error: 'Formula data is required'
      })
    }

    // Import formula set
    const importResult = await formulaService.importFormulas(data, options || {})
    
    res.json({
      success: true,
      result: importResult
    })

  } catch (error) {
    console.error('Formula import error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Formula import failed'
    })
  }
})

/**
 * Search formulas
 * GET /api/formulas/search
 */
router.get('/search', async (req, res) => {
  try {
    const { query, industry, complexity, category } = req.query
    
    // Search formulas
    const results = await formulaService.searchFormulas({
      query: query as string,
      industry: industry as string,
      complexity: complexity as string,
      category: category as string
    })
    
    res.json({
      success: true,
      results
    })

  } catch (error) {
    console.error('Formula search error:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Formula search failed'
    })
  }
})

export { router as formulaRoutes }