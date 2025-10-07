import React, { useCallback, useState, useEffect } from 'react'
import type {
  Connection,
  EdgeTypes,
  Node,
  NodeTypes
} from 'reactflow'
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  useReactFlow,
  ReactFlowProvider,
} from 'reactflow'
import 'reactflow/dist/style.css'

import type { NodePlugin } from '../types/node'
import { CustomEdge } from './edges/CustomEdge'
import NodeCard from './nodes/NodeCard'
import { ContextMenu } from './ContextMenu'
import { NodeConfigDialog } from './NodeConfigDialog'
import { Play, Save } from 'lucide-react'

const nodeTypes: NodeTypes = {
  customNode: NodeCard,
}

const edgeTypes: EdgeTypes = {
  custom: CustomEdge,
}

interface FlowEditorProps {
  availableNodes: NodePlugin[]
  onRunFlow?: (flowData: { nodes: any[]; edges: any[] }) => void
  onSaveFlow?: (flowData: { nodes: any[]; edges: any[] }) => void
  initialFlow?: any
  onFlowChange?: (flowData?: { nodes: any[]; edges: any[] }) => void
  executionResults?: any[] | null
  nodeUpdates?: Map<string, any>
}

const FlowEditorInner: React.FC<FlowEditorProps> = ({
  availableNodes,
  onRunFlow,
  onSaveFlow,
  initialFlow,
  onFlowChange,
  executionResults,
  nodeUpdates,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; node?: Node } | null>(null)
  const [configDialog, setConfigDialog] = useState<{ open: boolean; node: Node | null }>({ open: false, node: null })
  const { screenToFlowPosition, setViewport } = useReactFlow()
  const [loadedFlowId, setLoadedFlowId] = useState<string | null>(null)

  const handleConfigureNode = useCallback((nodeId: string) => {
    setNodes(nds => {
      const nodeToConfigure = nds.find(n => n.id === nodeId)
      if (nodeToConfigure) {
        setConfigDialog({ open: true, node: nodeToConfigure })
      }
      return nds
    })
    setContextMenu(null)
  }, [setNodes])

  // Initialize nodes and edges from initialFlow only when the flow ID changes
  useEffect(() => {
    if (initialFlow && initialFlow.id !== loadedFlowId) {
      const initializedNodes = initialFlow.nodes.map((node: Node) => ({
        ...node,
        data: {
          ...node.data,
          onConfigure: () => handleConfigureNode(node.id)
        }
      }))
      setNodes(initializedNodes)
      setEdges(initialFlow.edges)
      setLoadedFlowId(initialFlow.id)
      // Reset viewport to fit the loaded flow
      setTimeout(() => setViewport({ x: 0, y: 0, zoom: 1 }), 100)
    }
  }, [initialFlow, loadedFlowId, handleConfigureNode, setNodes, setEdges, setViewport])

  // Real-time node updates from SSE
  useEffect(() => {
    if (nodeUpdates && nodeUpdates.size > 0) {
      console.log('[FlowEditor] Applying real-time node updates:', Array.from(nodeUpdates.entries()))

      // Find the currently running node
      let runningNodeId: string | null = null
      nodeUpdates.forEach((update, nodeId) => {
        if (update.status === 'running') {
          runningNodeId = nodeId
        }
      })

      setNodes((currentNodes) => {
        const updatedNodes = currentNodes.map((node) => {
          const update = nodeUpdates.get(node.id)
          if (update) {
            console.log(`[FlowEditor] Real-time update for node ${node.id}:`, update)
            return {
              ...node,
              data: {
                ...node.data,
                state: {
                  ...node.data.state,
                  status: update.status || node.data.state?.status,
                  message: update.message || node.data.state?.message,
                  data: update.data || node.data.state?.data
                },
                outputs: update.output || node.data.outputs,
                onConfigure: () => handleConfigureNode(node.id)
              }
            }
          }
          return node
        })

        // Pan camera to running node
        if (runningNodeId) {
          const runningNode = updatedNodes.find(n => n.id === runningNodeId)
          if (runningNode) {
            console.log('[FlowEditor] Panning to running node:', runningNodeId)
            setTimeout(() => {
              setViewport({
                x: -runningNode.position.x + (window.innerWidth / 2) - 300,
                y: -runningNode.position.y + (window.innerHeight / 2) - 100,
                zoom: 1
              }, { duration: 400 })
            }, 100)
          }
        }

        return updatedNodes
      })
    }
  }, [nodeUpdates, setNodes, handleConfigureNode, setViewport])

  // Update nodes with execution results (for preview node, etc.)
  useEffect(() => {
    if (executionResults && Array.isArray(executionResults) && executionResults.length > 0) {
      console.log('[FlowEditor] Applying execution results to nodes:', executionResults)

      // Update nodes with execution results using callback to avoid dependency on nodes
      setNodes((currentNodes) => {
        const updatedNodes = currentNodes.map((node) => {
          const result = executionResults.find((r: any) => r.nodeId === node.id)
          if (result) {
            console.log(`[FlowEditor] Found result for node ${node.id}:`, result)
            if (result.state) {
              console.log(`[FlowEditor] Updating node ${node.id} with state:`, result.state)
              return {
                ...node,
                data: {
                  ...node.data,
                  state: {
                    ...node.data.state,
                    data: result.state,
                    status: result.status || node.data.state?.status,
                    message: result.output?.message || node.data.state?.message
                  },
                  onConfigure: () => handleConfigureNode(node.id) // Preserve onConfigure
                }
              }
            } else {
              // Update status and message even without state data
              return {
                ...node,
                data: {
                  ...node.data,
                  state: {
                    ...node.data.state,
                    status: result.status || node.data.state?.status,
                    message: result.output?.message || node.data.state?.message
                  },
                  onConfigure: () => handleConfigureNode(node.id)
                }
              }
            }
          }
          return node
        })

        console.log('[FlowEditor] Setting updated nodes:', updatedNodes)
        return updatedNodes
      })
    }
  }, [executionResults, setNodes, handleConfigureNode])

  const handleRunFlowClick = useCallback(() => {
    if (onRunFlow) {
      onRunFlow({ nodes, edges })
    }
  }, [nodes, edges, onRunFlow])

  const handleSaveFlowClick = useCallback(() => {
    if (onSaveFlow) {
      onSaveFlow({ nodes, edges })
    }
  }, [nodes, edges, onSaveFlow])

  const handleNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    if (event.button === 2) { // Right click
      event.preventDefault()
      setContextMenu({
        x: event.clientX,
        y: event.clientY,
        node
      })
    } else {
      console.log('Node clicked:', node)
      setSelectedNode(node)
      // Close context menu when selecting a node
      setContextMenu(null)
    }
  }, [])

  const handlePaneClick = useCallback((event: React.MouseEvent) => {
    if (event.button === 2) { // Right click
      event.preventDefault()
      setContextMenu({
        x: event.clientX,
        y: event.clientY
      })
    } else {
      setSelectedNode(null)
      setContextMenu(null)
    }
  }, [])


  const handleAddNode = useCallback((nodePlugin: NodePlugin, position?: { x: number; y: number }) => {
    const nodeId = `node-${Date.now()}`
    const newNode: Node = {
      id: nodeId,
      type: 'customNode',
      position: position || { x: Math.random() * 400, y: Math.random() * 400 },
      data: {
        plugin: nodePlugin,
        inputs: {},
        outputs: {},
        state: {
          id: `state-${Date.now()}`,
          status: 'idle',
          timestamp: new Date(),
        },
        onConfigure: () => handleConfigureNode(nodeId)
      },
    }

    setNodes((nds) => {
      const newNodes = [...nds, newNode]
      onFlowChange?.({ nodes: newNodes, edges })
      return newNodes
    })
    setContextMenu(null)
  }, [setNodes, edges, onFlowChange, handleConfigureNode])

  const handleDeleteNode = useCallback((nodeId: string) => {
    setNodes(nds => {
      const newNodes = nds.filter(n => n.id !== nodeId)
      setEdges(eds => {
        const newEdges = eds.filter(e => e.source !== nodeId && e.target !== nodeId)
        onFlowChange?.({ nodes: newNodes, edges: newEdges })
        return newEdges
      })
      return newNodes
    })
    setContextMenu(null)
  }, [setNodes, setEdges, onFlowChange])

  const onNodesDelete = useCallback((deleted: Node[]) => {
    // This is the correct handler for backspace/delete key
    deleted.forEach(node => handleDeleteNode(node.id))
  }, [handleDeleteNode])

  const handleSaveNodeConfig = useCallback((config: Record<string, any>) => {
    if (configDialog.node) {
      setNodes((nds) => {
        const newNodes = nds.map((n) =>
          n.id === configDialog.node!.id
            ? {
              ...n,
              data: {
                ...n.data,
                inputs: { ...n.data.inputs, ...config },
                onConfigure: () => handleConfigureNode(n.id)
              }
            }
            : n
        )
        onFlowChange?.({ nodes: newNodes, edges })
        return newNodes
      })
      setConfigDialog({ open: false, node: null })
    }
  }, [configDialog.node, setNodes, edges, onFlowChange, handleConfigureNode])

  const onConnect = useCallback((connection: Connection) => {
    setEdges((eds) => {
      const newEdges = addEdge(connection, eds)
      onFlowChange?.({ nodes, edges: newEdges })
      return newEdges
    })
  }, [setEdges, nodes, onFlowChange])

  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setContextMenu(null)
      setSelectedNode(null)
    }
  }, [])

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    const nodeData = event.dataTransfer.getData('application/reactflow')
    if (nodeData) {
      const nodePlugin = JSON.parse(nodeData) as NodePlugin
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      handleAddNode(nodePlugin, position)
    }
  }, [screenToFlowPosition, handleAddNode])

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  return (
    <div className="h-full w-full relative" onKeyDown={handleKeyDown} tabIndex={0}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onNodesDelete={onNodesDelete}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        attributionPosition="bottom-left"
        deleteKeyCode={['Backspace', 'Delete']}
        multiSelectionKeyCode="Meta"
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
        <Controls />
        <MiniMap
          nodeStrokeColor={(n) => {
            if (n.type === 'customNode') return '#1a192b'
            return '#eee'
          }}
          nodeColor={(n) => {
            if (n.type === 'customNode') return '#fff'
            return '#eee'
          }}
          nodeBorderRadius={2}
        />
      </ReactFlow>

      {/* Toolbar Buttons */}
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        {/* {onRunFlow && (
          <button
            onClick={handleRunFlowClick}
            className="px-3 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 shadow-md flex items-center gap-2 text-sm"
          >
            <Play className="h-4 w-4" />
            Run Flow
          </button>
        )} */}
        {onSaveFlow && (
          <button
            onClick={handleSaveFlowClick}
            className="px-3 py-2 bg-background border rounded-md hover:bg-muted shadow-md flex items-center gap-2 text-sm"
          >
            <Save className="h-4 w-4" />
          </button>
        )}
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          node={contextMenu.node}
          availableNodes={availableNodes}
          onAddNode={handleAddNode}
          onDeleteNode={handleDeleteNode}
          onConfigureNode={handleConfigureNode}
          onClose={() => setContextMenu(null)}
        />
      )}

      <NodeConfigDialog
        open={configDialog.open}
        onOpenChange={(open) => setConfigDialog({ open, node: open ? configDialog.node : null })}
        nodePlugin={configDialog.node?.data.plugin || null}
        nodeData={configDialog.node?.data.inputs || {}}
        onSave={handleSaveNodeConfig}
      />
    </div>
  )
}

export const FlowEditor: React.FC<FlowEditorProps> = ({ availableNodes, onRunFlow, onSaveFlow, initialFlow, onFlowChange, executionResults, nodeUpdates }) => {
  return (
    <ReactFlowProvider>
      <FlowEditorInner
        availableNodes={availableNodes}
        onRunFlow={onRunFlow}
        onSaveFlow={onSaveFlow}
        initialFlow={initialFlow}
        onFlowChange={onFlowChange}
        executionResults={executionResults}
        nodeUpdates={nodeUpdates}
      />
    </ReactFlowProvider>
  )
}
