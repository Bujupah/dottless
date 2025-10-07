import { Settings, Trash2 } from 'lucide-react'
import React from 'react'
import type { Node } from 'reactflow'
import type { NodePlugin } from '../types/node'
import { Button } from './ui/button'
import { Card } from './ui/card'

interface ContextMenuProps {
  x: number
  y: number
  node?: Node
  availableNodes: NodePlugin[]
  onAddNode: (nodePlugin: NodePlugin, position?: { x: number; y: number }) => void
  onDeleteNode: (nodeId: string) => void
  onConfigureNode: (nodeId: string) => void
  onClose: () => void
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  node,
  availableNodes,
  onAddNode,
  onDeleteNode,
  onConfigureNode,
}) => {
  const handleAddNode = (nodePlugin: NodePlugin) => {
    onAddNode(nodePlugin, { x: x - 200, y: y - 100 })
  }

  const handleDeleteNode = () => {
    if (node) {
      onDeleteNode(node.id)
    }
  }

  const handleConfigureNode = () => {
    if (node) {
      onConfigureNode(node.id)
    }
  }

  return (
    <div
      className="fixed z-50"
      style={{ left: x, top: y }}
      onClick={(e) => e.stopPropagation()}
    >
      <Card className="p-1 min-w-48">
        {node ? (
          // Node context menu
          <div className="space-y-1">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={handleConfigureNode}
            >
              <Settings className="h-3 w-3 mr-2" />
              Configure
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-destructive hover:text-destructive"
              onClick={handleDeleteNode}
            >
              <Trash2 className="h-3 w-3 mr-2" />
              Delete Node
            </Button>
          </div>
        ) : (
          // Pane context menu - add nodes
          <div className="space-y-1">
            <div className="px-2 py-1 text-xs font-medium text-muted-foreground">
              Add Node
            </div>
            {availableNodes.map((nodePlugin) => (
              <Button
                key={nodePlugin.id}
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                onClick={() => handleAddNode(nodePlugin)}
              >
                <span className="mr-2">{nodePlugin.icon}</span>
                {nodePlugin.name}
              </Button>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
