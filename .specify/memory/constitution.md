<!--
Sync Impact Report
- Version change: 1.0.0 → 1.1.0
- Modified principles:
  - V. 性能与交付（预算与分包） → 补充渲染/导出阈值说明
- Added sections:
  - Core Principles VI. 音频分析/渲染/导出基线（Web Audio + Worker + 编码）
  - Stack and Standards: Domain Standards（音频分析、渲染、导出、存储）
  - Workflow and Quality Gates: 新增 A/V 同步与预览 FPS 门禁
- Removed sections: None
- Templates requiring updates/review:
  ✅ .specify/templates/plan-template.md（Constitution Check 与门禁一致）
  ✅ .specify/templates/spec-template.md（结构不变）
  ✅ .specify/templates/tasks-template.md（按故事分组不变）
  ✅ .specify/templates/checklist-template.md（无需更新）
  ✅ .specify/templates/agent-file-template.md（保持通用）
- Follow-ups: None
-->

# music-oscilloscope Constitution

## Core Principles

### I. 技术基线（React + Vite + TypeScript + UnoCSS）
- MUST 使用 React 18.x、Vite 5.x、TypeScript 5.x、UnoCSS（原子化样式）。
- MUST 开启 TypeScript 严格模式与增量构建；JSX 使用 automatic runtime。
- MUST 采用模块化目录：`src/` 下至少包含 `components/`、`routes/` 或 `pages/`、`assets/`、`styles/`。
- SHOULD 使用 React Router v6+ 进行路由；如用文件路由，需在文档中记录约定。
- Rationale: 统一现代前端栈，确保构建速度、类型安全与样式一致性。

### II. 代码质量与一致性（Lint/Format/约定式提交）
- MUST 使用 ESLint（typescript-eslint、react 插件）与 Prettier，CI 中强制 `lint` 与 `format:check` 通过。
- MUST 配置 `browserslist` 与 `tsconfig` 别名，避免相对路径地狱；禁止循环依赖（CI 检查）。
- MUST 使用 Conventional Commits；自动生成变更日志由工具链负责。
- SHOULD 在本地使用预提交钩子（lint-staged + husky）拦截风格与易错问题。
- Rationale: 一致性减少评审成本，并使自动化质量门禁可执行。

### III. 测试优先与分层测试（Vitest + RTL + Playwright）
- MUST 使用 Vitest 做单元与组件测试，React Testing Library 驱动交互。
- MUST 对关键用户路径提供 Playwright 端到端测试（至少 1 条 P1 流程）。
- MUST 设定最低覆盖率门槛：语句/分支/函数/行 ≥ 80%（对 P1 模块）；CI 阶段强制。
- SHOULD 以测试用例表达需求验收标准，做到可回归与可演示。
- Rationale: 测试即规范，保证重构与升级（依赖/工具链）时的稳定性。

### IV. 可访问性与国际化（A11y + i18n-ready）
- MUST 满足 WCAG 2.1 AA：语义化 HTML、可见焦点、键盘可达、对比度 ≥ 4.5:1。
- MUST 通过自动化无障碍检查（axe/持续集成插件），阻止高严重级问题进入主分支。
- SHOULD i18n-ready：用户可见文案集中管理，组件中禁止硬编码可见文本。
- Rationale: 面向所有用户的可用性与合规性，不成为后期扩展阻碍。

### V. 性能与交付（预算与分包）
- MUST 建立性能预算：Lighthouse Mobile（无登录页）PWA 关闭下 Performance ≥ 80。
- MUST 合理分包：按路由/大组件 `import()` 动态加载，公共依赖抽离 vendor chunk。
- MUST 资源优化：图片体积与格式（优先使用现代格式），UnoCSS safelist 控制关键类名。
- SHOULD 监控 bundle 体积变化并在 PR 中可见；超过阈值需说明与方案。
- Rationale: 以用户体验为中心的可度量目标，避免回退到“体感”评估。

