import React, { useState } from 'react'
import { 
  History, 
  GitBranch, 
  Clock, 
  User, 
  FileText, 
  Download,
  Eye,
  RotateCcw,
  Tag
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'

interface DocumentVersionControlProps {
  versions: any[]
  currentDocument: any
  onVersionSelect: (version: any) => void
}

/**
 * Document Version Control
 * Manages document versions and change history
 */
export function DocumentVersionControl({ 
  versions, 
  currentDocument, 
  onVersionSelect 
}: DocumentVersionControlProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null)

  if (versions.length === 0) return null

  const handleVersionSelect = (version: any) => {
    setSelectedVersion(version.id)
    onVersionSelect(version)
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date))
  }

  const getVersionStatus = (version: any) => {
    if (version.id === currentDocument?.id) return 'current'
    if (version.isTemplate) return 'template'
    return 'archived'
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'current':
        return 'bg-green-100 text-green-700 border-green-200'
      case 'template':
        return 'bg-blue-100 text-blue-700 border-blue-200'
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Card className={`transition-all duration-300 ${
        isExpanded ? 'w-96 h-96' : 'w-auto h-auto'
      }`}>
        {/* Header */}
        <div className="p-4 border-b">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center space-x-2 w-full text-left"
          >
            <History className="w-5 h-5 text-gray-600" />
            <span className="font-medium text-gray-900">Version History</span>
            <span className="text-sm text-gray-500">({versions.length})</span>
          </button>
        </div>

        {/* Expanded Content */}
        {isExpanded && (
          <div className="p-4 max-h-80 overflow-y-auto">
            <div className="space-y-3">
              {versions.map((version, index) => {
                const status = getVersionStatus(version)
                const isSelected = selectedVersion === version.id
                
                return (
                  <div
                    key={version.id}
                    className={`p-3 border rounded-lg transition-colors cursor-pointer ${
                      isSelected 
                        ? 'bg-blue-50 border-blue-200' 
                        : 'bg-white border-gray-200 hover:bg-gray-50'
                    }`}
                    onClick={() => handleVersionSelect(version)}
                  >
                    {/* Version Header */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <GitBranch className="w-4 h-4 text-gray-500" />
                        <span className="font-medium text-gray-900">
                          v{version.version}
                        </span>
                        <span className={`px-2 py-1 text-xs rounded-full border ${getStatusColor(status)}`}>
                          {status}
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <Button variant="ghost" size="sm">
                          <Eye className="w-3 h-3" />
                        </Button>
                        {status !== 'current' && (
                          <Button variant="ghost" size="sm">
                            <RotateCcw className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Version Info */}
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-gray-900">
                        {version.title}
                      </p>
                      
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{formatDate(version.updatedAt)}</span>
                        </div>
                        
                        {version.author && (
                          <div className="flex items-center space-x-1">
                            <User className="w-3 h-3" />
                            <span>{version.author}</span>
                          </div>
                        )}
                        
                        <div className="flex items-center space-x-1">
                          <FileText className="w-3 h-3" />
                          <span>{version.metadata?.lineItemCount || 0} items</span>
                        </div>
                      </div>

                      {/* Change Summary */}
                      {version.changeLog && version.changeLog.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-600">
                            {version.changeLog.slice(0, 2).map((change: any, idx: number) => (
                              <span key={idx} className="block">
                                • {change.description}
                              </span>
                            ))}
                            {version.changeLog.length > 2 && (
                              <span className="text-gray-500">
                                +{version.changeLog.length - 2} more changes
                              </span>
                            )}
                          </p>
                        </div>
                      )}

                      {/* Tags */}
                      {version.tags && version.tags.length > 0 && (
                        <div className="flex items-center space-x-1 mt-2">
                          <Tag className="w-3 h-3 text-gray-400" />
                          <div className="flex flex-wrap gap-1">
                            {version.tags.slice(0, 3).map((tag: string, idx: number) => (
                              <span 
                                key={idx}
                                className="px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded"
                              >
                                {tag}
                              </span>
                            ))}
                            {version.tags.length > 3 && (
                              <span className="text-xs text-gray-500">
                                +{version.tags.length - 3}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Actions */}
            <div className="mt-4 pt-3 border-t">
              <div className="flex items-center justify-between">
                <Button variant="outline" size="sm">
                  <Download className="w-3 h-3 mr-1" />
                  Export History
                </Button>
                
                <Button variant="outline" size="sm">
                  Create Snapshot
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Collapsed State */}
        {!isExpanded && (
          <div className="p-2">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{versions.length} versions</span>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}