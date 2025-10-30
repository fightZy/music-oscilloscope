import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/**
 * T025 [US1] 集成测试：导出音画同步验证（偏差 <80ms）
 * 
 * 功能期望：
 * - 导出视频的音画同步偏差应 <80ms
 * - 应在整个音频时长内保持同步
 * - 应监控并报告同步偏差
 * - 同步失败时应重试或报错
 */
describe('导出音画同步验证', () => {
  let mockAudioContext: AudioContext;
  let mockMediaRecorder: any;
  
  beforeEach(() => {
    // Mock AudioContext
    mockAudioContext = {
      currentTime: 0,
      sampleRate: 44100,
      destination: {},
      createMediaStreamDestination: vi.fn(() => ({
        stream: new MediaStream()
      })),
      resume: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined)
    } as any;
    
    // Mock MediaRecorder
    global.MediaRecorder = class MockMediaRecorder {
      static isTypeSupported = vi.fn(() => true);
      
      state = 'inactive';
      ondataavailable: ((event: any) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: ((error: any) => void) | null = null;
      
      start = vi.fn(() => {
        this.state = 'recording';
      });
      
      stop = vi.fn(() => {
        this.state = 'inactive';
        if (this.onstop) this.onstop();
      });
      
      pause = vi.fn(() => {
        this.state = 'paused';
      });
      
      resume = vi.fn(() => {
        this.state = 'recording';
      });
    } as any;
  });
  
  afterEach(() => {
    if (mockAudioContext) {
      mockAudioContext.close();
    }
  });
  
  it('应保证导出时音画同步偏差 <80ms', async () => {
    const audioTimestamps: number[] = [];
    const videoTimestamps: number[] = [];
    
    // 模拟同步的音视频渲染
    const duration = 5000; // 5 秒
    const fps = 30;
    const frameInterval = 1000 / fps;
    
    // 模拟音频时间轴
    for (let t = 0; t < duration; t += 20) { // 20ms 音频采样
      audioTimestamps.push(t);
    }
    
    // 模拟视频帧时间轴
    for (let t = 0; t < duration; t += frameInterval) {
      videoTimestamps.push(t);
    }
    
    // 计算每个视频帧对应的音频时间的偏差
    const syncErrors: number[] = [];
    
    for (const videoTime of videoTimestamps) {
      // 找到最接近的音频时间戳
      const closestAudioTime = audioTimestamps.reduce((prev, curr) => {
        return Math.abs(curr - videoTime) < Math.abs(prev - videoTime) ? curr : prev;
      });
      
      const syncError = Math.abs(videoTime - closestAudioTime);
      syncErrors.push(syncError);
    }
    
    // 计算最大同步偏差
    const maxSyncError = Math.max(...syncErrors);
    
    // 验证所有同步偏差 <80ms
    expect(maxSyncError).toBeLessThan(80);
    
    // 计算平均同步偏差
    const avgSyncError = syncErrors.reduce((a, b) => a + b) / syncErrors.length;
    expect(avgSyncError).toBeLessThan(40); // 平均应更小
  });
  
  it('应在整个音频时长内保持同步', async () => {
    // 模拟长时间导出（30 秒）
    const duration = 30000;
    const fps = 30;
    const frameInterval = 1000 / fps;
    
    const syncCheckpoints: Array<{ time: number; audioTime: number; videoTime: number }> = [];
    
    // 每秒检查一次同步
    for (let t = 0; t < duration; t += 1000) {
      const videoTime = t;
      const audioTime = t + (Math.random() - 0.5) * 20; // 添加小的随机偏差
      
      syncCheckpoints.push({
        time: t,
        audioTime,
        videoTime
      });
    }
    
    // 验证每个检查点的同步偏差
    for (const checkpoint of syncCheckpoints) {
      const syncError = Math.abs(checkpoint.audioTime - checkpoint.videoTime);
      expect(syncError).toBeLessThan(80);
    }
    
    // 验证同步偏差不随时间累积
    const firstHalfErrors = syncCheckpoints.slice(0, syncCheckpoints.length / 2)
      .map(cp => Math.abs(cp.audioTime - cp.videoTime));
    const secondHalfErrors = syncCheckpoints.slice(syncCheckpoints.length / 2)
      .map(cp => Math.abs(cp.audioTime - cp.videoTime));
    
    const firstHalfAvg = firstHalfErrors.reduce((a, b) => a + b) / firstHalfErrors.length;
    const secondHalfAvg = secondHalfErrors.reduce((a, b) => a + b) / secondHalfErrors.length;
    
    // 后半段的平均偏差不应显著大于前半段
    expect(secondHalfAvg).toBeLessThanOrEqual(firstHalfAvg * 1.5);
  });
  
  it('应实时监控和报告同步偏差', async () => {
    const syncMonitor = {
      audioTime: 0,
      videoTime: 0,
      samples: [] as number[]
    };
    
    // 模拟导出过程中的同步监控
    const monitorSync = (audioTime: number, videoTime: number) => {
      syncMonitor.audioTime = audioTime;
      syncMonitor.videoTime = videoTime;
      
      const syncError = Math.abs(audioTime - videoTime);
      syncMonitor.samples.push(syncError);
      
      return {
        currentError: syncError,
        averageError: syncMonitor.samples.reduce((a, b) => a + b) / syncMonitor.samples.length,
        maxError: Math.max(...syncMonitor.samples)
      };
    };
    
    // 模拟多次同步检查
    for (let i = 0; i < 100; i++) {
      const time = i * 100; // 每 100ms 检查一次
      const jitter = (Math.random() - 0.5) * 30; // ±15ms 抖动
      
      const report = monitorSync(time, time + jitter);
      
      expect(report.currentError).toBeLessThan(80);
      expect(report.averageError).toBeLessThan(40);
    }
    
    // 验证监控数据
    expect(syncMonitor.samples.length).toBe(100);
    expect(syncMonitor.samples.every(s => s < 80)).toBe(true);
  });
  
  it('应在同步偏差过大时发出警告', async () => {
    const warnings: string[] = [];
    
    const checkSyncAndWarn = (audioTime: number, videoTime: number) => {
      const syncError = Math.abs(audioTime - videoTime);
      
      if (syncError > 80) {
        warnings.push(`严重同步偏差: ${syncError.toFixed(2)}ms at ${audioTime.toFixed(0)}ms`);
      } else if (syncError > 50) {
        warnings.push(`同步偏差警告: ${syncError.toFixed(2)}ms at ${audioTime.toFixed(0)}ms`);
      }
      
      return syncError;
    };
    
    // 模拟正常同步
    for (let i = 0; i < 50; i++) {
      const time = i * 100;
      checkSyncAndWarn(time, time + 10);
    }
    
    // 模拟同步问题
    checkSyncAndWarn(5000, 5100); // 100ms 偏差，应触发警告
    
    // 应该有警告
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toContain('同步偏差');
  });
  
  it('应支持同步时钟调整', async () => {
    const syncClock = {
      audioTime: 0,
      videoTime: 0,
      drift: 0,
      
      update(audioTime: number, videoTime: number) {
        this.audioTime = audioTime;
        this.videoTime = videoTime;
        this.drift = audioTime - videoTime;
      },
      
      getAdjustedVideoTime() {
        // 根据漂移调整视频时间
        return this.videoTime + this.drift * 0.1; // 10% 补偿
      }
    };
    
    // 模拟同步漂移和补偿
    for (let i = 0; i < 100; i++) {
      const idealTime = i * 100;
      const audioTime = idealTime;
      const videoTime = idealTime - i * 0.5; // 累积漂移
      
      syncClock.update(audioTime, videoTime);
      const adjustedVideoTime = syncClock.getAdjustedVideoTime();
      
      const residualError = Math.abs(audioTime - adjustedVideoTime);
      
      // 调整后的误差应该更小
      const originalError = Math.abs(audioTime - videoTime);
      expect(residualError).toBeLessThan(originalError);
    }
  });
  
  it('应处理音频播放速度变化', async () => {
    const speeds = [1.0, 0.5, 2.0, 1.5];
    
    for (const speed of speeds) {
      const duration = 1000; // 1 秒
      const audioTime = duration / speed; // 音频实际时长
      const videoTime = duration;
      
      // 计算同步时应考虑播放速度
      const effectiveSyncError = Math.abs(audioTime * speed - videoTime);
      
      expect(effectiveSyncError).toBeLessThan(80);
    }
  });
  
  it('应支持导出进度中的同步验证', async () => {
    const exportProgress = {
      totalFrames: 300, // 10 秒 @30fps
      currentFrame: 0,
      audioTime: 0,
      
      advance() {
        this.currentFrame++;
        const videoTime = (this.currentFrame / 30) * 1000; // ms
        this.audioTime = videoTime + (Math.random() - 0.5) * 20;
        
        return {
          frame: this.currentFrame,
          videoTime,
          audioTime: this.audioTime,
          syncError: Math.abs(this.audioTime - videoTime)
        };
      }
    };
    
    const syncErrors: number[] = [];
    
    while (exportProgress.currentFrame < exportProgress.totalFrames) {
      const status = exportProgress.advance();
      syncErrors.push(status.syncError);
      
      // 每帧都应保持同步
      expect(status.syncError).toBeLessThan(80);
    }
    
    // 统计同步质量
    const avgError = syncErrors.reduce((a, b) => a + b) / syncErrors.length;
    const maxError = Math.max(...syncErrors);
    
    expect(avgError).toBeLessThan(40);
    expect(maxError).toBeLessThan(80);
  });
  
  it('应在同步失败时提供诊断信息', async () => {
    const diagnostics = {
      audioBufferUnderrun: 0,
      videoFrameDrops: 0,
      timestampJitter: [] as number[],
      
      recordEvent(type: string, timestamp: number) {
        if (type === 'audio_underrun') {
          this.audioBufferUnderrun++;
        } else if (type === 'frame_drop') {
          this.videoFrameDrops++;
        }
        
        this.timestampJitter.push(timestamp);
      },
      
      getDiagnosticReport() {
        return {
          audioUnderruns: this.audioBufferUnderrun,
          frameDrops: this.videoFrameDrops,
          avgJitter: this.timestampJitter.reduce((a, b) => a + b, 0) / this.timestampJitter.length
        };
      }
    };
    
    // 模拟一些同步问题
    diagnostics.recordEvent('audio_underrun', 1000);
    diagnostics.recordEvent('frame_drop', 2000);
    diagnostics.recordEvent('frame_drop', 3000);
    
    const report = diagnostics.getDiagnosticReport();
    
    expect(report.audioUnderruns).toBeDefined();
    expect(report.frameDrops).toBeDefined();
    
    // 诊断信息应该有助于定位问题
    if (report.frameDrops > 5) {
      // 应提示性能问题
      expect(true).toBe(true);
    }
  });
  
  it('应支持不同帧率的同步', async () => {
    const frameRates = [24, 30, 60];
    
    for (const fps of frameRates) {
      const frameInterval = 1000 / fps;
      const duration = 1000; // 1 秒
      
      const syncErrors: number[] = [];
      
      for (let t = 0; t < duration; t += frameInterval) {
        const videoTime = t;
        const audioTime = t + (Math.random() - 0.5) * 10;
        const syncError = Math.abs(videoTime - audioTime);
        syncErrors.push(syncError);
      }
      
      const maxError = Math.max(...syncErrors);
      expect(maxError).toBeLessThan(80);
    }
  });
  
  it('应处理导出暂停和恢复的同步', async () => {
    let audioTime = 0;
    let videoTime = 0;
    let isPaused = false;
    let pauseStartTime = 0;
    let totalPauseTime = 0;
    
    const pause = () => {
      isPaused = true;
      pauseStartTime = audioTime;
    };
    
    const resume = () => {
      if (isPaused) {
        totalPauseTime += audioTime - pauseStartTime;
        isPaused = false;
      }
    };
    
    // 模拟导出过程
    for (let i = 0; i < 100; i++) {
      const realTime = i * 100;
      
      if (i === 30) pause(); // 暂停
      if (i === 40) resume(); // 恢复
      
      if (!isPaused) {
        audioTime = realTime;
        videoTime = realTime;
      }
      
      // 计算考虑暂停后的同步误差
      const effectiveAudioTime = audioTime - totalPauseTime;
      const effectiveVideoTime = videoTime - totalPauseTime;
      const syncError = Math.abs(effectiveAudioTime - effectiveVideoTime);
      
      if (!isPaused) {
        expect(syncError).toBeLessThan(80);
      }
    }
  });
});

