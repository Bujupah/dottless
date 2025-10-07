import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { executionEvents, NodeUpdateEvent } from '../services/executionEventEmitter'

export async function sseRoutes(fastify: FastifyInstance) {
  // SSE endpoint for real-time execution updates
  fastify.get<{ Params: { executionId: string } }>(
    '/api/executions/:executionId/stream',
    async (request: FastifyRequest<{ Params: { executionId: string } }>, reply: FastifyReply) => {
      const { executionId } = request.params

      // Set SSE headers
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': request.headers.origin || '*',
        'Access-Control-Allow-Credentials': 'true',
      })

      // Send initial connection message
      reply.raw.write(`data: ${JSON.stringify({ type: 'connected', executionId })}\n\n`)

      // Handle node updates
      const handleNodeUpdate = (event: NodeUpdateEvent) => {
        if (event.executionId === executionId) {
          reply.raw.write(`data: ${JSON.stringify({ type: 'nodeUpdate', ...event })}\n\n`)
        }
      }

      // Handle flow completion
      const handleFlowComplete = (event: any) => {
        if (event.executionId === executionId) {
          reply.raw.write(`data: ${JSON.stringify({ type: 'flowComplete', ...event })}\n\n`)
          // Close connection after flow completes
          setTimeout(() => {
            reply.raw.end()
          }, 1000)
        }
      }

      // Register event listeners
      executionEvents.on('nodeUpdate', handleNodeUpdate)
      executionEvents.on('flowComplete', handleFlowComplete)

      // Clean up on client disconnect
      request.raw.on('close', () => {
        executionEvents.off('nodeUpdate', handleNodeUpdate)
        executionEvents.off('flowComplete', handleFlowComplete)
        reply.raw.end()
      })
    }
  )
}

