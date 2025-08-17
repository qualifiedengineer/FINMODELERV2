import express from 'express'
import { OllamaService } from '../services/OllamaService'
import { ForecastService } from '../services/ForecastService'

export const forecastRoutes = express.Router()

// Generate forecast for specific line items
forecastRoutes.post('/generate', async (req, res) => {
  try {
    const { 
      historicalData, 
      lineItem, 
      periods, 
      config,
      forecastOptions = {}
    } = req.body

    if (!historicalData || !lineItem || !periods) {
      return res.status(400).json({ 
        error: 'Historical data, line item, and periods are required',
        code: 'MISSING_FORECAST_PARAMETERS'
      })
    }

    const forecastService = new ForecastService()
    const ollamaService: OllamaService = req.app.locals.ollamaService

    // Generate forecast using AI-enhanced algorithms
    const forecast = await forecastService.generateForecast(
      historicalData,
      periods,
      {
        industry: config?.industry || 'general',
        companySize: config?.companySize || 'medium',
        lineItemType: forecastService.classifyLineItemType(lineItem),
        seasonalityEnabled: forecastOptions.seasonalityEnabled !== false,
        growthRateOverride: forecastOptions.growthRateOverride,
        ...forecastOptions
      }
    )

    // Get AI insights on the forecast
    const aiInsights = await ollamaService.generateInsights(
      { 
        historicalData, 
        forecast: forecast.projectedValues,
        lineItem,
        config 
      },
      'forecast_analysis'
    )

    res.json({
      forecast,
      aiInsights,
      lineItem,
      periods,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Forecast generation error:', error)
    res.status(500).json({ 
      error: 'Failed to generate forecast',
      code: 'FORECAST_GENERATION_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Batch forecast generation for multiple line items
forecastRoutes.post('/batch', async (req, res) => {
  try {
    const { 
      financialData, 
      lineItems, 
      periods, 
      config,
      forecastOptions = {}
    } = req.body

    if (!financialData || !lineItems || !Array.isArray(lineItems) || !periods) {
      return res.status(400).json({ 
        error: 'Financial data, line items array, and periods are required',
        code: 'MISSING_BATCH_PARAMETERS'
      })
    }

    const forecastService = new ForecastService()
    const results: any[] = []
    const errors: any[] = []

    // Process each line item
    for (const lineItem of lineItems) {
      try {
        const rowData = financialData.rows.find((row: any) => 
          row.name.toLowerCase().includes(lineItem.toLowerCase())
        )

        if (!rowData) {
          errors.push({
            lineItem,
            error: 'Line item not found in financial data',
            code: 'LINE_ITEM_NOT_FOUND'
          })
          continue
        }

        const forecast = await forecastService.generateForecast(
          rowData.values,
          periods,
          {
            industry: config?.industry || 'general',
            companySize: config?.companySize || 'medium',
            lineItemType: forecastService.classifyLineItemType(lineItem),
            seasonalityEnabled: forecastOptions.seasonalityEnabled !== false,
            ...forecastOptions
          }
        )

        results.push({
          lineItem,
          forecast,
          success: true
        })
      } catch (error) {
        errors.push({
          lineItem,
          error: error instanceof Error ? error.message : 'Unknown error',
          code: 'INDIVIDUAL_FORECAST_ERROR'
        })
      }
    }

    res.json({
      results,
      errors,
      summary: {
        total: lineItems.length,
        successful: results.length,
        failed: errors.length
      },
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Batch forecast error:', error)
    res.status(500).json({ 
      error: 'Failed to process batch forecast',
      code: 'BATCH_FORECAST_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Validate forecast parameters and data quality
forecastRoutes.post('/validate', async (req, res) => {
  try {
    const { 
      historicalData, 
      forecastParameters,
      config 
    } = req.body

    if (!historicalData || !forecastParameters) {
      return res.status(400).json({ 
        error: 'Historical data and forecast parameters are required',
        code: 'MISSING_VALIDATION_PARAMETERS'
      })
    }

    const forecastService = new ForecastService()
    const validation = await forecastService.validateForecastParameters(
      historicalData,
      forecastParameters,
      config
    )

    res.json({
      validation,
      recommendations: validation.isValid ? 
        ['Forecast parameters are valid and ready for processing'] :
        validation.errors.map(error => `Fix: ${error}`),
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Forecast validation error:', error)
    res.status(500).json({ 
      error: 'Failed to validate forecast parameters',
      code: 'FORECAST_VALIDATION_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Get forecast methodology and assumptions
forecastRoutes.get('/methodology/:lineItemType', async (req, res) => {
  try {
    const { lineItemType } = req.params
    const { industry, companySize } = req.query

    const forecastService = new ForecastService()
    const methodology = forecastService.getForecastMethodology(
      lineItemType as any,
      industry as string,
      companySize as string
    )

    res.json({
      lineItemType,
      methodology,
      industry,
      companySize,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Forecast methodology error:', error)
    res.status(500).json({ 
      error: 'Failed to get forecast methodology',
      code: 'METHODOLOGY_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Analyze forecast accuracy against actual results
forecastRoutes.post('/accuracy', async (req, res) => {
  try {
    const { 
      forecastData, 
      actualData, 
      lineItem,
      config 
    } = req.body

    if (!forecastData || !actualData || !lineItem) {
      return res.status(400).json({ 
        error: 'Forecast data, actual data, and line item are required',
        code: 'MISSING_ACCURACY_PARAMETERS'
      })
    }

    const forecastService = new ForecastService()
    const accuracy = await forecastService.analyzeForecastAccuracy(
      forecastData,
      actualData,
      lineItem,
      config
    )

    const ollamaService: OllamaService = req.app.locals.ollamaService
    const aiAnalysis = await ollamaService.explainVariance(
      forecastData.reduce((sum: number, val: number) => sum + val, 0),
      actualData.reduce((sum: number, val: number) => sum + val, 0),
      { lineItem, config }
    )

    res.json({
      accuracy,
      aiAnalysis,
      lineItem,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Forecast accuracy analysis error:', error)
    res.status(500).json({ 
      error: 'Failed to analyze forecast accuracy',
      code: 'ACCURACY_ANALYSIS_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Get seasonal adjustment factors for different industries and line items
forecastRoutes.get('/seasonal-factors', async (req, res) => {
  try {
    const { industry, lineItemType, timeScale } = req.query

    const forecastService = new ForecastService()
    const seasonalFactors = forecastService.getSeasonalFactors(
      industry as string || 'general',
      lineItemType as string || 'revenue',
      timeScale as string || 'quarterly'
    )

    res.json({
      seasonalFactors,
      industry,
      lineItemType,
      timeScale,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Seasonal factors error:', error)
    res.status(500).json({ 
      error: 'Failed to get seasonal factors',
      code: 'SEASONAL_FACTORS_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Update forecast with new parameters or data
forecastRoutes.put('/update', async (req, res) => {
  try {
    const { 
      forecastId,
      updatedData,
      updatedParameters,
      config 
    } = req.body

    if (!forecastId) {
      return res.status(400).json({ 
        error: 'Forecast ID is required for updates',
        code: 'MISSING_FORECAST_ID'
      })
    }

    const forecastService = new ForecastService()
    
    // In a real implementation, this would update a stored forecast
    // For now, we'll regenerate with new parameters
    const updatedForecast = await forecastService.generateForecast(
      updatedData || [],
      updatedParameters?.periods || 12,
      {
        industry: config?.industry || 'general',
        companySize: config?.companySize || 'medium',
        lineItemType: updatedParameters?.lineItemType || 'revenue',
        seasonalityEnabled: updatedParameters?.seasonalityEnabled !== false,
        ...updatedParameters
      }
    )

    res.json({
      forecastId,
      updatedForecast,
      message: 'Forecast updated successfully',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Forecast update error:', error)
    res.status(500).json({ 
      error: 'Failed to update forecast',
      code: 'FORECAST_UPDATE_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})