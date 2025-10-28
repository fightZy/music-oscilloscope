---
title: Tasks - Web 在线示波器音乐（自动生成可分享视频）
description: 依设计文档生成的可执行任务清单（按用户故事分阶段、可并行、带依赖顺序）
generatedBy: /speckit.tasks
featureDir: D:\\code\\music-oscilloscope\\specs\\001-oscilloscope-visualizer
docs:
  - plan.md
  - spec.md
  - data-model.md
  - research.md
  - contracts/openapi.yaml
  - quickstart.md
---

## Phase 1 — Setup（项目初始化）

说明：建立基础工程、工具链、目录与基础页面骨架；不包含具体用户故事实现。

- [X] T001 初始化 Vite + React + TS 工程与脚本（package.json）
- [X] T002 配置构建与别名（vite.config.ts）
- [X] T003 配置 TypeScript 严格模式（tsconfig.json）
- [X] T004 配置 ESLint/Prettier/EditorConfig（.eslintrc.cjs、.prettierrc、.editorconfig）
- [X] T005 集成 UnoCSS 并设定基础原子类（uno.config.ts）
- [X] T006 创建应用入口与路由（src/main.tsx、src/router.tsx）
- [X] T007 创建应用壳与页面容器（src/App.tsx、src/pages/Studio.tsx）
- [X] T008 基础样式与 A11y 基线（src/styles/base.css、src/styles/a11y.css）
- [X] T009 初始化 i18n（中/英）（src/lib/i18n/index.ts）
- [X] T010 目录骨架落地（src/components/、src/services/、src/lib/、src/assets/、tests/）

## Phase 2 — Foundational（跨故事的前置能力）

说明：为后续用户故事解耦提供能力层，确保 US1-3 可独立接入。

- [X] T011 [P] 浏览器能力检测与降级策略（src/lib/env/capabilities.ts）
- [X] T012 音频载入服务（文件/拖拽/麦克风）（src/services/audioLoader.ts）
- [X] T013 音频分析管线（时域/频域/能量/可选 BPM）（src/lib/audio/analyzer.ts）
- [X] T014 [P] A/V 同步时钟与时间基（src/lib/av/syncClock.ts）
- [X] T015 渲染器核心（Canvas 2D）（src/lib/render/oscilloscopeRenderer.ts）
- [X] T016 [P] OffscreenCanvas + Worker 入口（可用时）（src/lib/worker/renderer.worker.ts）
- [X] T017 [P] 本地存储工具（IndexedDB/Cache）（src/lib/storage/indexedDb.ts）
- [X] T018 [P] 缓存清理与空间回收（src/lib/storage/cacheCleanup.ts）
- [X] T019 轻量状态管理（项目/模板/导出）（src/lib/state/store.ts）
- [X] T020 Studio 页面骨架与占位预览容器（src/pages/Studio.tsx）

## Phase 3 — User Story 1（P1）

目标：上传音频 → 自动分析 → 实时预览示波器 → 一键导出短视频。

独立测试标准：
- 3 秒内出现首帧预览且与节拍/能量变化一致。
- 导出 1080p@30fps，音画同步偏差 < 80ms。

- [X] T021 [US1] 上传/拖拽组件与文件校验（src/components/UploadArea.tsx）
- [X] T022 [P] [US1] 将 audioLoader 接入分析管线并驱动预览（src/pages/Studio.tsx）
- [X] T023 [US1] 预览控制条（播放/暂停/定位）（src/components/PreviewControls.tsx）
- [X] T024 [P] [US1] 默认可视化预设（线型/颜色/衰减）（src/lib/render/presets/default.ts）
- [X] T025 [US1] 首帧 ≤3 秒策略（延迟初始化/窗口化采样）（src/pages/Studio.tsx）
- [X] T026 [US1] 导出服务（MediaRecorder WebM）（src/services/exporter.ts）
- [X] T027 [P] [US1] 可用时启用 WebCodecs + mp4box.js（src/services/exporterWebCodecs.ts）
- [X] T028 [P] [US1] 兜底 ffmpeg.wasm 路径（src/services/exporterFfmpeg.ts）
- [X] T029 [US1] 导出进度与剩余时间估算 UI（src/components/ExportProgress.tsx）
- [X] T030 [US1] 版权合规勾选弹窗（导出前）（src/components/CopyrightConsentModal.tsx）

并行建议（示例）：
- T024 与 T022 可并行（不同文件，预设对接在集成时完成）。
- T027/T028 可并行实现，最终在 T026 聚合切换逻辑。

## Phase 4 — User Story 2（P2）

目标：模板选择与参数调节，实时反映在预览。

独立测试标准：
- 切换模板不重载音频，切换 < 300ms。
- 拖动参数滑杆，预览帧率 ≥ 30fps，响应与手势同步。

