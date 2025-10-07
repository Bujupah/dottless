import { NodePlugin, NodeContext } from "../types/node"

type FillInputInput = {
  selector: string
  value: string
  delay?: number
  clear?: boolean
  waitForElement?: boolean
  timeout?: number
}

type FillInputOutput = {
  message?: string
  selector?: string
  value?: string
  error?: boolean
}

export const FillInputNode: NodePlugin<FillInputInput, FillInputOutput> = {
  id: "fill-input",
  name: "Fill Input",
  description: "Fill an input field with text",
  category: "interaction",
  version: "1.0.0",
  icon: "✍️",
  color: "#8B5CF6",

  inputs: [
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      required: true,
      description: 'CSS selector for the input element'
    },
    {
      id: 'value',
      name: 'Value',
      type: 'string',
      required: true,
      description: 'Text to fill in the input'
    },
    {
      id: 'delay',
      name: 'Typing Delay',
      type: 'number',
      description: 'Delay between keystrokes in milliseconds (default: 0)'
    },
    {
      id: 'clear',
      name: 'Clear First',
      type: 'boolean',
      description: 'Clear existing content before filling (default: true)'
    },
    {
      id: 'waitForElement',
      name: 'Wait For Element',
      type: 'boolean',
      description: 'Wait for element to be visible (default: true)'
    },
    {
      id: 'timeout',
      name: 'Timeout',
      type: 'number',
      description: 'Maximum wait time in milliseconds (default: 30000)'
    }
  ],

  outputs: [
    {
      id: 'message',
      name: 'Message',
      type: 'string',
      description: 'Status message'
    },
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      description: 'The selector that was used'
    },
    {
      id: 'value',
      name: 'Value',
      type: 'string',
      description: 'The value that was filled'
    }
  ],

  async init(ctx: NodeContext<FillInputInput, FillInputOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.context) throw new Error("Browser context required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }

    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<FillInputInput, FillInputOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const selector = ctx.input.selector
    const value = ctx.input.value
    const delay = ctx.input.delay || 0
    const clear = ctx.input.clear !== false // default true
    const waitForElement = ctx.input.waitForElement !== false // default true
    const timeout = ctx.input.timeout || 30000

    try {
      ctx.update({ message: `Locating element: ${selector}` })

      if (waitForElement) {
        await page.waitForSelector(selector, { state: 'visible', timeout })
      }

      ctx.update({ message: `Filling input: ${selector}` })

      if (clear) {
        await page.fill(selector, '')
      }

      if (delay > 0) {
        await page.type(selector, value, { delay })
      } else {
        await page.fill(selector, value)
      }

      ctx.output.message = `Successfully filled input: ${selector}`
      ctx.output.selector = selector
      ctx.output.value = value
      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Failed to fill input: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<FillInputInput, FillInputOutput>, error: Error) {
    ctx.update({ message: `Failed to fill input: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

