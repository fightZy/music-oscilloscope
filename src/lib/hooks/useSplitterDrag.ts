/**
 * Splitter Drag Hook
 * 
 * 处理分隔线拖动逻辑（鼠标和触摸事件）
 * 
 * @feature 002-optimize-layout
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { LayoutMode } from '@specs/002-optimize-layout/contracts/layout-api'
import { clampSplitPosition } from '../storage/layoutStorage'

interface UseSplitterDragOptions {
  /**
   * 布局模式
   */
  mode: LayoutMode
  
  /**
   * 初始分隔线位置（百分比）
   */
  initialPosition: number
  
  /**
   * 容器元素引用
   */
  containerRef: React.RefObject<HTMLElement>
  
  /**
   * 拖动时的回调（实时更新）
   */
  onDrag?: (position: number) => void
  
  /**
   * 拖动结束时的回调（保存位置）
   */
  onDragEnd?: (position: number) => void
}

/**
 * 分隔线拖动 Hook
 * 
 * 提供鼠标和触摸拖动逻辑，支持位置限制和性能优化
 */
export function useSplitterDrag({
  mode,
  initialPosition,
  containerRef,
  onDrag,
  onDragEnd,
}: UseSplitterDragOptions) {
  const [isDragging, setIsDragging] = useState(false)
  const [currentPosition, setCurrentPosition] = useState(initialPosition)
  const startPositionRef = useRef<{ x: number; y: number } | null>(null)
  const startSplitPositionRef = useRef(initialPosition)
  const rafIdRef = useRef<number | null>(null)

  // 更新初始位置
  useEffect(() => {
    if (isDragging) return
    setCurrentPosition(initialPosition)
    startSplitPositionRef.current = initialPosition
  }, [initialPosition, isDragging])

  // 计算新的分隔线位置
  const calculateNewPosition = useCallback((clientX: number, clientY: number): number => {
    if (!containerRef.current || !startPositionRef.current) return currentPosition

    const container = containerRef.current
    const rect = container.getBoundingClientRect()
    
    if (mode === 'horizontal') {
      // 左右分栏：根据 X 坐标计算
      const deltaX = clientX - startPositionRef.current.x
      const containerWidth = rect.width
      const deltaPercent = (deltaX / containerWidth) * 100
      const newPosition = startSplitPositionRef.current + deltaPercent
      return clampSplitPosition(newPosition)
    } else {
      // 上下分栏：根据 Y 坐标计算
      const deltaY = clientY - startPositionRef.current.y
      const containerHeight = rect.height
      const deltaPercent = (deltaY / containerHeight) * 100
      const newPosition = startSplitPositionRef.current + deltaPercent
      return clampSplitPosition(newPosition)
    }
  }, [mode, containerRef, currentPosition])

  // 处理拖动开始
  const handleDragStart = useCallback((clientX: number, clientY: number) => {
    setIsDragging(true)
    startPositionRef.current = { x: clientX, y: clientY }
    startSplitPositionRef.current = currentPosition
  }, [currentPosition])

  // 处理拖动移动
  const handleDragMove = useCallback((clientX: number, clientY: number) => {
    if (!isDragging) return

    // 使用 requestAnimationFrame 节流，确保 60fps
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current)
    }

    rafIdRef.current = requestAnimationFrame(() => {
      const newPosition = calculateNewPosition(clientX, clientY)
      setCurrentPosition(newPosition)
      onDrag?.(newPosition)
    })
  }, [isDragging, calculateNewPosition, onDrag])

  // 处理拖动结束
  const handleDragStop = useCallback(() => {
    if (!isDragging) return

    setIsDragging(false)
    startPositionRef.current = null
    
    // 取消待处理的动画帧
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }

    // 触发拖动结束回调（保存位置）
    onDragEnd?.(currentPosition)
  }, [isDragging, currentPosition, onDragEnd])

  // 鼠标事件处理
  const handleMouseDown = useCallback((event: React.MouseEvent) => {
    event.preventDefault()
    handleDragStart(event.clientX, event.clientY)
  }, [handleDragStart])

  const handleMouseMove = useCallback((event: MouseEvent) => {
    handleDragMove(event.clientX, event.clientY)
  }, [handleDragMove])

  const handleMouseUp = useCallback(() => {
    handleDragStop()
  }, [handleDragStop])

  // 触摸事件处理
  const handleTouchStart = useCallback((event: React.TouchEvent) => {
    event.preventDefault() // 阻止默认滚动行为
    const touch = event.touches[0]
    if (touch) {
      handleDragStart(touch.clientX, touch.clientY)
    }
  }, [handleDragStart])

  const handleTouchMove = useCallback((event: TouchEvent) => {
    event.preventDefault() // 阻止默认滚动行为
    const touch = event.touches[0]
    if (touch) {
      handleDragMove(touch.clientX, touch.clientY)
    }
  }, [handleDragMove])

  const handleTouchEnd = useCallback(() => {
    handleDragStop()
  }, [handleDragStop])

  // 注册全局事件监听
  useEffect(() => {
    if (!isDragging) return

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleTouchEnd)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove, handleTouchEnd])

  // 清理 RAF
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
      }
    }
  }, [])

  return {
    isDragging,
    currentPosition,
    handleMouseDown,
    handleTouchStart,
  }
}

