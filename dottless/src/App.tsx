import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { apiService } from './services/api'
import type { NodePlugin } from './types/node'
import { FlowsList } from './pages/FlowsList'
import { FlowDetail } from './pages/FlowDetail'

function App() {
  const [availableNodes, setAvailableNodes] = useState<NodePlugin[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadNodes()
  }, [])

  const loadNodes = async () => {
    try {
      const { nodes } = await apiService.getNodes()
      setAvailableNodes(nodes)
    } catch (error) {
      console.error('Failed to load nodes:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading Dottless...</p>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<FlowsList />} />
        <Route path="/flow/:id" element={<FlowDetail availableNodes={availableNodes} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
