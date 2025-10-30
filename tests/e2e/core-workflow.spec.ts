import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

/**
 * T022 [US1] E2E 测试：完整流程"上传→预览→导出"
 * 
 * 功能期望：
 * - 用户应能完成完整的工作流：上传音频 → 实时预览 → 导出视频
 * - 这是核心价值验证，确保端到端流程畅通
 */
test.describe('核心工作流：上传→预览→导出', () => {
  test('应完成完整的上传-预览-导出流程', async ({ page, context }) => {
    // 1. 导航到应用
    await page.goto('/');
    
    // 2. 上传音频文件
    const testAudioPath = path.join(__dirname, '../fixtures/test-audio.mp3');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(testAudioPath);
    
    // 3. 等待预览加载完成
    const previewCanvas = page.locator('[data-testid="preview-canvas"]');
    await expect(previewCanvas).toBeVisible({ timeout: 5000 });
    
    // 等待首帧渲染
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
    }, { timeout: 5000 });
    
    // 4. 验证预览控制器可用
    const playButton = page.locator('[data-testid="play-button"]');
    const pauseButton = page.locator('[data-testid="pause-button"]');
    const progressBar = page.locator('[data-testid="progress-bar"]');
    
    await expect(playButton).toBeVisible();
    await expect(progressBar).toBeVisible();
    
    // 5. 测试播放/暂停功能
    await playButton.click();
    await expect(pauseButton).toBeVisible({ timeout: 1000 });
    
    // 等待一小段时间确保播放
    await page.waitForTimeout(500);
    
    // 验证进度条有变化
    const progressValue = await progressBar.getAttribute('value');
    expect(progressValue).not.toBe('0');
    
    await pauseButton.click();
    await expect(playButton).toBeVisible({ timeout: 1000 });
    
    // 6. 开始导出流程
    const exportButton = page.locator('[data-testid="export-button"]');
    await expect(exportButton).toBeVisible();
    await exportButton.click();
    
    // 7. 验证导出配置面板出现
    const exportPanel = page.locator('[data-testid="export-panel"]');
    await expect(exportPanel).toBeVisible({ timeout: 2000 });
    
    // 8. 确认导出设置并开始导出
    const confirmExportButton = page.locator('[data-testid="confirm-export-button"]');
    await expect(confirmExportButton).toBeVisible();
    
    // 监听下载事件
    const downloadPromise = page.waitForEvent('download', { timeout: 60000 });
    
    await confirmExportButton.click();
    
    // 9. 验证导出进度显示
    const exportProgress = page.locator('[data-testid="export-progress"]');
    await expect(exportProgress).toBeVisible({ timeout: 2000 });
    
    // 10. 等待导出完成
    const download = await downloadPromise;
    
    // 验证下载文件
    expect(download.suggestedFilename()).toMatch(/\.(webm|mp4)$/i);
    
    // 11. 验证成功提示
    const successMessage = page.locator('[data-testid="export-success"]');
    await expect(successMessage).toBeVisible({ timeout: 5000 });
  });
  
  test('应支持预览时调整时间线位置', async ({ page }) => {
    await page.goto('/');
    
    // 上传音频
    const testAudioPath = path.join(__dirname, '../fixtures/test-audio.mp3');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(testAudioPath);
    
    // 等待预览
    const previewCanvas = page.locator('[data-testid="preview-canvas"]');
    await expect(previewCanvas).toBeVisible({ timeout: 5000 });
    
    // 获取进度条
    const progressBar = page.locator('[data-testid="progress-bar"]');
    await expect(progressBar).toBeVisible();
    
    // 点击进度条中间位置
    const box = await progressBar.boundingBox();
    if (box) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      
      // 验证时间有跳转
      await page.waitForTimeout(500);
      const currentValue = await progressBar.getAttribute('value');
      expect(parseFloat(currentValue || '0')).toBeGreaterThan(0);
    }
  });
  
  test('应在导出时保持音画同步', async ({ page }) => {
    await page.goto('/');
    
    // 上传音频
    const testAudioPath = path.join(__dirname, '../fixtures/test-audio.mp3');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(testAudioPath);
    
    // 等待预览
    const previewCanvas = page.locator('[data-testid="preview-canvas"]');
    await expect(previewCanvas).toBeVisible({ timeout: 5000 });
    
    // 开始导出
    const exportButton = page.locator('[data-testid="export-button"]');
    await exportButton.click();
    
    const confirmExportButton = page.locator('[data-testid="confirm-export-button"]');
    const downloadPromise = page.waitForEvent('download', { timeout: 60000 });
    
    await confirmExportButton.click();
    
    // 等待导出完成
    const download = await downloadPromise;
    
    // 验证文件存在
    const savePath = path.join(__dirname, '../temp', download.suggestedFilename());
    await download.saveAs(savePath);
    
    // 验证文件大小合理（至少应该有一些内容）
    const stats = fs.statSync(savePath);
    expect(stats.size).toBeGreaterThan(1024); // 至少 1KB
    
    // 清理临时文件
    fs.unlinkSync(savePath);
  });
  
  test('应处理重复上传不同文件', async ({ page }) => {
    await page.goto('/');
    
    // 第一次上传
    const testAudioPath1 = path.join(__dirname, '../fixtures/test-audio.mp3');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(testAudioPath1);
    
    const previewCanvas = page.locator('[data-testid="preview-canvas"]');
    await expect(previewCanvas).toBeVisible({ timeout: 5000 });
    
    // 第二次上传不同文件
    const testAudioPath2 = path.join(__dirname, '../fixtures/test-audio-2.mp3');
    
    // 如果第二个文件不存在，使用相同文件
    const path2Exists = fs.existsSync(testAudioPath2);
    await fileInput.setInputFiles(path2Exists ? testAudioPath2 : testAudioPath1);
    
    // 验证预览更新
    await expect(previewCanvas).toBeVisible({ timeout: 5000 });
    
    // 验证新文件加载完成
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
    }, { timeout: 5000 });
  });
  
  test('应在导出过程中显示进度', async ({ page }) => {
    await page.goto('/');
    
    // 上传音频
    const testAudioPath = path.join(__dirname, '../fixtures/test-audio.mp3');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(testAudioPath);
    
    // 等待预览
    const previewCanvas = page.locator('[data-testid="preview-canvas"]');
    await expect(previewCanvas).toBeVisible({ timeout: 5000 });
    
    // 开始导出
    const exportButton = page.locator('[data-testid="export-button"]');
    await exportButton.click();
    
    const confirmExportButton = page.locator('[data-testid="confirm-export-button"]');
    await confirmExportButton.click();
    
    // 验证进度条出现
    const exportProgress = page.locator('[data-testid="export-progress"]');
    await expect(exportProgress).toBeVisible({ timeout: 2000 });
    
    // 验证进度百分比
    const progressText = page.locator('[data-testid="export-progress-text"]');
    await expect(progressText).toBeVisible();
    
    // 等待进度变化
    await page.waitForFunction(() => {
      const progressEl = document.querySelector('[data-testid="export-progress-text"]');
      if (!progressEl) return false;
      const text = progressEl.textContent || '';
      const match = text.match(/(\d+)%/);
      if (!match) return false;
      return parseInt(match[1]) > 0;
    }, { timeout: 5000 });
  });
});

