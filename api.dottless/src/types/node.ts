// NodePlugin TypeScript interfaces for Dottless

import { Browser, BrowserContext, Page } from "playwright"

export interface NodeInput {
  id: string
  name: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'select'
  required?: boolean
  defaultValue?: any
  description?: string
  options?: string[] // For select type
}

export interface NodeOutput {
  id: string
  name: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'any'
  description?: string
}

export interface NodeState {
  id: string
  status: 'idle' | 'running' | 'success' | 'error'
  message?: string
  data?: any
  error?: string
  timestamp: Date
  browser?: Browser // Playwright browser instance
  context?: BrowserContext // Playwright browser context
  pages?: Page[] // Array of Playwright pages
  pageIndex?: number // Current active page index
}

export interface NodeContext<TInput = any, TOutput = any> {
  id: string
  nodeId: string
  input: TInput
  output: TOutput
  state: NodeState
  update: (data: Partial<NodeState>) => void
}

export interface NodePlugin<TInput = any, TOutput = any> {
  id: string
  name: string
  category: string
  description: string
  version: string
  icon?: string
  color?: string
  inputs: NodeInput[]
  outputs: NodeOutput[]
  init: (context: NodeContext<TInput, TOutput>) => Promise<NodeContext<TInput, TOutput>>
  run: (context: NodeContext<TInput, TOutput>) => Promise<NodeContext<TInput, TOutput>>
  error?: (context: NodeContext<TInput, TOutput>, error: Error) => Promise<NodeContext<TInput, TOutput>>
  cleanup?: (context: NodeContext<TInput, TOutput>) => Promise<void>
}

export interface FlowNode {
  id: string
  type: string
  position: { x: number; y: number }
  data: {
    plugin: NodePlugin
    input: Record<string, any>
    output: Record<string, any>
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

export interface Flow {
  id: string
  name: string
  description?: string
  nodes: FlowNode[]
  edges: FlowEdge[]
  createdAt: Date
  updatedAt: Date
}