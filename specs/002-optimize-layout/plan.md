# Implementation Plan: 单屏交互布局优化

**Branch**: `002-optimize-layout` | **Date**: 2025-11-13 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-optimize-layout/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

优化音乐示波器编辑器的交互布局，解决当前预览区域在顶部、配置面板在底部堆叠导致的频繁滚动问题。核心目标是在单屏内同时显示预览效果和配置控件，支持左右/上下分栏布局、分隔线拖动调整、响应式适配不同屏幕尺寸，并提供布局模式切换（含全屏预览模式）。技术方案采用 CSS Grid/Flexbox 实现响应式布局，使用 LocalStorage 持久化用户布局偏好，确保预览渲染器能响应容器尺寸变化。

## Technical Context

**Language/Version**: TypeScript 5.4 (strict mode enabled)  
**Primary Dependencies**: React 18.3, Vite 5.1, Zustand 4.5 (state management), React Router 6.22, UnoCSS 0.58  
**Storage**: LocalStorage 用于持久化布局偏好，IndexedDB 用于草稿存储（已有基础设施）  
**Testing**: Vitest (单元测试 + 组件测试 + React Testing Library), Playwright (E2E测试)  
**Target Platform**: 现代浏览器 (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)，桌面优先，移动端响应式  
**Project Type**: Web SPA (单页应用)  
**Performance Goals**: 布局切换动画 < 300ms，分隔线拖动响应 < 16ms (60fps)，窗口 resize 防抖 150ms  
**Constraints**: 布局调整不能中断音频播放或预览状态，LocalStorage 存储 < 10KB，支持键盘无障碍操作  
**Scale/Scope**: 单个核心页面（Studio）的布局重构，涉及 5-10 个组件，新增 2-3 个布局相关组件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### 门禁评估

| 原则 | 评估状态 | 说明 |
|------|---------|------|
| **I. 技术基线** | ✅ 通过 | 继续使用 React 18.3 + Vite 5.1 + TypeScript 5.4 + UnoCSS，无新依赖冲突 |
| **II. 代码质量** | ✅ 通过 | 新增布局组件遵循 ESLint/Prettier 规则，TypeScript strict mode，无循环依赖风险 |
| **III. 测试优先** | ✅ 通过 | 需提供：1) Vitest 单元测试（布局状态管理、分隔线逻辑）；2) RTL 组件测试（拖动交互）；3) Playwright E2E 测试（P1 用户故事：同屏预览与配置） |
| **IV. 可访问性** | ✅ 通过 | 分隔线需支持键盘操作（Tab 聚焦 + 方向键调整），屏幕阅读器需朗读布局模式变化，焦点可见，满足 WCAG 2.1 AA |
| **V. 性能与交付** | ✅ 通过 | 布局切换动画 < 300ms，分隔线拖动 60fps，无新增体积负担（CSS Grid/Flexbox 原生支持），性能预算不受影响 |
| **VI. 音频基线** | ✅ 通过 | 布局调整不中断音频播放，预览渲染响应容器尺寸变化（已有 ResizeObserver 基础），导出流程不受布局影响 |
| **质量门禁** | ✅ 通过 | 1) TypeCheck 无错；2) Lint/Format 通过；3) 测试覆盖率 ≥ 80%（布局模块）；4) A11y 自动检查无高严重级问题；5) 性能预算达标；6) 预览流畅度 ≥ 30fps（桌面）|

### 复杂度追踪

本特性无宪章违规项，无需豁免或额外说明。布局功能为核心 UX 优化，不引入新的技术债务或架构复杂度。

## Project Structure

### Documentation (this feature)

```text
specs/002-optimize-layout/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   └── layout-api.ts    # TypeScript interface definitions
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
├── components/
│   ├── layout/                      # 🆕 新增：布局相关组件
│   │   ├── SplitLayout.tsx          # 分栏布局容器（左右/上下）
│   │   ├── Splitter.tsx             # 可拖动分隔线组件
│   │   ├── LayoutModeSwitcher.tsx   # 布局模式切换按钮
│   │   └── FullScreenPreview.tsx    # 全屏预览模式
│   ├── PreviewControls.tsx          # 现有：预览控制
│   ├── ParameterSliders.tsx         # 现有：参数配置面板
│   └── ...                          # 其他现有组件
├── lib/
│   ├── state/
│   │   └── store.ts                 # 🔄 扩展：添加布局状态管理
│   ├── hooks/                       # 🆕 新增：自定义 hooks 目录
│   │   ├── useLayoutPreferences.ts  # 布局偏好持久化
│   │   ├── useResponsiveLayout.ts   # 响应式布局逻辑
│   │   └── useSplitterDrag.ts       # 分隔线拖动逻辑
│   └── storage/
│       └── layoutStorage.ts         # 🆕 新增：布局配置存储
├── pages/
│   └── Studio.tsx                   # 🔄 重构：应用新布局系统
└── styles/
    └── layout.css                   # 🆕 新增：布局动画与过渡

tests/
├── unit/
│   ├── layout/                      # 🆕 新增：布局单元测试
│   │   ├── layoutStore.test.ts      # 状态管理测试
│   │   ├── layoutStorage.test.ts    # 存储逻辑测试
│   │   └── splitterLogic.test.ts    # 分隔线计算逻辑测试
│   └── ...
├── integration/
│   └── layout-interaction.test.ts   # 🆕 新增：布局交互集成测试
└── e2e/
    └── layout-workflow.spec.ts      # 🆕 新增：E2E 布局切换流程测试
```

