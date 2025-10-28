/**
 * "Surprise me" parameter randomization
 */

import type { ParameterDefinition } from './params'

/**
 * Randomize a single parameter
 */
export function randomizeParameter(param: ParameterDefinition): string | number {
  switch (param.type) {
    case 'number':
      {
        const min = param.min ?? 0
        const max = param.max ?? 1
        const value = Math.random() * (max - min) + min
        const step = param.step ?? 0.1
        return Math.round(value / step) * step
      }

    case 'color':
      {
        const hue = Math.floor(Math.random() * 360)
        const saturation = 70 + Math.random() * 30 // 70-100%
        const lightness = 50 + Math.random() * 20 // 50-70%
        return `hsl(${hue}, ${saturation}%, ${lightness}%)`
      }

    default:
      return param.defaultValue
  }
}

/**
 * Randomize all parameters
 */
export function randomizeAllParameters(
  params: ParameterDefinition[]
): Record<string, string | number> {
  return params.reduce((acc, param) => {
    acc[param.key] = randomizeParameter(param)
    return acc
  }, {} as Record<string, string | number>)
}

