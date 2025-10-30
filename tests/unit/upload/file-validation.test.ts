import { describe, it, expect } from 'vitest';

/**
 * T026 [US1] 单元测试：文件大小验证（≤200MB）和错误提示
 * 
 * 功能期望：
 * - 应验证上传文件大小 ≤200MB
 * - 应验证文件格式（MP3、WAV、OGG、M4A）
 * - 应提供清晰的错误提示
 * - 应支持多语言错误消息
 */

interface ValidationResult {
  valid: boolean;
  error?: string;
  errorCode?: string;
}

/**
 * 验证文件大小
 */
function validateFileSize(file: File, maxSizeMB: number = 200): ValidationResult {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `文件大小超过限制。最大允许 ${maxSizeMB}MB，当前文件 ${(file.size / 1024 / 1024).toFixed(2)}MB`,
      errorCode: 'FILE_TOO_LARGE'
    };
  }
  
  return { valid: true };
}

/**
 * 验证文件格式
 */
function validateFileType(file: File): ValidationResult {
  const supportedTypes = [
    'audio/mpeg',      // MP3
    'audio/mp3',       // MP3 (alternative)
    'audio/wav',       // WAV
    'audio/wave',      // WAV (alternative)
    'audio/ogg',       // OGG
    'audio/mp4',       // M4A
    'audio/x-m4a'      // M4A (alternative)
  ];
  
  const supportedExtensions = ['.mp3', '.wav', '.ogg', '.m4a'];
  
  // 检查 MIME 类型
  const typeValid = supportedTypes.includes(file.type);
  
  // 检查文件扩展名
  const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0];
  const extensionValid = extension && supportedExtensions.includes(extension);
  
  if (!typeValid && !extensionValid) {
    return {
      valid: false,
      error: `不支持的文件格式。支持的格式: MP3, WAV, OGG, M4A`,
      errorCode: 'UNSUPPORTED_FORMAT'
    };
  }
  
  return { valid: true };
}

/**
 * 验证文件完整性
 */
function validateFileIntegrity(file: File): ValidationResult {
  // 检查文件是否为空
  if (file.size === 0) {
    return {
      valid: false,
      error: '文件为空或已损坏',
      errorCode: 'EMPTY_FILE'
    };
  }
  
  // 检查文件名
  if (!file.name || file.name.trim() === '') {
    return {
      valid: false,
      error: '无效的文件名',
      errorCode: 'INVALID_FILENAME'
    };
  }
  
  return { valid: true };
}

/**
 * 综合验证
 */
function validateAudioFile(file: File): ValidationResult {
  // 验证完整性
  const integrityResult = validateFileIntegrity(file);
  if (!integrityResult.valid) return integrityResult;
  
  // 验证格式
  const typeResult = validateFileType(file);
  if (!typeResult.valid) return typeResult;
  
  // 验证大小
  const sizeResult = validateFileSize(file);
  if (!sizeResult.valid) return sizeResult;
  
  return { valid: true };
}

describe('文件大小验证', () => {
  it('应接受小于 200MB 的文件', () => {
    const file = new File(
      [new ArrayBuffer(100 * 1024 * 1024)], // 100MB
      'test-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    const result = validateFileSize(file);
    
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });
  
  it('应拒绝超过 200MB 的文件', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'large-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    // Mock file size
    Object.defineProperty(file, 'size', {
      value: 201 * 1024 * 1024,
      writable: false
    });
    
    const result = validateFileSize(file);
    
    expect(result.valid).toBe(false);
    expect(result.error).toContain('文件大小超过限制');
    expect(result.error).toContain('200MB');
    expect(result.errorCode).toBe('FILE_TOO_LARGE');
  });
  
  it('应在错误消息中显示实际文件大小', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'large-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    Object.defineProperty(file, 'size', {
      value: 250 * 1024 * 1024,
      writable: false
    });
    
    const result = validateFileSize(file);
    
    expect(result.error).toContain('250.00MB');
  });
  
  it('应接受恰好 200MB 的文件', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    Object.defineProperty(file, 'size', {
      value: 200 * 1024 * 1024,
      writable: false
    });
    
    const result = validateFileSize(file);
    
    expect(result.valid).toBe(true);
  });
  
  it('应支持自定义大小限制', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    Object.defineProperty(file, 'size', {
      value: 150 * 1024 * 1024,
      writable: false
    });
    
    // 设置 100MB 限制
    const result = validateFileSize(file, 100);
    
    expect(result.valid).toBe(false);
    expect(result.error).toContain('100MB');
  });
});

