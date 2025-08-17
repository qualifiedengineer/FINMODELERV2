/**
 * Ollama Service
 * Handles communication with Ollama AI service
 */
export class OllamaService {
  private baseUrl: string
  private model: string

  constructor(baseUrl: string = 'http://localhost:11434', model: string = 'mistral:7b') {
    this.baseUrl = baseUrl
    this.model = model
  }

  /**
   * Generate a response from Ollama
   */
  async generateResponse(prompt: string, options?: any): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          prompt,
          stream: false,
          options: {
            temperature: options?.temperature || 0.7,
            max_tokens: options?.max_tokens || 2000,
            ...options
          }
        })
      })

      if (!response.ok) {
        throw new Error(`Ollama request failed: ${response.statusText}`)
      }

      const data = await response.json()
      return data.response || ''
    } catch (error) {
      console.error('Ollama service error:', error)
      // Return a fallback response for development
      return this.getFallbackResponse(prompt)
    }
  }

  /**
   * Check if Ollama service is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      })
      return response.ok
    } catch (error) {
      console.warn('Ollama service not available:', error)
      return false
    }
  }

  /**
   * Get available models
   */
  async getModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`)
      if (!response.ok) {
        throw new Error('Failed to fetch models')
      }
      
      const data = await response.json()
      return data.models?.map((model: any) => model.name) || []
    } catch (error) {
      console.error('Failed to get models:', error)
      return [this.model]
    }
  }

  /**
   * Fallback response for development when Ollama is not available
   */
  private getFallbackResponse(prompt: string): string {
    if (prompt.includes('JSON') || prompt.includes('json')) {
      return JSON.stringify({
        title: 'Sample Financial Analysis',
        description: 'AI-generated financial document structure',
        categories: [
          {
            name: 'revenue',
            displayName: 'Revenue',
            description: 'Revenue streams and income sources',
            level: 1,
            order: 1,
            categoryType: 'section',
            required: true,
            lineItems: [
              {
                name: 'total_revenue',
                displayName: 'Total Revenue',
                description: 'Total revenue from all sources',
                dataType: 'currency',
                isCalculated: false,
                isRequired: true,
                order: 1,
                level: 1,
                dependencies: [],
                complexityLevel: 'basic',
                industryRelevance: 1.0
              }
            ],
            children: []
          },
          {
            name: 'costs',
            displayName: 'Costs',
            description: 'Cost of goods sold and operating expenses',
            level: 1,
            order: 2,
            categoryType: 'section',
            required: true,
            lineItems: [
              {
                name: 'total_costs',
                displayName: 'Total Costs',
                description: 'Total costs and expenses',
                dataType: 'currency',
                isCalculated: false,
                isRequired: true,
                order: 1,
                level: 1,
                dependencies: [],
                complexityLevel: 'basic',
                industryRelevance: 1.0
              }
            ],
            children: []
          },
          {
            name: 'profitability',
            displayName: 'Profitability',
            description: 'Profit calculations and margins',
            level: 1,
            order: 3,
            categoryType: 'section',
            required: true,
            lineItems: [
              {
                name: 'net_profit',
                displayName: 'Net Profit',
                description: 'Total revenue minus total costs',
                dataType: 'currency',
                isCalculated: true,
                isRequired: true,
                order: 1,
                level: 1,
                dependencies: ['total_revenue', 'total_costs'],
                complexityLevel: 'basic',
                industryRelevance: 1.0
              }
            ],
            children: []
          }
        ]
      })
    }

    return 'This is a fallback response from the Ollama service. The actual Ollama instance is not available.'
  }
}