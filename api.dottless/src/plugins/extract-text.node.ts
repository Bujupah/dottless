import { NodePlugin, NodeContext } from "../types/node"

type ExtractTextInput = {
  selector: string
  attribute?: string
  waitForElement?: boolean
  timeout?: number
  multiple?: boolean
}

type ExtractTextOutput = {
  message?: string
  text?: string | string[]
  selector?: string
  error?: boolean
}

export const ExtractTextNode: NodePlugin<ExtractTextInput, ExtractTextOutput> = {
  id: "extract-text",
  name: "Extract Text",
  description: "Extract text content or attributes from elements",
  category: "extraction",
  version: "1.0.0",
  icon: "📋",
  color: "#10B981",

  inputs: [
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      required: true,
      description: 'CSS selector for the element(s)'
    },
    {
      id: 'attribute',
      name: 'Attribute',
      type: 'string',
      description: 'Extract attribute value instead of text (e.g., href, src, value)'
    },
    {
      id: 'multiple',
      name: 'Multiple Elements',
      type: 'boolean',
      description: 'Extract from all matching elements (default: false)'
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
      id: 'output',
      name: 'Output',
      type: 'object',
      description: 'Extracted text/attribute with selector and status'
    }
  ],

  async init(ctx: NodeContext<ExtractTextInput, ExtractTextOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }

    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<ExtractTextInput, ExtractTextOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const selector = ctx.input.selector
    const waitForElement = ctx.input.waitForElement !== false
    const timeout = ctx.input.timeout || 30000
    const multiple = ctx.input.multiple || false

    try {
      ctx.update({ message: `Locating element: ${selector}` })

      if (waitForElement) {
        await page.waitForSelector(selector, { state: 'attached', timeout })
      }

      ctx.update({ message: `Extracting text from: ${selector}` })

      if (multiple) {
        // Extract from all matching elements
        const elements = await page.locator(selector).all()

        if (elements.length === 0) {
          throw new Error(`No elements found matching: ${selector}`)
        }

        const texts: string[] = []
        for (const element of elements) {
          if (ctx.input.attribute) {
            const value = await element.getAttribute(ctx.input.attribute)
            texts.push(value || '')
          } else {
            const text = await element.textContent()
            texts.push(text || '')
          }
        }

        ctx.output.text = texts
        ctx.output.message = `Extracted text from ${texts.length} elements`
      } else {
        // Extract from first matching element
        const element = await page.locator(selector).first()

        if (ctx.input.attribute) {
          const value = await element.getAttribute(ctx.input.attribute)
          if (value === null) {
            throw new Error(`Attribute '${ctx.input.attribute}' not found on element`)
          }
          ctx.output.text = value
          ctx.output.message = `Extracted attribute '${ctx.input.attribute}': ${value}`
        } else {
          const text = await element.textContent()
          if (text === null) {
            throw new Error(`No text content found in element`)
          }
          ctx.output.text = text.trim()
          ctx.output.message = `Extracted text: ${ctx.output.text.substring(0, 50)}${ctx.output.text.length > 50 ? '...' : ''}`
        }
      }

      ctx.output.selector = selector
      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Failed to extract text: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<ExtractTextInput, ExtractTextOutput>, error: Error) {
    ctx.update({ message: `Failed to extract text: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

