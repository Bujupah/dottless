import { useEffect, useRef, useState } from 'react'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

interface NodeUpdateEvent {
  type: 'nodeUpdate' | 'flowComplete' | 'connected'
  executionId?: string
  nodeId?: string
  status?: 'idle' | 'running' | 'success' | 'error'
  message?: string
  data?: any
  output?: any
  success?: boolean
  error?: string
  timestamp?: string
}

export const useExecutionStream = (executionId: string | null, onNodeUpdate?: (event: NodeUpdateEvent) => void, onComplete?: (success: boolean, error?: string) => void) => {
  const [isConnected, setIsConnected] = useState(false)
  const eventSourceRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!executionId) {
      return
    }

    console.log('[useExecutionStream] Connecting to SSE for execution:', executionId)

    // Create EventSource connection
    const eventSource = new EventSource(`${API_BASE_URL}/api/executions/${executionId}/stream`)
    eventSourceRef.current = eventSource

    eventSource.onopen = () => {
      console.log('[useExecutionStream] Connected to SSE')
      setIsConnected(true)
    }

    eventSource.onmessage = (event) => {
      try {
        const data: NodeUpdateEvent = JSON.parse(event.data)
        console.log('[useExecutionStream] Received event:', data)

        if (data.type === 'connected') {
          console.log('[useExecutionStream] Connection confirmed')
        } else if (data.type === 'nodeUpdate' && onNodeUpdate) {
          onNodeUpdate(data)
        } else if (data.type === 'flowComplete' && onComplete) {
          onComplete(data.success || false, data.error)
          // Close connection after completion
          setTimeout(() => {
            eventSource.close()
          }, 500)
        }
      } catch (error) {
        console.error('[useExecutionStream] Error parsing SSE message:', error)
      }
    }

    eventSource.onerror = (error) => {
      console.error('[useExecutionStream] SSE error:', error)
      setIsConnected(false)
      eventSource.close()
    }

    // Cleanup on unmount
    return () => {
      console.log('[useExecutionStream] Disconnecting from SSE')
      eventSource.close()
      setIsConnected(false)
    }
  }, [executionId, onNodeUpdate, onComplete])

  return { isConnected }
}

