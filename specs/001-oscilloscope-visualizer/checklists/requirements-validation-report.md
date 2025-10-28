# 需求质量检查清单 - 代码验证报告

**生成日期**: 2025-10-28  
**验证范围**: 回滚与恢复需求（强制检查项 CHK060-CHK070）  
**验证方法**: 结合实际代码实现分析需求缺失  

---

## 执行摘要

通过对比检查清单与实际代码实现，发现 **11 项强制检查项中有 9 项未通过**，暴露了严重的需求质量问题。主要问题集中在：
- 导出失败后的恢复机制完全缺失
- 多路径降级策略未实现
- 资源清理逻辑不完整

**风险等级**: 🔴 **高** - 需求缺失可能导致用户体验严重受损

---

## 详细验证结果

### ✅ 通过项（2/11）

#### CHK062 - 导出失败时用户参数保留
**状态**: ✅ **部分通过**

**代码证据**:
```typescript
// src/services/exporter.ts:115-126
mediaRecorder.onerror = (event) => {
  const error = (event as ErrorEvent).error?.message ?? 'Recording failed'
  onProgress?.({
    progress: 0,
    currentFrame: 0,
    totalFrames,
    estimatedTimeRemaining: 0,
    state: 'error',
    error,
  })
  reject(new Error(error))
}
```

**分析**: 
- ✅ 错误不会影响外部参数状态（函数式设计）
- ⚠️ 但需求未明确说明"参数保留"的行为，导致实现者可能误以为需要特殊处理

**改进建议**: 
需求应明确："导出服务为无状态设计，失败后不修改任何用户参数，允许用户调整后重试"

---

#### CHK067 - 草稿恢复失败的降级处理
**状态**: ✅ **通过**（通过代码推断）

**代码证据**:
```typescript
// src/lib/storage/drafts.ts:29
void saveDraft(draft).then(() => cleanupDrafts(projectId))
```

**分析**:
- ✅ 使用 `void` 关键字表明存储失败不会阻塞主流程
- ⚠️ 但没有用户提示，用户不知道草稿保存失败

**改进建议**:
需求应明确："草稿保存失败时，静默降级并在设置页面显示'自动保存不可用'提示"

---

### ❌ 未通过项（9/11）

#### CHK060 - 导出失败后的重试机制 🔴
**状态**: ❌ **严重缺失**

**需求问题**: 需求未定义重试策略（自动？手动？次数限制？）

**代码证据**:
```typescript
// src/services/exporter.ts:115-126
mediaRecorder.onerror = (event) => {
  // 直接 reject，无重试逻辑
  reject(new Error(error))
}
```

**影响分析**:
- 临时网络抖动、GPU 资源争抢等瞬时故障会导致完全失败
- 用户需要手动从头开始，体验糟糕

**需求应补充**:
```markdown
**FR-005-R1 导出重试机制**
- 导出失败时，系统自动重试最多 2 次（间隔 3 秒）
- 每次重试前检查失败原因：
  - 可恢复错误（网络超时、临时资源不足）→ 自动重试
  - 不可恢复错误（浏览器不支持、磁盘满）→ 提示用户并停止
- 自动重试全部失败后，显示"重试"按钮供用户手动触发
```

**测试用例建议**:
```typescript
// tests/unit/exporter.test.ts
describe('CHK060 - Export Retry Mechanism', () => {
  it('should auto-retry on transient errors', async () => {
    const mockRecorder = createMockRecorderWithTransientError()
    const result = await exportVideo(analyzer, renderer, options)
    
    expect(mockRecorder.attemptCount).toBe(2) // 初次 + 1 次重试
    expect(result).toBeDefined()
  })

  it('should not retry on fatal errors', async () => {
    const mockRecorder = createMockRecorderWithFatalError()
    
    await expect(exportVideo(analyzer, renderer, options))
      .rejects.toThrow('Browser not supported')
    
    expect(mockRecorder.attemptCount).toBe(1) // 不重试
  })

  it('should provide manual retry option after auto-retry exhausted', async () => {
    // UI 集成测试
    render(<ExportPanel />)
    
    // 触发导出，模拟 3 次失败
    fireEvent.click(screen.getByText('导出视频'))
    
    // 等待自动重试完成
    await waitFor(() => {
      expect(screen.getByText('重试')).toBeInTheDocument()
    })
  })
})
```

