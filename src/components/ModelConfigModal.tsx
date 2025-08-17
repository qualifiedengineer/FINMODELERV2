import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { setModelConfig } from '@/store/slices/financialModelSlice'
import { ModelConfig, TimePeriod, TimePeriodType, OutputType } from '@/types/financial'

interface ModelConfigModalProps {
  onClose: () => void
}

export function ModelConfigModal({ onClose }: ModelConfigModalProps) {
  const dispatch = useDispatch()
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    timePeriod: 'QoQ' as TimePeriodType,
    outputType: 'IncomeStatement' as OutputType,
    periodCount: 4
  })

  const timePeriodOptions = [
    { value: 'YoY', label: 'Year over Year' },
    { value: 'QoQ', label: 'Quarter over Quarter' },
    { value: 'MoM', label: 'Month over Month' },
    { value: 'WoW', label: 'Week over Week' }
  ]

  const outputTypeOptions = [
    { value: 'IncomeStatement', label: 'Income Statement' },
    { value: 'BalanceSheet', label: 'Balance Sheet' },
    { value: 'CashFlow', label: 'Cash Flow Statement' },
    { value: 'Custom', label: 'Custom Model' },
    { value: 'BreakEven', label: 'Break-even Analysis' },
    { value: 'Forecasting', label: 'Financial Forecasting' }
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name.trim()) {
      alert('Please enter a model name')
      return
    }

    // Generate periods based on time period type
    const periods: TimePeriod[] = generatePeriods(formData.timePeriod, formData.periodCount)

    const config: ModelConfig = {
      id: `model-${Date.now()}`,
      name: formData.name,
      description: formData.description,
      timePeriod: formData.timePeriod,
      outputType: formData.outputType,
      periods,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1
    }

    dispatch(setModelConfig(config))
    onClose()
  }

  const generatePeriods = (timePeriod: TimePeriodType, count: number): TimePeriod[] => {
    const periods: TimePeriod[] = []
    const currentYear = new Date().getFullYear()
    
    for (let i = 0; i < count; i++) {
      let startDate: Date
      let endDate: Date
      let label: string

      switch (timePeriod) {
        case 'YoY':
          startDate = new Date(currentYear + i, 0, 1)
          endDate = new Date(currentYear + i, 11, 31)
          label = `${currentYear + i}`
          break
        case 'QoQ':
          const quarter = i % 4 + 1
          const year = currentYear + Math.floor(i / 4)
          startDate = new Date(year, (quarter - 1) * 3, 1)
          endDate = new Date(year, quarter * 3, 0)
          label = `Q${quarter} ${year}`
          break
        case 'MoM':
          const month = i % 12
          const yearM = currentYear + Math.floor(i / 12)
          startDate = new Date(yearM, month, 1)
          endDate = new Date(yearM, month + 1, 0)
          label = new Date(yearM, month).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
          break
        case 'WoW':
          startDate = new Date(currentYear, 0, 1 + i * 7)
          endDate = new Date(currentYear, 0, 7 + i * 7)
          label = `Week ${i + 1}`
          break
        default:
          startDate = new Date(currentYear, i, 1)
          endDate = new Date(currentYear, i + 1, 0)
          label = `Period ${i + 1}`
      }

      periods.push({
        id: `period-${i + 1}`,
        label,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        type: i < count / 2 ? 'actual' : 'forecast',
        sortOrder: i + 1
      })
    }

    return periods
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-800">Create New Model</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Model Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter model name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={3}
              placeholder="Enter model description"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Time Period
              </label>
              <select
                value={formData.timePeriod}
                onChange={(e) => setFormData({ ...formData, timePeriod: e.target.value as TimePeriodType })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {timePeriodOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Output Type
              </label>
              <select
                value={formData.outputType}
                onChange={(e) => setFormData({ ...formData, outputType: e.target.value as OutputType })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {outputTypeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Number of Periods
            </label>
            <input
              type="number"
              min="1"
              max="24"
              value={formData.periodCount}
              onChange={(e) => setFormData({ ...formData, periodCount: parseInt(e.target.value) || 4 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="bg-blue-50 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">Preview</h4>
            <div className="text-sm text-blue-800 space-y-1">
              <p><strong>Model:</strong> {formData.name || 'Untitled Model'}</p>
              <p><strong>Type:</strong> {outputTypeOptions.find(o => o.value === formData.outputType)?.label}</p>
              <p><strong>Periods:</strong> {formData.periodCount} {timePeriodOptions.find(o => o.value === formData.timePeriod)?.label.toLowerCase()} periods</p>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Create Model
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}