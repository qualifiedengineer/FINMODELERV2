import sqlite3 from 'sqlite3'
import { promisify } from 'util'
import path from 'path'

export class DatabaseService {
  private db: sqlite3.Database | null = null

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      const dbPath = path.join(process.cwd(), 'data', 'financial_models.db')
      
      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Error opening database:', err)
          reject(err)
          return
        }
        
        console.log('Connected to SQLite database')
        this.createTables().then(resolve).catch(reject)
      })
    })
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))

    // Create models table
    await run(`
      CREATE TABLE IF NOT EXISTS models (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        config JSON NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Create time periods table
    await run(`
      CREATE TABLE IF NOT EXISTS time_periods (
        id TEXT PRIMARY KEY,
        model_id TEXT REFERENCES models(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        type TEXT CHECK(type IN ('forecast', 'actual')) NOT NULL,
        sort_order INTEGER DEFAULT 0
      )
    `)

    // Create enhanced line items table
    await run(`
      CREATE TABLE IF NOT EXISTS line_items (
        id TEXT PRIMARY KEY,
        model_id TEXT REFERENCES models(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        display_name TEXT NOT NULL,
        category TEXT NOT NULL,
        subcategory TEXT,
        formula TEXT,
        is_custom BOOLEAN DEFAULT FALSE,
        is_calculated BOOLEAN DEFAULT FALSE,
        is_required BOOLEAN DEFAULT FALSE,
        data_type TEXT CHECK(data_type IN ('currency', 'percentage', 'number')) NOT NULL,
        description TEXT,
        sort_order INTEGER DEFAULT 0,
        dependencies JSON DEFAULT '[]',
        formatting JSON DEFAULT '{}',
        metadata JSON DEFAULT '{}'
      )
    `)

    // Create enhanced data entries table
    await run(`
      CREATE TABLE IF NOT EXISTS data_entries (
        id TEXT PRIMARY KEY,
        model_id TEXT REFERENCES models(id) ON DELETE CASCADE,
        line_item_id TEXT REFERENCES line_items(id) ON DELETE CASCADE,
        period_id TEXT NOT NULL,
        value REAL NOT NULL,
        type TEXT CHECK(type IN ('forecast', 'actual')) NOT NULL,
        confidence REAL CHECK(confidence >= 0 AND confidence <= 1),
        notes TEXT,
        source TEXT,
        is_locked BOOLEAN DEFAULT FALSE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_modified DATETIME DEFAULT CURRENT_TIMESTAMP,
        modified_by TEXT
      )
    `)

    // Create enhanced custom functions table
    await run(`
      CREATE TABLE IF NOT EXISTS custom_functions (
        id TEXT PRIMARY KEY,
        model_id TEXT REFERENCES models(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        display_name TEXT NOT NULL,
        formula TEXT NOT NULL,
        description TEXT,
        category TEXT DEFAULT 'Custom',
        is_built_in BOOLEAN DEFAULT FALSE,
        parameters JSON DEFAULT '[]',
        examples JSON DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Create calculation results table for caching
    await run(`
      CREATE TABLE IF NOT EXISTS calculation_results (
        id TEXT PRIMARY KEY,
        model_id TEXT REFERENCES models(id) ON DELETE CASCADE,
        line_item_id TEXT REFERENCES line_items(id) ON DELETE CASCADE,
        period_id TEXT NOT NULL,
        formula TEXT NOT NULL,
        result_value REAL NOT NULL,
        calculation_steps JSON,
        dependencies JSON,
        is_valid BOOLEAN DEFAULT TRUE,
        errors JSON DEFAULT '[]',
        warnings JSON DEFAULT '[]',
        calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Create indexes for better performance
    await run('CREATE INDEX IF NOT EXISTS idx_line_items_model_id ON line_items(model_id)')
    await run('CREATE INDEX IF NOT EXISTS idx_data_entries_model_id ON data_entries(model_id)')
    await run('CREATE INDEX IF NOT EXISTS idx_data_entries_line_item ON data_entries(line_item_id)')
    await run('CREATE INDEX IF NOT EXISTS idx_data_entries_period ON data_entries(period_id)')
    await run('CREATE INDEX IF NOT EXISTS idx_time_periods_model_id ON time_periods(model_id)')
    await run('CREATE INDEX IF NOT EXISTS idx_calculation_results_model_id ON calculation_results(model_id)')

    console.log('Database tables and indexes created successfully')
  }

  async saveModel(modelData: any): Promise<string> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))
    
    await run(
      'INSERT OR REPLACE INTO models (id, name, config, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
      [modelData.id, modelData.name, JSON.stringify(modelData.config)]
    )

    return modelData.id
  }

  async getModels(): Promise<any[]> {
    if (!this.db) throw new Error('Database not initialized')

    const all = promisify(this.db.all.bind(this.db))
    
    const models = await all('SELECT * FROM models ORDER BY updated_at DESC')
    return models.map(model => ({
      ...model,
      config: JSON.parse(model.config)
    }))
  }

  async getModel(id: string): Promise<any | null> {
    if (!this.db) throw new Error('Database not initialized')

    const get = promisify(this.db.get.bind(this.db))
    const all = promisify(this.db.all.bind(this.db))
    
    const model = await get('SELECT * FROM models WHERE id = ?', [id])
    if (!model) return null

    // Get related data
    const lineItems = await all('SELECT * FROM line_items WHERE model_id = ? ORDER BY sort_order', [id])
    const dataEntries = await all('SELECT * FROM data_entries WHERE model_id = ?', [id])
    const timePeriods = await all('SELECT * FROM time_periods WHERE model_id = ? ORDER BY sort_order', [id])
    const customFunctions = await all('SELECT * FROM custom_functions WHERE model_id = ?', [id])

    return {
      ...model,
      config: JSON.parse(model.config),
      lineItems: lineItems.map(item => ({
        ...item,
        dependencies: JSON.parse(item.dependencies || '[]'),
        formatting: JSON.parse(item.formatting || '{}'),
        metadata: JSON.parse(item.metadata || '{}')
      })),
      dataEntries: dataEntries,
      timePeriods: timePeriods,
      customFunctions: customFunctions.map(func => ({
        ...func,
        parameters: JSON.parse(func.parameters || '[]'),
        examples: JSON.parse(func.examples || '[]')
      }))
    }
  }

  async deleteModel(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))
    
    // Foreign key constraints with CASCADE will handle related data
    await run('DELETE FROM models WHERE id = ?', [id])
  }

  // Line Items operations
  async saveLineItem(modelId: string, lineItem: any): Promise<string> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))
    
    await run(`
      INSERT OR REPLACE INTO line_items (
        id, model_id, name, display_name, category, subcategory, formula,
        is_custom, is_calculated, is_required, data_type, description,
        sort_order, dependencies, formatting, metadata
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      lineItem.id, modelId, lineItem.name, lineItem.displayName,
      lineItem.category, lineItem.subcategory, lineItem.formula,
      lineItem.isCustom, lineItem.isCalculated, lineItem.isRequired,
      lineItem.dataType, lineItem.description, lineItem.sortOrder,
      JSON.stringify(lineItem.dependencies || []),
      JSON.stringify(lineItem.formatting || {}),
      JSON.stringify(lineItem.metadata || {})
    ])

    return lineItem.id
  }

  async deleteLineItem(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))
    await run('DELETE FROM line_items WHERE id = ?', [id])
  }

  // Data Entries operations
  async saveDataEntry(modelId: string, entry: any): Promise<string> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))
    
    await run(`
      INSERT OR REPLACE INTO data_entries (
        id, model_id, line_item_id, period_id, value, type,
        confidence, notes, source, is_locked, last_modified, modified_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
    `, [
      entry.id, modelId, entry.lineItemId, entry.periodId, entry.value,
      entry.type, entry.confidence, entry.notes, entry.source,
      entry.isLocked, entry.modifiedBy
    ])

    return entry.id
  }

  async getDataEntries(modelId: string, lineItemId?: string, periodId?: string): Promise<any[]> {
    if (!this.db) throw new Error('Database not initialized')

    const all = promisify(this.db.all.bind(this.db))
    
    let query = 'SELECT * FROM data_entries WHERE model_id = ?'
    const params = [modelId]

    if (lineItemId) {
      query += ' AND line_item_id = ?'
      params.push(lineItemId)
    }

    if (periodId) {
      query += ' AND period_id = ?'
      params.push(periodId)
    }

    return await all(query, params)
  }

  // Time Periods operations
  async saveTimePeriod(modelId: string, period: any): Promise<string> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))
    
    await run(`
      INSERT OR REPLACE INTO time_periods (
        id, model_id, label, start_date, end_date, type, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      period.id, modelId, period.label, period.startDate.toISOString(),
      period.endDate.toISOString(), period.type, period.sortOrder
    ])

    return period.id
  }

  // Custom Functions operations
  async saveCustomFunction(modelId: string, func: any): Promise<string> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))
    
    await run(`
      INSERT OR REPLACE INTO custom_functions (
        id, model_id, name, display_name, formula, description,
        category, is_built_in, parameters, examples, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `, [
      func.id, modelId, func.name, func.displayName, func.formula,
      func.description, func.category, func.isBuiltIn,
      JSON.stringify(func.parameters || []),
      JSON.stringify(func.examples || [])
    ])

    return func.id
  }

  // Calculation Results caching
  async saveCalculationResult(modelId: string, result: any): Promise<void> {
    if (!this.db) throw new Error('Database not initialized')

    const run = promisify(this.db.run.bind(this.db))
    
    await run(`
      INSERT OR REPLACE INTO calculation_results (
        id, model_id, line_item_id, period_id, formula, result_value,
        calculation_steps, dependencies, is_valid, errors, warnings
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      result.id, modelId, result.lineItemId, result.periodId,
      result.formula, result.value,
      JSON.stringify(result.steps || []),
      JSON.stringify(result.dependencies || []),
      result.isValid,
      JSON.stringify(result.errors || []),
      JSON.stringify(result.warnings || [])
    ])
  }

  async getCalculationResult(modelId: string, lineItemId: string, periodId: string): Promise<any | null> {
    if (!this.db) throw new Error('Database not initialized')

    const get = promisify(this.db.get.bind(this.db))
    
    const result = await get(`
      SELECT * FROM calculation_results 
      WHERE model_id = ? AND line_item_id = ? AND period_id = ?
    `, [modelId, lineItemId, periodId])

    if (!result) return null

    return {
      ...result,
      steps: JSON.parse(result.calculation_steps || '[]'),
      dependencies: JSON.parse(result.dependencies || '[]'),
      errors: JSON.parse(result.errors || '[]'),
      warnings: JSON.parse(result.warnings || '[]')
    }
  }

  async close(): Promise<void> {
    if (this.db) {
      return new Promise((resolve) => {
        this.db!.close((err) => {
          if (err) console.error('Error closing database:', err)
          else console.log('Database connection closed')
          resolve()
        })
      })
    }
  }
}