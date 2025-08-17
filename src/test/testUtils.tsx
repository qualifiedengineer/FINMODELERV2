import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { vi } from 'vitest'

// Define types locally since they might not exist yet
interface AppConfig {
  statementType: 'income-statement' | 'balance-sheet' | 'cash-flow-statement'
  industry: string
  timeScale: string
  companySize: string
}

interface FinancialData {
  columns: string[]
  rows: Array<{
    name: string
    values: number[]
    isCalculated: boolean
    isTotal: boolean
    category: string
    description: string
    formula?: string
    indent?: boolean
    hasChildren?: boolean
  }>
}

// Custom render function without providers for now
interface CustomRenderOptions extends RenderOptions {}

export const renderWithProviders = (
  ui: ReactElement,
  options: CustomRenderOptions = {}
) => {
  return render(ui, options)
}

// Mock data generators
export const createMockAppConfig = (overrides: Partial<AppConfig> = {}): AppConfig => ({
  statementType: 'income-statement',
  industry: 'Technology',
  timeScale: 'Quarterly',
  companySize: 'Medium',
  ...overrides,
})

export const createMockFinancialData = (overrides: Partial<FinancialData> = {}): FinancialData => ({
  columns: ['TTM', 'Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
  rows: [
    {
      name: 'Total Revenue',
      values: [10000, 2500, 2600, 2700, 2800],
      isCalculated: false,
      isTotal: true,
      category: 'revenue',
      description: 'Total sales revenue'
    },
    {
      name: 'Cost of Revenue',
      values: [6500, 1625, 1690, 1755, 1820],
      isCalculated: false,
      isTotal: false,
      category: 'cogs',
      description: 'Direct costs of producing goods/services'
    },
    {
      name: 'Gross Profit',
      values: [3500, 875, 910, 945, 980],
      isCalculated: true,
      isTotal: true,
      category: 'gross_profit',
      formula: 'Total Revenue - Cost of Revenue',
      description: 'Revenue minus Cost of Revenue'
    }
  ],
  ...overrides,
})

// Mock API responses
export const mockOllamaResponse = (response: any) => ({
  response: JSON.stringify(response)
})

// Test helpers
export const waitForLoadingToFinish = () => {
  return new Promise(resolve => setTimeout(resolve, 100))
}

export const mockFetch = (response: any, status = 200) => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(response),
  })
}

// Mock Ollama service
export const createMockOllamaService = () => ({
  explainFormula: vi.fn().mockResolvedValue({
    plainEnglish: 'Mock formula explanation',
    stepByStep: ['Step 1', 'Step 2'],
    example: {
      description: 'Mock example',
      inputs: {},
      formula: 'mock formula',
      result: 100,
      steps: [],
      explanation: 'Mock explanation'
    },
    assumptions: [],
    limitations: [],
    confidence: 0.9,
    relatedConcepts: []
  }),
  analyzeFinancials: vi.fn().mockResolvedValue({
    insights: [],
    warnings: [],
    recommendations: [],
    ratios: [],
    trends: [],
    anomalies: [],
    summary: 'Mock analysis',
    confidence: 0.8
  }),
  isAvailable: vi.fn().mockResolvedValue(true),
  healthCheck: vi.fn().mockResolvedValue({
    status: 'healthy',
    available: true,
    model: 'mistral:7b'
  })
})

// Re-export everything from testing-library
export * from '@testing-library/react'
export { default as userEvent } from '@testing-library/user-event'