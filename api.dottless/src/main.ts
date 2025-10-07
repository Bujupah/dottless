import Fastify from 'fastify'
import cors from '@fastify/cors'
import { PrismaClient } from '@prisma/client'
import { nodeRoutes } from './controllers/nodeController'
import { flowRoutes } from './controllers/flowController'
import { sseRoutes } from './controllers/sseController'
import { pluginLoader } from './utils/dynamicPluginLoader'
import { errorHandler, notFoundHandler } from './middleware/errorHandler'

// Initialize Prisma Client
const prisma = new PrismaClient()

// Create Fastify instance
export const fastify = Fastify({
  logger: {
    level: 'info',
    transport: {
      target: 'pino-pretty',
      options: {
        singleLine: true,
        colorize: true
      }
    }
  }
})

// Register error handler
fastify.setErrorHandler(errorHandler)
fastify.setNotFoundHandler(notFoundHandler)

// Register CORS plugin
fastify.register(cors, {
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5174'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  exposedHeaders: ['Content-Length', 'Content-Type'],
  preflightContinue: false,
  optionsSuccessStatus: 204
})

// Register API routes
fastify.register(nodeRoutes)
fastify.register(flowRoutes)
fastify.register(sseRoutes)

// Health check endpoint
fastify.get('/api/health', async (request, reply) => {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`

    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: 'connected',
      version: process.env.npm_package_version || '1.0.0'
    }
  } catch (error) {
    reply.code(503)
    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
})

// Root endpoint
fastify.get('/', async (request, reply) => {
  return {
    message: 'Dottless API Server',
    version: process.env.npm_package_version || '1.0.0',
    endpoints: {
      health: '/api/health'
    }
  }
})

// Graceful shutdown
let isShuttingDown = false

const gracefulShutdown = async (signal: string) => {
  if (isShuttingDown) {
    fastify.log.warn('Shutdown already in progress, forcing exit...')
    process.exit(1)
  }

  isShuttingDown = true
  fastify.log.info(`Received ${signal}, shutting down gracefully...`)

  // Set a timeout to force exit if graceful shutdown takes too long
  const forceExitTimeout = setTimeout(() => {
    fastify.log.error('Graceful shutdown timeout, forcing exit...')
    process.exit(1)
  }, 10000) // 10 seconds timeout

  try {
    // Close the server first
    await fastify.close()
    fastify.log.info('Server closed')

    // Then disconnect from database
    await prisma.$disconnect()
    fastify.log.info('Database disconnected')

    clearTimeout(forceExitTimeout)
    process.exit(0)
  } catch (error: any) {
    fastify.log.error('Error during shutdown:', error)
    clearTimeout(forceExitTimeout)
    process.exit(1)
  }
}

// Handle shutdown signals
process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM').catch(() => process.exit(1))
})

process.on('SIGINT', () => {
  gracefulShutdown('SIGINT').catch(() => process.exit(1))
})

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  fastify.log.error(`Uncaught Exception: ${error}`)
  gracefulShutdown('UNCAUGHT_EXCEPTION').catch(() => process.exit(1))
})

process.on('unhandledRejection', (reason, promise: Promise<any>) => {
  fastify.log.error(`Unhandled Rejection at: ${promise} reason: ${reason}`)
  gracefulShutdown('UNHANDLED_REJECTION').catch(() => process.exit(1))
})

// Start the server
const start = async () => {
  try {
    // Initialize plugin loader on startup
    fastify.log.info('Initializing plugin system...')
    await pluginLoader.initialize()
    fastify.log.info(`Plugin system initialized with ${pluginLoader.getPluginCount()} plugins`)

    const port = parseInt(process.env.PORT || '3001')
    const host = process.env.HOST || '0.0.0.0'

    await fastify.listen({ port, host })
    fastify.log.info(`Health check available at http://${host}:${port}/api/health`)
  } catch (error) {
    fastify.log.error(error)
    process.exit(1)
  }
}

start()