describe('文件格式验证', () => {
  it('应接受 MP3 文件', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.mp3',
      { type: 'audio/mpeg' }
    );
    
    const result = validateFileType(file);
    
    expect(result.valid).toBe(true);
  });
  
  it('应接受 WAV 文件', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.wav',
      { type: 'audio/wav' }
    );
    
    const result = validateFileType(file);
    
    expect(result.valid).toBe(true);
  });
  
  it('应接受 OGG 文件', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.ogg',
      { type: 'audio/ogg' }
    );
    
    const result = validateFileType(file);
    
    expect(result.valid).toBe(true);
  });
  
  it('应接受 M4A 文件', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.m4a',
      { type: 'audio/mp4' }
    );
    
    const result = validateFileType(file);
    
    expect(result.valid).toBe(true);
  });
  
  it('应拒绝不支持的格式', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.txt',
      { type: 'text/plain' }
    );
    
    const result = validateFileType(file);
    
    expect(result.valid).toBe(false);
    expect(result.error).toContain('不支持的文件格式');
    expect(result.errorCode).toBe('UNSUPPORTED_FORMAT');
  });
  
  it('应通过文件扩展名验证（当 MIME 类型缺失时）', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.mp3',
      { type: '' } // 空 MIME 类型
    );
    
    const result = validateFileType(file);
    
    expect(result.valid).toBe(true);
  });
  
  it('应拒绝视频文件', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.mp4',
      { type: 'video/mp4' }
    );
    
    const result = validateFileType(file);
    
    expect(result.valid).toBe(false);
  });
  
  it('应忽略文件扩展名大小写', () => {
    const files = [
      new File([new ArrayBuffer(1024)], 'test.MP3', { type: '' }),
      new File([new ArrayBuffer(1024)], 'test.Mp3', { type: '' }),
      new File([new ArrayBuffer(1024)], 'test.WAV', { type: '' })
    ];
    
    for (const file of files) {
      const result = validateFileType(file);
      expect(result.valid).toBe(true);
    }
  });
});

describe('文件完整性验证', () => {
  it('应拒绝空文件', () => {
    const file = new File(
      [new ArrayBuffer(0)],
      'empty.mp3',
      { type: 'audio/mpeg' }
    );
    
    const result = validateFileIntegrity(file);
    
    expect(result.valid).toBe(false);
    expect(result.error).toContain('空');
    expect(result.errorCode).toBe('EMPTY_FILE');
  });
  
  it('应拒绝无效的文件名', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      '',
      { type: 'audio/mpeg' }
    );
    
    const result = validateFileIntegrity(file);
    
    expect(result.valid).toBe(false);
    expect(result.errorCode).toBe('INVALID_FILENAME');
  });
  
  it('应接受有效的文件', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'valid-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    const result = validateFileIntegrity(file);
    
    expect(result.valid).toBe(true);
  });
});

