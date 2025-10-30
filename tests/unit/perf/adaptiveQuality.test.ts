import { describe, it, expect, beforeEach, vi } from 'vitest'
import { getAdaptiveQuality, PerformanceMonitor } from '@lib/perf/adaptiveQuality'
import * as capabilities from '@lib/env/capabilities'

describe('AdaptiveQuality', () => {
  describe('getAdaptiveQuality', () => {
    it('should return quality settings', () => {
      const quality = getAdaptiveQuality()

      expect(quality).toBeDefined()
      expect(quality.renderQuality).toMatch(/^(high|medium|low)$/)
      expect(quality.targetFPS).toBeGreaterThan(0)
      expect(typeof quality.useWorker).toBe('boolean')
      expect(typeof quality.glowEnabled).toBe('boolean')
      expect(quality.glowIntensity).toBeGreaterThanOrEqual(0)
      expect(quality.maxParticles).toBeGreaterThan(0)
    })

    it('should return low quality for mobile devices', () => {
      vi.spyOn(capabilities, 'getCapabilities').mockReturnValue({
        webAudio: true,
        audioWorklet: false,
        canvas2d: true,
        offscreenCanvas: false,
        webGL: false,
        mediaRecorder: true,
        webCodecs: false,
        webAssembly: true,
        indexedDB: true,
        cacheStorage: true,
        isMobile: true,
        cores: 2,
        memory: 2,
      })

      const quality = getAdaptiveQuality()

      expect(quality.renderQuality).toBe('low')
      expect(quality.targetFPS).toBeLessThanOrEqual(24)
      expect(quality.glowEnabled).toBe(false)
      expect(quality.maxParticles).toBeLessThanOrEqual(50)
    })

    it('should return medium quality for mid-range devices', () => {
      vi.spyOn(capabilities, 'getCapabilities').mockReturnValue({
        webAudio: true,
        audioWorklet: true,
        canvas2d: true,
        offscreenCanvas: true,
        webGL: true,
        mediaRecorder: true,
        webCodecs: false,
        webAssembly: true,
        indexedDB: true,
        cacheStorage: true,
        isMobile: false,
        cores: 4,
        memory: 6,
      })

      const quality = getAdaptiveQuality()

      expect(quality.renderQuality).toBe('medium')
      expect(quality.targetFPS).toBe(30)
      expect(quality.glowIntensity).toBe(5)
      expect(quality.maxParticles).toBe(100)
    })

    it('should return high quality for high-end devices', () => {
      vi.spyOn(capabilities, 'getCapabilities').mockReturnValue({
        webAudio: true,
        audioWorklet: true,
        canvas2d: true,
        offscreenCanvas: true,
        webGL: true,
        mediaRecorder: true,
        webCodecs: true,
        webAssembly: true,
        indexedDB: true,
        cacheStorage: true,
        isMobile: false,
        cores: 12,
        memory: 16,
      })

      const quality = getAdaptiveQuality()

      expect(quality.renderQuality).toBe('high')
      expect(quality.targetFPS).toBe(60)
      expect(quality.glowEnabled).toBe(true)
      expect(quality.glowIntensity).toBe(10)
      expect(quality.maxParticles).toBe(200)
    })
  })

  describe('PerformanceMonitor', () => {
    let monitor: PerformanceMonitor

    beforeEach(() => {
      monitor = new PerformanceMonitor(30)
    })

    describe('FPS Recording', () => {
      it('should record frame rates', () => {
        monitor.recordFrame(30)
        monitor.recordFrame(29)
        monitor.recordFrame(31)

        const avgFPS = monitor.getAverageFPS()
        expect(avgFPS).toBeCloseTo(30, 1)
      })

      it('should maintain history window', () => {
        // Record more than max history (60 frames)
        for (let i = 0; i < 100; i++) {
          monitor.recordFrame(30)
        }

        const avgFPS = monitor.getAverageFPS()
        expect(avgFPS).toBe(30)
      })

      it('should return 0 for empty history', () => {
        expect(monitor.getAverageFPS()).toBe(0)
      })

      it('should calculate average correctly', () => {
        monitor.recordFrame(20)
        monitor.recordFrame(40)

        expect(monitor.getAverageFPS()).toBe(30)
      })
    })

    describe('Quality Adjustment Recommendations', () => {
      it('should recommend reducing quality when FPS is low', () => {
        // Record consistently low FPS (below 80% of target)
        for (let i = 0; i < 10; i++) {
          monitor.recordFrame(20) // Target is 30, so 20 is < 24 (80%)
        }

        expect(monitor.shouldReduceQuality()).toBe(true)
        expect(monitor.shouldIncreaseQuality()).toBe(false)
      })

      it('should recommend increasing quality when FPS is high', () => {
        // Record consistently high FPS (above 95% of target)
        for (let i = 0; i < 10; i++) {
          monitor.recordFrame(29) // Target is 30, so 29 is > 28.5 (95%)
        }

        expect(monitor.shouldIncreaseQuality()).toBe(true)
        expect(monitor.shouldReduceQuality()).toBe(false)
      })

      it('should not recommend changes when FPS is stable at target', () => {
        for (let i = 0; i < 10; i++) {
          monitor.recordFrame(27) // Between 80% and 95% of 30
        }

        expect(monitor.shouldReduceQuality()).toBe(false)
        expect(monitor.shouldIncreaseQuality()).toBe(false)
      })
    })

    describe('Reset', () => {
      it('should reset FPS history', () => {
        monitor.recordFrame(30)
        monitor.recordFrame(30)
        
        expect(monitor.getAverageFPS()).toBe(30)

        monitor.reset()
        
        expect(monitor.getAverageFPS()).toBe(0)
      })
    })

    describe('Custom Target FPS', () => {
      it('should respect custom target FPS', () => {
        const customMonitor = new PerformanceMonitor(60)

        // Record FPS below 80% of 60 (48)
        for (let i = 0; i < 10; i++) {
          customMonitor.recordFrame(40)
        }

        expect(customMonitor.shouldReduceQuality()).toBe(true)
      })

      it('should work with 24fps target', () => {
        const mobileMonitor = new PerformanceMonitor(24)

        for (let i = 0; i < 10; i++) {
          mobileMonitor.recordFrame(23)
        }

        expect(mobileMonitor.shouldIncreaseQuality()).toBe(true)
      })
    })

    describe('Edge Cases', () => {
      it('should handle single frame record', () => {
        monitor.recordFrame(30)

        expect(monitor.getAverageFPS()).toBe(30)
      })

      it('should handle zero FPS', () => {
        monitor.recordFrame(0)

        expect(monitor.getAverageFPS()).toBe(0)
      })

      it('should handle high FPS values', () => {
        monitor.recordFrame(120)
        monitor.recordFrame(144)

        expect(monitor.getAverageFPS()).toBeGreaterThan(100)
      })

      it('should handle varying FPS', () => {
        const fpsValues = [30, 25, 35, 28, 32, 29, 31]
        fpsValues.forEach(fps => monitor.recordFrame(fps))

        const avgFPS = monitor.getAverageFPS()
        expect(avgFPS).toBeGreaterThan(25)
        expect(avgFPS).toBeLessThan(35)
      })
    })
  })
})


