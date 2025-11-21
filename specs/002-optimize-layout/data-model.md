# Data Model: 单屏交互布局优化

**Feature**: 002-optimize-layout  
**Date**: 2025-11-13  
**Status**: Phase 1 Design

## 概述

本文档定义布局优化功能的核心数据模型，包括实体、字段、关系、验证规则和状态转换。

---

## 实体定义

### 1. LayoutConfiguration（布局配置）

**描述**：用户的布局偏好设置，持久化到 LocalStorage。

**字段**：

| 字段名 | 类型 | 必需 | 默认值 | 描述 | 验证规则 |
|--------|------|------|--------|------|----------|
| `mode` | `LayoutMode` | ✅ | `'horizontal'` | 布局模式（左右/上下/全屏） | 枚举值：`'horizontal' \| 'vertical' \| 'fullscreen'` |
| `splitPosition` | `number` | ✅ | `50` | 分隔线位置（百分比） | 范围：20-80（包含边界） |
| `screenSizeRange` | `ScreenSizeRange` | ✅ | 自动检测 | 屏幕尺寸范围分类 | 枚举值：`'small' \| 'medium' \| 'large'` |
| `lastUpdated` | `number` | ✅ | `Date.now()` | 最后更新时间戳（毫秒） | 正整数 |
| `autoSwitchEnabled` | `boolean` | ✅ | `true` | 是否自动切换布局模式 | - |

**验证规则**：

```typescript
function validateLayoutConfiguration(config: LayoutConfiguration): boolean {
  // 1. splitPosition 必须在 [20, 80] 范围内
  if (config.splitPosition < 20 || config.splitPosition > 80) {
    throw new Error('splitPosition must be between 20 and 80')
  }
  
  // 2. lastUpdated 必须是有效的时间戳
  if (!Number.isInteger(config.lastUpdated) || config.lastUpdated < 0) {
    throw new Error('lastUpdated must be a positive integer')
  }
  
  // 3. 全屏模式下 splitPosition 应设为 100（仅预览可见）
  if (config.mode === 'fullscreen' && config.splitPosition !== 100) {
    console.warn('Fullscreen mode should set splitPosition to 100')
  }
  
  return true
}
```

**状态转换**：

```mermaid
stateDiagram-v2
    [*] --> horizontal: 默认（宽屏）
    [*] --> vertical: 默认（窄屏）
    
    horizontal --> vertical: 用户切换/屏幕缩小
    vertical --> horizontal: 用户切换/屏幕扩大
    horizontal --> fullscreen: 用户切换
    vertical --> fullscreen: 用户切换
    fullscreen --> horizontal: ESC/用户切换（宽屏）
    fullscreen --> vertical: ESC/用户切换（窄屏）
```

**示例**：

```json
{
  "mode": "horizontal",
  "splitPosition": 65,
  "screenSizeRange": "large",
  "lastUpdated": 1699876543210,
  "autoSwitchEnabled": true
}
```

---

### 2. ViewportState（视口状态）

**描述**：当前浏览器窗口的实时状态，不持久化，用于响应式逻辑。

**字段**：

| 字段名 | 类型 | 必需 | 默认值 | 描述 | 验证规则 |
|--------|------|------|--------|------|----------|
| `width` | `number` | ✅ | `window.innerWidth` | 视口宽度（像素） | 正整数 |
| `height` | `number` | ✅ | `window.innerHeight` | 视口高度（像素） | 正整数 |
| `devicePixelRatio` | `number` | ✅ | `window.devicePixelRatio` | 设备像素比 | 正数，通常为 1, 1.5, 2, 3 |
| `isLandscape` | `boolean` | ✅ | 计算得出 | 是否横屏（宽度 > 高度） | - |
| `screenSizeRange` | `ScreenSizeRange` | ✅ | 计算得出 | 根据宽度计算的尺寸范围 | `'small' \| 'medium' \| 'large'` |

**计算规则**：

```typescript
function calculateViewportState(): ViewportState {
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
```

**响应式断点**：

| 屏幕尺寸范围 | 宽度范围（px） | 默认布局模式 | 典型设备 |
|-------------|--------------|------------|---------|
| `small` | < 1366 | `vertical` | iPad、小笔记本、竖屏显示器 |
| `medium` | 1366 - 1919 | `horizontal`（可选 `vertical`） | 标准笔记本、小桌面显示器 |
| `large` | ≥ 1920 | `horizontal` | 宽屏桌面、2K/4K 显示器 |

**示例**：

```json
{
  "width": 1920,
  "height": 1080,
  "devicePixelRatio": 2,
  "isLandscape": true,
  "screenSizeRange": "large"
}
```

---

### 3. SplitterState（分隔线状态）

**描述**：分隔线的拖动和交互状态，仅在运行时存在。

**字段**：

| 字段名 | 类型 | 必需 | 默认值 | 描述 | 验证规则 |
|--------|------|------|--------|------|----------|
| `isDragging` | `boolean` | ✅ | `false` | 是否正在拖动 | - |
| `startPosition` | `number` | ❌ | `null` | 拖动开始时的位置（像素） | 仅在拖动时有值 |
| `currentPosition` | `number` | ✅ | 继承自 `LayoutConfiguration.splitPosition` | 当前位置（百分比） | 范围：20-80 |
| `minPosition` | `number` | ✅ | `20` | 最小位置（百分比） | 固定值 |
| `maxPosition` | `number` | ✅ | `80` | 最大位置（百分比） | 固定值 |
| `orientation` | `'vertical' \| 'horizontal'` | ✅ | 根据 `LayoutMode` 计算 | 分隔线方向 | `'vertical'`（左右分栏）或 `'horizontal'`（上下分栏） |

**状态转换**：

```mermaid
stateDiagram-v2
    [*] --> Idle: 初始化
    Idle --> Dragging: onMouseDown / onTouchStart
    Dragging --> Dragging: onMouseMove / onTouchMove（更新位置）
    Dragging --> Idle: onMouseUp / onTouchEnd（保存位置）
    Idle --> Idle: 键盘操作（直接更新位置）
```

**交互逻辑**：

```typescript
// 拖动开始
function handleDragStart(event: React.MouseEvent | React.TouchEvent) {
  const clientX = 'touches' in event ? event.touches[0].clientX : event.clientX
  splitterState.isDragging = true
  splitterState.startPosition = clientX
}

// 拖动中
function handleDragMove(event: MouseEvent | TouchEvent) {
  if (!splitterState.isDragging) return
  
  const clientX = 'touches' in event ? event.touches[0].clientX : event.clientX
  const delta = clientX - splitterState.startPosition!
  const newPosition = clamp(
    calculateNewPosition(delta),
    splitterState.minPosition,
    splitterState.maxPosition
  )
  
  splitterState.currentPosition = newPosition
}

// 拖动结束
function handleDragEnd() {
  splitterState.isDragging = false
  splitterState.startPosition = null
  // 保存到 LayoutConfiguration
  saveLayoutConfiguration({ splitPosition: splitterState.currentPosition })
}
```

---

### 4. LayoutMode（枚举）

**描述**：可用的布局模式。

**值**：

| 值 | 描述 | UI 表现 |
|----|------|---------|
| `horizontal` | 左右分栏 | 预览在左，配置在右（或反之） |
| `vertical` | 上下分栏 | 预览在上，配置在下（或反之） |
| `fullscreen` | 全屏预览 | 仅显示预览，配置面板隐藏（快捷键呼出） |

---

### 5. ScreenSizeRange（枚举）

**描述**：屏幕尺寸分类。

**值**：

| 值 | 宽度范围（px） | 典型设备 |
|----|--------------|---------|
| `small` | < 1366 | 平板、小笔记本、竖屏显示器 |
| `medium` | 1366 - 1919 | 标准笔记本、小桌面显示器 |
| `large` | ≥ 1920 | 宽屏桌面、2K/4K 显示器 |

---

## 关系图

