# Tasks: 单屏交互布局优化

**Feature**: 002-optimize-layout  
**Branch**: `002-optimize-layout`  
**Generated**: 2025-11-17  
**Input**: Design documents from `/specs/002-optimize-layout/`

**Prerequisites**: 
- ✅ plan.md (技术栈与项目结构)
- ✅ spec.md (用户故事与验收标准)
- ✅ data-model.md (数据模型定义)
- ✅ contracts/layout-api.ts (TypeScript 接口)
- ✅ research.md (技术决策)
- ✅ quickstart.md (开发指南)

**Tests**: 本特性包含测试任务（单元测试、集成测试、E2E测试）

**Organization**: 任务按用户故事分组，每个故事可独立实现和测试

---

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: 可并行执行（不同文件，无依赖）
- **[Story]**: 所属用户故事（US1, US2, US3, US4）
- 包含精确的文件路径

---

## Phase 1: Setup (项目初始化)

**目的**: 设置布局功能的基础结构

- [X] T001 创建布局组件目录 `src/components/layout/`
- [X] T002 创建布局 hooks 目录 `src/lib/hooks/`
- [X] T003 创建布局存储目录 `src/lib/storage/layoutStorage.ts`
- [X] T004 创建布局样式文件 `src/styles/layout.css`
- [X] T005 [P] 创建布局单元测试目录 `tests/unit/layout/`
- [X] T006 [P] 创建布局集成测试文件结构 `tests/integration/layout-interaction.test.ts`
- [X] T007 [P] 创建布局 E2E 测试文件 `tests/e2e/layout-workflow.spec.ts`

---

## Phase 2: Foundational (核心基础设施)

**目的**: 所有用户故事依赖的核心基础设施

**⚠️ 关键**: 必须完成此阶段才能开始任何用户故事实现

### 状态管理与存储

- [X] T008 在 `src/lib/state/store.ts` 中添加布局状态切片（LayoutState 接口）
- [X] T009 实现布局存储服务 `src/lib/storage/layoutStorage.ts`（保存/加载/验证）
- [X] T010 [P] 实现布局配置验证函数（validateLayoutConfiguration, clampSplitPosition）
- [X] T011 [P] 实现视口状态计算函数 `calculateViewportState` 在 `src/lib/hooks/useResponsiveLayout.ts`

### 基础工具函数测试

- [X] T012 [P] 布局存储单元测试 `tests/unit/layout/layoutStorage.test.ts`
- [X] T013 [P] 分隔线逻辑单元测试 `tests/unit/layout/splitterLogic.test.ts`
- [X] T014 [P] 布局状态管理单元测试 `tests/unit/layout/layoutStore.test.ts`

**检查点**: 基础设施就绪 - 用户故事实现现在可以并行开始

---

## Phase 3: User Story 1 - 同屏预览与配置 (Priority: P1) 🎯 MVP

**目标**: 实现左右/上下分栏布局，让预览和配置在同一视野内可见，无需滚动

**独立测试**: 用户打开编辑器，加载音频文件，在 1920x1080 屏幕上无需滚动即可同时看到预览效果和所有主要配置控件

**验收标准**:
- SC-001: 1920x1080 屏幕下预览+配置同屏可见
- SC-002: 布局调整 < 500ms
- SC-006: 布局切换不中断音频播放

### 测试先行 (TDD) ⚠️

> **注意: 先编写这些测试，确保它们在实现前失败**

- [X] T015 [P] [US1] E2E 测试：同屏预览与配置可见性 `tests/e2e/layout-workflow.spec.ts`（验证 1920x1080 下预览+配置同屏可见）
- [X] T016 [P] [US1] 集成测试：基础布局切换 `tests/integration/layout-interaction.test.ts`（验证左右/上下分栏切换）

### 核心组件实现

- [X] T017 [P] [US1] 创建 `SplitLayout` 组件 `src/components/layout/SplitLayout.tsx`（实现 Grid 布局容器）
- [X] T018 [P] [US1] 创建布局样式 `src/styles/layout.css`（Grid/Flexbox 样式 + 动画）
- [X] T019 [US1] 重构 `Studio` 页面 `src/pages/Studio.tsx`（集成 SplitLayout，替换垂直堆叠）
- [X] T020 [US1] 实现 Canvas 响应容器尺寸（在 `src/lib/render/oscilloscopeRenderer.ts` 中添加 ResizeObserver）
- [X] T021 [US1] 验证音频播放不受布局影响（测试布局切换时播放状态保持）

### 集成与验证

- [X] T022 [US1] 集成布局状态到 Zustand store（连接 SplitLayout 与状态管理）
- [X] T023 [US1] 添加布局配置持久化（LocalStorage 保存/恢复）
- [ ] T024 [US1] 验收测试：完整工作流（加载音频 → 查看同屏 → 刷新恢复）

