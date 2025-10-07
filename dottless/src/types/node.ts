// Frontend types for Dottless

export interface NodeInput {
  id: string
  name: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array'
  required?: boolean
  defaultValue?: any
  description?: string
}

export interface NodeOutput {
  id: string
  name: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array'
  description?: string
}

export interface NodeState {
  id: string
  status: 'idle' | 'running' | 'success' | 'error'
  message?: string
  data?: any
  error?: string
  timestamp: Date
}

export interface NodePlugin {
  id: string
  name: string
  category: string
  description: string
  version: string
  icon?: string
  color?: string
  inputs: NodeInput[]
  outputs: NodeOutput[]
}

export interface FlowNode {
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

export interface FlowEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string
  targetHandle?: string
}
