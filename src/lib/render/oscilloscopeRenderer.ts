/**
 * Oscilloscope renderer core (Canvas 2D)
 */

import { type Template, getTemplate } from '@lib/templates'

export interface RenderOptions {
  width: number
  height: number
  backgroundColor: string
  lineColor: string
  lineWidth: number
  glowEnabled: boolean
  glowIntensity: number
  templateId?: string
  templateParams?: Record<string, unknown>
}

export interface RenderData {
  timeDomain: Float32Array
  frequencyData?: Uint8Array
  energy: number
}

export class OscilloscopeRenderer {
  private canvas: HTMLCanvasElement | OffscreenCanvas
  private ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
  private options: RenderOptions

  private width: number
  private height: number
  private centerY: number

  // Performance tracking
  private frameCount: number = 0
  private lastFpsTime: number = performance.now()
  private currentFPS: number = 0

  constructor(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    options: Partial<RenderOptions> = {}
  ) {
    this.canvas = canvas
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('Failed to get 2D context')
    }
    this.ctx = context

    this.options = {
      width: options.width ?? 1920,
      height: options.height ?? 1080,
      backgroundColor: options.backgroundColor ?? '#0f172a',
      lineColor: options.lineColor ?? '#3b82f6',
      lineWidth: options.lineWidth ?? 2,
      glowEnabled: options.glowEnabled ?? true,
      glowIntensity: options.glowIntensity ?? 10,
    }

    this.width = this.options.width
    this.height = this.options.height
    this.centerY = this.height / 2

    // Set canvas size
    this.canvas.width = this.width
    this.canvas.height = this.height
  }

  /**
   * Render a frame
   */
  render(data: RenderData): void {
    // Clear canvas
    this.clear()

    // Check if we should use a template
    if (this.options.templateId) {
      const template = getTemplate(this.options.templateId)
      if (template) {
        // Use template render function
        template.render(
          this.ctx,
          data.timeDomain,
          data.energy,
          this.width,
          this.height,
          this.options.templateParams ?? {}
        )
      } else {
        // Fallback to default waveform
        this.drawWaveform(data.timeDomain, data.energy)
      }
    } else {
      // Draw default oscilloscope waveform
      this.drawWaveform(data.timeDomain, data.energy)
    }

    // Update FPS
    this.updateFPS()
  }

  /**
   * Clear the canvas
   */
  private clear(): void {
    this.ctx.fillStyle = this.options.backgroundColor
    this.ctx.fillRect(0, 0, this.width, this.height)
  }

  /**
   * Draw waveform
   */
  private drawWaveform(timeDomain: Float32Array, energy: number): void {
    const sliceWidth = this.width / timeDomain.length
    const amplitude = this.height / 2

    // Apply glow effect
    if (this.options.glowEnabled) {
      this.ctx.shadowBlur = this.options.glowIntensity
      this.ctx.shadowColor = this.options.lineColor
    } else {
      this.ctx.shadowBlur = 0
    }

    // Set line style
    this.ctx.strokeStyle = this.options.lineColor
    this.ctx.lineWidth = this.options.lineWidth
    this.ctx.lineCap = 'round'
    this.ctx.lineJoin = 'round'

    // Begin path
    this.ctx.beginPath()

    let x = 0
    for (let i = 0; i < timeDomain.length; i++) {
      const sample = timeDomain[i] ?? 0
      const y = this.centerY + sample * amplitude * (1 + energy * 0.2) // Slightly amplify with energy

      if (i === 0) {
        this.ctx.moveTo(x, y)
      } else {
        this.ctx.lineTo(x, y)
      }

      x += sliceWidth
    }

    // Draw the path
    this.ctx.stroke()
  }

  /**
   * Update FPS counter
   */
  private updateFPS(): void {
    this.frameCount++
    const now = performance.now()
    const elapsed = now - this.lastFpsTime

    if (elapsed >= 1000) {
      this.currentFPS = Math.round((this.frameCount * 1000) / elapsed)
      this.frameCount = 0
      this.lastFpsTime = now
    }
  }

  /**
   * Get current FPS
   */
  getFPS(): number {
    return this.currentFPS
  }

  /**
   * Update render options
   */
  updateOptions(options: Partial<RenderOptions>): void {
    this.options = { ...this.options, ...options }

    if (options.width || options.height) {
      this.width = this.options.width
      this.height = this.options.height
      this.centerY = this.height / 2
      this.canvas.width = this.width
      this.canvas.height = this.height
    }
  }

  /**
   * Get canvas element
   */
  getCanvas(): HTMLCanvasElement | OffscreenCanvas {
    return this.canvas
  }

  /**
   * Get canvas as data URL (for thumbnails, etc.)
   */
  getDataURL(type: string = 'image/png'): string {
    if (this.canvas instanceof HTMLCanvasElement) {
      return this.canvas.toDataURL(type)
    }
    throw new Error('getDataURL not supported for OffscreenCanvas')
  }

  /**
   * Resize canvas
   * 
   * 根据容器尺寸和 devicePixelRatio 调整 Canvas 分辨率
   */
  resize(width: number, height: number, dpr: number = (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1): void {
    // 保持逻辑尺寸为 CSS 像素，真实画布分辨率按 DPR 提升
    this.width = width
    this.height = height
    this.centerY = height / 2

    const renderWidth = Math.max(1, Math.round(width * dpr))
    const renderHeight = Math.max(1, Math.round(height * dpr))
    this.canvas.width = renderWidth
    this.canvas.height = renderHeight
    
    if (this.canvas instanceof HTMLCanvasElement) {
      this.canvas.style.width = `${width}px`
      this.canvas.style.height = `${height}px`
    }
    
    // 重置并应用 DPR 缩放，避免重复累积
    if (typeof (this.ctx as CanvasRenderingContext2D).resetTransform === 'function') {
      (this.ctx as CanvasRenderingContext2D).resetTransform()
    } else {
      this.ctx.setTransform(1, 0, 0, 1, 0, 0)
    }
    this.ctx.scale(dpr, dpr)
  }

  /**
   * 更新视口尺寸（用于布局调整）
   * 
   * @param containerWidth 容器宽度（像素）
   * @param containerHeight 容器高度（像素）
   */
  updateViewport(containerWidth: number, containerHeight: number): void {
    const dpr = window.devicePixelRatio || 1
    this.resize(containerWidth, containerHeight, dpr)
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    // Clear canvas
    this.ctx.clearRect(0, 0, this.width, this.height)
  }
}

