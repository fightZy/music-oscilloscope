# Research: 单屏交互布局优化

**Feature**: 002-optimize-layout  
**Date**: 2025-11-13  
**Status**: Phase 0 Complete

## 研究目标

本文档记录布局优化功能的技术调研与决策依据，解决以下关键问题：

1. 如何在 React 中实现高性能的可拖动分隔线（Splitter）
2. CSS Grid vs Flexbox：响应式分栏布局的技术选择
3. LocalStorage vs IndexedDB：布局偏好存储方案
4. 布局切换动画的性能优化策略
5. 键盘无障碍操作的实现模式
6. Canvas 渲染器响应容器尺寸变化的最佳实践

---

## 决策 1：可拖动分隔线实现方案

### 选择：原生 `onMouseDown` + `onMouseMove` + `useRef`

### 理由

1. **性能优先**：直接使用浏览器原生事件，避免第三方库的抽象开销
2. **触摸设备支持**：结合 `onTouchStart`/`onTouchMove` 事件，统一处理鼠标和触摸
3. **React 最佳实践**：使用 `useRef` 缓存拖动状态，避免频繁重渲染
4. **60fps 目标**：通过 `requestAnimationFrame` 节流位置更新，确保流畅度

### 备选方案及拒绝原因

| 方案 | 优点 | 缺点 | 拒绝原因 |
|------|------|------|----------|
| react-split-pane | 成熟库，开箱即用 | 7.6KB gzipped，功能过剩，定制困难 | 违反性能预算原则，功能冗余 |
| allotment | TypeScript 支持好 | 15KB+，依赖 React 18 特性，学习成本高 | 体积过大，过度工程化 |
| HTML `<iframe>` resize | 浏览器原生 | 无法跨域，样式隔离问题，性能差 | 不适用于 SPA 场景 |

### 实现要点

```typescript
// 核心拖动逻辑伪代码
function useSplitterDrag(initialPosition: number) {
  const isDragging = useRef(false)
  const startPosition = useRef(0)
  
  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true
    startPosition.current = e.clientX // 或 clientY
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }
  
  const handleMouseMove = throttle((e: MouseEvent) => {
    if (!isDragging.current) return
    const delta = e.clientX - startPosition.current
    // 更新分隔线位置，限制在 [minPercent, maxPercent] 范围内
  }, 16) // 16ms ≈ 60fps
  
  // 触摸事件类似处理...
}
```

### 关键约束

- 最小面板宽度：20% viewport（约 384px @ 1920px 宽屏）
- 拖动区域触摸目标：≥ 44px（满足 WCAG 2.1 触控尺寸要求）
- 性能门槛：拖动时主线程占用 < 10ms/frame

---

## 决策 2：响应式布局技术选择

### 选择：CSS Grid（主布局）+ Flexbox（内部元素对齐）

### 理由

1. **Grid 优势**：
   - 声明式布局切换：`grid-template-columns: 1fr 1fr` ↔ `grid-template-rows: 1fr 1fr`
   - 原生支持 `fr` 单位，便于百分比计算
   - 与 UnoCSS 原子类完美适配（`grid grid-cols-2` / `grid grid-rows-2`）

2. **Flexbox 辅助**：
   - 分隔线内部对齐（居中拖动手柄）
   - 参数面板内部滚动与溢出处理

3. **浏览器支持**：
   - Grid 在 Chrome 57+, Firefox 52+, Safari 10.1+ 全支持
   - 目标浏览器 Chrome 90+ 完全覆盖

### 备选方案及拒绝原因

| 方案 | 优点 | 缺点 | 拒绝原因 |
|------|------|------|----------|
| 纯 Flexbox | 兼容性更好 | 布局切换需大量 JavaScript 逻辑，难以维护 | 过度依赖 JS，性能差 |
| 绝对定位 + `calc()` | 精确控制 | 难以响应式，维护成本高，无语义 | 代码可读性差，难以测试 |
| CSS Subgrid | 嵌套布局更优雅 | 浏览器支持不足（Safari 16+），非必需 | 兼容性风险 |

