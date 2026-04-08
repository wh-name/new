# 本地化大模型前端集成方案

## 架构总览

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React)                       │
│  ┌───────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │   Chat UI     │  │ Model Select │  │  Settings Panel  │  │
│  └───────┬───────┘  └──────┬───────┘  └────────┬─────────┘  │
│          │                 │                    │            │
│  ┌───────▼─────────────────▼────────────────────▼─────────┐  │
│  │              Unified LLM Provider Layer                │  │
│  │         (统一接口，屏蔽底层差异)                         │  │
│  └──────┬──────────────────┬──────────────────┬───────────┘  │
│         │                  │                  │             │
│  ┌──────▼──────┐   ┌──────▼──────┐   ┌───────▼─────────┐   │
│  │   Ollama    │   │  WebLLM     │   │  Custom Server  │   │
│  │  Adapter    │   │  Adapter    │   │    Adapter      │   │
│  │ (HTTP API)  │   │ (WebGPU)   │   │  (自定义后端)    │   │
│  └──────┬──────┘   └──────┬──────┘   └───────┬─────────┘   │
└─────────┼──────────────────┼──────────────────┼─────────────┘
          │                  │                  │
   ┌──────▼──────┐   ┌──────▼──────┐   ┌───────▼─────────┐
   │   Ollama    │   │  Browser    │   │  Any OpenAI-    │
   │   Server    │   │  WebGPU    │   │  Compatible API  │
   │ (localhost) │   │  Runtime   │   │  (vLLM/LMStudio) │
   └─────────────┘   └─────────────┘   └─────────────────┘
```

## 三种集成路径对比

| 方案 | 运行位置 | 延迟 | 隐私性 | 模型大小限制 | 适用场景 |
|------|---------|------|--------|------------|---------|
| **Ollama (推荐)** | 本地服务器 | 低 | ★★★★★ | 取决于本地硬件 | 开发调试、企业内网 |
| **WebLLM** | 浏览器内 | 中 | ★★★★★ | ≤ 4B 参数 | 纯前端、无需后端 |
| **自定义 API** | 任意服务器 | 取决于网络 | ★★★ | 无限制 | 生产环境、团队协作 |

## 快速开始

### 前置要求

- Node.js >= 18
- (可选) [Ollama](https://ollama.ai) 已安装并运行

### 安装与运行

```bash
npm install
npm run dev
```

### 使用 Ollama 后端

```bash
# 1. 安装 Ollama (macOS / Linux)
curl -fsSL https://ollama.ai/install.sh | sh

# 2. 拉取模型
ollama pull qwen2.5:7b

# 3. 启动前端（Ollama 默认在 http://localhost:11434）
npm run dev
```

### 使用 WebLLM（浏览器内推理）

无需安装任何后端，直接在前端设置中选择 "WebLLM" 模式即可。首次加载会下载模型到浏览器缓存。

## 项目结构

```
src/
├── adapters/           # LLM 适配器层
│   ├── types.ts        # 统一类型定义
│   ├── ollama.ts       # Ollama HTTP API 适配器
│   ├── webllm.ts       # WebLLM 浏览器端适配器
│   └── openai-compat.ts # OpenAI 兼容 API 适配器
├── components/         # UI 组件
│   ├── ChatWindow.tsx  # 聊天窗口
│   ├── MessageBubble.tsx # 消息气泡
│   ├── ModelSelector.tsx # 模型选择器
│   └── SettingsPanel.tsx # 设置面板
├── hooks/              # React Hooks
│   └── useLLM.ts       # 统一 LLM 调用 Hook
├── App.tsx
├── App.css
└── main.tsx
```

## 核心设计思路

### 1. 统一的 Provider 接口

所有适配器都实现 `LLMProvider` 接口，使上层 UI 与底层实现解耦：

```typescript
interface LLMProvider {
  chat(messages: Message[], onToken: (token: string) => void): Promise<void>;
  listModels(): Promise<ModelInfo[]>;
  abort(): void;
}
```

### 2. 流式响应（Streaming）

所有适配器都支持流式输出，通过回调函数逐 token 返回，实现打字机效果。

### 3. 可扩展设计

新增 LLM 后端只需实现 `LLMProvider` 接口并注册到工厂函数中。

## 技术栈

- **React 18** + **TypeScript** — 前端框架
- **Vite** — 构建工具
- **@mlc-ai/web-llm** — 浏览器端推理引擎（可选）
- **Ollama REST API** — 本地 LLM 服务器通信

## License

MIT
