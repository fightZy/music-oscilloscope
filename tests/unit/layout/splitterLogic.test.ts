/**
 * Splitter Logic Unit Tests
 * 
 * 测试分隔线拖动逻辑和位置计算
 * 
 * @feature 002-optimize-layout
 */

import { describe, test, expect } from 'vitest'
import { clampSplitPosition } from '@/lib/storage/layoutStorage'

describe('Splitter Logic', () => {
  describe('位置限制', () => {
    test('应该限制最小位置为 20%', () => {
      expect(clampSplitPosition(0)).toBe(20)
      expect(clampSplitPosition(10)).toBe(20)
      expect(clampSplitPosition(19)).toBe(20)
    })

    test('应该限制最大位置为 80%', () => {
      expect(clampSplitPosition(100)).toBe(80)
      expect(clampSplitPosition(85)).toBe(80)
      expect(clampSplitPosition(81)).toBe(80)
    })

    test('有效范围内的值应保持不变', () => {
      expect(clampSplitPosition(20)).toBe(20)
      expect(clampSplitPosition(50)).toBe(50)
      expect(clampSplitPosition(80)).toBe(80)
    })
  })

  describe('位置计算', () => {
    test('应该正确计算百分比位置', () => {
      const containerWidth = 1920
      const mousePosition = 960

      const percent = (mousePosition / containerWidth) * 100
      expect(percent).toBe(50)
    })

    test('应该处理边缘情况', () => {
      const containerWidth = 1920
      
      // 0% 应被限制为 20%
      const left = (0 / containerWidth) * 100
      expect(clampSplitPosition(left)).toBe(20)
      
      // 100% 应被限制为 80%
      const right = (1920 / containerWidth) * 100
      expect(clampSplitPosition(right)).toBe(80)
    })
  })

  describe('拖动增量计算', () => {
    test('应该根据拖动距离计算新位置', () => {
      const containerWidth = 1920
      const startPosition = 50 // 50%
      const dragDelta = 192 // 向右拖动 192px

      const deltaPercent = (dragDelta / containerWidth) * 100
      const newPosition = startPosition + deltaPercent

      expect(newPosition).toBe(60)
      expect(clampSplitPosition(newPosition)).toBe(60)
    })

    test('应该处理负增量（向左拖动）', () => {
      const containerWidth = 1920
      const startPosition = 50
      const dragDelta = -192

      const deltaPercent = (dragDelta / containerWidth) * 100
      const newPosition = startPosition + deltaPercent

      expect(newPosition).toBe(40)
    })
  })
})

