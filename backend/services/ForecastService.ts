export interface ForecastOptions {
  industry: string
  companySize: string
  lineItemType: 'revenue' | 'expense' | 'balance_sheet' | 'cash_flow'
  seasonalityEnabled: boolean
  growthRateOverride?: number
  confidenceLevel?: number
  trendAnalysis?: boolean
  outlierDetection?: boolean
}

export interface ForecastResult {
  projectedValues: number[]
  methodology: string
  assumptions: string[]
  confidence: number
  seasonalFactors?: number[]
  growthRate: number
  trendAnalysis?: TrendAnalysis
  qualityMetrics: ForecastQualityMetrics
}

export interface TrendAnalysis {
  trend: 'increasing' | 'decreasing' | 'stable' | 'volatile'
  growthRate: number
  volatility: number
  seasonality: 'strong' | 'moderate' | 'weak' | 'none'
  cyclical: boolean
}

export interface ForecastQualityMetrics {
  dataQuality: number // 0-1 score
  historicalVariance: number
  seasonalityStrength: number
  trendReliability: number
  outlierCount: number
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
  dataQualityScore: number
  recommendations: string[]
}

export interface AccuracyAnalysis {
  mape: number // Mean Absolute Percentage Error
  rmse: number // Root Mean Square Error
  mae: number // Mean Absolute Error
  bias: number
  accuracy: number // Overall accuracy percentage
  periodAccuracy: number[] // Accuracy for each period
}

export class ForecastService {
  private industryGrowthRates: Record<string, Record<string, number>> = {}
  private seasonalPatterns: Record<string, Record<string, number[]>> = {}
  private companyScaleFactors: Record<string, number> = {}

  constructor() {
    this.initializeIndustryData()
    this.initializeSeasonalPatterns()
    this.initializeCompanyScaleFactors()
  }

  /**
   * Generate forecast using advanced algorithms with AI enhancement
   */
  async generateForecast(
    historicalData: number[],
    periods: number,
    options: ForecastOptions
  ): Promise<ForecastResult> {
    // Validate input data
    const validation = await this.validateHistoricalData(historicalData, options)
    if (!validation.isValid) {
      throw new Error(`Invalid historical data: ${validation.errors.join(', ')}`)
    }

    // Analyze historical trends
    const trendAnalysis = this.analyzeTrends(historicalData, options)
    
    // Calculate base growth rate
    const baseGrowthRate = options.growthRateOverride || 
      this.calculateGrowthRate(historicalData, options)
    
    // Apply industry and company size adjustments
    const adjustedGrowthRate = this.applyIndustryAdjustments(
      baseGrowthRate,
      options.industry,
      options.companySize,
      options.lineItemType
    )

    // Generate base projections
    const baseProjections = this.generateBaseProjections(
      historicalData,
      periods,
      adjustedGrowthRate
    )

    // Apply seasonality if enabled
    const seasonalProjections = options.seasonalityEnabled ?
      this.applySeasonality(baseProjections, options) :
      baseProjections

    // Apply volatility and noise for realism
    const finalProjections = this.applyVolatility(
      seasonalProjections,
      trendAnalysis.volatility,
      options
    )

    // Calculate quality metrics
    const qualityMetrics = this.calculateQualityMetrics(
      historicalData,
      finalProjections,
      options
    )

    // Generate methodology explanation
    const methodology = this.generateMethodologyExplanation(
      options,
      adjustedGrowthRate,
      trendAnalysis
    )

    // Generate assumptions
    const assumptions = this.generateAssumptions(options, adjustedGrowthRate, trendAnalysis)

    return {
      projectedValues: finalProjections.map(val => Math.round(val)),
      methodology,
      assumptions,
      confidence: this.calculateConfidence(qualityMetrics, trendAnalysis),
      seasonalFactors: options.seasonalityEnabled ? 
        this.getSeasonalFactors(options.industry, options.lineItemType, 'quarterly') : 
        undefined,
      growthRate: adjustedGrowthRate,
      trendAnalysis,
      qualityMetrics
    }
  }

