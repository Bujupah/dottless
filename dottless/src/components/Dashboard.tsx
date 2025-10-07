import { Play, Settings, Square } from 'lucide-react'
import React, { useState, useEffect, useCallback } from 'react'
import type { NodePlugin } from '../types/node'
import { FlowEditor } from './FlowEditor'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { apiService, type Flow } from '../services/api'

interface DashboardProps {
  availableNodes: NodePlugin[]
}

export const Dashboard: React.FC<DashboardProps> = ({ availableNodes }) => {
  const [isRunning, setIsRunning] = useState(false)
  const [currentFlow, setCurrentFlow] = useState<Flow | null>(null)
  const [executionStatus, setExecutionStatus] = useState<string>('')

  useEffect(() => {
    loadFlows()
  }, [])

  const loadFlows = async () => {
    try {
      const { flows: loadedFlows } = await apiService.getFlows()
      if (loadedFlows.length > 0 && !currentFlow) {
        setCurrentFlow(loadedFlows[0])
      }
    } catch (error) {
      console.error('Failed to load flows:', error)
    }
  }

  const handleRunFlow = useCallback(async (flowData: { nodes: any[]; edges: any[] }) => {
    setIsRunning(true)
    setExecutionStatus('Starting execution...')

    try {
      // Save or update flow first
      let flowId = currentFlow?.id

      if (!flowId) {
        const { flow } = await apiService.createFlow({
          name: `Flow ${new Date().toISOString()}`,
          nodes: flowData.nodes,
          edges: flowData.edges,
        })
        flowId = flow.id
        setCurrentFlow(flow)
      } else {
        await apiService.updateFlow(flowId, {
          nodes: flowData.nodes,
          edges: flowData.edges,
        })
      }

      // Execute flow
      const result = await apiService.executeFlow(flowId)
      setExecutionStatus(result.message)

      // Poll for execution status
      const pollInterval = setInterval(async () => {
        try {
          const { execution } = await apiService.getExecution(result.executionId)
          setExecutionStatus(`Status: ${execution.status}`)

          if (execution.status === 'completed' || execution.status === 'failed') {
            clearInterval(pollInterval)
            setIsRunning(false)
            setExecutionStatus(
              execution.status === 'completed'
                ? 'Execution completed successfully!'
                : `Execution failed: ${execution.error}`
            )
          }
        } catch (error) {
          console.error('Failed to poll execution status:', error)
          clearInterval(pollInterval)
          setIsRunning(false)
        }
      }, 1000)

      // Timeout after 5 minutes
      setTimeout(() => {
        clearInterval(pollInterval)
        setIsRunning(false)
      }, 300000)

    } catch (error: any) {
      setIsRunning(false)
      setExecutionStatus(`Error: ${error.message}`)
      console.error('Error executing flow:', error)
    }
  }, [currentFlow])

  const handleSaveFlow = useCallback(async (flowData: { nodes: any[]; edges: any[] }) => {
    try {
      if (currentFlow) {
        await apiService.updateFlow(currentFlow.id, {
          nodes: flowData.nodes,
          edges: flowData.edges,
        })
        setExecutionStatus('Flow saved successfully!')
      } else {
        const { flow } = await apiService.createFlow({
          name: `Flow ${new Date().toISOString()}`,
          nodes: flowData.nodes,
          edges: flowData.edges,
        })
        setCurrentFlow(flow)
        setExecutionStatus('Flow created and saved!')
      }
    } catch (error: any) {
      setExecutionStatus(`Error saving flow: ${error.message}`)
      console.error('Error saving flow:', error)
    }
  }, [currentFlow])

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="border-b px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold">Dottless</h1>
            <Badge variant="outline" className="text-xs">
              QA Automation
            </Badge>
            {executionStatus && (
              <span className="text-xs text-muted-foreground">{executionStatus}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              disabled={isRunning}
              className="flex items-center gap-1"
            >
              {isRunning ? (
                <Square className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3" />
              )}
              {isRunning ? 'Running...' : 'Run Flow'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex items-center gap-1"
            >
              <Settings className="h-3 w-3" />
              Save
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - Available Nodes */}
        <aside className="w-64 border-r flex flex-col">
          <div className="p-3 border-b">
            <h2 className="text-sm font-medium">Available Nodes</h2>
          </div>

          <div className="p-3 space-y-3 overflow-y-auto">
            {Object.entries(
              availableNodes.reduce((acc, node) => {
                if (!acc[node.category]) {
                  acc[node.category] = []
                }
                acc[node.category].push(node)
                return acc
              }, {} as Record<string, NodePlugin[]>)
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
        <main className="flex-1 relative">
          <FlowEditor
            availableNodes={availableNodes}
            onRunFlow={handleRunFlow}
            onSaveFlow={handleSaveFlow}
            initialFlow={currentFlow}
          />
        </main>
      </div>
    </div>
  )
}
