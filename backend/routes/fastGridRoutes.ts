/**
 * Fast Grid Generation Routes - WORKS IMMEDIATELY
 * 
 * No AI delays, no timeouts, just instant results
 */

import { Router } from 'express'
import { FastGridGeneratorService } from '../services/FastGridGeneratorService'

const router = Router()

/**
 * POST /api/fast-grid/generate
 * Generate a financial grid INSTANTLY using templates
 */
router.post('/generate', async (req, res) => {
  try {
    const { statementType, periods, industry } = req.body

    // Validate required fields
    if (!statementType) {
      return res.status(400).json({
        success: false,
        error: 'Statement type is required'
      })
    }

    if (!periods || !Array.isArray(periods) || periods.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Periods array is required and must not be empty'
      })
    }

    console.log('⚡ FAST grid generation:', {
      statementType,
      periods: periods.length,
      industry: industry || 'general'
    })

    const startTime = Date.now()

    // Create generator service
    const generatorService = new FastGridGeneratorService()

    // Generate the grid INSTANTLY
    const grid = generatorService.generateGrid(statementType, periods, industry || 'general')
    
    const processingTime = Date.now() - startTime

    console.log('✅ FAST grid generated:', {
      rows: grid.rows.length,
      columns: grid.columns.length,
      processingTime: `${processingTime}ms`
    })

    res.json({
      success: true,
      result: {
        grid,
        processingTime,
        confidence: 1.0,
        warnings: [],
        fallbackUsed: false,
        method: 'template-based',
        metadata: {
          statementType,
          industry: industry || 'general',
          periodCount: periods.length,
          rowCount: grid.rows.length,
          columnCount: grid.columns.length,
          generatedAt: new Date().toISOString()
        }
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Fast grid generation error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to generate fast grid',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * GET /api/fast-grid/templates
 * Get available templates
 */
router.get('/templates', (req, res) => {
  const templates = {
    'break-even-analysis': {
      name: 'Break-Even Analysis',
      description: 'Fixed costs, variable costs, and break-even calculations',
      sections: ['Fixed Costs', 'Variable Costs', 'Revenue', 'Break-Even Analysis'],
      sampleRows: 15
    },
    'profitability-analysis': {
      name: 'Profitability Analysis',
      description: 'Revenue, COGS, operating expenses, and profit analysis',
      sections: ['Revenue', 'Cost of Goods Sold', 'Operating Expenses', 'Profit Analysis'],
      sampleRows: 12
    },
    'cash-flow-forecast': {
      name: 'Cash Flow Forecast',
      description: 'Operating, investing, and financing cash flows',
      sections: ['Operating Activities', 'Investing Activities', 'Financing Activities'],
      sampleRows: 10
    },
    'resource-planning': {
      name: 'Resource Planning Matrix',
      description: 'Personnel costs by department with headcount and rates',
      sections: ['Engineering Team', 'Marketing Team', 'Total Costs'],
      sampleRows: 16
    }
  }

  res.json({
    success: true,
    templates,
    count: Object.keys(templates).length,
    timestamp: new Date().toISOString()
  })
})

export default router