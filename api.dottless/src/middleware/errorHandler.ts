import { FastifyError, FastifyReply, FastifyRequest } from 'fastify'

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public isOperational = true
  ) {
    super(message)
    Object.setPrototypeOf(this, AppError.prototype)
  }
}

export async function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
) {
  const statusCode = error.statusCode || 500
  const message = error.message || 'Internal Server Error'

  // Log error
  request.log.error({
    err: error,
    req: {
      method: request.method,
      url: request.url,
      headers: request.headers
    }
  })

  // Send error response
  return reply.status(statusCode).send({
    success: false,
    error: {
      message,
      statusCode,
      ...(process.env.NODE_ENV === 'development' && {
        stack: error.stack,
        details: error
      })
    }
  })
}

export function notFoundHandler(request: FastifyRequest, reply: FastifyReply) {
  return reply.status(404).send({
    success: false,
    error: {
      message: `Route ${request.method}:${request.url} not found`,
      statusCode: 404
    }
  })
}

