import express from 'express'
import { DatabaseService } from '../services/DatabaseService'
import { OllamaService } from '../services/OllamaService'

export const modelRoutes = express.Router()

// Get all models
modelRoutes.get('/', async (req, res) => {
  try {
    const dbService: DatabaseService = req.app.locals.dbService
    const models = await dbService.getModels()
    res.json(models)
  } catch (error) {
    console.error('Error fetching models:', error)
    res.status(500).json({ error: 'Failed to fetch models' })
  }
})

// Get specific model
modelRoutes.get('/:id', async (req, res) => {
  try {
    const dbService: DatabaseService = req.app.locals.dbService
    const model = await dbService.getModel(req.params.id)
    
    if (!model) {
      return res.status(404).json({ error: 'Model not found' })
    }
    
    res.json(model)
  } catch (error) {
    console.error('Error fetching model:', error)
    res.status(500).json({ error: 'Failed to fetch model' })
  }
})

// Save model
modelRoutes.post('/', async (req, res) => {
  try {
    const dbService: DatabaseService = req.app.locals.dbService
    const modelId = await dbService.saveModel(req.body)
    res.json({ id: modelId, message: 'Model saved successfully' })
  } catch (error) {
    console.error('Error saving model:', error)
    res.status(500).json({ error: 'Failed to save model' })
  }
})

// Delete model
modelRoutes.delete('/:id', async (req, res) => {
  try {
    const dbService: DatabaseService = req.app.locals.dbService
    await dbService.deleteModel(req.params.id)
    res.json({ message: 'Model deleted successfully' })
  } catch (error) {
    console.error('Error deleting model:', error)
    res.status(500).json({ error: 'Failed to delete model' })
  }
})

// Get line item suggestions
modelRoutes.post('/suggest-line-items', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { statementType } = req.body
    
    const suggestions = await ollamaService.suggestLineItems(statementType)
    res.json(suggestions)
  } catch (error) {
    console.error('Error getting line item suggestions:', error)
    res.status(500).json({ error: 'Failed to get suggestions' })
  }
})