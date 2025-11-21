/**
 * Layout API Contracts
 * 
 * 本文件定义布局优化功能的 TypeScript 接口和类型定义。
 * 这些接口作为前端组件、状态管理和存储层之间的契约。
 * 
 * @feature 002-optimize-layout
 * @date 2025-11-13
 * @phase Phase 1 - Contracts
 */

// ============================================================================
// 枚举类型
// ============================================================================

/**
 * 布局模式
 * 
 * - `horizontal`: 左右分栏布局（预览和配置左右排列）
 * - `vertical`: 上下分栏布局（预览和配置上下排列）
 * - `fullscreen`: 全屏预览模式（仅显示预览，配置面板隐藏）
 */
export type LayoutMode = 'horizontal' | 'vertical' | 'fullscreen'

/**
 * 屏幕尺寸范围分类
 * 
 * - `small`: < 1366px 宽度（平板、小笔记本、竖屏显示器）
 * - `medium`: 1366-1919px 宽度（标准笔记本、小桌面显示器）
 * - `large`: ≥ 1920px 宽度（宽屏桌面、2K/4K 显示器）
 */
export type ScreenSizeRange = 'small' | 'medium' | 'large'

/**
 * 分隔线方向
 * 
 * - `vertical`: 垂直分隔线（用于左右分栏）
 * - `horizontal`: 水平分隔线（用于上下分栏）
 */
export type SplitterOrientation = 'vertical' | 'horizontal'

// ============================================================================
// 核心数据接口
// ============================================================================

/**
 * 布局配置
 * 
 * 用户的布局偏好设置，持久化到 LocalStorage。
 * 
 * @example
 * ```typescript
 * const config: LayoutConfiguration = {
 *   mode: 'horizontal',
 *   splitPosition: 65,
 *   screenSizeRange: 'large',
 *   lastUpdated: Date.now(),
 *   autoSwitchEnabled: true
 * }
 * ```
 */
export interface LayoutConfiguration {
  /**
   * 布局模式
   * @default 'horizontal' (宽屏) 或 'vertical' (窄屏)
   */
  mode: LayoutMode

  /**
   * 分隔线位置（百分比）
   * @min 20
   * @max 80
   * @default 50
   */
  splitPosition: number

  /**
   * 屏幕尺寸范围分类
   * @computed 根据当前视口宽度自动计算
   */
  screenSizeRange: ScreenSizeRange

  /**
   * 最后更新时间戳（毫秒）
   * @example Date.now() // 1699876543210
   */
  lastUpdated: number

  /**
   * 是否启用自动切换布局模式
   * 当窗口尺寸变化时，根据屏幕尺寸范围自动切换布局模式
   * @default true
   */
  autoSwitchEnabled: boolean
}

/**
 * 视口状态
 * 
 * 当前浏览器窗口的实时状态，不持久化，用于响应式逻辑。
 * 
 * @example
 * ```typescript
 * const viewport: ViewportState = {
 *   width: 1920,
 *   height: 1080,
 *   devicePixelRatio: 2,
 *   isLandscape: true,
 *   screenSizeRange: 'large'
 * }
 * ```
 */
export interface ViewportState {
  /**
   * 视口宽度（像素）
   * @computed window.innerWidth
   */
  width: number

  /**
   * 视口高度（像素）
   * @computed window.innerHeight
   */
  height: number

  /**
   * 设备像素比
   * @computed window.devicePixelRatio
   * @typical 1, 1.5, 2, 3
   */
  devicePixelRatio: number

  /**
   * 是否横屏（宽度 > 高度）
   * @computed width > height
   */
  isLandscape: boolean

  /**
   * 屏幕尺寸范围分类
   * @computed 根据 width 计算
   */
  screenSizeRange: ScreenSizeRange
}

/**
 * 分隔线状态
 * 
 * 分隔线的拖动和交互状态，仅在运行时存在。
 * 
 * @example
 * ```typescript
 * const splitter: SplitterState = {
 *   isDragging: true,
 *   startPosition: 960,
 *   currentPosition: 65,
 *   minPosition: 20,
 *   maxPosition: 80,
 *   orientation: 'vertical'
 * }
 * ```
 */
