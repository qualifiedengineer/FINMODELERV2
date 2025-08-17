import express from 'express'
import { OllamaService } from '../services/OllamaService'

export const documentRoutes = express.Router()

/**
 * Document classification endpoint
 * Classifies financial document requests using AI
 */
documentRoutes.post('/classify', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { prompt, context, preferences } = req.body

    if (!prompt) {
      return res.status(400).json({
        error: 'Prompt is required for document classification',
        code: 'MISSING_PROMPT'
      })
    }

    // Build classification prompt for AI
    const classificationPrompt = buildClassificationPrompt(prompt, context)
    
    // Get AI classification
    const response = await ollamaService.generateResponse(classificationPrompt)
    
    // Parse the response
    const classification = parseClassificationResponse(response, prompt, context)
    
    res.json({
      success: true,
      classification,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Document classification error:', error)
    
    // Provide fallback classification
    const fallbackClassification = getFallbackClassification(req.body.prompt, req.body.context)
    
    res.status(200).json({
      success: true,
      classification: fallbackClassification,
      fallback: true,
      error: 'AI classification failed, using fallback',
      timestamp: new Date().toISOString()
    })
  }
})

/**
 * Document type mapping endpoint
 * Returns available document types and their descriptions
 */
documentRoutes.get('/types', (req, res) => {
  const documentTypes = {
    'profitability-analysis': {
      title: 'Profitability Analysis',
      description: 'Analyze revenue, costs, margins, and overall profitability',
      complexity: 'intermediate',
      timeframe: 'quarterly',
      keyMetrics: ['gross margin', 'operating margin', 'net margin', 'EBITDA']
    },
    'break-even-analysis': {
      title: 'Break-Even Analysis',
      description: 'Calculate break-even point with fixed and variable costs',
      complexity: 'basic',
      timeframe: 'monthly',
      keyMetrics: ['fixed costs', 'variable costs', 'contribution margin', 'break-even point']
    },
    'cash-flow-forecast': {
      title: 'Cash Flow Forecast',
      description: 'Project future cash flows from operating, investing, and financing activities',
      complexity: 'intermediate',
      timeframe: 'monthly',
      keyMetrics: ['operating cash flow', 'free cash flow', 'cash burn rate', 'runway']
    },
    'budget-variance': {
      title: 'Budget Variance Analysis',
      description: 'Compare actual results against budget with variance analysis',
      complexity: 'intermediate',
      timeframe: 'monthly',
      keyMetrics: ['budget vs actual', 'variance %', 'favorable/unfavorable', 'YTD variance']
    },
    'roi-analysis': {
      title: 'ROI Analysis',
      description: 'Evaluate return on investment with NPV, IRR, and payback calculations',
      complexity: 'advanced',
      timeframe: 'annual',
      keyMetrics: ['NPV', 'IRR', 'payback period', 'ROI %']
    },
    'cost-benefit-analysis': {
      title: 'Cost-Benefit Analysis',
      description: 'Quantitative analysis of costs versus benefits for decision making',
      complexity: 'intermediate',
      timeframe: 'annual',
      keyMetrics: ['total costs', 'total benefits', 'net benefit', 'benefit-cost ratio']
    },
    'financial-dashboard': {
      title: 'Financial Dashboard',
      description: 'Comprehensive view of key financial metrics and KPIs',
      complexity: 'basic',
      timeframe: 'monthly',
      keyMetrics: ['revenue', 'expenses', 'profit', 'cash flow', 'key ratios']
    },
    'sensitivity-analysis': {
      title: 'Sensitivity Analysis',
      description: 'Analyze how changes in key variables affect outcomes',
      complexity: 'advanced',
      timeframe: 'scenario-based',
      keyMetrics: ['base case', 'best case', 'worst case', 'sensitivity factors']
    },
    'scenario-analysis': {
      title: 'Scenario Analysis',
      description: 'Multiple scenario projections with different assumptions',
      complexity: 'advanced',
      timeframe: 'annual',
      keyMetrics: ['scenario outcomes', 'probability weights', 'expected value', 'risk assessment']
    }
  }

  res.json({
    success: true,
    documentTypes,
    count: Object.keys(documentTypes).length
  })
})

/**
 * Industry mapping endpoint
 * Returns available industries and their characteristics
 */