### VI. 音频分析/渲染/导出基线（Web Audio + Worker + 编码）
- MUST 分析：使用 Web Audio `AnalyserNode` 获取时域/频域；重计算（峰值包络/能量/BPM 估计）优先 `OfflineAudioContext`。
- MUST 渲染：默认 Canvas 2D；支持时在 `Worker` 中用 `OffscreenCanvas` 提升 1080p 预览流畅度；移动端自动降级以保持 ≥24fps。
- MUST 导出首选：`MediaRecorder` 基于 `canvas.captureStream()` + `AudioContext.createMediaStreamDestination()` 产出 WebM（VP8/VP9 + Opus）。
- SHOULD 可用时优先 `WebCodecs`（`VideoEncoder`）+ `mp4box.js` 复用生成 MP4；
- MAY 以 `ffmpeg.wasm` 兜底生成 MP4（提示更高 CPU/内存与耗时）。
- MUST 同步：以音频 PCM 为时间基，渲染与编码共享时间基；端到端音画偏差 < 80ms（导出验收）。
- MUST 本地化：全部处理在本地完成；中间产物可清理；无远端上传或保留。
- SHOULD 拓展：高阶模板可选 WebGL2，但需提供 Canvas 2D 降级路径。
- Rationale: 满足 FR-001～FR-006/FR-009/FR-012，对齐“3 秒内首帧预览、导出稳定、隐私本地化”。

## Stack and Standards

- 运行环境：Node.js 18+；包管理器 pnpm。
- 框架与库：React 18.x、Vite 5.x、TypeScript 5.x、UnoCSS 0.58+、React Router 6.x。
- 代码组织：单仓单应用（SPA）；源代码位于 `src/`；测试位于 `tests/`（或与源码同层）。
- 配置基线：
  - `tsconfig`: strict、noImplicitOverride、baseUrl、paths（`@/*` 指向 `src`）。
  - ESLint: typescript-eslint、react、import 规则；禁止 default export 于共享库（可选）。
  - Prettier: 使用团队统一风格，行宽 ≤ 100。
  - Browserslist: 覆盖近代主流浏览器版本，明确最低支持。

### Domain Standards（Audio/Render/Export/Storage）
- 音频解码与分析：优先原生 Web Audio；BPM/节拍估计采用能量谱与自相关近似，移动端可关闭以保帧率。
- 渲染线程：`Worker` + `OffscreenCanvas`（可用时）；主线程只处理 UI/交互。
- 导出容器：默认 WebM；`WebCodecs` + `mp4box.js` 产出 MP4；`ffmpeg.wasm` 兜底（提示高耗时）。
- 存储：`IndexedDB`/`Cache Storage` 保存草稿与最近 5 次参数；提供“一键清理”。
- 权限与跨源：麦克风录制需权限说明；跨源音频需 `crossOrigin` 与服务端 CORS 以便解码/导出。

## Workflow and Quality Gates

在每个 PR CI 中必须通过以下门禁（与计划文档的 Constitution Check 对齐）：
1) Type Check：`tsc --noEmit` 无错误。
2) Lint/Format：ESLint、Prettier 校验无错误。
3) Tests：Vitest 通过且覆盖率达标；如标记为 P1 的改动涉及关键路径，必须包含或更新 Playwright 用例。
4) A11y：自动化检查无高严重级问题；如有例外，必须在 PR 描述中豁免并给出整改计划。
5) 性能预算：Lighthouse 阈值达标（对可路由到的公共页面）；如超标需说明并提出优化任务。
6) 构建与体积：Vite 构建通过；bundle 体积未超过预算阈值（或附合理豁免）。

领域专项门禁：
7) 预览流畅度：桌面 1080p 预览 ≥ 30fps、移动 ≥ 24fps（含自动降级验证）。
8) 导出同步：端到端音画偏差 < 80ms（样例自动比对/人工打点双验收）。
9) 本地化处理：导出过程无远端网络传输；临时文件“一键清理”可用。

评审流程：
- 至少 1 名代码所有者审核；与原则冲突的更改必须在计划文档中记录“复杂度追踪/豁免”。
- 文档同步：影响用户文档或开发者文档的改动必须更新相应文件（或创建后续任务）。

## Governance

- 宪章优先级：本宪章高于其他工程习惯；冲突时以本宪章为准。
- 修订流程：
  1) 提交包含动机、影响面与迁移计划的提案。
  2) 通过评审后合入，并在此文件更新版本与“Last Amended”。
  3) 如为破坏性治理变更，需给出现有分支的迁移窗口与里程碑。
- 版本策略（本宪章）：
  - MAJOR：删除/重定义原则导致不兼容治理变化。
  - MINOR：新增原则或显著扩展指导。
  - PATCH：措辞澄清、无语义变化。
- 合规审查：
  - 计划文档 `## Constitution Check` 必须逐项自检；评审同步核验。
  - CI 作为执行载体，门禁失败一律不可合并（除非依据流程获批豁免）。

**Version**: 1.1.0 | **Ratified**: 2025-10-27 | **Last Amended**: 2025-10-27
