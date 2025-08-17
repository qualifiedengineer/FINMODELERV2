/**
 * Log Viewer Component
 * Simple component to view API request/response logs for debugging
 */

import React, { useState, useEffect } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

interface LogViewerProps {
  isOpen: boolean
  onClose: () => void
}

export function LogViewer({ isOpen, onClose }: LogViewerProps) {
  const [logs, setLogs] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/logs?lines=100')
      const data = await response.json()
      if (data.success) {
        setLogs(data.logs)
      } else {
        setLogs('Failed to load logs: ' + data.error)
      }
    } catch (error) {
      setLogs('Error fetching logs: ' + error)
    } finally {
      setLoading(false)
    }
  }

  const clearLogs = async () => {
    try {
      const response = await fetch('/api/logs/clear', { method: 'POST' })
      const data = await response.json()
      if (data.success) {
        setLogs('')
        alert('Logs cleared successfully')
      } else {
        alert('Failed to clear logs: ' + data.error)
      }
    } catch (error) {
      alert('Error clearing logs: ' + error)
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchLogs()
    }
  }, [isOpen])

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (autoRefresh && isOpen) {
      interval = setInterval(fetchLogs, 2000) // Refresh every 2 seconds
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [autoRefresh, isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-[90vw] h-[90vh] flex flex-col">
        <CardHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle>API Request/Response Logs</CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={autoRefresh ? 'bg-green-100' : ''}
              >
                {autoRefresh ? '⏸️ Pause' : '▶️ Auto Refresh'}
              </Button>
              <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading}>
                {loading ? '🔄 Loading...' : '🔄 Refresh'}
              </Button>
              <Button variant="outline" size="sm" onClick={clearLogs}>
                🗑️ Clear Logs
              </Button>
              <Button variant="outline" size="sm" onClick={onClose}>
                ✕ Close
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden">
          <div className="h-full overflow-auto">
            <pre className="text-xs font-mono whitespace-pre-wrap bg-gray-50 p-4 rounded border h-full overflow-auto">
              {logs || 'No logs available. Try clicking the Generate button to see requests and responses.'}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Hook to add log viewer to any component
export function useLogViewer() {
  const [isLogViewerOpen, setIsLogViewerOpen] = useState(false)

  const openLogViewer = () => setIsLogViewerOpen(true)
  const closeLogViewer = () => setIsLogViewerOpen(false)

  const LogViewerComponent = () => (
    <LogViewer isOpen={isLogViewerOpen} onClose={closeLogViewer} />
  )

  return {
    openLogViewer,
    closeLogViewer,
    LogViewerComponent,
    isLogViewerOpen
  }
}