**Structure Decision**: 

本项目为单页 Web 应用，采用 **Option 1: Single project** 结构。布局功能作为核心交互优化，主要影响：

1. **新增组件目录** `src/components/layout/`：封装所有布局相关的 UI 组件
2. **新增 hooks 目录** `src/lib/hooks/`：集中管理布局相关的状态逻辑和副作用
3. **扩展状态管理** `src/lib/state/store.ts`：在现有 Zustand store 中添加布局配置切片
4. **重构主页面** `src/pages/Studio.tsx`：从垂直堆叠改为可配置的分栏布局
5. **测试结构对齐**：单元测试、集成测试、E2E 测试分层覆盖布局功能

## Complexity Tracking

本特性无宪章违规项，无需填写此表。

---

## Phase Execution Summary

### ✅ Phase 0: Research & Outline (Complete)

**产出文档**: [research.md](./research.md)

**关键决策**:
1. **分隔线实现**：原生事件 + `useRef` + `requestAnimationFrame`（拒绝第三方库以控制体积）
2. **布局技术**：CSS Grid 主布局 + Flexbox 辅助对齐
3. **存储方案**：LocalStorage（数据量 < 1KB，同步读取）
4. **动画性能**：CSS Transitions + GPU 加速（300ms 过渡）
5. **无障碍**：`role="separator"` + 键盘操作（方向键调整 + Enter 重置）
6. **渲染响应**：ResizeObserver + 150ms 防抖 + 动态分辨率

**技术风险已识别并缓解**:
- ResizeObserver 兼容性 → 使用 polyfill（2.3KB）
- 触摸手势冲突 → `preventDefault()` + `touch-action: none`
- LocalStorage 配额 → try-catch + 内存降级
- 低端设备性能 → 检测 `hardwareConcurrency` 禁用动画

### ✅ Phase 1: Design & Contracts (Complete)

**产出文档**:
- [data-model.md](./data-model.md) - 数据模型定义
- [contracts/layout-api.ts](./contracts/layout-api.ts) - TypeScript 接口
- [quickstart.md](./quickstart.md) - 开发者快速上手指南

**核心实体**:
1. **LayoutConfiguration** - 布局配置（持久化到 LocalStorage）
   - `mode`: 布局模式（horizontal/vertical/fullscreen）
   - `splitPosition`: 分隔线位置（20-80%）
   - `screenSizeRange`: 屏幕尺寸分类
   - `autoSwitchEnabled`: 是否自动切换布局

2. **ViewportState** - 视口状态（运行时计算）
   - 宽度、高度、DPI、横竖屏、尺寸范围

3. **SplitterState** - 分隔线状态（交互时更新）
   - 拖动状态、当前位置、边界限制

**验证规则**:
- `splitPosition` 限制在 [20, 80] 范围
- 全屏模式下 `splitPosition` 设为 100
- LocalStorage 存储失败时降级到内存存储

**Agent Context 已更新**: 
- Cursor IDE 规则文件已添加布局相关技术栈
- 包含：TypeScript 5.4, React 18.3, Zustand 4.5, LocalStorage/IndexedDB

### 🔄 Phase 2: Tasks Breakdown (NOT done by /speckit.plan)

**待执行**: 运行 `/speckit.tasks` 命令生成 `tasks.md`

**预期内容**:
- 按用户故事分组的开发任务
- 单元测试、集成测试、E2E 测试任务
- 组件实现、状态管理、样式开发任务
- 优先级排序与依赖关系

---

## Next Steps

1. **运行 `/speckit.tasks`** 生成任务分解（tasks.md）
2. **开始实施** Phase 2 任务：
   - 实现核心布局组件（SplitLayout, Splitter）
   - 集成到 Studio 页面
   - 编写测试用例
   - 性能优化与无障碍测试

3. **验收标准**（参考 spec.md）：
   - SC-001: 1920x1080 屏幕下预览+配置同屏可见
   - SC-002: 布局调整 < 500ms
   - SC-003: 90% 用户 30 秒内发现布局功能
   - SC-006: 布局切换不中断音频播放

---

**Plan Complete** ✓  
**Branch**: `002-optimize-layout`  
**Generated Artifacts**:
- ✅ plan.md (this file)
- ✅ research.md
- ✅ data-model.md
- ✅ contracts/layout-api.ts
- ✅ quickstart.md
- ⏳ tasks.md (run `/speckit.tasks` to generate)
