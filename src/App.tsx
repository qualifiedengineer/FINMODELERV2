import { Provider } from 'react-redux'
import { store } from './store/store'
import { FinancialModelingTool } from './components/FinancialModelingTool'
import { Toaster } from './components/ui/toaster'
import { useLogViewer } from './components/LogViewer'
import { Button } from './components/ui/button'
import './globals.css'

function App() {
  const { openLogViewer, LogViewerComponent } = useLogViewer()

  return (
    <Provider store={store}>
      <div className="min-h-screen bg-background">
        <FinancialModelingTool />
        <Toaster />
        
        {/* Debug Log Viewer Button - Fixed position */}
        <Button
          onClick={openLogViewer}
          className="fixed bottom-4 right-4 z-40 bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
          size="sm"
        >
          📋 View Logs
        </Button>
        
        {/* Log Viewer Component */}
        <LogViewerComponent />
      </div>
    </Provider>
  )
}

export default App