import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Textarea } from './ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { type NodePlugin } from '../types/node'

interface NodeConfigDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  nodePlugin: NodePlugin | null
  nodeData: Record<string, any>
  onSave: (config: Record<string, any>) => void
}

export const NodeConfigDialog: React.FC<NodeConfigDialogProps> = ({
  open,
  onOpenChange,
  nodePlugin,
  nodeData,
  onSave,
}) => {
  const [config, setConfig] = useState<Record<string, any>>(nodeData)

  // Update config when nodeData changes
  React.useEffect(() => {
    setConfig(nodeData)
  }, [nodeData, open])

  if (!nodePlugin) return null

  const handleSave = () => {
    onSave(config)
  }

  const renderInput = (input: any) => {
    const value = config[input.id] ?? input.defaultValue ?? ''

    switch (input.type) {
      case 'string':
        if (input.name.toLowerCase().includes('description') || input.name.toLowerCase().includes('message')) {
          return (
            <Textarea
              value={value}
              onChange={(e) => setConfig(prev => ({ ...prev, [input.id]: e.target.value }))}
              placeholder={input.description}
              rows={3}
            />
          )
        }
        return (
          <Input
            value={value}
            onChange={(e) => setConfig(prev => ({ ...prev, [input.id]: e.target.value }))}
            placeholder={input.description}
          />
        )

      case 'number':
        return (
          <Input
            type="number"
            value={value}
            onChange={(e) => setConfig(prev => ({ ...prev, [input.id]: Number(e.target.value) }))}
            placeholder={input.description}
          />
        )

      case 'boolean':
        return (
          <Select
            value={value.toString()}
            onValueChange={(value) => setConfig(prev => ({ ...prev, [input.id]: value === 'true' }))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">True</SelectItem>
              <SelectItem value="false">False</SelectItem>
            </SelectContent>
          </Select>
        )

      default:
        return (
          <Input
            value={value}
            onChange={(e) => setConfig(prev => ({ ...prev, [input.id]: e.target.value }))}
            placeholder={input.description}
          />
        )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{nodePlugin.icon}</span>
            Configure {nodePlugin.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-4">{nodePlugin.description}</p>
          </div>

          {nodePlugin.inputs.map((input) => (
            <div key={input.id} className="space-y-2">
              <Label htmlFor={input.id} className="text-sm font-medium">
                {input.name}
                {input.required && <span className="text-red-500 ml-1">*</span>}
              </Label>
              {renderInput(input)}
              {input.description && (
                <p className="text-xs text-muted-foreground">{input.description}</p>
              )}
            </div>
          ))}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              Save Configuration
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
