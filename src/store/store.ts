import { configureStore } from '@reduxjs/toolkit'
import { financialModelSlice } from './slices/financialModelSlice'

export const store = configureStore({
  reducer: {
    financialModel: financialModelSlice.reducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch