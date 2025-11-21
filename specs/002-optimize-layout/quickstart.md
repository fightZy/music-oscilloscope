# Quick Start: 单屏交互布局优化

**Feature**: 002-optimize-layout  
**Date**: 2025-11-13  
**Audience**: 开发者、测试人员

本文档提供快速上手指南，帮助开发者理解布局优化功能的实现思路和关键代码路径。

---

## 🎯 功能概览

**核心问题**：当前预览区域在顶部、配置面板在底部堆叠，用户需要频繁滚动页面才能查看参数调整的效果。

**解决方案**：
1. 提供**左右分栏**和**上下分栏**两种布局模式
2. 支持**拖动分隔线**动态调整预览和配置面板的比例
3. 根据**屏幕尺寸**自动推荐最优布局模式
4. 提供**全屏预览**模式，专注查看效果
5. 布局偏好**持久化**到本地，刷新后恢复

---

## 🚀 快速开始（5 分钟）

### 1. 了解核心组件

```
src/components/layout/
├── SplitLayout.tsx          # 分栏布局容器（核心组件）
├── Splitter.tsx             # 可拖动分隔线
├── LayoutModeSwitcher.tsx   # 布局模式切换按钮
└── FullScreenPreview.tsx    # 全屏预览模式
```

### 2. 集成到现有页面

在 `src/pages/Studio.tsx` 中使用布局组件：

```tsx
import { SplitLayout } from '@/components/layout/SplitLayout'
import { PreviewControls } from '@/components/PreviewControls'
import { ParameterSliders } from '@/components/ParameterSliders'

export function Studio() {
  return (
    <SplitLayout
      previewContent={
        <div className="h-full flex flex-col">
          {/* 预览区域：Canvas 渲染器 + 播放控制 */}
          <canvas ref={canvasRef} className="flex-1" />
          <PreviewControls />
        </div>
      }
      configContent={
        <div className="h-full overflow-y-auto">
          {/* 配置面板：参数滑块 + 模板选择 */}
          <ParameterSliders />
        </div>
      }
      onModeChange={(mode) => console.log('布局模式变化:', mode)}
      onSplitPositionChange={(pos) => console.log('分隔线位置:', pos)}
    />
  )
}
```

### 3. 状态管理集成

在 `src/lib/state/store.ts` 中添加布局状态：

```typescript
import { create } from 'zustand'
import { LayoutState } from '@specs/002-optimize-layout/contracts/layout-api'

interface AppState extends LayoutState {
  // ... 其他现有状态
}

export const useStore = create<AppState>((set, get) => ({
  // 布局状态初始化
  layoutConfiguration: {
    mode: 'horizontal',
    splitPosition: 50,
    screenSizeRange: 'large',
    lastUpdated: Date.now(),
    autoSwitchEnabled: true,
  },
  
  // 布局操作
  setLayoutMode: (mode) => {
    set({ layoutConfiguration: { ...get().layoutConfiguration, mode } })
    get().saveLayoutPreferences()
  },
  
  setSplitPosition: (position) => {
    set({ 
      layoutConfiguration: { 
        ...get().layoutConfiguration, 
        splitPosition: Math.max(20, Math.min(80, position)) 
      } 
    })
  },
  
  // ... 其他操作
}))
```

---

## 📦 核心 API

### `<SplitLayout>` 组件

**Props**:

| 属性 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| `mode` | `LayoutMode` | `'horizontal'` | 布局模式 |
| `initialSplitPosition` | `number` | `50` | 分隔线初始位置（20-80） |
| `previewContent` | `ReactNode` | - | 预览区域内容 |
| `configContent` | `ReactNode` | - | 配置面板内容 |
| `onModeChange` | `(mode) => void` | - | 布局模式变化回调 |
| `onSplitPositionChange` | `(pos) => void` | - | 分隔线位置变化回调 |

**使用示例**:

```tsx
<SplitLayout
  mode="horizontal"
  initialSplitPosition={60}
  previewContent={<YourPreview />}
  configContent={<YourConfig />}
  onModeChange={(mode) => saveToStore(mode)}
/>
```

### 布局状态 Hook

```typescript
import { useLayoutPreferences } from '@/lib/hooks/useLayoutPreferences'

function MyComponent() {
  const { config, updateConfig, reset, isLoaded } = useLayoutPreferences()
  
  // 切换布局模式
  const toggleMode = () => {
    updateConfig({ 
      mode: config.mode === 'horizontal' ? 'vertical' : 'horizontal' 
    })
  }
  
  // 重置到默认布局
  const resetLayout = () => reset()
  
  return (
    <div>
      <p>当前模式: {config.mode}</p>
      <button onClick={toggleMode}>切换布局</button>
      <button onClick={resetLayout}>重置</button>
    </div>
  )
}
```

### 响应式布局 Hook

