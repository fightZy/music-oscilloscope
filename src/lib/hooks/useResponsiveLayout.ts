/**
 * Responsive Layout Hook
 * 
 * 监听视口变化，计算屏幕尺寸范围，提供响应式布局逻辑
 * 
 * @feature 002-optimize-layout
 */

import { useEffect, useState, useCallback } from 'react'
import type { ViewportState, ScreenSizeRange, LayoutMode } from '@specs/002-optimize-layout/contracts/layout-api'

/**
 * 计算当前视口状态
 */
export function calculateViewportState(): ViewportState {
  if (typeof window === 'undefined') {
    const width = 1920
    const height = 1080
    return {
      width,
      height,
      devicePixelRatio: 1,
      isLandscape: width > height,
      screenSizeRange: 'large',
    }
  }

  const width = window.innerWidth
  const height = window.innerHeight
  
  return {
    width,
    height,
    devicePixelRatio: window.devicePixelRatio || 1,
    isLandscape: width > height,
    screenSizeRange: 
      width >= 1920 ? 'large' :
      width >= 1366 ? 'medium' :
      'small'
  }
}

/**
 * 根据屏幕尺寸推荐布局模式
 */
export function getRecommendedLayoutMode(screenSizeRange: ScreenSizeRange): LayoutMode {
  switch (screenSizeRange) {
    case 'large':
      return 'horizontal'
    case 'medium':
      return 'horizontal' // 可切换
    case 'small':
      return 'vertical'
  }
}

interface UseResponsiveLayoutOptions {
  /**
   * resize 事件防抖延迟（毫秒）
   * @default 150
   */
  debounceDelay?: number
  
  /**
   * 当屏幕尺寸范围变化时的回调
   */
  onScreenSizeRangeChange?: (range: ScreenSizeRange) => void
}

/**
 * 响应式布局 Hook
 * 
 * 监听窗口尺寸变化，提供视口状态和推荐布局模式
 * 
 * @example
 * ```tsx
 * const { viewport, recommendedMode } = useResponsiveLayout({
 *   onScreenSizeRangeChange: (range) => {
 *     console.log('屏幕尺寸变化:', range)
 *   }
 * })
 * ```
 */
export function useResponsiveLayout(options: UseResponsiveLayoutOptions = {}) {
  const { debounceDelay = 150, onScreenSizeRangeChange } = options
  
  const [viewport, setViewport] = useState<ViewportState>(calculateViewportState)
  const [prevScreenSizeRange, setPrevScreenSizeRange] = useState<ScreenSizeRange>(viewport.screenSizeRange)
  
  const handleResize = useCallback(() => {
    const newViewport = calculateViewportState()
    setViewport(newViewport)
    
    // 检测屏幕尺寸范围变化
    if (newViewport.screenSizeRange !== prevScreenSizeRange) {
      setPrevScreenSizeRange(newViewport.screenSizeRange)
      onScreenSizeRangeChange?.(newViewport.screenSizeRange)
    }
  }, [prevScreenSizeRange, onScreenSizeRangeChange])
  
  useEffect(() => {
    let timeoutId: number | undefined

    if (typeof window === 'undefined') {
      return
    }
    
    const debouncedResize = () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
      timeoutId = window.setTimeout(handleResize, debounceDelay)
    }
    
    window.addEventListener('resize', debouncedResize)
    
    return () => {
      window.removeEventListener('resize', debouncedResize)
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
    }
  }, [handleResize, debounceDelay])
  
  const recommendedMode = getRecommendedLayoutMode(viewport.screenSizeRange)
  
  return {
    viewport,
    recommendedMode,
    shouldShowLayoutHint: false, // TODO: 实现布局提示逻辑
  }
}

