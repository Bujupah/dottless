import { NodePlugin, NodeContext } from "../types/node"

type SelectInput = {
  selector: string
  value?: string
  label?: string
  index?: number
  waitForElement?: boolean
  timeout?: number
}

type SelectOutput = {
  message?: string
  selector?: string
  selectedValue?: string
  error?: boolean
}

export const SelectNode: NodePlugin<SelectInput, SelectOutput> = {
  id: "select-dropdown",
  name: "Select Dropdown",
  description: "Select an option from a dropdown menu",
  category: "interaction",
  version: "1.0.0",
  icon: "📋",
  color: "#6366F1",
  
  inputs: [
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      required: true,
      description: 'CSS selector for the select element'
    },
    {
      id: 'value',
      name: 'Value',
      type: 'string',
      description: 'Option value to select'
    },
    {
      id: 'label',
      name: 'Label',
      type: 'string',
      description: 'Option label text to select'
    },
    {
      id: 'index',
      name: 'Index',
      type: 'number',
      description: 'Option index to select (0-based)'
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
      id: 'selectedValue',
      name: 'Selected Value',
      type: 'string',
      description: 'The value that was selected'
    }
  ],

  async init(ctx: NodeContext<SelectInput, SelectOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }
    
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<SelectInput, SelectOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const selector = ctx.input.selector
    const waitForElement = ctx.input.waitForElement !== false
    const timeout = ctx.input.timeout || 30000

    try {
      ctx.update({ message: `Locating select element: ${selector}` })

      if (waitForElement) {
        await page.waitForSelector(selector, { state: 'visible', timeout })
      }

      ctx.update({ message: `Selecting option...` })

      let selectedValue: string | string[] | null = null

      if (ctx.input.value !== undefined) {
        // Select by value
        selectedValue = await page.selectOption(selector, { value: ctx.input.value }, { timeout })
        ctx.output.message = `Selected option by value: ${ctx.input.value}`
      } else if (ctx.input.label !== undefined) {
        // Select by label
        selectedValue = await page.selectOption(selector, { label: ctx.input.label }, { timeout })
        ctx.output.message = `Selected option by label: ${ctx.input.label}`
      } else if (ctx.input.index !== undefined) {
        // Select by index
        selectedValue = await page.selectOption(selector, { index: ctx.input.index }, { timeout })
        ctx.output.message = `Selected option by index: ${ctx.input.index}`
      } else {
        throw new Error("Must provide value, label, or index to select")
      }

      ctx.output.selector = selector
      ctx.output.selectedValue = Array.isArray(selectedValue) ? selectedValue[0] : selectedValue || ''
      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Failed to select option: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<SelectInput, SelectOutput>, error: Error) {
    ctx.update({ message: `Failed to select: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

