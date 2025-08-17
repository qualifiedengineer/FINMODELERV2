import express from 'express'
import { OllamaService } from '../services/OllamaService'

const router = express.Router()

// Initialize Ollama service
const ollamaService = new OllamaService('mistral:7b', 'mistral:7b')

// Chat endpoint for financial modeling assistance
router.post('/chat', async (req, res) => {
  try {
    const { prompt } = req.body

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' })
    }

    // Use Ollama to generate response
    const response = await ollamaService.generateFinancialResponse(prompt)
    
    res.json({ response })
  } catch (error) {
    console.error('Chat API error:', error)
    res.status(500).json({ 
      error: 'Failed to generate response',
      response: 'I apologize, but I encountered an issue processing your request. Please try again or rephrase your question.'
    })
  }
})

// Health check for chat service
router.get('/health', async (req, res) => {
  try {
    const health = await ollamaService.healthCheck()
    res.json(health)
  } catch (error) {
    res.status(500).json({ status: 'error', available: false })
  }
})

export default router