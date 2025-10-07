import { NodePlugin, NodeContext } from "../types/node"

type TextPreviewInput = {
  text?: string
  title?: string
}

type TextPreviewOutput = {
  message?: string
  error?: boolean
}

export const TextPreviewNode: NodePlugin<TextPreviewInput, TextPreviewOutput> = {
  id: "text-preview",
  name: "Text Preview",
  description: "Display text content from previous node output",
  category: "utility",
  version: "1.0.0",
  icon: "📝",
  color: "#6366F1",

  inputs: [
    {
      id: 'text',
      name: 'Text Content',
      type: 'string',
      description: 'Text to display (auto-detected from previous node)'
    },
    {
      id: 'title',
      name: 'Preview Title',
      type: 'string',
      description: 'Optional title for the preview (e.g., "Extracted Data")'
    }
  ],

  outputs: [],

  async init(ctx: NodeContext<TextPreviewInput, TextPreviewOutput>) {
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<TextPreviewInput, TextPreviewOutput>) {
    try {
      const text = ctx.input.text
      const title = ctx.input.title || 'Text Content'

      if (!text && text !== '') {
        throw new Error("No text provided. Make sure a previous node outputs text data.")
      }

      ctx.update({ message: `Displaying text: ${title}` })

      // Store text preview data in state for display
      ctx.state.data = {
        text: text,
        title: title,
        length: String(text).length,
        lines: String(text).split('\n').length
      }

      ctx.update({
        message: `Preview ready: ${title}`,
        data: ctx.state.data
      })

      ctx.output = {
        message: `Text preview loaded: ${title}`,
        error: false
      }

      return ctx
    } catch (error: any) {
      throw new Error(`Text preview failed: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<TextPreviewInput, TextPreviewOutput>, error: Error) {
    ctx.update({ message: `Text preview failed: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

