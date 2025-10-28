# Implementation Plan: Web 在线示波器音乐（自动生成可分享视频）

**Branch**: `001-oscilloscope-visualizer` | **Date**: 2025-10-27 | **Spec**: `D:\\code\\music-oscilloscope\\specs\\001-oscilloscope-visualizer\\spec.md`
**Input**: Feature specification from `/specs/001-oscilloscope-visualizer/spec.md`

**Note**: This document was generated via `/speckit.plan` per `.specify/templates/commands/plan.md`.

## Summary

目标：在浏览器内完成“上传音频 → 自动分析 → 实时预览示波器 → 一键导出可分享视频”。
技术路径：基于 Web Audio 提取时域/频域与节拍等特征，Canvas 2D（可用时 OffscreenCanvas + Worker）渲染 1080p 预览，导出首选 MediaRecorder（WebM/VP8/VP9+Opus），可用时优先 WebCodecs + mp4box.js 产出 MP4，无法使用时以 ffmpeg.wasm 兜底。全流程仅在本地执行，确保隐私；严格控制 A/V 同步（偏差 < 80ms）与预览帧率（桌面 ≥30fps / 移动 ≥24fps），首帧预览 ≤3 秒。

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: TypeScript 5.x（严格模式）、React 18.x、Vite 5.x、UnoCSS 0.58+  
**Primary Dependencies**: React Router 6.x、Vitest、React Testing Library、Playwright、Web Audio API、Canvas 2D、OffscreenCanvas（可用时）+ Worker、MediaRecorder、WebCodecs（可用时）、mp4box.js、ffmpeg.wasm（兜底）  
**Storage**: IndexedDB + Cache Storage（草稿、最近 5 次参数、导出中间产物的本地缓存）；无后端持久化  
**Testing**: Vitest 单元/组件；React Testing Library 交互；Playwright E2E（覆盖 P1“上传→预览→导出”流程）  
**Target Platform**: 现代桌面/移动浏览器；Node.js 18+（工具链与本地开发）  
**Project Type**: 单体 Web SPA（前端内处理分析/渲染/导出）  
**Performance Goals**: 首帧预览 ≤3 秒；1080p 预览桌面 ≥30fps、移动 ≥24fps；导出音画同步偏差 < 80ms；导出 1080p@30fps 默认  
**Constraints**: 仅本地处理（无远端传输/存储）；上传文件 ≤200MB；性能不足时自动降级（关闭高开销特效/降低采样）；A11y 遵循 WCAG 2.1 AA  
**Scale/Scope**: 单应用、单浏览器客户端；无服务端扩展范围（后续如需云渲染将另立提案）

## Constitution Check

*GATE: 必须在 Phase 0 前通过；Phase 1 设计后复检。*

Pre-Design（依据宪章 v1.1.0）
- 技术基线：React 18、Vite 5、TS 5、UnoCSS → PASS
- 代码质量：ESLint/Prettier/Conventional Commits/CI 门禁 → PASS（计划阶段）
- 测试：Vitest/RTL、P1 路径 Playwright、P1 覆盖率 ≥80% → PASS（计划阶段）
- A11y/i18n：WCAG 2.1 AA、i18n-ready → PASS（计划阶段）
- 性能与分包：Lighthouse Mobile ≥80、动态分包、资源优化 → PASS（计划阶段）
- 领域基线：Web Audio/Canvas/Worker/MediaRecorder/WebCodecs/ffmpeg.wasm、本地化、同步 <80ms → PASS
- 领域门禁：预览 FPS、导出同步、本地化处理 → PASS（计划阶段）

Post-Design（待 Phase 1 产物复检）
- 设计延续上述选型与门禁；如有豁免将登记于 Complexity Tracking。

Re-check（Post-Design）
- 依据 `research.md`、`data-model.md` 与 `contracts/`，无新增与宪章冲突项；仍保持“本地处理、A/V <80ms、预览 FPS 保证”的门禁承诺。 → PASS

## Project Structure

### Documentation (this feature)

```text
specs/001-oscilloscope-visualizer/
├── plan.md              # 本文件（/speckit.plan 输出）
├── research.md          # Phase 0 输出
├── data-model.md        # Phase 1 输出
├── quickstart.md        # Phase 1 输出
└── contracts/           # Phase 1 输出
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
src/
├── components/
├── pages/
├── services/
├── assets/
├── styles/
└── lib/

tests/
├── unit/
├── integration/
└── contract/
```

**Structure Decision**: 采用单体 Web SPA。分析/渲染/导出以模块与 Worker 实现，契约主要用于模块边界和测试，而非服务端 API。

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
