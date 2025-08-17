import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { ModelConfig, LineItem, DataEntry } from '@/types/financial'

export interface FinancialModelState {
  currentModel: {
    config: ModelConfig | null
    lineItems: LineItem[]
    data: DataEntry[]
  }
  savedModels: ModelConfig[]
  isLoading: boolean
  error: string | null
}

const initialState: FinancialModelState = {
  currentModel: {
    config: null,
    lineItems: [],
    data: [],
  },
  savedModels: [],
  isLoading: false,
  error: null,
}

export const financialModelSlice = createSlice({
  name: 'financialModel',
  initialState,
  reducers: {
    setModelConfig: (state, action: PayloadAction<ModelConfig>) => {
      state.currentModel.config = action.payload
    },
    addLineItem: (state, action: PayloadAction<LineItem>) => {
      state.currentModel.lineItems.push(action.payload)
    },
    updateLineItem: (state, action: PayloadAction<LineItem>) => {
      const index = state.currentModel.lineItems.findIndex(item => item.id === action.payload.id)
      if (index !== -1) {
        state.currentModel.lineItems[index] = action.payload
      }
    },
    removeLineItem: (state, action: PayloadAction<string>) => {
      state.currentModel.lineItems = state.currentModel.lineItems.filter(item => item.id !== action.payload)
      state.currentModel.data = state.currentModel.data.filter(entry => entry.lineItemId !== action.payload)
    },
    updateDataEntry: (state, action: PayloadAction<DataEntry>) => {
      const index = state.currentModel.data.findIndex(
        entry => entry.lineItemId === action.payload.lineItemId && entry.periodId === action.payload.periodId
      )
      if (index !== -1) {
        state.currentModel.data[index] = action.payload
      } else {
        state.currentModel.data.push(action.payload)
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload
    },
    resetCurrentModel: (state) => {
      state.currentModel = {
        config: null,
        lineItems: [],
        data: [],
      }
    },
  },
})

export const {
  setModelConfig,
  addLineItem,
  updateLineItem,
  removeLineItem,
  updateDataEntry,
  setLoading,
  setError,
  resetCurrentModel,
} = financialModelSlice.actions