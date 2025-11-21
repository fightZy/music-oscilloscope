/**
 * Split Layout Component
 * 
 * 分栏布局容器，支持左右/上下分栏模式
 * 
 * @feature 002-optimize-layout
 */

import React, { useCallback, useEffect, useRef } from 'react'
import type { LayoutMode } from '@specs/002-optimize-layout/contracts/layout-api'
import { useStore } from '@/lib/state/store'
import { useSplitterDrag } from '@/lib/hooks/useSplitterDrag'
import { Splitter } from './Splitter'
import '@/styles/layout.css'

export interface SplitLayoutProps {
  /**
   * 预览区域内容
   */
  previewContent: React.ReactNode
  
  /**
   * 配置面板内容
   */
  configContent: React.ReactNode
  
  /**
   * 布局模式变化回调
   */
  onModeChange?: (mode: LayoutMode) => void
  
  /**
   * 分隔线位置变化回调
   */
  onSplitPositionChange?: (position: number) => void
  
  /**
   * 自定义类名
   */
  className?: string
}

/**
 * 分栏布局容器组件
 * 
 * 根据当前布局模式渲染左右或上下分栏布局
 * 
 * @example
 * ```tsx
 * <SplitLayout
 *   previewContent={<Canvas />}
 *   configContent={<ParameterPanel />}
 *   onModeChange={(mode) => console.log('布局变化:', mode)}
 * />
 * ```
 */
export function SplitLayout({
  previewContent,
  configContent,
  onModeChange,
  onSplitPositionChange,
  className = '',
}: SplitLayoutProps) {
  const layoutRef = useRef<HTMLDivElement>(null)
  const { layoutConfiguration, setLayoutConfiguration, saveLayoutPreferences } = useStore()
  const { mode, splitPosition } = layoutConfiguration

  // 拖动处理
  const handleDrag = useCallback((position: number) => {
    // 实时更新位置（不保存）
    setLayoutConfiguration({ splitPosition: position })
    onSplitPositionChange?.(position)
  }, [setLayoutConfiguration, onSplitPositionChange])

  const handleDragEnd = useCallback((position: number) => {
    // 拖动结束，保存位置到 LocalStorage
    setLayoutConfiguration({ splitPosition: position })
    saveLayoutPreferences()
    onSplitPositionChange?.(position)
  }, [setLayoutConfiguration, saveLayoutPreferences, onSplitPositionChange])

  // 使用拖动 Hook
  const {
    isDragging,
    currentPosition,
    handleMouseDown,
    handleTouchStart,
  } = useSplitterDrag({
    mode,
    initialPosition: splitPosition,
    containerRef: layoutRef,
    onDrag: handleDrag,
    onDragEnd: handleDragEnd,
  })

  // 监听布局模式变化
  useEffect(() => {
    onModeChange?.(mode)
  }, [mode, onModeChange])

  // 应用布局样式变量（使用 currentPosition 支持实时拖动）
  useEffect(() => {
    if (!layoutRef.current) return

    const position = isDragging ? currentPosition : splitPosition
    const leftWidth = `${position}%`
    const rightWidth = `${100 - position}%`
    const topHeight = `${position}%`
    const bottomHeight = `${100 - position}%`

    if (mode === 'horizontal') {
      layoutRef.current.style.setProperty('--left-width', leftWidth)
      layoutRef.current.style.setProperty('--right-width', rightWidth)
    } else if (mode === 'vertical') {
      layoutRef.current.style.setProperty('--top-height', topHeight)
      layoutRef.current.style.setProperty('--bottom-height', bottomHeight)
    }
  }, [mode, splitPosition, currentPosition, isDragging])

  // 全屏模式下只显示预览
  if (mode === 'fullscreen') {
    return (
      <div className={`split-layout fullscreen ${className}`}>
        <div className="layout-panel preview">
          {previewContent}
        </div>
      </div>
    )
  }

  return (
    <div 
      ref={layoutRef}
      className={`split-layout ${mode} ${isDragging ? 'is-dragging' : ''} ${className}`}
      data-testid="split-layout"
    >
      {/* 预览区域 */}
      <div className="layout-panel preview" data-testid="preview-panel">
        {previewContent}
      </div>

      {/* 可拖动分隔线 */}
      <Splitter
        orientation={mode === 'horizontal' ? 'vertical' : 'horizontal'}
        isDragging={isDragging}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      />

      {/* 配置面板 */}
      <div className="layout-panel config" data-testid="config-panel">
        {configContent}
      </div>
    </div>
  )
}