**检查点**: 此时 User Story 1 应完全可用且可独立测试 - 可作为 MVP 发布

---

## Phase 4: User Story 2 - 灵活布局调整 (Priority: P2)

**目标**: 允许用户通过拖动分隔线动态调整预览和配置面板的比例

**独立测试**: 用户可以拖动分隔线调整布局比例，调整后的比例在刷新页面后仍然保持

**验收标准**:
- 分隔线平滑拖动，实时重渲染预览
- 拖动比例持久化
- 最小宽度限制（20%）
- 触摸设备支持（≥44px 触摸目标）

### 测试先行 (TDD) ⚠️

- [X] T025 [P] [US2] 集成测试：分隔线拖动交互 `tests/integration/layout-interaction.test.ts`（验证鼠标拖动更新位置）
- [X] T026 [P] [US2] 集成测试：触摸设备拖动 `tests/integration/layout-interaction.test.ts`（验证触摸手势）
- [X] T027 [P] [US2] E2E 测试：拖动持久化 `tests/e2e/layout-workflow.spec.ts`（拖动 → 刷新 → 验证恢复）

### 分隔线组件实现

- [X] T028 [P] [US2] 创建 `Splitter` 组件 `src/components/layout/Splitter.tsx`（可拖动分隔线）
- [X] T029 [P] [US2] 实现 `useSplitterDrag` hook `src/lib/hooks/useSplitterDrag.ts`（拖动逻辑 + 鼠标/触摸事件）
- [X] T030 [US2] 集成 Splitter 到 SplitLayout（添加分隔线到布局容器）
- [X] T031 [US2] 实现分隔线位置限制（20-80% 边界检查）
- [X] T032 [US2] 添加拖动性能优化（requestAnimationFrame 节流）

### 持久化与边界处理

- [X] T033 [US2] 实现分隔线位置持久化（更新 layoutStorage.ts）
- [X] T034 [US2] 添加触摸手势冲突处理（preventDefault + touch-action: none）
- [X] T035 [US2] 添加触摸目标尺寸验证（确保 ≥44px）
- [ ] T036 [US2] 验收测试：完整拖动流程（拖动 → 限制 → 保存 → 恢复）

**检查点**: User Story 1 和 2 现在都应独立工作

---

## Phase 5: User Story 3 - 多屏幕与响应式适配 (Priority: P2)

**目标**: 智能适配不同屏幕尺寸，在小屏幕上自动切换到合适的布局模式

**独立测试**: 在不同屏幕尺寸下（1366x768、iPad Pro、4K）打开编辑器，系统自动选择最优布局模式

**验收标准**:
- SC-005: 支持 1366x768 到 4K 的所有常见尺寸
- 宽屏（≥1920px）默认左右分栏
- 标准笔记本（1366-1920px）提供切换选项
- 小屏幕（<1366px）默认上下分栏
- 窗口 resize 时平滑过渡

### 测试先行 (TDD) ⚠️

- [ ] T037 [P] [US3] 单元测试：视口状态计算 `tests/unit/layout/layoutStore.test.ts`（验证 screenSizeRange 分类）
- [ ] T038 [P] [US3] 集成测试：响应式断点切换 `tests/integration/layout-interaction.test.ts`（验证窗口 resize 触发布局变化）
- [ ] T039 [P] [US3] E2E 测试：多屏幕适配 `tests/e2e/layout-workflow.spec.ts`（不同视口尺寸下验证布局）

### 响应式逻辑实现

- [ ] T040 [P] [US3] 实现 `useResponsiveLayout` hook `src/lib/hooks/useResponsiveLayout.ts`（监听视口变化）
- [ ] T041 [P] [US3] 实现响应式断点逻辑（matchMedia 监听 + 防抖）
- [ ] T042 [US3] 集成响应式逻辑到 SplitLayout（根据屏幕尺寸自动切换）
- [ ] T043 [US3] 实现多屏幕布局记忆（为 small/medium/large 存储独立配置）
- [ ] T044 [US3] 添加窗口 resize 防抖（150ms 防抖避免闪烁）

### 跨屏幕体验优化

- [ ] T045 [US3] 实现布局变化提示（屏幕尺寸变化时显示提示）
- [ ] T046 [US3] 处理极端窗口尺寸（<800x600 显示友好提示）
- [ ] T047 [US3] 处理高 DPI 缩放（125%/150%/200% 正确计算空间）
- [ ] T048 [US3] 验收测试：完整响应式流程（resize → 自动切换 → 记忆偏好）

**检查点**: User Story 1、2、3 现在都应独立工作

---

## Phase 6: User Story 4 - 布局模式切换 (Priority: P3)