documentRoutes.get('/industries', (req, res) => {
  const industries = {
    'technology': {
      name: 'Technology',
      characteristics: ['high growth', 'R&D intensive', 'scalable'],
      commonMetrics: ['ARR', 'MRR', 'CAC', 'LTV', 'churn rate'],
      typicalMargins: { gross: 70, operating: 20 }
    },
    'healthcare': {
      name: 'Healthcare',
      characteristics: ['regulated', 'long sales cycles', 'high compliance costs'],
      commonMetrics: ['patient volume', 'revenue per patient', 'compliance costs'],
      typicalMargins: { gross: 60, operating: 15 }
    },
    'manufacturing': {
      name: 'Manufacturing',
      characteristics: ['capital intensive', 'inventory management', 'supply chain'],
      commonMetrics: ['inventory turnover', 'capacity utilization', 'cost per unit'],
      typicalMargins: { gross: 25, operating: 8 }
    },
    'retail': {
      name: 'Retail',
      characteristics: ['seasonal', 'inventory intensive', 'customer focused'],
      commonMetrics: ['same-store sales', 'inventory turnover', 'customer acquisition'],
      typicalMargins: { gross: 40, operating: 5 }
    },
    'financial-services': {
      name: 'Financial Services',
      characteristics: ['regulated', 'risk management', 'capital requirements'],
      commonMetrics: ['AUM', 'net interest margin', 'loan loss provisions'],
      typicalMargins: { gross: 80, operating: 25 }
    },
    'real-estate': {
      name: 'Real Estate',
      characteristics: ['cyclical', 'capital intensive', 'location dependent'],
      commonMetrics: ['occupancy rate', 'rent per sq ft', 'cap rate'],
      typicalMargins: { gross: 50, operating: 20 }
    },
    'energy': {
      name: 'Energy',
      characteristics: ['commodity driven', 'capital intensive', 'cyclical'],
      commonMetrics: ['production volume', 'commodity prices', 'reserves'],
      typicalMargins: { gross: 30, operating: 10 }
    },
    'saas': {
      name: 'SaaS',
      characteristics: ['recurring revenue', 'scalable', 'subscription based'],
      commonMetrics: ['MRR', 'ARR', 'churn', 'LTV/CAC', 'NRR'],
      typicalMargins: { gross: 80, operating: 20 }
    }
  }

  res.json({
    success: true,
    industries,
    count: Object.keys(industries).length
  })
})

/**
 * Classification feedback endpoint
 * Records user feedback on classification accuracy
 */
