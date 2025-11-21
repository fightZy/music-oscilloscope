/**
 * Layout Storage Unit Tests
 * 
 * 测试布局存储服务的核心功能
 * 
 * @feature 002-optimize-layout
 */

import { describe, test, expect, beforeEach, afterEach } from 'vitest'
import {
  saveLayoutConfiguration,
  loadLayoutConfiguration,
  validateLayoutConfiguration,
  clampSplitPosition,
  getDefaultLayoutConfiguration,
  clearLayoutConfiguration,
} from '@/lib/storage/layoutStorage'
import type { LayoutConfiguration } from '@specs/002-optimize-layout/contracts/layout-api'

describe('Layout Storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('saveLayoutConfiguration', () => {
    test('应该成功保存布局配置到 LocalStorage', () => {
      const config: LayoutConfiguration = {
        mode: 'horizontal',
        splitPosition: 60,
        screenSizeRange: 'large',
        lastUpdated: Date.now(),
        autoSwitchEnabled: true,
      }

      saveLayoutConfiguration(config)
      const saved = localStorage.getItem('music-oscilloscope:layout-preferences')
      
      expect(saved).toBeTruthy()
      const parsed = JSON.parse(saved!)
      expect(parsed.version).toBe('v1')
      expect(parsed.config).toMatchObject(config)
    })
  })

  describe('loadLayoutConfiguration', () => {
    test('应该成功加载已保存的配置', () => {
      const config: LayoutConfiguration = {
        mode: 'vertical',
        splitPosition: 50,
        screenSizeRange: 'medium',
        lastUpdated: Date.now(),
        autoSwitchEnabled: false,
      }

      saveLayoutConfiguration(config)
      const loaded = loadLayoutConfiguration()

      expect(loaded).toMatchObject(config)
    })

    test('未保存时应返回 null', () => {
      const loaded = loadLayoutConfiguration()
      expect(loaded).toBeNull()
    })

    test('版本不匹配时应返回 null', () => {
      localStorage.setItem('music-oscilloscope:layout-preferences', JSON.stringify({
        version: 'v0',
        config: { mode: 'horizontal' }
      }))

      const loaded = loadLayoutConfiguration()
      expect(loaded).toBeNull()
    })
  })

  describe('validateLayoutConfiguration', () => {
    test('应该接受有效的配置', () => {
      const config = {
        mode: 'horizontal',
        splitPosition: 50,
        screenSizeRange: 'large',
        lastUpdated: Date.now(),
        autoSwitchEnabled: true,
      }

      const validated = validateLayoutConfiguration(config)
      expect(validated).toEqual(config)
    })

    test('应该拒绝无效的 mode', () => {
      const config = {
        mode: 'invalid',
        splitPosition: 50,
        screenSizeRange: 'large',
        lastUpdated: Date.now(),
        autoSwitchEnabled: true,
      }

      const validated = validateLayoutConfiguration(config)
      expect(validated).toBeNull()
    })

    test('应该拒绝超出范围的 splitPosition', () => {
      const config1 = {
        mode: 'horizontal',
        splitPosition: 15, // < 20
        screenSizeRange: 'large',
        lastUpdated: Date.now(),
        autoSwitchEnabled: true,
      }

      expect(validateLayoutConfiguration(config1)).toBeNull()

      const config2 = {
        mode: 'horizontal',
        splitPosition: 85, // > 80
        screenSizeRange: 'large',
        lastUpdated: Date.now(),
        autoSwitchEnabled: true,
      }

      expect(validateLayoutConfiguration(config2)).toBeNull()
    })
  })

  describe('clampSplitPosition', () => {
    test('应该限制在 20-80 范围内', () => {
      expect(clampSplitPosition(15)).toBe(20)
      expect(clampSplitPosition(50)).toBe(50)
      expect(clampSplitPosition(90)).toBe(80)
    })

    test('边界值应该有效', () => {
      expect(clampSplitPosition(20)).toBe(20)
      expect(clampSplitPosition(80)).toBe(80)
    })
  })

  describe('getDefaultLayoutConfiguration', () => {
    test('small 屏幕应默认 vertical 布局', () => {
      const config = getDefaultLayoutConfiguration('small')
      expect(config.mode).toBe('vertical')
      expect(config.splitPosition).toBe(50)
      expect(config.screenSizeRange).toBe('small')
      expect(config.autoSwitchEnabled).toBe(true)
    })

    test('medium 屏幕应默认 horizontal 布局', () => {
      const config = getDefaultLayoutConfiguration('medium')
      expect(config.mode).toBe('horizontal')
    })

    test('large 屏幕应默认 horizontal 布局', () => {
      const config = getDefaultLayoutConfiguration('large')
      expect(config.mode).toBe('horizontal')
    })
  })

  describe('clearLayoutConfiguration', () => {
    test('应该清除已保存的配置', () => {
      const config: LayoutConfiguration = {
        mode: 'horizontal',
        splitPosition: 60,
        screenSizeRange: 'large',
        lastUpdated: Date.now(),
        autoSwitchEnabled: true,
      }

      saveLayoutConfiguration(config)
      expect(loadLayoutConfiguration()).toBeTruthy()

      clearLayoutConfiguration()
      expect(loadLayoutConfiguration()).toBeNull()
    })
  })
})