**目标**: 提供手动布局模式切换功能（左右/上下/全屏预览）和键盘快捷键

**独立测试**: 用户可以通过界面按钮或键盘快捷键切换布局模式，编辑状态不受影响

**验收标准**:
- 显示可用布局模式选项
- 全屏预览模式占满窗口
- 快捷键快速呼出配置面板（ESC/F）
- 支持键盘快捷键切换（Ctrl+L）

### 测试先行 (TDD) ⚠️

- [ ] T049 [P] [US4] 集成测试：布局模式切换 `tests/integration/layout-interaction.test.ts`（验证按钮切换模式）
- [ ] T050 [P] [US4] 集成测试：键盘快捷键 `tests/integration/layout-interaction.test.ts`（验证 Ctrl+L 切换）
- [ ] T051 [P] [US4] E2E 测试：全屏预览模式 `tests/e2e/layout-workflow.spec.ts`（验证全屏 + ESC 退出）

### 模式切换组件实现

- [ ] T052 [P] [US4] 创建 `LayoutModeSwitcher` 组件 `src/components/layout/LayoutModeSwitcher.tsx`（布局切换按钮）
- [ ] T053 [P] [US4] 创建 `FullScreenPreview` 组件 `src/components/layout/FullScreenPreview.tsx`（全屏预览模式）
- [ ] T054 [US4] 集成 LayoutModeSwitcher 到 Studio 页面（添加切换按钮）
- [ ] T055 [US4] 实现全屏预览逻辑（隐藏配置面板，快捷键呼出）
- [ ] T056 [US4] 实现键盘快捷键（Ctrl+L 循环切换布局）

### 全屏模式优化

- [ ] T057 [US4] 实现全屏配置面板浮动显示（ESC/F 键呼出）
- [ ] T058 [US4] 添加全屏模式动画（300ms 过渡）
- [ ] T059 [US4] 处理快捷键冲突检测（避免与浏览器快捷键冲突）
- [ ] T060 [US4] 验收测试：完整模式切换流程（按钮切换 → 快捷键 → 全屏 → 恢复）

**检查点**: 所有用户故事现在都应独立可用

---

## Phase 7: 无障碍与性能优化 (Cross-Cutting)

**目的**: 确保布局功能满足 WCAG 2.1 AA 标准和性能要求

### 无障碍支持

- [ ] T061 [P] 添加分隔线键盘操作（Tab 聚焦 + 方向键调整 ± 5%）
- [ ] T062 [P] 添加 ARIA 属性（role="separator", aria-label, aria-valuenow）
- [ ] T063 [P] 实现焦点可见性（focus: 2px 边框，对比度 ≥ 3:1）
- [ ] T064 [P] 添加屏幕阅读器支持（布局模式变化朗读）
- [ ] T065 运行 axe 无障碍审计（确保达到 WCAG 2.1 AA 级）

### 性能优化

- [ ] T066 [P] 优化布局切换动画（CSS Transitions + GPU 加速）
- [ ] T067 [P] 优化分隔线拖动性能（requestAnimationFrame 节流到 60fps）
- [ ] T068 [P] 添加 will-change 提示（拖动时添加，结束后移除）
- [ ] T069 [P] 实现低端设备动画降级（检测 hardwareConcurrency < 4 禁用动画）
- [ ] T070 [P] 尊重 prefers-reduced-motion（用户偏好减少动画时禁用）
- [ ] T071 验证性能指标（布局切换 < 300ms，拖动 ≥ 55fps）

### 性能测试

- [ ] T072 [P] 预览性能测试 `tests/integration/preview-performance.test.ts`（验证布局调整不影响渲染）
- [ ] T073 运行 Chrome DevTools Performance 审计（验证无 Layout Thrashing）

**检查点**: 无障碍和性能优化完成

---

## Phase 8: 国际化与文档 (Polish)

**目的**: 多语言支持和完善文档

### 国际化

- [ ] T074 [P] 添加布局相关翻译到 `src/lib/i18n/locales/zh-CN.json`（中文）
- [ ] T075 [P] 添加布局相关翻译到 `src/lib/i18n/locales/en-US.json`（英文）
- [ ] T076 应用 i18n 到所有布局组件（按钮、提示、快捷键说明）

### 文档与验证

- [ ] T077 [P] 更新 README.md（添加布局功能说明）
- [ ] T078 运行 quickstart.md 验证（验证开发者上手指南准确性）
- [ ] T079 代码清理与重构（移除 console.log，统一命名）
- [ ] T080 运行完整测试套件（单元 + 集成 + E2E）

**最终检查点**: 功能完整，可发布

---

## Dependencies & Execution Order

### 阶段依赖关系

