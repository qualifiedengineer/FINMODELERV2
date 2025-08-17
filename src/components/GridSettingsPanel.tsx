import React, { useState } from 'react'
import { X, Settings, Eye, Calculator, Zap, Palette } from 'lucide-react'
import { FinancialGrid } from '../types/grid'

interface GridSettingsPanelProps {
  grid: FinancialGrid
  onUpdate: (updatedGrid: FinancialGrid) => void
  onClose: () => void
}

/**
 * Settings panel for configuring grid behavior, appearance, and features
 */
export function GridSettingsPanel({ grid, onUpdate, onClose }: GridSettingsPanelProps) {
  const [settings, setSettings] = useState(grid.configuration)

  const handleSave = () => {
    const updatedGrid = {
      ...grid,
      configuration: settings,
      updatedAt: new Date()
    }
    onUpdate(updatedGrid)
    onClose()
  }

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose} />
      
      {/* Panel */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <Settings className="w-6 h-6 text-gray-600" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Grid Settings</h2>
              <p className="text-sm text-gray-600">Configure grid behavior and appearance</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-8">
          {/* Editing Settings */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Calculator className="w-5 h-5 text-blue-600" />
              <h3 className="text-lg font-medium text-gray-900">Editing & Calculations</h3>
            </div>
            
            <div className="space-y-4">
              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Allow Editing</span>
                  <p className="text-xs text-gray-500">Enable cell value editing</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allowEditing}
                  onChange={(e) => updateSetting('allowEditing', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Allow Formula Editing</span>
                  <p className="text-xs text-gray-500">Enable formula modification</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.allowFormulaEditing}
                  onChange={(e) => updateSetting('allowFormulaEditing', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Real-time Calculation</span>
                  <p className="text-xs text-gray-500">Calculate formulas as you type</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableRealTimeCalculation}
                  onChange={(e) => updateSetting('enableRealTimeCalculation', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Enable Validation</span>
                  <p className="text-xs text-gray-500">Validate data and formulas</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableValidation}
                  onChange={(e) => updateSetting('enableValidation', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>
            </div>
          </div>

          {/* Display Settings */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Eye className="w-5 h-5 text-green-600" />
              <h3 className="text-lg font-medium text-gray-900">Display & Appearance</h3>
            </div>
            
            <div className="space-y-4">
              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Show Formulas</span>
                  <p className="text-xs text-gray-500">Display formula indicators</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showFormulas}
                  onChange={(e) => updateSetting('showFormulas', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Show Calculated Indicators</span>
                  <p className="text-xs text-gray-500">Highlight calculated cells</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showCalculatedIndicators}
                  onChange={(e) => updateSetting('showCalculatedIndicators', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Show Grid Lines</span>
                  <p className="text-xs text-gray-500">Display cell borders</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showGridLines}
                  onChange={(e) => updateSetting('showGridLines', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Freeze Headers</span>
                  <p className="text-xs text-gray-500">Keep headers visible when scrolling</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.freezeHeaders}
                  onChange={(e) => updateSetting('freezeHeaders', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Freeze First Column</span>
                  <p className="text-xs text-gray-500">Keep line item names visible</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.freezeFirstColumn}
                  onChange={(e) => updateSetting('freezeFirstColumn', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Grid Density
                </label>
                <select
                  value={settings.density}
                  onChange={(e) => updateSetting('density', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="compact">Compact</option>
                  <option value="normal">Normal</option>
                  <option value="comfortable">Comfortable</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Adjust row height and spacing</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Theme
                </label>
                <select
                  value={settings.theme}
                  onChange={(e) => updateSetting('theme', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="auto">Auto</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">Choose color scheme</p>
              </div>
            </div>
          </div>

          {/* Performance Settings */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-5 h-5 text-yellow-600" />
              <h3 className="text-lg font-medium text-gray-900">Performance</h3>
            </div>
            
            <div className="space-y-4">
              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Virtual Scrolling</span>
                  <p className="text-xs text-gray-500">Improve performance for large grids</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableVirtualScrolling}
                  onChange={(e) => updateSetting('enableVirtualScrolling', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              {settings.enableVirtualScrolling && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Page Size
                  </label>
                  <input
                    type="number"
                    value={settings.pageSize || 50}
                    onChange={(e) => updateSetting('pageSize', parseInt(e.target.value))}
                    min="10"
                    max="200"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Number of rows to render at once</p>
                </div>
              )}
            </div>
          </div>

          {/* Auto-save Settings */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Palette className="w-5 h-5 text-purple-600" />
              <h3 className="text-lg font-medium text-gray-900">Auto-save & Collaboration</h3>
            </div>
            
            <div className="space-y-4">
              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Auto-save</span>
                  <p className="text-xs text-gray-500">Automatically save changes</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoSave}
                  onChange={(e) => updateSetting('autoSave', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              {settings.autoSave && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Auto-save Interval (seconds)
                  </label>
                  <input
                    type="number"
                    value={settings.autoSaveInterval / 1000}
                    onChange={(e) => updateSetting('autoSaveInterval', parseInt(e.target.value) * 1000)}
                    min="10"
                    max="300"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">How often to save changes automatically</p>
                </div>
              )}

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Enable Export</span>
                  <p className="text-xs text-gray-500">Allow grid export functionality</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableExport}
                  onChange={(e) => updateSetting('enableExport', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Enable Sharing</span>
                  <p className="text-xs text-gray-500">Allow grid sharing with others</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableSharing}
                  onChange={(e) => updateSetting('enableSharing', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-gray-700">Enable Collaboration</span>
                  <p className="text-xs text-gray-500">Real-time collaborative editing</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enableCollaboration}
                  onChange={(e) => updateSetting('enableCollaboration', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}

export default GridSettingsPanel