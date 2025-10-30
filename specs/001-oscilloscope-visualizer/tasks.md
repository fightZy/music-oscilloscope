# Tasks: Web 在线示波器音乐（自动生成可分享视频）

**Input**: 设计文档来自 `D:\code\music-oscilloscope\specs\001-oscilloscope-visualizer\`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**测试策略**: 本任务列表包含完整的测试用例，采用 TDD 方法，确保核心功能有充分的测试覆盖。

**组织方式**: 任务按用户故事分组，每个故事可独立实现和测试。

## 格式说明: `[ID] [P?] [Story] 描述`

- **[P]**: 可并行执行（不同文件，无依赖）
- **[Story]**: 任务所属用户故事（如 US1, US2, US3）
- 描述中包含精确的文件路径

## 路径约定

- 单体项目：`src/`, `tests/` 位于仓库根目录
- 基于 plan.md 的项目结构

---

## Phase 1: 项目初始化

**目的**: 项目基础设施和结构搭建

- [X] T001 验证项目依赖安装完整性（package.json 中的 dependencies）
- [X] T002 [P] 配置 Vitest 测试环境在 vite.config.ts
- [X] T003 [P] 配置 React Testing Library 在 tests/setup.ts
- [X] T004 [P] 配置 Playwright E2E 测试框架在 playwright.config.ts
- [X] T005 验证开发服务器启动和 HMR 功能

---

## Phase 2: 基础设施层（阻塞性前置条件）

**目的**: 核心基础设施，必须在任何用户故事开始前完成

**⚠️ 关键**: 所有用户故事工作必须等待此阶段完成

### 音频基础设施

- [X] T006 [P] 实现 Web Audio 上下文管理在 src/lib/audio/analyzer.ts
- [X] T007 [P] 实现音频解码和采样率转换在 src/services/audioLoader.ts
- [X] T008 单元测试：音频分析器初始化和资源管理在 tests/unit/audio/analyzer.test.ts

### 渲染基础设施

- [X] T009 [P] 实现 Canvas 2D 渲染器基类在 src/lib/render/oscilloscopeRenderer.ts
- [X] T010 [P] 实现 OffscreenCanvas 能力检测在 src/lib/env/capabilities.ts
- [X] T011 [P] 实现渲染 Worker 骨架在 src/lib/worker/renderer.worker.ts
- [X] T012 单元测试：渲染器初始化和画布创建在 tests/unit/render/oscilloscopeRenderer.test.ts

### 状态管理基础设施

- [X] T013 实现全局状态 Store 在 src/lib/state/store.ts（Project、Template、ExportJob 状态）
- [X] T014 实现 IndexedDB 初始化和 schema 在 src/lib/storage/indexedDb.ts
- [X] T015 单元测试：状态管理和持久化在 tests/unit/state/store.test.ts

### 性能基础设施

- [X] T016 [P] 实现自适应质量降级策略在 src/lib/perf/adaptiveQuality.ts
- [X] T017 [P] 实现音视频同步时钟在 src/lib/av/syncClock.ts
- [X] T018 单元测试：性能监控和降级逻辑在 tests/unit/perf/adaptiveQuality.test.ts

### 国际化基础设施

- [X] T019 [P] 验证 i18n 配置和语言切换在 src/lib/i18n/index.tsx
- [X] T020 [P] 补充中英文翻译文本在 src/lib/i18n/locales/zh-CN.json 和 en-US.json

**检查点**: 基础设施就绪 - 用户故事实现现可并行开始

---

## Phase 3: User Story 1 - 快速生成并预览示波器视频 (Priority: P1) 🎯 MVP

**目标**: 实现"上传音频 → 自动分析 → 实时预览 → 一键导出"的核心流程

**独立测试**: 只需实现上传→预览→导出这一条完整链路即可验证产品核心价值

### US1 测试用例（优先编写，确保失败后再实现）

- [X] T021 [P] [US1] E2E 测试：上传音频到首帧预览 ≤3 秒在 tests/e2e/upload-to-preview.spec.ts
- [X] T022 [P] [US1] E2E 测试：完整流程"上传→预览→导出"在 tests/e2e/core-workflow.spec.ts
- [X] T023 [P] [US1] 集成测试：音频上传和解析流程在 tests/integration/audio-upload.test.ts
- [X] T024 [P] [US1] 集成测试：预览渲染帧率监控（≥30fps 桌面/≥24fps 移动）在 tests/integration/preview-performance.test.ts
- [X] T025 [P] [US1] 集成测试：导出音画同步验证（偏差 <80ms）在 tests/integration/export-sync.test.ts
- [X] T026 [P] [US1] 单元测试：文件大小验证（≤200MB）和错误提示在 tests/unit/upload/file-validation.test.ts
- [ ] T027 [P] [US1] 单元测试：默认模板渲染在 tests/unit/templates/default.test.ts

### US1 核心组件实现

- [ ] T028 [P] [US1] 实现上传区域组件（拖拽+选择文件）在 src/components/UploadArea.tsx
- [ ] T029 [P] [US1] 实现错误边界组件在 src/components/ErrorBoundary.tsx
- [ ] T030 [US1] 实现文件验证逻辑（大小、格式、错误提示）在 src/services/audioLoader.ts
- [ ] T031 [US1] 实现音频解析和特征提取（时域/频域/能量）在 src/lib/audio/analyzer.ts

### US1 预览功能实现

- [ ] T032 [US1] 实现默认模板（XY 李萨如）在 src/lib/templates/xyLissajous.ts
- [ ] T033 [US1] 实现预览控制组件（播放/暂停/进度条）在 src/components/PreviewControls.tsx
- [ ] T034 [US1] 实现帧合成器（音频数据→视觉参数）在 src/lib/render/composition/frameComposer.ts
- [ ] T035 [US1] 集成音频分析器和渲染器到预览流程
- [ ] T036 [US1] 实现首帧预览性能优化（目标 ≤3 秒）

### US1 导出功能实现

- [ ] T037 [P] [US1] 实现 MediaRecorder 导出器（WebM 格式）在 src/services/exporter.ts
- [ ] T038 [P] [US1] 实现导出进度显示组件在 src/components/ExportProgress.tsx
- [ ] T039 [US1] 实现导出队列管理和重试逻辑在 src/services/exporter.ts
- [ ] T040 [US1] 集成音视频同步时钟到导出流程
- [ ] T041 [US1] 实现默认导出预设（1080p@30fps）在 src/lib/export/presets.ts

### US1 页面集成

- [ ] T042 [US1] 实现 Studio 主页面（整合上传、预览、导出）在 src/pages/Studio.tsx
- [ ] T043 [US1] 实现组件间状态同步和错误处理
- [ ] T044 [US1] 添加关键操作的无障碍支持（ARIA 标签、键盘操作）

### US1 验收测试

- [ ] T045 [US1] 验证 E2E 测试全部通过（T021-T022）
- [ ] T046 [US1] 验证集成测试全部通过（T023-T025）
- [ ] T047 [US1] 手动测试：上传 30-60 秒音频，验证 3 秒内预览且节拍同步
- [ ] T048 [US1] 手动测试：导出视频，验证 1080p@30fps 且音画同步 <80ms
- [ ] T049 [US1] 性能测试：桌面预览 ≥30fps，移动端 ≥24fps

**检查点**: User Story 1 应完全可用且可独立测试

---

## Phase 4: User Story 2 - 个性化外观与参数调节 (Priority: P2)

**目标**: 提供多种模板选择和实时参数调节能力

**独立测试**: 不依赖账户系统，可直接测试"选择模板→调节参数→实时预览"

### US2 测试用例

- [ ] T050 [P] [US2] E2E 测试：模板切换响应时间 <300ms 在 tests/e2e/template-switching.spec.ts
- [ ] T051 [P] [US2] E2E 测试：参数调节实时预览流畅度在 tests/e2e/parameter-adjustment.spec.ts
- [ ] T052 [P] [US2] 集成测试：模板热切换不重载音频在 tests/integration/template-hot-swap.test.ts
- [ ] T053 [P] [US2] 集成测试：参数变化对帧率影响监控在 tests/integration/parameter-performance.test.ts
- [ ] T054 [P] [US2] 单元测试：环形模板渲染逻辑在 tests/unit/templates/ring.test.ts
- [ ] T055 [P] [US2] 单元测试：条形模板渲染逻辑在 tests/unit/templates/bars.test.ts
- [ ] T056 [P] [US2] 单元测试：频谱模板渲染逻辑在 tests/unit/templates/spectrum.test.ts
- [ ] T057 [P] [US2] 单元测试：粒子模板渲染逻辑在 tests/unit/templates/particles.test.ts
- [ ] T058 [P] [US2] 单元测试：参数验证和范围限制在 tests/unit/templates/params.test.ts

### US2 模板实现

- [ ] T059 [P] [US2] 实现环形示波器模板在 src/lib/templates/ring.ts
- [ ] T060 [P] [US2] 实现条形频谱模板在 src/lib/templates/bars.ts
- [ ] T061 [P] [US2] 实现频谱混合模板在 src/lib/templates/spectrum.ts
- [ ] T062 [P] [US2] 实现粒子效果模板在 src/lib/templates/particles.ts
- [ ] T063 [US2] 实现模板注册和管理系统在 src/lib/templates/index.ts
- [ ] T064 [US2] 实现模板参数定义和验证在 src/lib/templates/params.ts

### US2 参数调节实现

- [ ] T065 [US2] 实现参数滑块组件在 src/components/ParameterSliders.tsx
- [ ] T066 [US2] 实现模板选择器组件在 src/components/TemplatePicker.tsx
- [ ] T067 [US2] 实现参数实时预览更新机制
- [ ] T068 [US2] 实现"重置为默认"功能
- [ ] T069 [US2] 实现"惊喜随机化"功能在 src/lib/templates/randomize.ts

### US2 性能优化

- [ ] T070 [US2] 实现参数变更防抖优化
- [ ] T071 [US2] 实现模板切换过渡动画
- [ ] T072 [US2] 集成自适应质量降级到模板系统

### US2 草稿功能实现

- [ ] T073 [P] [US2] 实现草稿自动保存（最近 5 次）在 src/lib/storage/drafts.ts
- [ ] T074 [P] [US2] 实现草稿命名和复用 UI
- [ ] T075 [P] [US2] 实现参数预设导入/导出功能
- [ ] T076 [US2] 单元测试：草稿持久化和恢复在 tests/unit/storage/drafts.test.ts

### US2 验收测试

- [ ] T077 [US2] 验证 E2E 测试全部通过（T050-T051）
- [ ] T078 [US2] 验证集成测试全部通过（T052-T053）
- [ ] T079 [US2] 验证单元测试全部通过（T054-T058, T076）
- [ ] T080 [US2] 手动测试：切换 6 种模板，验证切换 <300ms 且不重载音频
- [ ] T081 [US2] 手动测试：调节参数，验证实时预览流畅≥30fps
- [ ] T082 [US2] 手动测试：草稿保存和恢复功能正常

**检查点**: User Story 1 和 2 应都可独立工作

---

## Phase 5: User Story 3 - 一键社媒适配与分享 (Priority: P3)

**目标**: 提供平台预设和导出配置优化

**独立测试**: 只依赖已生成预览，即可测试不同平台导出

### US3 测试用例

- [ ] T083 [P] [US3] E2E 测试：平台预设导出（9:16, 16:9, 1:1, 4:5）在 tests/e2e/platform-export.spec.ts
- [ ] T084 [P] [US3] 集成测试：导出分辨率和画幅验证在 tests/integration/export-resolution.test.ts
- [ ] T085 [P] [US3] 集成测试：水印位置和可见性验证在 tests/integration/watermark.test.ts
- [ ] T086 [P] [US3] 单元测试：安全区计算逻辑在 tests/unit/export/safe-area.test.ts
- [ ] T087 [P] [US3] 单元测试：平台预设配置在 tests/unit/export/presets.test.ts

### US3 平台预设实现

- [ ] T088 [P] [US3] 扩展导出预设：抖音/快手（9:16, 1080x1920）在 src/lib/export/presets.ts
- [ ] T089 [P] [US3] 扩展导出预设：B 站/YouTube（16:9, 1920x1080）在 src/lib/export/presets.ts
- [ ] T090 [P] [US3] 扩展导出预设：Instagram（1:1, 1080x1080 和 4:5）在 src/lib/export/presets.ts
- [ ] T091 [US3] 实现画幅自动裁切和留白逻辑在 src/services/exporter.ts

### US3 水印和署名实现

- [ ] T092 [P] [US3] 实现水印渲染层在 src/lib/render/overlays/watermark.ts
- [ ] T093 [P] [US3] 实现安全区域计算（避免遮挡主体）在 src/components/SafeAreaGuide.tsx
- [ ] T094 [US3] 集成水印到导出流程
- [ ] T095 [US3] 实现水印开关和位置配置 UI

### US3 导出面板增强

- [ ] T096 [US3] 实现导出配置面板在 src/components/ExportPanel.tsx
- [ ] T097 [US3] 实现平台预设快速选择 UI
- [ ] T098 [US3] 实现码率和质量档位选择
- [ ] T099 [US3] 实现导出范围选择（片段/全曲）

### US3 高级导出功能

- [ ] T100 [P] [US3] 实现 WebCodecs 导出器（MP4 格式）在 src/services/exporterWebCodecs.ts
- [ ] T101 [P] [US3] 实现 ffmpeg.wasm 兜底导出器在 src/services/exporterFfmpeg.ts
- [ ] T102 [US3] 实现导出引擎自动选择和回退逻辑
- [ ] T103 [US3] 单元测试：导出引擎选择逻辑在 tests/unit/export/engine-selection.test.ts

### US3 验收测试

- [ ] T104 [US3] 验证 E2E 测试全部通过（T083）
- [ ] T105 [US3] 验证集成测试全部通过（T084-T085）
- [ ] T106 [US3] 验证单元测试全部通过（T086-T087, T103）
- [ ] T107 [US3] 手动测试：导出 9:16 抖音预设，验证 1080x1920@30fps
- [ ] T108 [US3] 手动测试：水印开关生效且不遮挡主画面
- [ ] T109 [US3] 手动测试：在不同浏览器测试导出引擎回退逻辑

**检查点**: 所有用户故事应独立可用

---

## Phase 6: 完善与跨功能优化

**目的**: 影响多个用户故事的改进和完善

### 性能优化和缓存

- [ ] T110 [P] 实现缓存清理策略在 src/lib/storage/cacheCleanup.ts
- [ ] T111 [P] 实现缩略图生成服务在 src/services/thumbnail.ts
- [ ] T112 单元测试：缓存清理逻辑在 tests/unit/storage/cacheCleanup.test.ts

### 版权和隐私

- [ ] T113 [P] 实现版权声明弹窗在 src/components/CopyrightConsentModal.tsx
- [ ] T114 [P] 实现隐私策略说明和本地处理提示
- [ ] T115 E2E 测试：版权声明必须勾选才能导出在 tests/e2e/copyright-consent.spec.ts

### 设置页面

- [ ] T116 实现设置页面在 src/pages/Settings.tsx
- [ ] T117 [P] 实现语言切换 UI
- [ ] T118 [P] 实现色盲安全配色预设
- [ ] T119 [P] 实现性能设置选项
- [ ] T120 [P] 实现缓存管理 UI

### 无障碍增强

- [ ] T121 [P] 审计和修复 ARIA 标签在所有关键组件
- [ ] T122 [P] 实现键盘导航快捷键
- [ ] T123 [P] 添加无障碍样式在 src/styles/a11y.css
- [ ] T124 运行 Playwright accessibility 测试在 tests/e2e/accessibility.spec.ts

### 新手引导

- [ ] T125 实现首次使用引导流程（≤3 步，≤60 秒）
- [ ] T126 实现控件悬浮提示
- [ ] T127 E2E 测试：新手引导完整流程在 tests/e2e/onboarding.spec.ts

### 测试覆盖率和质量

- [ ] T128 运行完整测试套件并生成覆盖率报告（目标：P1 路径 ≥80%）
- [ ] T129 修复所有失败的单元测试
- [ ] T130 修复所有失败的集成测试
- [ ] T131 修复所有失败的 E2E 测试
- [ ] T132 Contract 测试：验证 Project/Template/ExportJob 数据结构在 tests/contract/data-schemas.test.ts

### 文档和验证

- [ ] T133 [P] 更新 README.md 使用说明
- [ ] T134 [P] 验证 quickstart.md 流程可执行
- [ ] T135 [P] 添加性能基准测试文档
- [ ] T136 验证所有 FR-001 到 FR-012 功能需求满足

---

## 依赖关系与执行顺序

### 阶段依赖

- **项目初始化（Phase 1）**: 无依赖 - 可立即开始
- **基础设施层（Phase 2）**: 依赖 Phase 1 完成 - 阻塞所有用户故事
- **用户故事（Phase 3-5）**: 全部依赖 Phase 2 完成
  - 用户故事可并行进行（如果有足够人力）
  - 或按优先级顺序执行（P1 → P2 → P3）
- **完善优化（Phase 6）**: 依赖所有目标用户故事完成

### 用户故事依赖

- **User Story 1 (P1)**: Phase 2 完成后可开始 - 不依赖其他故事
- **User Story 2 (P2)**: Phase 2 完成后可开始 - 可与 US1 并行，但复用 US1 的音频加载
- **User Story 3 (P3)**: Phase 2 完成后可开始 - 可与 US1/US2 并行，但复用 US1 的预览和导出基础

### 每个用户故事内部

- 测试优先：测试用例必须先编写并失败，然后再实现
- 模型先于服务
- 服务先于组件
- 核心实现先于集成
- 故事完成后再进入下一个优先级

### 并行机会

- 所有标记 [P] 的 Setup 任务可并行
- 所有标记 [P] 的 Foundational 任务可并行（Phase 2 内）
- Phase 2 完成后，所有用户故事可并行开始（如果团队容量允许）
- 每个用户故事内标记 [P] 的测试可并行
- 每个用户故事内标记 [P] 的模板实现可并行
- 不同用户故事可由不同团队成员并行工作

---

## 并行示例：User Story 1

```bash
# 同时启动 User Story 1 的所有测试：
任务: "E2E 测试：上传音频到首帧预览 ≤3 秒在 tests/e2e/upload-to-preview.spec.ts"
任务: "E2E 测试：完整流程'上传→预览→导出'在 tests/e2e/core-workflow.spec.ts"
任务: "集成测试：音频上传和解析流程在 tests/integration/audio-upload.test.ts"
任务: "集成测试：预览渲染帧率监控在 tests/integration/preview-performance.test.ts"
任务: "集成测试：导出音画同步验证在 tests/integration/export-sync.test.ts"