export interface SplitterState {
  /**
   * 是否正在拖动
   */
  isDragging: boolean

  /**
   * 拖动开始时的位置（像素，鼠标或触摸点的 clientX/clientY）
   * 仅在拖动时有值
   */
  startPosition: number | null

  /**
   * 当前位置（百分比）
   * @min 20
   * @max 80
   */
  currentPosition: number

  /**
   * 最小位置（百分比）
   * @constant 20
   */
  minPosition: number

  /**
   * 最大位置（百分比）
   * @constant 80
   */
  maxPosition: number

  /**
   * 分隔线方向
   * @computed 根据 LayoutMode 计算
   */
  orientation: SplitterOrientation
}

// ============================================================================
// 多屏幕记忆扩展接口
// ============================================================================

/**
 * 布局偏好存储（多屏幕支持）
 * 
 * 为每个屏幕尺寸范围存储独立的布局配置。
 * LocalStorage Key: `music-oscilloscope:layout-preferences-v2`
 * 
 * @version 2
 * @since Phase 1
 */
export interface LayoutPreferencesStore {
  /**
   * 小屏幕配置（< 1366px）
   */
  small: LayoutConfiguration | null

  /**
   * 中屏幕配置（1366-1919px）
   */
  medium: LayoutConfiguration | null

  /**
   * 大屏幕配置（≥ 1920px）
   */
  large: LayoutConfiguration | null

  /**
   * 上次使用的屏幕尺寸范围
   * 用于迁移和恢复默认值
   */
  lastScreenSizeRange: ScreenSizeRange
}

// ============================================================================
// 工具函数接口
// ============================================================================

/**
 * 布局配置验证器
 * 
 * @param config - 待验证的布局配置
 * @returns 是否有效
 * @throws Error 如果配置无效
 */
export type ValidateLayoutConfiguration = (config: LayoutConfiguration) => boolean

/**
 * 视口状态计算器
 * 
 * @returns 当前视口状态
 */
export type CalculateViewportState = () => ViewportState

/**
 * 分隔线位置限制器
 * 
 * @param position - 原始位置（百分比）
 * @returns 限制在 [20, 80] 范围内的位置
 */
export type ClampSplitPosition = (position: number) => number

// ============================================================================
// 存储层接口
// ============================================================================

/**
 * 布局存储服务接口
 * 
 * 封装 LocalStorage 的读写操作，提供降级策略。
 */
export interface LayoutStorageService {
  /**
   * 保存布局配置
   * 
   * @param config - 布局配置
   * @returns 是否保存成功
   */
  save(config: LayoutConfiguration): boolean

  /**
   * 加载布局配置
   * 
   * @returns 布局配置，如果不存在或加载失败则返回 null
   */
  load(): LayoutConfiguration | null

  /**
   * 加载指定屏幕尺寸的布局配置
   * 
   * @param range - 屏幕尺寸范围
   * @returns 布局配置，如果不存在则返回 null
   */
  loadForScreenSize(range: ScreenSizeRange): LayoutConfiguration | null

  /**
   * 清除所有布局配置
   */
  clear(): void

  /**
   * 检查 LocalStorage 是否可用
   * 
   * @returns 是否可用
   */
  isAvailable(): boolean
}

// ============================================================================
// 状态管理接口（Zustand Store）
// ============================================================================

/**
 * 布局状态切片（Zustand Store）
 * 
 * 集成到现有的 `src/lib/state/store.ts` 中。
 */
export interface LayoutState {
  /**
   * 当前布局配置
   */
  layoutConfiguration: LayoutConfiguration

  /**
   * 当前视口状态
   */
  viewportState: ViewportState

  /**
   * 分隔线状态
   */
  splitterState: SplitterState

  /**
   * 设置布局模式
   * 
   * @param mode - 布局模式
   */
  setLayoutMode: (mode: LayoutMode) => void

  /**
   * 设置分隔线位置
   * 
   * @param position - 位置（百分比）
   */
  setSplitPosition: (position: number) => void

  /**
   * 切换布局模式（循环切换）
   * 
   * horizontal → vertical → fullscreen → horizontal
   */
  toggleLayoutMode: () => void

  /**
   * 重置布局到默认状态
   */
  resetLayout: () => void

