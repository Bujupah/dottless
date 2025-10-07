import type { NodePlugin } from '../types/node'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

interface Flow {
  id: string
  name: string
  description?: string
  nodes: any[]
  edges: any[]
  isActive: boolean
  createdAt: string
  updatedAt: string
  userId: string
}

interface Execution {
  id: string
  flowId: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  startTime: string
  endTime?: string
  duration?: number
  error?: string
  logs?: any
  nodeResults?: any
  createdAt: string
}

class ApiService {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Request failed' }))
      throw new Error(error.message || `HTTP ${response.status}`)
    }

    return response.json()
  }

  // Node APIs
  async getNodes(): Promise<{ nodes: NodePlugin[] }> {
    return this.request('/api/nodes')
  }

  async runNode(nodeId: string, inputs: Record<string, any>): Promise<any> {
    return this.request('/api/node/run', {
      method: 'POST',
      body: JSON.stringify({ nodeId, inputs }),
    })
  }

  // Flow APIs
  async getFlows(): Promise<{ flows: Flow[] }> {
    return this.request('/api/flows')
  }

  async getFlow(id: string): Promise<{ flow: Flow }> {
    return this.request(`/api/flows/${id}`)
  }

  async createFlow(data: {
    name: string
    description?: string
    nodes: any[]
    edges: any[]
  }): Promise<{ flow: Flow }> {
    return this.request('/api/flows', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateFlow(
    id: string,
    data: {
      name?: string
      description?: string
      nodes?: any[]
      edges?: any[]
      isActive?: boolean
    }
  ): Promise<{ flow: Flow }> {
    return this.request(`/api/flows/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteFlow(id: string): Promise<{ success: boolean }> {
    return this.request(`/api/flows/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({}),
    })
  }

  async executeFlow(id: string): Promise<{
    success: boolean
    executionId: string
    message: string
  }> {
    return this.request(`/api/flows/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
  }

  // Execution APIs
  async getExecution(id: string): Promise<{ execution: Execution }> {
    return this.request(`/api/executions/${id}`)
  }

  async getFlowExecutions(flowId: string): Promise<{ executions: Execution[] }> {
    return this.request(`/api/flows/${flowId}/executions`)
  }

  // Health check
  async healthCheck(): Promise<{ status: string; database: string }> {
    return this.request('/api/health')
  }
}

export const apiService = new ApiService()
export type { Flow, Execution }

