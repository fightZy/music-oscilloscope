# Quickstart

## 环境要求
- Node.js 18+
- pnpm 8+
- 现代浏览器（Chrome、Firefox、Safari、Edge）

## 快速开始

### 1. 安装依赖
```bash
pnpm install
```

### 2. 启动开发服务器
```bash
pnpm dev
```

### 3. 打开浏览器
访问 `http://localhost:5173`

## 核心功能

### 音频处理
- 上传音频文件（MP3、WAV、OGG、M4A）
- 拖拽上传支持
- 最大文件大小：200MB
- 自动音频分析（时域、频域、能量）

### 可视化
- 实时示波器预览
- 6+ 种可视化模板
- 参数实时调节
- 自适应性能优化

### 导出
- MediaRecorder（WebM）导出
- 平台预设（YouTube、TikTok、Instagram 等）
- 1080p@30fps 默认
- 音画同步 < 80ms

## 开发脚本

```bash
# 开发
pnpm dev              # 启动开发服务器
pnpm build            # 构建生产版本
pnpm preview          # 预览生产构建

# 测试
pnpm test             # 运行单元测试
pnpm test:ui          # 测试 UI
pnpm test:coverage    # 测试覆盖率
pnpm e2e              # E2E 测试
pnpm e2e:ui           # E2E 测试 UI

# 代码质量
pnpm lint             # 运行 ESLint
pnpm lint:fix         # 修复 ESLint 问题
pnpm format           # 格式化代码
pnpm format:check     # 检查代码格式
pnpm typecheck        # TypeScript 类型检查
```

## 项目结构

```
src/
├── components/        # React 组件
├── pages/            # 页面
├── services/         # 服务（音频加载、导出等）
├── lib/              # 核心库
│   ├── audio/        # 音频分析
│   ├── render/       # 渲染器
│   ├── templates/    # 可视化模板
│   ├── storage/      # 本地存储
│   └── state/        # 状态管理
├── styles/           # 全局样式
└── assets/           # 静态资源

tests/
├── unit/             # 单元测试
├── integration/      # 集成测试
└── e2e/              # E2E 测试
```

## 性能目标

- ✅ 首帧预览 ≤ 3 秒
- ✅ 预览帧率 ≥ 30fps（桌面）/ ≥ 24fps（移动）
- ✅ A/V 同步偏差 < 80ms
- ✅ 导出 1080p@30fps

## 浏览器支持

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- 需要支持：Web Audio API、Canvas 2D、MediaRecorder

## 故障排除

### 音频无法加载
- 检查文件格式是否支持
- 确认文件大小 < 200MB
- 检查浏览器控制台错误

### 预览卡顿
- 降低渲染质量（自动优化）
- 关闭高性能模板（粒子等）
- 检查系统资源使用

### 导出失败
- 确认浏览器支持 MediaRecorder
- 检查存储空间是否充足
- 尝试降低导出分辨率/帧率

## 下一步

1. 上传测试音频文件
2. 尝试不同的可视化模板
3. 调节参数查看效果
4. 导出你的第一个视频！

## 技术支持

如遇问题，请检查：
1. 浏览器控制台错误信息
2. README.md 了解更多详情
3. 提交 Issue 并附上错误信息

