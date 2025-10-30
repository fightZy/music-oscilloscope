import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/**
 * T024 [US1] 集成测试：预览渲染帧率监控（≥30fps 桌面/≥24fps 移动）
 * 
 * 功能期望：
 * - 桌面环境预览帧率应保持 ≥30fps
 * - 移动环境预览帧率应保持 ≥24fps
 * - 性能不足时应自动降级
 * - 应监控并报告实际帧率
 */
describe('预览渲染帧率监控', () => {
  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  let animationFrameId: number;
  
  beforeEach(() => {
    // 创建测试画布
    canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    ctx = canvas.getContext('2d')!;
    document.body.appendChild(canvas);
  });
  
  afterEach(() => {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
    }
    if (canvas && canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  });
  
  it('应在桌面环境保持 ≥30fps 的预览帧率', async () => {
    // Mock 桌面环境
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
      configurable: true
    });
    
    const frameTimestamps: number[] = [];
    const targetFrames = 60; // 监控 60 帧
    
    await new Promise<void>((resolve) => {
      let frameCount = 0;
      
      const render = (timestamp: number) => {
        frameTimestamps.push(timestamp);
        
        // 模拟渲染工作
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 绘制一些示波器图形
        ctx.strokeStyle = '#0f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 100; i++) {
          const x = (i / 100) * canvas.width;
          const y = canvas.height / 2 + Math.sin(i * 0.1 + frameCount * 0.05) * 200;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        
        frameCount++;
        
        if (frameCount < targetFrames) {
          animationFrameId = requestAnimationFrame(render);
        } else {
          resolve();
        }
      };
      
      animationFrameId = requestAnimationFrame(render);
    });
    
    // 计算帧率
    const fps = calculateAverageFPS(frameTimestamps);
    
    // 桌面环境应保持 ≥30fps
    expect(fps).toBeGreaterThanOrEqual(30);
  });
  
  it('应在移动环境保持 ≥24fps 的预览帧率', async () => {
    // Mock 移动环境
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15',
      configurable: true
    });
    
    const frameTimestamps: number[] = [];
    const targetFrames = 60;
    
    await new Promise<void>((resolve) => {
      let frameCount = 0;
      
      const render = (timestamp: number) => {
        frameTimestamps.push(timestamp);
        
        // 模拟移动端渲染（可能更简单）
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.strokeStyle = '#0f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 50; i++) { // 移动端减少复杂度
          const x = (i / 50) * canvas.width;
          const y = canvas.height / 2 + Math.sin(i * 0.2) * 150;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        
        frameCount++;
        
        if (frameCount < targetFrames) {
          animationFrameId = requestAnimationFrame(render);
        } else {
          resolve();
        }
      };
      
      animationFrameId = requestAnimationFrame(render);
    });
    
    const fps = calculateAverageFPS(frameTimestamps);
    
    // 移动环境应保持 ≥24fps
    expect(fps).toBeGreaterThanOrEqual(24);
  });
  
  it('应能实时监控和报告帧率', async () => {
    const fpsReadings: number[] = [];
    
    await new Promise<void>((resolve) => {
      let frameCount = 0;
      let lastTime = performance.now();
      let lastFpsCheck = performance.now();
      
      const render = (timestamp: number) => {
        // 每秒报告一次 FPS
        if (timestamp - lastFpsCheck >= 1000) {
          const currentFPS = frameCount / ((timestamp - lastTime) / 1000);
          fpsReadings.push(currentFPS);
          lastTime = timestamp;
          frameCount = 0;
          lastFpsCheck = timestamp;
        }
        
        // 模拟渲染
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        frameCount++;
        
        if (fpsReadings.length < 3) {
          animationFrameId = requestAnimationFrame(render);
        } else {
          resolve();
        }
      };
      
      animationFrameId = requestAnimationFrame(render);
    });
    
    // 应该有多次 FPS 读数
    expect(fpsReadings.length).toBeGreaterThanOrEqual(3);
    
    // 所有读数应该在合理范围内
    for (const fps of fpsReadings) {
      expect(fps).toBeGreaterThan(0);
      expect(fps).toBeLessThanOrEqual(144); // 不超过高刷新率显示器
    }
  });
  
  it('应在性能不足时触发自动降级', async () => {
    let qualityLevel = 'high';
    const fpsHistory: number[] = [];
    
    // 模拟性能监控和降级
    const checkAndAdjustQuality = (fps: number) => {
      fpsHistory.push(fps);
      
      // 如果最近 10 帧平均 FPS < 24，降级
      if (fpsHistory.length >= 10) {
        const recent = fpsHistory.slice(-10);
        const avgFps = recent.reduce((a, b) => a + b) / recent.length;
        
        if (avgFps < 24 && qualityLevel === 'high') {
          qualityLevel = 'medium';
        } else if (avgFps < 18 && qualityLevel === 'medium') {
          qualityLevel = 'low';
        }
      }
    };
    
    // 模拟性能问题场景
    await new Promise<void>((resolve) => {
      let frameCount = 0;
      let lastTime = performance.now();
      
      const render = (timestamp: number) => {
        // 模拟性能问题（故意降低帧率）
        if (frameCount > 20) {
          // 添加延迟模拟性能问题
          const start = performance.now();
          while (performance.now() - start < 50) {
            // 阻塞
          }
        }
        
        // 计算当前 FPS
        const currentFPS = 1000 / (timestamp - lastTime);
        checkAndAdjustQuality(currentFPS);
        lastTime = timestamp;
        
        // 根据质量级别渲染
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        const complexity = qualityLevel === 'high' ? 100 : qualityLevel === 'medium' ? 50 : 25;
        ctx.strokeStyle = '#0f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < complexity; i++) {
          const x = (i / complexity) * canvas.width;
          const y = canvas.height / 2 + Math.sin(i * 0.1) * 200;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        
        frameCount++;
        
        if (frameCount < 50) {
          animationFrameId = requestAnimationFrame(render);
        } else {
          resolve();
        }
      };
      
      animationFrameId = requestAnimationFrame(render);
    });
    
    // 应该触发了降级
    expect(qualityLevel).not.toBe('high');
  });
  
  it('应正确处理帧丢失', async () => {
    const frameTimes: number[] = [];
    let droppedFrames = 0;
    
    await new Promise<void>((resolve) => {
      let frameCount = 0;
      let lastTime = performance.now();
      
      const render = (timestamp: number) => {
        const deltaTime = timestamp - lastTime;
        frameTimes.push(deltaTime);
        
        // 检测帧丢失（如果间隔超过 2 帧的时间）
        if (deltaTime > 33) { // 33ms = ~30fps
          droppedFrames++;
        }
        
        lastTime = timestamp;
        
        // 模拟渲染
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        frameCount++;
        
        if (frameCount < 60) {
          animationFrameId = requestAnimationFrame(render);
        } else {
          resolve();
        }
      };
      
      animationFrameId = requestAnimationFrame(render);
    });
    
    // 丢帧率应该较低
    const dropRate = droppedFrames / frameTimes.length;
    expect(dropRate).toBeLessThan(0.1); // 少于 10% 丢帧
  });
  
  it('应支持不同分辨率的性能调整', async () => {
    const resolutions = [
      { width: 1920, height: 1080, minFps: 30 },
      { width: 1280, height: 720, minFps: 45 },
      { width: 854, height: 480, minFps: 60 }
    ];
    
    for (const res of resolutions) {
      canvas.width = res.width;
      canvas.height = res.height;
      
      const frameTimestamps: number[] = [];
      
      await new Promise<void>((resolve) => {
        let frameCount = 0;
        
        const render = (timestamp: number) => {
          frameTimestamps.push(timestamp);
          
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          
          frameCount++;
          
          if (frameCount < 30) {
            animationFrameId = requestAnimationFrame(render);
          } else {
            resolve();
          }
        };
        
        animationFrameId = requestAnimationFrame(render);
      });
      
      const fps = calculateAverageFPS(frameTimestamps);
      
      // 较低分辨率应该有更高帧率
      expect(fps).toBeGreaterThanOrEqual(res.minFps * 0.9); // 允许 10% 误差
    }
  });
  
  it('应在长时间渲染中保持稳定性能', async () => {
    const frameTimestamps: number[] = [];
    const targetFrames = 300; // 5 秒 @60fps
    
    await new Promise<void>((resolve) => {
      let frameCount = 0;
      
      const render = (timestamp: number) => {
        frameTimestamps.push(timestamp);
        
        // 模拟持续渲染
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.strokeStyle = `hsl(${frameCount % 360}, 70%, 50%)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 100; i++) {
          const x = (i / 100) * canvas.width;
          const y = canvas.height / 2 + Math.sin(i * 0.1 + frameCount * 0.02) * 200;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        
        frameCount++;
        
        if (frameCount < targetFrames) {
          animationFrameId = requestAnimationFrame(render);
        } else {
          resolve();
        }
      };
      
      animationFrameId = requestAnimationFrame(render);
    });
    
    // 计算分段 FPS
    const segmentSize = 60;
    const segmentFPS: number[] = [];
    
    for (let i = 0; i < frameTimestamps.length - segmentSize; i += segmentSize) {
      const segment = frameTimestamps.slice(i, i + segmentSize);
      const fps = calculateAverageFPS(segment);
      segmentFPS.push(fps);
    }
    
    // 所有分段的 FPS 应该相对稳定（标准差不应太大）
    const avgFPS = segmentFPS.reduce((a, b) => a + b) / segmentFPS.length;
    const variance = segmentFPS.reduce((sum, fps) => sum + Math.pow(fps - avgFPS, 2), 0) / segmentFPS.length;
    const stdDev = Math.sqrt(variance);
    
    // 标准差应该小于平均值的 20%
    expect(stdDev).toBeLessThan(avgFPS * 0.2);
  });
});

/**
 * 计算平均 FPS
 */
function calculateAverageFPS(timestamps: number[]): number {
  if (timestamps.length < 2) return 0;
  
  const deltaTime = timestamps[timestamps.length - 1] - timestamps[0];
  const frameCount = timestamps.length - 1;
  
  return (frameCount / deltaTime) * 1000;
}

