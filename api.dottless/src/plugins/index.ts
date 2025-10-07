import { GoToNode } from './go-to.node'
import { ClickNode } from './click.node'
import { FillInputNode } from './fill-input.node'
import { WaitNode } from './wait.node'
import { ScreenshotNode } from './screenshot.node'
import { ExtractTextNode } from './extract-text.node'
import { AssertNode } from './assert.node'
import { HoverNode } from './hover.node'
import { SelectNode } from './select.node'
import { ScrollNode } from './scroll.node'
import { CheckNode } from './check.node'
import { PressKeyNode } from './press-key.node'
import { GetURLNode } from './get-url.node'
import { ExecuteScriptNode } from './execute-script.node'
import { ApiRequestNode } from './api-request.node'
import { ConditionNode } from './condition.node'
import { PreviewNode } from './preview.node'
import { TextPreviewNode } from './text-preview.node'

// Export all available plugins
export const plugins = [
  GoToNode,
  ClickNode,
  FillInputNode,
  WaitNode,
  ScreenshotNode,
  ExtractTextNode,
  AssertNode,
  HoverNode,
  SelectNode,
  ScrollNode,
  CheckNode,
  PressKeyNode,
  GetURLNode,
  ExecuteScriptNode,
  ApiRequestNode,
  ConditionNode,
  PreviewNode,
  TextPreviewNode
]

// Auto-export all plugins for easy importing
export {
  GoToNode,
  ClickNode,
  FillInputNode,
  WaitNode,
  ScreenshotNode,
  ExtractTextNode,
  AssertNode,
  HoverNode,
  SelectNode,
  ScrollNode,
  CheckNode,
  PressKeyNode,
  GetURLNode,
  ExecuteScriptNode,
  ApiRequestNode,
  ConditionNode,
  PreviewNode,
  TextPreviewNode
}
