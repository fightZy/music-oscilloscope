/**
 * XY Lissajous template
 */

import { registerTemplate, type Template } from './index'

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

