import { EventEmitter } from 'events'

interface NodeUpdateEvent {
  executionId: string
  nodeId: string
  status: 'idle' | 'running' | 'success' | 'error'
  message?: string
  data?: any
  output?: any
  timestamp: Date
}

class ExecutionEventEmitter extends EventEmitter {
  private static instance: ExecutionEventEmitter

  private constructor() {
    super()
  }

  static getInstance(): ExecutionEventEmitter {
    if (!ExecutionEventEmitter.instance) {
      ExecutionEventEmitter.instance = new ExecutionEventEmitter()
    }
    return ExecutionEventEmitter.instance
  }

  emitNodeUpdate(event: NodeUpdateEvent) {
    this.emit('nodeUpdate', event)
  }

  emitFlowComplete(executionId: string, success: boolean, error?: string) {
    this.emit('flowComplete', { executionId, success, error, timestamp: new Date() })
  }
}

export const executionEvents = ExecutionEventEmitter.getInstance()
export type { NodeUpdateEvent }

