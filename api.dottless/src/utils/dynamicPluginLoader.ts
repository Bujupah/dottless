import { fastify } from '../main'
import { plugins } from '../plugins'
import { NodePlugin } from '../types/node'

/**
 * Dynamic plugin loader that automatically discovers and registers plugins
 * This approach allows for easy addition of new plugins without manual registration
 */
export class DynamicPluginLoader {
  private static instance: DynamicPluginLoader
  private plugins: Record<string, NodePlugin> = {}
  private initialized = false

  private constructor() { }

  static getInstance(): DynamicPluginLoader {
    if (!DynamicPluginLoader.instance) {
      DynamicPluginLoader.instance = new DynamicPluginLoader()
    }
    return DynamicPluginLoader.instance
  }

  /**
   * Initialize the plugin loader and register all available plugins
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return
    }

    fastify.log.info('Initializing Dynamic Plugin Loader...')

    // Register all plugins from the plugins index
    for (const plugin of plugins) {
      this.registerPlugin(plugin)
    }

    this.initialized = true
    fastify.log.info(`Plugin loader initialized with ${Object.keys(this.plugins).length} plugins`)
  }

  /**
   * Register a single plugin
   */
  private registerPlugin(plugin: NodePlugin): void {
    if (!plugin || !plugin.id) {
      fastify.log.warn(`-  Skipped invalid plugin: ${plugin}`)
      return
    }

    if (this.plugins[plugin.id]) {
      fastify.log.warn(`-  Plugin with ID '${plugin.id}' already exists, overwriting...`)
    }

    this.plugins[plugin.id] = plugin
    fastify.log.info(`  - Registered: ${plugin.name} (${plugin.id})`)
  }

  /**
   * Get all registered plugins
   */
  getAllPlugins(): NodePlugin[] {
    return Object.values(this.plugins)
  }

  /**
   * Get plugin by ID
   */
  getPlugin(id: string): NodePlugin | undefined {
    return this.plugins[id]
  }

  /**
   * Get plugin registry
   */
  getRegistry(): Record<string, NodePlugin> {
    return { ...this.plugins }
  }

  /**
   * Check if plugin exists
   */
  hasPlugin(id: string): boolean {
    return id in this.plugins
  }

  /**
   * Get plugin count
   */
  getPluginCount(): number {
    return Object.keys(this.plugins).length
  }

  /**
   * List all plugin IDs
   */
  getPluginIds(): string[] {
    return Object.keys(this.plugins)
  }
}

// Export singleton instance
export const pluginLoader = DynamicPluginLoader.getInstance()