```mermaid
classDiagram
    class LayoutConfiguration {
        +LayoutMode mode
        +number splitPosition
        +ScreenSizeRange screenSizeRange
        +number lastUpdated
        +boolean autoSwitchEnabled
    }
    
    class ViewportState {
        +number width
        +number height
        +number devicePixelRatio
        +boolean isLandscape
        +ScreenSizeRange screenSizeRange
    }
    
    class SplitterState {
        +boolean isDragging
        +number? startPosition
        +number currentPosition
        +number minPosition
        +number maxPosition
        +string orientation
    }
    
    class LayoutMode {
        <<enumeration>>
        horizontal
        vertical
        fullscreen
    }
    
    class ScreenSizeRange {
        <<enumeration>>
        small
        medium
        large
    }
    
    LayoutConfiguration --> LayoutMode
    LayoutConfiguration --> ScreenSizeRange
    ViewportState --> ScreenSizeRange
    SplitterState --> LayoutConfiguration : 读取 splitPosition
    SplitterState --> LayoutConfiguration : 保存 splitPosition
    ViewportState ..> LayoutConfiguration : 影响默认 mode
```

---

## 持久化策略

### LocalStorage 存储

**Key**: `music-oscilloscope:layout-preferences`

**存储内容**：`LayoutConfiguration` 的 JSON 序列化

**存储逻辑**：

```typescript
const STORAGE_KEY = 'music-oscilloscope:layout-preferences'

function saveLayoutConfiguration(config: LayoutConfiguration): void {
  try {
    const json = JSON.stringify(config)
    localStorage.setItem(STORAGE_KEY, json)
  } catch (error) {
    console.error('Failed to save layout configuration:', error)
    // 降级：使用内存存储（刷新后丢失）
  }
}

function loadLayoutConfiguration(): LayoutConfiguration | null {
  try {
    const json = localStorage.getItem(STORAGE_KEY)
    if (!json) return null
    
    const config = JSON.parse(json) as LayoutConfiguration
    validateLayoutConfiguration(config)
    return config
  } catch (error) {
    console.error('Failed to load layout configuration:', error)
    return null
  }
}
```

### 多屏幕记忆策略

**需求**：用户在不同屏幕尺寸下可能有不同的布局偏好。

**实现**：为每个 `ScreenSizeRange` 存储独立的配置。

**扩展存储结构**：

```typescript
interface LayoutPreferencesStore {
  small: LayoutConfiguration | null
  medium: LayoutConfiguration | null
  large: LayoutConfiguration | null
  lastScreenSizeRange: ScreenSizeRange
}
```

**Key**: `music-oscilloscope:layout-preferences-v2`（版本化）

**读取逻辑**：

```typescript
function loadLayoutConfigurationForCurrentScreen(): LayoutConfiguration {
  const viewport = calculateViewportState()
  const store = loadLayoutPreferencesStore()
  
  // 读取当前屏幕尺寸对应的配置
  const config = store[viewport.screenSizeRange]
  
  if (config) {
    return config
  } else {
    // 返回默认配置
    return getDefaultLayoutConfiguration(viewport)
  }
}
```

---

## 边界情况与验证

### 1. 分隔线位置边界

**问题**：用户拖动到极端位置导致面板不可用。

**验证规则**：

```typescript
function clampSplitPosition(position: number): number {
  return Math.max(20, Math.min(80, position))
}
```

**UI 反馈**：
- 当拖动到边界时，显示视觉反馈（红色边框或震动动画）
- 在 20% 或 80% 处添加"磁吸"效果，方便精确定位

### 2. 屏幕尺寸边界切换

**问题**：窗口在断点附近频繁调整大小，导致布局闪烁。

**防抖策略**：

```typescript
const debouncedHandleResize = debounce((viewport: ViewportState) => {
  const newRange = viewport.screenSizeRange
  const currentRange = layoutConfiguration.screenSizeRange
  
  if (newRange !== currentRange && layoutConfiguration.autoSwitchEnabled) {
    // 切换到新的屏幕尺寸范围对应的配置
    const newConfig = loadLayoutConfigurationForScreenSize(newRange)
    applyLayoutConfiguration(newConfig)
  }
}, 300) // 300ms 防抖，避免频繁切换
```

### 3. LocalStorage 配额超限

**问题**：某些浏览器隐私模式限制 LocalStorage。

**降级策略**：

```typescript
let inMemoryConfig: LayoutConfiguration | null = null

function saveLayoutConfiguration(config: LayoutConfiguration): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      console.warn('LocalStorage quota exceeded, using in-memory storage')
      inMemoryConfig = config
      // 显示用户提示："布局设置将在关闭浏览器后丢失"
    }
  }
}
```

