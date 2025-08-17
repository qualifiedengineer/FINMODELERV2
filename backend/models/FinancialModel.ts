// Database model interfaces and utilities

export interface DatabaseModel {
  id: string
  name: string
  config: string // JSON string
  created_at: string
  updated_at: string
}

export interface DatabaseLineItem {
  id: string
  model_id: string
  name: string
  display_name: string
  category: string
  subcategory?: string
  formula?: string
  is_custom: boolean
  is_calculated: boolean
  is_required: boolean
  data_type: string
  description: string
  sort_order: number
  dependencies: string // JSON array
  formatting: string // JSON object
  metadata: string // JSON object
}

export interface DatabaseDataEntry {
  id: string
  model_id: string
  line_item_id: string
  period_id: string
  value: number
  type: 'forecast' | 'actual'
  confidence?: number
  notes?: string
  source?: string
  is_locked: boolean
  created_at: string
  last_modified: string
  modified_by?: string
}

export interface DatabaseCustomFunction {
  id: string
  model_id: string
  name: string
  display_name: string
  formula: string
  description: string
  category: string
  is_built_in: boolean
  parameters: string // JSON array
  examples: string // JSON array
  created_at: string
  updated_at: string
}

export interface DatabaseTimePeriod {
  id: string
  model_id: string
  label: string
  start_date: string
  end_date: string
  type: 'forecast' | 'actual'
  sort_order: number
}

// Conversion utilities between database and application models
export class ModelConverter {
  
  static dbModelToApp(dbModel: DatabaseModel): any {
    return {
      id: dbModel.id,
      name: dbModel.name,
      config: JSON.parse(dbModel.config),
      createdAt: new Date(dbModel.created_at),
      updatedAt: new Date(dbModel.updated_at)
    }
  }

  static appModelToDb(appModel: any): Omit<DatabaseModel, 'created_at' | 'updated_at'> {
    return {
      id: appModel.id,
      name: appModel.name,
      config: JSON.stringify(appModel.config)
    }
  }

  static dbLineItemToApp(dbItem: DatabaseLineItem): any {
    return {
      id: dbItem.id,
      name: dbItem.name,
      displayName: dbItem.display_name,
      category: dbItem.category,
      subcategory: dbItem.subcategory,
      formula: dbItem.formula,
      isCustom: dbItem.is_custom,
      isCalculated: dbItem.is_calculated,
      isRequired: dbItem.is_required,
      dataType: dbItem.data_type,
      description: dbItem.description,
      sortOrder: dbItem.sort_order,
      dependencies: JSON.parse(dbItem.dependencies || '[]'),
      formatting: JSON.parse(dbItem.formatting || '{}')
    }
  }

  static appLineItemToDb(appItem: any, modelId: string): Omit<DatabaseLineItem, 'id'> {
    return {
      model_id: modelId,
      name: appItem.name,
      display_name: appItem.displayName,
      category: appItem.category,
      subcategory: appItem.subcategory,
      formula: appItem.formula,
      is_custom: appItem.isCustom,
      is_calculated: appItem.isCalculated,
      is_required: appItem.isRequired,
      data_type: appItem.dataType,
      description: appItem.description,
      sort_order: appItem.sortOrder,
      dependencies: JSON.stringify(appItem.dependencies || []),
      formatting: JSON.stringify(appItem.formatting || {}),
      metadata: JSON.stringify({})
    }
  }

  static dbDataEntryToApp(dbEntry: DatabaseDataEntry): any {
    return {
      id: dbEntry.id,
      lineItemId: dbEntry.line_item_id,
      periodId: dbEntry.period_id,
      value: dbEntry.value,
      type: dbEntry.type,
      confidence: dbEntry.confidence,
      notes: dbEntry.notes,
      source: dbEntry.source,
      isLocked: dbEntry.is_locked,
      lastModified: new Date(dbEntry.last_modified),
      modifiedBy: dbEntry.modified_by
    }
  }

  static appDataEntryToDb(appEntry: any, modelId: string): Omit<DatabaseDataEntry, 'id' | 'created_at'> {
    return {
      model_id: modelId,
      line_item_id: appEntry.lineItemId,
      period_id: appEntry.periodId,
      value: appEntry.value,
      type: appEntry.type,
      confidence: appEntry.confidence,
      notes: appEntry.notes,
      source: appEntry.source,
      is_locked: appEntry.isLocked || false,
      last_modified: new Date().toISOString(),
      modified_by: appEntry.modifiedBy
    }
  }

  static dbCustomFunctionToApp(dbFunc: DatabaseCustomFunction): any {
    return {
      id: dbFunc.id,
      name: dbFunc.name,
      displayName: dbFunc.display_name,
      formula: dbFunc.formula,
      description: dbFunc.description,
      category: dbFunc.category,
      isBuiltIn: dbFunc.is_built_in,
      parameters: JSON.parse(dbFunc.parameters || '[]'),
      examples: JSON.parse(dbFunc.examples || '[]'),
      createdAt: new Date(dbFunc.created_at),
      updatedAt: new Date(dbFunc.updated_at)
    }
  }

  static appCustomFunctionToDb(appFunc: any, modelId: string): Omit<DatabaseCustomFunction, 'id' | 'created_at' | 'updated_at'> {
    return {
      model_id: modelId,
      name: appFunc.name,
      display_name: appFunc.displayName,
      formula: appFunc.formula,
      description: appFunc.description,
      category: appFunc.category,
      is_built_in: appFunc.isBuiltIn || false,
      parameters: JSON.stringify(appFunc.parameters || []),
      examples: JSON.stringify(appFunc.examples || [])
    }
  }

  static dbTimePeriodToApp(dbPeriod: DatabaseTimePeriod): any {
    return {
      id: dbPeriod.id,
      label: dbPeriod.label,
      startDate: new Date(dbPeriod.start_date),
      endDate: new Date(dbPeriod.end_date),
      type: dbPeriod.type,
      sortOrder: dbPeriod.sort_order
    }
  }

  static appTimePeriodToDb(appPeriod: any, modelId: string): Omit<DatabaseTimePeriod, 'id'> {
    return {
      model_id: modelId,
      label: appPeriod.label,
      start_date: appPeriod.startDate.toISOString(),
      end_date: appPeriod.endDate.toISOString(),
      type: appPeriod.type,
      sort_order: appPeriod.sortOrder
    }
  }
}