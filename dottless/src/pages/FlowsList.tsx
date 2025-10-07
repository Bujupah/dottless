import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, Plus, Trash2, Copy, Edit, Clock } from 'lucide-react'
import { apiService, type Flow } from '../services/api'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '../components/ui/dialog'

export const FlowsList: React.FC = () => {
  const navigate = useNavigate()
  const [flows, setFlows] = useState<Flow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingFlow, setEditingFlow] = useState<Flow | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')

  useEffect(() => {
    loadFlows()
  }, [])

  const loadFlows = async () => {
    try {
      setLoading(true)
      const { flows: loadedFlows } = await apiService.getFlows()
      setFlows(loadedFlows)
      setError(null)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateFlow = async () => {
    try {
      const { flow } = await apiService.createFlow({
        name: `Flow ${new Date().toLocaleString()}`,
        description: 'New automation flow',
        nodes: [],
        edges: [],
      })
      navigate(`/flow/${flow.id}`)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleDeleteFlow = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('Are you sure you want to delete this flow?')) return

    try {
      await apiService.deleteFlow(id)
      setFlows(flows.filter(f => f.id !== id))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleDuplicateFlow = async (flow: Flow, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const { flow: newFlow } = await apiService.createFlow({
        name: `${flow.name} (Copy)`,
        description: flow.description,
        nodes: flow.nodes,
        edges: flow.edges,
      })
      setFlows([newFlow, ...flows])
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleRunFlow = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await apiService.executeFlow(id)
      alert('Flow execution started! Check execution history for results.')
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleEditFlow = (flow: Flow, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingFlow(flow)
    setEditName(flow.name)
    setEditDescription(flow.description || '')
  }

  const handleSaveEdit = async () => {
    if (!editingFlow) return

    try {
      const updatedFlow = await apiService.updateFlow(editingFlow.id, {
        name: editName,
        description: editDescription
      })
      setFlows(flows.map(f =>
        f.id === editingFlow.id
          ? { ...f, name: editName, description: editDescription, ...updatedFlow }
          : f
      ))
      setEditingFlow(null)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const getFlowStats = (flow: Flow) => {
    const nodeCount = Array.isArray(flow.nodes) ? flow.nodes.length : 0
    const edgeCount = Array.isArray(flow.edges) ? flow.edges.length : 0
    return { nodeCount, edgeCount }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading flows...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Header */}
      <header className="border-b sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <img src="/logo.svg" alt="Dottless" className="w-32" />
              <p className="text-xs text-muted-foreground">QA Automation Platform</p>
            </div>
            <Button onClick={handleCreateFlow} size="sm" className="flex items-center gap-1">
              <Plus className="h-4 w-4" />
              Create Flow
            </Button>
          </div>
        </div>
      </header>

      {/* Error Message */}
      {error && (
        <div className="container mx-auto px-4 py-4">
          <div className="bg-destructive/10 border border-destructive text-destructive px-4 py-3 rounded">
            {error}
          </div>
        </div>
      )}

      {/* Flows Grid */}
      <div className="container mx-auto px-4 py-6">
        {flows.length === 0 && !loading ? (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🤖</div>
            <h2 className="text-2xl font-semibold mb-2">No flows yet</h2>
            <p className="text-muted-foreground mb-6">
              Create your first automation flow to get started
            </p>
            <Button onClick={handleCreateFlow} size="lg" className="flex items-center gap-2 mx-auto">
              <Plus className="h-5 w-5" />
              Create Your First Flow
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {flows.map((flow) => {
              const stats = getFlowStats(flow)
              return (
                <Card
                  key={flow.id}
                  className="cursor-pointer hover:shadow-lg transition-all group flex flex-col"
                  onClick={() => navigate(`/flow/${flow.id}`)}
                >
                  <div className="p-4 flex-1 flex flex-col">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm mb-0.5 truncate group-hover:text-primary">
                          {flow.name}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 h-8">
                          {flow.description || 'No description'}
                        </p>
                      </div>
                      <Badge variant={flow.isActive ? 'default' : 'secondary'} className="text-xs ml-2 shrink-0">
                        {flow.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    {/* Stats */}
                    <div className="mt-auto pt-3 border-t border-dashed">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5" title="Nodes">
                          <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                          <span>{stats.nodeCount}</span>
                        </div>
                        <div className="flex items-center gap-1.5" title="Connections">
                          <div className="w-2 h-2 rounded-full bg-green-500"></div>
                          <span>{stats.edgeCount}</span>
                        </div>
                        <div className="flex items-center gap-1.5" title="Last Updated">
                          <Clock className="h-3 w-3" />
                          <span>{new Date(flow.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 p-2 border-t bg-gray-50/50 opacity-50 group-hover:opacity-100 transition-opacity">
                    <Button
                      size="sm"
                      onClick={(e) => handleRunFlow(flow.id, e)}
                      className="flex-1 flex items-center justify-center gap-1 h-7 text-xs"
                    >
                      <Play className="h-3 w-3" />
                      Run
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={(e) => handleEditFlow(flow, e)}
                      className="h-7 w-7"
                      title="Edit"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={(e) => handleDuplicateFlow(flow, e)}
                      className="h-7 w-7"
                      title="Duplicate"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      onClick={(e) => handleDeleteFlow(flow.id, e)}
                      className="h-7 w-7"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Edit Flow Dialog */}
      <Dialog open={!!editingFlow} onOpenChange={(open) => !open && setEditingFlow(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Flow Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Flow Name</label>
              <Input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Enter flow name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Enter a short description for this flow (optional)"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingFlow(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}