---

#### CHK061 - 导出失败后的中间文件清理 🔴
**状态**: ❌ **严重缺失**

**需求问题**: 需求未定义临时资源的清理时机与方式

**代码证据**:
```typescript
// src/services/exporter.ts:76-82
const chunks: Blob[] = []

mediaRecorder.ondataavailable = (event) => {
  if (event.data.size > 0) {
    chunks.push(event.data)
  }
}

// 失败时没有清理 chunks
mediaRecorder.onerror = (event) => {
  reject(new Error(error)) // chunks 留在内存中
}
```

**影响分析**:
- 导出失败的大型 Blob（可能数百 MB）留在内存中
- 多次失败导致内存泄漏
- 移动端可能因内存不足而崩溃

**需求应补充**:
```markdown
**FR-005-C1 导出临时资源清理**
- 导出过程中产生的临时资源包括：
  - MediaRecorder chunks（内存 Blob）
  - Canvas 临时引用
  - ObjectURL（如果创建）
- 清理触发时机：
  - 导出成功后，下载完成或用户关闭后 30 秒
  - 导出失败后，立即清理
  - 用户取消导出后，立即清理
- 清理方式：
  - 释放 Blob 引用（设为 null）
  - 调用 URL.revokeObjectURL()
  - 清空 chunks 数组
```

**测试用例建议**:
```typescript
describe('CHK061 - Cleanup After Export Failure', () => {
  it('should release memory chunks on export failure', async () => {
    const initialMemory = performance.memory?.usedJSHeapSize
    
    try {
      await exportVideo(analyzer, renderer, options)
    } catch (error) {
      // 等待清理
      await new Promise(resolve => setTimeout(resolve, 100))
      
      const finalMemory = performance.memory?.usedJSHeapSize
      const memoryDelta = finalMemory - initialMemory
      
      // 内存增量应小于 10MB（允许正常开销）
      expect(memoryDelta).toBeLessThan(10 * 1024 * 1024)
    }
  })

  it('should revoke ObjectURLs on failure', async () => {
    const revokeURLSpy = vi.spyOn(URL, 'revokeObjectURL')
    
    try {
      await exportVideo(analyzer, renderer, options)
    } catch {
      // 验证清理调用
      expect(revokeURLSpy).toHaveBeenCalled()
    }
  })
})
```

**代码修复示例**:
```typescript
// src/services/exporter.ts - 改进版
export async function exportVideoWithMediaRecorder(
  analyzer: AudioAnalyzer,
  _renderer: OscilloscopeRenderer,
  options: ExportOptions,
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const chunks: Blob[] = []
  let canvasUrl: string | null = null
  
  // 清理函数
  const cleanup = () => {
    chunks.length = 0 // 清空数组
    if (canvasUrl) {
      URL.revokeObjectURL(canvasUrl)
      canvasUrl = null
    }
  }

  try {
    // ... 原有逻辑 ...
    
    mediaRecorder.onerror = (event) => {
      cleanup() // ✅ 失败时清理
      reject(new Error(error))
    }
    
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' })
      cleanup() // ✅ 成功时也清理
      resolve(blob)
    }
  } catch (error) {
    cleanup() // ✅ 异常时清理
    throw error
  }
}
```

---

#### CHK063 - 部分导出完成后的状态恢复 🔴
**状态**: ❌ **不支持断点续传**

**需求问题**: 需求未说明是否支持断点续传，还是必须从头开始

**代码证据**:
```typescript
// src/services/exporter.ts:129-186
const renderFrame = () => {
  if (frameCount >= totalFrames) {
    mediaRecorder.stop()
    return
  }
  // 失败后无法从 frameCount 恢复
}
```

**影响分析**:
- 10 分钟视频渲染到 8 分钟时失败，用户需要重新渲染 10 分钟
- 浪费用户时间和设备资源

**需求应明确**:
```markdown
**FR-005-S1 部分导出失败处理**
- V1.0 不支持断点续传（简化实现）
- 失败后必须从头开始渲染
- 显示提示："渲染失败，请重试。注意：将从头开始渲染。"
- 未来迭代（V2.0）考虑支持分段渲染 + 断点续传
```