  /**
   * 更新视口状态
   * 
   * @param viewport - 新的视口状态
   */
  updateViewportState: (viewport: ViewportState) => void

  /**
   * 开始拖动分隔线
   * 
   * @param startPosition - 拖动开始位置（像素）
   */
  startDragging: (startPosition: number) => void

  /**
   * 更新拖动位置
   * 
   * @param currentPosition - 当前位置（像素）
   */
  updateDragging: (currentPosition: number) => void

  /**
   * 结束拖动
   */
  endDragging: () => void

  /**
   * 加载布局配置（从 LocalStorage）
   */
  loadLayoutPreferences: () => void

  /**
   * 保存布局配置（到 LocalStorage）
   */
  saveLayoutPreferences: () => void
}

// ============================================================================
// React Hook 接口
// ============================================================================

/**
 * 布局偏好持久化 Hook 返回值
 */
export interface UseLayoutPreferencesReturn {
  /**
   * 当前布局配置
   */
  config: LayoutConfiguration

  /**
   * 更新布局配置
   * 
   * @param updates - 部分更新
   */
  updateConfig: (updates: Partial<LayoutConfiguration>) => void

  /**
   * 重置到默认配置
   */
  reset: () => void

  /**
   * 是否已加载
   */
  isLoaded: boolean
}

/**
 * 响应式布局 Hook 返回值
 */
export interface UseResponsiveLayoutReturn {
  /**
   * 当前视口状态
   */
  viewport: ViewportState

  /**
   * 推荐的布局模式（根据屏幕尺寸）
   */
  recommendedMode: LayoutMode

  /**
   * 是否应该显示布局切换提示
   */
  shouldShowLayoutHint: boolean
}

/**
 * 分隔线拖动 Hook 返回值
 */
export interface UseSplitterDragReturn {
  /**
   * 分隔线状态
   */
  state: SplitterState

  /**
   * 鼠标按下事件处理器
   */
  handleMouseDown: (event: React.MouseEvent) => void

  /**
   * 触摸开始事件处理器
   */
  handleTouchStart: (event: React.TouchEvent) => void

  /**
   * 键盘事件处理器（无障碍支持）
   */
  handleKeyDown: (event: React.KeyboardEvent) => void

  /**
   * 分隔线 ref
   */
  splitterRef: React.RefObject<HTMLDivElement>
}

// ============================================================================
// 组件 Props 接口
// ============================================================================

/**
 * SplitLayout 组件 Props
 */
export interface SplitLayoutProps {
  /**
   * 布局模式
   * @default 'horizontal'
   */
  mode?: LayoutMode

  /**
   * 分隔线初始位置（百分比）
   * @default 50
   */
  initialSplitPosition?: number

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
   * 类名（用于自定义样式）
   */
  className?: string
}

/**
 * Splitter 组件 Props
 */
export interface SplitterProps {
  /**
   * 分隔线方向
   */
  orientation: SplitterOrientation

  /**
   * 当前位置（百分比）
   */
  position: number

  /**
   * 是否正在拖动
   */
  isDragging: boolean

  /**
   * 拖动开始回调
   */
  onDragStart: (startPosition: number) => void

  /**
   * 拖动中回调
   */
  onDragMove: (currentPosition: number) => void

  /**
   * 拖动结束回调
   */
  onDragEnd: () => void

  /**
   * 键盘操作回调
   */
  onKeyboardAdjust: (delta: number) => void

  /**
   * 类名
   */
  className?: string
}

/**
 * LayoutModeSwitcher 组件 Props
 */
export interface LayoutModeSwitcherProps {
  /**
   * 当前布局模式
   */
  currentMode: LayoutMode

  /**
   * 模式切换回调
   */
  onModeChange: (mode: LayoutMode) => void

  /**
   * 是否显示为紧凑模式（仅图标）
   * @default false
   */
  compact?: boolean

  /**
   * 类名
   */
  className?: string
}

/**
 * FullScreenPreview 组件 Props
 */
export interface FullScreenPreviewProps {
  /**
   * 预览内容
   */
  children: React.ReactNode

  /**
   * 是否处于全屏模式
   */
  isFullscreen: boolean

