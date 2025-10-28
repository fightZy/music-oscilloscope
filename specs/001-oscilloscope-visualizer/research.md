# Phase 0 Research: Web 在线示波器音乐

## Unknowns and Tasks

- 音频节拍/BPM 估计在移动端的性能与准确度：采用能量谱+自相关近似，移动端可降级关闭。
- WebCodecs 与 MediaRecorder 在各浏览器兼容性与回退策略：优先 WebCodecs（可用时），默认 MediaRecorder，兜底 ffmpeg.wasm。
- OffscreenCanvas + Worker 在 iOS Safari 的可用性：不可用时回退至主线程 Canvas 2D，并降低渲染粒度以保帧率。

## Decisions

1) 决策：BPM 作为可选增强，不阻塞核心流程。
   - Rationale：首帧预览 ≤3 秒优先；BPM 估计成本较高。
   - Alternatives：始终计算 BPM（影响首帧时延）。

2) 决策：导出首选 MediaRecorder（WebM），可用时启用 WebCodecs+mp4box.js 生成 MP4，兜底 ffmpeg.wasm。
   - Rationale：平衡性能、兼容性与稳定性；满足本地化与同步控制。
   - Alternatives：仅 ffmpeg.wasm（高耗时/资源）；仅 WebCodecs（兼容性不足）。

3) 决策：渲染默认 Canvas 2D，桌面可用时启用 OffscreenCanvas+Worker。
   - Rationale：简单稳定；逐步提升性能；移动端自动降级。
   - Alternatives：默认 WebGL2（实现复杂与兼容性风险）。

## Summary

所有 NEEDS CLARIFICATION 已解决，方案符合宪章 v1.1.0 的领域基线与门禁。

