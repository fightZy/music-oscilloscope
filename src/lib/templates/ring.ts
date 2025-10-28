/**
 * Ring template
 */

import { registerTemplate, type Template } from './index'

const template: Template = {
  metadata: {
    id: 'ring',
    name: 'Ring',
    description: 'Circular waveform visualization',
    perfCostLevel: 'low',
    defaultParams: {
      color: '#ec4899',
      thickness: 2,
      sensitivity: 1.0,
    },
  },
  render: (ctx, data, _energy, width, height, params) => {
    const color = (params.color as string) ?? '#ec4899'
    const thickness = (params.thickness as number) ?? 2
    const sensitivity = (params.sensitivity as number) ?? 1.0

    ctx.strokeStyle = color
    ctx.lineWidth = thickness
    ctx.shadowBlur = 10
    ctx.shadowColor = color
    ctx.beginPath()

    const centerX = width / 2
    const centerY = height / 2
    const baseRadius = Math.min(width, height) / 4

    for (let i = 0; i < data.length; i++) {
      const angle = (i / data.length) * Math.PI * 2
      const amplitude = (data[i] ?? 0) * sensitivity
      const radius = baseRadius + amplitude * baseRadius

      const x = centerX + Math.cos(angle) * radius
      const y = centerY + Math.sin(angle) * radius

      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }

    ctx.closePath()
    ctx.stroke()
  },
}

registerTemplate(template)
export default template

