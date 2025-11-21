/**
 * Layout Storage Service
 * 
 * 提供布局配置的持久化存储服务（LocalStorage）
 * 
 * @feature 002-optimize-layout
 */

import type { LayoutConfiguration, ScreenSizeRange } from '@specs/002-optimize-layout/contracts/layout-api'

const STORAGE_KEY = 'music-oscilloscope:layout-preferences'
const STORAGE_VERSION = 'v1'

/**
 * 保存布局配置到 LocalStorage
 */
export function saveLayoutConfiguration(config: LayoutConfiguration): void {
  try {
    const data = {
      version: STORAGE_VERSION,
      config,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (error) {
    console.error('Failed to save layout configuration:', error)
    // 降级：使用内存存储（刷新后丢失）
  }
}

/**
 * 从 LocalStorage 加载布局配置
 */
export function loadLayoutConfiguration(): LayoutConfiguration | null {
  try {
    const json = localStorage.getItem(STORAGE_KEY)
    if (!json) return null
    
    const data = JSON.parse(json)
    if (data.version !== STORAGE_VERSION) {
      console.warn('Layout configuration version mismatch, resetting to default')
      return null
    }
    
    return validateLayoutConfiguration(data.config)
  } catch (error) {
    console.error('Failed to load layout configuration:', error)
    return null
  }
}

/**
 * 验证布局配置的有效性
 */
export function validateLayoutConfiguration(config: any): LayoutConfiguration | null {
  if (!config || typeof config !== 'object') return null
  
  const { mode, splitPosition, screenSizeRange, lastUpdated, autoSwitchEnabled } = config
  
  // 验证必需字段
  if (!['horizontal', 'vertical', 'fullscreen'].includes(mode)) return null
  if (typeof splitPosition !== 'number' || splitPosition < 20 || splitPosition > 80) return null
  if (!['small', 'medium', 'large'].includes(screenSizeRange)) return null
  if (typeof lastUpdated !== 'number') return null
  if (typeof autoSwitchEnabled !== 'boolean') return null
  
  return config as LayoutConfiguration
}

/**
 * 限制分隔线位置在有效范围内（20-80%）
 */
export function clampSplitPosition(position: number): number {
  return Math.max(20, Math.min(80, position))
}

/**
 * 获取默认布局配置（根据屏幕尺寸）
 */
export function getDefaultLayoutConfiguration(screenSizeRange: ScreenSizeRange): LayoutConfiguration {
  return {
    mode: screenSizeRange === 'small' ? 'vertical' : 'horizontal',
    splitPosition: 50,
    screenSizeRange,
    lastUpdated: Date.now(),
    autoSwitchEnabled: true,
  }
}

/**
 * 清除布局配置
 */
export function clearLayoutConfiguration(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error('Failed to clear layout configuration:', error)
  }
}