documentRoutes.post('/feedback', async (req, res) => {
  try {
    const { 
      originalPrompt, 
      classification, 
      feedback,
      userId 
    } = req.body

    if (!originalPrompt || !classification || !feedback) {
      return res.status(400).json({
        error: 'Missing required fields for feedback',
        code: 'MISSING_FEEDBACK_DATA'
      })
    }

    // Store feedback (in a real implementation, this would go to a database)
    const feedbackRecord = {
      id: `feedback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      originalPrompt,
      classification,
      feedback,
      userId,
      timestamp: new Date().toISOString()
    }

    // Log feedback for analysis
    console.log('Classification feedback received:', feedbackRecord)

    res.json({
      success: true,
      message: 'Feedback recorded successfully',
      feedbackId: feedbackRecord.id
    })

  } catch (error) {
    console.error('Feedback recording error:', error)
    res.status(500).json({
      error: 'Failed to record feedback',
      code: 'FEEDBACK_ERROR'
    })
  }
})

/**
 * Classification validation endpoint
 * Validates a classification result
 */
documentRoutes.post('/validate', async (req, res) => {
  try {
    const { classification } = req.body

    if (!classification) {
      return res.status(400).json({
        error: 'Classification data is required',
        code: 'MISSING_CLASSIFICATION'
      })
    }

    const validation = validateClassification(classification)

    res.json({
      success: true,
      validation,
      isValid: validation.isValid,
      issues: validation.issues,
      suggestions: validation.suggestions
    })

  } catch (error) {
    console.error('Classification validation error:', error)
    res.status(500).json({
      error: 'Failed to validate classification',
      code: 'VALIDATION_ERROR'
    })
  }
})

/**
 * Build classification prompt for AI
 */
function buildClassificationPrompt(prompt: string, context?: any): string {
  return `
You are a financial analysis expert. Analyze this request and classify the type of financial document needed.

User Request: "${prompt}"

${context ? `Additional Context: ${JSON.stringify(context)}` : ''}

Please analyze and respond with a JSON object containing:
{
  "documentType": "one of: profitability-analysis, break-even-analysis, cash-flow-forecast, budget-variance, roi-analysis, cost-benefit-analysis, financial-dashboard, sensitivity-analysis, scenario-analysis, custom",
  "industry": "identified industry or 'general'",
  "complexity": "basic, intermediate, or advanced",
  "confidence": "confidence score 0-1",
  "title": "suggested document title",
  "description": "brief description of what this document will analyze",
  "extractedContext": {
    "timeframe": "identified time period",
    "businessType": "type of business",
    "keyMetrics": ["list", "of", "key", "metrics", "mentioned"],
    "objectives": ["main", "objectives", "identified"],
    "stakeholders": ["identified", "stakeholders"],
    "constraints": ["any", "constraints", "mentioned"]
  },
  "suggestedImprovements": ["suggestions to make the request more specific"]
}

Focus on:
1. What type of financial analysis is being requested
2. What industry context can be inferred
3. How complex the analysis should be
4. What specific metrics or calculations are needed
5. What time period should be analyzed
6. Who are the stakeholders or audience
7. Any constraints or requirements mentioned

Respond only with valid JSON.
  `.trim()
}

/**
 * Parse AI classification response
 */
function parseClassificationResponse(response: string, originalPrompt: string, context?: any): any {
  try {
    // Extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON found in response')
    }

    const parsed = JSON.parse(jsonMatch[0])
    
    return {
      documentType: parsed.documentType || extractDocumentType(originalPrompt),
      industry: parsed.industry || identifyIndustry(originalPrompt),
      complexity: parsed.complexity || determineComplexity(originalPrompt),
      confidence: Math.min(Math.max(parsed.confidence || 0.7, 0), 1),
      title: parsed.title || generateFallbackTitle(originalPrompt),
      description: parsed.description || 'Financial analysis document',
      extractedContext: {
        industry: parsed.extractedContext?.industry,
        businessType: parsed.extractedContext?.businessType,
        timeframe: parsed.extractedContext?.timeframe,
        analysisType: parsed.documentType,
        keyMetrics: parsed.extractedContext?.keyMetrics || [],
        objectives: parsed.extractedContext?.objectives || [],
        stakeholders: parsed.extractedContext?.stakeholders || [],
        constraints: parsed.extractedContext?.constraints || [],
        ...context
      },
      suggestedImprovements: parsed.suggestedImprovements || []
    }
  } catch (error) {
    console.error('Failed to parse classification response:', error)
    return getFallbackClassification(originalPrompt, context)
  }
}

/**
 * Fallback classification when AI fails
 */
function getFallbackClassification(prompt: string, context?: any): any {
  const documentType = extractDocumentType(prompt)
  const industry = identifyIndustry(prompt)
  const complexity = determineComplexity(prompt)

  return {
    documentType,
    industry,
    complexity,
    confidence: 0.6,
    title: generateFallbackTitle(prompt),
    description: 'Financial analysis document',
    extractedContext: {
      analysisType: documentType,
      industry,
      ...context
    },
    suggestedImprovements: [
      'Consider specifying the time period for analysis',
      'Include specific metrics or KPIs you want to track',
      'Mention your industry for more relevant insights',
      'Clarify the purpose and audience for this analysis'
    ]
  }
}

/**
 * Extract document type from natural language
 */
function extractDocumentType(prompt: string): string {
  const normalizedPrompt = prompt.toLowerCase()
  
  const patterns: Record<string, string[]> = {
    'profitability-analysis': ['profitability', 'profit analysis', 'margin analysis', 'earnings analysis'],
    'break-even-analysis': ['break-even', 'breakeven', 'break even', 'cost volume profit'],
    'cash-flow-forecast': ['cash flow', 'cashflow', 'cash forecast', 'liquidity analysis'],
    'budget-variance': ['budget variance', 'budget vs actual', 'variance analysis', 'budget comparison'],
    'roi-analysis': ['roi', 'return on investment', 'investment analysis', 'npv', 'irr'],
    'cost-benefit-analysis': ['cost benefit', 'cost-benefit', 'benefit analysis', 'investment evaluation'],
    'financial-dashboard': ['dashboard', 'kpi dashboard', 'financial dashboard', 'metrics dashboard'],
    'sensitivity-analysis': ['sensitivity', 'what-if', 'sensitivity analysis'],
    'scenario-analysis': ['scenario analysis', 'multiple scenarios', 'best case worst case']
  }

  for (const [type, keywords] of Object.entries(patterns)) {
    if (keywords.some(keyword => normalizedPrompt.includes(keyword))) {
      return type
    }
  }

  return 'custom'
}

/**
 * Identify industry from context
 */
function identifyIndustry(prompt: string): string {
  const normalizedPrompt = prompt.toLowerCase()
  
  const industryKeywords: Record<string, string[]> = {
    'technology': ['tech', 'software', 'saas', 'app', 'digital', 'startup'],
    'healthcare': ['healthcare', 'medical', 'hospital', 'clinic', 'pharma', 'patient'],
    'manufacturing': ['manufacturing', 'factory', 'production', 'assembly', 'industrial'],
    'retail': ['retail', 'store', 'shop', 'ecommerce', 'sales', 'customer'],
    'financial-services': ['bank', 'finance', 'insurance', 'investment', 'lending'],
    'real-estate': ['real estate', 'property', 'rental', 'construction', 'development'],
    'energy': ['energy', 'oil', 'gas', 'renewable', 'utility', 'power'],
    'saas': ['saas', 'subscription', 'recurring revenue', 'mrr', 'arr', 'churn']
  }

  for (const [industry, keywords] of Object.entries(industryKeywords)) {
    if (keywords.some(keyword => normalizedPrompt.includes(keyword))) {
      return industry
    }
  }

  return 'general'
}

/**
 * Determine complexity level
 */
function determineComplexity(prompt: string): string {
  const normalizedPrompt = prompt.toLowerCase()
  
  const complexityIndicators = {
    advanced: ['npv', 'irr', 'sensitivity', 'monte carlo', 'scenario', 'optimization', 'regression'],
    intermediate: ['variance', 'forecast', 'projection', 'analysis', 'comparison', 'trend'],
    basic: ['simple', 'basic', 'quick', 'overview', 'summary']
  }

  if (complexityIndicators.advanced.some(indicator => normalizedPrompt.includes(indicator))) {
    return 'advanced'
  }
  
  if (complexityIndicators.intermediate.some(indicator => normalizedPrompt.includes(indicator))) {
    return 'intermediate'
  }

  return 'basic'
}

/**
 * Generate fallback title
 */
function generateFallbackTitle(prompt: string): string {
  const documentType = extractDocumentType(prompt)
  
  const titles: Record<string, string> = {
    'profitability-analysis': 'Profitability Analysis',
    'break-even-analysis': 'Break-Even Analysis',
    'cash-flow-forecast': 'Cash Flow Forecast',
    'budget-variance': 'Budget Variance Analysis',
    'roi-analysis': 'ROI Analysis',
    'cost-benefit-analysis': 'Cost-Benefit Analysis',
    'financial-dashboard': 'Financial Dashboard',
    'sensitivity-analysis': 'Sensitivity Analysis',
    'scenario-analysis': 'Scenario Analysis',
    'custom': 'Financial Analysis'
  }

  return titles[documentType] || 'Financial Analysis'
}

/**
 * Validate classification result
 */
function validateClassification(classification: any): any {
  const issues: string[] = []
  const suggestions: string[] = []

  // Check confidence level
  if (classification.confidence < 0.5) {
    issues.push('Low confidence classification')
    suggestions.push('Consider providing more specific details in your request')
  }

  // Check for custom document type
  if (classification.documentType === 'custom') {
    issues.push('Could not identify specific document type')
    suggestions.push('Try using more specific financial analysis terms')
  }

  // Check for missing context
  if (!classification.extractedContext?.keyMetrics?.length) {
    suggestions.push('Consider mentioning specific metrics you want to analyze')
  }

  if (!classification.extractedContext?.timeframe) {
    suggestions.push('Specify the time period for your analysis')
  }

  // Check title and description
  if (!classification.title || classification.title.length < 5) {
    issues.push('Generated title is too short or missing')
  }

  if (!classification.description || classification.description.length < 10) {
    issues.push('Generated description is too short or missing')
  }

  return {
    isValid: issues.length === 0,
    issues,
    suggestions,
    confidence: classification.confidence,
    completeness: calculateCompleteness(classification)
  }
}

/**
 * Calculate completeness score
 */
function calculateCompleteness(classification: any): number {
  let score = 0
  const maxScore = 10

  // Document type identified (not custom)
  if (classification.documentType !== 'custom') score += 2

  // Industry identified (not general)
  if (classification.industry !== 'general') score += 1

  // High confidence
  if (classification.confidence >= 0.8) score += 2
  else if (classification.confidence >= 0.6) score += 1

  // Has title and description
  if (classification.title && classification.title.length > 5) score += 1
  if (classification.description && classification.description.length > 10) score += 1

  // Has extracted context
  if (classification.extractedContext?.keyMetrics?.length) score += 1
  if (classification.extractedContext?.objectives?.length) score += 1
  if (classification.extractedContext?.timeframe) score += 1

  return score / maxScore
}