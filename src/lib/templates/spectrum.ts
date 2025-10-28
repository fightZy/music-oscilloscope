/**
 * Spectrum mix template
 */

import { registerTemplate, type Template } from './index'

const template: Template = {
  metadata: {
    id: 'spectrum',
    name: 'Spectrum Mix',
    description: 'Mixed waveform and spectrum visualization',
    perfCostLevel: 'medium',
    defaultParams: {
      color: '#06b6d4',
      thickness: 1.5,
      sensitivity: 1.0,
    },
  },
  render: (ctx, data, _energy, width, height, params) => {
    const color = (params.color as string) ?? '#06b6d4'
    const thickness = (params.thickness as number) ?? 1.5
    const sensitivity = (params.sensitivity as number) ?? 1.0

    // Draw waveform in top half
    ctx.strokeStyle = color
    ctx.lineWidth = thickness
    ctx.shadowBlur = 8
    ctx.shadowColor = color
    ctx.beginPath()

    const halfHeight = height / 2
    for (let i = 0; i < data.length; i++) {
      const x = (i / data.length) * width
      const y = halfHeight / 2 + (data[i] ?? 0) * halfHeight / 2 * sensitivity

      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
    ctx.stroke()

    // Draw spectrum in bottom half (mirrored bars)
    const barCount = 32
    const barWidth = width / barCount / 2
    const skip = Math.floor(data.length / barCount)

    for (let i = 0; i < barCount; i++) {
      const value = Math.abs(data[i * skip] ?? 0)
      const barHeight = value * halfHeight * sensitivity

      const centerX = width / 2
      const leftX = centerX - (i + 1) * barWidth
      const rightX = centerX + i * barWidth
      const y = height - barHeight

      ctx.fillStyle = color
      ctx.fillRect(leftX, y, barWidth - 1, barHeight)
      ctx.fillRect(rightX, y, barWidth - 1, barHeight)
    }
  },
}

registerTemplate(template)
export default template