**测试用例建议**:
```typescript
describe('CHK063 - Partial Export Failure Handling', () => {
  it('should restart from beginning on failure', async () => {
    const progressCallback = vi.fn()
    
    // 模拟在 50% 时失败
    const mockAnalyzer = createMockAnalyzerFailingAt(50)
    
    try {
      await exportVideo(mockAnalyzer, renderer, options, progressCallback)
    } catch {
      // 重试
      await exportVideo(mockAnalyzer, renderer, options, progressCallback)
      
      // 验证从 0% 开始
      const firstRetryProgress = progressCallback.mock.calls.find(
        call => call[0].currentFrame === 0
      )
      expect(firstRetryProgress).toBeDefined()
    }
  })
})
```

---

#### CHK064 - 导出队列任务失败影响 🔴
**状态**: ❌ **队列功能未实现**

**需求问题**: FR-005 提到"导出队列"，但未定义队列行为规范

**代码证据**:
```typescript
// src/services/exporter.ts - 完全没有队列概念
export async function exportVideo(...): Promise<Blob> {
  // 每次调用都是独立的，无队列管理
}
```

**影响分析**:
- 用户同时点击多次导出，可能导致浏览器崩溃
- 无法管理多任务优先级

**需求应补充或澄清**:
```markdown
**FR-005-Q1 导出队列行为**（二选一）

**选项 A - 无队列（推荐 V1.0）**:
- 不支持队列，导出按钮在进行中时禁用
- 简化实现，降低复杂度

**选项 B - 支持队列（V2.0）**:
- 允许添加多个导出任务到队列
- 同时只执行 1 个任务（避免资源竞争）
- 队列中任务失败不影响其他任务
- 提供"清空队列"按钮
```

**测试用例建议（如果选择选项 A）**:
```typescript
describe('CHK064 - No Concurrent Exports', () => {
  it('should disable export button during export', async () => {
    render(<ExportPanel />)
    const exportBtn = screen.getByText('导出视频')
    
    fireEvent.click(exportBtn)
    
    // 导出期间按钮应禁用
    expect(exportBtn).toBeDisabled()
    
    await waitFor(() => {
      expect(screen.getByText('导出完成')).toBeInTheDocument()
    })
    
    // 完成后重新启用
    expect(exportBtn).not.toBeDisabled()
  })
})
```

---

#### CHK065 - 多路径导出技术全失败的兜底 🔴
**状态**: ❌ **降级链未实现**

**需求问题**: Plan 提到"MediaRecorder → WebCodecs → ffmpeg.wasm"三级降级，但需求未明确降级策略

**代码证据**:
```196:211:src/services/exporter.ts
export async function exportVideo(
  analyzer: AudioAnalyzer,
  renderer: OscilloscopeRenderer,
  options: ExportOptions,
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const capabilities = getCapabilities()

  // Try MediaRecorder first (most compatible)
  if (capabilities.mediaRecorder) {
    return exportVideoWithMediaRecorder(analyzer, renderer, options, onProgress)
  }

  // Fallback to WebCodecs or ffmpeg.wasm (implemented in separate files)
  throw new Error('No export method available. Please use a modern browser.')
}
```

**问题分析**:
1. ❌ 没有尝试 WebCodecs
2. ❌ 没有尝试 ffmpeg.wasm
3. ❌ MediaRecorder 运行时失败后不会降级

**需求应补充**:
```markdown
**FR-005-F1 导出技术路径降级策略**

优先级顺序：
1. **MediaRecorder（首选）**: 最快，直接使用浏览器 API
2. **WebCodecs + mp4box.js（可选）**: MP4 格式，更好兼容性
3. **ffmpeg.wasm（兜底）**: 最慢，但所有现代浏览器都支持

降级触发条件：
- **能力检测阶段**：浏览器不支持当前方法 → 自动尝试下一个
- **运行时错误阶段**：
  - MediaRecorder 运行时失败 → 尝试 WebCodecs
  - WebCodecs 失败 → 尝试 ffmpeg.wasm
  - 全部失败 → 显示错误与浏览器升级建议

用户提示：
- 能力检测阶段降级：静默切换，用户无感知
- 运行时降级：显示 Toast："标准导出失败，正在尝试兼容模式..."
- 全部失败：显示详细错误与解决方案链接
```

