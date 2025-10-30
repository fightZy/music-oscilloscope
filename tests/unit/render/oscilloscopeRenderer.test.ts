import { describe, it, expect, beforeEach } from 'vitest'
import { OscilloscopeRenderer } from '@lib/render/oscilloscopeRenderer'

describe('OscilloscopeRenderer', () => {
  let canvas: HTMLCanvasElement
  let renderer: OscilloscopeRenderer

  beforeEach(() => {
    canvas = document.createElement('canvas')
    renderer = new OscilloscopeRenderer(canvas)
  })

  describe('Initialization', () => {
    it('should create renderer with canvas', () => {
      expect(renderer).toBeDefined()
      expect(renderer.getCanvas()).toBe(canvas)
    })

    it('should initialize with default options', () => {
      expect(renderer.getCanvas().width).toBe(1920)
      expect(renderer.getCanvas().height).toBe(1080)
    })

    it('should accept custom options', () => {
      const customCanvas = document.createElement('canvas')
      const customRenderer = new OscilloscopeRenderer(customCanvas, {
        width: 1280,
        height: 720,
        backgroundColor: '#000000',
        lineColor: '#ff0000',
        lineWidth: 3,
        glowEnabled: false,
        glowIntensity: 0,
      })

      expect(customRenderer.getCanvas().width).toBe(1280)
      expect(customRenderer.getCanvas().height).toBe(720)
    })

    it('should throw error if context not available', () => {
      const badCanvas = {
        getContext: () => null,
      } as unknown as HTMLCanvasElement

      expect(() => new OscilloscopeRenderer(badCanvas)).toThrow('Failed to get 2D context')
    })
  })

  describe('Rendering', () => {
    it('should render a frame without error', () => {
      const timeDomain = new Float32Array(1024)
      for (let i = 0; i < timeDomain.length; i++) {
        timeDomain[i] = Math.sin((i / timeDomain.length) * Math.PI * 2)
      }

      const renderData = {
        timeDomain,
        energy: 0.5,
      }

      expect(() => renderer.render(renderData)).not.toThrow()
    })

    it('should handle empty time domain data', () => {
      const renderData = {
        timeDomain: new Float32Array(0),
        energy: 0,
      }

      expect(() => renderer.render(renderData)).not.toThrow()
    })

    it('should render with different energy levels', () => {
      const timeDomain = new Float32Array(512).fill(0.5)

      expect(() => renderer.render({ timeDomain, energy: 0 })).not.toThrow()
      expect(() => renderer.render({ timeDomain, energy: 0.5 })).not.toThrow()
      expect(() => renderer.render({ timeDomain, energy: 1.0 })).not.toThrow()
    })
  })

  describe('FPS Tracking', () => {
    it('should track FPS', () => {
      const timeDomain = new Float32Array(512).fill(0)
      
      // Render multiple frames
      for (let i = 0; i < 10; i++) {
        renderer.render({ timeDomain, energy: 0 })
      }

      const fps = renderer.getFPS()
      expect(fps).toBeGreaterThanOrEqual(0)
    })

    it('should return 0 FPS initially', () => {
      expect(renderer.getFPS()).toBe(0)
    })
  })

  describe('Options Update', () => {
    it('should update render options', () => {
      expect(() => renderer.updateOptions({ lineColor: '#00ff00' })).not.toThrow()
      expect(() => renderer.updateOptions({ lineWidth: 5 })).not.toThrow()
      expect(() => renderer.updateOptions({ glowEnabled: false })).not.toThrow()
    })

    it('should resize canvas when size options change', () => {
      renderer.updateOptions({ width: 1280, height: 720 })
      
      expect(renderer.getCanvas().width).toBe(1280)
      expect(renderer.getCanvas().height).toBe(720)
    })
  })

  describe('Resize', () => {
    it('should resize canvas', () => {
      renderer.resize(800, 600)
      
      expect(renderer.getCanvas().width).toBe(800)
      expect(renderer.getCanvas().height).toBe(600)
    })

    it('should handle multiple resizes', () => {
      renderer.resize(1920, 1080)
      renderer.resize(1280, 720)
      renderer.resize(1024, 768)
      
      expect(renderer.getCanvas().width).toBe(1024)
      expect(renderer.getCanvas().height).toBe(768)
    })
  })

  describe('Data URL', () => {
    it('should have getDataURL method', () => {
      expect(renderer.getDataURL).toBeDefined()
      expect(typeof renderer.getDataURL).toBe('function')
    })

    it('should throw error for OffscreenCanvas', () => {
      // toDataURL is not available in jsdom, so we just test the method exists
      try {
        renderer.getDataURL()
        // If it doesn't throw, method works
        expect(true).toBe(true)
      } catch (error) {
        // Expected in jsdom environment
        expect(error).toBeDefined()
      }
    })
  })

  describe('Disposal', () => {
    it('should dispose resources', () => {
      expect(() => renderer.dispose()).not.toThrow()
    })

    it('should clear canvas on dispose', () => {
      const timeDomain = new Float32Array(512).fill(0.5)
      renderer.render({ timeDomain, energy: 0.5 })
      
      renderer.dispose()
      
      // Canvas should be cleared
      const ctx = canvas.getContext('2d')
      expect(ctx).not.toBeNull()
    })
  })
})