### 4. 触摸设备手势冲突

**问题**：拖动分隔线触发浏览器返回手势。

**解决方案**：

```typescript
function handleTouchStart(event: React.TouchEvent) {
  // 阻止默认行为（浏览器返回手势）
  event.preventDefault()
  
  // 设置 CSS touch-action: none
  splitterRef.current.style.touchAction = 'none'
}

function handleTouchEnd() {
  // 恢复 touch-action
  splitterRef.current.style.touchAction = 'auto'
}
```

---

## 数据迁移与版本管理

### 版本历史

| 版本 | 日期 | 变更 | 迁移策略 |
|------|------|------|----------|
| v1 | 2025-11-13 | 初始版本，单一配置存储 | N/A |
| v2 | TBD | 支持多屏幕独立配置 | 自动迁移：将 v1 配置复制到所有屏幕尺寸 |

### 迁移函数示例

```typescript
function migrateLayoutPreferences(): void {
  const oldConfig = localStorage.getItem('music-oscilloscope:layout-preferences')
  if (!oldConfig) return
  
  try {
    const config = JSON.parse(oldConfig) as LayoutConfiguration
    
    // 迁移到 v2 格式
    const newStore: LayoutPreferencesStore = {
      small: { ...config, screenSizeRange: 'small' },
      medium: { ...config, screenSizeRange: 'medium' },
      large: { ...config, screenSizeRange: 'large' },
      lastScreenSizeRange: config.screenSizeRange
    }
    
    localStorage.setItem('music-oscilloscope:layout-preferences-v2', JSON.stringify(newStore))
    localStorage.removeItem('music-oscilloscope:layout-preferences') // 清理旧数据
  } catch (error) {
    console.error('Migration failed:', error)
  }
}
```

---

## 性能考量

### 状态更新频率

| 状态 | 更新频率 | 优化策略 |
|------|---------|---------|
| `LayoutConfiguration` | 低（用户操作时） | 批量更新，debounce 存储 |
| `ViewportState` | 中（窗口 resize 时） | debounce 150ms |
| `SplitterState` | 高（拖动时 60fps） | 使用 `useRef` 避免重渲染，`requestAnimationFrame` 节流 |

### 内存占用

| 数据结构 | 大小估算 | 说明 |
|---------|---------|------|
| `LayoutConfiguration` | ~100 bytes | JSON 字符串 < 200 bytes |
| `ViewportState` | ~50 bytes | 运行时对象 |
| `SplitterState` | ~40 bytes | 运行时对象 |
| **总计** | **< 1KB** | 符合 LocalStorage 存储要求（< 10KB） |

---

## 测试用例

### 单元测试

```typescript
describe('LayoutConfiguration Validation', () => {
  test('should reject splitPosition < 20', () => {
    expect(() => validateLayoutConfiguration({ splitPosition: 15, ... }))
      .toThrow('splitPosition must be between 20 and 80')
  })
  
  test('should accept valid configuration', () => {
    expect(validateLayoutConfiguration({ 
      mode: 'horizontal', 
      splitPosition: 50, 
      ... 
    })).toBe(true)
  })
})

describe('ViewportState Calculation', () => {
  test('should classify 1920x1080 as large landscape', () => {
    window.innerWidth = 1920
    window.innerHeight = 1080
    const state = calculateViewportState()
    
    expect(state.screenSizeRange).toBe('large')
    expect(state.isLandscape).toBe(true)
  })
})
```

### 集成测试

```typescript
describe('Splitter Drag Interaction', () => {
  test('should update splitPosition on drag', () => {
    const { container } = render(<SplitLayout />)
    const splitter = container.querySelector('[role="separator"]')
    
    fireEvent.mouseDown(splitter, { clientX: 960 })
    fireEvent.mouseMove(document, { clientX: 1200 })
    fireEvent.mouseUp(document)
    
    expect(getLayoutConfiguration().splitPosition).toBeCloseTo(62.5, 1)
  })
})
```

---

**Data Model Phase Complete** ✓  
**Next**: Contracts (TypeScript Interface Definitions)