**测试用例建议**:
```typescript
describe('CHK065 - Export Fallback Chain', () => {
  it('should try WebCodecs when MediaRecorder fails at runtime', async () => {
    // Mock: MediaRecorder 可用但运行时失败
    vi.spyOn(capabilities, 'getCapabilities').mockReturnValue({
      mediaRecorder: true,
      webCodecs: true,
      webAssembly: true
    })
    
    const mediaRecorderSpy = vi.spyOn(exporters, 'exportVideoWithMediaRecorder')
      .mockRejectedValue(new Error('Codec error'))
    const webCodecsSpy = vi.spyOn(exporters, 'exportVideoWithWebCodecs')
      .mockResolvedValue(new Blob())
    
    await exportVideo(analyzer, renderer, options)
    
    expect(mediaRecorderSpy).toHaveBeenCalled()
    expect(webCodecsSpy).toHaveBeenCalled() // ✅ 降级成功
  })

  it('should try ffmpeg.wasm when both MediaRecorder and WebCodecs fail', async () => {
    const ffmpegSpy = vi.spyOn(exporters, 'exportVideoWithFfmpeg')
      .mockResolvedValue(new Blob())
    
    await exportVideo(analyzer, renderer, options)
    
    expect(ffmpegSpy).toHaveBeenCalled() // ✅ 最终兜底
  })

  it('should show user-friendly error when all methods fail', async () => {
    // Mock: 全部失败
    vi.spyOn(exporters, 'exportVideoWithMediaRecorder').mockRejectedValue(new Error('fail'))
    vi.spyOn(exporters, 'exportVideoWithWebCodecs').mockRejectedValue(new Error('fail'))
    vi.spyOn(exporters, 'exportVideoWithFfmpeg').mockRejectedValue(new Error('fail'))
    
    await expect(exportVideo(analyzer, renderer, options))
      .rejects.toThrow(/无法导出视频.*请尝试升级浏览器/)
  })
})
```

**代码修复示例**:
```typescript
// src/services/exporter.ts - 完整降级链
export async function exportVideo(
  analyzer: AudioAnalyzer,
  renderer: OscilloscopeRenderer,
  options: ExportOptions,
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const capabilities = getCapabilities()
  const errors: Error[] = []

  // 1. 尝试 MediaRecorder
  if (capabilities.mediaRecorder) {
    try {
      return await exportVideoWithMediaRecorder(analyzer, renderer, options, onProgress)
    } catch (error) {
      errors.push(error as Error)
      console.warn('MediaRecorder failed, trying WebCodecs...', error)
      
      onProgress?.({
        progress: 0,
        currentFrame: 0,
        totalFrames: 0,
        estimatedTimeRemaining: 0,
        state: 'preparing',
        error: '标准导出失败，正在尝试兼容模式...'
      })
    }
  }

  // 2. 尝试 WebCodecs
  if (capabilities.webCodecs) {
    try {
      const { exportVideoWithWebCodecs } = await import('./exporterWebCodecs')
      return await exportVideoWithWebCodecs(analyzer, renderer, options, onProgress)
    } catch (error) {
      errors.push(error as Error)
      console.warn('WebCodecs failed, trying ffmpeg.wasm...', error)
    }
  }

  // 3. 尝试 ffmpeg.wasm（最终兜底）
  if (capabilities.webAssembly) {
    try {
      const { exportVideoWithFfmpeg } = await import('./exporterFfmpeg')
      return await exportVideoWithFfmpeg(analyzer, renderer, options, onProgress)
    } catch (error) {
      errors.push(error as Error)
    }
  }

  // 4. 全部失败
  throw new Error(
    `无法导出视频。所有导出方法均失败：\n${errors.map(e => `- ${e.message}`).join('\n')}\n\n` +
    `建议：\n` +
    `1. 升级浏览器到最新版本\n` +
    `2. 检查浏览器权限设置\n` +
    `3. 访问帮助文档：https://example.com/help/export`
  )
}
```

---

#### CHK066 - 临时文件清理失败的重试 🟡
**状态**: ❌ **未定义清理失败处理**

**需求问题**: FR-009 提到"流程结束后可清理"，但未说明清理失败如何处理

**代码证据**:
```typescript
// src/lib/storage/drafts.ts:29
void saveDraft(draft).then(() => cleanupDrafts(projectId))
// cleanupDrafts 失败不会被捕获或重试
```

**需求应补充**:
```markdown
**FR-009-C1 临时文件清理失败处理**
- 清理失败不阻塞主流程（已满足）
- 失败原因记录到控制台（便于调试）
- 在设置页面显示"清理失败"状态并提供手动重试按钮
- 浏览器关闭前再次尝试清理（beforeunload 事件）
```

**测试用例建议**:
```typescript
describe('CHK066 - Cleanup Retry on Failure', () => {
  it('should log error but not throw when cleanup fails', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn')
    vi.spyOn(indexedDb, 'cleanupDrafts').mockRejectedValue(new Error('Quota exceeded'))
    
    // 清理失败不应影响主流程
    await expect(saveDraft(draft)).resolves.not.toThrow()
    
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Draft cleanup failed')
    )
  })

  it('should provide manual cleanup button in settings', async () => {
    render(<SettingsPage />)
    
    // 模拟清理失败状态
    mockCleanupStatus('failed')
    
    expect(screen.getByText('清理失败')).toBeInTheDocument()
    expect(screen.getByText('重试清理')).toBeInTheDocument()
  })
})
```

---

#### CHK068 - 预设文件导入失败的版本迁移 🟡
**状态**: ❌ **未定义格式兼容性**

**需求问题**: FR-008 提到"预设文件可导入导出"，但未定义格式、版本、兼容性

**代码证据**: 当前代码未实现导入导出功能

**需求应补充**:
```markdown
**FR-008-P1 预设文件格式规范**

