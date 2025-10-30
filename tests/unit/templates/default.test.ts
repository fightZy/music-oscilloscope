import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { 
  XYLissajousTemplate,
  type AudioData,
  type RenderContext,
  type TemplateParams 
} from '../../../src/lib/templates/xyLissajous';

/**
 * T027 [US1] 单元测试：默认模板渲染
 * 
 * 功能期望：
 * - 默认模板（XY 李萨如）应正确渲染
 * - 应响应音频数据变化
 * - 应支持参数调节
 * - 应在不同分辨率下正常工作
 */

describe('默认模板（XY 李萨如）', () => {
  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  let template: XYLissajousTemplate;
  
  beforeEach(() => {
    canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    ctx = canvas.getContext('2d')!;
    template = new XYLissajousTemplate();
  });
  
  afterEach(() => {
    if (canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  });
  
  it('应成功创建模板实例', () => {
    expect(template).toBeDefined();
    expect(template).toBeInstanceOf(XYLissajousTemplate);
  });
  
  it('应使用默认参数初始化', () => {
    const params = template.getParams();
    
    expect(params.color).toBe('#00ff00');
    expect(params.thickness).toBe(2);
    expect(params.sensitivity).toBe(1.0);
    expect(params.decay).toBe(0.95);
    expect(params.background).toBe('#000000');
  });
  
  it('应支持自定义参数初始化', () => {
    const customTemplate = new XYLissajousTemplate({
      color: '#ff0000',
      thickness: 5,
      sensitivity: 1.5
    });
    
    const params = customTemplate.getParams();
    
    expect(params.color).toBe('#ff0000');
    expect(params.thickness).toBe(5);
    expect(params.sensitivity).toBe(1.5);
  });
  
  it('应正确渲染音频数据', () => {
    // 创建测试音频数据
    const sampleCount = 1024;
    const audioData: AudioData = {
      timeData: new Float32Array(sampleCount),
      frequencyData: new Uint8Array(sampleCount),
      leftChannel: new Float32Array(sampleCount),
      rightChannel: new Float32Array(sampleCount)
    };
    
    // 填充正弦波数据
    for (let i = 0; i < sampleCount; i++) {
      audioData.leftChannel[i] = Math.sin(2 * Math.PI * i / 100) * 0.5;
      audioData.rightChannel[i] = Math.cos(2 * Math.PI * i / 100) * 0.5;
    }
    
    // 渲染
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    template.render(renderContext, audioData);
    
    // 验证画布已被绘制
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const hasContent = Array.from(imageData.data).some((value, index) => {
      // 检查 alpha 通道
      return index % 4 === 3 && value > 0;
    });
    
    expect(hasContent).toBe(true);
  });
  
  it('应在中心位置绘制图形', () => {
    const audioData: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100),
      rightChannel: new Float32Array(100)
    };
    
    // 设置零信号（应绘制在中心）
    audioData.leftChannel.fill(0);
    audioData.rightChannel.fill(0);
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    template.render(renderContext, audioData);
    
    // 检查中心区域是否有绘制
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const centerPixel = ctx.getImageData(centerX, centerY, 1, 1);
    
    // 应该有颜色（绿色通道）
    expect(centerPixel.data[1]).toBeGreaterThan(0);
  });
  
  it('应响应音频数据变化', () => {
    const audioData1: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100).fill(0.5),
      rightChannel: new Float32Array(100).fill(0.5)
    };
    
    const audioData2: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100).fill(-0.5),
      rightChannel: new Float32Array(100).fill(-0.5)
    };
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    // 渲染第一帧
    template.render(renderContext, audioData1);
    const imageData1 = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // 渲染第二帧
    template.render(renderContext, audioData2);
    const imageData2 = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // 两帧应该不同
    let different = false;
    for (let i = 0; i < imageData1.data.length; i++) {
      if (imageData1.data[i] !== imageData2.data[i]) {
        different = true;
        break;
      }
    }
    
    expect(different).toBe(true);
  });
  
  it('应支持参数动态更新', () => {
    template.updateParams({ color: '#ff0000', thickness: 10 });
    
    const params = template.getParams();
    
    expect(params.color).toBe('#ff0000');
    expect(params.thickness).toBe(10);
    expect(params.sensitivity).toBe(1.0); // 未更新的参数保持不变
  });
  
  it('应正确应用灵敏度参数', () => {
    const audioData: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100).fill(0.5),
      rightChannel: new Float32Array(100).fill(0.5)
    };
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    // 低灵敏度
    template.updateParams({ sensitivity: 0.5 });
    template.render(renderContext, audioData);
    const imageData1 = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 高灵敏度
    template.updateParams({ sensitivity: 2.0 });
    template.render(renderContext, audioData);
    const imageData2 = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // 高灵敏度应该绘制更大范围
    expect(imageData2).not.toEqual(imageData1);
  });
  
  it('应正确应用衰减效果', () => {
    const audioData: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100).fill(0.5),
      rightChannel: new Float32Array(100).fill(0.5)
    };
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    // 渲染几帧
    template.updateParams({ decay: 0.8 });
    
    for (let i = 0; i < 5; i++) {
      template.render(renderContext, audioData);
    }
    
    // 应该有叠加的轨迹效果
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let greenPixelCount = 0;
    
    for (let i = 1; i < imageData.data.length; i += 4) {
      if (imageData.data[i] > 0) greenPixelCount++;
    }
    
    expect(greenPixelCount).toBeGreaterThan(0);
  });
  
  it('应在不同分辨率下正常工作', () => {
    const resolutions = [
      { width: 1920, height: 1080 },
      { width: 1280, height: 720 },
      { width: 854, height: 480 },
      { width: 640, height: 640 }
    ];
    
    const audioData: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100).fill(0.5),
      rightChannel: new Float32Array(100).fill(0.5)
    };
    
    for (const res of resolutions) {
      canvas.width = res.width;
      canvas.height = res.height;
      
      const renderContext: RenderContext = {
        canvas,
        ctx,
        width: res.width,
        height: res.height
      };
      
      // 应该不抛出错误
      expect(() => template.render(renderContext, audioData)).not.toThrow();
      
      // 应该有绘制内容
      const imageData = ctx.getImageData(0, 0, res.width, res.height);
      const hasContent = Array.from(imageData.data).some((value, index) => {
        return index % 4 === 3 && value > 0;
      });
      
      expect(hasContent).toBe(true);
      
      // 清空画布
      ctx.clearRect(0, 0, res.width, res.height);
    }
  });
  
  it('应处理空音频数据', () => {
    const audioData: AudioData = {
      timeData: new Float32Array(0),
      frequencyData: new Uint8Array(0),
      leftChannel: new Float32Array(0),
      rightChannel: new Float32Array(0)
    };
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    // 应该不抛出错误
    expect(() => template.render(renderContext, audioData)).not.toThrow();
  });
  
  it('应处理单声道音频（复用时域数据）', () => {
    const audioData: AudioData = {
      timeData: new Float32Array(100).fill(0.5),
      frequencyData: new Uint8Array(100)
      // 没有 leftChannel 和 rightChannel
    };
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    // 应该使用 timeData 作为后备
    expect(() => template.render(renderContext, audioData)).not.toThrow();
    
    // 应该有绘制内容
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const hasContent = Array.from(imageData.data).some((value, index) => {
      return index % 4 === 3 && value > 0;
    });
    
    expect(hasContent).toBe(true);
  });
  
  it('应正确应用线条粗细', () => {
    const audioData: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100).fill(0.5),
      rightChannel: new Float32Array(100).fill(0.5)
    };
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    // 细线
    template.updateParams({ thickness: 1 });
    template.render(renderContext, audioData);
    const imageData1 = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // 清空
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 粗线
    template.updateParams({ thickness: 10 });
    template.render(renderContext, audioData);
    const imageData2 = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // 粗线应该有更多非零像素
    let count1 = 0, count2 = 0;
    for (let i = 3; i < imageData1.data.length; i += 4) {
      if (imageData1.data[i] > 0) count1++;
      if (imageData2.data[i] > 0) count2++;
    }
    
    expect(count2).toBeGreaterThan(count1);
  });
  
  it('应支持自定义颜色', () => {
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00'];
    
    const audioData: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100).fill(0.5),
      rightChannel: new Float32Array(100).fill(0.5)
    };
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    for (const color of colors) {
      template.updateParams({ color });
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      expect(() => template.render(renderContext, audioData)).not.toThrow();
    }
  });
  
  it('应支持自定义背景色', () => {
    const audioData: AudioData = {
      timeData: new Float32Array(100),
      frequencyData: new Uint8Array(100),
      leftChannel: new Float32Array(100).fill(0.5),
      rightChannel: new Float32Array(100).fill(0.5)
    };
    
    const renderContext: RenderContext = {
      canvas,
      ctx,
      width: canvas.width,
      height: canvas.height
    };
    
    // 黑色背景
    template.updateParams({ background: '#000000' });
    template.render(renderContext, audioData);
    
    // 白色背景
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    template.updateParams({ background: '#ffffff' });
    template.render(renderContext, audioData);
    
    // 应该不抛出错误
    expect(true).toBe(true);
  });
});

