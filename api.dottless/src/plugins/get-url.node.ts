import { NodePlugin, NodeContext } from "../types/node"

type GetURLInput = {
  // No inputs needed
}

type GetURLOutput = {
  message?: string
  url?: string
  title?: string
  error?: boolean
}

export const GetURLNode: NodePlugin<GetURLInput, GetURLOutput> = {
  id: "get-url",
  name: "Get Current URL",
  description: "Get the current page URL and title",
  category: "extraction",
  version: "1.0.0",
  icon: "🔗",
  color: "#3B82F6",

  inputs: [],

  outputs: [
    {
      id: 'message',
      name: 'Message',
      type: 'string',
      description: 'Status message'
    },
    {
      id: 'url',
      name: 'URL',
      type: 'string',
      description: 'Current page URL'
    },
    {
      id: 'title',
      name: 'Title',
      type: 'string',
      description: 'Current page title'
    }
  ],

  async init(ctx: NodeContext<GetURLInput, GetURLOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }

    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<GetURLInput, GetURLOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    try {
      ctx.update({ message: 'Getting current URL and title...' })

      const url = page.url()
      const title = await page.title()

      ctx.output.url = url
      ctx.output.title = title
      ctx.output.message = `Current page: ${title} (${url})`
      ctx.update({ message: ctx.output.message })

      return ctx
    } catch (error: any) {
      throw new Error(`Failed to get URL: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<GetURLInput, GetURLOutput>, error: Error) {
    ctx.update({ message: `Failed to get URL: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