  /**
   * Validate forecast parameters and data quality
   */
  async validateForecastParameters(
    historicalData: number[],
    parameters: any,
    config?: any
  ): Promise<ValidationResult> {
    const errors: string[] = []
    const warnings: string[] = []
    const recommendations: string[] = []

    // Check data length
    if (historicalData.length < 3) {
      errors.push('At least 3 historical data points are required for reliable forecasting')
    } else if (historicalData.length < 6) {
      warnings.push('More historical data points would improve forecast accuracy')
      recommendations.push('Consider providing at least 6-12 historical periods for better results')
    }

    // Check for missing or invalid values
    const invalidValues = historicalData.filter(val => val === null || val === undefined || isNaN(val))
    if (invalidValues.length > 0) {
      errors.push(`${invalidValues.length} invalid values found in historical data`)
    }

    // Check for extreme outliers
    const outliers = this.detectOutliers(historicalData)
    if (outliers.length > historicalData.length * 0.3) {
      warnings.push('High number of outliers detected - may affect forecast accuracy')
      recommendations.push('Review historical data for data quality issues')
    }

    // Check parameters
    if (parameters.periods && (parameters.periods < 1 || parameters.periods > 60)) {
      errors.push('Forecast periods must be between 1 and 60')
    }

    if (parameters.growthRateOverride && Math.abs(parameters.growthRateOverride) > 2) {
      warnings.push('Growth rate override seems unusually high - please verify')
    }

    // Calculate data quality score
    const dataQualityScore = this.calculateDataQualityScore(historicalData)

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      dataQualityScore,
      recommendations
    }
  }

  /**
   * Analyze forecast accuracy against actual results
   */
  async analyzeForecastAccuracy(
    forecastData: number[],
    actualData: number[],
    lineItem: string,
    config?: any
  ): Promise<AccuracyAnalysis> {
    if (forecastData.length !== actualData.length) {
      throw new Error('Forecast and actual data must have the same length')
    }

    const n = forecastData.length
    let sumAbsoluteError = 0
    let sumSquaredError = 0
    let sumAbsolutePercentError = 0
    let sumError = 0
    const periodAccuracy: number[] = []

    for (let i = 0; i < n; i++) {
      const forecast = forecastData[i]
      const actual = actualData[i]
      const error = actual - forecast
      const absoluteError = Math.abs(error)
      const squaredError = error * error
      const percentError = actual !== 0 ? Math.abs(error / actual) * 100 : 0
      
      sumAbsoluteError += absoluteError
      sumSquaredError += squaredError
      sumAbsolutePercentError += percentError
      sumError += error
      
      // Calculate period-specific accuracy
      const periodAccuracyValue = actual !== 0 ? 
        Math.max(0, 100 - Math.abs(error / actual) * 100) : 
        (error === 0 ? 100 : 0)
      periodAccuracy.push(periodAccuracyValue)
    }

    const mae = sumAbsoluteError / n
    const rmse = Math.sqrt(sumSquaredError / n)
    const mape = sumAbsolutePercentError / n
    const bias = sumError / n
    const accuracy = periodAccuracy.reduce((sum, acc) => sum + acc, 0) / n

    return {
      mape,
      rmse,
      mae,
      bias,
      accuracy,
      periodAccuracy
    }
  }

  /**
   * Get forecast methodology for a specific line item type
   */
  getForecastMethodology(
    lineItemType: string,
    industry?: string,
    companySize?: string
  ): string {
    const methodologies: Record<string, string> = {
      revenue: `Revenue forecasting uses trend analysis combined with industry growth rates and seasonal patterns. 
        For ${industry || 'general'} companies of ${companySize || 'medium'} size, we apply sector-specific growth 
        multipliers and account for market conditions.`,
      
      expense: `Expense forecasting employs cost behavior analysis, distinguishing between fixed and variable costs. 
        We apply inflation adjustments and scale factors based on revenue projections and operational efficiency trends.`,
      
      balance_sheet: `Balance sheet forecasting uses ratio-based projections maintaining financial statement integrity. 
        Asset and liability projections are tied to operational metrics and maintain proper accounting relationships.`,
      
      cash_flow: `Cash flow forecasting combines operational cash generation with working capital changes and 
        capital expenditure patterns. We account for timing differences and seasonal cash flow variations.`
    }

    return methodologies[lineItemType] || methodologies.revenue
  }

  /**
   * Get seasonal factors for industry and line item combinations
   */
  getSeasonalFactors(
    industry: string,
    lineItemType: string,
    timeScale: string = 'quarterly'
  ): number[] {
    const key = `${industry}_${lineItemType}`
    const factors = this.seasonalPatterns[key] || this.seasonalPatterns.default
    
    if (timeScale === 'monthly') {
      // Convert quarterly to monthly factors
      return this.expandQuarterlyToMonthly(factors)
    }
    
    return factors
  }

  /**
   * Classify line item type for forecasting purposes
   */
  classifyLineItemType(lineItem: string): 'revenue' | 'expense' | 'balance_sheet' | 'cash_flow' {
    const item = lineItem.toLowerCase()
    
    if (item.includes('revenue') || item.includes('sales') || item.includes('income')) {
      return 'revenue'
    } else if (item.includes('cash') && item.includes('flow')) {
      return 'cash_flow'
    } else if (item.includes('assets') || item.includes('liabilities') || 
               item.includes('equity') || item.includes('inventory')) {
      return 'balance_sheet'
    } else {
      return 'expense'
    }
  }

  /**
   * Analyze trends in historical data
   */
  private analyzeTrends(historicalData: number[], options: ForecastOptions): TrendAnalysis {
    const n = historicalData.length
    if (n < 2) {
      return {
        trend: 'stable',
        growthRate: 0,
        volatility: 0,
        seasonality: 'none',
        cyclical: false
      }
    }

    // Calculate period-over-period growth rates
    const growthRates: number[] = []
    for (let i = 1; i < n; i++) {
      if (historicalData[i - 1] !== 0) {
        growthRates.push((historicalData[i] - historicalData[i - 1]) / historicalData[i - 1])
      }
    }

    // Calculate average growth rate
    const avgGrowthRate = growthRates.reduce((sum, rate) => sum + rate, 0) / growthRates.length

    // Calculate volatility (standard deviation of growth rates)
    const variance = growthRates.reduce((sum, rate) => 
      sum + Math.pow(rate - avgGrowthRate, 2), 0) / growthRates.length
    const volatility = Math.sqrt(variance)

    // Determine trend direction
    let trend: 'increasing' | 'decreasing' | 'stable' | 'volatile'
    if (volatility > 0.3) {
      trend = 'volatile'
    } else if (avgGrowthRate > 0.05) {
      trend = 'increasing'
    } else if (avgGrowthRate < -0.05) {
      trend = 'decreasing'
    } else {
      trend = 'stable'
    }

    // Analyze seasonality (simplified)
    const seasonalityStrength = this.calculateSeasonalityStrength(historicalData)
    let seasonality: 'strong' | 'moderate' | 'weak' | 'none'
    if (seasonalityStrength > 0.3) {
      seasonality = 'strong'
    } else if (seasonalityStrength > 0.15) {
      seasonality = 'moderate'
    } else if (seasonalityStrength > 0.05) {
      seasonality = 'weak'
    } else {
      seasonality = 'none'
    }

    return {
      trend,
      growthRate: avgGrowthRate,
      volatility,
      seasonality,
      cyclical: seasonalityStrength > 0.2 && n >= 8
    }
  }

  /**
   * Calculate base growth rate from historical data
   */
  private calculateGrowthRate(historicalData: number[], options: ForecastOptions): number {
    if (historicalData.length < 2) return 0

    // Use compound annual growth rate (CAGR) for longer periods
    if (historicalData.length >= 4) {
      const firstValue = historicalData[0]
      const lastValue = historicalData[historicalData.length - 1]
      const periods = historicalData.length - 1
      
      if (firstValue > 0) {
        return Math.pow(lastValue / firstValue, 1 / periods) - 1
      }
    }

    // Use average period-over-period growth for shorter periods
    let totalGrowth = 0
    let validPeriods = 0
    
    for (let i = 1; i < historicalData.length; i++) {
      if (historicalData[i - 1] > 0) {
        totalGrowth += (historicalData[i] - historicalData[i - 1]) / historicalData[i - 1]
        validPeriods++
      }
    }
    
    return validPeriods > 0 ? totalGrowth / validPeriods : 0
  }

  /**
   * Apply industry and company size adjustments to growth rate
   */
  private applyIndustryAdjustments(
    baseGrowthRate: number,
    industry: string,
    companySize: string,
    lineItemType: string
  ): number {
    const industryMultiplier = this.industryGrowthRates[industry]?.[lineItemType] || 1.0
    const sizeMultiplier = this.companyScaleFactors[companySize] || 1.0
    
    return baseGrowthRate * industryMultiplier * sizeMultiplier
  }

  /**
   * Generate base projections using growth rate
   */
  private generateBaseProjections(
    historicalData: number[],
    periods: number,
    growthRate: number
  ): number[] {
    const lastValue = historicalData[historicalData.length - 1]
    const projections: number[] = []
    
    for (let i = 0; i < periods; i++) {
      const projectedValue = lastValue * Math.pow(1 + growthRate, i + 1)
      projections.push(projectedValue)
    }
    
    return projections
  }

  /**
   * Apply seasonality to projections
   */
  private applySeasonality(
    baseProjections: number[],
    options: ForecastOptions
  ): number[] {
    const seasonalFactors = this.getSeasonalFactors(
      options.industry,
      options.lineItemType,
      'quarterly'
    )
    
    return baseProjections.map((value, index) => {
      const seasonalIndex = index % seasonalFactors.length
      return value * seasonalFactors[seasonalIndex]
    })
  }

  /**
   * Apply realistic volatility to projections
   */
  private applyVolatility(
    projections: number[],
    volatility: number,
    options: ForecastOptions
  ): number[] {
    // Apply controlled randomness based on historical volatility
    return projections.map(value => {
      const randomFactor = 1 + (Math.random() - 0.5) * volatility * 0.5
      return value * randomFactor
    })
  }

  /**
   * Calculate forecast quality metrics
   */
  private calculateQualityMetrics(
    historicalData: number[],
    projections: number[],
    options: ForecastOptions
  ): ForecastQualityMetrics {
    const dataQuality = this.calculateDataQualityScore(historicalData)
    const historicalVariance = this.calculateVariance(historicalData)
    const seasonalityStrength = this.calculateSeasonalityStrength(historicalData)
    const trendReliability = this.calculateTrendReliability(historicalData)
    const outlierCount = this.detectOutliers(historicalData).length

    return {
      dataQuality,
      historicalVariance,
      seasonalityStrength,
      trendReliability,
      outlierCount
    }
  }

  /**
   * Calculate confidence score for the forecast
   */
  private calculateConfidence(
    qualityMetrics: ForecastQualityMetrics,
    trendAnalysis: TrendAnalysis
  ): number {
    let confidence = 0.5 // Base confidence
    
    // Adjust based on data quality
    confidence += qualityMetrics.dataQuality * 0.3
    
    // Adjust based on trend reliability
    confidence += qualityMetrics.trendReliability * 0.2
    
    // Adjust based on volatility (lower volatility = higher confidence)
    confidence += Math.max(0, (0.5 - trendAnalysis.volatility)) * 0.3
    
    // Adjust based on outliers (fewer outliers = higher confidence)
    confidence -= Math.min(0.2, qualityMetrics.outlierCount * 0.05)
    
    return Math.max(0.1, Math.min(1.0, confidence))
  }

  /**
   * Generate methodology explanation
   */
  private generateMethodologyExplanation(
    options: ForecastOptions,
    growthRate: number,
    trendAnalysis: TrendAnalysis
  ): string {
    const methodology = [
      `Applied ${(growthRate * 100).toFixed(1)}% growth rate based on historical trend analysis`,
      `Incorporated ${options.industry} industry patterns and ${options.companySize} company scaling factors`
    ]

    if (options.seasonalityEnabled) {
      methodology.push(`Applied seasonal adjustments for ${options.lineItemType} line items`)
    }

    if (trendAnalysis.volatility > 0.2) {
      methodology.push(`Accounted for high volatility (${(trendAnalysis.volatility * 100).toFixed(1)}%) in projections`)
    }

    return methodology.join('. ') + '.'
  }

  /**
   * Generate forecast assumptions
   */
  private generateAssumptions(
    options: ForecastOptions,
    growthRate: number,
    trendAnalysis: TrendAnalysis
  ): string[] {
    const assumptions = [
      'Historical trends will continue into the forecast period',
      `${options.industry} industry conditions remain stable`,
      `Company maintains current operational efficiency levels`
    ]

    if (options.seasonalityEnabled) {
      assumptions.push('Seasonal patterns observed historically will persist')
    }

    if (Math.abs(growthRate) > 0.1) {
      assumptions.push(`Growth rate of ${(growthRate * 100).toFixed(1)}% is sustainable`)
    }

    if (trendAnalysis.volatility > 0.3) {
      assumptions.push('High volatility periods are temporary and will normalize')
    }

    return assumptions
  }

  // Helper methods for calculations
  private validateHistoricalData(data: number[], options: ForecastOptions): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []

    if (data.length < 2) {
      errors.push('At least 2 historical data points required')
    }

    const invalidCount = data.filter(val => val === null || val === undefined || isNaN(val)).length
    if (invalidCount > 0) {
      errors.push(`${invalidCount} invalid data points found`)
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      dataQualityScore: this.calculateDataQualityScore(data),
      recommendations: []
    }
  }

  private calculateDataQualityScore(data: number[]): number {
    if (data.length === 0) return 0

    const validValues = data.filter(val => val !== null && val !== undefined && !isNaN(val))
    const completeness = validValues.length / data.length

    const outliers = this.detectOutliers(validValues)
    const outlierRatio = outliers.length / validValues.length

    const consistency = 1 - Math.min(1, outlierRatio * 2)

    return (completeness * 0.6 + consistency * 0.4)
  }

  private detectOutliers(data: number[]): number[] {
    if (data.length < 4) return []

    const sorted = [...data].sort((a, b) => a - b)
    const q1 = sorted[Math.floor(sorted.length * 0.25)]
    const q3 = sorted[Math.floor(sorted.length * 0.75)]
    const iqr = q3 - q1
    const lowerBound = q1 - 1.5 * iqr
    const upperBound = q3 + 1.5 * iqr

    return data.filter(val => val < lowerBound || val > upperBound)
  }

  private calculateVariance(data: number[]): number {
    if (data.length < 2) return 0

    const mean = data.reduce((sum, val) => sum + val, 0) / data.length
    const variance = data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length

    return variance
  }

  private calculateSeasonalityStrength(data: number[]): number {
    if (data.length < 4) return 0

    // Simple seasonality detection using autocorrelation
    const mean = data.reduce((sum, val) => sum + val, 0) / data.length
    let autocorrelation = 0
    const lag = Math.min(4, Math.floor(data.length / 2))

    for (let i = 0; i < data.length - lag; i++) {
      autocorrelation += (data[i] - mean) * (data[i + lag] - mean)
    }

    const variance = this.calculateVariance(data)
    return variance > 0 ? Math.abs(autocorrelation / ((data.length - lag) * variance)) : 0
  }

  private calculateTrendReliability(data: number[]): number {
    if (data.length < 3) return 0.5

    const growthRates: number[] = []
    for (let i = 1; i < data.length; i++) {
      if (data[i - 1] !== 0) {
        growthRates.push((data[i] - data[i - 1]) / data[i - 1])
      }
    }

    if (growthRates.length === 0) return 0.5

    const avgGrowthRate = growthRates.reduce((sum, rate) => sum + rate, 0) / growthRates.length
    const variance = growthRates.reduce((sum, rate) => 
      sum + Math.pow(rate - avgGrowthRate, 2), 0) / growthRates.length

    // Lower variance = higher reliability
    return Math.max(0.1, Math.min(1.0, 1 - Math.sqrt(variance)))
  }

  private expandQuarterlyToMonthly(quarterlyFactors: number[]): number[] {
    const monthlyFactors: number[] = []
    quarterlyFactors.forEach(factor => {
      // Distribute quarterly factor across 3 months with slight variation
      monthlyFactors.push(factor * 0.95, factor, factor * 1.05)
    })
    return monthlyFactors
  }

  private initializeIndustryData(): void {
    this.industryGrowthRates = {
      'Technology': {
        revenue: 1.15,
        expense: 1.10,
        balance_sheet: 1.12,
        cash_flow: 1.08
      },
      'Healthcare': {
        revenue: 1.08,
        expense: 1.06,
        balance_sheet: 1.05,
        cash_flow: 1.07
      },
      'Financial Services': {
        revenue: 1.06,
        expense: 1.04,
        balance_sheet: 1.03,
        cash_flow: 1.05
      },
      'Manufacturing': {
        revenue: 1.04,
        expense: 1.05,
        balance_sheet: 1.02,
        cash_flow: 1.03
      },
      'Retail': {
        revenue: 1.03,
        expense: 1.02,
        balance_sheet: 1.01,
        cash_flow: 1.02
      }
    }
  }

  private initializeSeasonalPatterns(): void {
    this.seasonalPatterns = {
      'Technology_revenue': [0.95, 1.0, 1.05, 1.0],
      'Retail_revenue': [0.8, 0.9, 1.0, 1.3],
      'Healthcare_revenue': [1.0, 1.0, 1.0, 1.0],
      'Manufacturing_revenue': [0.9, 1.1, 1.05, 0.95],
      'default': [1.0, 1.0, 1.0, 1.0]
    }
  }

  private initializeCompanyScaleFactors(): void {
    this.companyScaleFactors = {
      'Startup': 1.2,
      'Small Business': 1.1,
      'Mid-Market': 1.0,
      'Enterprise': 0.95
    }
  }
}