import { useState } from 'react'
import { StatementType, AppConfig } from './FinanceApp'
import { ArrowLeft, Building2, Clock, Users, ChevronDown } from 'lucide-react'

interface ConfigurationScreenProps {
  statementType: StatementType
  onConfigComplete: (config: AppConfig) => void
  onBack: () => void
}

export function ConfigurationScreen({ statementType, onConfigComplete, onBack }: ConfigurationScreenProps) {
  const [industry, setIndustry] = useState('')
  const [timeScale, setTimeScale] = useState('')
  const [companySize, setCompanySize] = useState('')

  const statementTitles = {
    'income-statement': 'Income Statement',
    'balance-sheet': 'Balance Sheet',
    'cash-flow-statement': 'Cash Flow Statement',
    'saas-business-model': 'SaaS Business Model'
  }

  const industries = [
    'Technology', 'Healthcare', 'Financial Services', 'Manufacturing', 
    'Retail', 'Real Estate', 'Energy', 'Consumer Goods', 'Media & Entertainment', 'Other'
  ]

  // Optimize time scales for SaaS models
  const getTimeScales = () => {
    if (statementType === 'saas-business-model') {
      return ['Monthly', 'Quarterly', '3-Year Projection', '5-Year Projection']
    }
    return ['Monthly', 'Quarterly', 'Annual', '3-Year Projection', '5-Year Projection']
  }
  
  const timeScales = getTimeScales()

  const companySizes = [
    'Startup (< $1M revenue)', 'Small Business ($1M - $10M)', 
    'Mid-Market ($10M - $100M)', 'Enterprise ($100M+)'
  ]

  const handleSubmit = () => {
    if (industry && timeScale && companySize) {
      onConfigComplete({
        statementType,
        industry,
        timeScale,
        companySize
      })
    }
  }

  const isComplete = industry && timeScale && companySize

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-2xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <button
            onClick={onBack}
            className="inline-flex items-center text-gray-600 hover:text-gray-800 mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to selection
          </button>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Configure Your {statementTitles[statementType]}
          </h1>
          <p className="text-lg text-gray-600">
            Help us customize your financial statement with industry-specific insights
          </p>
        </div>

        {/* Configuration Form */}
        <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100">
          <div className="space-y-8">
            {/* Industry Selection */}
            <div>
              <label className="flex items-center text-lg font-semibold text-gray-800 mb-4">
                <Building2 className="w-5 h-5 mr-3 text-blue-600" />
                Industry
              </label>
              <div className="relative">
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 
                    focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none cursor-pointer
                    hover:bg-gray-100 transition-colors"
                >
                  <option value="">Select your industry</option>
                  {industries.map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Time Scale Selection */}
            <div>
              <label className="flex items-center text-lg font-semibold text-gray-800 mb-4">
                <Clock className="w-5 h-5 mr-3 text-green-600" />
                Time Scale
                {statementType === 'saas-business-model' && (
                  <span className="ml-2 text-sm text-green-600 font-normal">(Monthly recommended for SaaS)</span>
                )}
              </label>
              <div className="relative">
                <select
                  value={timeScale}
                  onChange={(e) => setTimeScale(e.target.value)}
                  className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 
                    focus:ring-2 focus:ring-green-500 focus:border-transparent appearance-none cursor-pointer
                    hover:bg-gray-100 transition-colors"
                >
                  <option value="">Select time scale</option>
                  {timeScales.map((scale) => (
                    <option key={scale} value={scale}>
                      {scale}
                      {statementType === 'saas-business-model' && scale === 'Monthly' ? ' (Recommended)' : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              </div>
              {statementType === 'saas-business-model' && (
                <p className="mt-2 text-sm text-gray-600">
                  Monthly periods provide the best granularity for tracking SaaS metrics like MRR, churn, and customer acquisition.
                </p>
              )}
            </div>

            {/* Company Size Selection */}
            <div>
              <label className="flex items-center text-lg font-semibold text-gray-800 mb-4">
                <Users className="w-5 h-5 mr-3 text-purple-600" />
                Company Size
              </label>
              <div className="relative">
                <select
                  value={companySize}
                  onChange={(e) => setCompanySize(e.target.value)}
                  className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 
                    focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none cursor-pointer
                    hover:bg-gray-100 transition-colors"
                >
                  <option value="">Select company size</option>
                  {companySizes.map((size) => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="mt-8 pt-6 border-t border-gray-100">
            <button
              onClick={handleSubmit}
              disabled={!isComplete}
              className={`w-full py-4 px-6 rounded-xl font-semibold text-lg transition-all duration-300 ${
                isComplete
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transform hover:scale-[1.02]'
                  : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              {isComplete ? 'Generate Financial Statement' : 'Please complete all fields'}
            </button>
          </div>
        </div>

        {/* Preview */}
        {isComplete && (
          <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
            <h3 className="font-semibold text-blue-900 mb-2">Configuration Preview:</h3>
            <p className="text-blue-800 text-sm">
              {statementTitles[statementType]} • {industry} • {timeScale} • {companySize}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}