/**
 * Adaptive performance and quality management
 * Automatically adjusts settings based on device capabilities
 */

import { getCapabilities, getRecommendedQuality } from '../env/capabilities'

export interface QualitySettings {
  renderQuality: 'high' | 'medium' | 'low'
  targetFPS: number
  useWorker: boolean
  glowEnabled: boolean
  glowIntensity: number
  maxParticles: number
}

/**
 * Get adaptive quality settings
 */
export function getAdaptiveQuality(): QualitySettings {
  const capabilities = getCapabilities()
  const recommended = getRecommendedQuality(capabilities)

  const settings: QualitySettings = {
    renderQuality: recommended.renderQuality,
    targetFPS: recommended.maxFPS,
    useWorker: recommended.useWorker,
    glowEnabled: true,
    glowIntensity: 10,
    maxParticles: 200,
  }

  // Adjust based on quality level
  if (recommended.renderQuality === 'low') {
    settings.glowEnabled = false
    settings.maxParticles = 50
  } else if (recommended.renderQuality === 'medium') {
    settings.glowIntensity = 5
    settings.maxParticles = 100
  }

  return settings
}

/**
 * Monitor performance and adjust quality
 */
export class PerformanceMonitor {
  private fpsHistory: number[] = []
  private maxHistory = 60 // 1 second at 60fps
  private targetFPS: number

  constructor(targetFPS: number = 30) {
    this.targetFPS = targetFPS
  }

  recordFrame(fps: number): void {
    this.fpsHistory.push(fps)
    if (this.fpsHistory.length > this.maxHistory) {
      this.fpsHistory.shift()
    }
  }

  getAverageFPS(): number {
    if (this.fpsHistory.length === 0) return 0
    const sum = this.fpsHistory.reduce((a, b) => a + b, 0)
    return sum / this.fpsHistory.length
  }

  shouldReduceQuality(): boolean {
    return this.getAverageFPS() < this.targetFPS * 0.8 // 20% below target
  }

  shouldIncreaseQuality(): boolean {
    return this.getAverageFPS() > this.targetFPS * 0.95 // Near target
  }

  reset(): void {
    this.fpsHistory = []
  }
}