### 实现示例

```css
/* 左右分栏布局 */
.split-layout-horizontal {
  display: grid;
  grid-template-columns: var(--left-width, 50%) auto var(--right-width, 50%);
  /* 中间 auto 为分隔线宽度 */
}

/* 上下分栏布局 */
.split-layout-vertical {
  display: grid;
  grid-template-rows: var(--top-height, 50%) auto var(--bottom-height, 50%);
}

/* 使用 CSS 变量动态更新布局比例 */
```

### 响应式断点策略

| 屏幕宽度 | 默认布局 | 说明 |
|---------|---------|------|
| ≥ 1920px | 左右分栏 | 宽屏桌面，充分利用水平空间 |
| 1366px - 1920px | 左右分栏（可切换） | 标准笔记本，提供手动切换选项 |
| < 1366px | 上下分栏 | 小屏幕或竖屏，避免左右过窄 |

使用 `window.matchMedia` 监听断点变化，而非 CSS `@media`，以便在 JavaScript 中同步布局状态。

---

## 决策 3：布局偏好存储方案

### 选择：LocalStorage

### 理由

1. **数据规模小**：布局配置 < 1KB（布局模式、分隔线位置、屏幕尺寸范围）
2. **同步读取**：页面加载时立即可用，无需异步等待
3. **简单可靠**：无需处理 IndexedDB 的事务和版本管理
4. **符合现有架构**：项目已使用 LocalStorage 保存其他用户偏好

### 存储结构

```typescript
interface LayoutPreferences {
  mode: 'horizontal' | 'vertical' | 'fullscreen' // 布局模式
  splitPosition: number // 分隔线位置（百分比，0-100）
  screenSizeRange: 'small' | 'medium' | 'large' // 屏幕尺寸范围
  lastUpdated: number // 时间戳
}

// LocalStorage key: 'music-oscilloscope:layout-preferences'
```

### 备选方案及拒绝原因

| 方案 | 优点 | 缺点 | 拒绝原因 |
|------|------|------|----------|
| IndexedDB | 容量更大，支持复杂查询 | 异步 API，页面加载闪烁，过度工程化 | 数据规模不需要 |
| Cookie | 可跨子域共享 | 4KB 限制，每次请求携带，非必需 | 无服务端需求 |
| SessionStorage | 更轻量 | 关闭标签页丢失，不符合需求（需持久化） | 不满足持久化要求 |
| URL Query Parameters | 可分享布局配置 | 污染 URL，刷新后需手动保存 | 非核心需求，后续可扩展 |

---

## 决策 4：布局切换动画性能优化

### 选择：CSS Transitions + `will-change` + GPU 加速

### 理由

1. **硬件加速**：使用 `transform` 和 `opacity` 触发 GPU 合成层
2. **声明式**：CSS Transitions 由浏览器优化，性能优于 JS 动画
3. **平滑过渡**：300ms `ease-in-out` 曲线，符合 Material Design 动效规范

### 实现策略

```css
.split-layout {
  transition: grid-template-columns 300ms ease-in-out,
              grid-template-rows 300ms ease-in-out;
  will-change: grid-template-columns, grid-template-rows; /* 仅在拖动时添加 */
}

/* 避免过度使用 will-change，在拖动结束后移除 */
```

### 性能监控

- 使用 Chrome DevTools Performance 面板验证无 Layout Thrashing
- 确保动画期间 FPS ≥ 55（允许偶尔掉帧到 55fps，平均 ≥ 60fps）
- 避免在动画期间触发 `reflow`（如读取 `offsetWidth`）

### 备选方案及拒绝原因

