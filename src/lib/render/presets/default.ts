/**
 * Default visualization presets
 * Line style, color, decay parameters
 */

import type { RenderOptions } from '../oscilloscopeRenderer'

export interface VisualizationPreset {
  id: string
  name: string
  description: string
  renderOptions: Partial<RenderOptions>
  animationParams?: {
    decay?: number
    smoothing?: number
    energyBoost?: number
  }
}

export const DEFAULT_PRESETS: VisualizationPreset[] = [
  {
    id: 'classic-blue',
    name: 'Classic Blue',
    description: 'Traditional oscilloscope style with blue glow',
    renderOptions: {
      lineColor: '#3b82f6',
      lineWidth: 2,
      glowEnabled: true,
      glowIntensity: 10,
      backgroundColor: '#0f172a',
    },
    animationParams: {
      decay: 0.1,
      smoothing: 0.8,
      energyBoost: 0.2,
    },
  },
  {
    id: 'neon-pink',
    name: 'Neon Pink',
    description: 'Vibrant pink with high glow intensity',
    renderOptions: {
      lineColor: '#ec4899',
      lineWidth: 3,
      glowEnabled: true,
      glowIntensity: 15,
      backgroundColor: '#18181b',
    },
    animationParams: {
      decay: 0.05,
      smoothing: 0.85,
      energyBoost: 0.3,
    },
  },
  {
    id: 'electric-cyan',
    name: 'Electric Cyan',
    description: 'Bright cyan with strong glow',
    renderOptions: {
      lineColor: '#06b6d4',
      lineWidth: 2.5,
      glowEnabled: true,
      glowIntensity: 12,
      backgroundColor: '#0c0a09',
    },
    animationParams: {
      decay: 0.08,
      smoothing: 0.82,
      energyBoost: 0.25,
    },
  },
  {
    id: 'warm-orange',
    name: 'Warm Orange',
    description: 'Warm orange tones with medium glow',
    renderOptions: {
      lineColor: '#f97316',
      lineWidth: 2,
      glowEnabled: true,
      glowIntensity: 8,
      backgroundColor: '#1c1917',
    },
    animationParams: {
      decay: 0.12,
      smoothing: 0.78,
      energyBoost: 0.15,
    },
  },
  {
    id: 'minimal-white',
    name: 'Minimal White',
    description: 'Clean white line, minimal glow',
    renderOptions: {
      lineColor: '#f1f5f9',
      lineWidth: 1.5,
      glowEnabled: true,
      glowIntensity: 5,
      backgroundColor: '#0f172a',
    },
    animationParams: {
      decay: 0.15,
      smoothing: 0.75,
      energyBoost: 0.1,
    },
  },
  {
    id: 'retro-green',
    name: 'Retro Green',
    description: 'Classic CRT monitor green',
    renderOptions: {
      lineColor: '#10b981',
      lineWidth: 2,
      glowEnabled: true,
      glowIntensity: 10,
      backgroundColor: '#000000',
    },
    animationParams: {
      decay: 0.1,
      smoothing: 0.8,
      energyBoost: 0.2,
    },
  },
]

/**
 * Get preset by ID
 */
export function getPresetById(id: string): VisualizationPreset | undefined {
  return DEFAULT_PRESETS.find((preset) => preset.id === id)
}

/**
 * Get default preset (first one)
 */
export function getDefaultPreset(): VisualizationPreset {
  return DEFAULT_PRESETS[0]!
}

/**
 * Get all presets
 */
export function getAllPresets(): VisualizationPreset[] {
  return DEFAULT_PRESETS
}