describe('综合文件验证', () => {
  it('应通过所有验证的有效文件', () => {
    const file = new File(
      [new ArrayBuffer(50 * 1024 * 1024)],
      'test-audio.mp3',
      { type: 'audio/mpeg' }
    );
    
    const result = validateAudioFile(file);
    
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });
  
  it('应在第一个验证失败时返回错误', () => {
    const file = new File(
      [new ArrayBuffer(0)],
      'empty.mp3',
      { type: 'audio/mpeg' }
    );
    
    const result = validateAudioFile(file);
    
    expect(result.valid).toBe(false);
    expect(result.errorCode).toBe('EMPTY_FILE');
  });
  
  it('应返回格式错误而非大小错误（当两者都无效时）', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.txt',
      { type: 'text/plain' }
    );
    
    Object.defineProperty(file, 'size', {
      value: 250 * 1024 * 1024,
      writable: false
    });
    
    const result = validateAudioFile(file);
    
    // 格式验证在大小验证之前
    expect(result.errorCode).toBe('UNSUPPORTED_FORMAT');
  });
  
  it('应提供友好的错误消息', () => {
    const testCases = [
      {
        file: new File([new ArrayBuffer(0)], 'empty.mp3', { type: 'audio/mpeg' }),
        expectedMessage: /空/
      },
      {
        file: new File([new ArrayBuffer(1024)], 'test.txt', { type: 'text/plain' }),
        expectedMessage: /不支持的文件格式/
      }
    ];
    
    for (const testCase of testCases) {
      const result = validateAudioFile(testCase.file);
      expect(result.error).toMatch(testCase.expectedMessage);
    }
  });
});

describe('错误提示本地化', () => {
  it('应支持中文错误消息', () => {
    const file = new File(
      [new ArrayBuffer(1024)],
      'test.txt',
      { type: 'text/plain' }
    );
    
    const result = validateFileType(file);
    
    expect(result.error).toContain('不支持的文件格式');
  });
  
  it('应包含错误代码以支持多语言', () => {
    const errorCodes = ['FILE_TOO_LARGE', 'UNSUPPORTED_FORMAT', 'EMPTY_FILE', 'INVALID_FILENAME'];
    
    const testCases = [
      {
        file: new File([new ArrayBuffer(1024)], 'large.mp3', { type: 'audio/mpeg' }),
        sizeOverride: 250 * 1024 * 1024,
        expectedCode: 'FILE_TOO_LARGE'
      },
      {
        file: new File([new ArrayBuffer(1024)], 'test.txt', { type: 'text/plain' }),
        expectedCode: 'UNSUPPORTED_FORMAT'
      },
      {
        file: new File([new ArrayBuffer(0)], 'empty.mp3', { type: 'audio/mpeg' }),
        expectedCode: 'EMPTY_FILE'
      }
    ];
    
    for (const testCase of testCases) {
      if (testCase.sizeOverride) {
        Object.defineProperty(testCase.file, 'size', {
          value: testCase.sizeOverride,
          writable: false
        });
      }
      
      const result = validateAudioFile(testCase.file);
      expect(result.errorCode).toBe(testCase.expectedCode);
    }
  });
});

describe('边界情况', () => {
  it('应处理非常小的文件（1 字节）', () => {
    const file = new File(
      [new ArrayBuffer(1)],
      'tiny.mp3',
      { type: 'audio/mpeg' }
    );
    
    const result = validateAudioFile(file);
    
    expect(result.valid).toBe(true);
  });
  
  it('应处理包含特殊字符的文件名', () => {
    const specialNames = [
      '测试音频.mp3',
      'audio-file_123.mp3',
      'song (2023).mp3',
      'track #1.mp3'
    ];
    
    for (const name of specialNames) {
      const file = new File(
        [new ArrayBuffer(1024)],
        name,
        { type: 'audio/mpeg' }
      );
      
      const result = validateFileIntegrity(file);
      expect(result.valid).toBe(true);
    }
  });
  
  it('应处理极长的文件名', () => {
    const longName = 'a'.repeat(200) + '.mp3';
    const file = new File(
      [new ArrayBuffer(1024)],
      longName,
      { type: 'audio/mpeg' }
    );
    
    const result = validateFileIntegrity(file);
    expect(result.valid).toBe(true);
  });
});