- **Setup (Phase 1)**: 无依赖 - 立即开始
- **Foundational (Phase 2)**: 依赖 Setup 完成 - **阻塞所有用户故事**
- **User Stories (Phase 3-6)**: 全部依赖 Foundational 完成
  - 用户故事之间**无依赖**，可并行实现（如有人员）
  - 或按优先级顺序实施（P1 → P2 → P3）
- **无障碍与性能 (Phase 7)**: 依赖所有用户故事完成
- **国际化与文档 (Phase 8)**: 依赖所有功能完成

### 用户故事依赖关系

- **User Story 1 (P1)**: Foundational 完成后即可开始 - 无其他故事依赖 ✅ MVP
- **User Story 2 (P2)**: Foundational 完成后即可开始 - 依赖 US1 的 SplitLayout 组件
- **User Story 3 (P2)**: Foundational 完成后即可开始 - 依赖 US1 的 SplitLayout 组件
- **User Story 4 (P3)**: Foundational 完成后即可开始 - 依赖 US1 的 SplitLayout 组件

### 每个用户故事内部

- 测试必须先编写并**失败**，再实现功能
- 组件 → Hook → 集成 → 验收测试
- 完成一个故事后再转到下一个优先级

### 并行执行机会

- Phase 1: 所有 [P] 标记的 Setup 任务可并行
- Phase 2: 所有 [P] 标记的 Foundational 任务可并行
- Phase 3-6: 一旦 Foundational 完成，**所有用户故事可并行开始**（如团队容量允许）
- Phase 7: 所有 [P] 标记的优化任务可并行
- Phase 8: 所有 [P] 标记的国际化任务可并行

---

## Parallel Example: User Story 1

```bash
# 同时启动 User Story 1 的所有测试：
Task: "E2E 测试：同屏预览与配置可见性 tests/e2e/layout-workflow.spec.ts"
Task: "集成测试：基础布局切换 tests/integration/layout-interaction.test.ts"

# 同时启动 User Story 1 的所有核心组件：
Task: "创建 SplitLayout 组件 src/components/layout/SplitLayout.tsx"
Task: "创建布局样式 src/styles/layout.css"
```

---

## Implementation Strategy

### MVP First (仅 User Story 1)

1. 完成 Phase 1: Setup
2. 完成 Phase 2: Foundational（关键 - 阻塞所有故事）
3. 完成 Phase 3: User Story 1
4. **停止并验证**: 独立测试 User Story 1
5. 如准备就绪则部署/演示

### 增量交付

1. 完成 Setup + Foundational → 基础就绪
2. 添加 User Story 1 → 独立测试 → 部署/演示（MVP！）
3. 添加 User Story 2 → 独立测试 → 部署/演示
4. 添加 User Story 3 → 独立测试 → 部署/演示
5. 添加 User Story 4 → 独立测试 → 部署/演示
6. 每个故事都在不破坏先前故事的情况下增加价值

### 并行团队策略

多开发者环境下：

1. 团队一起完成 Setup + Foundational
2. 一旦 Foundational 完成：
   - 开发者 A: User Story 1（同屏预览）
   - 开发者 B: User Story 2（拖动调整）
   - 开发者 C: User Story 3（响应式适配）
3. 故事独立完成并集成

---

## Notes

- **[P]** 任务 = 不同文件，无依赖
- **[Story]** 标签将任务映射到特定用户故事，便于追溯
- 每个用户故事应可独立完成和测试
- 实现前验证测试失败
- 每个任务或逻辑组后提交
- 在任何检查点停止以独立验证故事
- 避免：模糊任务、相同文件冲突、破坏独立性的跨故事依赖

---

## Summary

**总任务数**: 80 个任务

**按用户故事分布**:
- Setup (Phase 1): 7 个任务
- Foundational (Phase 2): 7 个任务
- User Story 1 - 同屏预览与配置 (P1): 10 个任务 🎯 MVP
- User Story 2 - 灵活布局调整 (P2): 12 个任务
- User Story 3 - 多屏幕响应式 (P2): 12 个任务
- User Story 4 - 布局模式切换 (P3): 12 个任务
- 无障碍与性能优化: 13 个任务
- 国际化与文档: 7 个任务

**并行机会**: 35 个任务标记为 [P]，可在其阶段内并行执行

**独立测试标准**:
- US1: 1920x1080 屏幕下预览+配置同屏可见，无需滚动
- US2: 拖动分隔线调整比例，刷新后保持
- US3: 不同屏幕尺寸下自动选择最优布局
- US4: 按钮和快捷键切换布局模式

**建议 MVP 范围**: User Story 1（同屏预览与配置）- 10 个任务，解决核心用户痛点

**格式验证**: ✅ 所有任务遵循 `- [ ] [ID] [P?] [Story?] Description + 文件路径` 格式

---

**Tasks.md Complete** ✓  
**Ready for Implementation** 🚀

