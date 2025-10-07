import { NodePlugin, NodeContext } from "../types/node"

type WaitInput = {
  selector: string
  timeout?: number
  // Pass through all data from previous node
  [key: string]: any
}

type WaitOutput = {
  message?: string
  selector?: string
  waited?: number
  error?: boolean
  // Pass through all data from previous node
  [key: string]: any
}

export const WaitNode: NodePlugin<WaitInput, WaitOutput> = {
  id: "wait",
  name: "Wait for Element",
  description: "Wait for an element to appear on the page",
  category: "utility",
  version: "1.0.0",
  icon: "⏱️",
  color: "#F59E0B",

  inputs: [
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      required: true,
      description: 'CSS selector to wait for'
    },
    {
      id: 'timeout',
      name: 'Timeout',
      type: 'number',
      defaultValue: 30000,
      description: 'Maximum wait time in milliseconds'
    }
  ],

  outputs: [
    {
      id: 'output',
      name: 'Output',
      type: 'object',
      description: 'Wait result with pass-through data from previous node'
    }
  ],

  async init(ctx: NodeContext<WaitInput, WaitOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }

    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<WaitInput, WaitOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const startTime = Date.now()
    const timeout = ctx.input.timeout || 30000

    try {
      if (!ctx.input.selector) {
        throw new Error("Selector is required")
      }

      ctx.update({ message: `Waiting for element: ${ctx.input.selector}...` })

      // Wait for element to be visible
      await page.waitForSelector(ctx.input.selector, { state: 'visible', timeout })

      const waited = Date.now() - startTime

      // Pass through all data from previous node + wait result
      ctx.output = {
        ...ctx.input, // Pass through all input data
        message: `Element found: ${ctx.input.selector}`,
        selector: ctx.input.selector,
        waited: waited,
        error: false
      }

      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Wait failed: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<WaitInput, WaitOutput>, error: Error) {
    ctx.update({ message: `Wait failed: ${error.message}` })

    // Pass through data even on error
    ctx.output = {
      ...ctx.input,
      error: true,
      message: `Error: ${error.message}`
    }

    return ctx
  },
}

