import React, { memo, useState } from 'react'
import { Handle, Position, type NodeProps } from 'reactflow'
import { Button } from '../ui/button'
import { Settings, Maximize2, X } from 'lucide-react'
import { type NodePlugin } from '../../types/node'
import { Dialog, DialogContent } from '../ui/dialog'

interface NodeData {
  plugin: NodePlugin
  inputs: Record<string, any>
  outputs: Record<string, any>
  state: {
    id: string
    status: 'idle' | 'running' | 'success' | 'error'
    message?: string
    data?: any
    error?: string
    timestamp: Date
  }
  onConfigure?: () => void
}

const NodeCard: React.FC<NodeProps<NodeData>> = ({ data, selected }) => {
  const { plugin, state } = data
  const [isExpanded, setIsExpanded] = useState(false)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-500'
      case 'error':
        return 'bg-red-500'
      case 'running':
        return 'bg-yellow-500 animate-pulse'
      default:
        return 'bg-gray-300'
    }
  }

  const hasMultipleOutputs = plugin.outputs && plugin.outputs.length > 1;
  const isPreviewNode = plugin.id === 'preview';
  const isAssertNode = plugin.id === 'assert';
  const isTextPreviewNode = plugin.id === 'text-preview';

  return (
    <div className={`relative bg-white border-2 rounded-lg shadow-sm ${(isPreviewNode || isTextPreviewNode) ? 'min-w-[280px] max-w-[320px]' : 'min-w-[180px] max-w-[200px]'
      } ${selected ? 'border-blue-500 shadow-md' : 'border-gray-200'}`}>
      {/* Input Handles */}
      <Handle
        type="target"
        position={Position.Left}
        id="input"
        style={{
          top: '50%',
          background: '#3B82F6',
          width: '8px',
          height: '8px',
        }}
      />

      {/* Output Handles */}
      {plugin.outputs && plugin.outputs.length > 0 && (
        <>
          {hasMultipleOutputs ? (
            plugin.outputs.map((output, index) => (
              <div key={output.id} className="absolute right-[-18px]" style={{ top: `${(100 / (plugin.outputs.length + 1)) * (index + 1)}%` }}>
                <div className="text-[8px] text-gray-500 absolute right-[10px] top-[-10px] w-max">{output.name}</div>
                <Handle
                  type="source"
                  position={Position.Right}
                  id={output.id}
                  style={{
                    background: output.id === 'true' ? '#10B981' : '#EF4444',
                    position: 'relative',
                    right: 0,
                    top: 0,
                    width: '8px',
                    height: '8px',
                  }}
                />
              </div>
            ))
          ) : (
            <Handle
              type="source"
              position={Position.Right}
              id="output"
              style={{
                top: '50%',
                background: '#10B981',
                width: '8px',
                height: '8px',
              }}
            />
          )}
        </>
      )}


      {/* Header */}
      <div className="p-3 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm">{plugin.icon}</span>
            <span className="text-sm font-medium text-gray-900 truncate">{plugin.name}</span>
          </div>
          <div className={`w-2 h-2 rounded-full ${getStatusColor(state.status)}`} />
        </div>
        <p className="text-xs text-gray-500 mt-1 truncate">{plugin.description}</p>
      </div>

      {/* Content */}
      <div className="p-3">
        {/* Status message */}
        {state.message && (
          <div className="text-xs text-gray-600 bg-gray-50 rounded px-2 py-1 mb-2">
            {state.message}
          </div>
        )}

        {/* Assertion Result Display */}
        {isAssertNode && state.data && state.data.assertionName && (
          <div className={`mb-2 p-3 rounded border-2 ${state.data.passed
            ? 'bg-green-50 border-green-500'
            : state.data.error
              ? 'bg-red-50 border-red-500'
              : 'bg-gray-50 border-gray-300'
            }`}>
            <div className="flex items-start gap-2 mb-2">
              <span className="text-lg">
                {state.data.passed ? '✅' : '❌'}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-900 break-words">
                  {state.data.assertionName}
                </p>
                <p className="text-xs text-gray-600 mt-0.5">
                  Type: {state.data.type}
                </p>
              </div>
            </div>

            {state.data.expectedValue !== undefined && (
              <div className="space-y-1 text-xs">
                <div className="flex items-start gap-1">
                  <span className="text-gray-500 shrink-0">Expected:</span>
                  <span className="text-gray-900 font-mono break-all">{String(state.data.expectedValue)}</span>
                </div>
                {state.data.actualValue !== undefined && (
                  <div className="flex items-start gap-1">
                    <span className="text-gray-500 shrink-0">Actual:</span>
                    <span className={`font-mono break-all ${state.data.passed ? 'text-green-700' : 'text-red-700'
                      }`}>
                      {String(state.data.actualValue)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Text Preview Node */}
        {isTextPreviewNode && (
          <div className="mb-2">
            {state.data?.text !== undefined ? (
              <div className="relative group">
                <div
                  className="max-h-48 overflow-auto border rounded bg-gray-50 cursor-pointer hover:border-blue-400 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsExpanded(true)
                  }}
                >
                  <div className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-gray-900">{state.data.title || 'Text Content'}</p>
                      <div className="text-xs text-gray-500">
                        {state.data.lines} lines · {state.data.length} chars
                      </div>
                    </div>
                    <pre className="text-xs overflow-auto max-h-32 whitespace-pre-wrap font-mono bg-white p-2 rounded border">
                      {String(state.data.text).substring(0, 500)}{state.data.text.length > 500 ? '...' : ''}
                    </pre>
                  </div>
                </div>

                {/* Expand button overlay */}
                <button
                  className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsExpanded(true)
                  }}
                  title="Expand preview"
                >
                  <Maximize2 className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 bg-gray-50 flex flex-col items-center justify-center min-h-[120px]">
                <svg
                  className="w-12 h-12 text-gray-400 mb-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <p className="text-xs text-gray-500 text-center font-medium">Text Preview</p>
                <p className="text-xs text-gray-400 text-center mt-1">
                  Run flow to display text
                </p>
              </div>
            )}
          </div>
        )}

        {/* Preview for Preview Node */}
        {isPreviewNode && (
          <div className="mb-2">
            {state.data?.preview ? (
              <div className="relative group">
                <div
                  className="max-h-48 overflow-auto border rounded bg-gray-50 cursor-pointer hover:border-blue-400 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsExpanded(true)
                  }}
                >
                  {state.data.fileType === 'image' && (
                    <img
                      src={state.data.preview}
                      alt="Preview"
                      className="w-full h-auto rounded"
                    />
                  )}
                  {state.data.fileType === 'pdf' && (
                    <iframe
                      src={state.data.preview}
                      className="w-full h-48 pointer-events-none"
                      title="PDF Preview"
                    />
                  )}
                  {state.data.fileType === 'text' && (
                    <pre className="text-xs p-2 overflow-auto max-h-48 whitespace-pre-wrap font-mono bg-white">
                      {state.data.preview}
                    </pre>
                  )}
                  {state.data.fileType === 'video' && (
                    <video
                      src={state.data.preview}
                      controls
                      className="w-full h-auto"
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                  {state.data.fileType === 'audio' && (
                    <audio
                      src={state.data.preview}
                      controls
                      className="w-full"
                      onClick={(e) => e.stopPropagation()}
                    />
                  )}
                  {state.data.fileType === 'binary' && (
                    <div className="text-xs p-2 text-gray-500 italic">
                      {state.data.preview}
                    </div>
                  )}
                </div>

                {/* Expand button overlay */}
                <button
                  className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsExpanded(true)
                  }}
                  title="Expand preview"
                >
                  <Maximize2 className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 bg-gray-50 flex flex-col items-center justify-center min-h-[120px]">
                <svg
                  className="w-12 h-12 text-gray-400 mb-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <p className="text-xs text-gray-500 text-center font-medium">Preview Area</p>
                <p className="text-xs text-gray-400 text-center mt-1">
                  Run flow to display files
                </p>
              </div>
            )}
          </div>
        )}

        {/* Configuration button */}
        <Button
          size="sm"
          variant="outline"
          className="w-full text-xs h-7"
          onClick={(e) => {
            e.stopPropagation()
            if (data.onConfigure) {
              data.onConfigure()
            }
          }}
        >
          <Settings className="h-3 w-3 mr-1" />
          Configure
        </Button>
      </div>

      {/* Expanded Text Preview Dialog */}
      {isTextPreviewNode && state.data?.text !== undefined && (
        <Dialog open={isExpanded} onOpenChange={setIsExpanded}>
          <DialogContent className="max-w-[90vw] max-h-[90vh] overflow-auto p-0">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-background border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg">{state.data.title || 'Text Preview'}</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {state.data.lines} lines · {state.data.length} characters
                </p>
              </div>
              <button
                onClick={() => setIsExpanded(false)}
                className="p-2 hover:bg-muted rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <pre className="text-sm p-4 overflow-auto whitespace-pre-wrap font-mono bg-gray-50 rounded border max-h-[75vh]">
                {state.data.text}
              </pre>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Expanded Preview Dialog */}
      {isPreviewNode && state.data?.preview && (
        <Dialog open={isExpanded} onOpenChange={setIsExpanded}>
          <DialogContent className="max-w-[90vw] max-h-[90vh] overflow-auto p-0">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-background border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg">File Preview</h3>
                <p className="text-sm text-muted-foreground">{state.data.filepath}</p>
                {state.data.fileSize && (
                  <p className="text-xs text-muted-foreground">
                    {state.data.fileType} · {(state.data.fileSize / 1024).toFixed(2)} KB
                  </p>
                )}
              </div>
              <button
                onClick={() => setIsExpanded(false)}
                className="p-2 hover:bg-muted rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {state.data.fileType === 'image' && (
                <img
                  src={state.data.preview}
                  alt="Preview"
                  className="w-full h-auto max-w-full rounded shadow-lg"
                />
              )}
              {state.data.fileType === 'pdf' && (
                <iframe
                  src={state.data.preview}
                  className="w-full h-[80vh] rounded border"
                  title="PDF Preview"
                />
              )}
              {state.data.fileType === 'text' && (
                <pre className="text-sm p-4 overflow-auto whitespace-pre-wrap font-mono bg-gray-50 rounded border max-h-[80vh]">
                  {state.data.preview}
                </pre>
              )}
              {state.data.fileType === 'video' && (
                <video
                  src={state.data.preview}
                  controls
                  className="w-full h-auto max-w-full rounded shadow-lg"
                  autoPlay
                />
              )}
              {state.data.fileType === 'audio' && (
                <div className="flex flex-col items-center justify-center py-12">
                  <audio
                    src={state.data.preview}
                    controls
                    className="w-full max-w-md"
                    autoPlay
                  />
                  <p className="text-sm text-muted-foreground mt-4">
                    {state.data.filepath?.split(/[\\/]/).pop() || 'Audio file'}
                  </p>
                </div>
              )}
              {state.data.fileType === 'binary' && (
                <div className="text-center py-12">
                  <p className="text-lg text-gray-500">{state.data.preview}</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

export default memo(NodeCard)