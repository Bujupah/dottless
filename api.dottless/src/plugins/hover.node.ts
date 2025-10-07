import { NodePlugin, NodeContext } from "../types/node"

type HoverInput = {
  selector: string
  waitForElement?: boolean
  timeout?: number
  force?: boolean
}

type HoverOutput = {
  message?: string
  selector?: string
  error?: boolean
}

export const HoverNode: NodePlugin<HoverInput, HoverOutput> = {
  id: "hover",
  name: "Hover Element",
  description: "Hover over an element to trigger tooltips or menus",
  category: "interaction",
  version: "1.0.0",
  icon: "👆",
  color: "#8B5CF6",
  
  inputs: [
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      required: true,
      description: 'CSS selector for the element to hover'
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
    },
    {
      id: 'force',
      name: 'Force',
      type: 'boolean',
      description: 'Bypass actionability checks (default: false)'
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
      description: 'The selector that was hovered'
    }
  ],

  async init(ctx: NodeContext<HoverInput, HoverOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }
    
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<HoverInput, HoverOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const selector = ctx.input.selector
    const waitForElement = ctx.input.waitForElement !== false
    const timeout = ctx.input.timeout || 30000
    const force = ctx.input.force || false

    try {
      ctx.update({ message: `Locating element: ${selector}` })

      if (waitForElement) {
        await page.waitForSelector(selector, { state: 'visible', timeout })
      }

      ctx.update({ message: `Hovering over: ${selector}` })
      await page.hover(selector, { force, timeout })

      ctx.output.message = `Successfully hovered over: ${selector}`
      ctx.output.selector = selector
      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Failed to hover: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<HoverInput, HoverOutput>, error: Error) {
    ctx.update({ message: `Failed to hover: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

