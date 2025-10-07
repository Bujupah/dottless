import { NodePlugin, NodeContext } from "../types/node"
import * as fs from 'fs'
import * as path from 'path'

type PreviewInput = {
  filepath?: string
}

type PreviewOutput = {
  message?: string
  filepath?: string
  fileType?: string
  fileSize?: number
  preview?: string // Base64 encoded data or text content
  error?: boolean
}

export const PreviewNode: NodePlugin<PreviewInput, PreviewOutput> = {
  id: "preview",
  name: "Preview File",
  description: "Preview files (images, PDFs, text) from previous node output",
  category: "utility",
  version: "1.0.0",
  icon: "👁️",
  color: "#8B5CF6",

  inputs: [
    {
      id: 'filepath',
      name: 'File Path',
      type: 'string',
      description: 'Path to the file to preview (auto-detected from previous node)'
    }
  ],

  outputs: [],

  async init(ctx: NodeContext<PreviewInput, PreviewOutput>) {
    ctx.output.error = false
    return ctx
  },

  async run(ctx: NodeContext<PreviewInput, PreviewOutput>) {
    try {
      const filepath = ctx.input.filepath

      if (!filepath) {
        throw new Error("No filepath provided. Make sure a previous node outputs a filepath.")
      }

      ctx.update({ message: `Loading file: ${filepath}` })

      // Check if file exists
      if (!fs.existsSync(filepath)) {
        throw new Error(`File not found: ${filepath}`)
      }

      // Get file stats
      const stats = fs.statSync(filepath)
      const fileSize = stats.size
      const ext = path.extname(filepath).toLowerCase()

      // Determine file type
      let fileType = 'unknown'
      let preview = ''

      // Image files
      if (['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp', '.svg'].includes(ext)) {
        fileType = 'image'
        const buffer = fs.readFileSync(filepath)
        preview = `data:image/${ext.slice(1)};base64,${buffer.toString('base64')}`
        ctx.update({ message: `Image loaded: ${path.basename(filepath)}` })
      }
      // PDF files
      else if (ext === '.pdf') {
        fileType = 'pdf'
        const buffer = fs.readFileSync(filepath)
        preview = `data:application/pdf;base64,${buffer.toString('base64')}`
        ctx.update({ message: `PDF loaded: ${path.basename(filepath)}` })
      }
      // Text files
      else if (['.txt', '.log', '.md', '.json', '.xml', '.html', '.css', '.js', '.ts', '.csv'].includes(ext)) {
        fileType = 'text'
        preview = fs.readFileSync(filepath, 'utf-8')
        // Limit text preview to 10KB
        if (preview.length > 10000) {
          preview = preview.substring(0, 10000) + '\n\n... (truncated)'
        }
        ctx.update({ message: `Text file loaded: ${path.basename(filepath)}` })
      }
      // Video files
      else if (['.mp4', '.webm', '.ogg', '.mov', '.avi'].includes(ext)) {
        fileType = 'video'
        const buffer = fs.readFileSync(filepath)
        preview = `data:video/${ext.slice(1)};base64,${buffer.toString('base64')}`
        ctx.update({ message: `Video loaded: ${path.basename(filepath)}` })
      }
      // Audio files
      else if (['.mp3', '.wav', '.ogg', '.m4a'].includes(ext)) {
        fileType = 'audio'
        const buffer = fs.readFileSync(filepath)
        preview = `data:audio/${ext.slice(1)};base64,${buffer.toString('base64')}`
        ctx.update({ message: `Audio loaded: ${path.basename(filepath)}` })
      }
      else {
        fileType = 'binary'
        preview = `Binary file: ${path.basename(filepath)} (${fileSize} bytes)`
        ctx.update({ message: `Binary file detected: ${path.basename(filepath)}` })
      }

      // Update output with preview data (but no outputs since this is terminal)
      ctx.output = {
        message: `Preview loaded: ${path.basename(filepath)}`,
        filepath: filepath,
        fileType: fileType,
        fileSize: fileSize,
        preview: preview,
        error: false
      }

      // CRITICAL: Update state.data so the preview is available in the node card UI
      // This is stored in the node's state and will be displayed by NodeCard
      ctx.state.data = {
        filepath: filepath,
        fileType: fileType,
        fileSize: fileSize,
        preview: preview,
        error: false
      }

      ctx.update({
        message: `Preview loaded: ${path.basename(filepath)}`,
        data: ctx.state.data
      })

      return ctx
    } catch (error: any) {
      throw new Error(`Preview failed: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<PreviewInput, PreviewOutput>, error: Error) {
    ctx.update({ message: `Preview failed: ${error.message}` })
    ctx.output.error = true
    ctx.output.message = `Error: ${error.message}`
    return ctx
  },
}