文件格式：
- JSON 格式，文件扩展名 `.osc-preset`
- 必需字段：
  ```json
  {
    "version": "1.0",
    "template": "xy-lissajous",
    "params": { ... }
  }
  ```

版本兼容性：
- 导入时检查 `version` 字段
- 不兼容版本显示错误："预设文件版本过旧，请使用新版本重新导出"
- 未来版本需提供迁移工具

导入失败处理：
- 文件格式错误 → 提示"文件格式不正确"
- 缺少必需字段 → 提示具体缺失字段
- 版本不兼容 → 提示版本信息与升级建议
```

**测试用例建议**:
```typescript
describe('CHK068 - Preset Import Error Handling', () => {
  it('should reject invalid JSON format', async () => {
    const invalidFile = new File(['invalid json{'], 'preset.osc-preset')
    
    await expect(importPreset(invalidFile))
      .rejects.toThrow('文件格式不正确')
  })

  it('should reject incompatible version', async () => {
    const oldPreset = { version: '0.5', params: {} }
    const file = new File([JSON.stringify(oldPreset)], 'preset.osc-preset')
    
    await expect(importPreset(file))
      .rejects.toThrow(/版本过旧/)
  })

  it('should validate required fields', async () => {
    const incomplete = { version: '1.0' } // 缺少 template
    const file = new File([JSON.stringify(incomplete)], 'preset.osc-preset')
    
    await expect(importPreset(file))
      .rejects.toThrow(/缺少必需字段.*template/)
  })
})
```

---

#### CHK069 - 手动清理与导出任务协调 🟡
**状态**: ❌ **未定义冲突处理**

**需求问题**: 设置页面有"清理临时文件"功能，但未说明正在导出时如何处理

**需求应补充**:
```markdown
**FR-009-C2 清理与导出任务冲突处理**
- 检测是否有正在进行的导出任务
- 如果有：
  - 显示警告："正在导出视频，清理将取消导出任务"
  - 提供"仍然清理"按钮（红色，二次确认）
- 如果用户确认清理：
  - 取消所有导出任务
  - 清理临时文件
  - 刷新页面状态
```

**测试用例建议**:
```typescript
describe('CHK069 - Cleanup vs Export Conflict', () => {
  it('should warn user when export is in progress', async () => {
    // 启动导出
    const exportPromise = exportVideo(analyzer, renderer, options)
    
    // 尝试清理
    render(<SettingsPage />)
    fireEvent.click(screen.getByText('清理临时文件'))
    
    expect(screen.getByText(/正在导出视频/)).toBeInTheDocument()
    expect(screen.getByText('仍然清理')).toBeInTheDocument()
    
    await exportPromise
  })

  it('should cancel export when user confirms cleanup', async () => {
    const onProgressMock = vi.fn()
    const exportPromise = exportVideo(analyzer, renderer, options, onProgressMock)
    
    // 用户确认清理
    render(<SettingsPage />)
    fireEvent.click(screen.getByText('清理临时文件'))
    fireEvent.click(screen.getByText('仍然清理'))
    
    await expect(exportPromise).rejects.toThrow('Export cancelled')
    
    // 验证进度回调显示取消状态
    expect(onProgressMock).toHaveBeenCalledWith(
      expect.objectContaining({ state: 'error', error: 'Export cancelled' })
    )
  })
})
```

---

#### CHK070 - 导出重试时缓存复用策略 🟡
**状态**: ❌ **未定义缓存策略**

**需求问题**: 音频分析是耗时操作，重试时是否复用结果未明确

**代码证据**:
```typescript
// src/services/exporter.ts:64
const audioBuffer = analyzer.getAnalysisData()
// 每次导出都重新获取，是否复用取决于 analyzer 内部实现
```

**需求应明确**:
```markdown
**FR-005-R2 导出重试缓存策略**