  /**
   * 退出全屏回调
   */
  onExit: () => void

  /**
   * 快捷键提示文本
   * @default '按 ESC 退出全屏'
   */
  exitHintText?: string

  /**
   * 类名
   */
  className?: string
}

// ============================================================================
// 常量定义
// ============================================================================

/**
 * 布局常量
 */
export const LAYOUT_CONSTANTS = {
  /**
   * 分隔线位置最小值（百分比）
   */
  MIN_SPLIT_POSITION: 20,

  /**
   * 分隔线位置最大值（百分比）
   */
  MAX_SPLIT_POSITION: 80,

  /**
   * 分隔线位置默认值（百分比）
   */
  DEFAULT_SPLIT_POSITION: 50,

  /**
   * 分隔线拖动区域宽度（像素）
   */
  SPLITTER_WIDTH: 8,

  /**
   * 触摸目标最小尺寸（像素）
   */
  TOUCH_TARGET_MIN_SIZE: 44,

  /**
   * 布局切换动画时长（毫秒）
   */
  LAYOUT_TRANSITION_DURATION: 300,

  /**
   * 窗口 resize 防抖时长（毫秒）
   */
  RESIZE_DEBOUNCE_DELAY: 150,

  /**
   * 分隔线拖动节流间隔（毫秒）
   */
  DRAG_THROTTLE_INTERVAL: 16, // ~60fps

  /**
   * 键盘调整步进（百分比）
   */
  KEYBOARD_ADJUST_STEP: 5,

  /**
   * 键盘调整精细步进（百分比，按住 Shift）
   */
  KEYBOARD_ADJUST_FINE_STEP: 1,

  /**
   * 屏幕尺寸断点
   */
  BREAKPOINTS: {
    SMALL_MAX: 1365,
    MEDIUM_MIN: 1366,
    MEDIUM_MAX: 1919,
    LARGE_MIN: 1920,
  },

  /**
   * LocalStorage Keys
   */
  STORAGE_KEYS: {
    LAYOUT_PREFERENCES: 'music-oscilloscope:layout-preferences',
    LAYOUT_PREFERENCES_V2: 'music-oscilloscope:layout-preferences-v2',
  },
} as const

/**
 * 默认布局配置
 */
export const DEFAULT_LAYOUT_CONFIGURATION: LayoutConfiguration = {
  mode: 'horizontal',
  splitPosition: 50,
  screenSizeRange: 'large',
  lastUpdated: Date.now(),
  autoSwitchEnabled: true,
}

/**
 * 默认视口状态
 */
export const DEFAULT_VIEWPORT_STATE: ViewportState = {
  width: 1920,
  height: 1080,
  devicePixelRatio: 1,
  isLandscape: true,
  screenSizeRange: 'large',
}

/**
 * 默认分隔线状态
 */
export const DEFAULT_SPLITTER_STATE: SplitterState = {
  isDragging: false,
  startPosition: null,
  currentPosition: 50,
  minPosition: 20,
  maxPosition: 80,
  orientation: 'vertical',
}

// ============================================================================
// 类型守卫
// ============================================================================

/**
 * 检查是否为有效的布局模式
 */
export function isValidLayoutMode(value: unknown): value is LayoutMode {
  return typeof value === 'string' && ['horizontal', 'vertical', 'fullscreen'].includes(value)
}

/**
 * 检查是否为有效的屏幕尺寸范围
 */
export function isValidScreenSizeRange(value: unknown): value is ScreenSizeRange {
  return typeof value === 'string' && ['small', 'medium', 'large'].includes(value)
}

/**
 * 检查是否为有效的布局配置
 */
export function isValidLayoutConfiguration(value: unknown): value is LayoutConfiguration {
  if (typeof value !== 'object' || value === null) return false
  
  const config = value as Partial<LayoutConfiguration>
  
  return (
    isValidLayoutMode(config.mode) &&
    typeof config.splitPosition === 'number' &&
    config.splitPosition >= 20 &&
    config.splitPosition <= 80 &&
    isValidScreenSizeRange(config.screenSizeRange) &&
    typeof config.lastUpdated === 'number' &&
    typeof config.autoSwitchEnabled === 'boolean'
  )
}

