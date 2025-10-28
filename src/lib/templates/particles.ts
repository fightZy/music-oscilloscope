/**
 * Particles template
 */

import { registerTemplate, type Template } from './index'

const template: Template = {
  metadata: {
    id: 'particles',
    name: 'Particles',
    description: 'Particle-based visualization',
    perfCostLevel: 'high',
    defaultParams: {
      color: '#a855f7',
      particleSize: 3,
      sensitivity: 1.0,
    },
  },
  render: (ctx, data, energy, width, height, params) => {
    const color = (params.color as string) ?? '#a855f7'
    const particleSize = (params.particleSize as number) ?? 3
    const sensitivity = (params.sensitivity as number) ?? 1.0

    ctx.fillStyle = color
    ctx.shadowBlur = 15
    ctx.shadowColor = color

    const centerX = width / 2
    const centerY = height / 2
    const maxRadius = Math.min(width, height) / 2 * 0.8

    // Draw particles based on waveform data
    const skip = Math.max(1, Math.floor(data.length / 200))
    for (let i = 0; i < data.length; i += skip) {
      const angle = (i / data.length) * Math.PI * 2
      const amplitude = Math.abs(data[i] ?? 0)
      const radius = amplitude * maxRadius * sensitivity

      const x = centerX + Math.cos(angle) * radius
      const y = centerY + Math.sin(angle) * radius

      // Draw particle
      ctx.beginPath()
      ctx.arc(x, y, particleSize * (1 + energy), 0, Math.PI * 2)
      ctx.fill()
    }
  },
}

registerTemplate(template)
export default template

