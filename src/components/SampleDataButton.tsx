// Component to add sample data for testing

import React from 'react'
import { useDispatch } from 'react-redux'
import { Button } from '@/components/ui/button'
import { setModelConfig, addLineItem, updateDataEntry } from '@/store/slices/financialModelSlice'
import { ModelConfig, LineItem, DataEntry, TimePeriod } from '@/types/financial'
import { useToast } from '@/hooks/use-toast'

export function SampleDataButton() {
  const dispatch = useDispatch()
  const { toast } = useToast()

  const createSampleModel = () => {
    // Create sample periods (quarters)
    const periods: TimePeriod[] = [
      {
        id: 'q1-2024',
        label: 'Q1 2024',
        startDate: '2024-01-01',
        endDate: '2024-03-31',
        type: 'actual',
        sortOrder: 1
      },
      {
        id: 'q2-2024',
        label: 'Q2 2024',
        startDate: '2024-04-01',
        endDate: '2024-06-30',
        type: 'actual',
        sortOrder: 2
      },
      {
        id: 'q3-2024',
        label: 'Q3 2024',
        startDate: '2024-07-01',
        endDate: '2024-09-30',
        type: 'forecast',
        sortOrder: 3
      },
      {
        id: 'q4-2024',
        label: 'Q4 2024',
        startDate: '2024-10-01',
        endDate: '2024-12-31',
        type: 'forecast',
        sortOrder: 4
      }
    ]

    // Create sample model config
    const config: ModelConfig = {
      id: 'sample-model',
      name: 'Sample Income Statement',
      description: 'A sample income statement for testing',
      timePeriod: 'QoQ',
      outputType: 'IncomeStatement',
      periods,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1
    }

    // Create sample line items
    const lineItems: LineItem[] = [
      {
        id: 'revenue',
        name: 'Revenue',
        displayName: 'Total Revenue',
        category: 'Revenue',
        isCustom: false,
        description: 'Total revenue from sales',
        dataType: 'currency',
        dependencies: [],
        isCalculated: false,
        isRequired: true,
        sortOrder: 1,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      },
      {
        id: 'cogs',
        name: 'COGS',
        displayName: 'Cost of Goods Sold',
        category: 'Expenses',
        isCustom: false,
        description: 'Direct costs of producing goods',
        dataType: 'currency',
        dependencies: [],
        isCalculated: false,
        isRequired: true,
        sortOrder: 2,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      },
      {
        id: 'gross-profit',
        name: 'Gross Profit',
        displayName: 'Gross Profit',
        category: 'Profit',
        isCustom: false,
        formula: 'Revenue - COGS',
        description: 'Revenue minus cost of goods sold',
        dataType: 'currency',
        dependencies: ['Revenue', 'COGS'],
        isCalculated: true,
        isRequired: false,
        sortOrder: 3,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      },
      {
        id: 'operating-expenses',
        name: 'Operating Expenses',
        displayName: 'Operating Expenses',
        category: 'Expenses',
        isCustom: false,
        description: 'General operating expenses',
        dataType: 'currency',
        dependencies: [],
        isCalculated: false,
        isRequired: true,
        sortOrder: 4,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      },
      {
        id: 'net-income',
        name: 'Net Income',
        displayName: 'Net Income',
        category: 'Profit',
        isCustom: false,
        formula: 'Gross Profit - Operating Expenses',
        description: 'Final profit after all expenses',
        dataType: 'currency',
        dependencies: ['Gross Profit', 'Operating Expenses'],
        isCalculated: true,
        isRequired: false,
        sortOrder: 5,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      }
    ]

    // Sample data entries
    const sampleData: DataEntry[] = [
      // Q1 2024
      {
        id: 'revenue-q1',
        lineItemId: 'revenue',
        periodId: 'q1-2024',
        value: 100000,
        type: 'actual',
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'cogs-q1',
        lineItemId: 'cogs',
        periodId: 'q1-2024',
        value: 60000,
        type: 'actual',
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'opex-q1',
        lineItemId: 'operating-expenses',
        periodId: 'q1-2024',
        value: 25000,
        type: 'actual',
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      // Q2 2024
      {
        id: 'revenue-q2',
        lineItemId: 'revenue',
        periodId: 'q2-2024',
        value: 110000,
        type: 'actual',
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'cogs-q2',
        lineItemId: 'cogs',
        periodId: 'q2-2024',
        value: 66000,
        type: 'actual',
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'opex-q2',
        lineItemId: 'operating-expenses',
        periodId: 'q2-2024',
        value: 27000,
        type: 'actual',
        lastModified: new Date().toISOString(),
        isLocked: false
      }
    ]

    // Dispatch all the data
    dispatch(setModelConfig(config))
    
    lineItems.forEach(lineItem => {
      dispatch(addLineItem(lineItem))
    })
    
    sampleData.forEach(dataEntry => {
      dispatch(updateDataEntry(dataEntry))
    })

    toast({
      title: "Sample Data Created",
      description: "A sample income statement model has been created with test data. You can now enter additional values in the empty cells.",
    })
  }

  return (
    <Button onClick={createSampleModel} variant="outline">
      Create Sample Model
    </Button>
  )
}