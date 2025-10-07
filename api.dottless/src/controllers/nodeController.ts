import { FastifyInstance } from 'fastify'
import { NodePlugin, NodeContext } from '../types/node'
import { createNodeContext } from '../utils/contextHelper'
import { pluginLoader } from '../utils/dynamicPluginLoader'

export async function nodeRoutes(fastify: FastifyInstance) {
  // Initialize plugin loader if not already done
  await pluginLoader.initialize()

  // Get all available nodes
  fastify.get('/api/nodes', async (request, reply) => {
    const nodes = pluginLoader.getAllPlugins().map(node => ({
      id: node.id,
      name: node.name,
      category: node.category,
      description: node.description,
      version: node.version,
      icon: node.icon,
      color: node.color,
      inputs: node.inputs,
      outputs: node.outputs
    }))

    return { nodes }
  })

  // Run a single node
  fastify.post('/api/node/run', async (request, reply) => {
    try {
      const { nodeId, inputs } = request.body as { nodeId: string; inputs: Record<string, any> }

      const nodePlugin = pluginLoader.getPlugin(nodeId)
      if (!nodePlugin) {
        return reply.code(404).send({ error: `Node plugin not found: ${nodeId}` })
      }

      // Create node context using the new structure
      const context = createNodeContext(nodeId, inputs)

      // Initialize and run the node
      await nodePlugin.init(context)
      const result = await nodePlugin.run(context)

      return {
        success: true,
        context: {
          id: result.id,
          nodeId: result.nodeId,
          input: result.input,
          output: result.output,
          state: result.state
        }
      }
    } catch (error) {
      fastify.log.error(`Error running node: ${error}`)
      return reply.code(500).send({
        error: 'Failed to run node',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })

  // Save node configuration
  fastify.post('/api/node/save', async (request, reply) => {
    try {
      const { nodeId, configuration } = request.body as {
        nodeId: string;
        configuration: Record<string, any>
      }

      // In a real implementation, this would save to database
      // For now, just return success
      return {
        success: true,
        message: 'Node configuration saved',
        nodeId,
        configuration
      }
    } catch (error) {
      fastify.log.error(`Error saving node: ${error}`)
      return reply.code(500).send({
        error: 'Failed to save node configuration',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })
}
