/**
 * Parameter schema and defaults
 */

export interface ParameterDefinition {
  key: string
  label: string
  type: 'number' | 'color' | 'select'
  min?: number
  max?: number
  step?: number
  options?: Array<{ value: string | number; label: string }>
  defaultValue: string | number
}

export const COMMON_PARAMETERS: ParameterDefinition[] = [
  {
    key: 'color',
    label: 'Color',
    type: 'color',
    defaultValue: '#3b82f6',
  },
  {
    key: 'thickness',
    label: 'Line Thickness',
    type: 'number',
    min: 0.5,
    max: 10,
    step: 0.5,
    defaultValue: 2,
  },
  {
    key: 'sensitivity',
    label: 'Sensitivity',
    type: 'number',
    min: 0.1,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
  },
  {
    key: 'decay',
    label: 'Decay',
    type: 'number',
    min: 0.01,
    max: 0.5,
    step: 0.01,
    defaultValue: 0.1,
  },
  {
    key: 'background',
    label: 'Background',
    type: 'color',
    defaultValue: '#0f172a',
  },
]

export function getParameterDefaults(): Record<string, string | number> {
  return COMMON_PARAMETERS.reduce((acc, param) => {
    acc[param.key] = param.defaultValue
    return acc
  }, {} as Record<string, string | number>)
}

/**
 * Get parameters for a specific template
 * Currently returns common parameters for all templates
 * Can be extended to return template-specific parameters
 */
export function getTemplateParameters(_templateId: string): ParameterDefinition[] {
  return COMMON_PARAMETERS
}

