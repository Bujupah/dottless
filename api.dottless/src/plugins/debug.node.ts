import { NodePlugin, NodeContext } from "../types/node"

type DebugInput = {
  label?: string
  // Accept any data from previous node
  [key: string]: any
}

type DebugOutput = {
  message?: string
  debugData?: any
  error?: boolean
  // Pass through all data from previous node
  [key: string]: any
}

export const DebugNode: NodePlugin<DebugInput, DebugOutput> = {
  id: "debug",
  name: "Debug Output",
  description: "Display incoming data as JSON for debugging",
  category: "utility",
  version: "1.0.0",
  icon: "🐛",
  color: "#8B5CF6",

  inputs: [
    {
      id: 'label',
      name: 'Debug Label',
      type: 'string',
      description: 'Optional label for this debug point (e.g., "After Login")'
    }
  ],

  outputs: [
    {
      id: 'output',
      name: 'Output',
      type: 'object',
      description: 'Pass-through data with debug info'
    }
  ],

  async init(ctx: NodeContext<DebugInput, DebugOutput>) {
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<DebugInput, DebugOutput>) {
    try {
      const label = ctx.input.label || 'Debug Point'
      
      ctx.update({ message: `Debug: ${label}` })

      // Capture all input data for debugging
      const debugData = {
        label: label,
        timestamp: new Date().toISOString(),
        inputData: ctx.input,
        stateInfo: {
          browser: !!ctx.state.browser,
          context: !!ctx.state.context,
          pages: ctx.state.pages?.length || 0,
          pageIndex: ctx.state.pageIndex
        }
      }

      // Store debug data in state for display
      ctx.state.data = {
        label: label,
        debugData: debugData,
        jsonString: JSON.stringify(ctx.input, null, 2),
        timestamp: new Date().toISOString()
      }
      
      ctx.update({ 
        message: `Debug: ${label} (${Object.keys(ctx.input).length} properties)`,
        data: ctx.state.data
      })

      // Pass through all data from previous node + debug info
      ctx.output = {
        ...ctx.input, // Pass through everything
        _debug: debugData, // Add debug metadata
        message: `Debug point: ${label}`,
        error: false
      }

      console.log(`[Debug Node: ${label}]`, debugData)

      return ctx
    } catch (error: any) {
      throw new Error(`Debug failed: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<DebugInput, DebugOutput>, error: Error) {
    ctx.update({ message: `Debug failed: ${error.message}` })
    
    ctx.output = {
      ...ctx.input,
      error: true,
      message: `Error: ${error.message}`
    }
    
    return ctx
  },
}