| 方案 | 优点 | 缺点 | 拒绝原因 |
|------|------|------|----------|
| Framer Motion | 强大的动画库 | 45KB+，功能过剩，增加包体积 | 违反性能预算 |
| React Spring | 物理动画真实 | 35KB，学习成本高，非必需 | 过度工程化 |
| GSAP | 专业动画引擎 | 商业许可问题，49KB+ | 授权成本，体积过大 |
| `requestAnimationFrame` 手动动画 | 精确控制 | 代码复杂，难以维护，易出 bug | 开发成本高 |

---

## 决策 5：键盘无障碍操作实现

### 选择：`tabindex="0"` + `role="separator"` + 方向键处理

### 理由

1. **WCAG 2.1 AA 合规**：可聚焦、可操作、有语义
2. **键盘友好**：
   - `Tab` 键聚焦到分隔线
   - `←/→` 或 `↑/↓` 调整位置（每次 5% 步进）
   - `Enter` 重置到 50% 默认位置
   - `Escape` 取消当前操作
3. **屏幕阅读器支持**：`aria-label` 描述当前位置和操作提示

### 实现示例

```tsx
<div
  ref={splitterRef}
  role="separator"
  aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
  aria-label={`分隔线，当前位置 ${splitPosition}%，使用方向键调整`}
  aria-valuenow={splitPosition}
  aria-valuemin={20}
  aria-valuemax={80}
  tabIndex={0}
  onKeyDown={handleKeyDown}
  className="splitter focus:outline-brand focus:outline-2"
>
  {/* 拖动手柄 */}
</div>
```

### 键盘操作映射

| 按键 | 操作 | 步进 |
|------|------|------|
| `ArrowLeft` / `ArrowUp` | 减小左侧/顶部面板 | -5% |
| `ArrowRight` / `ArrowDown` | 增大左侧/顶部面板 | +5% |
| `Shift + Arrow` | 精细调整 | ±1% |
| `Enter` | 重置到 50% | - |
| `Escape` | 取消并恢复到操作前位置 | - |

### 焦点可见性

- 使用 UnoCSS `focus:` 修饰符显示 2px 品牌色边框
- 焦点指示器对比度 ≥ 3:1（满足 WCAG 2.1 非文本对比度要求）

---

## 决策 6：Canvas 渲染器尺寸响应策略

### 选择：ResizeObserver + 防抖 + 动态分辨率调整

### 理由

1. **精确监听**：`ResizeObserver` 监听容器尺寸变化，优于 `window.resize`
2. **性能优化**：150ms 防抖，避免拖动过程中频繁重渲染
3. **自适应质量**：根据容器尺寸动态计算 Canvas 分辨率，平衡清晰度与性能

### 实现要点

```typescript
import { useEffect, useRef } from 'react'
import { debounce } from 'lodash-es' // 或自实现

function useCanvasResize(canvasRef: React.RefObject<HTMLCanvasElement>) {
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const observer = new ResizeObserver(
      debounce((entries) => {
        const { width, height } = entries[0].contentRect
        // 根据 devicePixelRatio 调整分辨率
        const dpr = window.devicePixelRatio || 1
        canvas.width = width * dpr
        canvas.height = height * dpr
        canvas.style.width = `${width}px`
        canvas.style.height = `${height}px`
        
        // 通知渲染器重新计算投影矩阵
        oscilloscopeRenderer.updateViewport(canvas.width, canvas.height)
      }, 150)
    )

    observer.observe(canvas)
    return () => observer.disconnect()
  }, [canvasRef])
}
```

### 性能权衡

- **桌面（≥ 1920px 宽）**：全分辨率渲染（1080p 或更高）
- **笔记本（1366-1920px）**：0.75x 分辨率（约 810p）
- **小屏幕（< 1366px）**：0.5x 分辨率（约 720p）

### 备选方案及拒绝原因

