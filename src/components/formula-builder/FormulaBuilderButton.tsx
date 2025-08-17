import React, { useState } from 'react'
import { Workflow, Code, Sparkles } from 'lucide-react'
import { FormulaBuilderModal } from './FormulaBuilderModal'

interface FormulaBuilderButtonProps {
  currentFormula?: string
  onFormulaChange: (formula: string) => void
  lineItemName: string
  availableLineItems: string[]
  className?: string
}

/**
 * Progressive enhancement button that adds visual formula building
 * to existing formula input fields without breaking current functionality
 */
export function FormulaBuilderButton({
  currentFormula = '',
  onFormulaChange,
  lineItemName,
  availableLineItems,
  className = ''
}: FormulaBuilderButtonProps) {
  const [isBuilderOpen, setIsBuilderOpen] = useState(false)

  return (
    <>
      {/* Small enhancement button that appears next to existing formula inputs */}
      <button
        onClick={() => setIsBuilderOpen(true)}
        className={`
          inline-flex items-center gap-1 px-2 py-1 text-xs
          bg-purple-50 hover:bg-purple-100 text-purple-700
          border border-purple-200 rounded-md transition-colors
          ${className}
        `}
        title="Open Visual Formula Builder"
        type="button"
      >
        <Workflow className="w-3 h-3" />
        <span className="hidden sm:inline">Visual Builder</span>
      </button>

      {/* Modal that doesn't interfere with existing UI */}
      <FormulaBuilderModal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        currentFormula={currentFormula}
        onFormulaChange={onFormulaChange}
        lineItemName={lineItemName}
        availableLineItems={availableLineItems}
      />
    </>
  )
}

/**
 * Enhanced formula input that wraps existing functionality
 * Can be used as a drop-in replacement for regular formula inputs
 */
export function EnhancedFormulaInput({
  value,
  onChange,
  lineItemName,
  availableLineItems,
  placeholder = "Enter formula...",
  className = ""
}: {
  value: string
  onChange: (value: string) => void
  lineItemName: string
  availableLineItems: string[]
  placeholder?: string
  className?: string
}) {
  return (
    <div className="relative flex items-center gap-2">
      {/* Existing text input - unchanged behavior */}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`
          flex-1 px-3 py-2 border border-gray-300 rounded-md
          focus:ring-2 focus:ring-blue-500 focus:border-transparent
          ${className}
        `}
      />
      
      {/* Optional visual builder button */}
      <FormulaBuilderButton
        currentFormula={value}
        onFormulaChange={onChange}
        lineItemName={lineItemName}
        availableLineItems={availableLineItems}
      />
    </div>
  )
}