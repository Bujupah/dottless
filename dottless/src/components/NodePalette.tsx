import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { X } from 'lucide-react'
import { type NodePlugin } from '../types/node'

interface NodePaletteProps {
  availableNodes: NodePlugin[]
  onAddNode: (node: NodePlugin) => void
  onClose: () => void
}

export const NodePalette: React.FC<NodePaletteProps> = ({
  availableNodes,
  onAddNode,
  onClose,
}) => {
  const groupedNodes = availableNodes.reduce((acc, node) => {
    if (!acc[node.category]) {
      acc[node.category] = []
    }
    acc[node.category].push(node)
    return acc
  }, {} as Record<string, NodePlugin[]>)

  return (
    <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-4xl max-h-[80vh] overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Add Node</CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(groupedNodes).map(([category, nodes]) => (
              <div key={category} className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  {category}
                </h3>
                <div className="space-y-2">
                  {nodes.map((node) => (
                    <Card
                      key={node.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => onAddNode(node)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="text-2xl">{node.icon}</div>
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{node.name}</h4>
                            <p className="text-xs text-muted-foreground">
                              {node.description}
                            </p>
                            <div className="flex gap-1 mt-2">
                              <Badge variant="outline" className="text-xs">
                                {node.version}
                              </Badge>
                              <Badge
                                variant="secondary"
                                className="text-xs"
                                style={{ backgroundColor: node.color + '20', color: node.color }}
                              >
                                {node.inputs.length} inputs
                              </Badge>
                              <Badge
                                variant="secondary"
                                className="text-xs"
                                style={{ backgroundColor: node.color + '20', color: node.color }}
                              >
                                {node.outputs.length} outputs
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
