/**
 * Deterministic Grid Generation Routes - NO AI BULLSHIT
 * 
 * Uses predefined templates that actually work
 */

import { Router } from 'express'
import { DeterministicGridGenerator } from '../services/DeterministicGridGenerator'

const router = Router()

/**
 * POST /api/deterministic-grid/generate
 * Generate a financial grid using deterministic templates - NO AI
 */
router.post('/generate', async (req, res) => {
  try {
    const { statementType, periods, industry, complexity } = req.body

    // Validate required fields
    if (!statementType) {
      return res.status(400).json({
        success: false,
        error: 'Statement type is required',
        code: 'MISSING_STATEMENT_TYPE'
      })
    }

    if (!periods || !Array.isArray(periods) || periods.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Periods array is required and must not be empty',
        code: 'MISSING_PERIODS'
      })
    }

    console.log('🎯 DETERMINISTIC grid generation (NO AI):', {
      statementType,
      periods: periods.length,
      industry,
      complexity
    })

    // Create generator service
    const generatorService = new DeterministicGridGenerator()

    // Generate the grid
    const result = await generatorService.generateGrid({
      statementType,
      periods,
      industry,
      complexity
    })

    console.log('✅ DETERMINISTIC grid generated successfully:', {
      success: result.success,
      rows: result.grid.rows.length,
      columns: result.grid.columns.length,
      processingTime: result.processingTime,
      fallbackUsed: result.fallbackUsed
    })

    res.json({
      success: true,
      result: {
        grid: result.grid,
        processingTime: result.processingTime,
        confidence: result.confidence,
        warnings: result.warnings,
        fallbackUsed: result.fallbackUsed,
        metadata: {
          statementType,
          industry: industry || 'general',
          complexity: complexity || 'intermediate',
          periodCount: periods.length,
          rowCount: result.grid.rows.length,
          columnCount: result.grid.columns.length,
          generatedAt: new Date().toISOString(),
          method: 'deterministic_template'
        }
      },
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('❌ Deterministic grid generation error:', error)
    
    res.status(500).json({
      success: false,
      error: 'Failed to generate deterministic grid',
      message: error instanceof Error ? error.message : 'Unknown error',
      code: 'GENERATION_FAILED',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * GET /api/deterministic-grid/templates
 * Get available templates
 */
router.get('/templates', (req, res) => {
  const templates = {
    'break-even-analysis': {
      name: 'Break-Even Analysis',
      description: 'Fixed costs, variable costs, and break-even calculations',
      sections: ['Fixed Costs', 'Variable Costs', 'Revenue', 'Break-Even Analysis'],
      sampleRows: 17
    },
    'profitability-analysis': {
      name: 'Profitability Analysis',
      description: 'Revenue, COGS, operating expenses, and profit margins',
      sections: ['Revenue', 'COGS', 'Operating Expenses', 'Profit Margins'],
      sampleRows: 16
    },
    'cash-flow-forecast': {
      name: 'Cash Flow Forecast',
      description: 'Operating, investing, and financing cash flows',
      sections: ['Operating Activities', 'Investing Activities', 'Financing Activities'],
      sampleRows: 12
    },
    'resource-planning': {
      name: 'Resource Planning Matrix',
      description: 'Personnel costs by department with headcount and salary rates',
      sections: ['Engineering Team', 'Marketing Team', 'Total Costs'],
      sampleRows: 15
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