import React, { useState } from 'react'
import { X } from 'lucide-react'
import { DocumentGenerator } from './DocumentGenerator'

interface DocumentGeneratorModalProps {
  isOpen: boolean
  onClose: () => void
  onDocumentGenerated: (document: any) => void
  classificationService: any
}

/**
 * Modal wrapper for the DocumentGenerator component
 */
export function DocumentGeneratorModal({ 
  isOpen, 
  onClose, 
  onDocumentGenerated,
  classificationService 
}: DocumentGeneratorModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-semibold text-gray-900">
            AI Document Generator
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <DocumentGenerator
            onDocumentGenerated={onDocumentGenerated}
            onClose={onClose}
          />
        </div>
      </div>
    </div>
  )
}