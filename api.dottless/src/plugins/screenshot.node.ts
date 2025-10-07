import { NodePlugin, NodeContext } from "../types/node"
import * as path from 'path'
import * as fs from 'fs'

type ScreenshotInput = {
  path?: string
  fullPage?: boolean
  selector?: string
  type?: 'png' | 'jpeg'
  quality?: number
}

type ScreenshotOutput = {
  message?: string
  path?: string
  filepath?: string
  error?: boolean
  type?: string
  fullPage?: boolean
}

export const ScreenshotNode: NodePlugin<ScreenshotInput, ScreenshotOutput> = {
  id: "screenshot",
  name: "Take Screenshot",
  description: "Capture a screenshot of the page or element",
  category: "utility",
  version: "1.0.0",
  icon: "📸",
  color: "#EC4899",

  inputs: [
    {
      id: 'path',
      name: 'File Path',
      type: 'string',
      description: 'Path to save screenshot (default: screenshots/screenshot-{timestamp}.png)'
    },
    {
      id: 'fullPage',
      name: 'Full Page',
      type: 'boolean',
      description: 'Capture full scrollable page (default: false)'
    },
    {
      id: 'selector',
      name: 'Element Selector',
      type: 'string',
      description: 'CSS selector to capture specific element only'
    },
    {
      id: 'type',
      name: 'Image Type',
      type: 'string',
      description: 'Image format: png or jpeg (default: png)'
    },
    {
      id: 'quality',
      name: 'Quality',
      type: 'number',
      description: 'Image quality 0-100 (only for jpeg, default: 80)'
    }
  ],

  outputs: [
    {
      id: 'output',
      name: 'Output',
      type: 'object',
      description: 'Screenshot result with file path and status'
    }
  ],

  async init(ctx: NodeContext<ScreenshotInput, ScreenshotOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }

    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<ScreenshotInput, ScreenshotOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    try {
      // Generate default path if not provided
      const screenshotPath = ctx.input.path ||
        path.join(process.cwd(), 'screenshots', `screenshot-${Date.now()}.${ctx.input.type || 'png'}`)

      // Ensure directory exists
      const dir = path.dirname(screenshotPath)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }

      ctx.update({ message: 'Taking screenshot...' })

      const options: any = {
        path: screenshotPath,
        type: ctx.input.type || 'png',
        fullPage: ctx.input.fullPage || false,
      }

      if (ctx.input.type === 'jpeg' && ctx.input.quality) {
        options.quality = ctx.input.quality
      }

      if (ctx.input.selector) {
        // Screenshot specific element
        ctx.update({ message: `Taking screenshot of element: ${ctx.input.selector}` })
        const element = await page.locator(ctx.input.selector).first()
        await element.screenshot(options)
      } else {
        // Screenshot entire page
        await page.screenshot(options)
      }

      // Update output with meaningful data for next node
      ctx.output = {
        message: `Screenshot saved: ${screenshotPath}`,
        path: screenshotPath,
        filepath: screenshotPath,
        error: false,
        type: ctx.input.type || 'png',
        fullPage: ctx.input.fullPage || false
      }
      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Screenshot failed: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<ScreenshotInput, ScreenshotOutput>, error: Error) {
    ctx.update({ message: `Screenshot failed: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

