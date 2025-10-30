/**
 * XY Lissajous template
 */

import { registerTemplate, type Template } from './index'

/**
 * Template parameters interface
 */
export interface TemplateParams {
  color?: string
  thickness?: number
  sensitivity?: number
  decay?: number
  background?: string
}

/**
 * Audio data interface
 */
export interface AudioData {
  timeData: Float32Array
  frequencyData: Uint8Array
  leftChannel?: Float32Array
  rightChannel?: Float32Array
}

/**
 * Render context interface
 */
export interface RenderContext {
  canvas: HTMLCanvasElement | OffscreenCanvas
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
  width: number
  height: number
}

/**
 * XY Lissajous Template Class
 * Provides a class-based API for template usage
 */
export class XYLissajousTemplate {
  private params: Required<TemplateParams>
  
  constructor(params: TemplateParams = {}) {
    this.params = {
      color: params.color || '#00ff00',
      thickness: params.thickness || 2,
      sensitivity: params.sensitivity || 1.0,
      decay: params.decay || 0.95,
      background: params.background || '#000000'
    }
  }
  
  render(context: RenderContext, audioData: AudioData): void {
    const { ctx, width, height } = context
    
    // 绘制背景（带衰减效果）
    ctx.fillStyle = this.params.background
    ctx.globalAlpha = 1 - this.params.decay
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = 1
    
    // 使用左右声道数据绘制 XY 图
    const leftChannel = audioData.leftChannel || audioData.timeData
    const rightChannel = audioData.rightChannel || audioData.timeData
    
    if (!leftChannel || !rightChannel) return
    
    // 绘制李萨如图形
    ctx.strokeStyle = this.params.color
    ctx.lineWidth = this.params.thickness
    ctx.beginPath()
    
    const centerX = width / 2
    const centerY = height / 2
    const scale = Math.min(width, height) / 4 * this.params.sensitivity
    
    for (let i = 0; i < leftChannel.length; i++) {
      const x = centerX + leftChannel[i] * scale
      const y = centerY + rightChannel[i] * scale
      
      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    
    ctx.stroke()
  }
  
  updateParams(params: Partial<TemplateParams>): void {
    this.params = { ...this.params, ...params }
  }
  
  getParams(): Required<TemplateParams> {
    return { ...this.params }
  }
}

// Function-based template for registry
const template: Template = {
  metadata: {
    id: 'xy-lissajous',
    name: 'XY Lissajous',
    description: 'Classic XY oscilloscope pattern',
    perfCostLevel: 'low',
    defaultParams: {
      color: '#3b82f6',
      thickness: 2,
      sensitivity: 1.0,
    },
  },
  render: (ctx, data, _energy, width, height, params) => {
    const color = (params.color as string) ?? '#3b82f6'
    const thickness = (params.thickness as number) ?? 2
    const sensitivity = (params.sensitivity as number) ?? 1.0

    ctx.strokeStyle = color
    ctx.lineWidth = thickness
    ctx.shadowBlur = 10
    ctx.shadowColor = color
    ctx.beginPath()

    const centerX = width / 2
    const centerY = height / 2
    const radius = Math.min(width, height) / 3 * sensitivity

    for (let i = 0; i < data.length - 1; i += 2) {
      const x = centerX + (data[i] ?? 0) * radius
      const y = centerY + (data[i + 1] ?? 0) * radius

      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }

    ctx.stroke()
  },
}

registerTemplate(template)
export default template

