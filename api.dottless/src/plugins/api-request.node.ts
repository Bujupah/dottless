import { NodePlugin, NodeContext } from "../types/node"
import axios from 'axios'

type ApiRequestInput = {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  headers?: string // JSON string
  body?: string // JSON string
}

type ApiRequestOutput = {
  status?: number
  data?: any
  headers?: any
  error?: boolean
  message?: string
}

export const ApiRequestNode: NodePlugin<ApiRequestInput, ApiRequestOutput> = {
  id: "api-request",
  name: "API Request",
  description: "Make an HTTP request to an external API",
  category: "utility",
  version: "1.0.0",
  icon: "🌐",
  color: "#3B82F6",

  inputs: [
    { id: 'url', name: 'URL', type: 'string', required: true, description: 'The endpoint URL' },
    { id: 'method', name: 'Method', type: 'string', description: 'HTTP method (default: GET)' },
    { id: 'headers', name: 'Headers (JSON)', type: 'string', description: 'A JSON string of request headers' },
    { id: 'body', name: 'Body (JSON)', type: 'string', description: 'A JSON string for the request body' },
  ],

  outputs: [
    { id: 'status', name: 'Status Code', type: 'number', description: 'The HTTP status code of the response' },
    { id: 'data', name: 'Response Data', type: 'object', description: 'The data returned from the API' },
    { id: 'headers', name: 'Response Headers', type: 'object', description: 'The headers from the API response' },
  ],

  // This node does not need a browser context, so init is minimal
  async init(ctx: NodeContext<ApiRequestInput, ApiRequestOutput>) {
    return ctx
  },

  async run(ctx: NodeContext<ApiRequestInput, ApiRequestOutput>) {
    const { url, method = 'GET' } = ctx.input
    let headers, body

    try {
      headers = ctx.input.headers ? JSON.parse(ctx.input.headers) : {}
    } catch (e) {
      throw new Error("Invalid JSON in Headers field.")
    }

    try {
      body = ctx.input.body ? JSON.parse(ctx.input.body) : {}
    } catch (e) {
      throw new Error("Invalid JSON in Body field.")
    }

    try {
      ctx.update({ message: `Requesting ${method} ${url}...` })

      const response = await axios({
        method,
        url,
        headers,
        data: body,
        validateStatus: () => true // Handle all status codes without throwing errors
      })

      ctx.output.status = response.status
      ctx.output.data = response.data
      ctx.output.headers = response.headers
      ctx.update({ message: `Response: ${response.status}` })

      return ctx
    } catch (error: any) {
      throw new Error(`API request failed: ${error.message}`)
    }
  },
}
