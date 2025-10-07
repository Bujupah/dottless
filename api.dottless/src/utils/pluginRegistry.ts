import { NodePlugin } from '../types/node'
import { plugins } from '../plugins'

/**
 * Automatically register all plugins from the plugins folder
 * This creates a registry where the key is the plugin ID and value is the plugin
 */
export function createPluginRegistry(): Record<string, NodePlugin> {
  const registry: Record<string, NodePlugin> = {}

  console.log(`🔌 Registering ${plugins.length} plugins...`)

  for (const plugin of plugins) {
    if (plugin && plugin.id) {
      registry[plugin.id] = plugin
      console.log(`  ✅ Registered: ${plugin.name} (${plugin.id})`)
    } else {
      console.warn(`  ⚠️  Skipped invalid plugin:`, plugin)
    }
  }

  console.log(`🎉 Successfully registered ${Object.keys(registry).length} plugins`)
  return registry
}

/**
 * Get plugin by ID
 */
export function getPlugin(id: string): NodePlugin | undefined {
  return nodeRegistry[id]
}

/**
 * Get all registered plugins
 */
export function getAllPlugins(): NodePlugin[] {
  return Object.values(nodeRegistry)
}

/**
 * Check if a plugin exists
 */
export function hasPlugin(id: string): boolean {
  return id in nodeRegistry
}

// Create the registry on module load
export const nodeRegistry = createPluginRegistry()
