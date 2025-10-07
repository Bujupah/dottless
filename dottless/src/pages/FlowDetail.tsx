import React, { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Play, Save, Trash2, History, Square, Edit2, Check, X } from 'lucide-react'
import { apiService, type Flow, type Execution } from '../services/api'
import type { NodePlugin } from '../types/node'
import { FlowEditor } from '../components/FlowEditor'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Card } from '../components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog'
import { useExecutionStream } from '../hooks/useExecutionStream'

interface FlowDetailProps {
  availableNodes: NodePlugin[]
}

export const FlowDetail: React.FC<FlowDetailProps> = ({ availableNodes }) => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [flow, setFlow] = useState<Flow | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [executionStatus, setExecutionStatus] = useState<string>('')
  const [showExecutionHistory, setShowExecutionHistory] = useState(false)
  const [executions, setExecutions] = useState<Execution[]>([])
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [editedTitle, setEditedTitle] = useState('')
  const [executionResults, setExecutionResults] = useState<any[] | null>(null)
  const [currentExecutionId, setCurrentExecutionId] = useState<string | null>(null)
  const [nodeUpdates, setNodeUpdates] = useState<Map<string, any>>(new Map())
  const [nodeSearchQuery, setNodeSearchQuery] = useState('')
  const titleInputRef = useRef<HTMLInputElement>(null)
  const currentFlowDataRef = useRef<{ nodes: any[]; edges: any[] }>({ nodes: [], edges: [] })

  useEffect(() => {
    if (id) {
      loadFlow(id)
    }
  }, [id])

  // Real-time SSE updates
  useExecutionStream(
    currentExecutionId,
    // Handle node updates
    useCallback((event: any) => {
      if (event.nodeId) {
        console.log('[FlowDetail] Real-time node update:', event)
        setNodeUpdates((prev) => {
          const updated = new Map(prev)
          updated.set(event.nodeId!, {
            status: event.status,
            message: event.message,
            data: event.data,
            output: event.output
          })
          return updated
        })
        setExecutionStatus(`${event.message || event.status}`)
      }
    }, []),
    // Handle flow completion
    useCallback((success: boolean, error?: string) => {
      console.log('[FlowDetail] Real-time flow complete:', success, error)
      setIsRunning(false)
      setExecutionStatus(success ? '✅ Execution completed!' : `❌ Failed: ${error}`)
      setCurrentExecutionId(null)
      loadExecutionHistory()
    }, [])
  )

  // Update the ref when the flow state changes
  useEffect(() => {
    if (flow) {
      currentFlowDataRef.current = { nodes: flow.nodes, edges: flow.edges }
    }
  }, [flow])

  const loadFlow = async (flowId: string) => {
    try {
      setLoading(true)
      const { flow: loadedFlow } = await apiService.getFlow(flowId)

      // Initialize nodes with default idle state (state is runtime-only, not from DB)
      const initializedFlow = {
        ...loadedFlow,
        nodes: loadedFlow.nodes.map((node: any) => ({
          ...node,
          data: {
            ...node.data,
            state: {
              id: `state-${node.id}`,
              status: 'idle',
              timestamp: new Date()
            },
            outputs: {}
          }
        }))
      }

      setFlow(initializedFlow)
      setError(null)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const loadExecutionHistory = async () => {
    if (!id) return
    try {
      const { executions: history } = await apiService.getFlowExecutions(id)
      setExecutions(history)
    } catch (err: any) {
      console.error('Failed to load execution history:', err)
    }
  }

  const handleRunFlow = useCallback(async (flowData?: { nodes: any[]; edges: any[] }) => {
    if (!id) return

    // Use provided flowData or current ref data
    const dataToRun = flowData || currentFlowDataRef.current

    setIsRunning(true)
    setExecutionStatus('Starting execution...')
    setExecutionResults(null) // Clear previous results
    setNodeUpdates(new Map()) // Clear previous node updates

    try {
      // Strip non-serializable data and runtime state before saving
      const nodesToSave = dataToRun.nodes.map((node: any) => ({
        ...node,
        data: {
          plugin: node.data.plugin,
          inputs: node.data.inputs,
          // Don't save: onConfigure (function), state (runtime), outputs (runtime)
        }
      }))

      // Save flow first
      await apiService.updateFlow(id, {
        nodes: nodesToSave,
        edges: dataToRun.edges,
      })
      setHasUnsavedChanges(false)

      // Execute flow
      const result = await apiService.executeFlow(id)
      setExecutionStatus(result.message)

      // Set current execution ID to start SSE stream
      setCurrentExecutionId(result.executionId)
      console.log('[FlowDetail] Started execution with SSE:', result.executionId)

    } catch (error: any) {
      setIsRunning(false)
      setExecutionStatus(`❌ Error: ${error.message}`)
      console.error('Error starting flow execution:', error)
    }
  }, [id])

  const handleSaveFlow = useCallback(async (flowData?: { nodes: any[]; edges: any[] }) => {
    if (!id) return

    // Use provided flowData or current ref data
    const dataToSave = flowData || currentFlowDataRef.current

    try {
      // Strip non-serializable data and runtime state before saving
      const nodesToSave = dataToSave.nodes.map((node: any) => ({
        ...node,
        data: {
          plugin: node.data.plugin,
          inputs: node.data.inputs,
          // Don't save: onConfigure (function), state (runtime), outputs (runtime)
        }
      }))

      await apiService.updateFlow(id, {
        nodes: nodesToSave,
        edges: dataToSave.edges,
      })
      setExecutionStatus('✅ Flow saved successfully!')
      setHasUnsavedChanges(false)

      // Reload flow to get updated data
      await loadFlow(id)
    } catch (error: any) {
      setExecutionStatus(`❌ Error saving flow: ${error.message}`)
      console.error('Save flow error:', error)
    }
  }, [id])

  const handleDeleteFlow = async () => {
    if (!id || !confirm('Are you sure you want to delete this flow?')) return

    try {
      await apiService.deleteFlow(id)
      navigate('/')
    } catch (error: any) {
      setError(error.message)
    }
  }

  const handleFlowChange = useCallback((flowData?: { nodes: any[]; edges: any[] }) => {
    setHasUnsavedChanges(true)
    if (flowData) {
      currentFlowDataRef.current = flowData
    }
  }, [])

  const handleStartEditTitle = useCallback(() => {
    setEditedTitle(flow?.name || '')
    setIsEditingTitle(true)
    setTimeout(() => titleInputRef.current?.focus(), 0)
  }, [flow])

  const handleSaveTitle = useCallback(async () => {
    if (!id || !editedTitle.trim()) return

    try {
      await apiService.updateFlow(id, { name: editedTitle.trim() })
      await loadFlow(id)
      setIsEditingTitle(false)
      setExecutionStatus('✅ Title updated!')
    } catch (error: any) {
      setExecutionStatus(`❌ Error updating title: ${error.message}`)
    }
  }, [id, editedTitle])

  const handleCancelEditTitle = useCallback(() => {
    setIsEditingTitle(false)
    setEditedTitle('')
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading flow...</p>
        </div>
      </div>
    )
  }

  if (error || !flow) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Flow not found</h2>
          <p className="text-muted-foreground mb-4">{error || 'The requested flow does not exist.'}</p>
          <Button onClick={() => navigate('/')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Flows
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="border-b px-4 py-3 bg-background z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <div>
              <div className="flex items-center gap-3">
                {isEditingTitle ? (
                  <div className="flex items-center gap-2">
                    <input
                      ref={titleInputRef}
                      type="text"
                      value={editedTitle}
                      onChange={(e) => setEditedTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveTitle()
                        if (e.key === 'Escape') handleCancelEditTitle()
                      }}
                      className="text-lg font-semibold bg-background border rounded px-2 py-1"
                    />
                    <button
                      onClick={handleSaveTitle}
                      className="p-1 hover:bg-muted rounded"
                    >
                      <Check className="h-4 w-4 text-green-600" />
                    </button>
                    <button
                      onClick={handleCancelEditTitle}
                      className="p-1 hover:bg-muted rounded"
                    >
                      <X className="h-4 w-4 text-red-600" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 group">
                    <h1 className="text-lg font-semibold">{flow.name}</h1>
                    <button
                      onClick={handleStartEditTitle}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-muted rounded transition-opacity"
                    >
                      <Edit2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
                <Badge variant={flow.isActive ? 'default' : 'secondary'} className="text-xs">
                  {flow.isActive ? 'Active' : 'Inactive'}
                </Badge>
                {hasUnsavedChanges && (
                  <Badge variant="outline" className="text-xs">
                    Unsaved changes
                  </Badge>
                )}
              </div>
              {flow.description && (
                <p className="text-xs text-muted-foreground">{flow.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {executionStatus && (
              <span className="text-xs text-muted-foreground max-w-xs truncate">{executionStatus}</span>
            )}
            <Button
              size="sm"
              disabled={isRunning}
              onClick={() => {
                if (currentFlowDataRef.current) {
                  handleRunFlow(currentFlowDataRef.current)
                }
              }}
              className="flex items-center gap-1"
            >
              {isRunning ? (
                <>
                  <Square className="h-3 w-3" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  Run
                </>
              )}
            </Button>
            {/* <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (currentFlowDataRef.current) {
                  handleSaveFlow(currentFlowDataRef.current)
                }
              }}
              className="flex items-center gap-1"
            >
              <Save className="h-3 w-3" />
              Save
            </Button> */}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                loadExecutionHistory()
                setShowExecutionHistory(true)
              }}
              className="flex items-center gap-1"
            >
              <History className="h-3 w-3" />
              History
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={handleDeleteFlow}
              className="flex items-center gap-1"
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </Button>
          </div>
        </div>
      </header>

      {/* Flow Editor with Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Available Nodes */}
        <aside className="w-64 border-r flex flex-col bg-background">
          <div className="p-3 border-b">
            <input
              type="text"
              placeholder="Search nodes..."
              value={nodeSearchQuery}
              onChange={(e) => setNodeSearchQuery(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="p-3 space-y-3 overflow-y-auto">
            {Object.entries(
              availableNodes
                .filter((node) => {
                  if (!nodeSearchQuery) return true
                  const query = nodeSearchQuery.toLowerCase()
                  return (
                    node.name.toLowerCase().includes(query) ||
                    node.description.toLowerCase().includes(query) ||
                    node.category.toLowerCase().includes(query)
                  )
                })
                .reduce((acc, node) => {
                  if (!acc[node.category]) {
                    acc[node.category] = []
                  }
                  acc[node.category].push(node)
                  return acc
                }, {} as Record<string, typeof availableNodes>)
            ).map(([category, nodes]) => (
              <div key={category} className="space-y-2">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {category}
                </div>
                <div className="space-y-1">
                  {nodes.map((node) => (
                    <div
                      key={node.id}
                      className="p-2 border rounded cursor-pointer hover:bg-muted/50 transition-colors"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/reactflow', JSON.stringify(node))
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{node.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium truncate">{node.name}</div>
                          <div className="text-xs text-muted-foreground truncate">{node.description}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Flow Editor */}
        <div className="flex-1 overflow-hidden">
          <FlowEditor
            availableNodes={availableNodes}
            onRunFlow={handleRunFlow}
            onSaveFlow={handleSaveFlow}
            initialFlow={flow}
            onFlowChange={handleFlowChange}
            executionResults={executionResults}
            nodeUpdates={nodeUpdates}
          />
        </div>
      </div>

      {/* Execution History Dialog */}
      <Dialog open={showExecutionHistory} onOpenChange={setShowExecutionHistory}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Execution History</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {executions.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No executions yet
              </p>
            ) : (
              executions.map((execution) => (
                <Card key={execution.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge
                          variant={
                            execution.status === 'completed'
                              ? 'default'
                              : execution.status === 'failed'
                                ? 'destructive'
                                : execution.status === 'running'
                                  ? 'secondary'
                                  : 'outline'
                          }
                        >
                          {execution.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(execution.startTime).toLocaleString()}
                        </span>
                      </div>
                      {execution.duration && (
                        <p className="text-sm text-muted-foreground">
                          Duration: {(execution.duration / 1000).toFixed(2)}s
                        </p>
                      )}
                      {execution.error && (
                        <p className="text-sm text-destructive mt-2">
                          Error: {execution.error}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}


