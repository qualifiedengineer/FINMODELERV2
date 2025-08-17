import React, { useState } from 'react'
import { useSelector } from 'react-redux'
import { RootState } from '@/store/store'

interface MenuBarProps {
  onAction: {
    newModel: () => void
    loadTemplate: () => void
    saveModel: () => void
    exportData: () => void
    importData: () => void
  }
}

interface DropdownMenuProps {
  title: string
  items: Array<{
    label: string
    action: () => void
    shortcut?: string
    divider?: boolean
  }>
  isOpen: boolean
  onToggle: () => void
}

function DropdownMenu({ title, items, isOpen, onToggle }: DropdownMenuProps) {
  return (
    <div className="relative">
      <button
        onClick={onToggle}
        className="px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
      >
        {title}
      </button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={onToggle}
          />
          <div className="absolute top-full left-0 z-20 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg">
            {items.map((item, index) => (
              <div key={index}>
                {item.divider && <div className="border-t border-gray-100 my-1" />}
                <button
                  onClick={() => {
                    item.action()
                    onToggle()
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex justify-between items-center"
                >
                  <span>{item.label}</span>
                  {item.shortcut && (
                    <span className="text-xs text-gray-400">{item.shortcut}</span>
                  )}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function MenuBar({ onAction }: MenuBarProps) {
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  const [openMenu, setOpenMenu] = useState<string | null>(null)

  const toggleMenu = (menuName: string) => {
    setOpenMenu(openMenu === menuName ? null : menuName)
  }

  const fileMenuItems = [
    { label: 'New Model', action: onAction.newModel, shortcut: 'Ctrl+N' },
    { label: 'Load Template', action: onAction.loadTemplate, shortcut: 'Ctrl+T' },
    { divider: true, label: '', action: () => {} },
    { label: 'Save Model', action: onAction.saveModel, shortcut: 'Ctrl+S' },
    { divider: true, label: '', action: () => {} },
    { label: 'Import Data', action: onAction.importData, shortcut: 'Ctrl+I' },
    { label: 'Export Data', action: onAction.exportData, shortcut: 'Ctrl+E' }
  ]

  const editMenuItems = [
    { label: 'Undo', action: () => console.log('Undo'), shortcut: 'Ctrl+Z' },
    { label: 'Redo', action: () => console.log('Redo'), shortcut: 'Ctrl+Y' },
    { divider: true, label: '', action: () => {} },
    { label: 'Cut', action: () => console.log('Cut'), shortcut: 'Ctrl+X' },
    { label: 'Copy', action: () => console.log('Copy'), shortcut: 'Ctrl+C' },
    { label: 'Paste', action: () => console.log('Paste'), shortcut: 'Ctrl+V' }
  ]

  const viewMenuItems = [
    { label: 'Show Formulas', action: () => console.log('Show formulas'), shortcut: 'Ctrl+`' },
    { label: 'Freeze Rows', action: () => console.log('Freeze rows') },
    { label: 'Freeze Columns', action: () => console.log('Freeze columns') },
    { divider: true, label: '', action: () => {} },
    { label: 'Zoom In', action: () => console.log('Zoom in'), shortcut: 'Ctrl++' },
    { label: 'Zoom Out', action: () => console.log('Zoom out'), shortcut: 'Ctrl+-' }
  ]

  const insertMenuItems = [
    { label: 'Insert Row Above', action: () => console.log('Insert row above') },
    { label: 'Insert Row Below', action: () => console.log('Insert row below') },
    { divider: true, label: '', action: () => {} },
    { label: 'Insert Column Left', action: () => console.log('Insert column left') },
    { label: 'Insert Column Right', action: () => console.log('Insert column right') }
  ]

  const formatMenuItems = [
    { label: 'Number Format', action: () => console.log('Number format') },
    { label: 'Currency Format', action: () => console.log('Currency format') },
    { label: 'Percentage Format', action: () => console.log('Percentage format') },
    { divider: true, label: '', action: () => {} },
    { label: 'Bold', action: () => console.log('Bold'), shortcut: 'Ctrl+B' },
    { label: 'Italic', action: () => console.log('Italic'), shortcut: 'Ctrl+I' }
  ]

  const toolsMenuItems = [
    { label: 'Formula Auditor', action: () => console.log('Formula auditor') },
    { label: 'Data Validation', action: () => console.log('Data validation') },
    { label: 'Scenario Analysis', action: () => console.log('Scenario analysis') },
    { divider: true, label: '', action: () => {} },
    { label: 'AI Insights', action: () => console.log('AI insights') },
    { label: 'Generate Report', action: () => console.log('Generate report') }
  ]

  return (
    <div className="bg-white border-b border-gray-200">
      {/* Title Bar */}
      <div className="px-4 py-2 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-lg font-semibold text-gray-800">
              Financial Modeling Tool
            </h1>
            {currentModel.config && (
              <span className="text-sm text-gray-500">
                {currentModel.config.name}
              </span>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
              </svg>
            </button>
            <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Menu Bar */}
      <div className="px-4 py-1 flex items-center space-x-1">
        <DropdownMenu
          title="File"
          items={fileMenuItems}
          isOpen={openMenu === 'file'}
          onToggle={() => toggleMenu('file')}
        />
        <DropdownMenu
          title="Edit"
          items={editMenuItems}
          isOpen={openMenu === 'edit'}
          onToggle={() => toggleMenu('edit')}
        />
        <DropdownMenu
          title="View"
          items={viewMenuItems}
          isOpen={openMenu === 'view'}
          onToggle={() => toggleMenu('view')}
        />
        <DropdownMenu
          title="Insert"
          items={insertMenuItems}
          isOpen={openMenu === 'insert'}
          onToggle={() => toggleMenu('insert')}
        />
        <DropdownMenu
          title="Format"
          items={formatMenuItems}
          isOpen={openMenu === 'format'}
          onToggle={() => toggleMenu('format')}
        />
        <DropdownMenu
          title="Tools"
          items={toolsMenuItems}
          isOpen={openMenu === 'tools'}
          onToggle={() => toggleMenu('tools')}
        />
      </div>
    </div>
  )
}