# 同时启动 User Story 1 的核心组件：
任务: "实现上传区域组件在 src/components/UploadArea.tsx"
任务: "实现错误边界组件在 src/components/ErrorBoundary.tsx"
```

---

## 实施策略

### MVP 优先（仅 User Story 1）

1. 完成 Phase 1: 项目初始化
2. 完成 Phase 2: 基础设施层（关键 - 阻塞所有故事）
3. 完成 Phase 3: User Story 1
4. **停止并验证**: 独立测试 User Story 1
5. 如果就绪则部署/演示

### 增量交付

1. 完成 Setup + Foundational → 基础就绪
2. 添加 User Story 1 → 独立测试 → 部署/演示（MVP！）
3. 添加 User Story 2 → 独立测试 → 部署/演示
4. 添加 User Story 3 → 独立测试 → 部署/演示
5. 每个故事都增加价值，不破坏之前的故事

### 并行团队策略

多开发者情况下：

1. 团队一起完成 Setup + Foundational
2. Foundational 完成后：
   - 开发者 A: User Story 1
   - 开发者 B: User Story 2
   - 开发者 C: User Story 3
3. 故事独立完成和集成

---

## 注释

- [P] 任务 = 不同文件，无依赖
- [Story] 标签将任务映射到特定用户故事，便于追溯
- 每个用户故事应可独立完成和测试
- 实现前验证测试失败
- 每个任务或逻辑组后提交
- 在任何检查点停止以独立验证故事
- 避免：模糊任务、同文件冲突、破坏独立性的跨故事依赖

---

## 测试覆盖率目标

- **Unit Tests**: 覆盖所有核心算法和工具函数 ≥85%
- **Integration Tests**: 覆盖关键流程（音频处理、渲染、导出）≥80%
- **E2E Tests**: 覆盖 P1 核心路径（上传→预览→导出）100%
- **Contract Tests**: 验证所有数据模型结构
- **Performance Tests**: 验证所有性能目标（首帧、FPS、同步）

---

## 总结

- **总任务数**: 136 个任务
- **User Story 1 任务数**: 29 个（T021-T049）
- **User Story 2 任务数**: 33 个（T050-T082）
- **User Story 3 任务数**: 27 个（T083-T109）
- **基础和完善任务数**: 47 个
- **并行机会**: 每个阶段内大量 [P] 标记任务可并行执行
- **建议 MVP 范围**: Phase 1 + Phase 2 + Phase 3（User Story 1）
- **测试优先**: 每个用户故事都包含完整的测试用例，采用 TDD 方法
