import { NodePlugin, NodeContext } from "../types/node"

type AssertInput = {
  assertionName?: string
  type: 'text' | 'attribute' | 'visible' | 'exists' | 'count' | 'url' | 'title'
  selector?: string
  expectedValue?: string
  attribute?: string
  count?: number
  timeout?: number
}

type AssertOutput = {
  assertionName?: string
  message?: string
  passed?: boolean
  actualValue?: string | number | boolean
  expectedValue?: string | number | boolean
  error?: boolean
  // Pass through all data from previous node
  [key: string]: any
}

export const AssertNode: NodePlugin<AssertInput, AssertOutput> = {
  id: "assert",
  name: "Assert/Verify",
  description: "Verify page state matches expectations",
  category: "validation",
  version: "1.0.0",
  icon: "✅",
  color: "#059669",

  inputs: [
    {
      id: 'assertionName',
      name: 'Assertion Name',
      type: 'string',
      description: 'A descriptive name for this assertion (e.g., "Login button is visible")'
    },
    {
      id: 'type',
      name: 'Assertion Type',
      type: 'select',
      options: ['text', 'attribute', 'visible', 'exists', 'count', 'url', 'title'],
      required: true,
      description: 'Type of assertion to perform'
    },
    {
      id: 'selector',
      name: 'Selector',
      type: 'string',
      description: 'CSS selector for the element (not needed for url/title)'
    },
    {
      id: 'expectedValue',
      name: 'Expected Value',
      type: 'string',
      description: 'Expected value to match'
    },
    {
      id: 'attribute',
      name: 'Attribute Name',
      type: 'string',
      description: 'Attribute to check (for type: attribute)'
    },
    {
      id: 'count',
      name: 'Expected Count',
      type: 'number',
      description: 'Expected element count (for type: count)'
    },
    {
      id: 'timeout',
      name: 'Timeout',
      type: 'number',
      defaultValue: 5000,
      description: 'Maximum wait time in milliseconds'
    }
  ],

  outputs: [
    {
      id: 'output',
      name: 'Output',
      type: 'object',
      description: 'Assertion result with pass-through data from previous node'
    }
  ],

  async init(ctx: NodeContext<AssertInput, AssertOutput>) {
    if (!ctx.state.browser) throw new Error("Browser instance required")
    if (!ctx.state.pages || ctx.state.pages.length === 0) {
      throw new Error("No page available. Please add a 'Navigate to URL' node first.")
    }

    ctx.output.error = false
    ctx.output.passed = false
    return ctx
  },

  async run(ctx: NodeContext<AssertInput, AssertOutput>) {
    const page = ctx.state.pages?.[ctx.state.pageIndex || 0]
    if (!page) throw new Error("No active page")

    const timeout = ctx.input.timeout || 5000
    const assertionName = ctx.input.assertionName || 'Unnamed Assertion'

    try {
      switch (ctx.input.type) {
        case 'url':
          ctx.update({ message: `${assertionName}: Checking URL` })

          const actualUrl = await page.url()

          ctx.output.actualValue = actualUrl
          ctx.output.expectedValue = ctx.input.expectedValue
          ctx.output.passed = actualUrl === ctx.input.expectedValue || actualUrl.includes(ctx.input.expectedValue || '')

          if (ctx.output.passed) {
            ctx.output.message = `✅ ${assertionName}: URL matches`
          } else {
            throw new Error(`${assertionName}: URL mismatch. Expected: "${ctx.input.expectedValue}", Actual: "${actualUrl}"`)
          }
          break

        case 'title':
          ctx.update({ message: `${assertionName}: Checking page title` })

          const actualTitle = await page.title()

          ctx.output.actualValue = actualTitle
          ctx.output.expectedValue = ctx.input.expectedValue
          ctx.output.passed = actualTitle === ctx.input.expectedValue || actualTitle.includes(ctx.input.expectedValue || '')

          if (ctx.output.passed) {
            ctx.output.message = `✅ ${assertionName}: Title matches`
          } else {
            throw new Error(`${assertionName}: Title mismatch. Expected: "${ctx.input.expectedValue}", Actual: "${actualTitle}"`)
          }
          break

        case 'text':
          if (!ctx.input.selector) throw new Error("Selector required for text assertion")
          ctx.update({ message: `${assertionName}: Checking text content` })

          const element = await page.locator(ctx.input.selector).first()
          const actualText = await element.textContent({ timeout })
          const trimmedText = actualText?.trim() || ''

          ctx.output.actualValue = trimmedText
          ctx.output.expectedValue = ctx.input.expectedValue
          ctx.output.passed = trimmedText === ctx.input.expectedValue || trimmedText.includes(ctx.input.expectedValue || '')

          if (ctx.output.passed) {
            ctx.output.message = `✅ ${assertionName}: Text matches`
          } else {
            throw new Error(`${assertionName}: Text mismatch. Expected: "${ctx.input.expectedValue}", Actual: "${trimmedText}"`)
          }
          break

        case 'attribute':
          if (!ctx.input.selector) throw new Error("Selector required for attribute assertion")
          if (!ctx.input.attribute) throw new Error("Attribute name required")
          ctx.update({ message: `${assertionName}: Checking attribute` })

          const attrElement = await page.locator(ctx.input.selector).first()
          const actualAttr = await attrElement.getAttribute(ctx.input.attribute, { timeout })

          ctx.output.actualValue = actualAttr || ''
          ctx.output.expectedValue = ctx.input.expectedValue
          ctx.output.passed = actualAttr === ctx.input.expectedValue || (actualAttr?.includes(ctx.input.expectedValue || '') || false)

          if (ctx.output.passed) {
            ctx.output.message = `✅ ${assertionName}: Attribute matches`
          } else {
            throw new Error(`${assertionName}: Attribute mismatch. Expected: "${ctx.input.expectedValue}", Actual: "${actualAttr}"`)
          }
          break

        case 'visible':
          if (!ctx.input.selector) throw new Error("Selector required for visible assertion")
          ctx.update({ message: `${assertionName}: Checking visibility` })

          const isVisible = await page.locator(ctx.input.selector).first().isVisible({ timeout })

          ctx.output.actualValue = isVisible
          ctx.output.passed = isVisible

          if (ctx.output.passed) {
            ctx.output.message = `✅ ${assertionName}: Element is visible`
          } else {
            throw new Error(`${assertionName}: Element is not visible`)
          }
          break

        case 'exists':
          if (!ctx.input.selector) throw new Error("Selector required for exists assertion")
          ctx.update({ message: `${assertionName}: Checking existence` })

          const count = await page.locator(ctx.input.selector).count()

          ctx.output.actualValue = count > 0
          ctx.output.passed = count > 0

          if (ctx.output.passed) {
            ctx.output.message = `✅ ${assertionName}: Element exists (found ${count})`
          } else {
            throw new Error(`${assertionName}: Element does not exist`)
          }
          break

        case 'count':
          if (!ctx.input.selector) throw new Error("Selector required for count assertion")
          if (ctx.input.count === undefined) throw new Error("Expected count required")
          ctx.update({ message: `${assertionName}: Checking element count` })

          const actualCount = await page.locator(ctx.input.selector).count()

          ctx.output.actualValue = actualCount
          ctx.output.expectedValue = ctx.input.count
          ctx.output.passed = actualCount === ctx.input.count

          if (ctx.output.passed) {
            ctx.output.message = `✅ ${assertionName}: Count matches (${actualCount})`
          } else {
            throw new Error(`${assertionName}: Count mismatch. Expected: ${ctx.input.count}, Actual: ${actualCount}`)
          }
          break

        default:
          throw new Error(`Unknown assertion type: ${ctx.input.type}`)
      }

      // Store assertion details in state.data for visual display
      ctx.state.data = {
        assertionName,
        passed: ctx.output.passed,
        actualValue: ctx.output.actualValue,
        expectedValue: ctx.output.expectedValue,
        type: ctx.input.type
      }

      // Pass through all data from previous node + assertion result
      ctx.output = {
        ...ctx.input, // Pass through all input data
        assertionName,
        message: ctx.output.message,
        passed: ctx.output.passed,
        actualValue: ctx.output.actualValue,
        expectedValue: ctx.output.expectedValue
      }

      ctx.update({
        message: ctx.output.message,
        data: ctx.state.data
      })
      return ctx
    } catch (error: any) {
      throw new Error(`Assertion failed: ${error.message}`)
    }
  },

  async error(ctx: NodeContext<AssertInput, AssertOutput>, error: Error) {
    const assertionName = ctx.input.assertionName || 'Unnamed Assertion'

    ctx.state.data = {
      assertionName,
      passed: false,
      actualValue: ctx.output.actualValue,
      expectedValue: ctx.output.expectedValue,
      type: ctx.input.type,
      error: true
    }

    ctx.update({
      message: `❌ ${error.message}`,
      data: ctx.state.data
    })

    ctx.output = {
      ...ctx.input, // Pass through data
      assertionName,
      error: true,
      passed: false,
      message: `❌ ${error.message}`
    }

    return ctx
  },
}

