/**
 * Splitter Component
 * 
 * 可拖动的分隔线组件
 * 
 * @feature 002-optimize-layout
 */

import React, { useRef } from 'react'
import type { SplitterOrientation } from '@specs/002-optimize-layout/contracts/layout-api'
import '@/styles/layout.css'

export interface SplitterProps {
  /**
   * 分隔线方向
   */
  orientation: SplitterOrientation
  
  /**
   * 是否正在拖动
   */
  isDragging?: boolean
  
  /**
   * 鼠标按下事件
   */
  onMouseDown?: (event: React.MouseEvent<HTMLDivElement>) => void
  
  /**
   * 触摸开始事件
   */
  onTouchStart?: (event: React.TouchEvent<HTMLDivElement>) => void
  
  /**
   * 自定义类名
   */
  className?: string
}

/**
 * 可拖动分隔线组件
 * 
 * 支持鼠标和触摸拖动，提供视觉反馈和无障碍支持
 */
export function Splitter({
  orientation,
  isDragging = false,
  onMouseDown,
  onTouchStart,
  className = '',
}: SplitterProps) {
  const splitterRef = useRef<HTMLDivElement>(null)

  const splitterClasses = [
    'splitter',
    orientation,
    isDragging ? 'is-dragging' : '',
    className,
  ].filter(Boolean).join(' ')

  return (
    <div
      ref={splitterRef}
      className={splitterClasses}
      role="separator"
      aria-orientation={orientation === 'vertical' ? 'vertical' : 'horizontal'}
      aria-label={`拖动分隔线调整布局比例`}
      tabIndex={0}
      onMouseDown={onMouseDown}
      onTouchStart={onTouchStart}
      data-testid="splitter"
    />
  )
}

