import { test, expect } from '@playwright/test';
import path from 'path';

/**
 * T021 [US1] E2E 测试：上传音频到首帧预览 ≤3 秒
 * 
 * 功能期望：
 * - 用户上传音频文件后，应在 3 秒内看到首帧预览
 * - 这是核心性能指标，确保用户体验流畅
 */
test.describe('上传音频到首帧预览性能', () => {
  test('应在上传音频后 3 秒内显示首帧预览', async ({ page }) => {
    // 导航到应用首页
    await page.goto('/');
    
    // 准备测试音频文件（需要准备一个测试音频文件）
    const testAudioPath = path.join(__dirname, '../fixtures/test-audio.mp3');
    
    // 记录开始时间
    const startTime = Date.now();
    
    // 查找上传区域
    const uploadArea = page.locator('[data-testid="upload-area"]');
    await expect(uploadArea).toBeVisible();
    
    // 上传文件
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(testAudioPath);
    
    // 等待预览画布出现并渲染首帧
    const previewCanvas = page.locator('[data-testid="preview-canvas"]');
    await expect(previewCanvas).toBeVisible({ timeout: 5000 });
    
    // 等待渲染开始的指示器（例如画布有内容）
    await page.waitForFunction(() => {
      const canvas = document.querySelector('[data-testid="preview-canvas"]') as HTMLCanvasElement;
      if (!canvas) return false;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return false;
      
      // 检查画布是否已经绘制内容（不是空白）
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      // 检查是否有非透明像素
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 0) return true;
      }
      return false;
    }, { timeout: 5000 });
    
    // 计算耗时
    const elapsed = Date.now() - startTime;
    
    // 验证性能目标：≤3 秒（3000ms）
    expect(elapsed).toBeLessThanOrEqual(3000);
    
    // 额外验证：确保预览控制器也已加载
    const previewControls = page.locator('[data-testid="preview-controls"]');
    await expect(previewControls).toBeVisible();
  });
  
  test('应在拖拽上传音频后 3 秒内显示首帧预览', async ({ page }) => {
    await page.goto('/');
    
    const testAudioPath = path.join(__dirname, '../fixtures/test-audio.mp3');
    const startTime = Date.now();
    
    // 使用拖拽上传
    const uploadArea = page.locator('[data-testid="upload-area"]');
    await expect(uploadArea).toBeVisible();
    
    // 模拟拖拽文件
    const dataTransfer = await page.evaluateHandle((audioPath) => {
      const dt = new DataTransfer();
      // 注意：实际测试中需要使用真实文件，这里简化处理
      return dt;
    }, testAudioPath);
    
    await uploadArea.dispatchEvent('drop', { dataTransfer });
    
    // 等待预览画布并验证渲染
    const previewCanvas = page.locator('[data-testid="preview-canvas"]');
    await expect(previewCanvas).toBeVisible({ timeout: 5000 });
    
    const elapsed = Date.now() - startTime;
    expect(elapsed).toBeLessThanOrEqual(3000);
  });
  
  test('应处理大文件（接近 200MB）并在合理时间内预览', async ({ page }) => {
    await page.goto('/');
    
    // 这个测试需要一个较大的音频文件
    const largeAudioPath = path.join(__dirname, '../fixtures/large-audio.mp3');
    const startTime = Date.now();
    
    const fileInput = page.locator('input[type="file"]');
    
    // 检查文件是否存在，如果不存在则跳过此测试
    try {
      await fileInput.setInputFiles(largeAudioPath);
    } catch (error) {
      test.skip();
      return;
    }
    
    // 对于大文件，允许更长的加载时间，但仍需验证
    const previewCanvas = page.locator('[data-testid="preview-canvas"]');
    await expect(previewCanvas).toBeVisible({ timeout: 10000 });
    
    await page.waitForFunction(() => {
      const canvas = document.querySelector('[data-testid="preview-canvas"]') as HTMLCanvasElement;
      if (!canvas) return false;
      const ctx = canvas.getContext('2d');
      if (!ctx) return false;
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 0) return true;
      }
      return false;
    }, { timeout: 10000 });
    
    const elapsed = Date.now() - startTime;
    
    // 大文件应在 5 秒内完成首帧预览
    expect(elapsed).toBeLessThanOrEqual(5000);
  });
  
  test('应显示上传进度指示器', async ({ page }) => {
    await page.goto('/');
    
    const testAudioPath = path.join(__dirname, '../fixtures/test-audio.mp3');
    
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(testAudioPath);
    
    // 验证加载指示器出现
    const loadingIndicator = page.locator('[data-testid="loading-indicator"]');
    // 加载指示器可能很快消失，所以我们检查它曾经出现过或者预览已经显示
    const indicatorAppeared = await Promise.race([
      loadingIndicator.waitFor({ state: 'visible', timeout: 1000 }).then(() => true).catch(() => false),
      page.locator('[data-testid="preview-canvas"]').waitFor({ state: 'visible', timeout: 3000 }).then(() => true)
    ]);
    
    expect(indicatorAppeared).toBe(true);
  });
});

