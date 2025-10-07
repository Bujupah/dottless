import { NodePlugin, NodeContext, NodeOutput } from "../types/node"

type Cookie = {
  name: string;
  value: string;
  url?: string;
  domain?: string;
  path?: string;
  expires?: number;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "Strict" | "Lax" | "None";
  partitionKey?: string;
};

// Input type
type GoToInput = {
  url?: string,
  waitUntil?: "networkidle" | "load" | "domcontentloaded" | "commit" | undefined
  timeout?: number
  referer?: string
  headers?: Record<string, string>
  cookies?: Cookie[]
}

// Output type
type GoToOutput = {
  message?: string
  url?: string
  currentUrl?: string
  title?: string
}

export const GoToNode: NodePlugin<GoToInput, GoToOutput> = {
  id: "go-to",
  name: "Go to URL",
  description: "Go to a URL",
  category: "navigation",
  inputs: [
    {
      id: 'url',
      name: 'URL',
      type: 'string',
      required: true,
    },
    {
      id: 'waitUntil',
      name: 'Wait Until',
      type: 'string',
      defaultValue: 'load',
      description: 'When to consider navigation successful'
    },
    {
      id: 'timeout',
      name: 'Timeout',
      type: 'number',
      defaultValue: 30000,
      description: 'Timeout in milliseconds'
    },
    {
      id: 'referer',
      name: 'Referer',
      type: 'string',
      description: 'The referer to use for the navigation'
    },
    {
      id: 'headers',
      name: 'Headers',
      type: 'object',
      description: 'The headers to use for the navigation'
    },
    {
      id: 'cookies',
      name: 'Cookies',
      type: 'object',
      description: 'The cookies to use for the navigation'
    }
  ],
  outputs: [
    {
      id: 'output',
      name: 'Output',
      type: 'object',
      description: 'Navigation result with URL, title, and status'
    }
  ],
  version: "1.0.0",
  icon: "🌐",
  color: "#3B82F6",
  async init(ctx: NodeContext<GoToInput, GoToOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")

    // Update shared state if needed
    if (ctx.state.pages && ctx.state.pageIndex !== undefined) {
      ctx.update({
        pages: ctx.state.pages,
        pageIndex: ctx.state.pageIndex
      })
    }

    ctx.state.status = 'idle'
    ctx.state.message = 'Initialized'
    return ctx
  },

  async run(ctx: NodeContext<GoToInput, GoToOutput>) {
    if (!ctx.state.context) throw new Error("Browser context required")

    if (ctx.input.headers) {
      ctx.update({ message: "Setting headers..." })
      await ctx.state.context.setExtraHTTPHeaders(ctx.input.headers)
    }

    if (ctx.input.cookies) {
      ctx.update({ message: "Setting cookies..." })
      await ctx.state.context.addCookies(ctx.input.cookies ?? [])
    }

    // Ensure we have pages array
    let pages = ctx.state.pages || []
    let pageIndex = ctx.state.pageIndex || 0

    if (pages.length === 0) {
      ctx.update({ message: "Creating new page..." })
      const page = await ctx.state.context.newPage()
      pages = [page]
      pageIndex = 0
      ctx.update({
        pages: pages,
        pageIndex: pageIndex
      })
    } else {
      ctx.update({ message: "Using existing page..." })
    }

    if (ctx.input.url) {
      try {
        const currentPage = pages[pageIndex]
        if (!currentPage) {
          throw new Error(`No page available at index ${pageIndex}`)
        }

        await currentPage.goto(ctx.input.url, {
          waitUntil: ctx.input.waitUntil,
          timeout: ctx.input.timeout,
          referer: ctx.input.referer
        })
        ctx.update({ message: `Navigated to ${ctx.input.url}` })
      } catch (error: any) {
        ctx.update({ message: `Navigation failed: ${error.message}` })
        throw error
      }
    }

    // Update output with meaningful data for next node
    ctx.output = {
      message: `Successfully navigated to ${ctx.input.url}`,
      url: ctx.input.url,
    }

    ctx.state.status = 'success'
    ctx.state.message = ctx.output.message
    return ctx
  },

  async error(ctx, error) {
    ctx.update({ message: `Failed to navigate to ${ctx.input.url}: ${error.message}` })

    ctx.state.error = error.message
    ctx.state.status = 'error'
    ctx.state.message = `Failed to navigate: ${error.message}`

    const currentPageIndex = ctx.state.pageIndex || 0
    const page = ctx.state.pages?.[currentPageIndex]
    if (page) {
      await page.close()
      ctx.update({ pageIndex: -1 })
    }
    return ctx
  },
}
