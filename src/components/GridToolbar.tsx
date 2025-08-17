import React from 'react'
import { 
  Save, 
  Download, 
  Share2, 
  Settings, 
  RotateCcw, 
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { FinancialGrid } from '../types/grid'

interface GridToolbarProps {
  grid: FinancialGrid
  onSave: () => void
  onExport: () => void
  onSettings: () => void
  onReset: () => void
  hasUnsavedChanges: boolean
  lastSaved: Date | null
  isReadOnly: boolean
}

/**
 * Toolbar component for the runtime grid with common actions
 */
export function GridToolbar({
  grid,
  onSave,
  onExport,
  onSettings,
  onReset,
  hasUnsavedChanges,
  lastSaved,
  isReadOnly
}: GridToolbarProps) {
  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Left side - Grid info */}
        <div className="flex items-center gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{grid.name}</h2>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span>{grid.industry}</span>
              <span>•</span>
              <span>{grid.documentType}</span>
              <span>•</span>
              <span>{grid.metadata.timeConfiguration.scale}</span>
            </div>
          </div>
          
          {/* Save status */}
          <div className="flex items-center gap-2">
            {hasUnsavedChanges ? (
              <div className="flex items-center gap-2 text-amber-600">
                <Clock className="w-4 h-4" />
                <span className="text-sm">Unsaved changes</span>
              </div>
            ) : lastSaved ? (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm">Saved {lastSaved.toLocaleTimeString()}</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right side - Actions */}
        <div className="flex items-center gap-2">
          {!isReadOnly && (
            <>
              <button
                onClick={onSave}
                disabled={!hasUnsavedChanges}
                className={`
                  flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                  ${hasUnsavedChanges 
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  }
                `}
              >
                <Save className="w-4 h-4" />
                Save
              </button>
              
              <button
                onClick={onReset}
                className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg text-sm font-medium transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            </>
          )}
          
          <button
            onClick={onExport}
            className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg text-sm font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          
          <button
            onClick={() => {/* TODO: Implement sharing */}}
            className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg text-sm font-medium transition-colors"
          >
            <Share2 className="w-4 h-4" />
            Share
          </button>
          
          <button
            onClick={onSettings}
            className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg text-sm font-medium transition-colors"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </div>
      
      {/* Grid statistics */}
      <div className="mt-3 flex items-center gap-6 text-sm text-gray-600">
        <span>{grid.metadata.totalRows} rows</span>
        <span>{grid.metadata.totalColumns} columns</span>
        <span>{grid.metadata.calculatedCells} calculated cells</span>
        <span>{grid.metadata.editableCells} editable cells</span>
        {grid.validation.errors.length > 0 && (
          <div className="flex items-center gap-1 text-red-600">
            <AlertCircle className="w-4 h-4" />
            <span>{grid.validation.errors.length} errors</span>
          </div>
        )}
        {grid.validation.warnings.length > 0 && (
          <div className="flex items-center gap-1 text-yellow-600">
            <AlertCircle className="w-4 h-4" />
            <span>{grid.validation.warnings.length} warnings</span>
          </div>
        )}
      </div>
    </div>
  )
}

export default GridToolbar