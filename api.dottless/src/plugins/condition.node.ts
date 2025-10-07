import { NodePlugin, NodeContext } from "../types/node"

type ConditionInput = {
  inputValue: any
  operator: 'eq' | 'neq' | 'gt' | 'lt' | 'contains' | 'startsWith' | 'endsWith' | 'isEmpty' | 'isNotEmpty'
  compareValue?: any
}

type ConditionOutput = {
  result: boolean
}

export const ConditionNode: NodePlugin<ConditionInput, ConditionOutput> = {
  id: "condition",
  name: "Condition (If/Else)",
  description: "Branch the flow based on a condition",
  category: "logic",
  version: "1.0.0",
  icon: "分岐",
  color: "#F59E0B",

  inputs: [
    { id: 'inputValue', name: 'Input Value', type: 'string', required: true, description: 'The value to check (e.g., from a previous node)' },
    { id: 'operator', name: 'Operator', type: 'select', options: ['eq', 'neq', 'gt', 'lt', 'contains', 'startsWith', 'endsWith', 'isEmpty', 'isNotEmpty'], required: true, description: 'The comparison operator' },
    { id: 'compareValue', name: 'Comparison Value', type: 'string', description: 'The value to compare against' },
  ],

  outputs: [
    { id: 'true', name: 'True', type: 'boolean', description: 'Path to take if condition is true' },
    { id: 'false', name: 'False', type: 'boolean', description: 'Path to take if condition is false' },
  ],

  async init(ctx: NodeContext<ConditionInput, ConditionOutput>) {
    return ctx
  },

  async run(ctx: NodeContext<ConditionInput, ConditionOutput>) {
    const { inputValue, operator, compareValue } = ctx.input

    let result = false

    // Ensure values are of a comparable type
    const val1 = inputValue
    const val2 = compareValue

    switch (operator) {
      case 'eq':
        result = val1 == val2
        break
      case 'neq':
        result = val1 != val2
        break
      case 'gt':
        result = Number(val1) > Number(val2)
        break
      case 'lt':
        result = Number(val1) < Number(val2)
        break
      case 'contains':
        result = String(val1).includes(String(val2))
        break
      case 'startsWith':
        result = String(val1).startsWith(String(val2))
        break
      case 'endsWith':
        result = String(val1).endsWith(String(val2))
        break
      case 'isEmpty':
        result = val1 === null || val1 === undefined || String(val1).trim() === ''
        break
      case 'isNotEmpty':
        result = !(val1 === null || val1 === undefined || String(val1).trim() === '')
        break
      default:
        throw new Error(`Unknown operator: ${operator}`)
    }

    ctx.output.result = result
    ctx.update({ message: `Condition result: ${result}` })

    return ctx
  },
}
