import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { loadAudioFile, parseAudioData } from '../../src/services/audioLoader';

/**
 * T023 [US1] 集成测试：音频上传和解析流程
 * 
 * 功能期望：
 * - 应成功加载并解析各种格式的音频文件
 * - 应正确提取音频元数据（时长、采样率、峰值）
 * - 应验证文件大小限制（≤200MB）
 * - 应处理无效文件并给出清晰错误
 */
describe('音频上传和解析流程', () => {
  let mockAudioContext: AudioContext | null = null;
  
  beforeEach(() => {
    // Mock Web Audio API if not available
    if (typeof AudioContext === 'undefined' && typeof window !== 'undefined') {
      // @ts-ignore
      global.AudioContext = class MockAudioContext {
        decodeAudioData = vi.fn();
        createAnalyser = vi.fn();
        createBufferSource = vi.fn();
        destination = {};
        sampleRate = 44100;
        state = 'running';
        resume = vi.fn().mockResolvedValue(undefined);
        suspend = vi.fn().mockResolvedValue(undefined);
        close = vi.fn().mockResolvedValue(undefined);
      };
    }
  });
  
  afterEach(() => {
    if (mockAudioContext) {
      mockAudioContext.close();
      mockAudioContext = null;
    }
  });
  
  it('应成功加载有效的 MP3 文件', async () => {
    // 创建模拟音频文件
    const mockFile = new File(
      [new ArrayBuffer(1024)],
      'test-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    // 加载文件（跳过签名检查因为是模拟数据）
    const result = await loadAudioFile(mockFile, { skipSignatureCheck: true });
    
    // 验证返回结果
    expect(result).toBeDefined();
    expect(result.file).toBe(mockFile);
    expect(result.arrayBuffer).toBeInstanceOf(ArrayBuffer);
    expect(result.arrayBuffer.byteLength).toBeGreaterThan(0);
  });
  
  it('应拒绝超过 200MB 的文件', async () => {
    // 创建大文件（201MB）
    const largeSize = 201 * 1024 * 1024;
    const mockFile = new File(
      [new ArrayBuffer(1024)], // 实际大小小，但我们会 mock size
      'large-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    // Mock file size
    Object.defineProperty(mockFile, 'size', {
      value: largeSize,
      writable: false
    });
    
    // 应该抛出错误
    await expect(loadAudioFile(mockFile)).rejects.toThrow(/文件大小超过限制|too large|200MB/i);
  });
  
  it('应拒绝不支持的文件格式', async () => {
    // 创建不支持的文件类型
    const mockFile = new File(
      [new ArrayBuffer(1024)],
      'test.txt',
      { type: 'text/plain' }
    );
    
    // 应该抛出错误
    await expect(loadAudioFile(mockFile)).rejects.toThrow(/不支持|unsupported|format/i);
  });
  
  it('应正确提取音频元数据', async () => {
    // 创建模拟 AudioBuffer
    const mockAudioBuffer = {
      duration: 30.5,
      sampleRate: 44100,
      numberOfChannels: 2,
      length: 1345050,
      getChannelData: vi.fn((channel: number) => {
        const length = 1345050;
        const data = new Float32Array(length);
        // 填充一些测试数据
        for (let i = 0; i < length; i++) {
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * 0.5;
        }
        return data;
      })
    };
    
    // 解析音频数据
    const metadata = await parseAudioData(mockAudioBuffer as AudioBuffer);
    
    // 验证元数据
    expect(metadata).toBeDefined();
    expect(metadata.duration).toBe(30.5);
    expect(metadata.sampleRate).toBe(44100);
    expect(metadata.numberOfChannels).toBe(2);
    expect(metadata.peak).toBeGreaterThan(0);
    expect(metadata.peak).toBeLessThanOrEqual(1);
  });
  
  it('应正确计算峰值', async () => {
    // 创建已知峰值的 AudioBuffer
    const mockAudioBuffer = {
      duration: 1,
      sampleRate: 44100,
      numberOfChannels: 1,
      length: 44100,
      getChannelData: vi.fn(() => {
        const data = new Float32Array(44100);
        // 设置特定峰值
        data[0] = 0.8;
        data[1000] = -0.9;
        data[2000] = 0.7;
        return data;
      })
    };
    
    const metadata = await parseAudioData(mockAudioBuffer as AudioBuffer);
    
    // 峰值应该是 0.9（绝对值最大）
    expect(metadata.peak).toBeCloseTo(0.9, 2);
  });
  
  it('应处理单声道音频', async () => {
    const mockAudioBuffer = {
      duration: 10,
      sampleRate: 48000,
      numberOfChannels: 1,
      length: 480000,
      getChannelData: vi.fn(() => new Float32Array(480000))
    };
    
    const metadata = await parseAudioData(mockAudioBuffer as AudioBuffer);
    
    expect(metadata.numberOfChannels).toBe(1);
    expect(metadata.sampleRate).toBe(48000);
  });
  
  it('应处理立体声音频', async () => {
    const mockAudioBuffer = {
      duration: 10,
      sampleRate: 44100,
      numberOfChannels: 2,
      length: 441000,
      getChannelData: vi.fn(() => new Float32Array(441000))
    };
    
    const metadata = await parseAudioData(mockAudioBuffer as AudioBuffer);
    
    expect(metadata.numberOfChannels).toBe(2);
  });
  
  it('应支持常见的音频格式', async () => {
    const formats = [
      { ext: 'mp3', type: 'audio/mpeg' },
      { ext: 'wav', type: 'audio/wav' },
      { ext: 'ogg', type: 'audio/ogg' },
      { ext: 'm4a', type: 'audio/mp4' }
    ];
    
    for (const format of formats) {
      const mockFile = new File(
        [new ArrayBuffer(1024)],
        `test.${format.ext}`,
        { type: format.type }
      );
      
      const result = await loadAudioFile(mockFile, { skipSignatureCheck: true });
      expect(result).toBeDefined();
      expect(result.file.name).toContain(format.ext);
    }
  });
  
  it('应正确处理空音频数据', async () => {
    const mockAudioBuffer = {
      duration: 0,
      sampleRate: 44100,
      numberOfChannels: 1,
      length: 0,
      getChannelData: vi.fn(() => new Float32Array(0))
    };
    
    await expect(parseAudioData(mockAudioBuffer as AudioBuffer))
      .rejects.toThrow(/空|empty|invalid/i);
  });
  
  it('应处理损坏的音频文件', async () => {
    // 创建损坏的数据（足够大以触发签名检查）
    const corruptedData = new Uint8Array(100);
    // 填充明显无效的签名（全0或全1都不是有效的音频格式）
    corruptedData.fill(0);
    
    const mockFile = new File(
      [corruptedData],
      'corrupted.mp3',
      { type: 'audio/mpeg' }
    );
    
    // 应该抛出错误或返回错误信息（不跳过签名检查）
    await expect(loadAudioFile(mockFile)).rejects.toThrow(/格式|损坏|invalid|corrupt/i);
  });
  
  it('应在加载过程中提供进度回调', async () => {
    const mockFile = new File(
      [new ArrayBuffer(1024 * 1024)], // 1MB
      'test-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    const progressUpdates: number[] = [];
    const onProgress = (progress: number) => {
      progressUpdates.push(progress);
    };
    
    await loadAudioFile(mockFile, { onProgress, skipSignatureCheck: true });
    
    // 应该有进度更新
    expect(progressUpdates.length).toBeGreaterThan(0);
    // 最后一次进度应该是 100
    expect(progressUpdates[progressUpdates.length - 1]).toBe(100);
  });
  
  it('应支持取消加载操作', async () => {
    const mockFile = new File(
      [new ArrayBuffer(50 * 1024 * 1024)], // 50MB - 较大以确保有时间取消
      'large-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    const abortController = new AbortController();
    
    // 在加载开始后立即取消
    const loadPromise = loadAudioFile(mockFile, { 
      signal: abortController.signal, 
      skipSignatureCheck: true 
    });
    
    // 立即取消（在下一个事件循环）
    Promise.resolve().then(() => abortController.abort());
    
    // 应该抛出取消错误
    await expect(loadPromise).rejects.toThrow(/abort|cancel|取消/i);
  });
  
  it('应能重复加载相同文件', async () => {
    const mockFile = new File(
      [new ArrayBuffer(1024)],
      'test-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    // 第一次加载
    const result1 = await loadAudioFile(mockFile, { skipSignatureCheck: true });
    
    // 第二次加载相同文件
    const result2 = await loadAudioFile(mockFile, { skipSignatureCheck: true });
    
    // 结果应该一致
    expect(result2.arrayBuffer.byteLength).toBe(result1.arrayBuffer.byteLength);
    expect(result2.file.name).toBe(result1.file.name);
  });
});