音频分析结果缓存：
- 分析结果在首次上传后缓存在 AudioAnalyzer 实例中
- 缓存生命周期：
  - 用户未切换音频文件时，缓存有效
  - 用户切换音频或刷新页面后，缓存失效
- 导出重试时：
  - 如果缓存有效，直接复用（提升速度）
  - 如果缓存失效，重新分析并提示"正在分析音频..."

渲染帧缓存（可选 V2.0）：
- V1.0 不支持帧缓存，每次重试从头渲染
- V2.0 考虑支持分段帧缓存以支持断点续传
```

**测试用例建议**:
```typescript
describe('CHK070 - Cache Reuse on Retry', () => {
  it('should reuse analysis data on retry', async () => {
    const analyzeAudioSpy = vi.spyOn(analyzer, 'analyze')
    
    // 首次导出失败
    try {
      await exportVideo(analyzer, renderer, options)
    } catch {}
    
    expect(analyzeAudioSpy).toHaveBeenCalledTimes(1)
    
    // 重试导出
    await exportVideo(analyzer, renderer, options)
    
    // 不应再次分析
    expect(analyzeAudioSpy).toHaveBeenCalledTimes(1)
  })

  it('should re-analyze when audio file changes', async () => {
    const analyzeAudioSpy = vi.spyOn(analyzer, 'analyze')
    
    // 首次导出
    await exportVideo(analyzer, renderer, options)
    
    // 切换音频
    await analyzer.loadAudioFile(newAudioFile)
    
    // 再次导出
    await exportVideo(analyzer, renderer, options)
    
    // 应该重新分析
    expect(analyzeAudioSpy).toHaveBeenCalledTimes(2)
  })
})
```

---

## 行动建议

### 立即修复（P0 - 阻塞发布）
1. **CHK065 - 多路径降级链**: 实现完整的降级策略（4 小时）
2. **CHK061 - 资源清理**: 添加 cleanup 函数（2 小时）
3. **CHK060 - 重试机制**: 添加基础重试逻辑（3 小时）

### 短期补充（P1 - 影响体验）
4. **CHK064 - 队列行为**: 需求澄清 + 禁用按钮实现（1 小时）
5. **CHK063 - 断点续传**: 需求文档明确"不支持"（0.5 小时）
6. **CHK070 - 缓存复用**: 验证现有实现 + 文档说明（1 小时）

### 中期完善（P2 - 长期质量）
7. **CHK066/069 - 清理冲突**: 添加冲突检测与提示（2 小时）
8. **CHK068 - 预设兼容**: 定义格式规范 + 验证逻辑（3 小时）

---

## 总结

通过将检查清单与实际代码对照，我们发现：

1. **需求质量问题 → 实现缺陷**：9 个未通过项都是因为需求未明确定义，导致实现者无法正确实现
2. **测试用例的价值**：通过编写测试用例，可以提前发现需求歧义和缺失
3. **需求驱动开发**：先完善需求文档，再编写测试，最后实现代码，能显著降低返工成本

**成本对比**:
- 在需求阶段发现问题：1 小时修复需求文档
- 在开发阶段发现问题：3-5 小时返工代码
- 在测试阶段发现问题：5-10 小时修复 + 回归测试
- 在生产环境发现：10-50 小时紧急修复 + 用户信任损失

**建议工作流**:
```
需求文档 → 检查清单验证 → 测试用例编写 → 实现代码 → 测试通过 → 发布
    ↑                                                               ↓
    └────────────────────── 发现问题立即更新需求 ──────────────────┘
```

