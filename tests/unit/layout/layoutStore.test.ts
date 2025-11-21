/**
 * Layout Store Unit Tests
 * 
 * 测试布局状态管理逻辑
 * 
 * @feature 002-optimize-layout
 */

import { describe, test, expect, beforeEach } from 'vitest'
import { calculateViewportState, getRecommendedLayoutMode } from '@/lib/hooks/useResponsiveLayout'

describe('Layout Store', () => {
  describe('calculateViewportState', () => {
    test('应该正确计算 1920x1080 的视口状态', () => {
      // 模拟窗口尺寸
      Object.defineProperty(window, 'innerWidth', { value: 1920, writable: true })
      Object.defineProperty(window, 'innerHeight', { value: 1080, writable: true })
      Object.defineProperty(window, 'devicePixelRatio', { value: 2, writable: true })

      const viewport = calculateViewportState()

      expect(viewport.width).toBe(1920)
      expect(viewport.height).toBe(1080)
      expect(viewport.devicePixelRatio).toBe(2)
      expect(viewport.isLandscape).toBe(true)
      expect(viewport.screenSizeRange).toBe('large')
    })

    test('应该正确分类 1366x768 为 medium', () => {
      Object.defineProperty(window, 'innerWidth', { value: 1366, writable: true })
      Object.defineProperty(window, 'innerHeight', { value: 768, writable: true })

      const viewport = calculateViewportState()
      expect(viewport.screenSizeRange).toBe('medium')
    })

    test('应该正确分类 1280x800 为 small', () => {
      Object.defineProperty(window, 'innerWidth', { value: 1280, writable: true })
      Object.defineProperty(window, 'innerHeight', { value: 800, writable: true })

      const viewport = calculateViewportState()
      expect(viewport.screenSizeRange).toBe('small')
    })

    test('应该识别竖屏方向', () => {
      Object.defineProperty(window, 'innerWidth', { value: 800, writable: true })
      Object.defineProperty(window, 'innerHeight', { value: 1280, writable: true })

      const viewport = calculateViewportState()
      expect(viewport.isLandscape).toBe(false)
    })
  })

  describe('getRecommendedLayoutMode', () => {
    test('large 屏幕应推荐 horizontal 布局', () => {
      expect(getRecommendedLayoutMode('large')).toBe('horizontal')
    })

    test('medium 屏幕应推荐 horizontal 布局', () => {
      expect(getRecommendedLayoutMode('medium')).toBe('horizontal')
    })

    test('small 屏幕应推荐 vertical 布局', () => {
      expect(getRecommendedLayoutMode('small')).toBe('vertical')
    })
  })
})