- [X] T031 [US2] 模板注册与元数据（≥6 种）（src/lib/templates/index.ts）
- [X] T032 [P] [US2] 模板：XY 李萨如（src/lib/templates/xyLissajous.ts）
- [X] T033 [P] [US2] 模板：环形（src/lib/templates/ring.ts）
- [X] T034 [P] [US2] 模板：条形（src/lib/templates/bars.ts）
- [X] T035 [P] [US2] 模板：频谱混合（src/lib/templates/spectrum.ts）
- [X] T036 [P] [US2] 模板：粒子（src/lib/templates/particles.ts）
- [X] T037 [US2] 参数 schema 与默认集（src/lib/templates/params.ts）
- [X] T038 [US2] 模板选择器 UI（src/components/TemplatePicker.tsx）
- [X] T039 [P] [US2] 参数滑杆/颜色选择 UI（src/components/ParameterSliders.tsx）
- [X] T040 [US2] 实时应用参数到渲染器（src/pages/Studio.tsx）

并行建议（示例）：
- T032–T036 可并行，完成后统一在 T031 注册。
- T039 UI 可与各模板实现并行，最终在 T040 联调。

## Phase 5 — User Story 3（P3）

目标：一键社媒适配与分享（平台预设、裁切/留白、水印）。

独立测试标准：
- 选择平台预设后，导出分辨率与画幅正确，音画同步。
- 开启水印后位置不遮挡主画面能量峰值区域。

- [X] T041 [US3] 平台预设定义（1:1/16:9/9:16/4:5）（src/lib/export/presets.ts）
- [X] T042 [P] [US3] 画幅适配/信箱化/裁切组合器（src/lib/render/composition/frameComposer.ts）
- [X] T043 [US3] 水印/署名覆盖层（src/lib/render/overlays/watermark.ts）
- [X] T044 [US3] 导出面板 UI（分辨率/帧率/码率/预设）（src/components/ExportPanel.tsx）
- [X] T045 [P] [US3] 预设与导出服务集成（src/services/exporter.ts）
- [X] T046 [US3] 可分享缩略图生成（src/services/thumbnail.ts）
- [X] T047 [P] [US3] 安全区指示与对齐辅助（src/components/SafeAreaGuide.tsx）

并行建议（示例）：
- T042/T043/T047 可并行，T045 统一接入导出服务。
- T044 UI 可并行，最终在集成阶段联调。

## Final Phase — Polish & Cross-Cutting（打磨与横切关注点）

- [X] T048 i18n 词条补全（中/英）（src/locales/zh.json、src/locales/en.json）
- [X] T049 关键控件键盘可达性与可读性（src/components/PreviewControls.tsx）
- [X] T050 草稿自动保存与最近 5 次参数（src/lib/storage/drafts.ts）
- [X] T051 "惊喜随机化"参数生成（src/lib/templates/randomize.ts）
- [X] T052 自适应性能降级策略（移动端优先）（src/lib/perf/adaptiveQuality.ts）
- [X] T053 错误边界与用户提示（src/components/ErrorBoundary.tsx）
- [X] T054 临时产物清理入口（设置页）（src/pages/Settings.tsx）
- [X] T055 同步 quickstart 文档步骤与脚本（specs/001-oscilloscope-visualizer/quickstart.md）

---

## 依赖关系（User Story 完成顺序）

- Phase 1（Setup）→ Phase 2（Foundational）
- US1（P1）优先完成，用作 MVP 与后续能力基线
- US2（P2）独立于 US3（P3），二者都依赖 US1 已产出的预览/渲染/导出能力

简单图：

```
Setup → Foundational → US1 → ┬→ US2
                              └→ US3
```

## 并行执行示例（按故事划分）

- US1：T024 与 T022 并行；T027 与 T028 并行；完成后在 T026 聚合
- US2：T032–T036 并行；T039 并行开发，T031/T040 收束
- US3：T042/T043/T047 并行；T044 并行；T045 收束

## Implementation Strategy（MVP 优先、渐进式交付）

1) 以 US1 为 MVP：完成“上传→预览→导出”闭环，验证首要价值与性能门槛（首帧 ≤3s、同步 <80ms）
2) 以模块边界稳定为前提扩展 US2（模板+参数），保持与 US1 的低耦合
3) 在 US1/US2 可靠后交付 US3（平台预设+水印），聚焦导出端能力
4) 最后统一进行 Polish，完善 i18n/A11y/草稿/异常与文档

---

## 生成报告

- 输出路径：D:\\code\\music-oscilloscope\\specs\\001-oscilloscope-visualizer\\tasks.md
- 任务总数：55
- 用户故事任务数：
  - US1：10（T021–T030）
  - US2：10（T031–T040）
  - US3：7（T041–T047）
- 并行机会：
  - US1：T024↔T022、T027↔T028
  - US2：T032–T036、T039 与模板实现并行
  - US3：T042/T043/T047、T044
- 独立测试标准：
  - US1：首帧 ≤3s；1080p@30fps；同步 <80ms
  - US2：模板切换 <300ms；预览 ≥30fps；参数实时生效
  - US3：分辨率/画幅正确；水印不遮挡主体；同步保持
- 建议 MVP 范围：仅 US1 全量交付
- 格式校验：全部任务均符合“`- [ ] Txxx [P?] [US?] 描述（含文件路径）`”规范


