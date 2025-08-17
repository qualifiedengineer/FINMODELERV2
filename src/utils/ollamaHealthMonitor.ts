// Ollama service health monitoring utility for frontend

export interface OllamaHealthStatus {
  status: string
  model: string
  available: boolean
  performance: {
    responseTime: number
    warmupTime: number
    lastChecked: Date
    averageResponseTime: number
    successRate: number
  }
  lastError?: string
}

export class OllamaHealthMonitor {
  private static instance: OllamaHealthMonitor
  private healthStatus: OllamaHealthStatus | null = null
  private lastCheck: Date = new Date(0)
  private checkInterval: number = 30000 // 30 seconds
  private listeners: Array<(status: OllamaHealthStatus) => void> = []

  private constructor() {
    this.startMonitoring()
  }

  static getInstance(): OllamaHealthMonitor {
    if (!OllamaHealthMonitor.instance) {
      OllamaHealthMonitor.instance = new OllamaHealthMonitor()
    }
    return OllamaHealthMonitor.instance
  }

  async checkHealth(): Promise<OllamaHealthStatus> {
    try {
      const response = await fetch('/api/analysis/ollama/health')
      
      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status}`)
      }

      const healthStatus = await response.json()
      this.healthStatus = healthStatus
      this.lastCheck = new Date()
      
      // Notify listeners
      this.listeners.forEach(listener => listener(healthStatus))
      
      return healthStatus
    } catch (error) {
      console.error('Ollama health check failed:', error)
      
      const errorStatus: OllamaHealthStatus = {
        status: 'error',
        model: 'unknown',
        available: false,
        performance: {
          responseTime: -1,
          warmupTime: -1,
          lastChecked: new Date(),
          averageResponseTime: -1,
          successRate: 0
        },
        lastError: error instanceof Error ? error.message : 'Unknown error'
      }
      
      this.healthStatus = errorStatus
      this.listeners.forEach(listener => listener(errorStatus))
      
      return errorStatus
    }
  }

  async warmupModel(): Promise<boolean> {
    try {
      const response = await fetch('/api/analysis/ollama/warmup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(`Warmup failed: ${response.status}`)
      }

      const result = await response.json()
      console.log('Model warmup result:', result.message)
      
      // Refresh health status after warmup
      await this.checkHealth()
      
      return result.success
    } catch (error) {
      console.error('Model warmup failed:', error)
      return false
    }
  }

  getHealthStatus(): OllamaHealthStatus | null {
    return this.healthStatus
  }

  isHealthy(): boolean {
    return this.healthStatus?.available === true && this.healthStatus?.status === 'healthy'
  }

  getPerformanceMetrics() {
    return this.healthStatus?.performance || null
  }

  onHealthChange(listener: (status: OllamaHealthStatus) => void): () => void {
    this.listeners.push(listener)
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  }

  private startMonitoring(): void {
    // Initial health check
    this.checkHealth()

    // Set up periodic health checks
    setInterval(() => {
      this.checkHealth()
    }, this.checkInterval)
  }

  // Get health status with caching
  async getHealthStatusCached(maxAge: number = 10000): Promise<OllamaHealthStatus> {
    const now = new Date()
    const timeSinceLastCheck = now.getTime() - this.lastCheck.getTime()

    if (this.healthStatus && timeSinceLastCheck < maxAge) {
      return this.healthStatus
    }

    return await this.checkHealth()
  }

  // Check if service needs attention
  needsAttention(): boolean {
    if (!this.healthStatus) return true
    
    const performance = this.healthStatus.performance
    return (
      !this.healthStatus.available ||
      performance.successRate < 0.8 ||
      performance.averageResponseTime > 10000 // 10 seconds
    )
  }

  // Get status summary for UI
  getStatusSummary(): {
    status: 'healthy' | 'warning' | 'error' | 'unknown'
    message: string
    details?: string
  } {
    if (!this.healthStatus) {
      return {
        status: 'unknown',
        message: 'Health status unknown'
      }
    }

    if (!this.healthStatus.available) {
      return {
        status: 'error',
        message: 'AI service unavailable',
        details: this.healthStatus.lastError
      }
    }

    const performance = this.healthStatus.performance
    
    if (performance.successRate < 0.8) {
      return {
        status: 'warning',
        message: `AI service unstable (${Math.round(performance.successRate * 100)}% success rate)`,
        details: 'Some requests may fail or be slow'
      }
    }

    if (performance.averageResponseTime > 5000) {
      return {
        status: 'warning',
        message: 'AI service responding slowly',
        details: `Average response time: ${Math.round(performance.averageResponseTime)}ms`
      }
    }

    return {
      status: 'healthy',
      message: 'AI service operational',
      details: `Response time: ${Math.round(performance.averageResponseTime)}ms`
    }
  }
}

// Export singleton instance
export const ollamaHealthMonitor = OllamaHealthMonitor.getInstance()

// Utility functions
export const checkOllamaHealth = () => ollamaHealthMonitor.checkHealth()
export const warmupOllamaModel = () => ollamaHealthMonitor.warmupModel()
export const getOllamaStatus = () => ollamaHealthMonitor.getStatusSummary()