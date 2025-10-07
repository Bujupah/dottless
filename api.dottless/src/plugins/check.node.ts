import { NodePlugin, NodeContext } from "../types/node"

type CheckInput = {
  selector: string
  checked: boolean
  waitForElement?: boolean
  timeout?: number
  force?: boolean
}

type CheckOutput = {
  message?: string
  selector?: string
  checked?: boolean
  error?: boolean
}

export const CheckNode: NodePlugin<CheckInput, CheckOutput> = {
  id: "check",
  name: "Check/Uncheck",
  description: "Check or uncheck a checkbox or radio button",
  category: "interaction",
  version: "1.0.0",
  icon: "☑️",
  color: "#10B981",
  
  inputs: [
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      required: true,
      description: 'CSS selector for the checkbox/radio element'
    },
    {
      id: 'checked',
      name: 'Checked',
      type: 'boolean',
      required: true,
      description: 'True to check, false to uncheck'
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
      description: 'The selector that was used'
    },
    {
      id: 'checked',
      name: 'Checked State',
      type: 'boolean',
      description: 'The new checked state'
    }
  ],

  async init(ctx: NodeContext<CheckInput, CheckOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }
    
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<CheckInput, CheckOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const selector = ctx.input.selector
    const checked = ctx.input.checked
    const waitForElement = ctx.input.waitForElement !== false
    const timeout = ctx.input.timeout || 30000
    const force = ctx.input.force || false

    try {
      ctx.update({ message: `Locating element: ${selector}` })

      if (waitForElement) {
        await page.waitForSelector(selector, { state: 'visible', timeout })
      }

      const action = checked ? 'Checking' : 'Unchecking'
      ctx.update({ message: `${action}: ${selector}` })

      if (checked) {
        await page.check(selector, { force, timeout })
      } else {
        await page.uncheck(selector, { force, timeout })
      }

      ctx.output.message = `Successfully ${checked ? 'checked' : 'unchecked'}: ${selector}`
      ctx.output.selector = selector
      ctx.output.checked = checked
      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Failed to ${ctx.input.checked ? 'check' : 'uncheck'}: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<CheckInput, CheckOutput>, error: Error) {
    ctx.update({ message: `Check operation failed: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

