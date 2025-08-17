import React from 'react'
import { X, AlertCircle, AlertTriangle, Info, CheckCircle } from 'lucide-react'
import { GridValidation } from '../types/grid'

interface GridValidationPanelProps {
  validation: GridValidation
  onClose: () => void
}

/**
 * Panel displaying grid validation results, errors, warnings, and suggestions
 */
export function GridValidationPanel({ validation, onClose }: GridValidationPanelProps) {
  const { errors, warnings, suggestions, formulaIntegrity } = validation

  return (
    <div className="bg-white border-b border-gray-200 shadow-sm">
      <div className="px-4 py-3">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Grid Validation</h3>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Errors */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <h4 className="font-medium text-gray-900">
                Errors ({errors.length})
              </h4>
            </div>
            
            {errors.length === 0 ? (
              <div className="flex items-center gap-2 text-green-600 text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>No errors found</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {errors.map((error, index) => (
                  <div key={index} className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-red-800">
                          {error.type.charAt(0).toUpperCase() + error.type.slice(1)} Error
                        </p>
                        <p className="text-sm text-red-700 mt-1">{error.message}</p>
                        {error.location.path && (
                          <p className="text-xs text-red-600 mt-1">
                            Location: {error.location.path}
                          </p>
                        )}
                        {error.suggestedFix && (
                          <p className="text-xs text-red-600 mt-1">
                            Suggestion: {error.suggestedFix}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Warnings */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              <h4 className="font-medium text-gray-900">
                Warnings ({warnings.length})
              </h4>
            </div>
            
            {warnings.length === 0 ? (
              <div className="flex items-center gap-2 text-green-600 text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>No warnings</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {warnings.map((warning, index) => (
                  <div key={index} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-yellow-800">
                          {warning.type.charAt(0).toUpperCase() + warning.type.slice(1)}
                        </p>
                        <p className="text-sm text-yellow-700 mt-1">{warning.message}</p>
                        {warning.location.path && (
                          <p className="text-xs text-yellow-600 mt-1">
                            Location: {warning.location.path}
                          </p>
                        )}
                        {warning.recommendation && (
                          <p className="text-xs text-yellow-600 mt-1">
                            Recommendation: {warning.recommendation}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Suggestions */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5 text-blue-500" />
              <h4 className="font-medium text-gray-900">
                Suggestions ({suggestions.length})
              </h4>
            </div>
            
            {suggestions.length === 0 ? (
              <div className="flex items-center gap-2 text-green-600 text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>No suggestions</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {suggestions.map((suggestion, index) => (
                  <div key={index} className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-blue-800">
                          {suggestion.title}
                        </p>
                        <p className="text-sm text-blue-700 mt-1">{suggestion.description}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-blue-600">
                          <span>Priority: {suggestion.priority}/10</span>
                          <span>Effort: {suggestion.effort}</span>
                          {suggestion.autoApplicable && (
                            <span className="bg-blue-100 px-2 py-1 rounded">Auto-applicable</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Formula Integrity */}
        {formulaIntegrity && (
          <div className="mt-6 pt-4 border-t border-gray-200">
            <h4 className="font-medium text-gray-900 mb-3">Formula Integrity</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-3 h-3 rounded-full ${
                    formulaIntegrity.circularReferences.length === 0 ? 'bg-green-500' : 'bg-red-500'
                  }`} />
                  <span className="text-sm font-medium">Circular References</span>
                </div>
                <p className="text-sm text-gray-600">
                  {formulaIntegrity.circularReferences.length === 0 
                    ? 'None detected' 
                    : `${formulaIntegrity.circularReferences.length} found`
                  }
                </p>
                {formulaIntegrity.circularReferences.length > 0 && (
                  <div className="mt-2 text-xs text-red-600">
                    {formulaIntegrity.circularReferences.slice(0, 3).map((ref, index) => (
                      <div key={index}>{ref}</div>
                    ))}
                    {formulaIntegrity.circularReferences.length > 3 && (
                      <div>...and {formulaIntegrity.circularReferences.length - 3} more</div>
                    )}
                  </div>
                )}
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-3 h-3 rounded-full ${
                    formulaIntegrity.missingDependencies.length === 0 ? 'bg-green-500' : 'bg-yellow-500'
                  }`} />
                  <span className="text-sm font-medium">Missing Dependencies</span>
                </div>
                <p className="text-sm text-gray-600">
                  {formulaIntegrity.missingDependencies.length === 0 
                    ? 'All dependencies found' 
                    : `${formulaIntegrity.missingDependencies.length} missing`
                  }
                </p>
                {formulaIntegrity.missingDependencies.length > 0 && (
                  <div className="mt-2 text-xs text-yellow-600">
                    {formulaIntegrity.missingDependencies.slice(0, 3).map((dep, index) => (
                      <div key={index}>{dep}</div>
                    ))}
                    {formulaIntegrity.missingDependencies.length > 3 && (
                      <div>...and {formulaIntegrity.missingDependencies.length - 3} more</div>
                    )}
                  </div>
                )}
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-3 h-3 rounded-full ${
                    formulaIntegrity.invalidFormulas.length === 0 ? 'bg-green-500' : 'bg-red-500'
                  }`} />
                  <span className="text-sm font-medium">Invalid Formulas</span>
                </div>
                <p className="text-sm text-gray-600">
                  {formulaIntegrity.invalidFormulas.length === 0 
                    ? 'All formulas valid' 
                    : `${formulaIntegrity.invalidFormulas.length} invalid`
                  }
                </p>
                {formulaIntegrity.invalidFormulas.length > 0 && (
                  <div className="mt-2 text-xs text-red-600">
                    {formulaIntegrity.invalidFormulas.slice(0, 3).map((formula, index) => (
                      <div key={index}>{formula}</div>
                    ))}
                    {formulaIntegrity.invalidFormulas.length > 3 && (
                      <div>...and {formulaIntegrity.invalidFormulas.length - 3} more</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Overall Status */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center gap-2">
            {validation.isValid ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="text-green-700 font-medium">Grid validation passed</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-5 h-5 text-red-500" />
                <span className="text-red-700 font-medium">Grid validation failed</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default GridValidationPanel