| 方案 | 优点 | 缺点 | 拒绝原因 |
|------|------|------|----------|
| `window.resize` 事件 | 简单直接 | 无法监听容器尺寸变化（如分隔线拖动） | 不适用于分栏布局 |
| `IntersectionObserver` | 可监听可见性 | 不监听尺寸变化，需结合 ResizeObserver | 功能不匹配 |
| 固定分辨率 + CSS 缩放 | 简单 | 模糊或浪费性能，用户体验差 | 不满足质量要求 |
| 手动触发 resize | 精确控制 | 容易遗漏边缘情况，维护成本高 | 易出 bug |

---

## 技术风险与缓解措施

### 风险 1：旧浏览器兼容性

**风险描述**：ResizeObserver 在 Safari < 13.1 不支持  
**影响范围**：iOS 13.3 以下用户（市场份额 < 2%）  
**缓解措施**：
- 使用 `resize-observer-polyfill`（2.3KB gzipped）
- 在构建配置中按需加载 polyfill

### 风险 2：触摸设备手势冲突

**风险描述**：拖动分隔线可能触发浏览器返回手势  
**影响范围**：移动端 Safari、Chrome  
**缓解措施**：
- 调用 `e.preventDefault()` 阻止默认滚动/导航行为
- 在 `touchstart` 事件中设置 `touch-action: none`
- 提供视觉反馈（高亮拖动区域）

### 风险 3：LocalStorage 配额超限

**风险描述**：某些浏览器隐私模式限制 LocalStorage  
**影响范围**：Safari 隐私浏览、Firefox 隐私模式  
**缓解措施**：
- 使用 `try-catch` 包裹存储操作
- 降级到内存存储（刷新后丢失，显示提示）
- 记录错误日志用于监控

### 风险 4：动画性能问题

**风险描述**：低端设备布局切换卡顿  
**影响范围**：低于 i5-7xxx 或 M1 的设备  
**缓解措施**：
- 检测 `navigator.hardwareConcurrency < 4` 禁用动画
- 提供"减少动画"设置选项（尊重 `prefers-reduced-motion`）
- 监控 FPS，动态调整动画时长

---

## 替代方案总结

### 为何不使用成熟的分栏布局库？

虽然市面上存在 `react-split-pane`、`allotment`、`react-mosaic` 等成熟库，但本项目选择自研的原因：

1. **体积限制**：第三方库最小 7.6KB gzipped，占用性能预算 7-15%
2. **定制需求**：需要与现有 UnoCSS 风格、Zustand 状态管理深度集成
3. **学习成本**：核心逻辑仅 200 行代码，维护成本低于学习第三方库 API
4. **无障碍定制**：需要精细控制键盘操作和 ARIA 属性，第三方库支持有限

### 为何不使用 CSS Container Queries？

CSS Container Queries（容器查询）是未来趋势，但目前：

1. **浏览器支持不足**：Chrome 105+, Safari 16+，Firefox 110+（覆盖率 ~85%）
2. **Polyfill 成本高**：需要 ~20KB polyfill，违反性能预算
3. **非必需**：`matchMedia` + Grid 可满足所有需求，风险更低

未来可在浏览器支持率 > 95% 后重构为 Container Queries。

---

## 研究结论与行动项

### ✅ 已解决的关键问题

1. **分隔线实现**：原生事件 + `useRef` + `requestAnimationFrame`
2. **布局技术**：CSS Grid（主） + Flexbox（辅）
3. **存储方案**：LocalStorage（< 1KB 数据）
4. **动画性能**：CSS Transitions + GPU 加速
5. **无障碍**：`role="separator"` + 键盘操作 + ARIA
6. **渲染响应**：ResizeObserver + 防抖 + 动态分辨率

### 🚀 下一步：Phase 1 设计

1. 生成 `data-model.md`：定义布局状态的数据结构（LayoutConfiguration, ViewportState 等）
2. 生成 `contracts/layout-api.ts`：TypeScript 接口定义
3. 生成 `quickstart.md`：开发者快速上手指南
4. 更新 Agent Context：添加布局相关技术栈到 AI 辅助配置

---

**Research Phase Complete** ✓  
**Next**: Phase 1 - Data Model & Contracts