```typescript
import { useResponsiveLayout } from '@/lib/hooks/useResponsiveLayout'

function MyComponent() {
  const { viewport, recommendedMode, shouldShowLayoutHint } = useResponsiveLayout()
  
  return (
    <div>
      <p>屏幕尺寸: {viewport.screenSizeRange}</p>
      <p>推荐布局: {recommendedMode}</p>
      {shouldShowLayoutHint && (
        <div className="hint">
          检测到屏幕尺寸变化，建议切换到 {recommendedMode} 布局
        </div>
      )}
    </div>
  )
}
```

---

## 🎨 布局模式说明

### 1. 左右分栏 (`horizontal`)

```
┌─────────────┬───┬─────────────┐
│             │   │             │
│   预览区域   │ ↔ │  配置面板    │
│             │   │             │
└─────────────┴───┴─────────────┘
```

- **适用场景**：宽屏桌面（≥ 1920px）
- **优点**：充分利用水平空间，预览和配置同时可见
- **默认比例**：50:50（可拖动调整）

### 2. 上下分栏 (`vertical`)

```
┌─────────────────────────────┐
│       预览区域               │
├─────────────────────────────┤
│          ↕                  │
├─────────────────────────────┤
│       配置面板               │
└─────────────────────────────┘
```

- **适用场景**：笔记本、竖屏显示器（< 1366px）
- **优点**：避免左右过窄，适合窄屏设备
- **默认比例**：60:40（预览占比更大）

### 3. 全屏预览 (`fullscreen`)

```
┌─────────────────────────────┐
│                             │
│       预览区域（全屏）        │
│                             │
│    [按 ESC 或 F 呼出配置]    │
└─────────────────────────────┘
```

- **适用场景**：查看最终效果、截图、演示
- **操作**：按 `ESC` 或 `F` 键呼出浮动配置面板
- **优点**：无干扰，专注预览

---

## 🔧 配置与自定义

### 调整布局常量

在 `contracts/layout-api.ts` 中修改常量：

```typescript
export const LAYOUT_CONSTANTS = {
  MIN_SPLIT_POSITION: 20,        // 最小分隔线位置（百分比）
  MAX_SPLIT_POSITION: 80,        // 最大分隔线位置（百分比）
  DEFAULT_SPLIT_POSITION: 50,    // 默认位置
  SPLITTER_WIDTH: 8,             // 分隔线宽度（像素）
  TOUCH_TARGET_MIN_SIZE: 44,     // 触摸目标最小尺寸
  LAYOUT_TRANSITION_DURATION: 300, // 动画时长（毫秒）
  RESIZE_DEBOUNCE_DELAY: 150,    // 窗口 resize 防抖
  KEYBOARD_ADJUST_STEP: 5,       // 键盘调整步进
}
```

### 自定义响应式断点

修改断点阈值以适应不同的目标设备：

```typescript
export const LAYOUT_CONSTANTS = {
  BREAKPOINTS: {
    SMALL_MAX: 1365,      // 小屏幕上限
    MEDIUM_MIN: 1366,     // 中屏幕下限
    MEDIUM_MAX: 1919,     // 中屏幕上限
    LARGE_MIN: 1920,      // 大屏幕下限
  },
}
```

### 自定义样式

使用 UnoCSS 原子类或自定义 CSS：

```tsx
<SplitLayout
  className="custom-layout"
  previewContent={<div className="bg-dark p-4">...</div>}
  configContent={<div className="bg-light p-6">...</div>}
/>
```

```css
/* src/styles/layout.css */
.custom-layout {
  --splitter-color: #3b82f6;
  --splitter-hover-color: #2563eb;
}

.custom-layout .splitter {
  background-color: var(--splitter-color);
  transition: background-color 200ms ease;
}

.custom-layout .splitter:hover {
  background-color: var(--splitter-hover-color);
}
```

---

## ⌨️ 键盘快捷键

| 快捷键 | 操作 | 适用场景 |
|--------|------|---------|
| `Ctrl + L` | 循环切换布局模式 | 全局 |
| `Tab` | 聚焦到分隔线 | 有分隔线时 |
| `←/→` 或 `↑/↓` | 调整分隔线位置（步进 5%） | 分隔线聚焦时 |
| `Shift + Arrow` | 精细调整（步进 1%） | 分隔线聚焦时 |
| `Enter` | 重置分隔线到 50% | 分隔线聚焦时 |
| `Escape` | 退出全屏预览 | 全屏模式 |
| `F` | 呼出配置面板 | 全屏模式 |

---

## 🧪 测试与验证

### 单元测试示例

```typescript
// tests/unit/layout/layoutStore.test.ts
import { describe, test, expect } from 'vitest'
import { clampSplitPosition } from '@/lib/layout/utils'

describe('Layout Utils', () => {
  test('clampSplitPosition 应限制在 20-80 范围内', () => {
    expect(clampSplitPosition(15)).toBe(20)
    expect(clampSplitPosition(50)).toBe(50)
    expect(clampSplitPosition(90)).toBe(80)
  })
})
```

