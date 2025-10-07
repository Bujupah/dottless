import { NodePlugin, NodeContext } from "../types/node"

type ScrollInput = {
  type: 'toElement' | 'toPosition' | 'toTop' | 'toBottom'
  selector?: string
  x?: number
  y?: number
  behavior?: 'auto' | 'smooth'
}

type ScrollOutput = {
  message?: string
  scrolledTo?: string
  error?: boolean
}

export const ScrollNode: NodePlugin<ScrollInput, ScrollOutput> = {
  id: "scroll",
  name: "Scroll Page",
  description: "Scroll to element or position",
  category: "interaction",
  version: "1.0.0",
  icon: "📜",
  color: "#14B8A6",
  
  inputs: [
    {
      id: 'type',
      name: 'Scroll Type',
      type: 'string',
      required: true,
      description: 'Type: toElement, toPosition, toTop, toBottom'
    },
    {
      id: 'selector',
      name: 'Element Selector',
      type: 'string',
      description: 'CSS selector (for type: toElement)'
    },
    {
      id: 'x',
      name: 'X Position',
      type: 'number',
      description: 'Horizontal scroll position (for type: toPosition)'
    },
    {
      id: 'y',
      name: 'Y Position',
      type: 'number',
      description: 'Vertical scroll position (for type: toPosition)'
    },
    {
      id: 'behavior',
      name: 'Scroll Behavior',
      type: 'string',
      description: 'Scroll behavior: auto or smooth (default: auto)'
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
      id: 'scrolledTo',
      name: 'Scrolled To',
      type: 'string',
      description: 'Description of scroll target'
    }
  ],

  async init(ctx: NodeContext<ScrollInput, ScrollOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }
    
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<ScrollInput, ScrollOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const behavior = ctx.input.behavior || 'auto'

    try {
      switch (ctx.input.type) {
        case 'toElement':
          if (!ctx.input.selector) throw new Error("Selector required for toElement scroll")
          ctx.update({ message: `Scrolling to element: ${ctx.input.selector}` })
          
          await page.locator(ctx.input.selector).first().scrollIntoViewIfNeeded()
          ctx.output.message = `Scrolled to element: ${ctx.input.selector}`
          ctx.output.scrolledTo = ctx.input.selector
          break

        case 'toPosition':
          if (ctx.input.x === undefined && ctx.input.y === undefined) {
            throw new Error("X or Y position required for toPosition scroll")
          }
          const x = ctx.input.x || 0
          const y = ctx.input.y || 0
          ctx.update({ message: `Scrolling to position: (${x}, ${y})` })
          
          await page.evaluate(`window.scrollTo({ left: ${x}, top: ${y}, behavior: '${behavior}' })`)
          
          ctx.output.message = `Scrolled to position: (${x}, ${y})`
          ctx.output.scrolledTo = `(${x}, ${y})`
          break

        case 'toTop':
          ctx.update({ message: 'Scrolling to top of page' })
          
          await page.evaluate(`window.scrollTo({ top: 0, behavior: '${behavior}' })`)
          
          ctx.output.message = 'Scrolled to top of page'
          ctx.output.scrolledTo = 'top'
          break

        case 'toBottom':
          ctx.update({ message: 'Scrolling to bottom of page' })
          
          await page.evaluate(`window.scrollTo({ top: document.body.scrollHeight, behavior: '${behavior}' })`)
          
          ctx.output.message = 'Scrolled to bottom of page'
          ctx.output.scrolledTo = 'bottom'
          break

        default:
          throw new Error(`Unknown scroll type: ${ctx.input.type}`)
      }

      ctx.update({ message: ctx.output.message })
      return ctx
    } catch (error: any) {
      throw new Error(`Scroll failed: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<ScrollInput, ScrollOutput>, error: Error) {
    ctx.update({ message: `Scroll failed: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

