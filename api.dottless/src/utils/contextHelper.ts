import { NodeContext, NodeState } from '../types/node'

export function createNodeContext<TInput = any, TOutput = any>(
  nodeId: string,
  inputs: TInput,
  outputs: TOutput = {} as TOutput,
  existingState?: NodeState
): NodeContext<TInput, TOutput> {
  const state: NodeState = existingState || {
    id: `state-${Date.now()}`,
    status: 'idle',
    timestamp: new Date(),
    pages: [],
    browser: null as any,
    context: null as any,
    pageIndex: -1
  }

  return {
    id: `context-${Date.now()}`,
    nodeId,
    input: inputs,
    output: outputs,
    state,
    update: (data: Partial<NodeState>) => {
      Object.assign(state, data)
    }
  }
}

export function createBrowserContext() {
  return {
    browser: null,
    context: null,
    pages: [],
    pageIndex: -1
  }
}