### 组件测试示例

```typescript
// tests/integration/layout-interaction.test.ts
import { render, fireEvent, screen } from '@testing-library/react'
import { SplitLayout } from '@/components/layout/SplitLayout'

test('拖动分隔线应更新位置', () => {
  const onSplitPositionChange = vi.fn()
  
  render(
    <SplitLayout
      previewContent={<div>Preview</div>}
      configContent={<div>Config</div>}
      onSplitPositionChange={onSplitPositionChange}
    />
  )
  
  const splitter = screen.getByRole('separator')
  
  fireEvent.mouseDown(splitter, { clientX: 960 })
  fireEvent.mouseMove(document, { clientX: 1200 })
  fireEvent.mouseUp(document)
  
  expect(onSplitPositionChange).toHaveBeenCalled()
})
```

### E2E 测试示例

```typescript
// tests/e2e/layout-workflow.spec.ts
import { test, expect } from '@playwright/test'

test('用户可以切换布局模式并保持状态', async ({ page }) => {
  await page.goto('http://localhost:5173/studio')
  
  // 1. 切换到上下分栏
  await page.click('button[aria-label="切换布局"]')
  await page.click('text=上下分栏')
  
  // 2. 验证布局已变化
  const layout = await page.locator('.split-layout')
  await expect(layout).toHaveClass(/vertical/)
  
  // 3. 刷新页面
  await page.reload()
  
  // 4. 验证布局状态已恢复
  await expect(layout).toHaveClass(/vertical/)
})
```

---

## 🐛 常见问题

### Q1: 分隔线拖动时页面滚动？

**原因**：触摸事件与浏览器默认滚动冲突。

**解决方案**：在 `handleTouchStart` 中调用 `event.preventDefault()`：

```typescript
const handleTouchStart = (event: React.TouchEvent) => {
  event.preventDefault() // 阻止默认滚动
  // ... 拖动逻辑
}
```

### Q2: LocalStorage 存储失败？

**原因**：浏览器隐私模式或配额超限。

**解决方案**：使用 try-catch 并降级到内存存储：

```typescript
let inMemoryConfig: LayoutConfiguration | null = null

function saveLayoutConfiguration(config: LayoutConfiguration): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch (error) {
    console.warn('LocalStorage 不可用，使用内存存储')
    inMemoryConfig = config
  }
}
```

### Q3: Canvas 尺寸调整后模糊？

**原因**：未根据 `devicePixelRatio` 调整分辨率。

**解决方案**：在 ResizeObserver 中正确设置分辨率：

```typescript
const dpr = window.devicePixelRatio || 1
canvas.width = containerWidth * dpr
canvas.height = containerHeight * dpr
canvas.style.width = `${containerWidth}px`
canvas.style.height = `${containerHeight}px`

// 调整 Canvas 2D context 缩放
ctx.scale(dpr, dpr)
```

### Q4: 布局切换时动画卡顿？

**原因**：低端设备性能不足。

**解决方案**：检测设备性能并禁用动画：

```typescript
const shouldReduceMotion = 
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  navigator.hardwareConcurrency < 4

if (shouldReduceMotion) {
  // 禁用动画，立即切换布局
  layoutElement.style.transition = 'none'
}
```

---

## 📚 相关文档

- [Feature Specification](./spec.md) - 功能需求与验收标准
- [Research](./research.md) - 技术调研与决策依据
- [Data Model](./data-model.md) - 数据模型与验证规则
- [API Contracts](./contracts/layout-api.ts) - TypeScript 接口定义

---

## 🎓 进阶主题

### 多屏幕布局记忆

为不同屏幕尺寸存储独立的布局配置：

```typescript
interface LayoutPreferencesStore {
  small: LayoutConfiguration | null
  medium: LayoutConfiguration | null
  large: LayoutConfiguration | null
}

function loadLayoutForCurrentScreen(): LayoutConfiguration {
  const viewport = calculateViewportState()
  const store = loadLayoutPreferencesStore()
  
  return store[viewport.screenSizeRange] || getDefaultConfig(viewport)
}
```

### 自定义布局预设

允许用户保存和复用布局预设：

```typescript
interface LayoutPreset {
  name: string
  configuration: LayoutConfiguration
  thumbnail?: string
}

function savePreset(name: string, config: LayoutConfiguration) {
  const presets = loadPresetsFromStorage()
  presets.push({ name, configuration: config })
  savePresetsToStorage(presets)
}
```

### 布局动画优化

使用 `will-change` 和 GPU 加速：

```css
.split-layout {
  transition: grid-template-columns 300ms ease-in-out;
}

.split-layout.is-dragging {
  will-change: grid-template-columns;
}

.split-layout:not(.is-dragging) {
  will-change: auto; /* 拖动结束后移除 */
}
```

---

**Quick Start Complete** ✓  
**Ready for Implementation** 🚀

如有问题，请参考完整文档或提交 Issue。

