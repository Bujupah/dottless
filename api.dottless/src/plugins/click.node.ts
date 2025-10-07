import { NodePlugin, NodeContext } from "../types/node"

// Input type
type ClickInput = {
  selector?: string
  timeout?: number
  button?: "left" | "right" | "middle"
  clickCount?: number
}

// Output type
type ClickOutput = {
  message?: string
  success?: boolean
  error?: boolean
  selector?: string
  currentUrl?: string
  title?: string
}

export const ClickNode: NodePlugin<ClickInput, ClickOutput> = {
  id: "click",
  name: "Click Element",
  description: "Click on an element using a CSS selector",
  category: "interaction",
  version: "1.0.0",
  icon: "👆",
  color: "#10B981",
  inputs: [
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      required: true,
      description: 'CSS selector for the element to click'
    },
    {
      id: 'timeout',
      name: 'Timeout',
      type: 'number',
      defaultValue: 30000,
      description: 'Timeout in milliseconds'
    }
  ],
  outputs: [
    {
      id: 'output',
      name: 'Output',
      type: 'object',
      description: 'Click result with selector, URL, and status'
    }
  ],

  async init(ctx: NodeContext<ClickInput, ClickOutput>) {
    // Browser context should already be initialized by previous nodes
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<ClickInput, ClickOutput>) {
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No pages available. Make sure a navigation node runs first.")
    }

    const pageIndex = ctx.state.pageIndex || 0
    const currentPage = ctx.state.pages[pageIndex]
    if (!currentPage) {
      throw new Error(`No active page found at index ${pageIndex}. Available pages: ${ctx.state.pages.length}`)
    }

    try {
      ctx.update({ message: `Clicking element: ${ctx.input.selector}...` })

      // Wait for element to be visible and clickable
      await currentPage.waitForSelector(ctx.input.selector!, { timeout: ctx.input.timeout })
      const element = await currentPage.$(ctx.input.selector!)

      if (!element) {
        throw new Error(`Element not found: ${ctx.input.selector}`)
      }

      // Perform the click
      await element.click({
        button: ctx.input.button || 'left',
        clickCount: ctx.input.clickCount || 1
      })

      ctx.update({ message: `Successfully clicked element: ${ctx.input.selector}` })

      // Update output with meaningful data for next node
      ctx.output = {
        message: `Successfully clicked element: ${ctx.input.selector}`,
        success: true,
        error: false,
        selector: ctx.input.selector,
      }

    } catch (error: any) {
      ctx.update({ message: `Click failed: ${error.message}` })
      ctx.output.message = `Click failed: ${error.message}`
      ctx.output.success = false
      ctx.output.error = true
      throw error
    }

    return ctx
  },

  async error(ctx: NodeContext<ClickInput, ClickOutput>, error: Error) {
    ctx.update({ message: `Failed to click element ${ctx.input.selector}: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Failed to click element: ${error.message}`
    ctx.output.success = false

    return ctx
  },
}
