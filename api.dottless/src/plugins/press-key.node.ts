import { NodePlugin, NodeContext } from "../types/node"

type PressKeyInput = {
  key: string
  selector?: string
  delay?: number
  modifiers?: string[]
}

type PressKeyOutput = {
  message?: string
  key?: string
  error?: boolean
}

export const PressKeyNode: NodePlugin<PressKeyInput, PressKeyOutput> = {
  id: "press-key",
  name: "Press Key",
  description: "Press keyboard keys (Enter, Tab, Escape, etc.)",
  category: "interaction",
  version: "1.0.0",
  icon: "⌨️",
  color: "#F59E0B",
  
  inputs: [
    {
      id: 'key',
      name: 'Key',
      type: 'string',
      required: true,
      description: 'Key to press (e.g., Enter, Tab, Escape, ArrowDown, etc.)'
    },
    {
      id: 'selector',
      name: 'Element Selector',
      type: 'string',
      description: 'Focus element before pressing (optional)'
    },
    {
      id: 'delay',
      name: 'Delay',
      type: 'number',
      description: 'Delay between keydown and keyup in ms (default: 0)'
    },
    {
      id: 'modifiers',
      name: 'Modifiers',
      type: 'array',
      description: 'Modifier keys: Shift, Control, Alt, Meta (comma-separated)'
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
      id: 'key',
      name: 'Key Pressed',
      type: 'string',
      description: 'The key that was pressed'
    }
  ],

  async init(ctx: NodeContext<PressKeyInput, PressKeyOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }
    
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<PressKeyInput, PressKeyOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const key = ctx.input.key
    const delay = ctx.input.delay || 0

    try {
      // Focus on element if selector provided
      if (ctx.input.selector) {
        ctx.update({ message: `Focusing on: ${ctx.input.selector}` })
        await page.focus(ctx.input.selector)
      }

      // Build modifier string if provided
      let keyToPress = key
      if (ctx.input.modifiers && ctx.input.modifiers.length > 0) {
        const modifiers = Array.isArray(ctx.input.modifiers) 
          ? ctx.input.modifiers 
          : (ctx.input.modifiers as any).split(',').map((m: string) => m.trim())
        keyToPress = modifiers.join('+') + '+' + key
      }

      ctx.update({ message: `Pressing key: ${keyToPress}` })
      await page.keyboard.press(keyToPress, { delay })

      ctx.output.message = `Successfully pressed: ${keyToPress}`
      ctx.output.key = keyToPress
      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Failed to press key: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<PressKeyInput, PressKeyOutput>, error: Error) {
    ctx.update({ message: `Key press failed: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

