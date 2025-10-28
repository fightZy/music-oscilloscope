/**
 * Bars template (frequency bars)
 */

import { registerTemplate, type Template } from './index'

const template: Template = {
  metadata: {
    id: 'bars',
    name: 'Bars',
    description: 'Classic frequency bar visualization',
    perfCostLevel: 'low',
    defaultParams: {
      color: '#10b981',
      barCount: 64,
      sensitivity: 1.0,
    },
  },
  render: (ctx, data, _energy, width, height, params) => {
    const color = (params.color as string) ?? '#10b981'
    const barCount = (params.barCount as number) ?? 64
    const sensitivity = (params.sensitivity as number) ?? 1.0

    const barWidth = width / barCount
    const skip = Math.floor(data.length / barCount)

    ctx.fillStyle = color
    ctx.shadowBlur = 5
    ctx.shadowColor = color

    for (let i = 0; i < barCount; i++) {
      const value = Math.abs(data[i * skip] ?? 0)
      const barHeight = value * height * sensitivity

      const x = i * barWidth
      const y = height - barHeight

      ctx.fillRect(x, y, barWidth - 2, barHeight)
    }
  },
}

registerTemplate(template)
export default template

