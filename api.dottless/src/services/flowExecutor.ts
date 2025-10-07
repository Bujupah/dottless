import { chromium, Browser, BrowserContext } from 'playwright'
import { NodePlugin, NodeContext, NodeState } from '../types/node'
import { pluginLoader } from '../utils/dynamicPluginLoader'
import { executionEvents } from './executionEventEmitter'

interface FlowNode {
  id: string
  type: string
  position: { x: number; y: number }
  data: {
    plugin: NodePlugin
    inputs: Record<string, any>
    outputs: Record<string, any>
    state: NodeState
  }
}

interface FlowEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string
  targetHandle?: string
}

interface ExecutionResult {
  nodeId: string
  status: 'success' | 'error'
  output?: any
  state?: any
  error?: string
  timestamp: Date
}

export class FlowExecutor {
  private browser: Browser | null = null
  private context: BrowserContext | null = null
  private pages: any[] = []
  private pageIndex: number = 0
  private executionResults: Map<string, ExecutionResult> = new Map()

  async initialize() {
    this.browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' })
    this.context = await this.browser.newContext()
    this.pages = []
    this.pageIndex = 0
  }

  async cleanup() {
    if (this.context) await this.context.close()
    if (this.browser) await this.browser.close()
    this.browser = null
    this.context = null
    this.pages = []
    this.pageIndex = 0
  }

  private createNodeContext(node: FlowNode, predecessorData?: any): NodeContext {
    const stateId = `state-${node.id}-${Date.now()}`

    // Merge configured inputs with data from previous nodes
    const mergedInputs = { ...node.data.inputs }

    // If we have data from previous nodes, merge it intelligently
    if (predecessorData) {
      // For each input field in the node's schema, try to find matching data
      const plugin = pluginLoader.getPlugin(node.data.plugin.id)
      if (plugin && plugin.inputs) {
        plugin.inputs.forEach(inputField => {
          // If the input field is not configured, try to get it from predecessor data
          if (!mergedInputs[inputField.id] && predecessorData[inputField.id] !== undefined) {
            mergedInputs[inputField.id] = predecessorData[inputField.id]
          }
        })
      }

      // Also pass any additional data that might be useful
      Object.keys(predecessorData).forEach(key => {
        if (!mergedInputs[key] && predecessorData[key] !== undefined) {
          mergedInputs[key] = predecessorData[key]
        }
      })
    }

    return {
      id: node.id,
      nodeId: node.data.plugin.id,
      input: mergedInputs,
      output: {},
      state: {
        id: stateId,
        status: 'idle',
        timestamp: new Date(),
        browser: this.browser!,
        context: this.context!,
        pages: this.pages || [],
        pageIndex: this.pageIndex || 0
      },
      update: (data: Partial<NodeState>) => {
        // Update shared state when nodes modify it
        if (data.pages !== undefined) {
          this.pages = data.pages
          console.log(`[FlowExecutor] Updated shared pages:`, this.pages.length)
        }
        if (data.pageIndex !== undefined) {
          this.pageIndex = data.pageIndex
          console.log(`[FlowExecutor] Updated shared pageIndex:`, this.pageIndex)
        }
        if (data.context !== undefined) {
          this.context = data.context
          console.log(`[FlowExecutor] Updated shared context`)
        }
        if (data.browser !== undefined) {
          this.browser = data.browser
          console.log(`[FlowExecutor] Updated shared browser`)
        }
      }
    }
  }

