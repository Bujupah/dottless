import { FastifyInstance } from 'fastify'
import { PrismaClient } from '@prisma/client'
import { FlowExecutor } from '../services/flowExecutor'

const prisma = new PrismaClient()

export async function flowRoutes(fastify: FastifyInstance) {
  // Get all flows for a user
  fastify.get('/api/flows', async (request, reply) => {
    try {
      // TODO: Get userId from auth token
      const userId = 'default-user' // Placeholder

      const flows = await prisma.flow.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
        include: {
          _count: {
            select: { executions: true }
          }
        }
      })

      return { flows }
    } catch (error) {
      fastify.log.error(`Error fetching flows: ${error}`)
      return reply.code(500).send({
        error: 'Failed to fetch flows',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })

  // Get a single flow by ID
  fastify.get<{ Params: { id: string } }>('/api/flows/:id', async (request, reply) => {
    try {
      const { id } = request.params

      const flow = await prisma.flow.findUnique({
        where: { id },
        include: {
          executions: {
            orderBy: { startTime: 'desc' },
            take: 10
          }
        }
      })

      if (!flow) {
        return reply.code(404).send({ error: 'Flow not found' })
      }

      return { flow }
    } catch (error) {
      fastify.log.error(`Error fetching flow: ${error}`)
      return reply.code(500).send({
        error: 'Failed to fetch flow',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })

  // Create a new flow
  fastify.post('/api/flows', async (request, reply) => {
    try {
      const { name, description, nodes, edges } = request.body as {
        name: string
        description?: string
        nodes: any[]
        edges: any[]
      }

      // TODO: Get userId from auth token
      const userId = 'default-user' // Placeholder

      // Create user if doesn't exist (for development)
      await prisma.user.upsert({
        where: { id: userId },
        update: {},
        create: {
          id: userId,
          email: 'default@example.com',
          name: 'Default User'
        }
      })

      const flow = await prisma.flow.create({
        data: {
          name,
          description,
          nodes,
          edges,
          userId
        }
      })

      return { flow }
    } catch (error) {
      fastify.log.error(`Error creating flow: ${error}`)
      return reply.code(500).send({
        error: 'Failed to create flow',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })

  // Update a flow
  fastify.put<{ Params: { id: string } }>('/api/flows/:id', async (request, reply) => {
    try {
      const { id } = request.params
      const { name, description, nodes, edges, isActive } = request.body as {
        name?: string
        description?: string
        nodes?: any[]
        edges?: any[]
        isActive?: boolean
      }

      const flow = await prisma.flow.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description !== undefined && { description }),
          ...(nodes && { nodes }),
          ...(edges && { edges }),
          ...(isActive !== undefined && { isActive })
        }
      })

      return { flow }
    } catch (error) {
      fastify.log.error(`Error updating flow: ${error}`)
      return reply.code(500).send({
        error: 'Failed to update flow',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })

  // Delete a flow
  fastify.delete<{ Params: { id: string } }>('/api/flows/:id', async (request, reply) => {
    try {
      const { id } = request.params

      await prisma.flow.delete({
        where: { id }
      })

      return { success: true }
    } catch (error) {
      fastify.log.error(`Error deleting flow: ${error}`)
      return reply.code(500).send({
        error: 'Failed to delete flow',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })

  // Execute a flow
  fastify.post<{ Params: { id: string } }>('/api/flows/:id/execute', async (request, reply) => {
    try {
      const { id } = request.params

      const flow = await prisma.flow.findUnique({
        where: { id }
      })

      if (!flow) {
        return reply.code(404).send({ error: 'Flow not found' })
      }

      // Create execution record
      const execution = await prisma.execution.create({
        data: {
          flowId: id,
          status: 'running',
          logs: []
        }
      })

      // Execute flow in background
      const executor = new FlowExecutor()

      executor.executeFlow(
        flow.nodes as any[],
        flow.edges as any[],
        execution.id, // Pass executionId for real-time events
        (nodeId, status, message) => {
          fastify.log.info(`Flow ${id} - Node ${nodeId}: ${status} - ${message}`)
        }
      ).then(async (result) => {
        // Update execution record
        await prisma.execution.update({
          where: { id: execution.id },
          data: {
            status: result.success ? 'completed' : 'failed',
            endTime: new Date(),
            duration: Date.now() - execution.startTime.getTime(),
            error: result.error,
            nodeResults: result.results as any
          }
        })
      }).catch(async (error) => {
        await prisma.execution.update({
          where: { id: execution.id },
          data: {
            status: 'failed',
            endTime: new Date(),
            duration: Date.now() - execution.startTime.getTime(),
            error: error.message
          }
        })
      })

      return {
        success: true,
        executionId: execution.id,
        message: 'Flow execution started'
      }
    } catch (error) {
      fastify.log.error(`Error executing flow: ${error}`)
      return reply.code(500).send({
        error: 'Failed to execute flow',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })

  // Get execution status
  fastify.get<{ Params: { id: string } }>('/api/executions/:id', async (request, reply) => {
    try {
      const { id } = request.params

      const execution = await prisma.execution.findUnique({
        where: { id }
      })

      if (!execution) {
        return reply.code(404).send({ error: 'Execution not found' })
      }

      return { execution }
    } catch (error) {
      fastify.log.error(`Error fetching execution: ${error}`)
      return reply.code(500).send({
        error: 'Failed to fetch execution',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })

  // Get all executions for a flow
  fastify.get<{ Params: { id: string } }>('/api/flows/:id/executions', async (request, reply) => {
    try {
      const { id } = request.params

      const executions = await prisma.execution.findMany({
        where: { flowId: id },
        orderBy: { startTime: 'desc' },
        take: 50
      })

      return { executions }
    } catch (error) {
      fastify.log.error(`Error fetching executions: ${error}`)
      return reply.code(500).send({
        error: 'Failed to fetch executions',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  })
}
