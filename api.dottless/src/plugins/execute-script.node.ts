import { NodePlugin, NodeContext } from "../types/node"

type ExecuteScriptInput = {
  script: string
  args?: any[]
}

type ExecuteScriptOutput = {
  result?: any
  error?: boolean
  message?: string
}

export const ExecuteScriptNode: NodePlugin<ExecuteScriptInput, ExecuteScriptOutput> = {
  id: "execute-script",
  name: "Execute Script",
  description: "Run custom JavaScript code in the browser context",
  category: "utility",
  version: "1.0.0",
  icon: "📜",
  color: "#EF4444",

  inputs: [
    {
      id: 'script',
      name: 'JavaScript Code',
      type: 'string',
      required: true,
      description: 'The JavaScript code to execute. Use "return" to output a value.'
    },
    {
      id: 'args',
      name: 'Arguments',
      type: 'array',
      description: 'An array of arguments to pass to the script.'
    }
  ],

  outputs: [
    {
      id: 'result',
      name: 'Result',
      type: 'any',
      description: 'The value returned from the script.'
    }
  ],

  async init(ctx: NodeContext<ExecuteScriptInput, ExecuteScriptOutput>) {
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. A page must be created by a navigation node first.")
    }
    return ctx
  },

  async run(ctx: NodeContext<ExecuteScriptInput, ExecuteScriptOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page found in the current context.")

    const { script, args = [] } = ctx.input

    try {
      ctx.update({ message: "Executing custom script..." })

      const result = await page.evaluate(
        ([script, args]) => {
          try {
            // eslint-disable-next-line no-new-func
            const func = new Function('args', String(script))
            return func(args)
          } catch (e: any) {
            return { __dottless_error__: e.message }
          }
        },
        [script, args]
      )

      if (result && result.__dottless_error__) {
        throw new Error(result.__dottless_error__)
      }

      ctx.output.result = result
      ctx.update({ message: `Script executed successfully.` })

      return ctx
    } catch (error: any) {
      throw new Error(`Script execution failed: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<ExecuteScriptInput, ExecuteScriptOutput>, error: Error) {
    ctx.output.error = true
    ctx.output.message = error.message
    return ctx
  },
}