  async executeFlow(
    nodes: FlowNode[],
    edges: FlowEdge[],
    executionId?: string,
    onProgress?: (nodeId: string, status: string, message?: string) => void
  ): Promise<{ success: boolean; results: ExecutionResult[]; error?: string }> {
    try {
      await this.initialize()

      const results: ExecutionResult[] = []
      const nodeMap = new Map(nodes.map(n => [n.id, n]))
      const allOutputs = new Map<string, any>()

      // Find starting nodes (in-degree 0)
      const inDegree = new Map<string, number>(nodes.map(n => [n.id, 0]))
      for (const edge of edges) {
        inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1)
      }

      const queue: FlowNode[] = []
      inDegree.forEach((degree, nodeId) => {
        if (degree === 0) {
          const startNode = nodeMap.get(nodeId)
          if (startNode) queue.push(startNode)
        }
      })

      if (queue.length === 0 && nodes.length > 0) {
        throw new Error('No starting node found in the flow. Make sure there is at least one node with no inputs.')
      }

      const executedNodes = new Set<string>()

      while (queue.length > 0) {
        const node = queue.shift()!

        if (executedNodes.has(node.id)) {
          console.warn(`Node ${node.id} has already been executed. Skipping to prevent a potential loop.`)
          continue
        }

        onProgress?.(node.id, 'running', `Executing ${node.data.plugin.name}...`)

        // Emit real-time event: node starting
        if (executionId) {
          executionEvents.emitNodeUpdate({
            executionId,
            nodeId: node.id,
            status: 'running',
            message: `Executing ${node.data.plugin.name}...`,
            timestamp: new Date()
          })
        }

        try {
          const plugin = pluginLoader.getPlugin(node.data.plugin.id)
          if (!plugin) {
            throw new Error(`Plugin not found: ${node.data.plugin.id}`)
          }

          // Gather inputs from all direct predecessors
          const predecessorEdges = edges.filter(e => e.target === node.id)
          let predecessorData = {}

          // If this node has predecessors, get data from the most recent one
          if (predecessorEdges.length > 0) {
            // For now, use the first predecessor's data
            // In the future, we could implement more sophisticated data merging
            const firstPredecessor = predecessorEdges[0]
            if (allOutputs.has(firstPredecessor.source)) {
              predecessorData = allOutputs.get(firstPredecessor.source) || {}
            }
          }

          let context = this.createNodeContext(node, predecessorData)

          console.log(`[FlowExecutor] Executing node ${node.id} (${plugin.name})`)
          console.log(`[FlowExecutor] Input data:`, context.input)
          console.log(`[FlowExecutor] Predecessor data:`, predecessorData)
          console.log(`[FlowExecutor] Current state - pages:`, this.pages?.length || 0, 'pageIndex:', this.pageIndex)
          console.log(`[FlowExecutor] Context state - pages:`, context.state.pages?.length || 0, 'pageIndex:', context.state.pageIndex)

          context = await plugin.init(context)
          context = await plugin.run(context)

          console.log(`[FlowExecutor] Node ${node.id} output:`, context.output)
          console.log(`[FlowExecutor] After execution - pages:`, this.pages?.length || 0, 'pageIndex:', this.pageIndex)
          console.log(`[FlowExecutor] Current state after node execution:`, this.getCurrentState().pages?.length || 0, 'pageIndex:', this.getCurrentState().pageIndex)

          allOutputs.set(node.id, context.output)
          executedNodes.add(node.id)

          const result: ExecutionResult = {
            nodeId: node.id,
            status: 'success',
            output: context.output,
            state: context.state.data, // Include state data (e.g., for preview node)
            timestamp: new Date()
          }

          console.log(`[FlowExecutor] Created execution result for ${node.id}:`, {
            nodeId: result.nodeId,
            status: result.status,
            hasOutput: !!result.output,
            hasState: !!result.state,
            stateKeys: result.state ? Object.keys(result.state) : []
          })

          results.push(result)
          this.executionResults.set(node.id, result)
          onProgress?.(node.id, 'success', `Completed ${node.data.plugin.name}`)

          // Emit real-time event: node success
          if (executionId) {
            executionEvents.emitNodeUpdate({
              executionId,
              nodeId: node.id,
              status: 'success',
              message: `Completed ${node.data.plugin.name}`,
              data: context.state.data,
              output: context.output,
              timestamp: new Date()
            })
          }

          // Find next node(s) to execute
          const outgoingEdges = edges.filter(e => e.source === node.id)
          if (plugin.id === 'condition') {
            const conditionResult = context.output.result ? 'true' : 'false'
            const nextEdge = outgoingEdges.find(e => e.sourceHandle === conditionResult)
            if (nextEdge) {
              const nextNode = nodeMap.get(nextEdge.target)
              if (nextNode) queue.push(nextNode)
            }
          } else {
            for (const edge of outgoingEdges) {
              const nextNode = nodeMap.get(edge.target)
              if (nextNode) queue.push(nextNode)
            }
          }

        } catch (error: any) {
          const errorResult: ExecutionResult = {
            nodeId: node.id,
            status: 'error',
            error: error.message,
            timestamp: new Date()
          }

          results.push(errorResult)
          this.executionResults.set(node.id, errorResult)
          onProgress?.(node.id, 'error', `Failed: ${error.message}`)

          // Emit real-time event: node error
          if (executionId) {
            executionEvents.emitNodeUpdate({
              executionId,
              nodeId: node.id,
              status: 'error',
              message: `Failed: ${error.message}`,
              timestamp: new Date()
            })
          }

          // Stop execution on error
          return {
            success: false,
            results,
            error: `Execution failed at node ${node.data.plugin.name}: ${error.message}`
          }
        }
      }

      await this.cleanup()

      // Emit flow completion event
      if (executionId) {
        executionEvents.emitFlowComplete(executionId, true)
      }

      return {
        success: true,
        results
      }
    } catch (error: any) {
      await this.cleanup()

      // Emit flow completion event with error
      if (executionId) {
        executionEvents.emitFlowComplete(executionId, false, error.message)
      }

      return {
        success: false,
        results: [],
        error: error.message
      }
    }
  }

  getExecutionResult(nodeId: string): ExecutionResult | undefined {
    return this.executionResults.get(nodeId)
  }

  getAllResults(): ExecutionResult[] {
    return Array.from(this.executionResults.values())
  }

  getCurrentState() {
    return {
      browser: this.browser,
      context: this.context,
      pages: this.pages,
      pageIndex: this.pageIndex
    }
  }
}

